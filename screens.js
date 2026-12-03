// روحًا — الرئيسية والصلاة والإعدادات
import { state, save, t, num, esc, icon, sheet, closeSheet, toast, isAr, lang, LANGS, todayKey, exportData, importData, $, $$ } from './core.js';
import { RECITERS, reciterName, TOTAL_PAGES, META, surahName, surahOfPage } from './data.js';
import { METHODS, NAMES, FIVE, timesFor, nextPrayer, currentPrayer, qibla, suggestMethod, fmtTime, fmtCountdown } from './prayer.js';
import { todayRange, todayDone, startPlan, stopPlan, isFinished, daysLeft, streak, readUpTo } from './khatma.js';
import { cornerSvg } from './ornament.js';
import { hifzHomeButton } from './hifz.js';
import { TABS } from './adhkar.js';

const greetingKey = () => { const h = new Date().getHours(); return h < 12 ? 'good_morning' : h < 18 ? 'good_afternoon' : 'good_evening'; };

// ------------------------------------------------------------ بطاقة الصلاة (الرئيسية والصلاة)
export function prayerHero() {
  if (state.lat == null) return `<div class="hero">${cornerSvg()}<div class="hero-in center">
    <div class="h-ic">${icon('mosque', 30)}</div><p>${esc(t('set_location_hint'))}</p>
    <button class="btn light" data-act="locate">${icon('pin', 18)} ${esc(t('set_location'))}</button></div></div>`;
  const np = nextPrayer();
  const cur = currentPrayer();
  const row = FIVE.map(i => `<div class="pt ${i === cur ? 'on' : ''}"><small>${esc(t(NAMES[i]))}</small><b>${esc(fmtTime(np.today[i], lang()))}</b></div>`).join('');
  const m = METHODS.find(x => x.key === state.method) || METHODS[0];
  return `<div class="hero">${cornerSvg()}<div class="hero-in">
    <small class="h-lbl">${esc(t('next_prayer'))}</small>
    <div class="h-name">${esc(t(NAMES[np.idx]))}<span class="h-time">${esc(fmtTime(np.time, lang()))}</span></div>
    <div class="h-cd"><span data-cd="${np.time.getTime()}">${num(fmtCountdown(np.time - Date.now()))}</span> <small>${esc(t('remaining'))}</small></div>
    <div class="h-row">${row}</div>
    <small class="h-city">${icon('pin', 13)} ${esc(state.city || `${state.lat.toFixed(2)}, ${state.lng.toFixed(2)}`)} • ${esc(t(m.label))}</small></div></div>`;
}

// ------------------------------------------------------------ الرئيسية
export function renderHome(el) {
  const r = todayRange();
  let wird;
  if (!state.planDays) wird = `<div class="card wird"><h3>${esc(t('no_plan_title'))}</h3><p class="muted">${esc(t('no_plan_text'))}</p>
    <button class="btn" data-act="plan">${esc(t('start_khatma'))}</button></div>`;
  else if (isFinished()) wird = `<div class="card wird center"><h3>${esc(t('khatma_done_title'))}</h3><p class="dua">${esc(t('khatma_dua'))}</p>
    <button class="btn" data-act="plan">${esc(t('new_khatma'))}</button></div>`;
  else {
    const pct = Math.round(state.lastPage / TOTAL_PAGES * 100);
    const done = todayDone();
    wird = `<div class="card wird">
      <div class="ch"><h3>${esc(t('today_wird'))}</h3><small class="muted">${esc(t('days_left', daysLeft()))}</small></div>
      ${done ? `<p class="ok">${esc(t('wird_done'))}</p>` : `<p class="wr">${esc(t('pages_range', r[0], r[1]))}<small> • ${esc(surahName(surahOfPage(r[0])))}</small></p>`}
      <div class="big"><span class="bar lg"><i style="width:${pct}%"></i></span><b>${num(pct)}%</b></div>
      <div class="row2">
        <button class="btn" data-act="read" data-p="${done ? state.lastPage + 1 : Math.max(r[0], state.lastPage + 1)}">${esc(done ? t('read_more') : t('read_now'))}</button>
        ${done ? '' : `<button class="btn ghost" data-act="wird-done" data-p="${r[1]}">${esc(t('wird_finished_btn'))}</button>`}
      </div></div>`;
  }
  const adhkar = TABS.slice(0, 4).map(([k, l, ic]) => {
    const ok = state.adhkarDone[k] === todayKey();
    return `<button class="tile ${ok ? 'ok' : ''}" data-act="adhkar" data-k="${k}">${icon(ic, 26)}<span>${esc(t(l))}</span>${ok ? `<i>${icon('check', 14)}</i>` : ''}</button>`;
  }).join('');
  const st = streak();
  el.innerHTML = `<div class="home">
    <div class="hello"><div><small class="muted">${esc(t('greeting'))}</small><h1>${esc(t(greetingKey()))}</h1></div>
      ${st > 1 ? `<span class="streak">${icon('star', 14)} ${num(st)}</span>` : ''}</div>
    ${installCard()}
    ${prayerHero()}
    ${wird}
    ${hifzHomeButton()}
    <h2 class="stitle">${esc(t('adhkar'))}</h2>
    <div class="tiles">${adhkar}
      <button class="tile" data-act="adhkar" data-k="after_prayer">${icon('list', 26)}<span>${esc(t('more_adhkar'))}</span></button>
      <button class="tile" data-act="tasbih">${icon('beads', 26)}<span>${esc(t('w_tasbih'))}</span></button></div>
    <button class="card linkcard" data-act="read" data-p="${state.lastViewed || 1}">${icon('book', 22)}
      <span><b>${esc(t('tab_mushaf'))}</b><small>${esc(t('continue_page', state.lastViewed || 1))}</small></span></button>
  </div>`;
}

