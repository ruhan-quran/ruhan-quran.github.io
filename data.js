// روحًا — البيانات: السور والصفحات والأجزاء، القرّاء، تحميل المحتوى وحفظه للاستعمال بدون نت
import { lang, isAr } from './core.js';

export const TOTAL_PAGES = 604;
export let META = null;       // {s:[[ar, translit, meaning, meccan, ayahs, startPage]], juz:[global], page:[page of ayah]}
export let SURAH_START = [];  // أول آية (رقم كلّي) بكل سورة، من ١
const cache = {};

export async function loadMeta() {
  if (META) return META;
  META = await (await fetch('meta.json')).json();
  let n = 1; SURAH_START = META.s.map(s => { const a = n; n += s[4]; return a; });
  return META;
}
export const surahAyahs = s => META.s[s - 1][4];
export const surahEnd = s => SURAH_START[s - 1] + surahAyahs(s) - 1;
export function surahOf(g) { // رقم كلّي ← [سورة، آية]
  let lo = 0, hi = 113;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SURAH_START[m] <= g) lo = m; else hi = m - 1; }
  return [lo + 1, g - SURAH_START[lo] + 1];
}
export const globalOf = (s, a) => SURAH_START[s - 1] + a - 1;
export const pageOfAyah = g => META.page[g - 1];
export function juzOfAyah(g) { let j = 0; while (j < 29 && META.juz[j + 1] <= g) j++; return j + 1; }
export const juzOfPage = p => { let j = 0; while (j < 29 && pageOfAyah(META.juz[j + 1]) <= p) j++; return j + 1; };
export function surahName(s, forceAr = false) {
  const m = META.s[s - 1];
  return forceAr || isAr() ? m[0] : m[1];
}
export const surahMeaning = s => META.s[s - 1][2];
export function surahOfPage(p) { // أول سورة بتبلّش أو بتكمّل بهالصفحة
  let s = 1; for (let i = 0; i < 114; i++) if (META.s[i][5] <= p) s = i + 1; return s;
}

// ------------------------------------------------------------ ملفات كبيرة (بتنحمّل مرة وبتنحفظ عبر الـ Service Worker)
export async function loadMushaf() {
  if (cache.m) return cache.m;
  cache.m = (async () => (await (await fetch('mushaf.json')).json()).p)();
  return cache.m;
}
export async function loadText() { // نص المصحف (عثماني) — للبديل والأذكار القرآنية
  if (cache.t) return cache.t;
  cache.t = (async () => (await (await fetch('quran-uthmani.json')).json()).t)();
  return cache.t;
}
export async function loadAdhkar() {
  if (cache.a) return cache.a;
  cache.a = (async () => (await (await fetch('adhkar.json')).json()).items)();
  return cache.a;
}

// ------------------------------------------------------------ القرّاء
export const RECITERS = [
  { id: 'ar.alafasy', ar: 'مشاري راشد العفاسي', en: 'Mishary Alafasy', br: 128 },
  { id: 'ar.husary', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Husary', br: 128 },
  { id: 'ar.sudais', ar: 'عبد الرحمن السديس', en: 'Abdul Rahman Al-Sudais', br: 192 },
  { id: 'ar.minshawimujawwad', ar: 'محمد صديق المنشاوي (مجوّد)', en: 'Al-Minshawi (Mujawwad)', br: 64 },
  { id: 'ea.dosari', ar: 'ياسر الدوسري', en: 'Yasser Al-Dosari', ea: 'Yasser_Ad-Dussary_128kbps' },
  { id: 'ea.qatami', ar: 'ناصر القطامي', en: 'Nasser Al-Qatami', ea: 'Nasser_Alqatami_128kbps' },
];
export const reciterName = r => (isAr() ? r.ar : r.en);
export function audioUrl(g, id) {
  const r = RECITERS.find(x => x.id === id) || RECITERS[0];
  if (r.ea) {
    const [s, a] = surahOf(g);
    return `https://everyayah.com/data/${r.ea}/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
  }
  return `https://cdn.islamic.network/quran/audio/${r.br}/${r.id}/${g}.mp3`;
}

// ------------------------------------------------------------ الترجمة والنطق والتفسير (alquran.cloud)
// بتنحفظ بالـ Cache Storage، فبتشتغل بدون نت بعد أول مرة
const API = 'https://api.alquran.cloud/v1/';
export const EDITIONS = { ar: 'ar.muyassar', en: 'en.sahih', de: 'de.bubenheim', lt: 'en.transliteration' };
const CACHE_NAME = 'ruhan-content-v1';
async function getJSON(url) {
  let c = null;
  try { c = await caches.open(CACHE_NAME); const hit = await c.match(url); if (hit) return hit.json(); } catch {}
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  try { c && await c.put(url, r.clone()); } catch {}
  return r.json();
}
/** نصوص سورة كاملة من نسخة معيّنة: مصفوفة حسب رقم الآية */
export async function surahEdition(s, edition) {
  const k = `${edition}:${s}`;
  if (cache[k]) return cache[k];
  cache[k] = getJSON(`${API}surah/${s}/${edition}`).then(j => j.data.ayahs.map(a => a.text)).catch(e => { delete cache[k]; throw e; });
  return cache[k];
}
export const translationEdition = () => EDITIONS[lang()] || EDITIONS.en;

// ------------------------------------------------------------ خطوط صفحات مصحف المدينة (QPC V2)
const FONT_URLS = p => [
  `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${p}.woff2`,
  `https://verses.quran.foundation/fonts/quran/hafs/v2/ttf/p${p}.ttf`,
  // احتياط: نفس خطوط V2 (نفس رموز الكلمات) من مستودع qpc-fonts على GitHub
  `https://raw.githubusercontent.com/mustafa0x/qpc-fonts/8a4f39d563ea69c994416a1692827e38156c548d/mushaf-v2/QCF2${String(p).padStart(3, '0')}.ttf`,
];
const fonts = {};
export const pageFamily = p => `qcf${p}`;
export function pageFontReady(p) { return fonts[p] && fonts[p].ok; }
export function loadPageFont(p) {
  if (fonts[p]) return fonts[p].promise;
  const entry = { ok: false };
  entry.promise = (async () => {
    let lastErr;
    for (const url of FONT_URLS(p)) {
      try {
        const ff = new FontFace(pageFamily(p), `url(${url})`, { display: 'block' });
        await ff.load();
        document.fonts.add(ff);
        entry.ok = true;
        return true;
      } catch (e) { lastErr = e; }
    }
    delete fonts[p];
    throw lastErr || new Error('font');
  })();
  fonts[p] = entry;
  return entry.promise;
}
