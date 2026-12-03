// روحًا — حفظ القرآن: خطة، حفظ يومي، استماع مع وقت للترديد، ومراجعة متباعدة (١، ٣، ٧، ١٤، ٣٠، ٦٠ يوم)
import { state, save, t, num, esc, icon, sheet, closeSheet, toast, isAr, lang, todayKey, addDays, $, $$ } from './core.js';
import { META, SURAH_START, surahEnd, surahOf, surahName, juzOfAyah, surahEdition, EDITIONS } from './data.js';
import { hifzPlay, stop, status, onAudio } from './audio.js';
import { ayahHtml } from './mushaf.js';
import { cornerSvg } from './ornament.js';

const INTERVALS = [1, 3, 7, 14, 30, 60];
const today = () => todayKey();

// ------------------------------------------------------------ المنطق (نفس HifzLogic)
export const H = {
  planSurah: s => [{ from: SURAH_START[s - 1], to: surahEnd(s) }],
  planJuz(j, shortFirst) {
    const start = META.juz[j - 1], end = j < 30 ? META.juz[j] - 1 : 6236;
    const ranges = [];
    for (let g = start; g <= end;) {
      const [s] = surahOf(g); const to = Math.min(end, surahEnd(s));
      ranges.push({ from: g, to }); g = to + 1;
    }
    return shortFirst ? ranges.reverse() : ranges;
  },
  todayNew() {
    if (!state.hifzNext || !state.hifzRanges.length) return null;
    const r = state.hifzRanges[state.hifzIdx]; if (!r) return null;
    const [s] = surahOf(state.hifzNext);
    return [state.hifzNext, Math.min(state.hifzNext + state.hifzPerDay - 1, r.to, surahEnd(s))];
  },
  newDoneToday: () => state.hifzNewDate === today(),
  markNew() {
    const seg = H.todayNew(); if (!seg) return;
    let idx = state.hifzIdx, next = seg[1] + 1;
    if (next > state.hifzRanges[idx].to) { idx++; next = state.hifzRanges[idx] ? state.hifzRanges[idx].from : 0; }
    save({
      hifzSegs: [...state.hifzSegs, { from: seg[0], to: seg[1], stage: 0, due: addDays(today(), 1) }],
      hifzIdx: idx, hifzNext: next, hifzNewDate: today(),
    });
  },
  due: () => state.hifzSegs.filter(s => s.due <= today()).sort((a, b) => a.due.localeCompare(b.due)),
  review(seg, solid) {
    const stage = solid ? Math.min(seg.stage + 1, INTERVALS.length - 1) : 0;
    const upd = { ...seg, stage, due: addDays(today(), solid ? INTERVALS[stage] : 1) };
    save({ hifzSegs: state.hifzSegs.map(s => (s.from === seg.from && s.to === seg.to && s.due === seg.due ? upd : s)) });
  },
  memorized() { const m = new Uint8Array(6237); state.hifzSegs.forEach(s => { for (let n = s.from; n <= s.to; n++) m[n] = 1; }); return m; },
  planTotal: () => state.hifzRanges.reduce((n, r) => n + r.to - r.from + 1, 0),
  planDone() { const m = H.memorized(); let n = 0; state.hifzRanges.forEach(r => { for (let g = r.from; g <= r.to; g++) n += m[g]; }); return n; },
  surahProgress() {
    const m = H.memorized();
    return state.hifzRanges.map(r => { let n = 0; for (let g = r.from; g <= r.to; g++) n += m[g]; return [surahOf(r.from)[0], n / (r.to - r.from + 1), r]; });
  },
  planFinished: () => state.hifzRanges.length > 0 && !state.hifzNext,
  setPlan(ranges) { save({ hifzRanges: ranges, hifzIdx: 0, hifzNext: ranges[0].from, hifzNewDate: '' }); },
  clearPlan() { save({ hifzRanges: [], hifzIdx: 0, hifzNext: 0 }); },
};

const range = (a, b) => { const o = []; for (let g = a; g <= b; g++) o.push(g); return o; };
const segLabel = (a, b) => {
  const [s1, x1] = surahOf(a), [, x2] = surahOf(b);
  return `${surahName(s1)} ${num(x1)}${b > a ? '–' + num(x2) : ''}`;
};

