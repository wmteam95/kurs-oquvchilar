/* KS Students — oflayn kurs o'quvchilari ilovasi */
'use strict';

const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = (Cap && Cap.Plugins) || {};
const APP_VERSION = '1.1.0';
const VPROJECTS_SYNC_URL = 'https://vprojects.uz/api/v1/sync/ks-students';
const LOYIHALAR_URL = 'https://umaxmudov.uz/loyihalar';
const TOKEN_KEY = 'vprojects_token';

/* ---------- yordamchilar ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => toISO(new Date());
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); };
const addMonths = (s, n) => { const d = parseISO(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return toISO(d); };
const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000); // b - a
const fmtDate = s => { if (!s) return '—'; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
const fmtMoney = n => Math.round(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ');
const fmtShort = n => { n = n || 0; if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace('.', ',') + ' mln'; if (Math.abs(n) >= 1e3) return Math.round(n / 1e3) + ' ming'; return String(Math.round(n)); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s || '').toLowerCase().replace(/[ʻʼ'`‘’]/g, '').replace(/\s+/g, ' ').trim();
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktyabr', 'noyabr', 'dekabr'];
const MSHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const PALETTE = ['#0E7C6B', '#E8A33D', '#3D6FE8', '#B4508C', '#6B7280', '#7FC3B6'];

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600); }

const ICON = {
  home: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'
};
const ico = (n, size = 22, color = 'currentColor', sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- ma'lumotlar bazasi ---------- */
const DEFAULT_SETTINGS = {
  tariffs: [{ name: 'Mustaqil', price: 0 }, { name: 'Sinov+', price: 0 }, { name: 'Ustoz+', price: 0 }],
  extPercent: 50, accessStartYear: 2026, accessMonths: 12, defaultDueDays: 30, repeatDays: 7, notifyHour: 10,
  donationPct: 10, donationOn: true,
  lists: { gender: ['Erkak', 'Ayol'], activity: ['Talaba', 'Ishchi', 'Talaba/Ishchi', 'Uy bekasi', 'Ishsiz', 'Ustoz', "O'quvchi"], region: ['Andijon', 'Buxoro', "Farg'ona", 'Jizzax', 'Namangan', 'Navoiy', 'Qashqadaryo', 'QQR', 'Samarqand', 'Sirdaryo', 'Surxondaryo', 'Toshkent', 'Toshkent v.', 'Xorazm', 'Rossiya', 'Chet elda'] },
  pinHash: null, lastBackup: null
};
const emptyDb = () => ({ version: 1, settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), students: [], charges: [], payments: [], donations: [] });
let db = emptyDb();

async function loadDb() {
  let raw = null;
  try { raw = isNative ? (await P.Preferences.get({ key: 'db' })).value : localStorage.getItem('kurs_db'); } catch (e) { console.error(e); }
  if (raw) { try { db = migrate(JSON.parse(raw)); } catch (e) { console.error(e); db = emptyDb(); } }
}
function migrate(d) {
  const e = emptyDb();
  d.settings = Object.assign(e.settings, d.settings || {});
  d.settings.lists = Object.assign(e.settings.lists, (d.settings && d.settings.lists) || {});
  for (const k of ['students', 'charges', 'payments', 'donations']) d[k] = d[k] || [];
  return d;
}
let saveTimer = null;
async function saveDb() {
  const raw = JSON.stringify(db);
  try { if (isNative) await P.Preferences.set({ key: 'db', value: raw }); else localStorage.setItem('kurs_db', raw); } catch (e) { console.error(e); toast('Saqlashda xato!'); }
  clearTimeout(saveTimer); saveTimer = setTimeout(scheduleNotifications, 400);
}

/* ---------- hisob-kitob ---------- */
const S = id => db.students.find(s => s.id === id);
const chargePaid = ch => db.payments.filter(p => p.chargeId === ch.id).reduce((a, p) => a + p.amount, 0);
const chargeDebt = ch => Math.max(0, ch.amount - chargePaid(ch));
const studentCharges = sid => db.charges.filter(c => c.studentId === sid).sort((a, b) => a.date.localeCompare(b.date));
const studentDebt = sid => studentCharges(sid).reduce((a, c) => a + chargeDebt(c), 0);
const studentPayments = sid => { const ids = new Set(studentCharges(sid).map(c => c.id)); return db.payments.filter(p => ids.has(p.chargeId)).sort((a, b) => b.date.localeCompare(a.date)); };

function accessEnd(s) {
  const y = parseISO(s.joinDate).getFullYear();
  if (y < db.settings.accessStartYear) return null; // cheksiz
  let end = addMonths(s.joinDate, db.settings.accessMonths);
  const exts = db.charges.filter(c => c.studentId === s.id && c.kind === 'extension').sort((a, b) => a.date.localeCompare(b.date));
  for (const e of exts) end = e.newEnd || end;
  return end;
}
function daysLeft(s) { const e = accessEnd(s); return e === null ? null : diffDays(today(), e); }
function studentState(s) {
  if (s.status === 'expelled') return 'expelled';
  const d = daysLeft(s);
  if (d !== null && d < 0) return 'expired';
  return 'active';
}
function age(s) { return s.birthYear ? new Date().getFullYear() - s.birthYear : null; }

// qarz bosqichi: upcoming | overdue | decision
function debtStage(ch) {
  const t = today();
  if (ch.dueDate > t) return 'upcoming';
  if (diffDays(ch.dueDate, t) >= db.settings.repeatDays) return 'decision';
  return 'overdue';
}
function openDebts() {
  const out = [];
  for (const ch of db.charges) {
    const s = S(ch.studentId); if (!s || s.status === 'expelled') continue;
    const debt = chargeDebt(ch); if (debt <= 0) continue;
    out.push({ ch, s, debt, stage: debtStage(ch) });
  }
  return out;
}
const totalIncome = (from, to) => db.payments.filter(p => (!from || p.date >= from) && (!to || p.date <= to)).reduce((a, p) => a + p.amount, 0);

/* ---------- eslatmalar ---------- */
function hashId(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000; }
async function scheduleNotifications() {
  if (!isNative || !P.LocalNotifications) return;
  const LN = P.LocalNotifications;
  try {
    const pend = await LN.getPending();
    if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    const list = []; const now = Date.now(); const H = db.settings.notifyHour;
    for (const { ch, s, debt } of openDebts()) {
      const d1 = parseISO(ch.dueDate); d1.setHours(H, 0, 0, 0);
      const d2 = parseISO(addDays(ch.dueDate, db.settings.repeatDays)); d2.setHours(H, 0, 0, 0);
      const what = ch.kind === 'extension' ? 'dostup uzaytirish' : 'kurs';
      if (d1.getTime() > now) list.push({ id: hashId(ch.id + 'a'), title: `${s.name} — ${fmtMoney(debt)} so'm qarz`, body: `To'lash muddati bugun (${what}). Yozib qo'ying.`, schedule: { at: d1, allowWhileIdle: true }, extra: { sid: s.id } });
      if (d2.getTime() > now) list.push({ id: hashId(ch.id + 'b'), title: `${s.name} — ${fmtMoney(debt)} so'm qarz`, body: `2-eslatma. Muddat ${fmtDate(ch.dueDate)} da tugagan. Qaror qabul qiling.`, schedule: { at: d2, allowWhileIdle: true }, extra: { sid: s.id } });
    }
    if (list.length) await LN.schedule({ notifications: list.slice(0, 400) });
  } catch (e) { console.error('notif', e); }
}
async function askNotifPermission() {
  if (!isNative || !P.LocalNotifications) return;
  try { const st = await P.LocalNotifications.checkPermissions(); if (st.display !== 'granted') await P.LocalNotifications.requestPermissions(); } catch (e) { console.error(e); }
}

/* ---------- holat va navigatsiya ---------- */
const ui = { tab: 'home', stack: [], filter: 'active', search: '', sort: 'new', year: null, locked: false, pin: '' };
function go(view) { ui.stack.push(view); render(); window.scrollTo(0, 0); }
function back() { if (picker.open) { closePicker(); return true; } if ($('#modal-root').innerHTML) { closeModal(); return true; } if (ui.stack.length) { ui.stack.pop(); render(); return true; } if (ui.tab !== 'home') { ui.tab = 'home'; render(); return true; } return false; }
function setTab(t) { ui.tab = t; ui.stack = []; render(); window.scrollTo(0, 0); }

function render() {
  if (ui.locked) { $('#app').innerHTML = lockView(); return; }
  const v = ui.stack[ui.stack.length - 1];
  let html;
  if (v) html = v.name === 'student' ? studentView(v.id) : v.name === 'form' ? formView(v.id) : v.name === 'donations' ? donationsView() : v.name === 'lists' ? listsView() : '';
  else html = { home: homeView, students: studentsView, income: incomeView, debts: debtsView, settings: settingsView }[ui.tab]();
  $('#app').innerHTML = html + (v ? '' : navView());
  if (!v && ui.tab === 'students') renderStudentList();
  if (v && v.name === 'form') bindForm(v.id);
}
function navView() {
  const t = [['home', 'Asosiy', 'home'], ['students', "O'quvchilar", 'users'], ['income', 'Tushum', 'chart'], ['debts', 'Qarzlar', 'card'], ['settings', 'Sozlamalar', 'gear']];
  return `<nav class="tabs">${t.map(([k, l, i]) => `<button class="${ui.tab === k ? 'on' : ''}" data-tab="${k}">${ico(i)}${l}</button>`).join('')}</nav>`;
}

