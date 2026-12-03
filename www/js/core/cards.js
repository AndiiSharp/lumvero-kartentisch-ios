// Gemeinsame Karten-IDs: "<Farbe><Wert>" plus optional "_<Deck>", z. B. "H7", "S13_3".
// Farben: S=Pik, H=Herz, D=Karo, C=Kreuz. Werte: 1=Ass, 11=Bube, 12=Dame, 13=König.
export const SUITS = ['S', 'H', 'D', 'C'];
export const SUIT_NAME = { S: 'Pik', H: 'Herz', D: 'Karo', C: 'Kreuz' };
export const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RED = { H: true, D: true, S: false, C: false };
const RANK_SHORT = { 1: 'A', 11: 'B', 12: 'D', 13: 'K' };
const RANK_NAME = { 1: 'Ass', 11: 'Bube', 12: 'Dame', 13: 'König' };

const cache = new Map();
export function card(id) {
  let c = cache.get(id);
  if (c) return c;
  const m = /^([SHDC])(\d{1,2})(?:_(\d+))?$/.exec(id);
  if (!m) throw new Error('Ungültige Karten-ID: ' + id);
  c = Object.freeze({ id, suit: m[1], rank: +m[2], deck: m[3] ? +m[3] : 0, red: RED[m[1]] });
  if (c.rank < 1 || c.rank > 13) throw new Error('Ungültige Karten-ID: ' + id);
  cache.set(id, c);
  return c;
}
export const isValidId = (id) => typeof id === 'string' && /^([SHDC])(1[0-3]|[1-9])(?:_\d+)?$/.test(id);
export const rankShort = (r) => RANK_SHORT[r] || String(r);
export const rankName = (r) => RANK_NAME[r] || String(r);
export const label = (id) => { const c = card(id); return `${SUIT_NAME[c.suit]} ${rankName(c.rank)}`; };

export function standardDeck() {
  const d = [];
  for (const s of SUITS) for (let r = 1; r <= 13; r++) d.push(s + r);
  return d;
}
export function piquetDeck() { // 32 Karten: 7–10, B, D, K, A
  const d = [];
  for (const s of SUITS) for (const r of [7, 8, 9, 10, 11, 12, 13, 1]) d.push(s + r);
  return d;
}
export function spiderDeck() { // 8 x Pik A–K
  const d = [];
  for (let k = 0; k < 8; k++) for (let r = 1; r <= 13; r++) d.push(`S${r}_${k}`);
  return d;
}

// Prüft, ob die Kartenmenge exakt dem erwarteten Deck entspricht (eindeutig + vollständig).
export function sameMultiset(cards, expected) {
  if (cards.length !== expected.length) return false;
  const a = [...cards].sort(), b = [...expected].sort();
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
