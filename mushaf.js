// روحًا — المصحف: صفحات مصحف المدينة (KFGQPC V2) بنفس توزيع الأسطر، والفهرس، ونافذة الآية
import { state, save, t, num, esc, icon, sheet, closeSheet, toast, isAr, lang, $, $$ } from './core.js';
import {
  META, TOTAL_PAGES, loadMushaf, loadText, loadPageFont, pageFamily, surahOf, surahName, surahAyahs, surahMeaning,
  pageOfAyah, juzOfPage, surahOfPage, surahEnd, SURAH_START, surahEdition, translationEdition, RECITERS, reciterName,
} from './data.js';
import { markerSvg, surahHeaderSvg } from './ornament.js';
import { recite, stop, status, onAudio, togglePause } from './audio.js';
import { todayRange, readUpTo, todayDone } from './khatma.js';

let measureCtx;
function textWidth(s, font) {
  measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
  measureCtx.font = font; return measureCtx.measureText(s).width;
}
const isDarkTheme = () => state.theme === 2;

// ------------------------------------------------------------ البسملة بخط الصفحة ١
let bsmGlyphs = null;
async function basmalaGlyphs() {
  if (bsmGlyphs) return bsmGlyphs;
  const pages = await loadMushaf();
  const out = [];
  for (const l of pages[0]) if (l[0] === 'a') l[2].forEach((g, i) => { if (l[3][i] === 1) out.push(g); });
  bsmGlyphs = out; return out;
}

/**
 * يرسم صفحة داخل box. بيرجّع true إذا انرسمت بخط المصحف، false إذا بالبديل (نص عثماني).
 * opts.compact: للعرض الصغير
 */
export async function renderPage(box, p) {
  const pages = await loadMushaf();
  const lines = pages[p - 1];
  // خط أسماء السور لازم يكون جاهز قبل القياس والرسم (Safari)
  try { await document.fonts.load('40px SuraNames', '\uE000\uE001'); } catch {}
  let fontOk = true;
  try { await loadPageFont(p); } catch { fontOk = false; }
  let bsmOk = false;
  if (fontOk && lines.some(l => l[0] === 'b')) { try { await loadPageFont(1); bsmOk = true; } catch {} }
  if (!box.isConnected) return fontOk;
  if (!fontOk) { await renderFallback(box, p); return false; }

  const W = box.clientWidth, H = box.clientHeight;
  const rowH = Math.min(H / 15, W * 0.095);
  const markerPx = rowH * 0.7;
  const fam = pageFamily(p);
  // أكبر حجم خط بيخلّي أعرض سطر يساع العرض
  const test = 40;
  let scale = Infinity;
  const widths = [];
  for (const l of lines) {
    if (l[0] !== 'a') { widths.push(0); continue; }
    let gw = 0, mk = 0;
    l[2].forEach((g, i) => { if (l[3][i] < 0) mk += markerPx; else gw += textWidth(g, `${test}px ${fam}`); });
    widths.push(gw);
    if (gw > 0) scale = Math.min(scale, (W * 0.985 - mk - (l[2].length - 1) * 2) / gw);
  }
  const fs = Math.min(test * scale, rowH * 0.62);
  const ink = 'var(--ink)';
  let html = `<div class="qpage" style="--row:${rowH}px;--fs:${fs}px;--mk:${markerPx}px;font-family:${fam}">`;
  for (const l of lines) {
    if (l[0] === 's') {
      html += `<div class="ql ql-s">${surahHeaderSvg(l[1], surahAyahs(l[1]), W, rowH, isDarkTheme())}</div>`;
    } else if (l[0] === 'b') {
      if (bsmOk) {
        const gl = await basmalaGlyphs();
        html += `<div class="ql ql-b" style="font-family:${pageFamily(1)}">${gl.map(g => `<span>${g}</span>`).join('')}</div>`;
      } else html += `<div class="ql ql-b ql-bt">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
    } else {
      html += `<div class="ql ${l[1] ? 'ql-c' : ''}">`;
      l[2].forEach((g, i) => {
        const n = l[3][i], a = Math.abs(n);
        html += n < 0 ? `<span class="w m" data-a="${a}">${markerSvg(surahOf(a)[1])}</span>` : `<span class="w" data-a="${a}">${g}</span>`;
      });
      html += '</div>';
    }
  }
  html += '</div>';
  box.innerHTML = html;
  box.dataset.ok = '1';
  // أمان: إذا سطر طلع أعرض من الصفحة (خط مختلف شوي)، منصغّره
  $$('.ql', box).forEach(el => { const over = el.scrollWidth - el.clientWidth; if (over > 1) el.style.fontSize = `calc(var(--fs) * ${(el.clientWidth / el.scrollWidth).toFixed(3)})`; });
  markPlaying(box);
  return true;
}

/** البديل بدون خط المصحف: النص العثماني بخط حفص (من مجمع الملك فهد)، بنفس ترتيب الآيات */
async function renderFallback(box, p) {
  const text = await loadText();
  const ayahs = [];
  for (let g = 1; g <= 6236; g++) if (pageOfAyah(g) === p) ayahs.push(g); else if (ayahs.length) break;
  let html = `<div class="fpage"><div class="fnote">${esc(t('mushaf_offline'))} <button class="link" data-act="retry-page">${esc(t('retry'))}</button></div><div class="ftext">`;
  for (const g of ayahs) {
    const [s, a] = surahOf(g);
    if (a === 1) {
      html += `</div><div class="fhead">${surahHeaderSvg(s, surahAyahs(s), Math.min(box.clientWidth, 560), 42, isDarkTheme())}</div>`;
      if (s !== 1 && s !== 9) html += `<div class="fbsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
      html += '<div class="ftext">';
    }
    html += `<span class="w" data-a="${g}">${esc(text[g - 1])}</span> <span class="w m" data-a="${g}">${markerSvg(a)}</span> `;
  }
  html += '</div></div>';
  box.innerHTML = html;
  box.dataset.ok = '0';
  markPlaying(box);
}

