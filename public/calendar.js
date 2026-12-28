/* FollowUp Tracker – Google Calendar connection (uses S, $, api, toast, esc and applyMe from app.js)
   Each person connects their own Google account. Their follow-ups and appointments then appear in a
   "FollowUp Tracker" calendar, and the Google Calendar app on their phone reminds them. */
const CAL_DISMISS = 'calendarAskDismissed';
const gStatus = () => S.user?.google || {};

function calendarSettingsHtml() {
  const g = gStatus();
  if (!g.available) {
    return `<h4>📅 Google Calendar</h4>
      <p class="small muted">Abhi set nahi hai. ${S.user.role === 'admin' ? 'README mein "Google Calendar" wale steps dekhiye (GOOGLE_CLIENT_ID aur GOOGLE_CLIENT_SECRET chahiye).' : 'Admin se kahiye.'}</p>`;
  }
  if (g.connected && !g.needsReconnect) {
    return `<h4>📅 Google Calendar</h4>
      <p class="small">✅ Juda hua hai. Aapke follow-up aur appointment <b>FollowUp Tracker</b> calendar mein aate hain, aur phone pe Google Calendar app yaad dilata hai (30 minute pehle aur time pe). Har subah 9:30 baje din ka summary bhi aata hai.</p>
      <button class="btn sm" type="button" id="gcalOff">Calendar hataiye</button>`;
  }
  return `<h4>📅 Google Calendar</h4>
    <p class="small">${g.needsReconnect ? '⚠️ Google se connection toot gaya hai. Dobara jodiye.' : 'Follow-up ka notification phone pe chahiye? Apna Google Calendar jodiye.'}
      App aapke Google account mein ek alag <b>FollowUp Tracker</b> calendar banayega. Aapke baaki events na dekhe jaate hain, na badle jaate hain. Calendar mein sirf lead ka naam, number aur status jaata hai.</p>
    <a class="btn sm primary" href="/api/google/connect">📅 Google Calendar jodiye</a>`;
}

function wireCalendarSettings() {
  const off = $('gcalOff');
  if (!off) return;
  off.addEventListener('click', async () => {
    if (!confirm('FollowUp Tracker calendar aapke Google account se hat jayega (uske saare events bhi). Theek hai?')) return;
    try {
      const { user } = await api('/api/google/disconnect', { method: 'POST' });
      applyMe(user);
      showCalendarAsk();
      toast('Google Calendar hata diya');
      openSettings();
    } catch (err) { toast(err.message, true); }
  });
}

function showCalendarAsk() {
  const g = gStatus();
  const strip = $('gcalStrip');
  const dismissed = localStorage.getItem(CAL_DISMISS) === S.user.id;
  strip.hidden = !g.available || (g.connected && !g.needsReconnect) || (dismissed && !g.needsReconnect);
  $('gcalText').textContent = g.needsReconnect ? 'Google Calendar ka connection toot gaya hai. Dobara jodiye, warna notification nahi aayenge.' : 'Follow-up ka notification phone pe paane ke liye apna Google Calendar jodiye.';
}

// called once by app.js after login
function initCalendar() {
  const msg = new URLSearchParams(location.search).get('google');
  if (msg) {
    history.replaceState(null, '', location.pathname);
    if (msg === 'connected') toast('✅ Google Calendar jud gaya. Follow-up thodi der mein calendar mein dikhne lagenge.');
    else toast(msg, true);
  }
  $('gcalClose').addEventListener('click', () => {
    try { localStorage.setItem(CAL_DISMISS, S.user.id); } catch {}
    $('gcalStrip').hidden = true;
  });
  showCalendarAsk();
}
