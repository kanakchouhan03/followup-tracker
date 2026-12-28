/* FollowUp Tracker – free reminders (no service, no key, no cost)
   Three times a day (subah 10, dopahar 2, shaam 6) the app shows who still has to be followed up:
   as a strip on the page, and as a computer notification when "Reminder" is switched on.
   Works while the app is open in a browser tab, even if that tab is in the background. */
const REMIND = { on: 'reminderOn', shown: 'reminderShown' };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const canNotify = () => 'Notification' in window;
const remindersOn = () => store.get(REMIND.on) === '1' && canNotify() && Notification.permission === 'granted';

// Is this date due by the given time of day? A date without a time counts from the morning.
function dueBySlot(s, slotNo) {
  if (dayKind(s) !== 'today') return false;
  const slot = slotOf(s);
  return !slot || SLOTS.indexOf(slot) <= slotNo;
}

// Only the logged-in person's own leads, so an admin is not reminded about every coach's list.
function reminderList(slotNo) {
  const mine = S.leads.filter((l) => l.ownerId === S.user.id && isOpen(l));
  const overdue = mine.filter(FILTERS.overdue.test);
  const today = mine.filter((l) => !overdue.includes(l) && (dueBySlot(l.followUpAt, slotNo) || dueBySlot(l.appointmentAt, slotNo)));
  return { overdue, today };
}

function reminderText({ overdue, today }) {
  const all = [...overdue, ...today];
  const names = all.slice(0, 3).map((l) => l.name || l.phone || 'Unknown').join(', ');
  const parts = [];
  if (today.length) parts.push(`${today.length} aaj ke`);
  if (overdue.length) parts.push(`${overdue.length} overdue`);
  return {
    title: `${all.length} follow-up baaki: ${parts.join(', ')}`,
    body: names + (all.length > 3 ? ` aur ${all.length - 3} aur` : ''),
  };
}

function showDue(filter) {
  S.filter = filter;
  S.search = ''; $('search').value = '';
  S.status = ''; $('statusFilter').value = '';
  if (S.user.role === 'admin') { S.coach = S.user.id; populateCoachFilter(); }
  closeModal();
  hideStrip();
  render();
}
const hideStrip = () => { $('remindStrip').hidden = true; };

function showReminder(list) {
  const { title, body } = reminderText(list);
  const filter = list.overdue.length ? 'overdue' : 'today';
  $('remindTitle').textContent = title;
  $('remindBody').textContent = body;
  $('remindGo').onclick = () => showDue(filter);
  $('remindStrip').hidden = false;
  if (!remindersOn()) return;
  try {
    const n = new Notification(title, { body, icon: '/favicon.svg', tag: 'followup-reminder' });
    n.onclick = () => { window.focus(); showDue(filter); n.close(); };
  } catch {} // phone browsers refuse this kind of notification; the strip above still shows
}

// Each time of day is shown once per day. Opened late? Only the latest one shows, not all three.
function checkReminders() {
  if (!S.user) return;
  const h = new Date().getHours();
  const slotNo = SLOTS.findLastIndex((s) => h >= parseInt(s.value, 10));
  if (slotNo < 0) return;
  const key = `${S.user.id}:${toLocalInput(new Date()).slice(0, 10)}:${SLOTS[slotNo].key}`;
  if (store.get(REMIND.shown) === key) return;
  store.set(REMIND.shown, key);
  const list = reminderList(slotNo);
  if (list.overdue.length || list.today.length) showReminder(list);
}

function drawReminderButton() {
  const on = remindersOn();
  $('remindBtn').innerHTML = `${on ? '🔔' : '🔕'}<span class="remind-label"> Reminder: ${on ? 'On' : 'Off'}</span>`;
  $('remindBtn').title = on ? 'Reminder on hai' : 'Reminder on kariye';
  $('remindBtn').setAttribute('aria-label', $('remindBtn').title);
}

async function toggleReminders() {
  if (remindersOn()) {
    store.set(REMIND.on, '0');
    toast('Reminder band ho gaya');
  } else if (!canNotify()) {
    toast('Is browser mein notification nahi chalta. Reminder app ke andar hi dikhega.', true);
  } else if ((await Notification.requestPermission()) !== 'granted') {
    toast('Browser ne notification block kiya hai. Address bar ke lock icon se Notifications "Allow" kariye.', true);
  } else {
    store.set(REMIND.on, '1');
    toast('Reminder on ✓ Subah 10, dopahar 2 aur shaam 6 baje yaad dilayenge');
    const list = reminderList(SLOTS.length - 1);
    if (list.overdue.length || list.today.length) showReminder(list);
  }
  drawReminderButton();
}

// called once by app.js when the page is ready
function initReminders() {
  $('remindBtn').addEventListener('click', toggleReminders);
  $('remindClose').addEventListener('click', hideStrip);
  drawReminderButton();
}
