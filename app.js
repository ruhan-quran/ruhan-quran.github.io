// روحًا — نسخة الويب (للآيفون وكل الأجهزة)
import { state, save, onChange, t, num, esc, icon, lang, isAr, $, $$, closeSheet } from './core.js';
import { loadMeta, META, surahName, surahOfPage } from './data.js';
import { starTile, khatamTile, medallionUri, bandUri } from './ornament.js';
import { fmtCountdown, nextPrayer } from './prayer.js';
import { openReader, readerAction, indexSheet } from './mushaf.js';
import { renderHifz, hifzAction } from './hifz.js';
import { renderAdhkar, dhikrTap, renderTasbih, tasbihTap, tasbihReset } from './adhkar.js';
import {
  renderHome, renderPrayer, renderSettings, planSheet, wirdDone, locate, citySheet, methodSheet, startCompass,
  reciterSheet, doExport, doImport,
} from './screens.js';

const TABS = [['home', 'tab_home', 'home'], ['mushaf', 'tab_mushaf', 'book'], ['hifz', 'tab_hifz', 'hifz'], ['prayer', 'tab_prayer', 'mosque'], ['settings', 'tab_settings', 'gear']];
let route = (location.hash.slice(1) || 'home').split('/');

// ------------------------------------------------------------ المظهر واللغة
const THEME_PATTERN = { 0: 'rgba(31,111,92,.08)', 3: 'rgba(107,43,74,.08)', 2: 'rgba(212,175,90,.08)' };
const THEME_BAR = { 0: '#F7EFDF', 3: '#F8F0F0', 2: '#111315' };
function applyLook() {
  const th = [0, 2, 3].includes(state.theme) ? state.theme : 0;
  document.documentElement.dataset.theme = th;
  document.documentElement.lang = lang();
  document.documentElement.dir = isAr() ? 'rtl' : 'ltr';
  document.documentElement.style.setProperty('--pattern', starTile(THEME_PATTERN[th]));
  document.documentElement.style.setProperty('--pattern-strong', starTile(THEME_PATTERN[th].replace(/[\d.]+\)$/, '.16)')));
  $('meta[name="theme-color"]').setAttribute('content', THEME_BAR[th]);
  document.title = t('app_name');
  // خلفية الكمبيوتر: نقشة الخاتم، ميداليات بالزوايا، وشريط الحلقات فوق الإطار
  const B = BACKDROP[th], st = document.documentElement.style;
  st.setProperty('--khatam', khatamTile(B.line, 120, 1));
  st.setProperty('--medallion', medallionUri(B.med, B.medFill));
  st.setProperty('--band', bandUri(th));
  const tg = $('#tagline'); if (tg) tg.textContent = t('tagline');
}
const BACKDROP = {
  0: { line: 'rgba(31,111,92,.13)', med: 'rgba(184,144,28,.42)', medFill: 'rgba(31,111,92,.05)' },
  3: { line: 'rgba(107,43,74,.12)', med: 'rgba(185,138,126,.5)', medFill: 'rgba(107,43,74,.05)' },
  2: { line: 'rgba(212,175,90,.12)', med: 'rgba(212,175,90,.32)', medFill: 'rgba(15,74,51,.35)' },
};

// ------------------------------------------------------------ الشاشات
function render() {
  applyLook();
  const main = $('#main');
  const [r, arg] = route;
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === (['adhkar', 'tasbih'].includes(r) ? 'home' : r)));
  main.className = 'screen s-' + r;
  if (r === 'home') renderHome(main);
  else if (r === 'mushaf') renderMushafTab(main);
  else if (r === 'hifz') renderHifz(main);
  else if (r === 'prayer') renderPrayer(main);
  else if (r === 'settings') renderSettings(main);
  else if (r === 'adhkar') renderAdhkar(main, arg);
  else if (r === 'tasbih') renderTasbih(main);
  else { route = ['home']; return render(); }
}
function go(r, arg, { push = true } = {}) {
  route = arg ? [r, arg] : [r];
  const h = '#' + route.join('/');
  if (push && location.hash !== h) history.pushState(null, '', h);
  render();
  scrollTo(0, 0);
}
addEventListener('popstate', () => { closeSheet(); route = (location.hash.slice(1) || 'home').split('/'); render(); });

