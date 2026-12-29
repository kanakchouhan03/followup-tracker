/* FollowUp Tracker – frontend */
const STATUSES = ['New', 'No Answer', 'Call Back', 'Follow-up', 'Interested', 'Appointment Booked', 'Income Opportunity', 'Converted', 'Not Interested'];
const STATUS_HELP = {
  'New': '🆕 New – abhi call nahi kiya',
  'No Answer': '📵 No Answer – call uthaya nahi',
  'Call Back': '📞 Call Back – call uthaya, baad mein baat karne ko bola',
  'Follow-up': '🔁 Follow-up – baat hui, dobara call karna hai',
  'Interested': '👍 Interested – join karne ka mann hai',
  'Appointment Booked': '🗓 Appointment Booked – aane ki date fix',
  'Income Opportunity': '💼 Income Opportunity – income opportunity offer ki hai',
  'Converted': '🎉 Converted – join kar liya',
  'Not Interested': '❌ Not Interested',
};
const statusOptions = (cur) => STATUSES.map((s) => `<option value="${s}" ${s === cur ? 'selected' : ''}>${STATUS_HELP[s]}</option>`).join('');
const AI_ICON = '<svg class="ai-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="url(#aiGrad)" d="M10.5 3c.6 4.3 2.7 6.4 7 7-4.3.6-6.4 2.7-7 7-.6-4.3-2.7-6.4-7-7 4.3-.6 6.4-2.7 7-7Z"/><path fill="url(#aiGrad)" d="M18 14c.3 1.9 1.2 2.8 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.2 2.7-1.1 3-3Z"/></svg>';
const CLOSED = ['Converted', 'Not Interested'];
const SOURCES = ['Instagram Ad', 'WhatsApp', 'Reference', 'Manual'];
const SOURCE_HELP = { 'Instagram Ad': '📣 Instagram Ad', 'WhatsApp': '💬 WhatsApp', 'Reference': '🤝 Reference – kisi ne bheja', 'Manual': '✍️ Manual / direct', 'Other': '📝 Other – khud likhiye' };
const sourceText = (l) => (l.source === 'Reference' && l.referredBy ? `Ref: ${l.referredBy}` : l.source || '');
const DEFAULT_CC = '91'; // country code added to 10-digit numbers for WhatsApp links

const S = {
  user: null,
  leads: [],
  users: [],
  templates: [],
  filter: 'all',
  search: '',
  status: '',
  coach: '',
  chat: [],
  chatLeadId: '',
  sort: localStorage.getItem('sortBy') || 'smart',
  chatBusy: false,
  chipsOpen: false,
  editing: null,
  lang: localStorage.getItem('msgLang') || 'hinglish',
};

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ───────────── API ───────────── */
async function api(path, opts = {}) {
  const r = await fetch(path, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (r.status === 401 && !path.startsWith('/api/auth')) {
    location.replace('/login.html');
    throw new Error('Not logged in');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || `Error ${r.status}`), { duplicate: !!data.duplicate });
  return data;
}

function toast(msg, isError = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast' + (isError ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}

/* ───────────── dates ───────────── */
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const parseDate = (s) => (s ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T00:00' : s) : null);
function fmtDate(s, withTime = true) {
  const d = parseDate(s);
  if (!d || isNaN(d)) return '';
  const opts = { day: 'numeric', month: 'short', year: 'numeric' };
  let out = d.toLocaleDateString('en-IN', opts);
  if (withTime && String(s).includes('T')) out += ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return out;
}
function dayKind(s) {
  const d = parseDate(s);
  if (!d || isNaN(d)) return null;
  const today = startOfDay();
  const tomorrow = new Date(today.getTime() + 86400000);
  if (d < today) return 'overdue';
  if (d < tomorrow) return 'today';
  return 'upcoming';
}
/* time of day: we only keep Morning / Afternoon / Evening (stored as 10:00 / 14:00 / 18:00) */
const SLOTS = [
  { value: '10:00', key: 'morning', label: '🌅 Morning', hinglish: 'subah', hindi: 'सुबह', english: 'morning' },
  { value: '14:00', key: 'afternoon', label: '☀️ Afternoon', hinglish: 'dopahar', hindi: 'दोपहर', english: 'afternoon' },
  { value: '18:00', key: 'evening', label: '🌆 Evening', hinglish: 'shaam', hindi: 'शाम', english: 'evening' },
];
function slotOf(s) {
  const m = String(s || '').match(/T(\d{2}):/);
  if (!m) return null;
  const h = Number(m[1]);
  return SLOTS[h < 12 ? 0 : h < 16 ? 1 : 2];
}
// templates were written as "{time} baje" / "at {time}" — make them read naturally with a time of day
function timeWords(text) {
  return text
    .replace(/(\*?\{time\}\*?)\s*baje/g, '$1')
    .replace(/(\*?\{time\}\*?)\s*बजे/g, '$1')
    .replace(/\bat (\*?\{time\}\*?)/g, 'in the $1');
}
// lead dates: "Thu, 17 Dec 2026 · 🌅 Morning"
function fmtLeadDate(s) {
  const d = parseDate(s);
  if (!d || isNaN(d)) return '';
  const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const slot = slotOf(s);
  return slot ? `${day} · ${slot.label}` : day;
}
const toLocalInput = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/* ───────────── lead helpers ───────────── */
const coachName = (id) => S.users.find((u) => u.id === id)?.name || '';
function bmi(l) {
  return l.height && l.weight ? (l.weight / (l.height / 100) ** 2).toFixed(1) : '';
}
function fmtHeight(cm, unit) {
  if (!cm) return '';
  if (unit === 'ft') {
    const totalIn = Math.round(cm / 2.54);
    return `${Math.floor(totalIn / 12)} ft ${totalIn % 12} in`;
  }
  return `${+(+cm).toFixed(1)} cm`;
}
function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) d = DEFAULT_CC + d;
  if (d.length === 11 && d.startsWith('0')) d = DEFAULT_CC + d.slice(1);
  return d;
}
const isOpen = (l) => !CLOSED.includes(l.status);

// Appointment day is over but nobody logged what happened, and no newer follow-up is set: the lead must not disappear.
const missedAppt = (l) => l.status === 'Appointment Booked' && dayKind(l.appointmentAt) === 'overdue' && !['today', 'upcoming'].includes(dayKind(l.followUpAt));

const FILTERS = {
  all: { label: 'All leads', test: () => true },
  new: { label: 'New (call pending)', test: (l) => l.status === 'New' },
  today: { label: "Today's follow-ups", test: (l) => isOpen(l) && (dayKind(l.followUpAt) === 'today' || dayKind(l.appointmentAt) === 'today') },
  overdue: { label: 'Overdue', test: (l) => isOpen(l) && (dayKind(l.followUpAt) === 'overdue' || missedAppt(l)) },
  upcoming: { label: 'Upcoming', test: (l) => isOpen(l) && (dayKind(l.followUpAt) === 'upcoming' || dayKind(l.appointmentAt) === 'upcoming') },
  converted: { label: 'Converted', test: (l) => l.status === 'Converted' },
};

// "Baat karke kaisa laga?" – coach's gut feeling about the lead (best → worst)
const VIBES = [
  { key: 'hot', icon: '🔥', label: 'Bahut interested', hint: 'Plan le lega/legi, pakka lag raha hai' },
  { key: 'warm', icon: '🙂', label: 'Interested', hint: 'Achha laga, bas thoda sochna / puchna hai' },
  { key: 'unsure', icon: '🤔', label: '50-50', hint: 'Pata nahi, mixed lag raha tha' },
  { key: 'cold', icon: '🥶', label: 'Kam interest', hint: 'Shayad hi plan lega/legi' },
  { key: 'ghost', icon: '📵', label: 'Shayad call na uthaye', hint: 'Avoid karta/karti lag raha, dobara phone uthana mushkil' },
];
const vibeOf = (k) => VIBES.find((v) => v.key === k);
const vibeRank = (l) => { const i = VIBES.findIndex((v) => v.key === l.vibe); return i < 0 ? VIBES.length : i; }; // no vibe = last

function vibeField(cur, note) {
  return `<div class="field span2"><label>💭 Baat karke kaisa laga? (how was the person sounding)</label>
    <input type="hidden" name="vibe" value="${esc(cur || '')}" />
    <div class="vibe-pick">${VIBES.map((v) => `<button type="button" class="vibe-opt vibe-${v.key} ${v.key === cur ? 'on' : ''}" data-vibe="${v.key}" title="${esc(v.hint)}">
      <span class="vi">${v.icon}</span><span><b>${esc(v.label)}</b><small>${esc(v.hint)}</small></span></button>`).join('')}</div>
  </div>
  <div class="field span2"><label>Kyun aisa laga? (optional)</label><input name="vibeNote" value="${esc(note || '')}" placeholder="e.g. Price sun ke chup ho gayi / Husband se puchna hai / Bahut excited thi" /></div>`;
}
// click to choose, click again to clear
function wireVibe(form) {
  const input = form.querySelector('input[name="vibe"]');
  form.querySelectorAll('.vibe-opt').forEach((b) =>
    b.addEventListener('click', () => {
      input.value = input.value === b.dataset.vibe ? '' : b.dataset.vibe;
      form.querySelectorAll('.vibe-opt').forEach((x) => x.classList.toggle('on', x.dataset.vibe === input.value));
    }),
  );
}