/* ---------- Asosiy ---------- */
function homeView() {
  const st = db.students; const d = new Date();
  if (!st.length) return `<div class="screen"><div class="top"><div><div class="sub">${DAYS[d.getDay()]}, ${fmtDate(today())}</div><h1>Asosiy</h1></div></div>
  <div class="card"><div class="empty"><b>Hali o'quvchi yo'q</b>Sozlamalar → «Excel'dan import» orqali mavjud ro'yxatni yuklang yoki «O'quvchilar» bo'limida birinchi o'quvchini qo'shing.</div>
  <button class="btn" data-act="goImport">Excel'dan import qilish</button></div></div>`;
  const studying = st.filter(s => studentState(s) === 'active').length;
  const expelled = st.filter(s => s.status === 'expelled').length;
  const monthStart = toISO(new Date(d.getFullYear(), d.getMonth(), 1));
  const newThisMonth = st.filter(s => s.joinDate >= monthStart).length;
  const income = totalIncome(); const paidCount = st.filter(s => studentPayments(s.id).length).length;
  const debts = openDebts(); const debtors = new Set(debts.map(x => x.s.id)).size; const debtSum = debts.reduce((a, x) => a + x.debt, 0);
  // jins
  const g = {}; st.forEach(s => { const k = s.gender || "Ko'rsatilmagan"; g[k] = (g[k] || 0) + 1; });
  const gk = Object.keys(g).sort((a, b) => g[b] - g[a]); let acc = 0;
  const conic = gk.map((k, i) => { const a = acc; acc += g[k] / st.length * 100; return `${['#3D6FE8', '#E8A33D', '#9AA1AD'][i] || '#9AA1AD'} ${a}% ${acc}%`; }).join(',');
  // yosh
  const groups = [['<18', 0, 17], ['18–24', 18, 24], ['25–34', 25, 34], ['35–44', 35, 44], ['45+', 45, 200]];
  const gc = groups.map(([l, a, b]) => st.filter(s => { const x = age(s); return x !== null && x >= a && x <= b; }).length);
  const gmax = Math.max(1, ...gc); const ages = st.map(age).filter(x => x !== null); const avgAge = ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : '—';
  // tarif
  const tc = {}; st.forEach(s => { tc[s.tariff || '—'] = (tc[s.tariff || '—'] || 0) + 1; });
  const tk = Object.keys(tc).sort((a, b) => tc[b] - tc[a]);
  // hudud
  const rc = {}; st.forEach(s => { if (s.region) rc[s.region] = (rc[s.region] || 0) + 1; });
  const rk = Object.keys(rc).sort((a, b) => rc[b] - rc[a]).slice(0, 5); const rmax = rk.length ? rc[rk[0]] : 1;
  return `<div class="screen">
  <div class="top"><div><div class="sub">${DAYS[d.getDay()]}, ${fmtDate(today())}</div><h1>Asosiy</h1></div>
  ${db.settings.pinHash ? `<button class="iconbtn round" data-act="lockNow" aria-label="Ilovani qulflash">${ico('lock', 20)}</button>` : ''}</div>
  <div class="kpis">
    <button class="kpi" data-act="filter" data-f="active"><div class="l">Hozir o'qiyapti</div><div class="v">${studying}</div><div class="s acc">+${newThisMonth} shu oy</div></button>
    <button class="kpi" data-act="filter" data-f="all"><div class="l">Jami o'qigan</div><div class="v">${st.length}</div><div class="s">${expelled} ta chetlatilgan</div></button>
    <button class="kpi" data-tab="income"><div class="l">Jami tushum</div><div class="v">${fmtShort(income).replace(/ (mln|ming)/, ' <small>$1</small>')}</div><div class="s acc">Batafsil →</div></button>
    <button class="kpi ${debtors ? 'warn' : ''}" data-tab="debts"><div class="l">Qarzdorlar</div><div class="v">${debtors} <small>ta</small></div><div class="s">Jami ${fmtShort(debtSum)} so'm →</div></button>
  </div>
  <div style="margin:14px 16px 0;display:grid;grid-template-columns:130px minmax(0,1fr);gap:10px">
    <div class="card" style="margin:0;padding:14px"><h2>Jinsi</h2>
      <div class="donut" style="background:conic-gradient(${conic})"><div>${st.length}</div></div>
      <div class="legend" style="margin-top:0;font-size:12px;gap:4px">${gk.map((k, i) => `<div class="row"><span><span class="dot" style="background:${['#3D6FE8', '#E8A33D', '#9AA1AD'][i] || '#9AA1AD'};margin-right:6px"></span>${esc(k)}</span><b>${g[k]}</b></div>`).join('')}</div></div>
    <div class="card" style="margin:0;padding:14px;display:flex;flex-direction:column"><div class="row"><h2>Yoshi</h2><span class="small muted">o'rtacha ${avgAge}</span></div>
      <div class="vbars" style="height:120px">${gc.map((c, i) => `<div class="c"><span>${c}</span><div class="b" style="height:${Math.round(c / gmax * 90)}px;${c === gmax ? 'background:#0E7C6B' : ''}"></div></div>`).join('')}</div>
      <div class="vlabels">${groups.map(x => `<span>${x[0]}</span>`).join('')}</div></div>
  </div>
  <div class="card"><h2>Tariflar</h2>
    <div class="stack">${tk.map((k, i) => `<div style="width:${tc[k] / st.length * 100}%;background:${PALETTE[i % 6]}"></div>`).join('')}</div>
    <div class="legend">${tk.map((k, i) => `<div class="row"><span><span class="dot" style="background:${PALETTE[i % 6]}"></span>${esc(k)}</span><span>${tc[k]} · ${Math.round(tc[k] / st.length * 100)}%</span></div>`).join('')}</div></div>
  ${rk.length ? `<div class="card"><h2 style="margin-bottom:12px">Top hududlar</h2><div style="display:flex;flex-direction:column;gap:8px">${rk.map(k => `<div class="hbar"><span>${esc(k)}</span><div class="b" style="width:${rc[k] / rmax * 100}%"></div><span style="text-align:right">${rc[k]}</span></div>`).join('')}</div></div>` : ''}
  ${db.settings.donationOn ? donationCard() : ''}
  </div>`;
}
function donationStats() { const need = totalIncome() * db.settings.donationPct / 100; const done = db.donations.reduce((a, x) => a + x.amount, 0); return { need, done, left: need - done }; }
function donationCard() {
  const { need, done, left } = donationStats();
  return `<div class="card"><div class="row"><h2>Ehson · ${db.settings.donationPct}%</h2><button class="btn o sm" style="height:36px;border-radius:18px" data-act="addDonation">+ Ehson</button></div>
  <div class="grid3" style="margin-top:12px"><div><div class="lbl">Kerak</div><div class="val">${fmtShort(need)}</div></div><div><div class="lbl">Qilindi</div><div class="val">${fmtShort(done)}</div></div><div><div class="lbl">Qoldi</div><div class="val ${left > 0 ? 'acc' : ''}">${fmtShort(Math.max(0, left))}</div></div></div>
  <button class="link" style="padding:10px 0 0" data-act="openDonations">Ehsonlar tarixi →</button></div>`;
}

/* ---------- O'quvchilar ---------- */
const FILTERS = [['active', "O'qiyapti"], ['debt', 'Qarzdor'], ['access', 'Dostup (kam qolgan)'], ['expired', 'Dostup tugagan'], ['expelled', 'Chetlatilgan'], ['all', 'Hammasi']];
function filterStudents(f) {
  const st = db.students; const debtIds = new Set(openDebts().map(x => x.s.id));
  switch (f) {
    case 'active': return st.filter(s => studentState(s) === 'active');
    case 'debt': return st.filter(s => debtIds.has(s.id));
    case 'access': return st.filter(s => studentState(s) === 'active' && daysLeft(s) !== null);
    case 'expired': return st.filter(s => studentState(s) === 'expired');
    case 'expelled': return st.filter(s => s.status === 'expelled');
    default: return st.slice();
  }
}
function studentsView() {
  return `<div class="screen">
  <div class="top"><h1>O'quvchilar <span class="muted" style="font-size:16px;font-weight:500">${db.students.length}</span></h1></div>
  <label class="search">${ico('search', 18, '#5B6270')}<input id="q" placeholder="Ism, hudud yoki izoh" aria-label="Qidirish" value="${esc(ui.search)}"></label>
  <div class="chips">${FILTERS.map(([k, l]) => `<button class="chip ${ui.filter === k ? 'on' : ''}" data-act="filter" data-f="${k}">${l} ${filterStudents(k).length}</button>`).join('')}</div>
  <div class="row small muted" style="padding:0 16px 8px"><span id="cnt"></span>
  <select id="sort" aria-label="Saralash" style="border:0;background:transparent;color:var(--muted);font-size:12px">
   <option value="new" ${ui.sort === 'new' ? 'selected' : ''}>Yangi qo'shilgan ↓</option><option value="old" ${ui.sort === 'old' ? 'selected' : ''}>Eski ↑</option>
   <option value="name" ${ui.sort === 'name' ? 'selected' : ''}>Ism A–Z</option><option value="days" ${ui.sort === 'days' ? 'selected' : ''}>Dostup: kam qolgan ↑</option><option value="debt" ${ui.sort === 'debt' ? 'selected' : ''}>Qarz ↓</option></select></div>
  <div class="list" id="slist"></div>
  </div><button class="fab" data-act="newStudent" aria-label="Yangi o'quvchi qo'shish">${ico('plus', 24, '#fff', 2.5)}</button>`;
}
function renderStudentList() {
  const q = norm(ui.search);
  let arr = filterStudents(ui.filter);
  if (q) arr = arr.filter(s => norm(`${s.name} ${s.region} ${s.activity} ${s.note} ${s.tariff}`).includes(q));
  const sort = ui.filter === 'access' && ui.sort === 'new' ? 'days' : ui.sort;
  const dl = s => { const d = daysLeft(s); return d === null ? 1e9 : d; };
  arr.sort({ new: (a, b) => b.joinDate.localeCompare(a.joinDate) || b.num - a.num, old: (a, b) => a.joinDate.localeCompare(b.joinDate), name: (a, b) => a.name.localeCompare(b.name), days: (a, b) => dl(a) - dl(b), debt: (a, b) => studentDebt(b.id) - studentDebt(a.id) }[sort]);
  $('#cnt').textContent = `${arr.length} ta`;
  $('#slist').innerHTML = arr.length ? arr.slice(0, 400).map(itemHTML).join('') : `<div class="empty">Hech narsa topilmadi</div>`;
}
function itemHTML(s) {
  const st = studentState(s); const debt = s.status === 'expelled' ? 0 : studentDebt(s.id); const d = daysLeft(s);
  let badge, right;
  if (st === 'expelled') { badge = '<span class="badge g">Chetlatilgan</span>'; right = fmtDate(s.expelledAt); }
  else if (debt > 0) badge = `<span class="badge w">Qarz ${fmtShort(debt)}</span>`;
  else if (st === 'expired') badge = '<span class="badge g">Dostup tugagan</span>';
  else if (d !== null && d <= 90) badge = '<span class="badge w">Tugayapti</span>';
  else if (d === null) badge = '<span class="badge g">Cheksiz</span>';
  else badge = '<span class="badge">Faol</span>';
  if (!right) right = d === null ? `${parseISO(s.joinDate).getFullYear()}-yil a'zo` : d < 0 ? `${-d} kun oldin tugagan` : `${d} kun qoldi`;
  const warnRight = d !== null && d >= 0 && d <= 90 && st === 'active';
  return `<button class="item" data-act="openStudent" data-id="${s.id}"><div class="av">${esc((s.name || '?').trim()[0] || '?').toUpperCase()}</div>
  <div style="flex:1;min-width:0"><div class="n">${esc(s.name)}</div><div class="m">${esc([s.tariff, s.region, fmtDate(s.joinDate)].filter(Boolean).join(' · '))}</div></div>
  <div style="text-align:right">${badge}<div class="small ${warnRight ? 'warn' : 'muted'}" style="margin-top:4px">${right}</div></div></button>`;
}