// ------------------------------------------------------------ بطاقة التثبيت (آيفون) — أو رابط التطبيق (أندرويد)
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(navigator.userAgent);
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installCard() {
  if (isStandalone() || state.installHidden > Date.now()) return '';
  if (isAndroid()) return `<div class="card install"><b>${esc(t('android_app_title'))}</b><p class="muted">${esc(t('android_app_text'))}</p>
    <div class="row2"><a class="btn" href="https://play.google.com/store/apps/details?id=com.akrad.ruhan" target="_blank" rel="noopener">Google Play</a>
    <button class="btn ghost" data-act="install-hide">${esc(t('later'))}</button></div></div>`;
  if (!isIOS()) return window.__canInstall ? `<div class="card install"><b>${esc(t('install_desktop_title'))}</b><p class="muted">${esc(t('install_desktop_text'))}</p>
    <div class="row2"><button class="btn" data-act="install">${icon('download', 18)} ${esc(t('install_btn'))}</button><button class="btn ghost" data-act="install-hide">${esc(t('later'))}</button></div></div>` : '';
  return `<div class="card install"><b>${esc(t('install_title'))}</b><p class="muted">${esc(t('install_why'))}</p>
    <ol><li>${esc(t('install_step1'))} ${icon('share', 16)}</li><li>${esc(t('install_step2'))}</li><li>${esc(t('install_step3'))}</li></ol>
    <button class="link" data-act="install-hide">${esc(t('later'))}</button></div>`;
}

// ------------------------------------------------------------ خطة الختمة
export function planSheet() {
  const opts = [7, 10, 15, 20, 30, 60, 90, 120];
  const sh = sheet(`<h3>${esc(t('plan_title'))}</h3><p class="muted">${esc(t('plan_question'))}</p>
    <div class="pgrid">${opts.map(d => `<button class="pchip" data-d="${d}"><b>${num(d)}</b><small>${esc(t('pages_per_day', Math.ceil(TOTAL_PAGES / d)))}</small></button>`).join('')}</div>
    ${state.planDays ? `<button class="btn ghost wide" data-stop>${esc(t('reset_plan'))}</button>` : ''}`);
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-d]');
    if (b) { startPlan(+b.dataset.d); closeSheet(); toast(t('plan_started')); }
    if (e.target.closest('[data-stop]')) { stopPlan(); closeSheet(); }
  });
}
export function wirdDone(p) { const fin = readUpTo(+p); toast(fin ? t('khatma_done_title') : t('wird_done')); }

