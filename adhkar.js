// روحًا — الأذكار (من حصن المسلم: الصحيح والحسن فقط) والمسبحة
import { state, save, t, num, esc, icon, isAr, lang, todayKey, toast, arDigits, $, $$ } from './core.js';
import { loadAdhkar, loadText, globalOf, surahOf, surahName } from './data.js';

export const TABS = [
  ['morning', 'adhkar_morning', 'sun'], ['evening', 'adhkar_evening', 'moon'], ['after_prayer', 'adhkar_after_prayer', 'hands'],
  ['sleep', 'adhkar_sleep', 'bed'], ['waking', 'adhkar_waking', 'sunrise'], ['mosque', 'adhkar_mosque', 'door'],
  ['quranic', 'adhkar_quranic', 'quran'], ['mathur', 'adhkar_mathur', 'star'], ['travel', 'adhkar_travel', 'travel'], ['ruqyah', 'adhkar_ruqyah', 'shield'],
];
const TR_IDX = () => (lang() === 'de' ? 0 : 1);       // tr: [de, en]
const FADL_IDX = () => (isAr() ? 0 : lang() === 'de' ? 1 : 2); // fadl: [ar, de, en]

function itemsFor(all, tab) {
  if (tab === 'morning' || tab === 'evening') return all.filter(i => i.cat === 'morning_evening' && (i.when === 'both' || i.when === tab));
  return all.filter(i => i.cat === tab);
}
/** نص قرآني من مرجع "2:255" أو "112:1-4|113:1-5" */
function quranText(ref, text) {
  return ref.split('|').map(part => {
    const [s, r] = part.split(':'); const [a, b] = r.split('-').map(Number);
    let out = '';
    for (let x = a; x <= (b || a); x++) out += `${esc(text[globalOf(+s, x) - 1])} <span class="amk">﴿${arDigits(x)}﴾</span> `;
    return (+s !== 9 && a === 1 && +s !== 1 ? '<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '') + out;
  }).join('<br>');
}

let counts = {}, curTab = 'morning';
export async function renderAdhkar(el, tab) {
  if (tab) curTab = tab;
  const [all, text] = await Promise.all([loadAdhkar(), loadText()]);
  const items = itemsFor(all, curTab);
  counts = {};
  const tabs = TABS.map(([k, l, ic]) => `<button class="tchip ${k === curTab ? 'on' : ''}" data-act="adhkar-tab" data-k="${k}">${icon(ic, 16)}${esc(t(l))}</button>`).join('');
  el.innerHTML = `<div class="adhkar">
    <div class="subhead"><button class="ibtn" data-act="back">${icon(document.dir === 'rtl' ? 'prev' : 'next')}</button><h1>${esc(t('adhkar'))}</h1></div>
    <div class="tscroll">${tabs}</div>
    <div class="dlist">${items.map((it, i) => {
      const ar = it.quran ? (it.pre ? `<div class="pre">${esc(it.pre)}</div>` : '') + `<div class="qtext">${quranText(it.quran, text)}</div>`
        : esc(curTab === 'evening' && it.ar_eve ? it.ar_eve : it.ar);
      const tr = !isAr() && it.tr ? it.tr[TR_IDX()] : '';
      const fadl = it.fadl ? it.fadl[FADL_IDX()] : '';
      return `<div class="dk card" data-i="${i}" data-n="${it.count}" data-act="dhikr-tap">
        <div class="dk-ar" dir="rtl">${ar}</div>
        ${tr ? `<div class="dk-tr" dir="ltr">${esc(tr)}</div>` : ''}
        ${fadl ? `<div class="dk-fadl">${icon('star', 14)} ${esc(fadl)}</div>` : ''}
        <div class="dk-foot"><small class="src">${esc(isAr() ? it.src[0] : it.src[1])}</small>
          <span class="cnt"><b>${num(it.count)}</b></span></div></div>`;
    }).join('')}</div>
    <p class="muted center small">${esc(t('adhkar_source'))}</p></div>`;
}
export function dhikrTap(card) {
  const i = card.dataset.i, n = +card.dataset.n;
  const left = (counts[i] ?? n) - 1;
  if (left < 0) return;
  counts[i] = left;
  $('.cnt b', card).textContent = num(left);
  card.classList.add('tap'); setTimeout(() => card.classList.remove('tap'), 120);
  if (navigator.vibrate) navigator.vibrate(15);
  if (left === 0) {
    card.classList.add('done');
    const cards = $$('.dk', card.parentElement);
    if (cards.every(c => c.classList.contains('done'))) {
      if (curTab === 'morning' || curTab === 'evening') save({ adhkarDone: { ...state.adhkarDone, [curTab]: todayKey() } }, { silent: true });
      toast(t('adhkar_done'));
    } else {
      const next = cards.find(c => !c.classList.contains('done'));
      next && setTimeout(() => next.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
    }
  }
}

// ------------------------------------------------------------ المسبحة: ٣٣ سبحان الله، ٣٣ الحمد لله، ٣٤ الله أكبر
const SEQ = [['سُبْحَانَ اللَّهِ', 33], ['الْحَمْدُ لِلَّهِ', 33], ['اللَّهُ أَكْبَرُ', 34]];
export function renderTasbih(el) {
  const ts = state.tasbih;
  const [word, max] = SEQ[ts.i % 3];
  const done = ts.i >= 3;
  const R = 120, C = 2 * Math.PI * R;
  const frac = done ? 1 : ts.n / max;
  el.innerHTML = `<div class="tasbih">
    <div class="subhead"><button class="ibtn" data-act="back">${icon(document.dir === 'rtl' ? 'prev' : 'next')}</button><h1>${esc(t('w_tasbih'))}</h1>
      <button class="ibtn" data-act="tasbih-reset" aria-label="reset">${icon('reset')}</button></div>
    <div class="steps">${SEQ.map(([w], i) => `<span class="${i === ts.i ? 'on' : i < ts.i ? 'ok' : ''}">${w}</span>`).join('')}</div>
    <button class="tb" data-act="tasbih-tap" aria-label="tap">
      <svg viewBox="0 0 280 280"><circle cx="140" cy="140" r="${R}" class="tr-bg"/><circle cx="140" cy="140" r="${R}" class="tr-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}" transform="rotate(-90 140 140)"/></svg>
      <span class="tb-in">${done ? `<b class="tb-w">${esc(t('w_tasbih_done'))}</b><small>${esc(t('w_tasbih_again'))}</small>`
        : `<b class="tb-n">${num(ts.n)}</b><span class="tb-w">${word}</span><small>${num(max)}</small>`}</span>
    </button>
    <p class="muted center">${esc(t('tasbih_total'))}: ${num(ts.total)}</p>
    <p class="muted center small">${esc(t('tasbih_hadith'))}</p></div>`;
}
export function tasbihTap(el) {
  const ts = { ...state.tasbih };
  if (ts.i >= 3) { ts.i = 0; ts.n = 0; }
  else {
    ts.n++; ts.total++;
    if (ts.n >= SEQ[ts.i][1]) { ts.i++; ts.n = 0; if (navigator.vibrate) navigator.vibrate([40, 60, 40]); }
    else if (navigator.vibrate) navigator.vibrate(10);
  }
  save({ tasbih: ts }, { silent: true });
  renderTasbih(el);
}
export function tasbihReset(el) { save({ tasbih: { i: 0, n: 0, total: state.tasbih.total } }, { silent: true }); renderTasbih(el); }