/* ---------- O'quvchi kartochkasi ---------- */
function studentView(id) {
  const s = S(id); if (!s) { ui.stack.pop(); return homeView(); }
  const st = studentState(s); const end = accessEnd(s); const d = daysLeft(s);
  const charges = studentCharges(id); const pays = studentPayments(id);
  const totalAmt = charges.reduce((a, c) => a + c.amount, 0); const paid = charges.reduce((a, c) => a + chargePaid(c), 0); const debt = Math.max(0, totalAmt - paid);
  const open = charges.filter(c => chargeDebt(c) > 0);
  const tp = (db.settings.tariffs.find(t => t.name === s.tariff) || {}).price || 0;
  const extPrice = Math.round(tp * db.settings.extPercent / 100);
  const info = (l, v) => `<div><div class="lbl">${l}</div><div style="font-size:14px;font-weight:500;margin-top:2px">${esc(v || '—')}</div></div>`;
  const badges = [st === 'expelled' ? '<span class="badge g">Chetlatilgan</span>' : st === 'expired' ? '<span class="badge g">Dostup tugagan</span>' : '<span class="badge">O\'qiyapti</span>', debt > 0 && st !== 'expelled' ? '<span class="badge w">Qarzdor</span>' : ''].join(' ');
  return `<div class="screen" style="padding-bottom:24px">
  <div class="bar"><button class="iconbtn" data-act="back" aria-label="Orqaga">${ico('back')}</button><span style="flex:1"></span><button class="link" data-act="editStudent" data-id="${id}">Tahrirlash</button></div>
  <div style="padding:0 20px 6px;display:flex;gap:14px;align-items:center"><div class="av big">${esc((s.name || '?').trim()[0] || '?').toUpperCase()}</div>
   <div><h1 style="margin:0;font-size:22px">${esc(s.name)}</h1><div style="display:flex;gap:6px;margin-top:6px">${badges}</div></div></div>
  <div class="card grid2" style="gap:14px 12px">${info('Tarif', s.tariff)}${info("Tug'ilgan yili", s.birthYear)}${info('Hudud', s.region)}${info('Faoliyati', s.activity)}${info('Jinsi · yoshi', [s.gender, age(s)].filter(x => x !== null && x !== undefined && x !== '').join(' · '))}${info("A'zo bo'lgan", fmtDate(s.joinDate))}</div>
  <div class="card"><h2>To'lov</h2>
   <div class="grid3" style="margin-top:12px"><div><div class="lbl">Jami narx</div><div class="val">${fmtMoney(totalAmt)}</div></div><div><div class="lbl">To'landi</div><div class="val">${fmtMoney(paid)}</div></div><div><div class="lbl ${debt > 0 ? 'warn' : ''}">Qarz</div><div class="val ${debt > 0 ? 'warn' : ''}">${fmtMoney(debt)}</div></div></div>
   ${totalAmt > 0 ? `<div class="progress"><div style="width:${Math.min(100, paid / totalAmt * 100)}%"></div></div>` : ''}
   ${open.map(c => `<div class="small muted" style="margin-top:10px">${c.kind === 'extension' ? 'Uzaytirish' : 'Kurs'} qarzi ${fmtMoney(chargeDebt(c))} · muddat <b style="color:var(--ink)">${fmtDate(c.dueDate)}</b> · ${dueText(c)}</div>`).join('')}
   ${open.length && st !== 'expelled' ? `<button class="btn" style="margin-top:14px" data-act="addPayment" data-id="${id}">+ To'lov qo'shish</button>` : ''}
   ${pays.length ? `<div class="small" style="font-weight:600;color:var(--muted);margin:16px 0 6px">To'lovlar tarixi</div>${pays.map(p => { const c = db.charges.find(x => x.id === p.chargeId); return `<div class="line"><span>${fmtDate(p.date)} · ${c && c.kind === 'extension' ? 'Uzaytirish' : 'Kurs'}</span><span style="display:flex;gap:8px;align-items:center"><b>${fmtMoney(p.amount)}</b><button class="link" style="padding:0 4px;color:var(--muted)" data-act="delPayment" data-id="${p.id}" aria-label="To'lovni o'chirish">×</button></span></div>`; }).join('')}` : ''}
  </div>
  <div class="card"><div class="row"><h2>Dostup</h2><span class="small muted">${end === null ? 'Cheksiz' : d < 0 ? `${-d} kun oldin tugagan` : `${d} kun qoldi`}</span></div>
   <div style="font-size:14px;margin-top:8px">${end === null ? `${parseISO(s.joinDate).getFullYear()}-yilda a'zo bo'lgan — cheklov yo'q` : `${fmtDate(s.joinDate)} → <b>${fmtDate(end)}</b>`}</div>
   ${end !== null && st !== 'expelled' ? `<button class="btn o" style="margin-top:12px" data-act="extend" data-id="${id}">Dostupni uzaytirish · ${fmtMoney(extPrice)}</button>
   <div class="small muted" style="margin-top:8px">Narx = ${esc(s.tariff || 'tarif')} hozirgi narxi (${fmtMoney(tp)}) × ${db.settings.extPercent}%.</div>` : ''}
   ${charges.filter(c => c.kind === 'extension').map(c => `<div class="line"><span>${fmtDate(c.date)} uzaytirildi → ${fmtDate(c.newEnd)}</span><b>${fmtMoney(c.amount)}</b></div>`).join('')}
  </div>
  ${s.note ? `<div class="card"><h2>Izoh</h2><p style="margin:8px 0 0;font-size:14px;color:#3A4150;white-space:pre-line">${esc(s.note)}</p></div>` : ''}
  <div style="margin:20px 16px 0;display:flex;flex-direction:column;gap:10px">
   ${st === 'expelled' ? `<div class="small muted" style="text-align:center">Chetlatilgan: ${fmtDate(s.expelledAt)}</div><button class="btn o" data-act="restoreStudent" data-id="${id}">Kursga qaytarish</button>`
      : `<button class="btn w" data-act="expel" data-id="${id}">Kursdan chetlatish</button><div class="small muted" style="text-align:center">Chetlatilgan o'quvchi o'chmaydi — «Jami o'qigan» statistikasida va qora ro'yxatda qoladi</div>`}
   <button class="link" style="color:var(--muted);text-decoration:underline;font-weight:500" data-act="delStudent" data-id="${id}">Xato kiritilgan — butunlay o'chirish</button>
  </div></div>`;
}
function dueText(c) { const n = diffDays(today(), c.dueDate); return n > 0 ? `${n} kun qoldi` : n === 0 ? 'bugun' : `${-n} kun o'tdi`; }

/* ---------- Forma ---------- */
function formView(id) {
  const s = id ? S(id) : null; const L = db.settings.lists;
  const course = s ? db.charges.find(c => c.studentId === id && c.kind === 'course') : null;
  const paid = course ? chargePaid(course) : '';
  const opt = (arr, v) => `<option value="">—</option>` + arr.concat(v && !arr.includes(v) ? [v] : []).map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const tariff = s ? s.tariff : (db.settings.tariffs[db.settings.tariffs.length - 1] || {}).name;
  return `<div class="screen" style="padding-bottom:24px">
  <div class="bar"><button class="iconbtn" data-act="back" aria-label="Yopish">${ico('close')}</button><h1>${s ? 'Tahrirlash' : "Yangi o'quvchi"}</h1></div>
  <form id="sf" class="form" autocomplete="off">
  <div class="card form" style="margin-top:0">
   <label class="f">F.I.Sh *<input name="name" required value="${esc(s ? s.name : '')}"></label>
   <div id="bl"></div>
   <div class="grid2">
    <label class="f">Jinsi<select name="gender">${opt(L.gender, s && s.gender)}</select></label>
    <label class="f">Tug'ilgan yili<input name="birthYear" inputmode="numeric" maxlength="4" value="${esc(s ? s.birthYear || '' : '')}" placeholder="1998"></label>
    <label class="f">Hudud<select name="region">${opt(L.region, s && s.region)}</select></label>
    <label class="f">Faoliyati<select name="activity">${opt(L.activity, s && s.activity)}</select></label>
   </div></div>
  <div class="card form">
   <div style="font-size:13px;font-weight:500;color:#3A4150">Tarif *</div>
   <div class="seg" id="tseg" style="margin-top:-6px">${db.settings.tariffs.map(t => `<button type="button" class="${t.name === tariff ? 'on' : ''}" data-t="${esc(t.name)}">${esc(t.name)}</button>`).join('')}</div>
   <input type="hidden" name="tariff" value="${esc(tariff || '')}">
   <div class="grid2">
    <label class="f">Kurs narxi<input name="price" inputmode="numeric" value="${course ? fmtMoney(course.amount) : ''}"></label>
    <label class="f">To'landi *<input name="paid" inputmode="numeric" value="${paid === '' ? '' : fmtMoney(paid)}" ${s ? 'readonly' : ''}></label>
   </div>
   ${s ? `<div class="small muted" style="margin-top:-6px">To'lovlar kartochkadagi «+ To'lov qo'shish» orqali kiritiladi</div>` : ''}
   <div class="row" id="debtbox" style="background:var(--warn-soft);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--warn)"><span>Qarz</span><b id="debtv">0 so'm</b></div>
   <div class="grid2">
    ${dateField("A'zo bo'lgan kuni", 'joinDate', s ? s.joinDate : today(), false)}
    ${dateField("To'lash muddati", 'dueDate', course && course.dueDate ? course.dueDate : '', true)}
   </div>
   <div class="small muted" style="margin-top:-6px">Muddat kiritilmasa — avtomatik ${db.settings.defaultDueDays} kun</div>
   <label class="f">Izoh<textarea name="note" placeholder="Chegirma, promokod...">${esc(s ? s.note || '' : '')}</textarea></label>
  </div>
  <div style="margin:4px 16px 0"><button class="btn" type="submit" style="height:50px;font-size:16px">Saqlash</button></div>
  </form></div>`;
}
const num = v => Number(String(v || '').replace(/[^\d]/g, '')) || 0;
function bindForm(id) {
  const f = $('#sf'); const s = id ? S(id) : null;
  const tprice = n => (db.settings.tariffs.find(t => t.name === n) || {}).price || 0;
  const upd = () => {
    const d = Math.max(0, num(f.price.value) - num(f.paid.value));
    $('#debtv').textContent = fmtMoney(d) + " so'm"; $('#debtbox').style.display = d > 0 ? 'flex' : 'none';
  };
  if (!s && !f.price.value) f.price.value = fmtMoney(tprice(f.tariff.value));
  $('#tseg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#tseg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); f.tariff.value = b.dataset.t; if (!s) f.price.value = fmtMoney(tprice(b.dataset.t)); upd(); });
  ['price', 'paid'].forEach(n => f[n].addEventListener('input', () => { const v = num(f[n].value); f[n].value = v ? fmtMoney(v) : ''; upd(); }));
  f.name.addEventListener('input', () => {
    const n = norm(f.name.value); const hit = n.length > 3 ? db.students.find(x => x.status === 'expelled' && x.id !== id && norm(x.name) === n) : null;
    $('#bl').innerHTML = hit ? `<div class="alert" role="alert">${ico('warn', 18)}<div><b>Qora ro'yxatda bor:</b> ${esc(hit.name)}, ${fmtDate(hit.expelledAt)} da chetlatilgan${hit.expelReason ? ` (${esc(hit.expelReason)})` : ''}.</div></div>` : '';
  });
  f.name.dispatchEvent(new Event('input')); upd();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const name = f.name.value.trim(); if (!name) { toast('Ismni kiriting'); return; }
    if (!f.tariff.value) { toast('Tarifni tanlang'); return; }
    const by = num(f.birthYear.value);
    const data = { name, gender: f.gender.value, birthYear: by > 1900 && by < 2100 ? by : null, region: f.region.value, activity: f.activity.value, tariff: f.tariff.value, joinDate: f.joinDate.value || today(), note: f.note.value.trim() };
    let price = num(f.price.value); const paidV = num(f.paid.value);
    if (!s && !price && paidV) price = paidV;
    if (!s && paidV > price) { toast("To'langan summa narxdan ko'p bo'lmasin"); return; }
    if (s) {
      Object.assign(s, data);
      let c = db.charges.find(x => x.studentId === id && x.kind === 'course');
      if (!c) { c = { id: uid(), studentId: id, kind: 'course', date: data.joinDate }; db.charges.push(c); }
      c.amount = price; c.date = data.joinDate; c.dueDate = f.dueDate.value || c.dueDate || addDays(data.joinDate, db.settings.defaultDueDays);
      await saveDb(); ui.stack.pop(); render(); toast('Saqlandi');
    } else {
      const nid = uid(); const numMax = db.students.reduce((a, x) => Math.max(a, x.num || 0), 0);
      db.students.push(Object.assign({ id: nid, num: numMax + 1, status: 'active', createdAt: today() }, data));
      const ch = { id: uid(), studentId: nid, kind: 'course', date: data.joinDate, amount: price, dueDate: f.dueDate.value || addDays(data.joinDate, db.settings.defaultDueDays) };
      db.charges.push(ch);
      if (paidV > 0) db.payments.push({ id: uid(), chargeId: ch.id, date: data.joinDate, amount: Math.min(paidV, price || paidV) });
      if (paidV < price) askNotifPermission();
      await saveDb(); ui.stack.pop(); go({ name: 'student', id: nid }); toast("O'quvchi qo'shildi");
    }
  });
}

