// روحًا — نسخة الويب: الأساسيات (الحالة، الترجمة، أدوات DOM)
import { STR } from './i18n.js';

// ------------------------------------------------------------ الحالة (محفوظة على الجهاز فقط)
const KEY = 'ruhan.v1';
const DEFAULTS = {
  lang: '', theme: 0,                     // 0 فاتح، 3 ورد الشام، 2 الليل الدمشقي
  reciter: 'ar.alafasy',
  // الختمة
  planDays: 0, planStart: null, lastPage: 0, khatmas: 0, log: {}, bookmark: 0, lastViewed: 0,
  // الصلاة
  lat: null, lng: null, city: '', method: 'MWL', hanafi: false,
  // الأذكار والتسبيح
  adhkarDone: {}, tasbih: { i: 0, n: 0, total: 0 },
  // الحفظ
  hifzRanges: [], hifzIdx: 0, hifzNext: 0, hifzPerDay: 5, hifzRepeat: 3, hifzPause: -1,
  hifzSegs: [], hifzNewDate: '', hifzHideLt: false, hifzHideTr: false,
  installHidden: 0,
};

function load() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; }
  catch { return { ...DEFAULTS }; }
}
export const state = load();
const listeners = new Set();
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }
let saveTimer = 0;
export function save(patch, { silent = false } = {}) {
  if (patch) Object.assign(state, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }, 60);
  if (!silent) listeners.forEach(f => f());
}
export function exportData() { return JSON.stringify({ app: 'ruhan', v: 1, at: new Date().toISOString(), data: state }, null, 1); }
export function importData(text) {
  const j = JSON.parse(text);
  const d = j && j.app === 'ruhan' ? j.data : null;
  if (!d || typeof d !== 'object') throw new Error('bad file');
  const clean = {};
  for (const k of Object.keys(DEFAULTS)) if (k in d) clean[k] = d[k];
  save(clean);
}
// نطلب من المتصفح ما يمسح البيانات (Safari بيمسح أحياناً بيانات المواقع)
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}

// ------------------------------------------------------------ اللغة
export const LANGS = ['ar', 'en', 'de'];
export function lang() {
  if (LANGS.includes(state.lang)) return state.lang;
  const n = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS.includes(n) ? n : 'en';
}
const IDX = { ar: 0, de: 1, en: 2 };
export function t(key, ...args) {
  const row = STR[key];
  let s = row ? (row[IDX[lang()]] || row[2]) : key;
  args.forEach((a, i) => { s = s.split(`%${i + 1}$s`).join(num(a)).split(`%${i + 1}$d`).join(num(a)); });
  return s;
}
export const isAr = () => lang() === 'ar';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function num(n) {
  const s = String(n);
  return isAr() ? s.replace(/[0-9]/g, d => AR_DIGITS[d]) : s;
}
export function arDigits(n) { return String(n).replace(/[0-9]/g, d => AR_DIGITS[d]); }

// ------------------------------------------------------------ أدوات
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + n));
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
}
export function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2400);
}

// ------------------------------------------------------------ نافذة سفلية (Bottom sheet)
export function sheet(html, { onOpen, cls = '' } = {}) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet ${cls}" role="dialog"><div class="sheet-grip"></div>${html}</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  onOpen && onOpen(wrap.querySelector('.sheet'));
  return wrap.querySelector('.sheet');
}
export function closeSheet() {
  $$('.sheet-wrap').forEach(w => { w.classList.remove('open'); setTimeout(() => w.remove(), 250); });
}

// ------------------------------------------------------------ أيقونات (SVG بسيطة)
const P = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  book: 'M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0zM12 5.5V19',
  hifz: 'M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9M19 7v13',
  mosque: 'M12 3c2.5 2 4 3.6 4 5.5A4 4 0 0 1 12 12a4 4 0 0 1-4-3.5C8 6.6 9.5 5 12 3zM5 21v-7h14v7M3 21h18M10 21v-3a2 2 0 0 1 4 0v3M5 14V9m14 5V9',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm8 3-.1-1.2 2-1.6-2-3.4-2.4.9a8 8 0 0 0-2-1.2L15 3h-4l-.5 2.5a8 8 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.6L6 12l.1 1.2-2 1.6 2 3.4 2.4-.9a8 8 0 0 0 2 1.2L11 21h4l.5-2.5a8 8 0 0 0 2-1.2l2.4.9 2-3.4-2-1.6z',
  play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zm6 0h4v14h-4z', stop: 'M7 7h10v10H7z',
  next: 'M15 6 9 12l6 6', prev: 'M9 6l6 6-6 6', close: 'M6 6l12 12M18 6 6 18',
  bookmark: 'M7 4h10v16l-5-4-5 4z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  bed: 'M3 18v-8m0 4h18v4M21 18v-4a3 3 0 0 0-3-3h-7v3M7 11a2 2 0 1 0 0 .01',
  hands: 'M8 13V6a1.5 1.5 0 0 1 3 0v5m0-6a1.5 1.5 0 0 1 3 0v6m0-4a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6 7s-5-2-6.5-4.5L3 13a1.5 1.5 0 0 1 2.5-1.5L8 14',
  beads: 'M12 3a2 2 0 1 0 0 .01M6 6a2 2 0 1 0 0 .01M18 6a2 2 0 1 0 0 .01M4 12a2 2 0 1 0 0 .01M20 12a2 2 0 1 0 0 .01M12 14v4m-2 3h4',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  sunrise: 'M4 18h16M12 4v6m-4-2 4-4 4 4M6.3 13.3 5 12m12.7 1.3L19 12M8 18a4 4 0 0 1 8 0',
  travel: 'M3 13h18M5 13l2-6h10l2 6M6 17a2 2 0 1 0 0 .01M18 17a2 2 0 1 0 0 .01',
  shield: 'M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z',
  door: 'M6 21V4h10v17M4 21h16M13 12h.01',
  quran: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h12M12 7l1 2 2 .3-1.5 1.4.4 2.1L12 11.8l-1.9 1 .4-2.1L9 9.3l2-.3z',
  pin: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zm0-13a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7',
  plus: 'M12 5v14M5 12h14', check: 'M5 12l5 5 9-10', reset: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  download: 'M12 4v11m-4-4 4 4 4-4M5 19h14', upload: 'M12 20V9m-4 4 4-4 4 4M5 5h14',
  voice: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z',
  palette: 'M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-.9.8-1.7 1.8-1.7H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M14 7.5h.01M16.5 11h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01', mail: 'M4 6h16v12H4zm0 0 8 7 8-7',
  repeat: 'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3m13-3v2a4 4 0 0 1-4 4H4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2',
};
export function icon(name, size = 22, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || ''}"/></svg>`;
}