const time = (s) => (s ? parseDate(s).getTime() : Infinity); // empty dates go last
const newest = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
const SORTS = {
  smart: { label: '⭐ Smart (zaroori pehle)', fn: (a, b) => (!!b.unread - !!a.unread) || ((isOpen(a) ? time(a.followUpAt) : Infinity) - (isOpen(b) ? time(b.followUpAt) : Infinity)) || newest(a, b) },
  followup: { label: '🔁 Follow-up date (jaldi wala pehle)', fn: (a, b) => time(a.followUpAt) - time(b.followUpAt) || newest(a, b) },
  appointment: { label: '🗓 Kab aayegi (appointment date)', fn: (a, b) => time(a.appointmentAt) - time(b.appointmentAt) || newest(a, b) },
  vibe: { label: '💭 Vibe (interested wale pehle)', fn: (a, b) => vibeRank(a) - vibeRank(b) || time(a.followUpAt) - time(b.followUpAt) || newest(a, b) },
  status: { label: '🏷 Status (New → Converted)', fn: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || time(a.followUpAt) - time(b.followUpAt) },
  newest: { label: '🆕 Nayi leads pehle', fn: newest },
  oldest: { label: '📜 Purani leads pehle', fn: (a, b) => newest(b, a) },
  lastcall: { label: '☎ Last call (haal hi wali pehle)', fn: (a, b) => String(b.lastCalledAt || '').localeCompare(String(a.lastCalledAt || '')) },
  name: { label: '🔤 Naam (A–Z)', fn: (a, b) => String(a.name || '').localeCompare(String(b.name || '')) },
};

// Search by name / city / issue / notes, or by phone number typed any way:
// "98765 43210", "+91 98765-43210", "098765…" or just the last few digits all find the same lead.
function matchesSearch(l, q) {
  if ([l.name, l.city, l.issues, l.goal, l.notes, l.vibeNote, l.phone, l.source, l.referredBy].some((v) => String(v || '').toLowerCase().includes(q))) return true;
  let qd = q.replace(/\D/g, '');
  if (qd.length < 3 || /[a-z\u0900-\u097F]/i.test(q)) return false; // only treat it as a number if it looks like one
  const pd = String(l.phone || '').replace(/\D/g, '');
  if (!pd) return false;
  if (pd.includes(qd)) return true;
  qd = qd.replace(/^0+/, '').replace(/^91(?=\d{10}$)/, ''); // drop leading 0 / country code
  const local = pd.replace(/^91(?=\d{10}$)/, '');
  return qd.length >= 3 && local.includes(qd);
}

function visibleLeads() {
  const q = S.search.toLowerCase();
  return S.leads
    .filter(FILTERS[S.filter].test)
    .filter((l) => !S.status || l.status === S.status)
    .filter((l) => !S.coach || l.ownerId === S.coach)
    .filter((l) => !q || matchesSearch(l, q))
    .sort(SORTS[S.sort]?.fn || SORTS.smart.fn);
}

/* ───────────── render ───────────── */
const STAT_ICONS = { all: '📋', new: '🆕', today: '📅', overdue: '⏰', upcoming: '🔜', converted: '🏆' };
// round avatar with the lead's initials; the colour comes from the name so it stays the same every time
function avatar(l) {
  const words = String(l.name || '').trim().split(/\s+/).filter(Boolean);
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() : '#';
  let h = 0;
  for (const ch of String(l.name || l.phone || '')) h = (h * 31 + ch.codePointAt(0)) % 360;
  return `<div class="avatar" style="--h:${h}" data-action="edit" data-id="${l.id}" aria-hidden="true">${esc(initials)}</div>`;
}

function renderStats() {
  const html = Object.entries(FILTERS)
    .map(([key, f]) => {
      const n = S.leads.filter(f.test).length;
      return `<button class="stat ${S.filter === key ? 'active' : ''} stat-${key}" data-action="filter" data-filter="${key}" title="${f.label}">
        <span class="stat-ic" aria-hidden="true">${STAT_ICONS[key] || '•'}</span><span class="stat-n">${n}</span><span class="stat-l">${f.label}</span></button>`;
    })
    .join('');
  $('stats').innerHTML = html;
}

function statusClass(s) {
  return 'st-' + s.toLowerCase().replace(/\s+/g, '-');
}

function renderLeads() {
  const list = visibleLeads();
  if (!list.length) {
    $('leadList').innerHTML = `<div class="empty">Koi lead nahi mili. <br><span class="muted">"+ Add Lead" se add kariye, ya WhatsApp connect kariye (Settings).</span></div>`;
    return;
  }
  $('leadList').innerHTML = list
    .map((l) => {
      const fk = isOpen(l) ? dayKind(l.followUpAt) : null;
      const health = [l.age && `${l.age} yrs`, l.height && fmtHeight(l.height, l.heightUnit), l.weight && `${l.weight} kg`, l.wantLoss ? `🎯 Lose ${l.wantLoss} kg` : l.targetWeight && `→ ${l.targetWeight} kg`, bmi(l) && `BMI ${bmi(l)}`]
        .filter(Boolean)
        .join(' · ');
      return `<article class="lead-card ${l.unread ? 'unread' : ''}">
        ${avatar(l)}
        <div class="lc-main" data-action="edit" data-id="${l.id}">
          <div class="lc-top">
            <span class="lc-name">${esc(l.name || 'Unknown')}</span>
            ${l.unread ? '<span class="dot" title="New WhatsApp message"></span>' : ''}
            <span class="badge ${statusClass(l.status)}">${esc(l.status)}</span>
            ${vibeOf(l.vibe) ? `<span class="badge vibe-badge vibe-${l.vibe}" title="${esc(vibeOf(l.vibe).hint + (l.vibeNote ? ' – ' + l.vibeNote : ''))}">${vibeOf(l.vibe).icon} ${esc(vibeOf(l.vibe).label)}</span>` : ''}
          </div>
          ${l.vibeNote ? `<div class="lc-vibe">💭 ${esc(l.vibeNote)}</div>` : ''}
          <div class="lc-sub">${esc(l.phone || '')}${l.city ? ' · ' + esc(l.city) : ''} · ${esc(sourceText(l))}${S.user.role === 'admin' ? ' · 👤 ' + esc(coachName(l.ownerId)) : ''}</div>
          ${health ? `<div class="lc-health">${esc(health)}${l.issues ? ' · 🩺 ' + esc(l.issues) : ''}</div>` : l.issues ? `<div class="lc-health">🩺 ${esc(l.issues)}</div>` : ''}
          <div class="lc-dates">
            ${l.followUpAt ? `<span class="date ${fk || ''}">🔁 Follow-up: ${esc(fmtLeadDate(l.followUpAt))}${fk === 'overdue' ? ' (overdue)' : fk === 'today' ? ' (today)' : ''}</span>` : ''}
            ${l.appointmentAt ? `<span class="date ${missedAppt(l) ? 'overdue' : 'appt'}">🗓 Visit/Appt: ${esc(fmtLeadDate(l.appointmentAt))}${missedAppt(l) ? ' (result log kariye)' : isOpen(l) && dayKind(l.appointmentAt) === 'today' ? ' (today)' : ''}</span>` : ''}
            ${l.lastCalledAt ? `<span class="date muted">☎ Last call: ${esc(fmtDate(l.lastCalledAt))}</span>` : ''}
          </div>
          ${l.lastMessage ? `<div class="lc-msg">💬 ${esc(l.lastMessage)}</div>` : ''}
        </div>
        <div class="lc-actions">
          <a class="btn sm" href="tel:${esc(l.phone || '')}" title="Phone call">📞 Call</a>
          <button class="btn sm" data-action="calllog" data-id="${l.id}" title="Call result & next follow-up">✅ Log call</button>
          <button class="btn sm wa" data-action="message" data-id="${l.id}" title="Generate WhatsApp message">💬 Message</button>
          <button class="btn sm" data-action="ask-ai" data-id="${l.id}" title="Ask AI about this lead" aria-label="Ask AI about this lead">${AI_ICON}</button>
        </div>
      </article>`;
    })
    .join('');
}

function renderChatLeadOptions() {
  const sel = $('chatLead');
  sel.innerHTML =
    '<option value="">— No specific lead —</option>' +
    S.leads
      .slice()
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map((l) => `<option value="${l.id}" ${l.id === S.chatLeadId ? 'selected' : ''}>${esc(l.name || l.phone)}</option>`)
      .join('');
}

function render() {
  renderStats();
  renderLeads();
  renderChatLeadOptions();
}