/* ---------- Qarzlar ---------- */
function debtsView() {
  const all = openDebts(); const sum = all.reduce((a, x) => a + x.debt, 0);
  const by = st => all.filter(x => x.stage === st).sort((a, b) => a.ch.dueDate.localeCompare(b.ch.dueDate));
  const dec = by('decision'), ov = by('overdue'), up = by('upcoming');
  const row = x => `<button class="line" style="width:100%;background:#fff;border-left:0;border-right:0;border-bottom:0;padding:12px 0;text-align:left;align-items:center" data-act="openStudent" data-id="${x.s.id}">
   <div><div style="font-size:15px;font-weight:600">${esc(x.s.name)}</div><div class="small muted" style="margin-top:2px">${esc(x.s.tariff || '')} · ${x.ch.kind === 'extension' ? 'uzaytirish · ' : ''}muddat ${fmtDate(x.ch.dueDate)}</div></div>
   <div style="text-align:right"><div style="font-size:15px;font-weight:700" class="${x.stage === 'upcoming' ? '' : 'warn'}">${fmtMoney(x.debt)}</div><div class="small muted" style="margin-top:2px">${dueText(x.ch)}</div></div></button>`;
  return `<div class="screen">
  <div class="top"><div><h1>Qarzlar</h1><div style="font-size:14px;color:var(--muted);margin-top:4px">${new Set(all.map(x => x.s.id)).size} ta o'quvchi · jami <b class="warn">${fmtMoney(sum)} so'm</b></div></div></div>
  ${!all.length ? `<div class="card"><div class="empty"><b>Qarz yo'q</b>Barcha o'quvchilar to'liq to'lagan.</div></div>` : ''}
  ${dec.length ? `<div class="card" style="border:1.5px solid #E8C6B3"><div class="row"><h2 class="warn" style="font-weight:700">Qaror kerak · ${dec.length}</h2><span class="small muted">${db.settings.repeatDays}+ kun o'tdi</span></div>
   ${dec.map(x => `<div style="margin-top:10px;padding-top:12px;border-top:1px solid var(--line)">
    <button style="border:0;background:transparent;padding:0;width:100%;text-align:left" data-act="openStudent" data-id="${x.s.id}"><div class="row"><b style="font-size:15px">${esc(x.s.name)}</b><b class="warn">${fmtMoney(x.debt)}</b></div>
    <div class="small muted" style="margin-top:2px">${esc(x.s.tariff || '')} · muddat ${fmtDate(x.ch.dueDate)} · ${dueText(x.ch)}</div></button>
    <div class="grid2" style="margin-top:12px;gap:8px"><button class="btn o" style="height:44px;font-size:14px" data-act="keep" data-id="${x.ch.id}">Qoldirish (+${db.settings.defaultDueDays} kun)</button><button class="btn wf" style="height:44px;font-size:14px" data-act="expel" data-id="${x.s.id}">Chetlatish</button></div></div>`).join('')}</div>` : ''}
  ${ov.length ? `<div class="card"><h2 style="margin-bottom:4px">Muddati o'tgan · ${ov.length}</h2>${ov.map(row).join('')}</div>` : ''}
  ${up.length ? `<div class="card"><h2 style="margin-bottom:4px">Muddati kelmagan · ${up.length}</h2>${up.map(row).join('')}</div>` : ''}
  </div>`;
}

/* ---------- Tushum ---------- */
function incomeView() {
  const pays = db.payments; const years = [...new Set(pays.map(p => +p.date.slice(0, 4)))].sort();
  if (!pays.length) return `<div class="screen"><div class="top"><h1>Tushumlar</h1></div><div class="card"><div class="empty"><b>Hali tushum yo'q</b>To'lovlar kiritilgach shu yerda grafiklar paydo bo'ladi.</div></div></div>`;
  const cy = new Date().getFullYear();
  if (ui.year === null) ui.year = years.includes(cy) ? cy : years[years.length - 1];
  const yr = ui.year; const prev = yr === 'all' ? null : yr - 1;
  const sumY = y => pays.filter(p => +p.date.slice(0, 4) === y).reduce((a, p) => a + p.amount, 0);
  const studentsY = y => db.students.filter(s => +s.joinDate.slice(0, 4) === y).length;
  const total = totalIncome();
  const cur = yr === 'all' ? total : sumY(yr); const curN = yr === 'all' ? db.students.length : studentsY(yr);
  const prevSum = prev && years.includes(prev) ? sumY(prev) : null; const prevN = prev ? studentsY(prev) : 0;
  const chg = prevSum ? Math.round((cur / prevSum - 1) * 100) : null;
  const avg = curN ? cur / curN : 0; const prevAvg = prevN && prevSum ? prevSum / prevN : null;
  const monthly = y => Array.from({ length: 12 }, (_, m) => pays.filter(p => p.date.startsWith(`${y}-${pad(m + 1)}`)).reduce((a, p) => a + p.amount, 0));
  let chart = '';
  if (yr !== 'all') {
    const a = monthly(yr), b = prevSum !== null ? monthly(prev) : null; const mx = Math.max(1, ...a, ...(b || []));
    const best = a.indexOf(Math.max(...a));
    chart = `<div class="card"><div class="row"><h2>Oylar bo'yicha</h2><span class="small muted">mln so'm</span></div>
    ${b ? `<div style="display:flex;gap:14px;font-size:12px;margin-top:8px"><span><span class="dot" style="background:#C9CED6;border-radius:2px"></span>${prev}</span><span><span class="dot" style="background:var(--acc);border-radius:2px"></span>${yr}</span></div>` : ''}
    <div class="vbars" style="gap:5px">${a.map((v, i) => `<div style="flex:1;display:flex;align-items:flex-end;gap:2px;height:100%">${b ? `<div style="flex:1;height:${Math.round(b[i] / mx * 120)}px;background:#C9CED6;border-radius:3px 3px 0 0"></div>` : ''}<div style="flex:1;height:${Math.round(v / mx * 120)}px;background:var(--acc);border-radius:3px 3px 0 0"></div></div>`).join('')}</div>
    <div class="vlabels" style="gap:5px;font-size:11px">${'YFMAMIIASOND'.split('').map(x => `<span>${x}</span>`).join('')}</div>
    ${a[best] ? `<div class="small muted" style="margin-top:10px">Eng yuqori: ${MONTHS[best]} — ${fmtShort(a[best])}</div>` : ''}
    <details style="margin-top:8px"><summary class="small acc" style="font-weight:600">Oylar jadvali</summary>${a.map((v, i) => `<div class="line"><span>${MSHORT[i]}</span><b>${fmtMoney(v)}</b></div>`).join('')}</details></div>`;
  }
  const ys = years.map(y => [y, sumY(y), studentsY(y)]); const ymax = Math.max(1, ...ys.map(x => x[1]));
  const tsum = {}; pays.filter(p => yr === 'all' || +p.date.slice(0, 4) === yr).forEach(p => { const c = db.charges.find(x => x.id === p.chargeId); const s = c && S(c.studentId); const k = (s && s.tariff) || '—'; tsum[k] = (tsum[k] || 0) + p.amount; });
  const tk = Object.keys(tsum).sort((a, b) => tsum[b] - tsum[a]);
  const kind = k => pays.filter(p => (yr === 'all' || +p.date.slice(0, 4) === yr) && (db.charges.find(c => c.id === p.chargeId) || {}).kind === k).reduce((a, p) => a + p.amount, 0);
  const debtSum = openDebts().reduce((a, x) => a + x.debt, 0);
  return `<div class="screen">
  <div class="top"><div><h1>Tushumlar</h1><div style="font-size:14px;color:var(--muted);margin-top:4px">Jami ${fmtShort(total)} so'm</div></div></div>
  <div class="chips" style="padding-top:4px">${years.map(y => `<button class="chip ${yr === y ? 'on' : ''}" data-act="year" data-y="${y}">${y}</button>`).join('')}<button class="chip ${yr === 'all' ? 'on' : ''}" data-act="year" data-y="all">Hammasi</button></div>
  <div class="grid3" style="padding:0 16px">
   <div class="kpi" style="padding:12px"><div class="l" style="font-size:11px">${yr === 'all' ? 'Jami' : yr} tushum</div><div class="v" style="font-size:18px">${fmtShort(cur)}</div>${chg !== null ? `<div class="s ${chg < 0 ? 'warn' : 'acc'}" style="font-size:11px">${chg > 0 ? '+' : ''}${chg}% (${prev})</div>` : ''}</div>
   <div class="kpi" style="padding:12px"><div class="l" style="font-size:11px">Yangi o'quvchi</div><div class="v" style="font-size:18px">${curN}</div>${prevSum !== null ? `<div class="s" style="font-size:11px">${prev}: ${prevN}</div>` : ''}</div>
   <div class="kpi" style="padding:12px"><div class="l" style="font-size:11px">O'rtacha chek</div><div class="v" style="font-size:18px">${fmtShort(avg)}</div>${prevAvg ? `<div class="s" style="font-size:11px">${prev}: ${fmtShort(prevAvg)}</div>` : ''}</div>
  </div>
  ${chart}
  <div class="card"><h2 style="margin-bottom:12px">Yillar bo'yicha</h2><div style="display:flex;flex-direction:column;gap:10px">
   ${ys.map(([y, v, n]) => `<div style="display:grid;grid-template-columns:44px 1fr 100px;gap:8px;align-items:center;font-size:13px"><b>${y}</b><div style="height:14px;border-radius:4px;background:${y === yr ? 'var(--acc)' : '#7FC3B6'};width:${v / ymax * 100}%"></div><span style="text-align:right">${fmtShort(v)} <span class="muted">· ${n}</span></span></div>`).join('')}</div></div>
  <div class="card"><h2>Tariflar bo'yicha</h2><div class="stack">${tk.map((k, i) => `<div style="width:${tsum[k] / Math.max(1, cur) * 100}%;background:${PALETTE[i % 6]}"></div>`).join('')}</div>
   <div class="legend">${tk.map((k, i) => `<div class="row"><span><span class="dot" style="background:${PALETTE[i % 6]}"></span>${esc(k)}</span><span>${fmtShort(tsum[k])} · ${Math.round(tsum[k] / Math.max(1, cur) * 100)}%</span></div>`).join('')}</div></div>
  <div class="card"><h2 style="margin-bottom:6px">Manba bo'yicha</h2>
   <div class="line" style="border:0"><span>Kurs to'lovlari</span><b>${fmtMoney(kind('course'))}</b></div>
   <div class="line"><span>Dostup uzaytirish</span><b>${fmtMoney(kind('extension'))}</b></div>
   <div class="line warn"><span>Hozirgi qarzlar (kutilmoqda)</span><b>${fmtMoney(debtSum)}</b></div></div>
  </div>`;
}