function renderMushafTab(el) {
  const rows = META.s.map((m, i) => `<button class="srow" data-act="read" data-p="${m[5]}" data-q="${esc(m[0] + ' ' + m[1] + ' ' + m[2] + ' ' + (i + 1))}">
    <span class="snum">${num(i + 1)}</span>
    <span class="sname"><b>${esc(isAr() ? m[0] : m[1])}</b><small>${esc(isAr() ? (m[3] ? t('meccan') : t('medinan')) : m[2])} • ${esc(t('ayahs_n', m[4]))}</small></span>
    <span class="sar">${isAr() ? '' : esc(m[0])}</span><span class="spg">${num(m[5])}</span></button>`).join('');
  el.innerHTML = `<div class="mtab"><h1 class="ptitle">${esc(t('tab_mushaf'))}</h1>
    <button class="card linkcard" data-act="read" data-p="${state.lastViewed || 1}">${icon('book', 22)}<span><b>${esc(t('continue_page', state.lastViewed || 1))}</b>
      <small>${esc(surahName(surahOfPage(state.lastViewed || 1)))}</small></span></button>
    ${state.bookmark ? `<button class="card linkcard" data-act="read" data-p="${state.bookmark}">${icon('bookmark', 22)}<span><b>${esc(t('page_n', state.bookmark))}</b><small>${esc(t('bookmark'))}</small></span></button>` : ''}
    <input class="search" type="search" placeholder="${esc(t('search_surah'))}" data-filter=".srow">
    <div class="slist">${rows}</div></div>`;
}

// ------------------------------------------------------------ الأزرار (تفويض الأحداث)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.tagName === 'INPUT') return;
  const act = b.dataset.act, d = b.dataset;
  if (act.startsWith('reader-') || act === 'retry-page') return readerAction(act);
  if (act.startsWith('hifz-')) return hifzAction(act, d);
  switch (act) {
    case 'tab': return go(d.tab);
    case 'back': return history.length > 1 ? history.back() : go('home');
    case 'go-hifz': return go('hifz');
    case 'read': return openReader(+d.p || 1);
    case 'plan': return planSheet();
    case 'wird-done': return wirdDone(d.p);
    case 'adhkar': return go('adhkar', d.k);
    case 'adhkar-tab': { route = ['adhkar', d.k]; history.replaceState(null, '', '#adhkar/' + d.k); render(); return; }
    case 'dhikr-tap': return dhikrTap(b);
    case 'tasbih': return go('tasbih');
    case 'tasbih-tap': return tasbihTap($('#main'));
    case 'tasbih-reset': return tasbihReset($('#main'));
    case 'locate': return locate();
    case 'city': return citySheet();
    case 'method': return methodSheet();
    case 'compass': return startCompass($('#main'));
    case 'theme': return save({ theme: +d.v });
    case 'lang': return save({ lang: d.v });
    case 'reciter': return reciterSheet();
    case 'export': return doExport();
    case 'install-hide': return save({ installHidden: Date.now() + 14 * 864e5 });
    case 'install': return promptInstall();
  }
});
document.addEventListener('change', e => {
  const a = e.target.dataset.act;
  if (a === 'hanafi') save({ hanafi: e.target.checked });
  if (a === 'import' && e.target.files[0]) doImport(e.target.files[0]);
});
document.addEventListener('input', e => {
  const f = e.target.dataset.filter; if (!f) return;
  const q = e.target.value.trim().toLowerCase();
  $$(f).forEach(r => { r.hidden = q && !(r.dataset.q || '').toLowerCase().includes(q); });
});

// العدّ التنازلي للصلاة
setInterval(() => {
  const el = $('[data-cd]'); if (!el) return;
  const ms = +el.dataset.cd - Date.now();
  if (ms <= 0) { if (!$('.sheet-wrap')) render(); return; }
  el.textContent = num(fmtCountdown(ms));
}, 1000);
// يوم جديد / رجوع للتطبيق
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('.sheet-wrap') && !document.body.classList.contains('reading')) render(); });

// تثبيت كتطبيق على الكمبيوتر وأندرويد (Chrome / Edge)
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; window.__canInstall = true; if (route[0] === 'settings' || route[0] === 'home') render(); });
addEventListener('appinstalled', () => { installEvt = null; window.__canInstall = false; });
async function promptInstall() { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch {} installEvt = null; window.__canInstall = false; render(); }

// ------------------------------------------------------------ البداية
async function start() {
  applyLook();
  await loadMeta();
  $('#nav').innerHTML = TABS.map(([k, l, ic]) => `<button data-act="tab" data-tab="${k}">${icon(ic, 24)}<span>${esc(t(l))}</span></button>`).join('');
  onChange(() => {
    $$('#nav button span').forEach((s, i) => { s.textContent = t(TABS[i][1]); });
    if (!document.body.classList.contains('reading')) render();
  });
  render();
  $('#splash')?.remove();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
