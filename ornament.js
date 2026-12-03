// روحًا — الزخارف: نجوم دمشقية، زوايا دهبية، علامة الآية، وترويسة السورة (نفس تصميم التطبيق)
import { arDigits } from './core.js';

const f = n => +n.toFixed(2);

/** نجمة ثمانية (رؤوس خارجية وداخلية بالتناوب) */
function starPath(cx, cy, r) {
  let d = '';
  for (let k = 0; k < 8; k++) {
    const a1 = k * Math.PI / 4, a2 = a1 + Math.PI / 8;
    d += (k ? 'L' : 'M') + f(cx + r * Math.cos(a1)) + ' ' + f(cy + r * Math.sin(a1));
    d += 'L' + f(cx + r * 0.62 * Math.cos(a2)) + ' ' + f(cy + r * 0.62 * Math.sin(a2));
  }
  return d + 'Z';
}

/** خلية متكررة لشبكة النجوم (نفس starGrid بالتطبيق) — بترجع data-URI */
export function starTile(color, cell = 54, stroke = 0.8) {
  const r = cell * 0.42, w = cell, h = cell;
  let body = '';
  // صفّين: الصف التاني مزاح بنص خلية (مثل التطبيق)
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
    body += `<path d="${starPath(x, y, r)}"/>`;
    body += `<circle cx="${x}" cy="${y}" r="${f(r * 0.22)}"/>`;
    body += `<path d="M${f(x + r)} ${y}L${f(x + w / 2 - r * 0.6)} ${f(y + h / 2 - r * 0.6)}M${f(x - r)} ${y}L${f(x - w / 2 + r * 0.6)} ${f(y + h / 2 - r * 0.6)}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="none" stroke="${color}" stroke-width="${stroke}">${body}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** زخرفة الزوايا الأربع + إطار داخلي (بطاقة الصلاة وزر الحفظ) — SVG بيتمدد مع البطاقة */
export function cornerSvg() {
  // لون الزخرفة من CSS (currentColor)، والإطار الداخلي من .orn::before
  const one = cls => `<svg class="cn ${cls}" viewBox="0 0 44 44" aria-hidden="true">
      <path d="M4 30C4 12 12 4 30 4M10 34C10 18 18 10 34 10M34 10c6 0 8 6 3 7M10 34c0 6 6 8 7 3" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <path d="M16 12l4 4-4 4-4-4z" fill="currentColor"/></svg>`;
  return `<span class="orn" aria-hidden="true">${one('tl')}${one('tr')}${one('br')}${one('bl')}</span>`;
}

/** علامة نهاية الآية: نجمة ١٦ رأس ودائرة ورقم */
export function markerSvg(n) {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 === 0 ? 50 : 43, a = i * Math.PI / 8;
    d += (i ? 'L' : 'M') + f(50 + rr * Math.cos(a)) + ' ' + f(50 + rr * Math.sin(a));
  }
  const s = arDigits(n);
  const fs = s.length >= 3 ? 34 : 42;
  return `<svg class="mk" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}Z" class="mk-o"/><circle cx="50" cy="50" r="39" class="mk-f"/><text x="50" y="52" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" class="mk-n">${s}</text></svg>`;
}

// ------------------------------------------------------------ ترويسة السورة (التصميم المعتمد «د»)
const HC = dark => dark
  ? { gr: '#235A42', gd: '#0C261C', tan: '#C2A66C', cr: '#26302A', name: '#E3CB92', med: '#F1E3BC' }
  : { gr: '#2B6B4F', gd: '#12392A', tan: '#D2B77E', cr: '#F8F1DE', name: '#12392A', med: '#F8F1DE' };

function rot(cx, cy, deg, x, y) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [cx + x * c - y * s, cy + x * s + y * c];
}
function rc(cx, cy, deg, k, p) { // cubic بنقاط مدوّرة
  const a = rot(cx, cy, deg, p[0] * k, p[1] * k), b = rot(cx, cy, deg, p[2] * k, p[3] * k), e = rot(cx, cy, deg, p[4] * k, p[5] * k);
  return `C${f(a[0])} ${f(a[1])} ${f(b[0])} ${f(b[1])} ${f(e[0])} ${f(e[1])}`;
}
function bandTile(x0, y0, w, h, k, c) {
  const cy = y0 + h / 2, r = h * 0.40, cx = x0 + w / 2;
  let o = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${c.gd}" stroke-width="${f(4.6 * k)}"/>`;
  o += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${c.tan}" stroke-width="${f(2.3 * k)}"/>`;
  o += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.55)}" fill="none" stroke="${c.tan}" stroke-width="${f(0.8 * k)}" stroke-dasharray="${f(1.5 * k)} ${f(2.2 * k)}"/>`;
  for (const a of [0, 90, 180, 270]) {
    const d = `M${f(cx)} ${f(cy)}${rc(cx, cy, a, k, [4, -3, 9, -3, 12, 0])}${rc(cx, cy, a, k, [9, 3, 4, 3, 0, 0])}Z`;
    o += `<path d="${d}" fill="${c.tan}" stroke="${c.gd}" stroke-width="${f(0.7 * k)}"/>`;
  }
  for (const a of [45, 135, 225, 315]) {
    const s = rot(cx, cy, a, 3 * k, 0);
    const d = `M${f(s[0])} ${f(s[1])}${rc(cx, cy, a, k, [6, -2, 9, -1, 10, 0])}${rc(cx, cy, a, k, [9, 1, 6, 2, 3, 0])}Z`;
    o += `<path d="${d}" fill="${c.cr}" fill-opacity=".85"/>`;
  }
  o += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(2.6 * k)}" fill="${c.gd}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(1.4 * k)}" fill="${c.tan}"/>`;
  for (const sg of [-1, 1]) {
    const yy = cy + sg * (h / 2 - 6 * k);
    for (const dir of [1, -1]) {
      const d = `M${f(x0)} ${f(yy)}C${f(x0 + dir * 5 * k)} ${f(yy - sg * k)} ${f(x0 + dir * 8 * k)} ${f(yy - sg * 8 * k)} ${f(x0 + dir * 3 * k)} ${f(yy - sg * 12 * k)}C${f(x0 + dir * 2 * k)} ${f(yy - sg * 7 * k)} ${f(x0 - dir * k)} ${f(yy - sg * 4 * k)} ${f(x0)} ${f(yy)}Z`;
      o += `<path d="${d}" fill="${c.tan}" stroke="${c.gd}" stroke-width="${f(0.7 * k)}"/>`;
    }
  }
  return o;
}
function cartPath(cx, cy, w, h) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, s = h / 2;
  const P = (...a) => a.map(f).join(' ');
  return `M${P(x0, y0)}L${P(x1, y0)}` +
    `C${P(x1 + s * .35, y0, x1 + s * .25, cy - s * .55, x1 + s * .55, cy - s * .3)}` +
    `C${P(x1 + s * .75, cy - s * .15, x1 + s * .8, cy - s * .05, x1 + s * .95, cy)}` +
    `C${P(x1 + s * .8, cy + s * .05, x1 + s * .75, cy + s * .15, x1 + s * .55, cy + s * .3)}` +
    `C${P(x1 + s * .25, cy + s * .55, x1 + s * .35, y1, x1, y1)}L${P(x0, y1)}` +
    `C${P(x0 - s * .35, y1, x0 - s * .25, cy + s * .55, x0 - s * .55, cy + s * .3)}` +
    `C${P(x0 - s * .75, cy + s * .15, x0 - s * .8, cy + s * .05, x0 - s * .95, cy)}` +
    `C${P(x0 - s * .8, cy - s * .05, x0 - s * .75, cy - s * .15, x0 - s * .55, cy - s * .3)}` +
    `C${P(x0 - s * .25, cy - s * .55, x0 - s * .35, y0, x0, y0)}Z`;
}
function medallion(cx, cy, r, k, c) {
  const n = 16, rr = r + 4 * k;
  const pts = [...Array(n)].map((_, i) => [cx + rr * Math.cos(2 * Math.PI * i / n), cy + rr * Math.sin(2 * Math.PI * i / n)]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1], b = pts[i % n];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = mx - cx, ny = my - cy, len = Math.hypot(nx, ny);
    const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, ox = nx / len * half * 4 / 3, oy = ny / len * half * 4 / 3;
    d += `C${f(a[0] + ox)} ${f(a[1] + oy)} ${f(b[0] + ox)} ${f(b[1] + oy)} ${f(b[0])} ${f(b[1])}`;
  }
  return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r + 5 * k)}" fill="${c.gd}"/>
    <path d="${d}Z" fill="${c.tan}" stroke="${c.gd}" stroke-width="${f(0.8 * k)}"/>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c.gr}" stroke="${c.gd}" stroke-width="${f(1.2 * k)}"/>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r - 2.5 * k)}" fill="none" stroke="${c.tan}" stroke-width="${f(0.8 * k)}"/>`;
}
let measureCtx = null;
function measure(text, font) {
  measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}

/** SVG الترويسة بعرض w وارتفاع سطر rowH (بالبكسل) */
export function surahHeaderSvg(surah, ayahs, w, rowH, dark) {
  const c = HC(dark);
  const k = Math.min(w / 720, rowH * 1.12 / 100);
  const hh = 100 * k, cx = w / 2, cy = hh / 2;
  let o = `<rect width="${f(w)}" height="${f(hh)}" fill="${c.cr}" stroke="${c.gd}" stroke-width="${f(1.2 * k)}"/>`;
  o += `<rect x="${f(4 * k)}" y="${f(4 * k)}" width="${f(w - 8 * k)}" height="${f(hh - 8 * k)}" fill="${c.tan}" stroke="${c.gd}" stroke-width="${f(0.8 * k)}"/>`;
  const bx = 7 * k, by = 7 * k, bw = w - 14 * k, bh = hh - 14 * k;
  o += `<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" fill="${c.gr}"/>`;
  const id = 'hc' + surah + Math.round(w);
  o += `<clipPath id="${id}"><rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}"/></clipPath><g clip-path="url(#${id})">`;
  const tw = bh * 0.40 * 1.25;
  for (let x = bx; x < bx + bw; x += tw) o += bandTile(x, by, tw, bh, k, c);
  o += `</g><rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" fill="none" stroke="${c.gd}" stroke-width="${f(k)}"/>`;
  const medR = 27 * k;
  const medOff = Math.min(246 * k, w / 2 - 7 * k - medR - 8 * k);
  const cartW = Math.max(120 * k, Math.min(330 * k, 2 * (medOff - medR - 5 * k - 37 * k - 6 * k)));
  o += `<path d="${cartPath(cx, cy, cartW, 74 * k)}" fill="${c.gd}"/>`;
  o += `<path d="${cartPath(cx, cy, cartW - 6 * k, 68 * k)}" fill="${c.tan}"/>`;
  o += `<path d="${cartPath(cx, cy, cartW - 14 * k, 60 * k)}" fill="${c.gd}"/>`;
  const innerW = cartW - 17 * k;
  o += `<path d="${cartPath(cx, cy, innerW, 57 * k)}" fill="${c.cr}"/>`;
  o += medallion(cx + medOff, cy, medR, k, c) + medallion(cx - medOff, cy, medR, k, c);
  // اسم السورة بخط sura_names: «NNN surah»
  // الرموز مباشرة (بدون ligature): اسم السورة U+E0NN و«سورة» U+E000 — Safari ما بيطبّق الـ ligature جوّا SVG
  const label = String.fromCharCode(parseInt('E' + String(surah).padStart(3, '0'), 16)) + ' \uE000';
  let size = 62 * k, sx = 1;
  const mw = Math.max(1, measure(label, `${size}px SuraNames`));
  const target = innerW * 0.80, ratio = target / mw;
  if (ratio >= 1) sx = Math.min(1.4, ratio); else size *= ratio;
  o += `<text x="${f(cx / sx)}" y="${f(cy)}" transform="scale(${f(sx)} 1)" font-family="SuraNames" font-size="${f(size)}" fill="${c.name}" text-anchor="middle" dominant-baseline="central" direction="ltr">${label}</text>`;
  const lab = (x, top, bottom) =>
    `<text x="${f(x)}" y="${f(cy - 1.5 * k)}" font-family="Amiri" font-weight="700" font-size="${f(13 * k)}" fill="${c.med}" text-anchor="middle">${top}</text>` +
    `<text x="${f(x)}" y="${f(cy + 14 * k)}" font-family="Amiri" font-weight="700" font-size="${f(15 * k)}" fill="${c.med}" text-anchor="middle">${bottom}</text>`;
  o += lab(cx + medOff, 'ترتيبها', arDigits(surah)) + lab(cx - medOff, 'آياتها', arDigits(ayahs));
  return `<svg class="sh" width="${f(w)}" height="${f(hh)}" viewBox="0 0 ${f(w)} ${f(hh)}" aria-label="سورة">${o}</svg>`;
}