function markPlaying(root = document) {
  $$('.w.hl', root).forEach(e => e.classList.remove('hl'));
  const a = status.ayah || readerSel;
  if (a) $$(`.w[data-a="${a}"]`, root).forEach(e => e.classList.add('hl'));
}
onAudio(() => markPlaying());

// ------------------------------------------------------------ القارئ (تقليب صفحات من اليمين لليسار)
let readerPage = 1, readerSel = 0, dwell = 0, readerEl = null;
const visible = new Set();
/** شاشة عريضة: صفحتين جنب بعض متل المصحف المفتوح */
export const isSpread = () => matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches;
const spreadStart = p => (isSpread() ? (p % 2 ? p : p - 1) : p);

export function openReader(page = state.lastViewed || 1) {
  readerPage = Math.min(TOTAL_PAGES, Math.max(1, page));
  readerSel = 0;
  const el = document.createElement('div');
  el.className = 'reader';
  el.innerHTML = `
    <header class="rbar">
      <button class="ibtn" data-act="reader-close" aria-label="close">${icon('close')}</button>
      <div class="rtitle"><b class="rs"></b><small class="rj"></small></div>
      <button class="ibtn" data-act="reader-index" aria-label="index">${icon('list')}</button>
    </header>
    <div class="book"><div class="pages" dir="rtl"></div>
      <button class="turn turn-next" data-act="reader-next" aria-label="${esc(t('next_page'))}">${icon('next', 26)}</button>
      <button class="turn turn-prev" data-act="reader-prev" aria-label="${esc(t('prev_page'))}">${icon('prev', 26)}</button></div>
    <footer class="rfoot">
      <button class="ibtn" data-act="reader-bookmark" aria-label="bookmark">${icon('bookmark')}</button>
      <div class="rwird"></div>
      <button class="ibtn play" data-act="reader-play" aria-label="play">${icon('play')}</button>
    </footer>`;
  document.body.appendChild(el);
  document.body.classList.add('reading');
  readerEl = el;
  const pages = $('.pages', el);
  for (let p = 1; p <= TOTAL_PAGES; p++) pages.insertAdjacentHTML('beforeend', `<div class="slot" data-p="${p}"><div class="pbox"></div><div class="pnum">${num(p)}</div></div>`);
  const slot = p => pages.children[p - 1];
  // dir=rtl: الصفحة ١ عاليمين. منروح عالصفحة بدون أنيميشن
  requestAnimationFrame(() => { slot(spreadStart(readerPage)).scrollIntoView({ block: 'nearest', inline: 'start' }); onPage(spreadStart(readerPage)); });

  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      const p = +e.target.dataset.p;
      if (e.isIntersecting && e.intersectionRatio > 0.6) visible.add(p); else visible.delete(p);
      if (e.isIntersecting) for (const q of [p - 2, p - 1, p, p + 1, p + 2]) if (q >= 1 && q <= TOTAL_PAGES) fill(slot(q), q);
    });
    if (visible.size) onPage(Math.min(...visible));
  }, { root: pages, threshold: [0.01, 0.6] });
  [...pages.children].forEach(s => io.observe(s));

  el.addEventListener('click', e => {
    const w = e.target.closest('.w');
    if (w) { ayahSheet(+w.dataset.a); return; }
  });
  let lastW = innerWidth, lastH = innerHeight, rz = 0;
  const onResize = () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (Math.abs(innerWidth - lastW) < 2 && Math.abs(innerHeight - lastH) < 40) return;
      lastW = innerWidth; lastH = innerHeight;
      const p = readerPage;
      $$('.pbox', el).forEach(b => { b.innerHTML = ''; delete b.dataset.done; });
      fill(slot(p), p); slot(spreadStart(p)).scrollIntoView({ inline: 'start', block: 'nearest' });
    }, 150);
  };
  addEventListener('resize', onResize);
  // الكيبورد: بمصحف عربي الصفحة التالية عاليسار
  const onKey = e => {
    if ($('.sheet-wrap')) { if (e.key === 'Escape') closeSheet(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'PageDown') { e.preventDefault(); turn(1); }
    else if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); turn(-1); }
    else if (e.key === 'Escape') closeReader();
    else if (e.key === ' ') { e.preventDefault(); readerAction('reader-play'); }
  };
  addEventListener('keydown', onKey);
  el._cleanup = () => { io.disconnect(); removeEventListener('resize', onResize); removeEventListener('keydown', onKey); clearInterval(dwell); visible.clear(); };
  updatePlayBtn();
}

