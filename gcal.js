// Google Calendar sync: each user can connect their own Google account. The app then makes a
// separate "FollowUp Tracker" calendar in it (scope calendar.app.created: the app cannot see or
// change any other calendar) and keeps it up to date with that user's leads:
//   - one event per follow-up and per appointment, with phone reminders before and at the time
//   - a morning summary for today and tomorrow ("Aaj 5 follow-up: ...")
// Google's own Calendar app then sends the notifications, which works on phones.
// Only name, phone and status go to Google; health details stay in the app.
import crypto from 'node:crypto';
import { db, save, afterSave } from './db.js';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const APP_URL = (process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, '');
const TZ = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const REDIRECT = `${APP_URL}/api/google/callback`;
const API = 'https://www.googleapis.com/calendar/v3';
const CLOSED = ['Converted', 'Not Interested'];
const SUMMARY_TIME = '09:30';
const DEFAULT_TIME = '10:00'; // a date without a time counts as morning, like the in-app reminders

export const googleConfigured = () => !!(CLIENT_ID && CLIENT_SECRET);

/* ───────── connect / disconnect ───────── */

const pendingStates = new Map(); // state → { userId, expires }

export function connectUrl(user) {
  const state = crypto.randomBytes(24).toString('hex');
  pendingStates.set(state, { userId: user.id, expires: Date.now() + 10 * 60_000 });
  const q = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
    login_hint: user.email,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

async function tokenRequest(params) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error_description || data.error || `Google token error ${r.status}`), { code: data.error });
  return data;
}

/* ───────── "Continue with Google" login (only name + email, no calendar access) ───────── */

const LOGIN_SCOPE = 'openid email profile';

export function loginUrl() {
  const state = crypto.randomBytes(24).toString('hex');
  pendingStates.set(state, { login: true, expires: Date.now() + 10 * 60_000 });
  const q = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT,
    response_type: 'code',
    scope: LOGIN_SCOPE,
    prompt: 'select_account',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

// The calendar connect and the login both come back to /api/google/callback; this tells them apart.
export const isLoginState = (state) => !!pendingStates.get(state)?.login;

// Finishes a Google login and returns the person's Google profile: { sub, email, name }.
export async function finishLogin({ code, state, error }) {
  const pending = pendingStates.get(state);
  pendingStates.delete(state);
  if (!pending?.login || pending.expires < Date.now()) throw new Error('Link purana ho gaya. Dobara "Google se continue kariye" dabaiye.');
  if (error) throw new Error(error === 'access_denied' ? 'Google login cancel ho gaya.' : `Google: ${error}`);
  const tok = await tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: REDIRECT });
  const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tok.access_token}` },
    signal: AbortSignal.timeout(15_000),
  });
  const p = await r.json().catch(() => ({}));
  if (!r.ok || !p.sub || !p.email) throw new Error('Google se aapki details nahi mil payi. Dobara try kariye.');
  if (p.email_verified === false) throw new Error('Is Google account ka email verified nahi hai.');
  return { sub: String(p.sub), email: String(p.email).toLowerCase(), name: String(p.name || p.email.split('@')[0]).slice(0, 100) };
}

// Finishes the Google Calendar connect. `user` is whoever is logged in to the app in this browser.
export async function handleCallback(user, { code, state, error }) {
  const pending = pendingStates.get(state);
  pendingStates.delete(state);
  if (!pending || pending.login || pending.expires < Date.now() || pending.userId !== user.id) throw new Error('Link purana ho gaya. Settings se dobara "Connect" dabaiye.');
  if (error) throw new Error(error === 'access_denied' ? 'Aapne Google Calendar ki permission nahi di.' : `Google: ${error}`);
  const tok = await tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: REDIRECT });
  if (!tok.refresh_token) throw new Error('Google ne permission token nahi diya. Dobara try kariye.');
  if (!String(tok.scope || '').split(' ').includes(SCOPE)) throw new Error('Calendar ki permission wala box tick karna zaroori hai. Dobara try kariye.');
  accessCache.set(user.id, { token: tok.access_token, expires: Date.now() + (tok.expires_in - 60) * 1000 });

  const old = user.google;
  user.google = { refreshToken: tok.refresh_token, calendarId: old?.calendarId || null, connectedAt: new Date().toISOString(), error: null };
  if (!user.google.calendarId || !(await calendarExists(user))) {
    const cal = await gapi(user, 'POST', '/calendars', { summary: 'FollowUp Tracker', description: 'Leads ke follow-up aur appointment (FollowUp Tracker app se)', timeZone: TZ });
    user.google.calendarId = cal.id;
    forgetEventsOf(user.id); // a new calendar has none of the old events
  }
  save();
  scheduleSync();
}

async function calendarExists(user) {
  try {
    await gapi(user, 'GET', `/calendars/${encodeURIComponent(user.google.calendarId)}`);
    return true;
  } catch {
    return false;
  }
}

// Removes the app's calendar (and with it every event) from the user's Google account.
export async function disconnect(user) {
  const g = user.google;
  if (!g) return;
  try {
    if (g.calendarId) await gapi(user, 'DELETE', `/calendars/${encodeURIComponent(g.calendarId)}`);
  } catch {
    // already gone, or access was revoked in Google: nothing left to clean up
  }
  fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(g.refreshToken)}`, { method: 'POST' }).catch(() => {});
  delete user.google;
  accessCache.delete(user.id);
  forgetEventsOf(user.id);
  save();
}