/* ───────────── modal ───────────── */
function openModal(title, html, wide = false) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = html;
  $('modal').querySelector('.modal').classList.toggle('wide', wide);
  $('modal').classList.remove('hidden');
  // always open at the top (the popup used to keep the old scroll position)
  const toTop = () => { $('modal').scrollTop = 0; $('modalBody').scrollTop = 0; };
  toTop();
  requestAnimationFrame(toTop);
}
function closeModal() {
  $('modal').scrollTop = 0;
  $('modal').classList.add('hidden');
  $('modalBody').innerHTML = '';
}

/* ───────────── lead form ───────────── */
function leadForm(l = {}) {
  const hUnit = l.heightUnit || localStorage.getItem('heightUnit') || 'ft';
  const isAdmin = S.user.role === 'admin';
  const opt = (v, cur) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`;
  const activity = (l.activity || [])
    .map((a) => `<li><span class="muted small">${esc(fmtDate(a.at))} · ${esc(a.by)}</span><br>${esc(a.text)}</li>`)
    .join('');
  return `<form id="leadForm" class="form-grid">
    <h4 class="span2">👤 Contact</h4>
    <div class="field"><label>Name</label><input name="name" value="${esc(l.name)}" /></div>
    <div class="field"><label>Phone (WhatsApp)</label><input name="phone" type="tel" inputmode="tel" autocomplete="off" value="${esc(l.phone)}" placeholder="9876543210" /></div>
    <div class="field"><label>City</label><input name="city" value="${esc(l.city)}" /></div>
    ${sourceField(l)}
    ${isAdmin ? `<div class="field span2"><label>Assigned coach</label><select name="ownerId">${S.users.filter((u) => u.active && u.status === 'approved').map((u) => `<option value="${u.id}" ${u.id === (l.ownerId || S.user.id) ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>` : ''}
    ${l.adInfo ? `<div class="span2 small muted">📣 Ad: ${esc(l.adInfo.headline || '')} ${esc(l.adInfo.url || '')}</div>` : ''}

    <h4 class="span2">🩺 Health details</h4>
    <div class="field"><label>Age</label><input name="age" type="number" min="1" value="${esc(l.age ?? '')}" /></div>
    <div class="field"><label>Gender</label><select name="gender"><option value=""></option>${['Female', 'Male', 'Other'].map((g) => opt(g, l.gender)).join('')}</select></div>
    <div class="field"><label>Height</label>
      <div class="height-row">
        <select name="heightUnit" id="hUnit" title="Unit">
          <option value="ft" ${hUnit === 'ft' ? 'selected' : ''}>feet</option>
          <option value="cm" ${hUnit === 'cm' ? 'selected' : ''}>cm</option>
        </select>
        <input name="height" id="hCm" type="number" step="0.1" min="0" placeholder="cm" value="${esc(l.height ?? '')}" />
        <input id="hFt" type="number" min="0" max="8" placeholder="ft" aria-label="Feet" />
        <input id="hIn" type="number" min="0" max="11.5" step="0.5" placeholder="inch" aria-label="Inches" />
      </div></div>
    <div class="field"><label>Current weight (kg)</label><input name="weight" type="number" step="0.1" value="${esc(l.weight ?? '')}" /></div>
    <div class="field"><label>Kitna weight loss karna chahte hain? (kg)</label><input name="wantLoss" type="number" step="0.5" min="0" placeholder="e.g. 10" value="${esc(l.wantLoss ?? '')}" /></div>
    <div class="field"><label>Target weight (kg)</label><input name="targetWeight" type="number" step="0.1" value="${esc(l.targetWeight ?? '')}" /></div>
    <div class="field"><label>BMI</label><input value="${esc(bmi(l))}" disabled id="bmiOut" /></div>
    <div class="field span2"><label>Health problems</label><input name="issues" value="${esc(l.issues)}" placeholder="e.g. Thyroid, PCOD, BP, diabetes, joint pain…" /></div>
    <div class="field span2"><label>Goal</label><input name="goal" value="${esc(l.goal)}" placeholder="e.g. Weight loss 10 kg, better energy…" /></div>

    <h4 class="span2">📅 Follow-up</h4>
    <div class="field span2"><label>Status (lead abhi kahan hai?)</label><select name="status">${statusOptions(l.status || 'New')}</select></div>
    ${dateTimeField('followUpAt', 'Agla follow-up kab karna hai?', l.followUpAt)}
    ${dateTimeField('appointmentAt', 'Lead kab aayegi? (appointment)', l.appointmentAt)}
    <div class="field span2 quick-dates">
      <span class="small muted">Quick follow-up:</span>
      <button type="button" class="chip" data-quick="0">Today evening</button>
      <button type="button" class="chip" data-quick="1">Tomorrow</button>
      <button type="button" class="chip" data-quick="3">+3 days</button>
      <button type="button" class="chip" data-quick="7">+1 week</button>
    </div>
    <div class="field span2"><label>Plan / package discussed</label><input name="plan" value="${esc(l.plan)}" /></div>
    <div class="field span2"><label>Notes</label><textarea name="notes" rows="3">${esc(l.notes)}</textarea></div>

    <h4 class="span2">💭 Lead ki vibe</h4>
    ${vibeField(l.vibe, l.vibeNote)}

    <div class="span2 form-actions sticky">
      ${l.id ? `<button type="button" class="btn danger" data-action="delete-lead" data-id="${l.id}">Delete</button>` : ''}
      <span class="grow"></span>
      ${l.id ? `<button type="button" class="btn wa" data-action="message" data-id="${l.id}">💬 Message</button>` : ''}
      <button type="submit" class="btn primary">Save</button>
    </div>

    ${l.id ? `<h4 class="span2">🕑 Activity</h4>
      <div class="span2 add-note"><input id="noteInput" placeholder="Add a note… (e.g. 'Husband se puch ke batayegi')" /><button type="button" class="btn sm" data-action="add-note" data-id="${l.id}">Add</button></div>
      <ul class="span2 activity">${activity || '<li class="muted">No activity yet</li>'}</ul>` : ''}
  </form>`;
}

/* lead source: a few fixed choices, "Reference" asks who sent them, "Other" is free text */
function sourceField(l) {
  const cur = l.source || 'Instagram Ad';
  const known = SOURCES.includes(cur);
  // older or automatic sources (e.g. "Instagram/FB Ad") stay selectable as they are
  const opts = [...SOURCES, ...(known || l.source === undefined ? [] : [cur]), 'Other'];
  const pick = known || l.source ? cur : 'Instagram Ad';
  return `<div class="field"><label>Source (lead kahan se aayi?)</label>
      <select name="sourceType" id="sourceType">${opts.map((s) => `<option value="${esc(s)}" ${s === pick ? 'selected' : ''}>${esc(SOURCE_HELP[s] || s)}</option>`).join('')}</select></div>
    <div class="field" id="refField"><label>Kiske reference se aayi?</label><input name="referredBy" value="${esc(l.referredBy)}" placeholder="Reference dene wale ka naam" /></div>
    <div class="field" id="sourceOtherField"><label>Source likhiye</label><input name="sourceOther" placeholder="e.g. Facebook, camp, event…" /></div>`;
}

function wireSource(form) {
  const type = form.elements.sourceType;
  const show = () => {
    $('refField').hidden = type.value !== 'Reference';
    $('sourceOtherField').hidden = type.value !== 'Other';
  };
  type.addEventListener('change', () => {
    show();
    const box = type.value === 'Reference' ? form.elements.referredBy : type.value === 'Other' ? form.elements.sourceOther : null;
    if (box) box.focus();
  });
  show();
}

function sourceBody(body) {
  const type = body.sourceType;
  body.source = type === 'Other' ? (body.sourceOther || '').trim() || 'Other' : type;
  if (type !== 'Reference') body.referredBy = '';
  delete body.sourceType;
  delete body.sourceOther;
}

/* date + time picker: date closes as soon as you pick a day, time is a simple list */

function dateTimeField(name, label, value, cls = '') {
  const [d, t] = String(value || '').split('T');
  const cur = slotOf(value);
  return `<div class="field ${cls}"><label>${label}</label>
    <div class="dt-row" data-dt="${name}">
      <input type="date" value="${esc(d || '')}" aria-label="Date" />
      <select aria-label="Time of day"><option value="">Time (optional)</option>${SLOTS.map((s) => `<option value="${s.value}" ${cur && cur.key === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
      <button type="button" class="icon-btn dt-clear" data-dt-clear title="Clear date">✕</button>
    </div>
    <input type="hidden" name="${name}" value="${esc(value || '')}" />
  </div>`;
}

function wireDateTimes(form) {
  form.querySelectorAll('[data-dt]').forEach((row) => {
    const hidden = form.elements[row.dataset.dt];
    const date = row.querySelector('input[type=date]');
    const time = row.querySelector('select');
    const sync = () => { hidden.value = date.value ? (time.value ? `${date.value}T${time.value}` : date.value) : ''; };
    date.addEventListener('click', () => { try { date.showPicker(); } catch {} });
    date.addEventListener('change', () => { sync(); date.blur(); });
    time.addEventListener('change', sync);
    row.querySelector('[data-dt-clear]').addEventListener('click', () => { date.value = ''; time.value = ''; sync(); });
    row._set = (d, t) => {
      const p = (n) => String(n).padStart(2, '0');
      date.value = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      if (t) time.value = t;
      sync();
    };
  });
}

function setQuickDate(form, days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  form.querySelector('[data-dt="followUpAt"]')._set(d, days === 0 ? '18:00' : '10:00');
}

function openLead(id) {
  const l = id ? S.leads.find((x) => x.id === id) : null;
  openModal(l ? l.name || 'Lead' : 'Add new lead', leadForm(l || {}), true);
  const form = $('leadForm');
  if (!l) requestAnimationFrame(() => form.querySelector('[name="name"]').focus({ preventScroll: true })); // new lead: start typing the name right away
  const upd = () => {
    const h = parseFloat(form.height.value), w = parseFloat(form.weight.value);
    $('bmiOut').value = h && w ? (w / (h / 100) ** 2).toFixed(1) : '';
  };
  form.height.addEventListener('input', upd);
  const syncFromLoss = () => {
    const w = parseFloat(form.weight.value), loss = parseFloat(form.wantLoss.value);
    if (w && loss) form.targetWeight.value = +(w - loss).toFixed(1);
  };
  const syncFromTarget = () => {
    const w = parseFloat(form.weight.value), t = parseFloat(form.targetWeight.value);
    if (w && t && w > t) form.wantLoss.value = +(w - t).toFixed(1);
  };
  form.wantLoss.addEventListener('input', syncFromLoss);
  form.targetWeight.addEventListener('input', syncFromTarget);
  form.weight.addEventListener('input', () => (form.wantLoss.value ? syncFromLoss() : syncFromTarget()));
  // height: feet+inch boxes write the cm value into the real "height" field
  const hUnit = $('hUnit'), hCm = $('hCm'), hFt = $('hFt'), hIn = $('hIn');
  const cmToFtIn = () => {
    const cm = parseFloat(hCm.value);
    if (!cm) { hFt.value = ''; hIn.value = ''; return; }
    const totalIn = Math.round((cm / 2.54) * 2) / 2;
    hFt.value = Math.floor(totalIn / 12);
    hIn.value = +(totalIn % 12).toFixed(1);
  };
  const ftInToCm = () => {
    const ft = parseFloat(hFt.value) || 0, inch = parseFloat(hIn.value) || 0;
    hCm.value = ft || inch ? ((ft * 12 + inch) * 2.54).toFixed(1) : '';
    upd();
  };
  const showUnit = () => {
    const ft = hUnit.value === 'ft';
    hCm.hidden = ft; hFt.hidden = !ft; hIn.hidden = !ft;
    if (ft) cmToFtIn();
    localStorage.setItem('heightUnit', hUnit.value);
  };
  hUnit.addEventListener('change', showUnit);
  hFt.addEventListener('input', ftInToCm);
  hIn.addEventListener('input', ftInToCm);
  showUnit();
  form.weight.addEventListener('input', upd);
  wireDateTimes(form);
  wireVibe(form);
  wireSource(form);
  form.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => setQuickDate(form, Number(b.dataset.quick))));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries(fd.entries());
    sourceBody(body);
    const send = () => (l ? api(`/api/leads/${l.id}`, { method: 'PUT', body }) : api('/api/leads', { method: 'POST', body }));
    try {
      const { lead } = await send().catch((err) => {
        if (!err.duplicate) throw err;
        if (!confirm(`⚠️ ${err.message}\n\nPhir bhi save karein?`)) return {}; // form stays open, nothing is lost
        body.allowDuplicate = true;
        return send();
      });
      if (!lead) return;
      if (l) Object.assign(l, lead);
      else S.leads.push(lead);
      closeModal();
      render();
      toast('Saved ✓');
    } catch (err) {
      toast(err.message, true);
    }
  });
  if (l && l.unread) markRead(l);
}

async function markRead(l) {
  try {
    const { lead } = await api(`/api/leads/${l.id}`, { method: 'PUT', body: { unread: false } });
    Object.assign(l, lead);
    render();
  } catch {}
}

/* ───────────── quick call log ───────────── */
function openCallLog(id) {
  const l = S.leads.find((x) => x.id === id);
  if (!l) return;
  openModal(`Call log – ${l.name || l.phone}`, `<form id="callForm" class="form-grid">
    <div class="field span2"><label>Call ke baad lead kahan hai?</label><select name="status">${statusOptions(l.status === 'New' || l.status === 'No Answer' ? 'Follow-up' : l.status)}</select></div>
    ${dateTimeField('followUpAt', 'Agla follow-up kab?', l.followUpAt)}
    ${dateTimeField('appointmentAt', 'Lead kab aayegi? (appointment)', l.appointmentAt)}
    <div class="field span2 quick-dates">
      <span class="small muted">Quick follow-up:</span>
      <button type="button" class="chip" data-quick="0">Today evening</button>
      <button type="button" class="chip" data-quick="1">Tomorrow</button>
      <button type="button" class="chip" data-quick="3">+3 days</button>
      <button type="button" class="chip" data-quick="7">+1 week</button>
    </div>
    <div class="field span2"><label>What happened on the call?</label><textarea name="logNote" rows="3" placeholder="e.g. Interested, Saturday 11 baje aayegi. Thyroid hai."></textarea></div>
    ${vibeField(l.vibe, l.vibeNote)}
    <div class="span2 form-actions sticky"><span class="grow"></span>
      <button type="button" class="btn" data-action="calllog-noanswer">📵 Didn't pick up</button>
      <button type="submit" class="btn primary">Save & send message →</button>
    </div>
  </form>`);
  const form = $('callForm');
  wireDateTimes(form);
  wireVibe(form);
  form.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => setQuickDate(form, Number(b.dataset.quick))));

  const saveCall = async (body, templateId) => {
    try {
      const { lead } = await api(`/api/leads/${l.id}`, { method: 'PUT', body });
      Object.assign(l, lead);
      render();
      toast('Call logged ✓');
      openMessage(l.id, templateId);
    } catch (err) {
      toast(err.message, true);
    }
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(form).entries());
    saveCall({ ...b, logType: 'call' }, b.status === 'Call Back' ? 'call_back' : b.appointmentAt ? 'after_call' : 'followup_gentle');
  });
  form.querySelector('[data-action="calllog-noanswer"]').addEventListener('click', () => {
    const b = Object.fromEntries(new FormData(form).entries());
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    const status = l.status === 'New' || l.status === 'No Answer' ? 'No Answer' : l.status;
    saveCall({ status, vibe: b.vibe, vibeNote: b.vibeNote, followUpAt: b.followUpAt || toLocalInput(d), logNote: '📵 Call not answered' + (b.logNote ? ' – ' + b.logNote : ''), logType: 'call' }, 'no_answer');
  });
}

/* ───────────── message generator ───────────── */
function fillTemplate(text, l, extra = {}) {
  const dateSrc = extra.dateSrc || l.appointmentAt || l.followUpAt;
  const d = parseDate(dateSrc);
  const slot = slotOf(dateSrc);
  const lang = /[\u0900-\u097F]/.test(text) ? 'hindi' : S.lang === 'english' ? 'english' : 'hinglish';
  const toLose = l.wantLoss || (l.weight && l.targetWeight && l.weight > l.targetWeight ? +(l.weight - l.targetWeight).toFixed(1) : '');
  const vals = {
    name: l.name ? l.name.split(' ')[0] : '',
    coach: coachName(l.ownerId) || S.user.name,
    date: d && !isNaN(d) ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '',
    time: slot ? slot[lang] : '',
    height: fmtHeight(l.height, l.heightUnit),
    weight: l.weight || '',
    target: l.targetWeight || (l.weight && l.wantLoss ? +(l.weight - l.wantLoss).toFixed(1) : ''),
    toLose,
    bmi: bmi(l),
    issues: l.issues || '',
    goal: l.goal || '',
    age: l.age || '',
  };
  const PH = { name: '[Name]', date: '[Date]', time: '[Time]', height: '[Height]', weight: '[Weight]', target: '[Target weight]', toLose: '[X]', bmi: '[BMI]', issues: '[Health concerns]', goal: '[Goal]', age: '[Age]' };
  return timeWords(text).replace(/\{height\}\s*(cm|सेमी)/g, '{height}').replace(/\{(\w+)\}/g, (m, k) => (k in vals ? (vals[k] === '' ? PH[k] || '[...]' : String(vals[k])) : m));
}

function allTemplates() {
  const defaults = DEFAULT_TEMPLATES.map((t) => ({ id: t.id, title: t.title, text: t[S.lang] || t.hinglish, custom: false }));
  const custom = S.templates.map((t) => ({ id: t.id, title: '⭐ ' + t.title, text: t.text, custom: true, mine: t.ownerId === S.user.id }));
  return [...defaults, ...custom];
}

function openMessage(id, templateId) {
  const l = S.leads.find((x) => x.id === id);
  if (!l) return;
  let current = templateId || (l.appointmentAt ? 'appt_confirm' : l.status === 'No Answer' ? 'no_answer' : l.status === 'Call Back' ? 'call_back' : l.called ? 'followup_gentle' : 'welcome');

  const draw = () => {
    const list = allTemplates();
    if (!list.some((t) => t.id === current)) current = list[0].id;
    const t = list.find((x) => x.id === current);
    openModal(`WhatsApp message – ${l.name || l.phone}`, `
      <div class="msg-wrap">
        <div class="tpl-list">
          <div class="lang-tabs">
            ${['hinglish', 'hindi', 'english'].map((g) => `<button class="chip ${S.lang === g ? 'active' : ''}" data-lang="${g}">${g === 'hinglish' ? 'Hinglish' : g === 'hindi' ? 'हिंदी' : 'English'}</button>`).join('')}
          </div>
          ${list.map((x) => `<button class="tpl ${x.id === current ? 'active' : ''}" data-tpl="${x.id}">${esc(x.title)}</button>`).join('')}
        </div>
        <div class="tpl-edit">
          <div class="small muted">Date/time ke liye use hoga: <b>${esc(fmtLeadDate(l.appointmentAt || l.followUpAt) || 'none set')}</b> · [ ] wali jagah edit kar lijiye.</div>
          <textarea id="msgText" rows="14">${esc(fillTemplate(t.text, l))}</textarea>
          <div class="form-actions">
            ${t.custom && (t.mine || S.user.role === 'admin') ? `<button class="btn sm danger" data-action="del-tpl" data-tid="${t.id}">Delete template</button>` : ''}
            <button class="btn sm" data-action="save-tpl">⭐ Save as my template</button>
            <button class="btn sm" data-action="improve-ai" data-id="${l.id}">${AI_ICON} Improve with AI</button>
            <span class="grow"></span>
            <button class="btn" data-action="copy-msg">📋 Copy</button>
            <a class="btn wa" id="waLink" target="_blank" rel="noopener">Open in WhatsApp ↗</a>
          </div>
        </div>
      </div>`, true);

    const ta = $('msgText');
    const updLink = () => ($('waLink').href = `https://wa.me/${waNumber(l.phone)}?text=${encodeURIComponent(ta.value)}`);
    ta.addEventListener('input', updLink);
    updLink();

    $('modalBody').querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => { current = b.dataset.tpl; draw(); }));
    $('modalBody').querySelectorAll('[data-lang]').forEach((b) =>
      b.addEventListener('click', () => { S.lang = b.dataset.lang; localStorage.setItem('msgLang', S.lang); draw(); }),
    );
    $('modalBody').querySelector('[data-action="copy-msg"]').addEventListener('click', () => copy(ta.value));
    $('modalBody').querySelector('[data-action="save-tpl"]').addEventListener('click', async () => {
      const title = prompt('Template ka naam? (Note: {name}, {date}, {time}, {weight} jaise placeholders text mein use kar sakte hain)');
      if (!title) return;
      const shared = S.user.role === 'admin' && confirm('Share this template with all coaches?');
      try {
        const { template } = await api('/api/templates', { method: 'POST', body: { title, text: ta.value, shared } });
        S.templates.push(template);
        current = template.id;
        toast('Template saved ⭐');
        draw();
      } catch (err) { toast(err.message, true); }
    });
    const del = $('modalBody').querySelector('[data-action="del-tpl"]');
    if (del) del.addEventListener('click', async () => {
      if (!confirm('Delete this template?')) return;
      try {
        await api(`/api/templates/${del.dataset.tid}`, { method: 'DELETE' });
        S.templates = S.templates.filter((x) => x.id !== del.dataset.tid);
        current = '';
        draw();
      } catch (err) { toast(err.message, true); }
    });
    $('modalBody').querySelector('[data-action="improve-ai"]').addEventListener('click', () => {
      const text = ta.value;
      closeModal();
      openChat(l.id);
      sendChat(`Is WhatsApp message ko aur better, warm aur personal bana do (same language mein, short rakho):\n\n${text}`);
    });
  };
  draw();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied 📋');
  } catch {
    toast('Copy failed – select text manually', true);
  }
}

