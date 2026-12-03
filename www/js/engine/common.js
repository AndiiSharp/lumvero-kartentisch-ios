export class IllegalMove extends Error {
  constructor(msg = 'Zug nicht erlaubt') { super(msg); this.name = 'IllegalMove'; }
}
export const clone = (s) => JSON.parse(JSON.stringify(s));
export const key = (a) => JSON.stringify(a, Object.keys(a).sort());
export function actionKey(a) {
  // stabiler Schlüssel inkl. verschachtelter Objekte
  const norm = (v) => (v && typeof v === 'object' && !Array.isArray(v))
    ? Object.keys(v).sort().reduce((o, k) => (o[k] = norm(v[k]), o), {}) : v;
  return JSON.stringify(norm(a));
}
export function assertLegal(legal, action) {
  const k = actionKey(action);
  if (!legal.some((a) => actionKey(a) === k)) throw new IllegalMove();
}
export const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export const isInt = (v) => Number.isInteger(v);
