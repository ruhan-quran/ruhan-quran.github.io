// روحًا — أوقات الصلاة: نفس خوارزمية التطبيق (PrayTimes)، والحساب كلّه على الجهاز
import { state } from './core.js';

export const METHODS = [
  { key: 'MWL', label: 'method_mwl', fajr: 18, isha: 17 },
  { key: 'UMM_AL_QURA', label: 'method_umm_al_qura', fajr: 18.5, isha: 0, ishaMin: 90 },
  { key: 'EGYPTIAN', label: 'method_egyptian', fajr: 19.5, isha: 17.5 },
  { key: 'TURKEY', label: 'method_turkey', fajr: 18, isha: 17 },
  { key: 'KARACHI', label: 'method_karachi', fajr: 18, isha: 18 },
  { key: 'NORTH_AMERICA', label: 'method_isna', fajr: 15, isha: 15 },
  { key: 'DUBAI', label: 'method_dubai', fajr: 18.2, isha: 18.2 },
  { key: 'KUWAIT', label: 'method_kuwait', fajr: 18, isha: 17.5 },
  { key: 'QATAR', label: 'method_qatar', fajr: 18, isha: 0, ishaMin: 90 },
  { key: 'SINGAPORE', label: 'method_singapore', fajr: 20, isha: 18 },
];
export const NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const FIVE = [0, 2, 3, 4, 5];

const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const dsin = d => Math.sin(rad(d)), dcos = d => Math.cos(rad(d)), dtan = d => Math.tan(rad(d));
const fix = (a, b) => { const x = a - b * Math.floor(a / b); return x < 0 ? x + b : x; };

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}
function sun(jd) {
  const dd = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * dd, 360), q = fix(280.459 + 0.98564736 * dd, 360);
  const l = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360);
  const e = 23.439 - 0.00000036 * dd;
  const ra = fix(deg(Math.atan2(dcos(e) * dsin(l), dcos(l))) / 15, 24);
  return [deg(Math.asin(dsin(e) * dsin(l))), q / 15 - ra];
}

/** الأوقات بساعات UTC: فجر، شروق، ظهر، عصر، مغرب، عشاء */
function hoursUtc(y, mo, d, lat, lng, m, hanafi) {
  const jDate = julian(y, mo, d) - lng / (15 * 24);
  const midDay = t => fix(12 - sun(jDate + t)[1], 24);
  const angleTime = (angle, t, before) => {
    const decl = sun(jDate + t)[0];
    const x = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
    if (x < -1 || x > 1) return NaN;
    const tt = deg(Math.acos(x)) / 15;
    return midDay(t) + (before ? -tt : tt);
  };
  const asrTime = (factor, t) => {
    const decl = sun(jDate + t)[0];
    return angleTime(-deg(Math.atan(1 / (factor + dtan(Math.abs(lat - decl))))), t, false);
  };
  let fajr = angleTime(m.fajr, 5 / 24, true);
  const sunrise = angleTime(0.833, 6 / 24, true);
  const dhuhr = midDay(12 / 24);
  const asr = asrTime(hanafi ? 2 : 1, 13 / 24);
  const maghrib = angleTime(0.833, 18 / 24, false);
  let isha = m.ishaMin ? maghrib + m.ishaMin / 60 : angleTime(m.isha, 18 / 24, false);
  const night = fix(sunrise - maghrib, 24);
  const seventh = Math.abs(lat) > 48;
  const fajrPortion = night * (seventh ? 1 / 7 : m.fajr / 60);
  if (isNaN(fajr) || fix(sunrise - fajr, 24) > fajrPortion) fajr = sunrise - fajrPortion;
  if (!m.ishaMin) {
    const ishaPortion = night * (seventh ? 1 / 7 : m.isha / 60);
    if (isNaN(isha) || fix(isha - maghrib, 24) > ishaPortion) isha = maghrib + ishaPortion;
  }
  return [fajr, sunrise, dhuhr, asr, maghrib, isha].map(h => h - lng / 15);
}

/** أوقات يوم معيّن كـ Date (بتوقيت الجهاز) */
export function timesFor(date = new Date()) {
  if (state.lat == null) return null;
  const m = METHODS.find(x => x.key === state.method) || METHODS[0];
  const y = date.getFullYear(), mo = date.getMonth() + 1, d = date.getDate();
  const base = Date.UTC(y, mo - 1, d);
  // التاريخ المحلي، والحساب بـ UTC (متل التطبيق)
  return hoursUtc(y, mo, d, state.lat, state.lng, m, state.hanafi).map(h => {
    const ms = base + h * 3600e3;
    const dt = new Date(ms);
    // إذا طلع الوقت بيوم تاني بسبب فرق التوقيت، منرجّعه لنفس اليوم المحلي
    const diff = Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()) - new Date(y, mo - 1, d)) / 864e5);
    return new Date(ms - diff * 864e5);
  });
}

/** الصلاة الجاية من الخمس: {idx, time, prevTime} */
export function nextPrayer(now = new Date()) {
  const today = timesFor(now);
  if (!today) return null;
  for (const i of FIVE) if (today[i] > now) {
    const prevIdx = FIVE[FIVE.indexOf(i) - 1];
    const prev = prevIdx != null ? today[prevIdx] : timesFor(new Date(now.getTime() - 864e5))[5];
    return { idx: i, time: today[i], prev, today };
  }
  const tomorrow = timesFor(new Date(now.getTime() + 864e5));
  return { idx: 0, time: tomorrow[0], prev: today[5], today };
}
/** الصلاة الحالية (آخر وحدة دخل وقتها) */
export function currentPrayer(now = new Date()) {
  const t = timesFor(now); if (!t) return -1;
  let cur = 5;
  for (const i of FIVE) if (t[i] <= now) cur = i;
  return cur;
}

/** اتجاه القبلة بالدرجات من الشمال */
export function qibla(lat = state.lat, lng = state.lng) {
  const kLat = 21.4225, kLng = 39.8262;
  const dl = rad(kLng - lng);
  const y = Math.sin(dl), x = Math.cos(rad(lat)) * Math.tan(rad(kLat)) - Math.sin(rad(lat)) * Math.cos(dl);
  return fix(deg(Math.atan2(y, x)), 360);
}

/** طريقة مقترحة حسب المكان (تقريبية) */
export function suggestMethod(lat, lng) {
  if (lat > 16 && lat < 33 && lng > 34 && lng < 56) return 'UMM_AL_QURA';
  if (lat > 22 && lat < 32 && lng > 24 && lng < 36) return 'EGYPTIAN';
  if (lat > 35 && lat < 42.5 && lng > 25 && lng < 45) return 'TURKEY';
  if (lng < -50 && lat > 10) return 'NORTH_AMERICA';
  if (lat > 23 && lat < 37 && lng > 60 && lng < 78) return 'KARACHI';
  return 'MWL';
}

export function fmtTime(d, lang) {
  return d.toLocaleTimeString(lang === 'ar' ? 'ar-SY-u-nu-arab' : lang, { hour: 'numeric', minute: '2-digit' });
}
export function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