/* ---------- Sozlamalar ---------- */
function settingsView() {
  const st = db.settings; const it = (act, l, r, cls = '') => `<button data-act="${act}" class="${cls}"><span>${l}</span><span class="r">${r || '›'}</span></button>`;
  return `<div class="screen">
  <div class="top"><h1>Sozlamalar</h1></div>
  <div class="sec">KURS TARIFLARI</div><div class="set">
   ${st.tariffs.map((t, i) => it(`tariff" data-i="${i}`, esc(t.name), t.price ? fmtMoney(t.price) + ' ›' : '[narx kiriting] ›')).join('')}
   ${it('ext%', 'Uzaytirish narxi', `tarifning ${st.extPercent}% ›`)}
   <button data-act="tariff" data-i="-1" style="color:var(--acc)"><span>+ Tarif qo'shish</span></button></div>
  <div class="sec">DOSTUP</div><div class="set">
   ${it('accessYear', 'Cheklov boshlanadigan yil', st.accessStartYear + ' ›')}${it('accessMonths', 'Dostup muddati', st.accessMonths + ' oy ›')}</div>
  <div class="sec">QARZ ESLATMALARI</div><div class="set">
   ${it('dueDays', "Standart to'lash muddati", st.defaultDueDays + ' kun ›')}${it('repeatDays', 'Takroriy eslatma', st.repeatDays + ' kundan keyin ›')}${it('notifyHour', 'Eslatma vaqti', pad(st.notifyHour) + ':00 ›')}${it('testNotif', 'Sinov eslatmasi yuborish', '›')}</div>
  <div class="sec">EHSON</div><div class="set">
   <div class="sw"><span id="don">Ehson hisobini ko'rsatish</span><input type="checkbox" data-act="donToggle" aria-labelledby="don" ${st.donationOn ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--acc)"></div>
   ${it('donPct', 'Daromaddan ulush', st.donationPct + '% ›')}${it('openDonations', 'Ehsonlar tarixi', db.donations.length + ' ta ›')}</div>
  <div class="sec">MA'LUMOTLAR</div><div class="set">
   ${it('goImport', "Excel'dan import", '›')}${it('exportXlsx', "Excel'ga eksport / shablon", '›')}${it('backup', 'Backup olish (Telegram / fayl)', (st.lastBackup ? 'oxirgi: ' + fmtDate(st.lastBackup) : 'hali yo\'q') + ' ›')}${it('restoreBackup', "Backup'dan tiklash", '›')}${it('openLists', "Ro'yxatlar: hudud, faoliyat", '›')}${it('wipe', "Barcha ma'lumotni o'chirish", '›', 'warn')}</div>
  <div class="sec">VPROJECTS</div><div class="set">
   ${it('token', 'vprojects tokeni', sync.tail ? '••••' + esc(sync.tail) + ' ›' : 'kiritilmagan ›')}
   <button data-act="sync" ${!sync.tail || sync.busy ? 'disabled' : ''} style="color:${!sync.tail || sync.busy ? 'var(--muted)' : 'var(--acc)'};font-weight:600"><span>${sync.busy ? 'Yuborilmoqda…' : 'Sinxronlash'}</span></button>
   <div style="padding:10px 16px 12px;border-top:1px solid var(--line);font-size:12px;color:var(--muted);line-height:1.4">${!sync.tail ? 'Avval tokenni kiriting' : st.lastSync ? 'Oxirgi sinxronlash: ' + fmtStamp(st.lastSync) : "Hali yuborilmagan"}<br>Faqat o'quvchilar soni va to'lovlar (ID, sana, summa) yuboriladi. Ism va boshqa shaxsiy ma'lumot yuborilmaydi.</div></div>
  <div class="sec">MUALLIF</div><div class="set">
   ${it('openLoyihalar', 'Boshqa loyihalarim', 'umaxmudov.uz ›')}</div>
  <div class="sec">XAVFSIZLIK</div><div class="set">
   ${it('setPin', st.pinHash ? "PIN kodni o'zgartirish" : "PIN kod o'rnatish", '›')}${st.pinHash ? it('removePin', "PIN kodni o'chirish", '›') : ''}</div>
  <div class="foot">${ico('shield', 16, '#0E7C6B')}<span>Ma'lumotlar faqat shu telefonda saqlanadi. Internetga faqat «Sinxronlash» bosilganda chiqiladi. v${APP_VERSION}</span></div>
  <input type="file" id="fileIn" accept=".xlsx,.xls,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">
  </div>`;
}
function donationsView() {
  const { need, done, left } = donationStats(); const arr = db.donations.slice().sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="screen" style="padding-bottom:24px"><div class="bar"><button class="iconbtn" data-act="back" aria-label="Orqaga">${ico('back')}</button><h1>Ehsonlar</h1></div>
  <div class="card" style="margin-top:0"><div class="grid3"><div><div class="lbl">Kerak (${db.settings.donationPct}%)</div><div class="val">${fmtMoney(need)}</div></div><div><div class="lbl">Qilindi</div><div class="val">${fmtMoney(done)}</div></div><div><div class="lbl">Qoldi</div><div class="val acc">${fmtMoney(Math.max(0, left))}</div></div></div>
  <button class="btn" style="margin-top:14px" data-act="addDonation">+ Ehson qo'shish</button></div>
  <div class="card">${arr.length ? arr.map(d => `<div class="line"><span>${fmtDate(d.date)}${d.note ? ' · ' + esc(d.note) : ''}</span><span style="display:flex;gap:8px;align-items:center"><b>${fmtMoney(d.amount)}</b><button class="link" style="padding:0 4px;color:var(--muted)" data-act="delDonation" data-id="${d.id}" aria-label="O'chirish">×</button></span></div>`).join('') : '<div class="empty">Hali ehson kiritilmagan</div>'}</div></div>`;
}
function listsView() {
  const L = db.settings.lists;
  return `<div class="screen" style="padding-bottom:24px"><div class="bar"><button class="iconbtn" data-act="back" aria-label="Orqaga">${ico('back')}</button><h1>Ro'yxatlar</h1></div>
  <div class="card form" style="margin-top:0"><div class="small muted">Har bir qiymatni yangi qatorga yozing.</div>
  <label class="f">Hududlar<textarea id="lr" style="height:200px">${esc(L.region.join('\n'))}</textarea></label>
  <label class="f">Faoliyat turlari<textarea id="la" style="height:150px">${esc(L.activity.join('\n'))}</textarea></label>
  <label class="f">Jinsi<textarea id="lg" style="height:70px">${esc(L.gender.join('\n'))}</textarea></label>
  <button class="btn" data-act="saveLists">Saqlash</button></div></div>`;
}

/* ---------- modal ---------- */
function modal(title, body, onOk, okText = 'Saqlash', danger = false) {
  $('#modal-root').innerHTML = `<div class="back" data-act="modalBg"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><form id="mf" class="form">${body}
  <div class="grid2" style="margin-top:4px"><button type="button" class="btn o" data-act="closeModal">Bekor</button><button type="submit" class="btn ${danger ? 'wf' : ''}">${okText}</button></div></form></div></div>`;
  const f = $('#mf'); const first = f.querySelector('input:not([type=hidden]),select,textarea'); if (first && first.type !== 'date') setTimeout(() => first.focus(), 50);
  f.querySelectorAll('input[data-money]').forEach(i => i.addEventListener('input', () => { const v = num(i.value); i.value = v ? fmtMoney(v) : ''; }));
  f.addEventListener('submit', async e => { e.preventDefault(); const r = await onOk(f); if (r !== false) closeModal(); });
}
function closeModal() { $('#modal-root').innerHTML = ''; }
const confirmBox = (title, text, onOk, okText = 'Ha', danger = true) => modal(title, `<p style="margin:0;color:#3A4150;font-size:15px;line-height:1.45">${text}</p>`, onOk, okText, danger);
const dateField = (l, n, v, allowEmpty) => `<label class="f">${l}<button type="button" class="datebtn" data-act="pickDate" data-name="${n}" data-empty="${allowEmpty ? 1 : ''}">${v ? fmtDate(v) : '<span class="muted">kk/oo/yyyy</span>'}</button><input type="hidden" name="${n}" value="${esc(v || '')}"></label>`;
const field = (l, n, v = '', extra = '') => `<label class="f">${l}<input name="${n}" value="${esc(v)}" ${extra}></label>`;

/* ---------- harakatlar ---------- */
async function payTo(sid, amount, date) {
  let left = amount;
  for (const c of studentCharges(sid)) { const d = chargeDebt(c); if (d <= 0 || left <= 0) continue; const x = Math.min(d, left); db.payments.push({ id: uid(), chargeId: c.id, date, amount: x }); left -= x; }
  if (left > 0) { const c = studentCharges(sid).slice(-1)[0]; if (c) db.payments.push({ id: uid(), chargeId: c.id, date, amount: left }); }
  await saveDb();
}
const actions = {
  back: () => back(), closeModal, modalBg: e => { if (e.target.classList.contains('back')) closeModal(); },
  filter: (e, el) => { ui.filter = el.dataset.f; if (ui.tab !== 'students') setTab('students'); else render(); },
  openStudent: (e, el) => go({ name: 'student', id: el.dataset.id }),
  newStudent: () => go({ name: 'form', id: null }),
  editStudent: (e, el) => go({ name: 'form', id: el.dataset.id }),
  year: (e, el) => { ui.year = el.dataset.y === 'all' ? 'all' : +el.dataset.y; render(); },
  lockNow: () => { ui.locked = true; ui.pin = ''; render(); },
  addPayment: (e, el) => { const sid = el.dataset.id; const d = studentDebt(sid);
    modal("To'lov qo'shish", `${field("Summa, so'm", 'amount', fmtMoney(d), 'inputmode="numeric" data-money')}${dateField('Sana', 'date', today(), false)}<div class="small muted">Qarz: ${fmtMoney(d)} so'm</div>`,
      async f => { const a = num(f.amount.value); if (!a) { toast('Summani kiriting'); return false; } await payTo(sid, a, f.date.value || today()); render(); toast("To'lov qo'shildi"); }); },
  delPayment: (e, el) => confirmBox("To'lovni o'chirish", "Bu to'lov yozuvi o'chiriladi. Davom etasizmi?", async () => { db.payments = db.payments.filter(p => p.id !== el.dataset.id); await saveDb(); render(); }, "O'chirish"),
  extend: (e, el) => { const s = S(el.dataset.id); const tp = (db.settings.tariffs.find(t => t.name === s.tariff) || {}).price || 0; const price = Math.round(tp * db.settings.extPercent / 100);
    const end = accessEnd(s); const t = today(); const base = end && end > t ? end : t; const newEnd = addMonths(base, db.settings.accessMonths);
    modal('Dostupni uzaytirish', `<div class="small muted">Hozirgi tugash: <b>${fmtDate(end)}</b> → yangi: <b>${fmtDate(newEnd)}</b><br>${end && end > t ? 'Dostup tugamagan — eski sanadan' : "Dostup tugagan — bugundan"} +${db.settings.accessMonths} oy.</div>
     ${field("Uzaytirish narxi, so'm", 'price', fmtMoney(price), 'inputmode="numeric" data-money')}${field("To'landi, so'm", 'paid', fmtMoney(price), 'inputmode="numeric" data-money')}${dateField("Qarz bo'lsa — to'lash muddati", 'due', addDays(t, db.settings.defaultDueDays), false)}`,
      async f => { const pr = num(f.price.value), pd = num(f.paid.value); const ch = { id: uid(), studentId: s.id, kind: 'extension', date: t, amount: pr, dueDate: f.due.value || addDays(t, db.settings.defaultDueDays), newEnd };
        db.charges.push(ch); if (pd > 0) db.payments.push({ id: uid(), chargeId: ch.id, date: t, amount: pd }); if (pd < pr) askNotifPermission(); await saveDb(); render(); toast('Dostup uzaytirildi'); }, 'Uzaytirish'); },
  expel: (e, el) => { const s = S(el.dataset.id);
    modal('Kursdan chetlatish', `<p style="margin:0;font-size:14px;color:#3A4150">${esc(s.name)} chetlatiladi. U «Jami o'qigan» statistikasida va qora ro'yxatda qoladi, qarzi esa qarzlar ro'yxatidan chiqadi.</p>${field('Sabab (ixtiyoriy)', 'reason', studentDebt(s.id) > 0 ? "To'lov qilinmagan" : '')}`,
      async f => { s.status = 'expelled'; s.expelledAt = today(); s.expelReason = f.reason.value.trim(); await saveDb(); render(); toast('Chetlatildi'); }, 'Chetlatish', true); },
  restoreStudent: async (e, el) => { const s = S(el.dataset.id); s.status = 'active'; s.expelledAt = null; await saveDb(); render(); toast('Kursga qaytarildi'); },
  keep: async (e, el) => { const c = db.charges.find(x => x.id === el.dataset.id); c.dueDate = addDays(today(), db.settings.defaultDueDays); await saveDb(); render(); toast(`Yangi muddat: ${fmtDate(c.dueDate)}`); },
  delStudent: (e, el) => { const s = S(el.dataset.id); confirmBox("Butunlay o'chirish", `<b>${esc(s.name)}</b> va uning barcha to'lovlari butunlay o'chiriladi. Bu faqat xato kiritilgan yozuv uchun. Qaytarib bo'lmaydi.`, async () => {
    const cids = new Set(db.charges.filter(c => c.studentId === s.id).map(c => c.id)); db.payments = db.payments.filter(p => !cids.has(p.chargeId)); db.charges = db.charges.filter(c => !cids.has(c.id)); db.students = db.students.filter(x => x.id !== s.id);
    await saveDb(); ui.stack.pop(); render(); toast("O'chirildi"); }, "O'chirish"); },
  addDonation: () => modal("Ehson qo'shish", `${field("Summa, so'm", 'amount', '', 'inputmode="numeric" data-money')}${dateField('Sana', 'date', today(), false)}${field('Izoh', 'note')}`,
    async f => { const a = num(f.amount.value); if (!a) { toast('Summani kiriting'); return false; } db.donations.push({ id: uid(), date: f.date.value || today(), amount: a, note: f.note.value.trim() }); await saveDb(); render(); toast("Ehson qo'shildi"); }),
  delDonation: (e, el) => confirmBox("Ehsonni o'chirish", "Bu yozuv o'chiriladi.", async () => { db.donations = db.donations.filter(d => d.id !== el.dataset.id); await saveDb(); render(); }, "O'chirish"),
  openDonations: () => go({ name: 'donations' }), openLists: () => go({ name: 'lists' }),
  saveLists: async () => { const sp = id => $(id).value.split('\n').map(x => x.trim()).filter(Boolean); db.settings.lists = { region: sp('#lr'), activity: sp('#la'), gender: sp('#lg') }; await saveDb(); back(); toast('Saqlandi'); },
  donToggle: async (e, el) => { db.settings.donationOn = el.checked; await saveDb(); },
  tariff: (e, el) => { const i = +el.dataset.i; const t = i >= 0 ? db.settings.tariffs[i] : { name: '', price: 0 };
    modal(i >= 0 ? 'Tarifni tahrirlash' : "Tarif qo'shish", `${field('Nomi', 'name', t.name)}${field("Hozirgi narxi, so'm", 'price', t.price ? fmtMoney(t.price) : '', 'inputmode="numeric" data-money')}
     ${i >= 0 ? `<button type="button" class="link" style="color:var(--warn);text-align:left;padding:0" data-act="delTariff" data-i="${i}">Tarifni o'chirish</button>` : ''}`,
      async f => { const name = f.name.value.trim(); if (!name) { toast('Nomini kiriting'); return false; }
        if (i >= 0 && t.name !== name) db.students.forEach(s => { if (s.tariff === t.name) s.tariff = name; });
        const nt = { name, price: num(f.price.value) }; if (i >= 0) db.settings.tariffs[i] = nt; else db.settings.tariffs.push(nt); await saveDb(); render(); }); },
  delTariff: async (e, el) => { db.settings.tariffs.splice(+el.dataset.i, 1); await saveDb(); closeModal(); render(); },
  'ext%': () => numSetting('Uzaytirish narxi (tarifning %)', 'extPercent', 1, 200),
  accessYear: () => numSetting('Cheklov boshlanadigan yil', 'accessStartYear', 2000, 2100, "Shu yildan boshlab a'zo bo'lganlarga dostup muddatli, oldingilarga — cheksiz."),
  accessMonths: () => numSetting('Dostup muddati (oy)', 'accessMonths', 1, 120),
  dueDays: () => numSetting("Standart to'lash muddati (kun)", 'defaultDueDays', 1, 365),
  repeatDays: () => numSetting('Takroriy eslatma (necha kundan keyin)', 'repeatDays', 1, 90),
  notifyHour: () => numSetting('Eslatma soati (0–23)', 'notifyHour', 0, 23),
  donPct: () => numSetting('Ehson ulushi (%)', 'donationPct', 0, 100),
  testNotif: async () => { if (!isNative) { toast('Faqat telefonda ishlaydi'); return; } await askNotifPermission();
    await P.LocalNotifications.schedule({ notifications: [{ id: 99, title: 'KS Students — sinov', body: 'Eslatmalar ishlayapti ✓', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] }); toast('5 soniyadan keyin eslatma keladi'); },
  goImport: () => { if (ui.tab !== 'settings') setTab('settings'); pickFile('import'); },
  restoreBackup: () => pickFile('restore'),
  exportXlsx: () => exportXlsx(),
  backup: () => backup(),
  wipe: () => confirmBox("Hammasini o'chirish", "Barcha o'quvchilar, to'lovlar va ehsonlar o'chiriladi. Avval backup oling! Sozlamalar saqlanib qoladi.", async () => { const s = db.settings; db = emptyDb(); db.settings = s; await saveDb(); render(); toast("Ma'lumotlar o'chirildi"); }, "O'chirish"),
  setPin: () => modal('PIN kod (4 raqam)', `${field('Yangi PIN', 'p1', '', 'type="password" inputmode="numeric" maxlength="4" autocomplete="off"')}${field('Yana bir marta', 'p2', '', 'type="password" inputmode="numeric" maxlength="4" autocomplete="off"')}<div class="small muted">PIN'ni unutsangiz, ilovani qayta o'rnatib backup'dan tiklash kerak bo'ladi.</div>`,
    async f => { const a = f.p1.value, b = f.p2.value; if (!/^\d{4}$/.test(a)) { toast('4 ta raqam kiriting'); return false; } if (a !== b) { toast('PIN mos kelmadi'); return false; } db.settings.pinHash = await sha(a); await saveDb(); render(); toast("PIN o'rnatildi"); }),
  removePin: () => confirmBox("PIN'ni o'chirish", 'Ilova PIN kodsiz ochiladigan bo\'ladi.', async () => { db.settings.pinHash = null; await saveDb(); render(); }, "O'chirish")
};

