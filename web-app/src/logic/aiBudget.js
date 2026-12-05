/* =========================================================================
   aiBudget.js — keeps every AI call inside the free tier.
   A soft daily budget (per device) means the shared Groq key can never be
   driven into a paid overage: once the budget is spent the app silently uses
   the free fallbacks (bundled dictionary, shared cache, public translators,
   on-device speech recognition).
   ========================================================================= */

const KEY = 'repite_ai_usage_v1';
const DAILY_LIMIT = 150; // conservative: free tier is far above this for one learner
const EVENT = 'repite_ai_usage_updated';

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export const today = () => new Date().toISOString().slice(0, 10);

export function getAIUsage() {
  if (!isBrowser) return { day: today(), count: 0, limit: DAILY_LIMIT };
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || parsed.day !== today()) return { day: today(), count: 0, limit: DAILY_LIMIT };
    return { day: parsed.day, count: Number(parsed.count) || 0, limit: DAILY_LIMIT };
  } catch (e) {
    return { day: today(), count: 0, limit: DAILY_LIMIT };
  }
}

export function canSpendAI() {
  const u = getAIUsage();
  return u.count < u.limit;
}

export function spendAI(n = 1) {
  if (!isBrowser) return;
  try {
    const u = getAIUsage();
    const next = { day: u.day, count: Math.min(u.limit, u.count + n) };
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { ...next, limit: DAILY_LIMIT } }));
  } catch (e) {}
}

export { DAILY_LIMIT, EVENT as AI_USAGE_EVENT, KEY as AI_USAGE_KEY };