/* ───────────── AI chat ───────────── */
const CHIPS = [
  'Kal ke appointment ka reminder likho',
  'Lead reply nahi kar rahi – gentle follow-up',
  'Lead bol rahi hai "price zyada hai" – kya bolein?',
  'Lead ne aane ka bola tha par aayi nahi',
  'Health summary message with weight loss target',
  'Motivation message for a new client',
];

const nl2br = (s) => esc(s).replace(/\n/g, '<br>');

function renderChips() {
  // suggestions: shown when chat is empty, otherwise collapsed into one small button
  const open = S.chat.length === 0 || S.chipsOpen;
  $('chips').innerHTML = open
    ? CHIPS.map((c) => `<button class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('') +
      (S.chat.length ? '<button class="chip chip-close" data-chat-act="chips-close" title="Hide">✕</button>' : '')
    : '<button class="link small" data-chat-act="chips-open">💡 Suggestions dikhayein</button>';
  $('chips').classList.toggle('collapsed', !open);
}

function renderChat() {
  renderChips();
  const lead = S.leads.find((l) => l.id === S.chatLeadId);
  const busy = S.chatBusy;
  const html = S.chat.map((m, i) => {
    if (m.role === 'user') {
      if (S.editing === i) {
        return `<div class="bubble me editing">
          <textarea id="editBox" rows="3">${esc(m.content)}</textarea>
          <div class="bubble-actions right">
            <button class="link small" data-chat-act="edit-cancel">Cancel</button>
            <button class="btn sm primary" data-chat-act="edit-save" data-i="${i}">Save & send</button>
          </div></div>`;
      }
      return `<div class="bubble me">${nl2br(m.content)}
        ${m.failed ? '<div class="bubble-note err">⚠️ Jawab nahi aaya. Retry dabaiye.</div>' : ''}
        <div class="bubble-actions right">
          ${busy ? '' : `<button class="link small" data-chat-act="edit" data-i="${i}">✏️ Edit</button>
          <button class="link small" data-chat-act="retry" data-i="${i}">🔄 Retry</button>`}
        </div></div>`;
    }
    return `<div class="bubble bot">${nl2br(m.content)}
      ${m.note ? `<div class="bubble-note">💡 ${esc(m.note)}</div>` : ''}
      <div class="bubble-actions">
        <button class="link small" data-copy="${i}">📋 Copy</button>
        ${lead && lead.phone ? `<a class="link small" target="_blank" rel="noopener" href="https://wa.me/${waNumber(lead.phone)}?text=${encodeURIComponent(m.content)}">💬 WhatsApp</a>` : ''}
        ${busy ? '' : `<button class="link small" data-chat-act="retry" data-i="${i - 1}" title="Isi sawaal ka naya jawab">🔄 Dusra version</button>`}
      </div>
      ${S.aiMode === 'offline' ? `<button class="btn sm claude-btn" data-chat-act="claude" data-i="${i - 1}">✨ Claude se likhwayein (best quality)</button>` : ''}
      </div>`;
  }).join('');

  const banner = S.aiMode === 'offline'
    ? `<div class="ai-banner">⚠️ Abhi <b>basic mode</b> hai — ye asli AI nahi, sirf ready templates hain, isliye har situation nahi samajhta.
        ${S.user.role === 'admin' ? '<button class="link small" data-action="settings">Free Gemini AI on kariye →</button>' : 'Admin se kahiye Settings mein free AI key laga dein.'}</div>`
    : '';
  $('chatMsgs').innerHTML = banner +
    (html || `<div class="muted small chat-empty">Kisi bhi situation ke liye custom message banwaiye. Upar lead select karenge to uski details (naam, weight, dates, issues) apne aap use hongi.</div>`) +
    (busy ? '<div class="bubble bot typing">Likh raha hoon…</div>' : '');
  if (S.editing == null) $('chatMsgs').scrollTop = $('chatMsgs').scrollHeight;
  else $('editBox')?.focus();
}

function setAiMode(mode) {
  const labels = { offline: '⚠️ Basic mode (asli AI nahi)', gemini: '✨ Gemini AI (free)', claude: '✨ Claude AI' };
  $('aiMode').textContent = labels[mode] || '';
  if (S.aiMode !== mode) { S.aiMode = mode; renderChat(); }
}

function openChat(leadId) {
  document.body.classList.add('chat-open');
  if (leadId !== undefined && leadId !== S.chatLeadId) {
    S.chatLeadId = leadId;
    S.chat = [];
    S.editing = null;
    renderChatLeadOptions();
  }
  renderChat();
}

// Ask for a reply to the last (user) message in S.chat
async function requestReply(retry = 0) {
  const last = S.chat.at(-1);
  if (!last || last.role !== 'user') return;
  last.failed = false;
  S.chatBusy = true;
  S.editing = null;
  renderChat();
  try {
    const history = S.chat.map((m) => ({ role: m.role, content: m.content, raw: m.raw }));
    const { reply, raw, note, mode } = await api('/api/ai/chat', { method: 'POST', body: { messages: history, leadId: S.chatLeadId, retry } });
    S.chat.push({ role: 'assistant', content: reply, raw, note });
    if (mode) setAiMode(mode);
  } catch (err) {
    last.failed = true;
    toast(err.message, true);
  } finally {
    S.chatBusy = false;
    renderChat();
  }
}

function sendChat(text) {
  text = text.trim();
  if (!text || S.chatBusy) return;
  S.chat.push({ role: 'user', content: text });
  S.chipsOpen = false;
  requestReply(0);
}

// Re-ask the question at index i (drops everything after it) — gives a different version each time
function retryAt(i) {
  const m = S.chat[i];
  if (!m || m.role !== 'user' || S.chatBusy) return;
  m.tries = (m.tries || 0) + 1;
  S.chat = S.chat.slice(0, i + 1);
  requestReply(m.tries);
}

// Free "best quality" path: open the coach's own Claude with a ready prompt (question + lead + coach profile)
function claudePrompt(question) {
  const u = S.user;
  const l = S.leads.find((x) => x.id === S.chatLeadId);
  const lines = [
    'Mujhe ek WhatsApp message likh ke do jo main seedha apni lead ko bhej sakun.',
    '',
    `Main ek health coach / nutritionist hoon. Mera naam: ${u.name}${u.businessName ? `, business: ${u.businessName}` : ''}.`,
  ];
  if (l) {
    const d = [
      l.name && `Naam: ${l.name}`,
      l.age && `Age: ${l.age}`,
      l.height && `Height: ${fmtHeight(l.height, l.heightUnit)}`,
      l.weight && `Weight: ${l.weight} kg`,
      l.wantLoss && `Weight loss goal: ${l.wantLoss} kg`,
      l.targetWeight && `Target weight: ${l.targetWeight} kg`,
      l.issues && `Health problems: ${l.issues}`,
      l.goal && `Goal: ${l.goal}`,
      l.plan && `Program / plan discussed: ${l.plan}`,
      `Status: ${l.status}`,
      l.followUpAt && `Next follow-up: ${fmtLeadDate(l.followUpAt)}`,
      l.appointmentAt && `Appointment: ${fmtLeadDate(l.appointmentAt)}`,
      l.notes && `Notes: ${l.notes}`,
      vibeOf(l.vibe) && `Call pe kaisa laga: ${vibeOf(l.vibe).label}${l.vibeNote ? ' – ' + l.vibeNote : ''}`,
    ].filter(Boolean);
    lines.push('', 'Lead ki details:', ...d.map((x) => '- ' + x));
  }
  lines.push(
    '',
    `Situation: ${question}`,
    '',
    'Message professional, warm aur chhota ho, usi bhasha mein jisme maine likha hai. Sirf message do, explanation nahi. Jo detail nahi pata uske liye [Name] / [Time] jaisa placeholder rakho. Time sirf subah / dopahar / shaam mein likho.',
  );
  return lines.join('\n');
}

async function openInClaude(question) {
  if (!question) return;
  const prompt = claudePrompt(question);
  try { await navigator.clipboard.writeText(prompt); } catch {}
  window.open(`https://claude.ai/new?q=${encodeURIComponent(prompt)}`, '_blank', 'noopener');
  toast('Claude khul raha hai ✨ Agar sawaal apne aap na dikhe to Ctrl+V karke Enter dabaiye.');
}

function saveEdit(i) {
  const text = ($('editBox')?.value || '').trim();
  if (!text) return toast('Sawaal khaali nahi ho sakta', true);
  S.chat = S.chat.slice(0, i);
  S.chat.push({ role: 'user', content: text });
  requestReply(0);
}

$('chatMsgs').parentElement.addEventListener('click', (e) => {
  const b = e.target.closest('[data-chat-act]');
  if (!b) return;
  const i = Number(b.dataset.i);
  switch (b.dataset.chatAct) {
    case 'chips-open': S.chipsOpen = true; renderChips(); break;
    case 'chips-close': S.chipsOpen = false; renderChips(); break;
    case 'edit': S.editing = i; renderChat(); break;
    case 'edit-cancel': S.editing = null; renderChat(); break;
    case 'edit-save': saveEdit(i); break;
    case 'retry': retryAt(i); break;
    case 'claude': openInClaude(S.chat[i]?.content || ''); break;
  }
});
$('chatMsgs').addEventListener('keydown', (e) => {
  if (e.target.id === 'editBox' && e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    saveEdit(S.editing);
  }
});

/* ───────────── super admin: team, approvals, login history ───────────── */
const roleLabel = (u) => (u.role === 'admin' ? 'Super Admin' : 'Coach');
const ago = (iso) => (iso ? fmtDate(iso) : '—');

function pendingCount() {
  return S.users.filter((u) => u.status === 'pending' || (u.resetRequestedAt && u.status === 'approved')).length;
}
function updateTeamBadge() {
  if (S.user.role !== 'admin') return;
  const n = pendingCount();
  $('teamBtn').innerHTML = `👥<span class="lbl"> Team</span>${n ? `<span class="badge count">${n}</span>` : ''}`;
  $('teamBtn').setAttribute('aria-label', 'Team');
}
async function reloadUsers() {
  const { users } = await api('/api/users');
  S.users = users;
  populateCoachFilter();
  updateTeamBadge();
}

function coachStats(id) {
  const mine = S.leads.filter((l) => l.ownerId === id);
  return {
    total: mine.length,
    called: mine.filter((l) => l.called).length,
    today: mine.filter(FILTERS.today.test).length,
    overdue: mine.filter(FILTERS.overdue.test).length,
    converted: mine.filter(FILTERS.converted.test).length,
  };
}

const RESULT_LABEL = {
  success: ['✅ Login', 'res-success'],
  logout: ['↩ Logout', 'muted'],
  wrong_password: ['❌ Wrong password', 'res-fail'],
  pending: ['⏳ Tried (pending)', 'res-fail'],
  rejected: ['⛔ Tried (rejected)', 'res-fail'],
  disabled: ['⛔ Tried (disabled)', 'res-fail'],
  signup_request: ['📝 Sign-up request', 'muted'],
  reset_request: ['🔑 Forgot password', 'muted'],
};

async function openTeam(tab) {
  await reloadUsers().catch(() => {});
  const pend = S.users.filter((u) => u.status === 'pending');
  const resets = S.users.filter((u) => u.resetRequestedAt && u.status === 'approved');
  tab = tab || (pend.length || resets.length ? 'requests' : 'coaches');
  const tabs = `<div class="tabs">
    <button class="chip ${tab === 'requests' ? 'active' : ''}" data-tab="requests">⏳ Requests${pend.length + resets.length ? ` (${pend.length + resets.length})` : ''}</button>
    <button class="chip ${tab === 'coaches' ? 'active' : ''}" data-tab="coaches">👥 Coaches</button>
    <button class="chip ${tab === 'logins' ? 'active' : ''}" data-tab="logins">🔐 Login history</button>
    <a class="chip" href="/api/backup" download title="Saara data ek file mein apne computer par save kariye">💾 Backup download</a>
  </div>`;

  let body = '';
  if (tab === 'requests') {
    body =
      (pend.length
        ? '<h4>New sign-up requests</h4>' + pend.map((u) => `<div class="pending-card">
            <div class="grow"><b>${esc(u.name)}</b> <span class="badge pending">pending</span><br>
              <span class="small">${esc(u.email)}${u.phone ? ' · 📱 ' + esc(u.phone) : ''}</span><br>
              <span class="small muted">Request: ${esc(ago(u.createdAt))}${u.signupNote ? ' · “' + esc(u.signupNote) + '”' : ''}</span></div>
            <button class="btn sm primary" data-team="approve" data-uid="${u.id}">✓ Approve</button>
            <button class="btn sm danger" data-team="reject" data-uid="${u.id}">✕ Reject</button></div>`).join('')
        : '') +
      (resets.length
        ? '<h4>Forgot-password requests</h4>' + resets.map((u) => `<div class="pending-card">
            <div class="grow"><b>${esc(u.name)}</b> · <span class="small">${esc(u.email)}${u.phone ? ' · 📱 ' + esc(u.phone) : ''}</span><br>
              <span class="small muted">Requested: ${esc(ago(u.resetRequestedAt))}</span></div>
            <button class="btn sm primary" data-team="reset" data-uid="${u.id}">🔑 Set new password</button>
            <button class="btn sm" data-team="dismiss" data-uid="${u.id}">Ignore</button></div>`).join('')
        : '') ||
      '<p class="muted">Koi pending request nahi hai. 🎉</p>';
  } else if (tab === 'coaches') {
    const rows = S.users
      .filter((u) => u.status !== 'pending')
      .map((u) => {
        const st = coachStats(u.id);
        const state = u.status === 'rejected' ? '<span class="badge rejected">rejected</span>' : u.active ? '✅' : '⛔ disabled';
        return `<tr>
          <td><b>${esc(u.name)}</b> <span class="small muted">${roleLabel(u)}</span><br><span class="small muted">${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</span></td>
          <td>${state}</td>
          <td class="nowrap small">Total <b>${st.total}</b> · Called ${st.called}<br><span class="date today">Today ${st.today}</span> · <span class="date overdue">Overdue ${st.overdue}</span> · Won ${st.converted}</td>
          <td class="small">${esc(ago(u.lastLoginAt))}<br><span class="muted">${esc(u.lastLoginDevice || '')}</span></td>
          <td class="nowrap">
            <button class="btn sm" data-team="view" data-uid="${u.id}">📋 Leads</button>
            <button class="btn sm" data-team="logs" data-uid="${u.id}">🔐 Logins</button>
            ${u.id === S.user.id ? '' : `
              ${u.status === 'rejected' ? `<button class="btn sm" data-team="approve" data-uid="${u.id}">Approve</button>` : `<button class="btn sm" data-team="toggle" data-uid="${u.id}">${u.active ? 'Disable' : 'Enable'}</button>`}
              <button class="btn sm" data-team="reset" data-uid="${u.id}">Reset password</button>
              <button class="btn sm danger" data-team="delete" data-uid="${u.id}">Delete</button>`}
          </td></tr>`;
      })
      .join('');
    body = `<div class="table-wrap"><table class="table"><thead><tr><th>Coach</th><th>Active</th><th>Follow-ups</th><th>Last login</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <h4>Coach ko seedha add kariye (bina request ke)</h4>
      <form id="addUser" class="form-grid">
        <div class="field"><label>Name</label><input name="name" required /></div>
        <div class="field"><label>Email (login ID)</label><input name="email" type="email" required /></div>
        <div class="field"><label>Temporary password</label><input name="password" required minlength="6" /></div>
        <div class="field form-actions"><span class="grow"></span><button class="btn primary">Add coach</button></div>
      </form>`;
  } else {
    const filterId = openTeam.logUser || '';
    const { logs } = await api('/api/login-logs' + (filterId ? `?userId=${encodeURIComponent(filterId)}` : '')).catch(() => ({ logs: [] }));
    body = `<div class="field" style="max-width:300px;margin-bottom:10px"><label>Kiska dekhna hai?</label>
        <select id="logUser"><option value="">Sab log</option>${S.users.map((u) => `<option value="${u.id}" ${u.id === filterId ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Kab</th><th>Kaun</th><th>Kya hua</th><th>Device</th><th>IP</th></tr></thead><tbody>
      ${logs.map((l) => { const [txt, cls] = RESULT_LABEL[l.result] || [l.result, '']; return `<tr>
          <td class="small nowrap">${esc(fmtDate(l.at))}</td>
          <td class="small">${esc(l.name || '—')}<br><span class="muted">${esc(l.email)}</span></td>
          <td class="small ${cls}">${txt}</td>
          <td class="small">${esc(l.device)}</td>
          <td class="small muted">${esc(l.ip)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Abhi koi record nahi</td></tr>'}
      </tbody></table></div>`;
  }

  openModal('👑 Super Admin – Team', tabs + body, true);
  const mb = $('modalBody');
  mb.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.tab !== 'logins') openTeam.logUser = ''; openTeam(b.dataset.tab); }));
  const lu = $('logUser');
  if (lu) lu.addEventListener('change', () => { openTeam.logUser = lu.value; openTeam('logins'); });

  const add = $('addUser');
  if (add) add.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/users', { method: 'POST', body: Object.fromEntries(new FormData(add).entries()) });
      toast('Coach added ✓');
      openTeam('coaches');
    } catch (err) { toast(err.message, true); }
  });

  mb.querySelectorAll('[data-team]').forEach((b) =>
    b.addEventListener('click', async () => {
      const u = S.users.find((x) => x.id === b.dataset.uid);
      const put = (body) => api(`/api/users/${u.id}`, { method: 'PUT', body });
      try {
        switch (b.dataset.team) {
          case 'approve': await put({ status: 'approved' }); toast(`${u.name} approved ✓ Ab wo login kar sakte hain.`); break;
          case 'reject': if (!confirm(`${u.name} ki request reject karein?`)) return; await put({ status: 'rejected' }); break;
          case 'toggle': await put({ active: !u.active }); break;
          case 'dismiss': await put({ clearReset: true }); break;
          case 'reset': {
            const pw = prompt(`${u.name} ka naya password likhiye (kam se kam 6 characters).\nPhir ye password unhe WhatsApp pe bata dijiye.`);
            if (!pw) return;
            await put({ password: pw });
            toast('Password set ✓ Ab coach ko bata dijiye.');
            break;
          }
          case 'delete':
            if (!confirm(`${u.name} ko delete karein? Unki leads aapke paas aa jayengi.`)) return;
            await api(`/api/users/${u.id}`, { method: 'DELETE' });
            await loadLeads();
            break;
          case 'view':
            S.coach = u.id; S.filter = 'all';
            populateCoachFilter(); closeModal(); render();
            toast(`${u.name} ki leads dikh rahi hain`);
            return;
          case 'logs':
            openTeam.logUser = u.id;
            return openTeam('logins');
        }
        openTeam(b.dataset.team === 'approve' || b.dataset.team === 'reject' || b.dataset.team === 'dismiss' ? 'requests' : 'coaches');
      } catch (err) { toast(err.message, true); }
    }),
  );
}