function numSetting(title, key, min, max, hint = '') {
  modal(title, `${field('Qiymat', 'v', db.settings[key], 'inputmode="numeric"')}${hint ? `<div class="small muted">${hint}</div>` : ''}`, async f => {
    const v = Number(f.v.value); if (!Number.isFinite(v) || v < min || v > max) { toast(`${min}–${max} oralig'ida kiriting`); return false; }
    db.settings[key] = Math.round(v); await saveDb(); render();
  });
}
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kurs:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

/* ---------- vprojects sinxronlash ---------- */
// Token db ichida EMAS: alohida kalitda. Backup, eksport, tiklash va o'chirish unga tegmaydi.
async function tokenGet() { try { return isNative ? (await P.Preferences.get({ key: TOKEN_KEY })).value : localStorage.getItem('ks_' + TOKEN_KEY); } catch (e) { return null; } }
async function tokenSet(v) { if (isNative) await P.Preferences.set({ key: TOKEN_KEY, value: v }); else localStorage.setItem('ks_' + TOKEN_KEY, v); }
async function tokenRemove() { if (isNative) await P.Preferences.remove({ key: TOKEN_KEY }); else localStorage.removeItem('ks_' + TOKEN_KEY); }
const sync = { busy: false, tail: null };
async function refreshTokenTail() { const t = await tokenGet(); sync.tail = t ? t.slice(-4) : null; }
function syncPayload() {
  return {
    students_count: db.students.length,
    active_students_count: db.students.filter(s => studentState(s) === 'active').length,
    payments: db.payments.filter(p => p.amount > 0).map(p => ({ id: p.id, date: p.date, amount: Math.round(p.amount) })),
    full: true
  };
}
function fmtStamp(iso) { const d = new Date(iso); return `${fmtDate(toISO(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
async function doSync() {
  if (sync.busy) return;
  const token = await tokenGet(); if (!token) { toast('Avval tokenni kiriting'); return; }
  const http = Cap && Cap.Plugins && Cap.Plugins.CapacitorHttp;
  if (!http) { toast('Sinxronlash faqat telefonda ishlaydi'); return; }
  sync.busy = true; render();
  const body = syncPayload(); let msg;
  try {
    const res = await http.request({ method: 'POST', url: VPROJECTS_SYNC_URL, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, data: body, connectTimeout: 20000, readTimeout: 20000 });
    let data = res.data; if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = {}; } }
    if (res.status === 200 && data && data.ok) {
      db.settings.lastSync = new Date().toISOString(); await saveDb();
      msg = `Yuborildi: ${data.payments_received ?? body.payments.length} to'lov (${data.payments_new ?? 0} yangi, ${data.payments_removed ?? 0} o'chirildi), ${body.students_count} o'quvchi / ${body.active_students_count} faol`;
    } else if (res.status === 401) msg = "Token noto'g'ri. Sozlamalarda tokenni tekshiring";
    else if (res.status === 503) msg = 'Serverda sinxronlash yoqilmagan';
    else if (res.status === 422) msg = "Ma'lumot formati xato (server qabul qilmadi)";
    else msg = "Internet yoki server bilan aloqa yo'q";
  } catch (e) { msg = "Internet yoki server bilan aloqa yo'q"; }
  sync.busy = false; render(); toast(msg);
}
actions.sync = () => doSync();
actions.token = () => modal('vprojects tokeni', `${field(sync.tail ? 'Yangi token' : 'Token', 'tok', '', 'type="password" autocomplete="off" autocapitalize="off" spellcheck="false"')}
  <div class="small muted">Token faqat shu telefonda saqlanadi. Backup va Excel eksportga tushmaydi.</div>
  ${sync.tail ? `<button type="button" class="link" style="color:var(--warn);text-align:left;padding:0" data-act="tokenDel">Tokenni o'chirish</button>` : ''}`,
  async f => { const v = f.tok.value.trim(); if (!v) { toast('Tokenni kiriting'); return false; } await tokenSet(v); await refreshTokenTail(); render(); toast('Token saqlandi'); });