// ------------------------------------------------------------ زر الرئيسية المزخرف
export function hifzHomeButton() {
  const r = H.todayNew(), due = H.due().length;
  let sub;
  if (!state.hifzRanges.length && !state.hifzSegs.length) sub = t('hifz_home_start');
  else sub = t('hifz_home_sub', r && !H.newDoneToday() ? segLabel(r[0], r[1]) : '✓', due);
  return `<button class="hifz-btn" data-act="go-hifz">${cornerSvg()}
    <span class="hb-ic">${icon('hifz', 26)}</span>
    <span class="hb-tx"><b>${esc(t('hifz_title'))}</b><small>${esc(sub)}</small></span>
    <span class="hb-go">${icon(document.dir === 'rtl' ? 'next' : 'prev', 20)}</span></button>`;
}

// ------------------------------------------------------------ شاشة الحفظ
let root = null;
export function renderHifz(el) {
  root = el;
  const has = state.hifzRanges.length > 0 || state.hifzSegs.length > 0;
  el.innerHTML = `<div class="hifz">
    <h1 class="ptitle">${esc(t('hifz_title'))}</h1>
    ${has ? '' : `<div class="card intro"><p>${esc(t('hifz_intro'))}</p><button class="btn wide" data-act="hifz-plan">${esc(t('hifz_choose'))}</button></div>`}
    ${state.hifzRanges.length ? todayCard() : ''}
    ${has ? reviewCard() : ''}
    ${has ? progressCard() : ''}
  </div>
  <div class="hbar" hidden></div>`;
  fillAyahLists();
  updateBar();
}

function todayCard() {
  if (H.planFinished()) return `<div class="card"><h3>${esc(t('hifz_today'))}</h3><p class="ok">${esc(t('hifz_plan_done'))}</p>
    <button class="btn ghost" data-act="hifz-plan">${esc(t('hifz_change_plan'))}</button></div>`;
  const r = H.todayNew();
  const done = H.newDoneToday();
  const showLt = !isAr() && !state.hifzHideLt, showTr = !isAr() && !state.hifzHideTr;
  return `<div class="card today">
    <div class="ch"><h3>${esc(t('hifz_today'))}</h3><button class="link" data-act="hifz-plan">${esc(t('hifz_change_plan'))}</button></div>
    ${done ? `<p class="ok">${esc(t('hifz_today_done'))}</p>` : ''}
    <div class="seg">${esc(segLabel(r[0], r[1]))}</div>
    ${isAr() ? '' : `<div class="toggles">
      <button class="chip ${showLt ? 'on' : ''}" data-act="hifz-lt">${showLt ? icon('check', 14) : ''}${esc(t('hifz_show_lt'))}</button>
      <button class="chip ${showTr ? 'on' : ''}" data-act="hifz-tr">${showTr ? icon('check', 14) : ''}${esc(t('hifz_show_tr'))}</button></div>`}
    <div class="alist" data-from="${r[0]}" data-to="${r[1]}"></div>
    ${controls()}
    <div class="row2">
      <button class="btn" data-act="hifz-listen" data-from="${r[0]}" data-to="${r[1]}">${icon('play', 18)} ${esc(t('hifz_listen'))}</button>
      <button class="btn ${done ? 'ghost' : 'gold'}" data-act="hifz-done">${esc(done ? t('hifz_more') : t('hifz_memorized'))}</button>
    </div></div>`;
}

function controls() {
  const rep = [1, 3, 5, 10].map(n => `<button class="chip ${state.hifzRepeat === n ? 'on' : ''}" data-act="hifz-rep" data-v="${n}">×${num(n)}</button>`).join('');
  const pauses = [[-1, t('hifz_pause_same')], [-2, t('hifz_pause_double')], [0, '0'], [5, t('hifz_seconds', 5)], [10, t('hifz_seconds', 10)]]
    .map(([v, l]) => `<button class="chip ${state.hifzPause === v ? 'on' : ''}" data-act="hifz-pause" data-v="${v}">${esc(l)}</button>`).join('');
  return `<div class="ctl"><label>${icon('repeat', 16)} ${esc(t('hifz_repeat'))}</label><div class="chips">${rep}</div>
    <label>${icon('clock', 16)} ${esc(t('hifz_pause'))}</label><div class="chips">${pauses}</div></div>`;
}

function reviewCard() {
  const due = H.due();
  if (!due.length) return `<div class="card"><h3>${esc(t('hifz_review'))}</h3><p class="muted">${esc(t('hifz_review_none'))}</p></div>`;
  return `<div class="card"><h3>${esc(t('hifz_review'))} <span class="badge">${num(due.length)}</span></h3>
    ${due.map((s, i) => `<div class="rv">
      <div class="rv-h"><b>${esc(segLabel(s.from, s.to))}</b>
        <button class="ibtn sm" data-act="hifz-listen" data-from="${s.from}" data-to="${s.to}" data-fixed="1">${icon('play', 18)}</button></div>
      <div class="row2"><button class="btn sm" data-act="hifz-solid" data-i="${i}">${esc(t('hifz_solid'))}</button>
      <button class="btn sm ghost" data-act="hifz-weak" data-i="${i}">${esc(t('hifz_weak'))}</button></div></div>`).join('')}</div>`;
}

