// Statistik für Solospiele: beendete Partien, Siege, wenigste Züge. Nur lokal auf dem Gerät.
const KEY = 'lumvero.kartentisch.v1.stats';

export function readAll() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch { return {}; }
}

export function get(game) {
  const e = readAll()[game];
  const n = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);
  return e && typeof e === 'object'
    ? { played: n(e.played), won: n(e.won), best: Number.isInteger(e.best) && e.best > 0 ? e.best : null }
    : { played: 0, won: 0, best: null };
}

export function record(game, { won, moves }) {
  const all = readAll();
  const e = get(game);
  e.played++;
  if (won) { e.won++; if (Number.isInteger(moves) && moves > 0 && (e.best === null || moves < e.best)) e.best = moves; }
  all[game] = e;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* Speicher voll: Statistik ist verzichtbar */ }
  return e;
}

export function line(game) {
  const e = get(game);
  if (!e.played) return '';
  return `Siege: ${e.won} von ${e.played}` + (e.best ? ` · Bestwert: ${e.best} Züge` : '');
}