actions.tokenDel = async () => { await tokenRemove(); await refreshTokenTail(); closeModal(); render(); toast("Token o'chirildi"); };
actions.openLoyihalar = async () => {
  try { if (isNative && P.AppLauncher) await P.AppLauncher.openUrl({ url: LOYIHALAR_URL }); else window.open(LOYIHALAR_URL, '_blank'); }
  catch (e) { toast("Brauzerni ochib bo'lmadi"); }
};

/* ---------- sana tanlagich (doim kun/oy/yil) ---------- */
const picker = { open: false, btn: null, input: null, y: 0, m: 0, allowEmpty: false };
function openPicker(btn) {
  const input = btn.parentElement.querySelector('input[type=hidden]'); const cur = input.value || today();
  const d = parseISO(cur); Object.assign(picker, { open: true, btn, input, y: d.getFullYear(), m: d.getMonth(), allowEmpty: !!btn.dataset.empty });
  renderPicker();
}
function closePicker() { picker.open = false; $('#picker-root').innerHTML = ''; }
function renderPicker() {
  const { y, m } = picker; const sel = picker.input.value; const t = today();
  const first = new Date(y, m, 1); const shift = (first.getDay() + 6) % 7; const days = new Date(y, m + 1, 0).getDate();
  const cells = []; for (let i = 0; i < shift; i++) cells.push('<span></span>');
  for (let dd = 1; dd <= days; dd++) { const iso = `${y}-${pad(m + 1)}-${pad(dd)}`; cells.push(`<button type="button" class="${iso === sel ? 'sel' : ''} ${iso === t ? 'td' : ''}" data-act="pickDay" data-iso="${iso}" aria-label="${fmtDate(iso)}">${dd}</button>`); }
  const ys = []; for (let k = y - 10; k <= y + 5; k++) ys.push(`<option value="${k}" ${k === y ? 'selected' : ''}>${k}</option>`);
  $('#picker-root').innerHTML = `<div class="back pk" data-act="pickerBg"><div class="sheet" role="dialog" aria-modal="true" aria-label="Sana tanlash">
   <div class="row" style="margin-bottom:12px"><button type="button" class="iconbtn round" data-act="pickMonth" data-d="-1" aria-label="Oldingi oy">${ico('back', 20)}</button>
    <div style="display:flex;gap:8px"><select id="pkM" aria-label="Oy">${MONTHS.map((n, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="pkY" aria-label="Yil">${ys.join('')}</select></div>
    <button type="button" class="iconbtn round" data-act="pickMonth" data-d="1" aria-label="Keyingi oy" style="transform:scaleX(-1)">${ico('back', 20)}</button></div>
   <div class="cal">${['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map(x => `<b>${x}</b>`).join('')}${cells.join('')}</div>
   <div class="row" style="margin-top:14px;gap:8px"><button type="button" class="btn o" data-act="pickDay" data-iso="${t}">Bugun · ${fmtDate(t)}</button>${picker.allowEmpty ? `<button type="button" class="btn o" style="width:auto" data-act="pickDay" data-iso="">Tozalash</button>` : ''}<button type="button" class="btn o" style="width:auto" data-act="pickerClose">Bekor</button></div>
  </div></div>`;
}
actions.pickDate = (e, el) => openPicker(el);
actions.pickMonth = (e, el) => { picker.m += +el.dataset.d; if (picker.m < 0) { picker.m = 11; picker.y--; } if (picker.m > 11) { picker.m = 0; picker.y++; } renderPicker(); };
actions.pickDay = (e, el) => { const iso = el.dataset.iso; picker.input.value = iso; picker.btn.innerHTML = iso ? fmtDate(iso) : '<span class="muted">kk/oo/yyyy</span>'; picker.input.dispatchEvent(new Event('change', { bubbles: true })); closePicker(); };
actions.pickerClose = () => closePicker();
actions.pickerBg = e => { if (e.target.classList.contains('pk')) closePicker(); };

/* ---------- PIN ekrani ---------- */
function lockView() {
  return `<div class="lock"><div style="width:64px;height:64px;border-radius:16px;background:#0E7C6B;color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;letter-spacing:-1px">KS</div><div style="font-size:18px;font-weight:600">PIN kodni kiriting</div>
  <div class="dots">${[0, 1, 2, 3].map(i => `<i class="${ui.pin.length > i ? 'on' : ''}"></i>`).join('')}</div>
  <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-act="pinKey" data-k="${k}" aria-label="${k === '⌫' ? "O'chirish" : k}">${k}</button>`).join('')}</div></div>`;
}
actions.pinKey = async (e, el) => {
  const k = el.dataset.k; if (k === '⌫') ui.pin = ui.pin.slice(0, -1); else if (ui.pin.length < 4) ui.pin += k;
  render();
  if (ui.pin.length === 4) { const ok = (await sha(ui.pin)) === db.settings.pinHash; ui.pin = ''; if (ok) { ui.locked = false; render(); } else { toast("PIN noto'g'ri"); render(); } }
};

/* ---------- import / eksport ---------- */
let fileMode = 'import';
function pickFile(mode) { fileMode = mode; setTimeout(() => { const i = $('#fileIn'); if (i) { i.value = ''; i.click(); } }, 50); }
document.addEventListener('change', async e => {
  if (e.target.id === 'q') return;
  if (e.target.id === 'pkM' || e.target.id === 'pkY') { picker.m = +$('#pkM').value; picker.y = +$('#pkY').value; renderPicker(); return; }
  if (e.target.id === 'sort') { ui.sort = e.target.value; renderStudentList(); return; }
  if (e.target.id !== 'fileIn' || !e.target.files[0]) return;
  const file = e.target.files[0];
  try {
    if (/\.json$/i.test(file.name) || file.type === 'application/json') {
      const d = JSON.parse(await file.text()); if (!d || !Array.isArray(d.students)) throw new Error("Bu ilova backup fayli emas");
      confirmBox("Backup'dan tiklash", `Faylda <b>${d.students.length}</b> ta o'quvchi bor. Hozirgi ma'lumotlar shu backup bilan <b>almashtiriladi</b>.`, async () => { const pin = db.settings.pinHash; db = migrate(d); if (!db.settings.pinHash) db.settings.pinHash = pin; await saveDb(); setTab('home'); toast('Tiklandi'); }, 'Tiklash', false);
    } else {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const res = parseWorkbook(wb);
      const replace = db.students.length > 0;
      confirmBox('Import', `Topildi: <b>${res.students.length}</b> o'quvchi, <b>${res.charges.filter(c => c.kind === 'extension').length}</b> uzaytirish, <b>${res.donations.length}</b> ehson${res.tariffs.length ? `, <b>${res.tariffs.length}</b> tarif` : ''}.${res.warnings.length ? `<br><br><span class="warn small">${res.warnings.slice(0, 6).map(esc).join('<br>')}${res.warnings.length > 6 ? `<br>… yana ${res.warnings.length - 6} ta` : ''}</span>` : ''}${replace ? "<br><br>Ilovadagi hozirgi o'quvchilar ro'yxati shu fayl bilan <b>almashtiriladi</b>." : ''}`,
        async () => { applyImport(res); await saveDb(); askNotifPermission(); setTab('home'); toast(`${res.students.length} ta o'quvchi import qilindi`); }, 'Import qilish', false);
    }
  } catch (err) { console.error(err); toast('Faylni o\'qib bo\'lmadi: ' + err.message); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { ui.search = e.target.value; renderStudentList(); } });