/* ───────────── profile ───────────── */
function openProfile() {
  const u = S.user;
  const f = (name, label, type = 'text', ph = '') => `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(u[name] || '')}" placeholder="${ph}" /></div>`;
  openModal('👤 My Profile', `
    <form id="profileForm" class="form-grid">
      <div class="span2 small muted">Role: <b>${roleLabel(u)}</b> · Account banaya: ${esc(fmtDate(u.createdAt, false))}</div>
      <h4 class="span2">Basic details</h4>
      ${f('name', 'Full name (messages mein yahi naam jayega)')}
      ${f('email', 'Email (login ID)', 'email')}
      ${f('phone', 'Mobile number', 'tel', '9876543210')}
      ${f('city', 'City')}
      ${f('businessName', 'Business / brand name', 'text', 'e.g. FitLife Nutrition')}
      ${f('qualification', 'Qualification', 'text', 'e.g. Certified Nutritionist')}
      ${f('experience', 'Experience', 'text', 'e.g. 5 years')}
      ${f('instagram', 'Instagram handle', 'text', '@yourhandle')}
      <div class="field span2"><label>About me</label><textarea name="bio" rows="3">${esc(u.bio || '')}</textarea></div>
      <h4 class="span2">${u.hasPassword === false ? 'Password banaiye (optional, Google ke bina login ke liye)' : 'Change password'}</h4>
      ${u.hasPassword === false ? '' : `<div class="field"><label>Current password</label><div class="pw-wrap"><input name="currentPassword" type="password" autocomplete="current-password" /><button type="button" class="pw-eye" data-eye>👁</button></div></div>`}
      <div class="field"><label>New password</label><div class="pw-wrap"><input name="newPassword" type="password" autocomplete="new-password" minlength="6" /><button type="button" class="pw-eye" data-eye>👁</button></div></div>
      <div class="span2 form-actions"><span class="grow"></span><button class="btn primary">Save profile</button></div>
    </form>`, true);
  $('modalBody').querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
    const i = b.previousElementSibling;
    i.type = i.type === 'password' ? 'text' : 'password';
    b.textContent = i.type === 'password' ? '👁' : '🙈';
  }));
  $('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    if (!body.newPassword) { delete body.newPassword; delete body.currentPassword; }
    try {
      const { user } = await api('/api/me', { method: 'PUT', body });
      applyMe(user);
      closeModal();
      toast('Profile saved ✓');
    } catch (err) { toast(err.message, true); }
  });
}

