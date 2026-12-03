// Schwimmen (31) – Regeln siehe RULES.md, Abschnitt E.
import { card, piquetDeck, sameMultiset, SUITS, isValidId } from '../core/cards.js';
import { shuffle, randomSeed } from '../core/rng.js';
import { clone, assertLegal, isObj, isInt } from './common.js';
import { validSeats } from './maumau.js';

export const id = 'schwimmen';

export const cardValue = (cid) => { const r = card(cid).rank; return r === 1 ? 11 : r >= 11 ? 10 : r; };
export function handValue(hand) {
  const r = hand.map((c) => card(c).rank);
  if (hand.length === 3 && r[0] === r[1] && r[1] === r[2]) return 30.5;
  let best = 0;
  for (const s of SUITS) best = Math.max(best, hand.filter((c) => card(c).suit === s).reduce((n, c) => n + cardValue(c), 0));
  return best;
}
export const fmtValue = (v) => (v === 30.5 ? '30½' : String(v));

export function newGame({ seed = randomSeed(), seats, deck } = {}) {
  if (!validSeats(seats)) throw new Error('Ungültige Besetzung');
  const order = deck ? deck.slice() : shuffle(piquetDeck(), seed).arr;
  const hands = seats.map(() => []);
  for (let r = 0; r < 3; r++) for (let p = 0; p < seats.length; p++) hands[p].push(order.shift());
  const table = order.splice(0, 3);
  const s = {
    game: id, v: 1, seed, seats: seats.map((p) => ({ kind: p.kind, name: p.name })),
    hands, table, stock: order, out: [], cur: 0, phase: 'play', knocker: null, passes: 0, turns: 0, round: 1,
    endReason: null, last: { t: 'start' },
  };
  if (hands.some((h) => handValue(h) === 31)) finish(s, 'einunddreissig');
  return s;
}

export function canKnock(s) { return s.phase === 'play' && s.knocker === null && s.turns >= s.seats.length; }

export function legalActions(s) {
  if (s.phase !== 'play') return [];
  const acts = [];
  for (const h of s.hands[s.cur]) for (const t of s.table) acts.push({ t: 'swap', hand: h, table: t });
  acts.push({ t: 'swapAll' }, { t: 'pass' });
  if (canKnock(s)) acts.push({ t: 'knock' });
  return acts;
}

function finish(s, reason) {
  s.phase = 'over'; s.endReason = reason;
  const vals = s.hands.map(handValue);
  const max = Math.max(...vals), min = Math.min(...vals);
  s.result = {
    values: vals,
    winners: vals.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0),
    losers: max === min ? [] : vals.map((v, i) => (v === min ? i : -1)).filter((i) => i >= 0),
    draw: max === min,
  };
}

export function apply(state, action) {
  assertLegal(legalActions(state), action);
  const s = clone(state);
  const p = s.cur, n = s.seats.length;
  if (action.t === 'swap') {
    const hi = s.hands[p].indexOf(action.hand), ti = s.table.indexOf(action.table);
    s.hands[p][hi] = action.table; s.table[ti] = action.hand; s.passes = 0;
  } else if (action.t === 'swapAll') {
    const h = s.hands[p]; s.hands[p] = s.table; s.table = h; s.passes = 0;
  } else if (action.t === 'knock') {
    s.knocker = p; s.passes = 0;
  } else s.passes++;
  s.last = { t: action.t, seat: p, hand: action.hand, table: action.table };
  s.turns++;
  if ((action.t === 'swap' || action.t === 'swapAll') && handValue(s.hands[p]) === 31) { finish(s, 'einunddreissig'); return s; }
  if (s.knocker === null && s.passes >= n) {
    s.passes = 0;
    if (s.stock.length < 3) { finish(s, 'stapelleer'); return s; }
    s.out.push(...s.table); s.table = s.stock.splice(0, 3);
    s.last = { ...s.last, newTable: true };
  }
  s.cur = (p + 1) % n;
  if (s.cur === 0) s.round++;
  if (s.knocker !== null && s.cur === s.knocker) { finish(s, 'klopfen'); return s; }
  return s;
}

export const isOver = (s) => s.phase === 'over';
export const status = (s) => ({ over: isOver(s), result: s.result || null, reason: s.endReason });
export const allCards = (s) => [...s.stock, ...s.table, ...s.out, ...s.hands.flat()];

export function validate(s) {
  const e = [];
  try {
    if (!isObj(s) || s.game !== id || s.v !== 1) return ['Falsches Spiel oder Version'];
    if (!validSeats(s.seats) || !Array.isArray(s.hands) || s.hands.length !== s.seats.length) return ['Besetzung ungültig'];
    if (!Array.isArray(s.table) || s.table.length !== 3 || !Array.isArray(s.stock) || !Array.isArray(s.out)) return ['Stapel ungültig'];
    if (!s.hands.every((h) => Array.isArray(h) && h.length === 3)) return ['Hand ungültig'];
    if (!isInt(s.cur) || s.cur < 0 || s.cur >= s.seats.length || !['play', 'over'].includes(s.phase)) return ['Zugzustand ungültig'];
    if (s.knocker !== null && !(isInt(s.knocker) && s.knocker >= 0 && s.knocker < s.seats.length)) return ['Klopfen ungültig'];
    const all = allCards(s);
    if (!all.every(isValidId)) return ['Ungültige Karte'];
    if (!sameMultiset(all, piquetDeck())) e.push('Karten nicht eindeutig/vollständig');
  } catch (err) { e.push(String(err.message || err)); }
  return e;
}

export function view(s, seat) {
  return {
    seat, cur: s.cur, phase: s.phase, hand: s.hands[seat].slice(), table: s.table.slice(), knocker: s.knocker,
    canKnock: s.cur === seat && canKnock(s), n: s.seats.length, stockCount: s.stock.length,
    legal: s.cur === seat ? legalActions(s) : [],
  };
}

// Bot: wählt den Tausch mit dem höchsten Handwert; klopft ab 27 Punkten, wenn kein deutlich besserer Tausch existiert.
export function bot(v) {
  const L = v.legal;
  if (!L.length) return null;
  const cur = handValue(v.hand);
  let best = null, bestVal = -1;
  for (const a of L) {
    let h;
    if (a.t === 'swap') h = v.hand.map((c) => (c === a.hand ? a.table : c));
    else if (a.t === 'swapAll') h = v.table;
    else continue;
    const val = handValue(h);
    if (val > bestVal) { bestVal = val; best = a; }
  }
  if (bestVal === 31) return best;
  if (v.canKnock && cur >= 27 && bestVal - cur < 3) return { t: 'knock' };
  if (bestVal > cur) return best;
  return { t: 'pass' };
}