// ------------------------------------------------------------ الصلاة
export function renderPrayer(el) {
  let list = '';
  if (state.lat != null) {
    const tt = timesFor(), cur = currentPrayer();
    list = `<div class="card plist">${NAMES.map((n, i) => `<div class="prow ${i === cur ? 'on' : ''} ${i === 1 ? 'sr' : ''}"><span>${esc(t(n))}</span><b>${esc(fmtTime(tt[i], lang()))}</b></div>`).join('')}</div>`;
  }
  const m = METHODS.find(x => x.key === state.method) || METHODS[0];
  const q = state.lat != null ? qibla() : null;
  el.innerHTML = `<div class="prayer">
    <h1 class="ptitle">${esc(t('prayer_times'))}</h1>
    ${prayerHero()}${list}
    ${q != null ? `<div class="card qcard"><div class="ch"><h3>${esc(t('qibla'))}</h3><b>${num(Math.round(q))}°</b></div>
      <div class="compass" data-q="${q}"><div class="rose"><span class="n">N</span><div class="needle" style="transform:rotate(${q}deg)"><i></i></div></div></div>
      <button class="btn ghost wide" data-act="compass">${icon('compass', 18)} ${esc(t('qibla_live'))}</button><p class="muted small center qhint"></p></div>` : ''}
    <div class="card settings">
      <h3>${esc(t('prayer_settings'))}</h3>
      <button class="srow2" data-act="locate">${icon('pin', 20)}<span><b>${esc(t('location'))}</b><small>${esc(state.city || (state.lat != null ? `${state.lat.toFixed(3)}, ${state.lng.toFixed(3)}` : t('set_location_short')))}</small></span></button>
      <button class="srow2" data-act="city">${icon('globe', 20)}<span><b>${esc(t('search_city'))}</b><small>${esc(t('search_city_hint'))}</small></span></button>
      <button class="srow2" data-act="method">${icon('clock', 20)}<span><b>${esc(t('calc_method'))}</b><small>${esc(t(m.label))}</small></span></button>
      <label class="srow2 sw">${icon('sun', 20)}<span><b>${esc(t('asr_hanafi'))}</b><small>${esc(t('asr_hanafi_hint'))}</small></span><input type="checkbox" data-act="hanafi" ${state.hanafi ? 'checked' : ''}></label>
      <p class="muted small">${esc(t('web_no_adhan'))}</p>
    </div></div>`;
}
export function locate() {
  if (!navigator.geolocation) { toast(t('location_failed')); return; }
  toast(t('locating'));
  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = +pos.coords.latitude.toFixed(4), lng = +pos.coords.longitude.toFixed(4);
    const patch = { lat, lng, city: '' };
    if (state.lat == null) patch.method = suggestMethod(lat, lng);
    save(patch);
    // اسم المدينة (اختياري): OpenStreetMap
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat=${lat}&lon=${lng}&accept-language=${lang()}`);
      const j = await r.json(); const a = j.address || {};
      const city = a.city || a.town || a.village || a.county || a.state || '';
      if (city) save({ city });
    } catch {}
  }, () => toast(t('location_failed')), { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600e3 });
}
export function citySheet() {
  const sh = sheet(`<h3>${esc(t('search_city'))}</h3><form class="cform"><input class="search" type="search" placeholder="${esc(t('search_city_ph'))}" autofocus><button class="btn">${esc(t('search'))}</button></form>
    <div class="clist"></div><p class="muted small">${esc(t('search_city_hint'))}</p>`);
  $('form', sh).addEventListener('submit', async e => {
    e.preventDefault();
    const q = $('input', sh).value.trim(); if (!q) return;
    const box = $('.clist', sh); box.innerHTML = '<div class="spin"></div>';
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(q)}&accept-language=${lang()}`);
      const j = await r.json();
      box.innerHTML = j.length ? j.map(p => `<button class="srow2" data-lat="${p.lat}" data-lng="${p.lon}" data-n="${esc(p.display_name.split(',')[0])}">${icon('pin', 18)}<span><b>${esc(p.display_name.split(',')[0])}</b><small>${esc(p.display_name)}</small></span></button>`).join('') : `<p class="muted">${esc(t('no_results'))}</p>`;
    } catch { box.innerHTML = `<p class="muted">${esc(t('need_internet'))}</p>`; }
  });
  sh.addEventListener('click', e => {
    const b = e.target.closest('[data-lat]'); if (!b) return;
    const lat = +(+b.dataset.lat).toFixed(4), lng = +(+b.dataset.lng).toFixed(4);
    save({ lat, lng, city: b.dataset.n, method: state.lat == null ? suggestMethod(lat, lng) : state.method });
    closeSheet();
  });
}
export function methodSheet() {
  const sh = sheet(`<h3>${esc(t('calc_method'))}</h3>${METHODS.map(m => `<button class="srow2 ${m.key === state.method ? 'on' : ''}" data-k="${m.key}"><span><b>${esc(t(m.label))}</b></span>${m.key === state.method ? icon('check', 18) : ''}</button>`).join('')}`);
  sh.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { save({ method: b.dataset.k }); closeSheet(); } });
}
export async function startCompass(el) {
  const hint = $('.qhint', el);
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { hint.textContent = t('compass_denied'); return; }
    }
  } catch { hint.textContent = t('compass_denied'); return; }
  const q = qibla();
  const rose = $('.rose', el), needle = $('.needle', el);
  hint.textContent = t('qibla_turn');
  const on = e => {
    let heading = e.webkitCompassHeading;
    if (heading == null && e.absolute && e.alpha != null) heading = 360 - e.alpha;
    if (heading == null) return;
    rose.style.transform = `rotate(${-heading}deg)`;
    const diff = Math.abs(((q - heading + 540) % 360) - 180);
    el.querySelector('.compass').classList.toggle('aligned', diff < 5);
    hint.textContent = diff < 5 ? t('qibla_aligned') : t('qibla_turn');
  };
  addEventListener('deviceorientationabsolute', on);
  addEventListener('deviceorientation', on);
}