function fill(s, p) {
  const b = s.querySelector('.pbox');
  if (b.dataset.done) return;
  b.dataset.done = '1';
  b.innerHTML = '<div class="spin"></div>';
  renderPage(b, p).catch(() => { b.innerHTML = ''; delete b.dataset.done; });
}

function onPage(p) {
  if (!readerEl) return;
  readerPage = p;
  save({ lastViewed: p }, { silent: true });
  const s = surahOfPage(p);
  $('.rs', readerEl).textContent = surahName(s);
  $('.rj', readerEl).textContent = `${t('juz_n', juzOfPage(p))} • ${t('page_n', p)}`;
  $('[data-act="reader-bookmark"]', readerEl).classList.toggle('on', state.bookmark === p);
  updateWird();
  // تسجيل تلقائي: إذا بقي على الصفحة التالية للختمة ١٥ ثانية (وبالعرض العريض: الصفحتين)
  clearInterval(dwell);
  const last = visible.size ? Math.max(...visible) : p;
  if (state.planDays && p <= state.lastPage + 1 && last > state.lastPage) {
    let n = 0;
    dwell = setInterval(() => { if (++n >= 15) { clearInterval(dwell); if (readerPage === p) { const fin = readUpTo(last); updateWird(); if (fin) toast(t('khatma_done_title')); else if (todayDone()) toast(t('wird_done')); } } }, 1000);
  }
}
function turn(dir) {
  const step = isSpread() ? 2 : 1;
  const p = Math.min(TOTAL_PAGES, Math.max(1, spreadStart(readerPage) + dir * step));
  goPage(p, true);
}
function updateWird() {
  if (!readerEl) return;
  const r = todayRange(), w = $('.rwird', readerEl);
  if (!r) { w.innerHTML = ''; return; }
  const left = Math.max(0, r[1] - state.lastPage);
  w.innerHTML = `<small>${esc(t('reader_wird_info', r[0], r[1], left))}</small>`;
}
function updatePlayBtn() {
  if (!readerEl) return;
  const b = $('[data-act="reader-play"]', readerEl);
  const playing = status.mode === 'recite' && !status.paused;
  b.innerHTML = icon(playing ? 'pause' : 'play');
}
onAudio(() => updatePlayBtn());