// ------------------------------------------------------------ خلفية الكمبيوتر (المظهر الدمشقي)
const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** نقشة الخاتم الدمشقي: نجمة ثمانية (مربعين متراكبين) بكل زاوية وبالنص، ومثمّنات بينهم */
export function khatamTile(color, size = 120, sw = 1) {
  const s = size, h = s / 2, r = s * 0.29;
  const sq = (cx, cy, rr, rot) => {
    const pts = [0, 1, 2, 3].map(i => { const a = (rot + i * 90 + 45) * Math.PI / 180; return `${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`; });
    return `<polygon points="${pts.join(' ')}"/>`;
  };
  let o = '';
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s], [h, h]]) {
    o += sq(x, y, r, 0) + sq(x, y, r, 45);
    o += `<circle cx="${x}" cy="${y}" r="${f(r * 0.36)}"/>`;
  }
  // وصلات: خطوط بين رؤوس النجوم بترسم مثمّنات بالفراغ
  const k = r * 0.92;
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) {
    const dx = x ? -1 : 1, dy = y ? -1 : 1;
    o += `<path d="M${f(x + dx * k)} ${f(y)}L${f(h - dx * k * 0.38)} ${f(h - dy * k * 0.92)}M${f(x)} ${f(y + dy * k)}L${f(h - dx * k * 0.92)} ${f(h - dy * k * 0.38)}"/>`;
  }
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><g fill="none" stroke="${color}" stroke-width="${sw}">${o}</g></svg>`);
}

/** ميدالية دمشقية كبيرة: حلقات، نجمة ١٦، بتلات، ونجمة ثمانية بالنص */
export function medallionUri(line, fill) {
  const c = 300; let o = '';
  o += `<circle cx="${c}" cy="${c}" r="290" fill="none" stroke="${line}" stroke-width="2"/>`;
  o += `<circle cx="${c}" cy="${c}" r="278" fill="none" stroke="${line}" stroke-width="1" stroke-dasharray="2 6"/>`;
  // ١٦ قوس مفصّص
  let d = '';
  for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; const rr = i % 2 ? 236 : 262; d += (i ? 'L' : 'M') + f(c + rr * Math.cos(a)) + ' ' + f(c + rr * Math.sin(a)); }
  o += `<path d="${d}Z" fill="${fill}" stroke="${line}" stroke-width="1.5"/>`;
  // بتلات
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5;
    o += `<g transform="rotate(${a} ${c} ${c})"><path d="M${c} ${c - 70}C${c + 26} ${c - 110} ${c + 22} ${c - 170} ${c} ${c - 205}C${c - 22} ${c - 170} ${c - 26} ${c - 110} ${c} ${c - 70}Z" fill="none" stroke="${line}" stroke-width="1.4"/>
      <circle cx="${c}" cy="${c - 222}" r="5" fill="${line}"/></g>`;
  }
  o += `<circle cx="${c}" cy="${c}" r="70" fill="${fill}" stroke="${line}" stroke-width="2"/>`;
  o += `<path d="${starPath(c, c, 60)}" fill="none" stroke="${line}" stroke-width="1.6"/>`;
  o += `<circle cx="${c}" cy="${c}" r="14" fill="${line}"/>`;
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">${o}</svg>`);
}

/** شريط الحلقات المتشابكة (نفس ترويسة السورة) — لأعلى إطار التطبيق */
const ROSE_BAND = { gr: '#63294A', gd: '#3A1527', tan: '#DDB6A6', cr: '#FBF1F0' };
export function bandUri(theme, h = 34) {
  const c = theme === 3 ? ROSE_BAND : HC(theme === 2), k = h / 100 * 1.6, tw = h * 0.40 * 1.25 * 1.9;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(tw)}" height="${h}" viewBox="0 0 ${f(tw)} ${h}"><rect width="${f(tw)}" height="${h}" fill="${c.gr}"/>${bandTile(0, 0, tw, h, k, c)}</svg>`;
  return uri(svg);
}
