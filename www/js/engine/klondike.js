// Klondike – Regeln siehe RULES.md, Abschnitt A.
import { card, standardDeck, sameMultiset, SUITS, isValidId } from '../core/cards.js';
import { shuffle } from '../core/rng.js';
import { clone, assertLegal, isObj, isInt } from './common.js';

export const id = 'klondike';

export function newGame({ seed = 1, deck } = {}) {
  const order = deck ? deck.slice() : shuffle(standardDeck(), seed).arr;
  const tab = [];
  let p = 0;
  for (let c = 0; c < 7; c++) {
    const col = [];
    for (let i = 0; i <= c; i++) col.push({ id: order[p++], up: i === c });
    tab.push(col);
  }
  return { game: id, v: 1, seed, tab, stock: order.slice(p).reverse(), waste: [], found: { S: [], H: [], D: [], C: [] }, moves: 0, resigned: false };
}

const top = (a) => a[a.length - 1];

function canStackOn(movingId, targetId) {
  const m = card(movingId), t = card(targetId);
  return m.red !== t.red && m.rank === t.rank - 1;
}
function canFound(state, cid) {
  const c = card(cid), f = state.found[c.suit];
  return f.length === c.rank - 1;
}
function runValid(cards) {
  for (let i = 1; i < cards.length; i++) {
    if (!cards[i].up || !canStackOn(cards[i].id, cards[i - 1].id)) return false;
  }
  return cards.length > 0 && cards[0].up;
}

export function legalActions(state) {
  if (isOver(state)) return [];
  const acts = [];
  if (state.stock.length) acts.push({ t: 'draw' });
  else if (state.waste.length) acts.push({ t: 'recycle' });
  // Quellen sammeln: [from, firstCardId, count]
  const sources = [];
  if (state.waste.length) sources.push([{ k: 'waste' }, top(state.waste), 1]);
  for (const s of SUITS) if (state.found[s].length) sources.push([{ k: 'found', s }, top(state.found[s]), 1]);
  state.tab.forEach((col, ci) => {
    for (let idx = 0; idx < col.length; idx++) {
      if (col[idx].up && runValid(col.slice(idx))) sources.push([{ k: 'tab', col: ci, idx }, col[idx].id, col.length - idx]);
    }
  });
  for (const [from, cid, n] of sources) {
    if (n === 1 && from.k !== 'found' && canFound(state, cid)) acts.push({ t: 'move', from, to: { k: 'found', s: card(cid).suit } });
    state.tab.forEach((col, ti) => {
      if (from.k === 'tab' && from.col === ti) return;
      if (col.length === 0) { if (card(cid).rank === 13) acts.push({ t: 'move', from, to: { k: 'tab', col: ti } }); }
      else if (top(col).up && canStackOn(cid, top(col).id)) acts.push({ t: 'move', from, to: { k: 'tab', col: ti } });
    });
  }
  return acts;
}

export function apply(state, action) {
  if (action.t === 'resign') { const s = clone(state); s.resigned = true; return s; }
  assertLegal(legalActions(state), action);
  const s = clone(state);
  s.moves++;
  if (action.t === 'draw') { s.waste.push(s.stock.pop()); return s; }
  if (action.t === 'recycle') { s.stock = s.waste.reverse(); s.waste = []; return s; }
  const { from, to } = action;
  let moving;
  if (from.k === 'waste') moving = [{ id: s.waste.pop(), up: true }];
  else if (from.k === 'found') moving = [{ id: s.found[from.s].pop(), up: true }];
  else { moving = s.tab[from.col].splice(from.idx); }
  if (to.k === 'found') s.found[to.s].push(moving[0].id);
  else s.tab[to.col].push(...moving);
  if (from.k === 'tab') { const col = s.tab[from.col]; if (col.length && !top(col).up) top(col).up = true; }
  return s;
}

export const isWon = (s) => SUITS.every((x) => s.found[x].length === 13);
export const isOver = (s) => isWon(s) || !!s.resigned;
export const status = (s) => ({ over: isOver(s), won: isWon(s), moves: s.moves });

export function allCards(s) {
  return [...s.stock, ...s.waste, ...SUITS.flatMap((x) => s.found[x]), ...s.tab.flatMap((c) => c.map((x) => x.id))];
}

export function validate(s) {
  const e = [];
  try {
    if (!isObj(s) || s.game !== id || s.v !== 1) return ['Falsches Spiel oder Version'];
    if (!Array.isArray(s.tab) || s.tab.length !== 7) e.push('Tableau ungültig');
    if (!Array.isArray(s.stock) || !Array.isArray(s.waste) || !isObj(s.found)) e.push('Stapel ungültig');
    if (!isInt(s.moves)) e.push('Zugzähler ungültig');
    if (e.length) return e;
    const all = allCards(s);
    if (!all.every(isValidId)) return ['Ungültige Karte'];
    if (!sameMultiset(all, standardDeck())) e.push('Karten nicht eindeutig/vollständig');
    for (const x of SUITS) s.found[x].forEach((cid, i) => { const c = card(cid); if (c.suit !== x || c.rank !== i + 1) e.push('Ablagestapel ungültig'); });
    for (const col of s.tab) {
      if (col.length && !col[col.length - 1].up) e.push('Oberste Spaltenkarte verdeckt');
      const firstUp = col.findIndex((c) => c.up);
      if (firstUp >= 0 && !runValid(col.slice(firstUp))) e.push('Spaltenfolge ungültig');
    }
  } catch (err) { e.push(String(err.message || err)); }
  return e;
}

// Hinweis: bevorzugt sinnvolle legale Züge.
export function hint(state) {
  const acts = legalActions(state);
  const score = (a) => {
    if (a.t === 'draw' || a.t === 'recycle') return 1;
    if (a.from.k === 'found') return -1;
    if (a.to.k === 'found') return 100;
    if (a.from.k === 'tab') {
      const col = state.tab[a.from.col];
      if (a.from.idx > 0 && !col[a.from.idx - 1].up) return 80; // deckt eine Karte auf
      if (a.from.idx === 0) return state.tab[a.to.col].length === 0 ? -1 : 60; // König nicht von leer auf leer
      return -1; // reines Umschichten
    }
    return 50; // Abwurf auf Spalte
  };
  const best = acts.map((a) => [score(a), a]).filter(([sc]) => sc >= 0).sort((x, y) => y[0] - x[0])[0];
  return best ? best[1] : null;
}