export function closeReader() {
  if (!readerEl) return;
  readerEl._cleanup(); readerEl.remove(); readerEl = null;
  document.body.classList.remove('reading');
  if (status.mode === 'recite') stop();
  save({});
}
export function goPage(p, smooth = false) {
  if (!readerEl) return openReader(p);
  const s = $('.pages', readerEl).children[spreadStart(p) - 1];
  s && s.scrollIntoView({ inline: 'start', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
}

/** تشغيل من آية: لآخر السورة، وبيقلّب الصفحات مع التلاوة */
export function playFrom(g) {
  const [s] = surahOf(g);
  recite(g, surahEnd(s), {
    onAyah: a => { const p = pageOfAyah(a); if (readerEl && !visible.has(p)) goPage(p, true); },
    title: a => { const [ss, aa] = surahOf(a); return `${surahName(ss)} • ${num(aa)}`; },
  });
}

export function readerAction(act) {
  if (act === 'reader-close') closeReader();
  else if (act === 'reader-index') indexSheet();
  else if (act === 'reader-next') turn(1);
  else if (act === 'reader-prev') turn(-1);
  else if (act === 'reader-bookmark') {
    save({ bookmark: state.bookmark === readerPage ? 0 : readerPage }, { silent: true });
    $('[data-act="reader-bookmark"]', readerEl).classList.toggle('on', state.bookmark === readerPage);
    toast(state.bookmark ? t('bookmark_saved') : t('bookmark_removed'));
  } else if (act === 'reader-play') {
    if (status.mode === 'recite') togglePause();
    else {
      // أول آية بالصفحة
      let g = 1; while (g < 6236 && pageOfAyah(g) < readerPage) g++;
      playFrom(g);
    }
  } else if (act === 'retry-page') {
    const b = $(`.slot[data-p="${readerPage}"] .pbox`, readerEl);
    if (b) { delete b.dataset.done; fill(b.parentElement, readerPage); }
  }
}

// ------------------------------------------------------------ الفهرس
export function indexSheet() {
  const rows = META.s.map((m, i) => `<button class="srow" data-p="${m[5]}" data-q="${esc(m[0] + ' ' + m[1] + ' ' + m[2] + ' ' + (i + 1))}">
      <span class="snum">${num(i + 1)}</span>
      <span class="sname"><b>${esc(isAr() ? m[0] : m[1])}</b><small>${esc(isAr() ? (m[3] ? t('meccan') : t('medinan')) : m[2])} • ${esc(t('ayahs_n', m[4]))}</small></span>
      <span class="sar">${isAr() ? '' : esc(m[0])}</span><span class="spg">${num(m[5])}</span></button>`).join('');
  const juz = META.juz.map((g, i) => `<button class="jchip" data-p="${pageOfAyah(g)}">${esc(t('juz_n', i + 1))}</button>`).join('');
  const s = sheet(`
    <div class="tabs2"><button class="on" data-tab="s">${esc(t('surahs'))}</button><button data-tab="j">${esc(t('ajza'))}</button></div>
    <input class="search" type="search" placeholder="${esc(t('search_surah'))}" />
    ${state.bookmark ? `<button class="bmrow" data-p="${state.bookmark}">${icon('bookmark', 18)} ${esc(t('page_n', state.bookmark))}</button>` : ''}
    <div class="slist">${rows}</div><div class="jgrid" hidden>${juz}</div>`, { cls: 'tall' });
  s.addEventListener('click', e => {
    const tb = e.target.closest('[data-tab]');
    if (tb) { $$('[data-tab]', s).forEach(b => b.classList.toggle('on', b === tb)); $('.slist', s).hidden = tb.dataset.tab !== 's'; $('.jgrid', s).hidden = tb.dataset.tab !== 'j'; $('.search', s).hidden = tb.dataset.tab !== 's'; return; }
    const b = e.target.closest('[data-p]');
    if (b) { closeSheet(); goPage(+b.dataset.p); }
  });
  $('.search', s).addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    $$('.srow', s).forEach(r => { r.hidden = q && !r.dataset.q.toLowerCase().includes(q); });
  });
}