function progressCard() {
  const total = H.planTotal(), done = H.planDone();
  const pct = total ? Math.round(done / total * 100) : 0;
  const list = H.surahProgress().map(([s, f]) => `<div class="sp"><span>${esc(surahName(s))}</span><span class="bar"><i style="width:${Math.round(f * 100)}%"></i></span><small>${num(Math.round(f * 100))}%</small></div>`).join('');
  const mem = H.memorized().reduce((a, b) => a + b, 0);
  return `<div class="card"><h3>${esc(t('hifz_progress'))}</h3>
    ${total ? `<div class="big"><span class="bar lg"><i style="width:${pct}%"></i></span><b>${num(pct)}%</b></div>
    <p class="muted">${esc(t('hifz_progress_text', done, total))}</p>${list}` : `<p class="muted">${esc(t('hifz_progress_text', mem, mem))}</p>`}</div>`;
}

async function fillAyahLists() {
  const box = root && $('.alist', root); if (!box) return;
  const from = +box.dataset.from, to = +box.dataset.to;
  const [s] = surahOf(from);
  const showLt = !isAr() && !state.hifzHideLt, showTr = !isAr() && !state.hifzHideTr;
  box.innerHTML = range(from, to).map(g => `<div class="ay" data-g="${g}"><div class="ay-q"><div class="spin sm"></div></div>
    ${showLt ? `<div class="ay-lt" dir="ltr"></div>` : ''}${showTr ? `<div class="ay-tr" dir="ltr"></div>` : ''}</div>`).join('');
  for (const g of range(from, to)) {
    const el = $(`.ay[data-g="${g}"] .ay-q`, box); if (!el) return;
    el.innerHTML = await ayahHtml(g);
  }
  markActive();
  if (showLt || showTr) {
    try {
      const [lt, tr] = await Promise.all([
        showLt ? surahEdition(s, EDITIONS.lt) : null,
        showTr ? surahEdition(s, EDITIONS[lang()] || EDITIONS.en) : null,
      ]);
      for (const g of range(from, to)) {
        const a = surahOf(g)[1];
        const ay = $(`.ay[data-g="${g}"]`, box); if (!ay) continue;
        if (lt) $('.ay-lt', ay).textContent = lt[a - 1];
        if (tr) $('.ay-tr', ay).textContent = tr[a - 1];
      }
    } catch { $$('.ay-tr,.ay-lt', box).forEach(e => { e.textContent = t('need_internet'); e.classList.add('muted'); }); }
  }
}