function applyMe(user) {
  S.user = user;
  const mine = S.users.find((x) => x.id === user.id);
  if (mine) Object.assign(mine, user);
  $('whoami').textContent = `${user.name} · ${roleLabel(user)}`;
}

/* ───────────── WhatsApp settings ───────────── */
async function aiSettingsHtml() {
  if (S.user.role !== 'admin') return '';
  const st = await api('/api/ai/settings').catch(() => null);
  if (!st) return '';
  const status = st.mode === 'gemini' ? '✅ <b>Gemini AI chal raha hai</b> (free)' : st.mode === 'claude' ? '✅ <b>Claude AI chal raha hai</b>' : '⚠️ <b>Abhi basic mode hai — asli AI nahi.</b> Neeche free Gemini key daaliye.';
  return `<div class="ai-box">
    <h4>${AI_ICON} AI Assistant (sab coaches ke liye)</h4>
    <p class="small">${status}</p>
    <div class="setup-box small">
      <b>Free Gemini key kaise milegi (2 minute, card nahi lagta):</b><br>
      1. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> kholiye → Google account se login.<br>
      2. <b>Create API key</b> dabaiye → key copy kariye (AIza… se shuru hoti hai).<br>
      3. Neeche paste karke <b>Test & Save</b> dabaiye. Bas! Restart ki zaroorat nahi.
    </div>
    <div class="key-row">
      <input id="geminiKey" placeholder="${st.gemini ? 'Saved: ' + esc(st.gemini) : 'Gemini key paste kariye (AIza...)'}" autocomplete="off" />
      <button type="button" class="btn primary" data-ai-save="gemini">Test & Save</button>
      ${st.gemini && !st.geminiFromEnv ? '<button type="button" class="btn danger" data-ai-remove="gemini">Remove</button>' : ''}
    </div>
    <details class="small"><summary>Paid Claude key (optional, sabse acche messages)</summary>
      <p class="muted">console.anthropic.com se key (card lagta hai, ~₹1/message). Gemini key ho to pehle Gemini use hota hai.</p>
      <div class="key-row">
        <input id="claudeKey" placeholder="${st.claude ? 'Saved: ' + esc(st.claude) : 'sk-ant-...'}" autocomplete="off" />
        <button type="button" class="btn" data-ai-save="claude">Test & Save</button>
        ${st.claude && !st.claudeFromEnv ? '<button type="button" class="btn danger" data-ai-remove="claude">Remove</button>' : ''}
      </div>
    </details>
  </div>`;
}