// ------------------------------------------------------------ نافذة الآية: تشغيل، ترجمة أو تفسير
export async function ayahSheet(g) {
  readerSel = g; markPlaying();
  const [s, a] = surahOf(g);
  const ed = translationEdition();
  const sh = sheet(`
    <div class="ahead"><b>${esc(surahName(s))} • ${num(a)}</b><small>${esc(t('page_n', pageOfAyah(g)))}</small></div>
    <div class="arow">
      <button class="btn" data-x="play">${icon('play', 18)} ${esc(t('play_from_here'))}</button>
      <button class="btn ghost" data-x="copy">${esc(t('copy'))}</button>
    </div>
    <h4>${esc(isAr() ? t('tafsir_muyassar') : t('translation'))}</h4>
    <div class="atr"><div class="spin"></div></div>`);
  sh.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'play') { closeSheet(); playFrom(g); }
    if (x.dataset.x === 'copy') {
      const txt = (await loadText())[g - 1];
      try { await navigator.clipboard.writeText(`${txt} ﴿${num(a)}﴾ [${surahName(s, true)}]`); toast(t('copied')); } catch {}
    }
  });
  const wrap = sh.closest('.sheet-wrap');
  const obs = new MutationObserver(() => { if (!wrap.isConnected) { readerSel = 0; markPlaying(); obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
  try {
    const arr = await surahEdition(s, ed);
    $('.atr', sh).innerHTML = `<p dir="${isAr() ? 'rtl' : 'ltr'}">${esc(arr[a - 1])}</p><small class="src">${esc(t(isAr() ? 'src_muyassar' : lang() === 'de' ? 'src_bubenheim' : 'src_sahih'))}</small>`;
  } catch { $('.atr', sh).innerHTML = `<p class="muted">${esc(t('need_internet'))}</p>`; }
}

/**
 * HTML آية بخط مصحف المدينة (للحفظ والأذكار القرآنية): كلمات الآية من صفحتها (أو صفحتين)
 * مع علامة الآية. إذا الخط ما نزل: النص العثماني بخط حفص.
 */
export async function ayahHtml(g, { marker = true } = {}) {
  const pages = await loadMushaf();
  const p = pageOfAyah(g);
  const parts = [];
  for (const q of [p, p + 1]) {
    if (q > TOTAL_PAGES) break;
    const ws = [];
    for (const l of pages[q - 1]) if (l[0] === 'a') l[2].forEach((w, i) => { if (l[3][i] === g) ws.push(w); });
    if (ws.length) parts.push([q, ws]);
  }
  const [, a] = surahOf(g);
  const mk = marker ? `<span class="m">${markerSvg(a)}</span>` : '';
  try {
    await Promise.all(parts.map(([q]) => loadPageFont(q)));
    // آخر كلمة مع علامة الآية بنفس السطر
    const html = parts.map(([q, ws], k) => {
      const last = k === parts.length - 1;
      const body = last ? ws.slice(0, -1).join(' ') : ws.join(' ');
      const tail = last ? ` <span class="nw"><span>${ws[ws.length - 1]}</span>${mk ? ' ' + mk : ''}</span>` : '';
      return `<span style="font-family:${pageFamily(q)}">${body}${tail}</span>`;
    }).join(' ');
    return `<span class="qa" data-a="${g}">${html}</span>`;
  } catch {
    const text = await loadText();
    return `<span class="qa qa-f" data-a="${g}">${esc(text[g - 1])} ${mk}</span>`;
  }
}