export const googleStatus = (u) => ({
  available: googleConfigured(),
  connected: !!u.google?.refreshToken,
  needsReconnect: !!u.google?.error,
});

/* ───────── Google API ───────── */

const accessCache = new Map(); // userId → { token, expires }

async function accessToken(user) {
  const c = accessCache.get(user.id);
  if (c && c.expires > Date.now()) return c.token;
  try {
    const tok = await tokenRequest({ refresh_token: user.google.refreshToken, grant_type: 'refresh_token' });
    accessCache.set(user.id, { token: tok.access_token, expires: Date.now() + (tok.expires_in - 60) * 1000 });
    return tok.access_token;
  } catch (err) {
    if (err.code === 'invalid_grant') {
      // the user removed access in their Google account: stop until they connect again
      user.google.error = 'reconnect';
      save();
    }
    throw err;
  }
}

async function gapi(user, method, pathname, body) {
  const r = await fetch(API + pathname, {
    method,
    headers: { Authorization: `Bearer ${await accessToken(user)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (r.status === 204) return null;
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error?.message || `Google Calendar error ${r.status}`), { status: r.status });
  return data;
}

/* ───────── what the calendar should contain ───────── */

// "2026-12-28T14:00" or "2026-12-28" → { date, time } in the app's time zone
function parseWhen(v) {
  const m = String(v || '').match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/);
  return m ? { date: m[1], time: m[2] || DEFAULT_TIME } : null;
}

const pad = (n) => String(n).padStart(2, '0');
function todayInTz(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function plusMinutes({ date, time }, minutes) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(total);
  return `${d.toISOString().slice(0, 10)}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00`;
}
const at = (w, minutes = 0) => ({ dateTime: plusMinutes(w, minutes), timeZone: TZ });
const appLink = () => (APP_URL.startsWith('http://localhost') ? '' : `\n\nApp: ${APP_URL}`);

function leadEvent(lead, kind) {
  const w = parseWhen(kind === 'followUp' ? lead.followUpAt : lead.appointmentAt);
  if (!w || CLOSED.includes(lead.status)) return null;
  const name = lead.name || lead.phone || 'Lead';
  return {
    when: w,
    body: {
      summary: kind === 'followUp' ? `📞 Follow-up: ${name}` : `🗓 Appointment: ${name}`,
      description: [lead.phone && `Phone: ${lead.phone}`, `Status: ${lead.status}`].filter(Boolean).join('\n') + appLink(),
      start: at(w),
      end: at(w, 30),
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 30 }, { method: 'popup', minutes: 0 }] },
    },
  };
}

function summaryEvent(user, date) {
  const mine = db.leads.filter((l) => l.ownerId === user.id && !CLOSED.includes(l.status));
  const due = mine.filter((l) => parseWhen(l.followUpAt)?.date === date || parseWhen(l.appointmentAt)?.date === date);
  const overdue = date === todayInTz() ? mine.filter((l) => { const f = parseWhen(l.followUpAt); return f && f.date < date; }) : [];
  if (!due.length && !overdue.length) return null;
  const names = (list) => list.map((l) => `• ${l.name || l.phone || 'Lead'}${l.phone ? ` (${l.phone})` : ''}`).join('\n');
  const title = [due.length && `${due.length} follow-up`, overdue.length && `${overdue.length} overdue`].filter(Boolean).join(', ');
  return {
    when: { date, time: SUMMARY_TIME },
    body: {
      summary: `📋 Aaj ${title}`,
      description: (due.length ? `Aaj:\n${names(due)}` : '') + (overdue.length ? `${due.length ? '\n\n' : ''}Overdue:\n${names(overdue)}` : '') + appLink(),
      start: at({ date, time: SUMMARY_TIME }),
      end: at({ date, time: SUMMARY_TIME }, 15),
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
    },
  };
}

/* ───────── sync ───────── */
// db.gcal remembers what was put in which calendar:
//   events:    { "<leadId>:followUp": { owner, id, sig } }
//   summaries: { "<userId>:<date>":    { id, sig } }

function gstate() {
  db.gcal = db.gcal || {};
  db.gcal.events = db.gcal.events || {};
  db.gcal.summaries = db.gcal.summaries || {};
  return db.gcal;
}

function forgetEventsOf(userId) {
  const g = gstate();
  for (const [k, v] of Object.entries(g.events)) if (v.owner === userId) delete g.events[k];
  for (const k of Object.keys(g.summaries)) if (k.startsWith(`${userId}:`)) delete g.summaries[k];
}

const connected = (u) => u && u.google?.refreshToken && u.google.calendarId && !u.google.error;
const sigOf = (body) => crypto.createHash('sha1').update(JSON.stringify(body)).digest('hex');

// Puts `want` (or nothing, if null) into one slot of a user's calendar; returns the new record.
async function put(user, have, want) {
  const cal = `/calendars/${encodeURIComponent(user.google.calendarId)}/events`;
  if (!want) {
    if (have) await gapi(user, 'DELETE', `${cal}/${encodeURIComponent(have.id)}`).catch((e) => { if (e.status !== 404 && e.status !== 410) throw e; });
    return null;
  }
  const sig = sigOf(want.body);
  if (have && have.sig === sig) return have;
  if (have) {
    try {
      await gapi(user, 'PUT', `${cal}/${encodeURIComponent(have.id)}`, want.body);
      return { ...have, sig };
    } catch (e) {
      if (e.status !== 404 && e.status !== 410) throw e; // deleted by the user in Google: make it again
    }
  }
  const ev = await gapi(user, 'POST', cal, want.body);
  return { owner: user.id, id: ev.id, sig };
}

async function syncOnce() {
  const g = gstate();
  const users = new Map(db.users.map((u) => [u.id, u]));
  const today = todayInTz();
  let changed = false;
  const record = (store, key, value) => {
    if (JSON.stringify(store[key] ?? null) === JSON.stringify(value)) return;
    if (value) store[key] = value;
    else delete store[key];
    changed = true;
  };

  // lead events
  const wanted = new Map();
  for (const lead of db.leads) {
    for (const kind of ['followUp', 'appointment']) {
      const ev = leadEvent(lead, kind);
      if (ev) wanted.set(`${lead.id}:${kind}`, { ev, owner: lead.ownerId });
    }
  }
  for (const key of new Set([...wanted.keys(), ...Object.keys(g.events)])) {
    const have = g.events[key];
    const w = wanted.get(key);
    try {
      if (have && (!w || w.owner !== have.owner)) {
        // lead deleted, closed, date removed or given to another coach: take it out of the old calendar
        const oldUser = users.get(have.owner);
        if (connected(oldUser)) await put(oldUser, have, null);
        record(g.events, key, null);
      }
      if (!w) continue;
      const user = users.get(w.owner);
      if (!connected(user)) continue;
      const cur = g.events[key];
      if (!cur && w.ev.when.date < today) continue; // no reminders for days that are already over
      record(g.events, key, await put(user, cur, w.ev));
    } catch (err) {
      console.error(`Google Calendar sync failed (${key}):`, err.message);
    }
  }

  // morning summaries for today and tomorrow
  const days = [today, todayInTz(1)];
  for (const user of db.users) {
    if (!connected(user)) continue;
    for (const date of days) {
      const key = `${user.id}:${date}`;
      try {
        record(g.summaries, key, await put(user, g.summaries[key], summaryEvent(user, date)));
      } catch (err) {
        console.error(`Google Calendar summary failed (${key}):`, err.message);
      }
    }
  }
  for (const key of Object.keys(g.summaries)) if (key.slice(-10) < today) record(g.summaries, key, null); // past days: keep the event, forget the record

  if (changed) save();
}

export const syncNow = () => syncOnce(); // for tests

// Several changes in a row become one sync; syncs never overlap.
let timer = null;
let running = null;
let again = false;

export function scheduleSync(delayMs = 3000) {
  if (!googleConfigured()) return;
  if (running) {
    again = true;
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    running = syncOnce()
      .catch((err) => console.error('Google Calendar sync failed:', err.message))
      .finally(() => {
        running = null;
        if (again) {
          again = false;
          scheduleSync();
        }
      });
  }, delayMs);
  timer.unref?.();
}

export function startCalendarSync() {
  if (!googleConfigured()) return;
  afterSave.add(() => scheduleSync()); // any change to leads (form, call log, WhatsApp, reassigning) reaches the calendar
  scheduleSync(5000);
  setInterval(() => scheduleSync(0), 15 * 60_000).unref(); // also rolls the summary over to the next day
}
