// Mau-Mau (Lumvero-Hausregel) – Regeln siehe RULES.md, Abschnitt D.
import { card, piquetDeck, sameMultiset, SUITS, isValidId } from '../core/cards.js';
import { shuffle, randomSeed } from '../core/rng.js';
import { clone, assertLegal, isObj, isInt } from './common.js';

export const id = 'maumau';
const JACK = 11;

export function validSeats(seats) {
  return Array.isArray(seats) && seats.length >= 2 && seats.length <= 4 &&
    seats.every((p) => isObj(p) && (p.kind === 'human' || p.kind === 'bot') && typeof p.name === 'string') &&
    seats.some((p) => p.kind === 'human');
}

export function newGame({ seed = randomSeed(), seats, deck } = {}) {
  if (!validSeats(seats)) throw new Error('Ungültige Besetzung');
  let order, rng;
  if (deck) { order = deck.slice(); rng = seed >>> 0; } else { const r = shuffle(piquetDeck(), seed); order = r.arr; rng = r.rng; }
  // order: Index 0 = oberste Karte
  const hands = seats.map(() => []);
  for (let r = 0; r < 5; r++) for (let p = 0; p < seats.length; p++) hands[p].push(order.shift());
  const startCard = order.shift();
  const s = {
    game: id, v: 1, seed, rng, seats: seats.map((p) => ({ kind: p.kind, name: p.name })),
    hands, draw: order, discard: [startCard], cur: 0, phase: 'play', wish: null, pending: null, drawn: null,
    winner: null, turn: 0, last: { t: 'start', card: startCard },
  };
  const r = card(startCard).rank;
  if (r === 7) { s.phase = 'penalty'; s.pending = { draw: 2 }; }
  else if (r === 8) { s.phase = 'penalty'; s.pending = { draw: 0 }; }
  return s;
}

const top = (s) => s.discard[s.discard.length - 1];
const nextSeat = (s, p) => (p + 1) % s.seats.length;
const available = (s) => s.draw.length + s.discard.length - 1;

export function canPlay(s, cid) {
  const c = card(cid), t = card(top(s));
  if (s.wish) return c.suit === s.wish && c.rank !== JACK;
  if (c.rank === JACK) return t.rank !== JACK;
  return c.suit === t.suit || c.rank === t.rank;
}

function playActions(s, cid) {
  if (!canPlay(s, cid)) return [];
  if (card(cid).rank === JACK && s.hands[s.cur].length > 1) return SUITS.map((w) => ({ t: 'play', card: cid, wish: w }));
  return [{ t: 'play', card: cid }];
}

export function legalActions(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'penalty') return [{ t: 'accept' }];
  if (s.phase === 'drawn') return [...playActions(s, s.drawn), { t: 'pass' }];
  const acts = s.hands[s.cur].flatMap((cid) => playActions(s, cid));
  if (available(s) > 0) acts.push({ t: 'draw' });
  else acts.push({ t: 'pass' });
  return acts;
}

function drawOne(s) {
  if (!s.draw.length) {
    const t = s.discard.pop();
    if (!s.discard.length) { s.discard.push(t); return null; }
    const r = shuffle(s.discard, s.rng);
    s.draw = r.arr; s.rng = r.rng; s.discard = [t];
  }
  return s.draw.shift();
}

export function apply(state, action) {
  assertLegal(legalActions(state), action);
  const s = clone(state);
  const p = s.cur;
  s.turn++;
  if (action.t === 'accept') {
    const got = [];
    for (let i = 0; i < s.pending.draw; i++) { const c = drawOne(s); if (c) { s.hands[p].push(c); got.push(c); } }
    s.last = { t: 'accept', seat: p, n: got.length, skip: true };
    s.pending = null; s.phase = 'play'; s.cur = nextSeat(s, p);
    return s;
  }
  if (action.t === 'draw') {
    const c = drawOne(s);
    s.hands[p].push(c); s.drawn = c; s.phase = 'drawn';
    s.last = { t: 'draw', seat: p };
    return s;
  }
  if (action.t === 'pass') {
    s.drawn = null; s.phase = 'play'; s.cur = nextSeat(s, p);
    s.last = { t: 'pass', seat: p };
    return s;
  }
  // play
  const cid = action.card;
  s.hands[p].splice(s.hands[p].indexOf(cid), 1);
  s.discard.push(cid);
  s.drawn = null;
  const r = card(cid).rank;
  s.wish = r === JACK && action.wish ? action.wish : null;
  s.last = { t: 'play', seat: p, card: cid, wish: s.wish };
  if (!s.hands[p].length) { s.phase = 'over'; s.winner = p; s.wish = null; return s; }
  s.cur = nextSeat(s, p);
  if (r === 7) { s.phase = 'penalty'; s.pending = { draw: 2 }; }
  else if (r === 8) { s.phase = 'penalty'; s.pending = { draw: 0 }; }
  else s.phase = 'play';
  return s;
}