// ------------------------------------------------------------ الإعدادات
export function renderSettings(el) {
  const themes = [[0, 'theme_light'], [3, 'theme_rose'], [2, 'theme_damascene']]
    .map(([v, l]) => `<button class="theme-btn th${v} ${state.theme === v ? 'on' : ''}" data-act="theme" data-v="${v}"><span class="sw"></span><b>${esc(t(l))}</b>${state.theme === v ? icon('check', 16) : ''}</button>`).join('');
  const langs = [['ar', 'العربية'], ['en', 'English'], ['de', 'Deutsch']]
    .map(([k, n]) => `<button class="lpill ${lang() === k ? 'on' : ''}" data-act="lang" data-v="${k}">${n}</button>`).join('');
  const rec = RECITERS.find(r => r.id === state.reciter) || RECITERS[0];
  el.innerHTML = `<div class="settings-s">
    <h1 class="ptitle">${esc(t('tab_settings'))}</h1>
    <div class="card"><h3>${icon('globe', 18)} ${esc(t('language'))}</h3><div class="lpills">${langs}</div></div>
    <div class="card"><h3>${icon('palette', 18)} ${esc(t('theme'))}</h3><div class="themes">${themes}</div></div>
    <button class="card reciter" data-act="reciter"><span class="rav">${icon('voice', 24)}</span><span><small class="muted">${esc(t('reciter'))}</small><b class="am">${esc(reciterName(rec))}</b><small class="muted">${esc(t('tap_to_change'))}</small></span></button>
    <div class="card"><h3>${icon('download', 18)} ${esc(t('backup'))}</h3><p class="muted small">${esc(t('backup_hint'))}</p>
      <div class="row2"><button class="btn" data-act="export">${icon('download', 18)} ${esc(t('backup_save'))}</button>
      <label class="btn ghost">${icon('upload', 18)} ${esc(t('backup_restore'))}<input type="file" accept=".json,application/json" data-act="import" hidden></label></div></div>
    <div class="card about"><h3>${icon('info', 18)} ${esc(t('about'))}</h3>
      <p class="small">${esc(t('web_about'))}</p>
      <p class="small muted">${esc(t('web_sources'))}</p>
      ${window.__canInstall ? `<button class="btn wide" data-act="install">${icon('download', 18)} ${esc(t('install_btn'))}</button>` : ''}
      <p class="small muted kbd-hint">${esc(t('kbd_hint'))}</p>
      <div class="links"><a href="privacy.html">${esc(t('privacy_policy'))}</a> • <a href="mailto:ruhan16@outlook.de">${icon('mail', 14)} ruhan16@outlook.de</a> •
      <a href="https://play.google.com/store/apps/details?id=com.akrad.ruhan" target="_blank" rel="noopener">Android</a></div>
      <p class="small muted center">${esc(t('developer'))} • v1.1.1</p></div>
  </div>`;
}
export function reciterSheet() {
  const sh = sheet(`<h3>${esc(t('reciter'))}</h3>${RECITERS.map(r => `<button class="srow2 ${r.id === state.reciter ? 'on' : ''}" data-r="${r.id}">${icon('voice', 18)}<span><b>${esc(reciterName(r))}</b></span>${r.id === state.reciter ? icon('check', 18) : ''}</button>`).join('')}`);
  sh.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { save({ reciter: b.dataset.r }); closeSheet(); } });
}
export function doExport() {
  const blob = new Blob([exportData()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `ruhan-backup-${todayKey()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export async function doImport(file) {
  try { importData(await file.text()); toast(t('backup_restored')); } catch { toast(t('backup_bad')); }
}