function sheetRows(wb, name) {
  const key = Object.keys(wb.Sheets).find(k => norm(k) === norm(name)); if (!key) return null;
  const sh = wb.Sheets[key];
  // sarlavha qatorini topish (eski fayllarda tepada sarlavha bo'lishi mumkin)
  const aoa = XLSX.utils.sheet_to_json(sh, { header: 1, defval: null, raw: true });
  let h = 0; for (let i = 0; i < Math.min(15, aoa.length); i++) { const r = (aoa[i] || []).map(norm); if (r.some(c => c === 'f.i.sh' || c === 'tarif' || c === 'sana' || c === 'jinsi' || c.startsWith('oquvchi id'))) { h = i; break; } }
  return XLSX.utils.sheet_to_json(sh, { defval: null, raw: true, range: h });
}
const col = (row, ...names) => { for (const k of Object.keys(row)) { const nk = norm(k); if (names.some(n => nk.startsWith(norm(n)))) return row[k]; } return null; };
function toDateISO(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date) { const d = new Date(v.getTime() + 12 * 3600000); return toISO(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); }
  if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); return d ? `${d.y}-${pad(d.m)}-${pad(d.d)}` : null; }
  const m = String(v).trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/); if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  const m2 = String(v).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m2) return `${m2[1]}-${pad(m2[2])}-${pad(m2[3])}`;
  return null;
}
function parseWorkbook(wb) {
  const res = { students: [], charges: [], payments: [], donations: [], tariffs: [], lists: null, warnings: [] };
  const rows = sheetRows(wb, "O'quvchilar") || sheetRows(wb, wb.SheetNames[0]) || [];
  const byExt = {};
  rows.forEach((r, i) => {
    const name = String(col(r, 'F.I.Sh', 'FISh', 'Ism') || '').trim(); if (!name) return;
    const joinDate = toDateISO(col(r, "A'zo bo'lgan", 'Azo')); const line = i + 2;
    if (!joinDate) { res.warnings.push(`${line}-qator (${name}): a'zo bo'lgan sana yo'q — o'tkazib yuborildi`); return; }
    const extId = col(r, 'ID', 'T/r'); const sid = uid();
    const price = num(col(r, 'Kurs narxi', "To'lov summasi")); let paid = col(r, "To'langan"); paid = paid === null ? price : num(paid);
    const by = num(col(r, "Tug'ilgan"));
    const holat = norm(col(r, 'Holat'));
    const s = { id: sid, num: num(extId) || i + 1, name, gender: col(r, 'Jinsi') || '', birthYear: by > 1900 ? by : null, region: col(r, 'Hudud', 'Qayerdan') || '', activity: col(r, 'Faoliyati') || '', tariff: String(col(r, 'Tarif') || '').trim(), joinDate, note: String(col(r, 'Izoh') || '').trim(), status: holat.startsWith('chetlat') ? 'expelled' : 'active', createdAt: today() };
    if (s.status === 'expelled') s.expelledAt = joinDate;
    res.students.push(s);
    if (extId !== null && extId !== '') byExt[String(extId).trim()] = sid;
    const due = toDateISO(col(r, "Qarz to'lash", 'muddat')) || addDays(joinDate, db.settings.defaultDueDays);
    const ch = { id: uid(), studentId: sid, kind: 'course', date: joinDate, amount: price, dueDate: due }; res.charges.push(ch);
    if (paid > 0) res.payments.push({ id: uid(), chargeId: ch.id, date: joinDate, amount: paid });
    if (paid > price && price > 0) res.warnings.push(`${line}-qator (${name}): to'langan narxdan ko'p`);
  });
  const ext = (sheetRows(wb, 'Uzaytirishlar') || []).map(r => ({ id: String(col(r, "O'quvchi ID", 'ID') ?? '').trim(), date: toDateISO(col(r, 'Uzaytirilgan', 'Sana')), price: num(col(r, 'Narx')), paid: col(r, "To'langan") })).filter(x => x.id && x.date).sort((a, b) => a.date.localeCompare(b.date));
  const ends = {};
  for (const x of ext) {
    const sid = byExt[x.id]; if (!sid) { res.warnings.push(`Uzaytirish: ID ${x.id} li o'quvchi topilmadi`); continue; }
    const s = res.students.find(y => y.id === sid);
    const startYear = parseISO(s.joinDate).getFullYear();
    let end = ends[sid] || (startYear >= db.settings.accessStartYear ? addMonths(s.joinDate, db.settings.accessMonths) : x.date);
    const base = end > x.date ? end : x.date; const newEnd = addMonths(base, db.settings.accessMonths); ends[sid] = newEnd;
    const ch = { id: uid(), studentId: sid, kind: 'extension', date: x.date, amount: x.price, dueDate: addDays(x.date, db.settings.defaultDueDays), newEnd }; res.charges.push(ch);
    const pd = x.paid === null ? x.price : num(x.paid); if (pd > 0) res.payments.push({ id: uid(), chargeId: ch.id, date: x.date, amount: pd });
  }
  (sheetRows(wb, 'Ehson') || []).forEach(r => { const d = toDateISO(col(r, 'Sana')); const a = num(col(r, 'Summa')); if (d && a) res.donations.push({ id: uid(), date: d, amount: a, note: String(col(r, 'Izoh') || '').trim() }); });
  (sheetRows(wb, 'Tariflar') || []).forEach(r => { const n = String(col(r, 'Tarif') || '').trim(); if (n && n.length <= 30) res.tariffs.push({ name: n, price: num(col(r, 'Hozirgi narxi', 'Narx')) }); });
  const lr = sheetRows(wb, "Ro'yxatlar");
  if (lr) { const pick = k => [...new Set(lr.map(r => col(r, k)).filter(Boolean).map(x => String(x).trim()))]; res.lists = { gender: pick('Jinsi'), activity: pick('Faoliyati'), region: pick('Hudud') }; }
  // yangi tariflar o'quvchilardan
  const tn = new Set(res.tariffs.map(t => t.name)); res.students.forEach(s => { if (s.tariff && !tn.has(s.tariff) && res.tariffs.length) { res.tariffs.push({ name: s.tariff, price: 0 }); tn.add(s.tariff); } });
  return res;
}
function applyImport(res) {
  db.students = res.students; db.charges = res.charges; db.payments = res.payments;
  if (res.donations.length) db.donations = res.donations;
  if (res.tariffs.length) db.settings.tariffs = res.tariffs;
  else { const tn = new Set(db.settings.tariffs.map(t => t.name)); res.students.forEach(s => { if (s.tariff && !tn.has(s.tariff)) { db.settings.tariffs.push({ name: s.tariff, price: 0 }); tn.add(s.tariff); } }); }
  if (res.lists) for (const k of ['gender', 'activity', 'region']) if (res.lists[k].length) db.settings.lists[k] = res.lists[k];
}
function buildWorkbook() {
  const wb = XLSX.utils.book_new();
  const st = db.students.slice().sort((a, b) => (a.num || 0) - (b.num || 0));
  const toD = s => s ? parseISO(s) : null;
  const rows = [['ID', 'F.I.Sh', 'Jinsi', "Tug'ilgan yili", 'Hudud', 'Faoliyati', 'Tarif', "Kurs narxi, so'm", "To'langan, so'm", "A'zo bo'lgan kuni", "Qarz to'lash muddati", 'Holat', 'Izoh']];
  st.forEach(s => { const c = db.charges.find(x => x.studentId === s.id && x.kind === 'course'); rows.push([s.num, s.name, s.gender, s.birthYear, s.region, s.activity, s.tariff, c ? c.amount : 0, c ? chargePaid(c) : 0, toD(s.joinDate), c && chargeDebt(c) > 0 ? toD(c.dueDate) : null, s.status === 'expelled' ? 'Chetlatilgan' : 'Faol', s.note]); });
  const sh = XLSX.utils.aoa_to_sheet(rows, { cellDates: true, dateNF: 'dd/mm/yyyy' }); sh['!cols'] = [6, 28, 9, 10, 14, 14, 11, 13, 13, 13, 13, 12, 30].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, sh, "O'quvchilar");
  const ex = [["O'quvchi ID", "F.I.Sh (ma'lumot uchun)", 'Uzaytirilgan kuni', "Narx, so'm", "To'langan, so'm", 'Izoh']];
  db.charges.filter(c => c.kind === 'extension').forEach(c => { const s = S(c.studentId); if (s) ex.push([s.num, s.name, toD(c.date), c.amount, chargePaid(c), '']); });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ex, { cellDates: true, dateNF: 'dd/mm/yyyy' }), 'Uzaytirishlar');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Sana', "Summa, so'm", 'Izoh'], ...db.donations.map(d => [toD(d.date), d.amount, d.note])], { cellDates: true, dateNF: 'dd/mm/yyyy' }), 'Ehson');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Tarif', "Hozirgi narxi, so'm"], ...db.settings.tariffs.map(t => [t.name, t.price])]), 'Tariflar');
  const L = db.settings.lists; const n = Math.max(L.gender.length, L.activity.length, L.region.length, 2);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Jinsi', 'Faoliyati', 'Hudud', 'Holat'], ...Array.from({ length: n }, (_, i) => [L.gender[i] || null, L.activity[i] || null, L.region[i] || null, ['Faol', 'Chetlatilgan'][i] || null])]), "Ro'yxatlar");
  return wb;
}
async function shareFile(name, base64, mime, text) {
  if (!isNative) { const a = document.createElement('a'); a.href = `data:${mime};base64,${base64}`; a.download = name; a.click(); return true; }
  const w = await P.Filesystem.writeFile({ path: name, data: base64, directory: 'CACHE' });
  try { await P.Share.share({ title: name, text, files: [w.uri], dialogTitle: 'Yuborish yoki saqlash' }); } catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; return false; }
  return true;
}
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`; };
async function exportXlsx() {
  try { const b64 = XLSX.write(buildWorkbook(), { type: 'base64', bookType: 'xlsx' });
    await shareFile(`KS-Students-${stamp()}.xlsx`, b64, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', "O'quvchilar ro'yxati"); } catch (e) { console.error(e); toast('Eksportda xato: ' + e.message); }
}
async function backup() {
  try { const json = JSON.stringify(Object.assign({}, db, { exportedAt: new Date().toISOString(), app: 'kurs-oquvchilar', settings: Object.assign({}, db.settings, { pinHash: null }) }));
    const b64 = btoa(unescape(encodeURIComponent(json)));
    const ok = await shareFile(`ks-students-backup-${stamp()}.json`, b64, 'application/json', 'KS Students backup');
    if (ok) { db.settings.lastBackup = today(); await saveDb(); render(); }
  } catch (e) { console.error(e); toast('Backupda xato: ' + e.message); }
}

/* ---------- hodisalar ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { setTab(t.dataset.tab); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const fn = actions[a.dataset.act]; if (!fn) return;
  if (a.tagName === 'INPUT') { fn(e, a); return; }
  if (a.dataset.act === 'modalBg' || a.dataset.act === 'pickerBg') { fn(e, a); return; }
  e.preventDefault(); fn(e, a);
});

async function init() {
  await loadDb();
  await refreshTokenTail();
  if (db.settings.pinHash) ui.locked = true;
  render();
  if (isNative) {
    P.App.addListener('backButton', () => { if (ui.locked) return; if (!back()) P.App.exitApp(); });
    let hiddenAt = 0;
    P.App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) hiddenAt = Date.now();
      else if (db.settings.pinHash && hiddenAt && Date.now() - hiddenAt > 60000) { ui.locked = true; ui.pin = ''; closeModal(); closePicker(); render(); }
    });
    if (P.LocalNotifications) P.LocalNotifications.addListener('localNotificationActionPerformed', ev => { const sid = ev.notification && ev.notification.extra && ev.notification.extra.sid; if (sid && S(sid)) { ui.tab = 'debts'; ui.stack = [{ name: 'student', id: sid }]; render(); } });
    scheduleNotifications();
  }
}
init();
