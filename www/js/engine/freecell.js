// FreeCell – Regeln siehe RULES.md, Abschnitt C.
import { card, standardDeck, sameMultiset, SUITS, isValidId } from '../core/cards.js';
import { shuffle } from '../core/rng.js';
import { clone, assertLegal, isObj, isInt, IllegalMove } from './common.js';

export const id = 'freecell';

export function newGame({ seed = 1, deck } = {}) {
  const order = deck ? deck.slice() : shuffle(standardDeck(), seed).arr;
  const tab = Array.from({ length: 8 }, () => []);
  order.forEach((cid, i) => tab[i % 8].push(cid));
  return { game: id, v: 1, seed, tab, cells: [null, null, null, null], found: { S: [], H: [], D: [], C: [] }, moves: 0, resigned: false };
}

const top = (a) => a[a.length - 1];
const canStackOn = (m, t) => { const a = card(m), b = card(t); return a.red !== b.red && a.rank === b.rank - 1; };
const canFound = (s, cid) => s.found[card(cid).suit].length === card(cid).rank - 1;

function seqValid(cards) {
  for (let i = 1; i < cards.length; i++) if (!canStackOn(cards[i], cards[i - 1])) return false;
  return cards.length > 0;
}
export function capacity(s, targetCol) {
  const free = s.cells.filter((c) => c === null).length;
  const empty = s.tab.filter((c, i) => c.length === 0 && i !== targetCol).length;
  return (free + 1) * 2 ** empty;
}

export function legalActions(state) {
  if (isOver(state)) return [];
  const acts = [];
  const freeCell = state.cells.indexOf(null);
  // aus Zellen
  state.cells.forEach((cid, i) => {
    if (!cid) return;
    const from = { k: 'cell', i };
    if (canFound(state, cid)) acts.push({ t: 'move', from, to: { k: 'found', s: card(cid).suit } });
    state.tab.forEach((col, ti) => {
      if (col.length === 0 || canStackOn(cid, top(col))) acts.push({ t: 'move', from, to: { k: 'tab', col: ti } });
    });
  });
  // aus Spalten
  state.tab.forEach((col, ci) => {
    if (!col.length) return;
    const t = top(col);
    if (canFound(state, t)) acts.push({ t: 'move', from: { k: 'tab', col: ci, idx: col.length - 1 }, to: { k: 'found', s: card(t).suit } });
    if (freeCell >= 0) acts.push({ t: 'move', from: { k: 'tab', col: ci, idx: col.length - 1 }, to: { k: 'cell', i: freeCell } });
    for (let idx = col.length - 1; idx >= 0; idx--) {
      const seq = col.slice(idx);
      if (!seqValid(seq)) break;
      state.tab.forEach((tcol, ti) => {
        if (ti === ci) return;
        if (seq.length > capacity(state, ti)) return;
        if (tcol.length === 0 || canStackOn(seq[0], top(tcol))) {
          acts.push({ t: 'move', from: { k: 'tab', col: ci, idx }, to: { k: 'tab', col: ti } });
        }
      });
    }
  });
  return acts;
}

export function apply(state, action) {
  if (action.t === 'resign') { const s = clone(state); s.resigned = true; return s; }
  // Zellen-Ziel: die angetippte Zelle muss frei sein; legal ist der Zug genau dann, wenn er in die erste freie Zelle legal wäre.
  const a = action;
  if (a.t === 'move' && a.to && a.to.k === 'cell') {
    if (!isInt(a.to.i) || a.to.i < 0 || a.to.i > 3 || state.cells[a.to.i] !== null) throw new IllegalMove();
    assertLegal(legalActions(state), { ...a, to: { k: 'cell', i: state.cells.indexOf(null) } });
  } else assertLegal(legalActions(state), a);
  const s = clone(state);
  s.moves++;
  let moving;
  if (a.from.k === 'cell') { moving = [s.cells[a.from.i]]; s.cells[a.from.i] = null; }
  else moving = s.tab[a.from.col].splice(a.from.idx);
  if (a.to.k === 'found') s.found[a.to.s].push(moving[0]);
  else if (a.to.k === 'cell') s.cells[a.to.i] = moving[0];
  else s.tab[a.to.col].push(...moving);
  return s;
}

export const isWon = (s) => SUITS.every((x) => s.found[x].length === 13);
export const isOver = (s) => isWon(s) || !!s.resigned;
export const status = (s) => ({ over: isOver(s), won: isWon(s), moves: s.moves });
export const allCards = (s) => [...s.cells.filter(Boolean), ...SUITS.flatMap((x) => s.found[x]), ...s.tab.flat()];

export function validate(s) {
  const e = [];
  try {
    if (!isObj(s) || s.game !== id || s.v !== 1) return ['Falsches Spiel oder Version'];
    if (!Array.isArray(s.tab) || s.tab.length !== 8 || !Array.isArray(s.cells) || s.cells.length !== 4 || !isObj(s.found) || !isInt(s.moves)) return ['Struktur ungültig'];
    const all = allCards(s);
    if (!all.every(isValidId)) return ['Ungültige Karte'];
    if (!sameMultiset(all, standardDeck())) e.push('Karten nicht eindeutig/vollständig');
    for (const x of SUITS) s.found[x].forEach((cid, i) => { const c = card(cid); if (c.suit !== x || c.rank !== i + 1) e.push('Ablagestapel ungültig'); });
  } catch (err) { e.push(String(err.message || err)); }
  return e;
}

export function hint(state) {
  const acts = legalActions(state);
  const score = (a) => {
    if (a.to.k === 'found') return 100;
    if (a.from.k === 'cell' && a.to.k === 'tab' && state.tab[a.to.col].length) return 70;
    if (a.from.k === 'tab' && a.to.k === 'tab') {
      const col = state.tab[a.from.col];
      if (state.tab[a.to.col].length === 0) return 10;
      if (a.from.idx > 0 && canStackOn(col[a.from.idx], col[a.from.idx - 1])) return -1; // zerreißt eine Folge
      return 60;
    }
    if (a.to.k === 'cell') return 5;
    return 0;
  };
  const best = acts.map((a) => [score(a), a]).filter(([x]) => x >= 0).sort((x, y) => y[0] - x[0])[0];
  return best ? best[1] : null;
}