export const isOver = (s) => s.phase === 'over';
export function status(s) {
  return { over: isOver(s), winner: s.winner, counts: s.hands.map((h) => h.length) };
}
export const allCards = (s) => [...s.draw, ...s.discard, ...s.hands.flat()];

export function validate(s) {
  const e = [];
  try {
    if (!isObj(s) || s.game !== id || s.v !== 1) return ['Falsches Spiel oder Version'];
    if (!validSeats(s.seats) || !Array.isArray(s.hands) || s.hands.length !== s.seats.length) return ['Besetzung ungültig'];
    if (!Array.isArray(s.draw) || !Array.isArray(s.discard) || !s.discard.length) return ['Stapel ungültig'];
    if (!isInt(s.cur) || s.cur < 0 || s.cur >= s.seats.length || !isInt(s.rng)) return ['Zugzustand ungültig'];
    if (!['play', 'drawn', 'penalty', 'over'].includes(s.phase)) return ['Phase ungültig'];
    const all = allCards(s);
    if (!all.every(isValidId)) return ['Ungültige Karte'];
    if (!sameMultiset(all, piquetDeck())) e.push('Karten nicht eindeutig/vollständig');
    if (s.phase === 'penalty' && !(isObj(s.pending) && (s.pending.draw === 0 || s.pending.draw === 2))) e.push('Strafe ungültig');
    if (s.phase === 'drawn' && !s.hands[s.cur].includes(s.drawn)) e.push('Gezogene Karte fehlt');
    if (s.wish !== null && !SUITS.includes(s.wish)) e.push('Wunsch ungültig');
    if (s.phase === 'over' && (!isInt(s.winner) || s.hands[s.winner].length !== 0)) e.push('Ende ungültig');
  } catch (err) { e.push(String(err.message || err)); }
  return e;
}

// Sicht eines Platzes: eigene Hand + öffentliche Informationen. Bots erhalten nur diese Sicht.
export function view(s, seat) {
  return {
    seat, cur: s.cur, phase: s.phase, top: top(s), wish: s.wish, pending: s.pending,
    hand: s.hands[seat].slice(), drawn: s.cur === seat ? s.drawn : null,
    counts: s.hands.map((h) => h.length), drawCount: s.draw.length, discardCount: s.discard.length,
    legal: s.cur === seat ? legalActions(s) : [],
  };
}

// Einfacher, nachvollziehbarer Bot: Strafe annehmen; sonst passende Nicht-Buben (häufigste Farbe zuerst,
// Sonderkarten 7/8 bevorzugt, wenn der Nächste wenige Karten hat), Bube zuletzt; sonst ziehen.
export function bot(v) {
  const L = v.legal;
  if (!L.length) return null;
  if (v.phase === 'penalty') return L[0];
  const plays = L.filter((a) => a.t === 'play');
  if (plays.length) {
    const suitCount = {};
    for (const c of v.hand) { const x = card(c); if (x.rank !== JACK) suitCount[x.suit] = (suitCount[x.suit] || 0) + 1; }
    const nextCount = v.counts[(v.seat + 1) % v.counts.length];
    const scoreOf = (a) => {
      const c = card(a.card);
      if (c.rank === JACK) return -10 + (suitCount[a.wish] || 0);
      let sc = (suitCount[c.suit] || 0) * 2;
      if ((c.rank === 7 || c.rank === 8) && nextCount <= 2) sc += 10;
      return sc;
    };
    return plays.map((a) => [scoreOf(a), a]).sort((x, y) => y[0] - x[0])[0][1];
  }
  return L.find((a) => a.t === 'draw') || L.find((a) => a.t === 'pass');
}
