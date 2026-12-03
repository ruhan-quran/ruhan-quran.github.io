// روحًا — الصوت: تلاوة متواصلة بالمصحف، ومشغّل الحفظ (آية، وقت للترديد، تكرار)
import { state } from './core.js';
import { audioUrl } from './data.js';

const audio = new Audio();
audio.preload = 'auto';
audio.setAttribute('playsinline', '');
const pre = new Audio(); pre.preload = 'auto';

const subs = new Set();
export const onAudio = f => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach(f => f(status));

/** الحالة العامة: mode = 'recite' | 'hifz' | null */
export const status = { mode: null, ayah: 0, paused: false, hifz: null, error: false };

let token = 0;          // لإلغاء أي تشغيل قديم
let cancelCur = null;   // بيوقف الانتظار الحالي (صوت أو وقت ترديد)
function playUrl(url) {
  return new Promise(res => {
    let fin = false;
    const done = ok => { if (fin) return; fin = true; cleanup(); cancelCur = null; res(ok); };
    const onEnd = () => done(true), onErr = () => done(false);
    const cleanup = () => { audio.removeEventListener('ended', onEnd); audio.removeEventListener('error', onErr); };
    audio.addEventListener('ended', onEnd); audio.addEventListener('error', onErr);
    cancelCur = () => done(null);
    audio.src = url;
    audio.play().catch(e => { if (!fin && e && e.name !== 'AbortError') done(false); });
  });
}
const sleep = ms => new Promise(res => {
  const id = setTimeout(() => { cancelCur = null; res(true); }, ms);
  cancelCur = () => { clearTimeout(id); cancelCur = null; res(false); };
});

export function stop() {
  token++;
  if (cancelCur) cancelCur();
  audio.pause();
  status.mode = null; status.ayah = 0; status.paused = false; status.hifz = null;
  updateMediaSession(null);
  emit();
}
export function togglePause() {
  if (!status.mode) return;
  if (audio.paused) { audio.play().catch(() => {}); status.paused = false; }
  else { audio.pause(); status.paused = true; }
  emit();
}

// ------------------------------------------------------------ تلاوة المصحف: من آية لحد آية
export async function recite(from, to, { onAyah, title } = {}) {
  stop();
  const my = ++token;
  status.mode = 'recite'; status.error = false;
  for (let g = from; g <= to; g++) {
    if (my !== token) return;
    status.ayah = g; emit(); onAyah && onAyah(g);
    updateMediaSession(title && title(g));
    if (g < to) { pre.src = audioUrl(g + 1, state.reciter); }
    const ok = await playUrl(audioUrl(g, state.reciter));
    if (ok === null) return;
    if (!ok) { status.error = true; break; }
  }
  if (my === token) { const e = status.error; stop(); status.error = e; emit(); }
}

// ------------------------------------------------------------ مشغّل الحفظ
// التكرار ووقت الترديد بينقروا من الإعدادات كل مرة، فأي تغيير بيطبّق فوراً
export async function hifzPlay(ayahs, { fixedRepeat = null, whole = true, onAyah } = {}) {
  stop();
  const my = ++token;
  status.mode = 'hifz'; status.error = false;
  const set = h => { status.hifz = h; status.ayah = h ? h.ayah : 0; emit(); };
  for (let i = 0; i < ayahs.length; i++) {
    const g = ayahs[i];
    for (let rep = 1; ; rep++) {
      const reps = fixedRepeat ?? state.hifzRepeat;
      if (rep > reps) break;
      if (my !== token) return;
      set({ ayah: g, rep, reps, phase: 'listen', idx: i, total: ayahs.length });
      onAyah && onAyah(g);
      updateMediaSession(null);
      const t0 = Date.now();
      const ok = await playUrl(audioUrl(g, state.reciter));
      if (ok === null) return;
      if (!ok) { status.error = true; stop(); status.error = true; emit(); return; }
      const dur = (audio.duration && isFinite(audio.duration) ? audio.duration * 1000 : Date.now() - t0);
      const p = state.hifzPause;
      const wait = p === -1 ? dur : p === -2 ? dur * 2 : p * 1000;
      if (wait > 0 && (fixedRepeat ?? state.hifzRepeat) > 0) {
        const from = Date.now();
        set({ ayah: g, rep, reps: fixedRepeat ?? state.hifzRepeat, phase: 'repeat', from, until: from + wait, idx: i, total: ayahs.length });
        if (!(await sleep(wait))) return;
      }
    }
  }
  if (whole && ayahs.length > 1) {
    for (let i = 0; i < ayahs.length; i++) {
      if (my !== token) return;
      set({ ayah: ayahs[i], rep: 1, reps: 1, phase: 'whole', idx: i, total: ayahs.length });
      onAyah && onAyah(ayahs[i]);
      const ok = await playUrl(audioUrl(ayahs[i], state.reciter));
      if (ok === null) return;
      if (!ok) break;
    }
  }
  if (my === token) stop();
}

// ------------------------------------------------------------ أزرار شاشة القفل (iOS)
function updateMediaSession(title) {
  if (!('mediaSession' in navigator)) return;
  try {
    if (!title) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'روحًا · Ruhan', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('pause', () => togglePause());
    navigator.mediaSession.setActionHandler('play', () => togglePause());
    navigator.mediaSession.setActionHandler('stop', () => stop());
  } catch {}
}