function wireAiSettings() {
  $('modalBody').querySelectorAll('[data-ai-save]').forEach((b) => b.addEventListener('click', async () => {
    const provider = b.dataset.aiSave;
    const key = $(provider === 'gemini' ? 'geminiKey' : 'claudeKey').value.trim();
    if (!key) return toast('Pehle key paste kariye', true);
    b.disabled = true; b.textContent = 'Testing…';
    try {
      const r = await api('/api/ai/settings', { method: 'PUT', body: { provider, key } });
      setAiMode(r.mode);
      toast('✅ Key chal rahi hai! AI ab sab coaches ke liye on hai.');
      openSettings();
    } catch (err) {
      toast(err.message, true);
      b.disabled = false; b.textContent = 'Test & Save';
    }
  }));
  $('modalBody').querySelectorAll('[data-ai-remove]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Ye key hata dein?')) return;
    try {
      const r = await api('/api/ai/settings', { method: 'PUT', body: { provider: b.dataset.aiRemove, key: '' } });
      setAiMode(r.mode);
      openSettings();
    } catch (err) { toast(err.message, true); }
  }));
}

async function openSettings() {
  const u = S.user;
  const hook = `${location.origin}/webhook/whatsapp`;
  const aiHtml = await aiSettingsHtml();
  openModal('⚙️ Settings', `<div class="setup-box cal-box">${calendarSettingsHtml()}</div>` + aiHtml + `
    <form id="settingsForm" class="form-grid">
      <h4 class="span2">📱 WhatsApp</h4>
      <div class="field"><label>My WhatsApp number</label><input name="whatsappNumber" value="${esc(u.whatsappNumber)}" placeholder="919876543210" /></div>
      <div class="field"><label>WhatsApp Cloud API – Phone Number ID</label><input name="whatsappPhoneNumberId" value="${esc(u.whatsappPhoneNumberId)}" placeholder="e.g. 123456789012345" /></div>
      <div class="span2 small muted setup-box">
        <b>Auto lead capture setup (ek baar):</b><br>
        1. <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">Meta for Developers</a> pe app banaiye → WhatsApp product add kariye → business number add kariye.<br>
        2. WhatsApp → Configuration → Webhook:<br>
        &nbsp;&nbsp;Callback URL: <code>${esc(hook)}</code> <button type="button" class="link small" data-copytext="${esc(hook)}">copy</button><br>
        &nbsp;&nbsp;Verify token: jo <code>.env</code> mein <code>WHATSAPP_VERIFY_TOKEN</code> rakha hai.<br>
        3. Webhook fields mein <b>messages</b> subscribe kariye.<br>
        4. WhatsApp → API Setup se <b>Phone Number ID</b> copy karke upar daaliye.<br>
        <i>Note: server internet pe public hona chahiye (localhost pe webhook nahi chalega).</i>
      </div>
      <div class="span2 form-actions"><span class="grow"></span><button class="btn primary">Save</button></div>
    </form>`, true);
  $('modalBody').querySelectorAll('[data-copytext]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copytext)));
  wireAiSettings();
  wireCalendarSettings();
  $('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { user } = await api('/api/me', { method: 'PUT', body: Object.fromEntries(new FormData(e.target).entries()) });
      applyMe(user);
      closeModal();
      toast('Settings saved ✓');
    } catch (err) { toast(err.message, true); }
  });
}

