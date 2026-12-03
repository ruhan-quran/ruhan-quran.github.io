// روحًا — الختمة والورد اليومي (نفس منطق التطبيق)
import { state, save, todayKey, daysBetween } from './core.js';
import { TOTAL_PAGES } from './data.js';

export const readToday = () => state.log[todayKey()] || 0;
export const isFinished = () => state.lastPage >= TOTAL_PAGES;
export function daysLeft() {
  if (!state.planStart) return 0;
  return Math.max(1, state.planDays - daysBetween(state.planStart, todayKey()));
}
/** ورد اليوم: الباقي ÷ الأيام الباقية (إذا تأخّر، الورد بيكبر شوي ليلحق) */
export function todayRange() {
  if (!state.planDays || isFinished()) return null;
  const startOfDay = Math.max(0, state.lastPage - readToday());
  const perDay = Math.ceil((TOTAL_PAGES - startOfDay) / daysLeft());
  return [startOfDay + 1, Math.min(TOTAL_PAGES, startOfDay + perDay)];
}
export function todayDone() {
  const r = todayRange();
  return r ? state.lastPage >= r[1] : state.planDays > 0;
}
export function readUpTo(page) {
  if (page <= state.lastPage) return false;
  const k = todayKey();
  const log = { ...state.log, [k]: (state.log[k] || 0) + (page - state.lastPage) };
  const finished = page >= TOTAL_PAGES;
  save({ lastPage: Math.min(page, TOTAL_PAGES), log, khatmas: finished ? state.khatmas + 1 : state.khatmas });
  return finished;
}
export function startPlan(days) {
  save({ planDays: days, planStart: todayKey(), lastPage: 0 });
}
export function stopPlan() { save({ planDays: 0, planStart: null, lastPage: 0 }); }
export function streak() {
  let n = 0; const d = new Date();
  if (!state.log[todayKey(d)]) d.setDate(d.getDate() - 1);
  while (state.log[todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