// ------------------------------------------------------------ الشريط العائم والتمرير التلقائي
function markActive() {
  if (!root) return;
  $$('.ay.act', root).forEach(e => e.classList.remove('act'));
  const h = status.mode === 'hifz' && status.hifz;
  if (!h) return;
  const el = $(`.ay[data-g="${h.ayah}"]`, root);
  if (el) {
    el.classList.add('act');
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight - 170) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
let barTimer = 0, lastAyah = 0;
function updateBar() {
  if (!root || !root.isConnected) return;
  const bar = $('.hbar', root); if (!bar) return;
  const h = status.mode === 'hifz' && status.hifz;
  clearInterval(barTimer);
  if (!h) { bar.hidden = true; lastAyah = 0; return; }
  bar.hidden = false;
  const [, a] = surahOf(h.ayah);
  const txt = h.phase === 'repeat' ? t('hifz_now_repeat') : h.phase === 'whole' ? t('hifz_now_whole') : t('hifz_now_listen', a, h.rep, h.reps);
  bar.innerHTML = `${cornerSvg()}<span class="hb-n">${num(a)}</span><span class="hb-t"><b>${esc(txt)}</b><span class="bar"><i></i></span></span>
    <button class="ibtn" data-act="hifz-stop" aria-label="stop">${icon('stop')}</button>`;
  const fill = $('.bar i', bar);
  const upd = () => {
    if (h.phase === 'repeat') fill.style.width = Math.min(100, (Date.now() - h.from) / (h.until - h.from) * 100) + '%';
    else fill.style.width = ((h.idx + (h.phase === 'whole' ? 0 : (h.rep - 1) / h.reps)) / h.total * 100) + '%';
  };
  upd(); if (h.phase === 'repeat') barTimer = setInterval(upd, 100);
  if (h.ayah !== lastAyah) { lastAyah = h.ayah; markActive(); }
}
onAudio(() => updateBar());

// ------------------------------------------------------------ الأزرار
export function hifzAction(act, d) {
  if (act === 'hifz-plan') return planSheet();
  if (act === 'hifz-listen') {
    const ayahs = range(+d.from, +d.to);
    if (status.mode === 'hifz') { stop(); return; }
    hifzPlay(ayahs, { fixedRepeat: d.fixed ? 1 : null, whole: !d.fixed || ayahs.length > 1 });
    return;
  }
  if (act === 'hifz-stop') return stop();
  if (act === 'hifz-rep') { save({ hifzRepeat: +d.v }, { silent: true }); return refreshControls(); }
  if (act === 'hifz-pause') { save({ hifzPause: +d.v }, { silent: true }); return refreshControls(); }
  if (act === 'hifz-lt') { save({ hifzHideLt: !state.hifzHideLt }); return; }
  if (act === 'hifz-tr') { save({ hifzHideTr: !state.hifzHideTr }); return; }
  if (act === 'hifz-done') {
    if (status.mode === 'hifz') stop();
    if (H.newDoneToday()) { save({ hifzNewDate: '' }); return; } // المقطع التالي
    H.markNew(); toast(t('hifz_today_done')); return;
  }
  if (act === 'hifz-solid' || act === 'hifz-weak') { H.review(H.due()[+d.i], act === 'hifz-solid'); return; }
}
function refreshControls() {
  const c = root && $('.ctl', root);
  if (c) c.outerHTML = controls();
}

// ------------------------------------------------------------ اختيار الخطة
function planSheet() {
  let mode = 's', short = true, perDay = state.hifzPerDay;
  const surahs = META.s.map((m, i) => `<button class="srow" data-s="${i + 1}" data-q="${esc(m[0] + ' ' + m[1] + ' ' + (i + 1))}"><span class="snum">${num(i + 1)}</span>
    <span class="sname"><b>${esc(isAr() ? m[0] : m[1])}</b><small>${esc(t('ayahs_n', m[4]))}</small></span></button>`).join('');
  const juz = [...Array(30)].map((_, i) => 30 - i).map(j => `<button class="jchip" data-j="${j}">${num(j)}</button>`).join('');
  const sh = sheet(`<h3>${esc(t('hifz_choose'))}</h3>
    <div class="tabs2"><button class="on" data-m="s">${esc(t('hifz_by_surah'))}</button><button data-m="j">${esc(t('hifz_by_juz'))}</button></div>
    <label class="lbl">${esc(t('hifz_per_day'))}</label>
    <div class="chips pd">${[1, 3, 5, 7, 10].map(n => `<button class="chip ${n === perDay ? 'on' : ''}" data-pd="${n}">${num(n)}</button>`).join('')}</div>
    <div class="pj" hidden><label class="sw"><input type="checkbox" checked class="short"> ${esc(t('hifz_short_first'))}</label><div class="jgrid">${juz}</div></div>
    <div class="ps"><input class="search" type="search" placeholder="${esc(t('search_surah'))}"><div class="slist">${surahs}</div></div>
    ${state.hifzRanges.length ? `<button class="btn ghost wide" data-clear>${esc(t('hifz_clear_plan'))}</button>` : ''}`, { cls: 'tall' });
  sh.addEventListener('click', e => {
    const m = e.target.closest('[data-m]');
    if (m) { mode = m.dataset.m; $$('[data-m]', sh).forEach(b => b.classList.toggle('on', b === m)); $('.pj', sh).hidden = mode !== 'j'; $('.ps', sh).hidden = mode !== 's'; return; }
    const pd = e.target.closest('[data-pd]');
    if (pd) { perDay = +pd.dataset.pd; $$('[data-pd]', sh).forEach(b => b.classList.toggle('on', b === pd)); return; }
    const s = e.target.closest('[data-s]'), j = e.target.closest('[data-j]');
    if (s || j) {
      short = $('.short', sh).checked;
      save({ hifzPerDay: perDay }, { silent: true });
      H.setPlan(s ? H.planSurah(+s.dataset.s) : H.planJuz(+j.dataset.j, short));
      closeSheet(); return;
    }
    if (e.target.closest('[data-clear]')) { H.clearPlan(); closeSheet(); }
  });
  $('.search', sh).addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    $$('.srow', sh).forEach(r => { r.hidden = q && !r.dataset.q.toLowerCase().includes(q); });
  });
}