function populateCoachFilter() {
  const sel = $('coachFilter');
  if (S.user.role !== 'admin') return;
  sel.hidden = false;
  sel.innerHTML = '<option value="">All coaches</option>' + S.users.filter((u) => u.status !== 'pending').map((u) => `<option value="${u.id}" ${S.coach === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('');
}

/* ───────────── events ───────────── */
document.addEventListener('click', async (e) => {
  const chip = e.target.closest('[data-chip]');
  if (chip) return sendChat(chip.dataset.chip);
  const cp = e.target.closest('[data-copy]');
  if (cp) return copy(S.chat[Number(cp.dataset.copy)]?.content || '');

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;
  switch (action) {
    case 'filter': // a stat button starts fresh: an old search or status choice must not hide its leads
      S.filter = el.dataset.filter;
      S.search = ''; $('search').value = '';
      S.status = ''; $('statusFilter').value = '';
      render();
      break;
    case 'add': openLead(null); break;
    case 'edit': openLead(id); break;
    case 'calllog': openCallLog(id); break;
    case 'message': openMessage(id); break;
    case 'ask-ai': openChat(id); break;
    case 'toggle-chat': document.body.classList.toggle('chat-open'); renderChat(); break;
    case 'clear-chat': S.chat = []; S.editing = null; S.chipsOpen = false; renderChat(); break;
    case 'close-modal': closeModal(); break;
    case 'team': openTeam(); break;
    case 'settings': openSettings(); break;
    case 'profile': openProfile(); break;
    case 'logout':
      await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
      location.replace('/login.html');
      break;
    case 'delete-lead':
      if (!confirm('Delete this lead permanently?')) return;
      try {
        await api(`/api/leads/${id}`, { method: 'DELETE' });
        S.leads = S.leads.filter((l) => l.id !== id);
        closeModal();
        render();
        toast('Deleted');
      } catch (err) { toast(err.message, true); }
      break;
    case 'add-note': {
      const v = $('noteInput').value.trim();
      if (!v) return;
      try {
        const { lead } = await api(`/api/leads/${id}`, { method: 'PUT', body: { logNote: v } });
        Object.assign(S.leads.find((l) => l.id === id), lead);
        openLead(id);
      } catch (err) { toast(err.message, true); }
      break;
    }
  }
});

$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
$('search').addEventListener('input', (e) => { S.search = e.target.value; renderLeads(); });
$('statusFilter').addEventListener('change', (e) => { S.status = e.target.value; renderLeads(); });
$('sortBy').addEventListener('change', (e) => { S.sort = e.target.value; localStorage.setItem('sortBy', S.sort); renderLeads(); });
$('coachFilter').addEventListener('change', (e) => { S.coach = e.target.value; renderLeads(); });
$('chatLead').addEventListener('change', (e) => { S.chatLeadId = e.target.value; S.chat = []; S.editing = null; renderChat(); });
$('chatForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('chatInput').value; $('chatInput').value = ''; sendChat(v); });
$('chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('chatForm').requestSubmit(); }
});

/* ───────────── init ───────────── */
async function loadLeads() {
  const { leads } = await api('/api/leads');
  S.leads = leads;
  render();
  checkReminders();
}

async function init() {
  const status = await api('/api/auth/status');
  if (!status.user) return location.replace('/login.html');
  S.user = status.user;
  $('teamBtn').hidden = S.user.role !== 'admin';
  $('statusFilter').innerHTML += STATUSES.map((s) => `<option value="${s}">${STATUS_HELP[s]}</option>`).join('');
  if (!SORTS[S.sort]) S.sort = 'smart';
  $('sortBy').innerHTML = Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${k === S.sort ? 'selected' : ''}>Sort: ${v.label}</option>`).join('');
  if (window.innerWidth > 1100) document.body.classList.add('chat-open');

  const [{ users }, { templates }] = await Promise.all([api('/api/users'), api('/api/templates')]);
  S.users = users;
  S.templates = templates;
  applyMe(S.user);
  populateCoachFilter();
  updateTeamBadge();
  initReminders();
  initCalendar();
  await loadLeads();
  renderChat();
  api('/api/ai/status').then((s) => setAiMode(s.mode)).catch(() => {});

  // refresh every 30s so new WhatsApp leads appear without reloading
  setInterval(() => {
    if (!$('modal').classList.contains('hidden')) return;
    loadLeads().catch(() => {});
    if (S.user.role === 'admin') reloadUsers().catch(() => {});
  }, 30000);
}

init().catch((err) => toast(err.message, true));
