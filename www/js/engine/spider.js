// Spider (eine Farbe) – Regeln siehe RULES.md, Abschnitt B.
import { card, spiderDeck, sameMultiset, isValidId } from '../core/cards.js';
import { shuffle } from '../core/rng.js';
import { clone, assertLegal, isObj, isInt } from './common.js';

export const id = 'spider';

export function newGame({ seed = 1, deck } = {}) {
  const order = deck ? deck.slice() : shuffle(spiderDeck(), seed).arr;
  const tab = Array.from({ length: 10 }, () => []);
  let p = 0;
  for (let c = 0; c < 10; c++) {
    const n = c < 4 ? 6 : 5;
    for (let i = 0; i < n; i++) tab[c].push({ id: order[p++], up: i === n - 1 });
  }
  const s = { game: id, v: 1, seed, tab, stock: order.slice(p), done: [], moves: 0, resigned: false };
  return s;
}

const top = (a) => a[a.length - 1];
const rank = (x) => card(x.id).rank;

function movableRun(col, idx) {
  if (idx < 0 || idx >= col.length || !col[idx].up) return false;
  for (let i = idx + 1; i < col.length; i++) {
    if (!col[i].up || rank(col[i]) !== rank(col[i - 1]) - 1 || card(col[i].id).suit !== card(col[i - 1].id).suit) return false;
  }
  return true;
}
const tableauCount = (s) => s.tab.reduce((n, c) => n + c.length, 0);
export const canDeal = (s) => s.stock.length >= 10 && (s.tab.every((c) => c.length > 0) || tableauCount(s) < 10);

export function legalActions(state) {
  if (isOver(state)) return [];
  const acts = [];
  if (canDeal(state)) acts.push({ t: 'deal' });
  state.tab.forEach((col, ci) => {
    for (let idx = 0; idx < col.length; idx++) {
      if (!movableRun(col, idx)) continue;
      const r = rank(col[idx]);
      state.tab.forEach((tcol, ti) => {
        if (ti === ci) return;
        if (tcol.length === 0 || (top(tcol).up && rank(top(tcol)) === r + 1)) acts.push({ t: 'move', from: { col: ci, idx }, to: { col: ti } });
      });
    }
  });
  return acts;
}

function removeCompleted(s, ci) {
  const col = s.tab[ci];
  if (col.length < 13) return;
  const start = col.length - 13;
  if (rank(col[start]) !== 13) return;
  if (!movableRun(col, start)) return;
  const run = col.splice(start);
  s.done.push(run.map((x) => x.id));
}
function flipTop(col) { if (col.length && !top(col).up) top(col).up = true; }

export function apply(state, action) {
  if (action.t === 'resign') { const s = clone(state); s.resigned = true; return s; }
  assertLegal(legalActions(state), action);
  const s = clone(state);
  s.moves++;
  if (action.t === 'deal') {
    for (let c = 0; c < 10; c++) s.tab[c].push({ id: s.stock.shift(), up: true });
    for (let c = 0; c < 10; c++) { removeCompleted(s, c); flipTop(s.tab[c]); }
    return s;
  }
  const moving = s.tab[action.from.col].splice(action.from.idx);
  s.tab[action.to.col].push(...moving);
  removeCompleted(s, action.to.col);
  flipTop(s.tab[action.from.col]);
  flipTop(s.tab[action.to.col]);
  return s;
}

export const isWon = (s) => s.done.length === 8;
export const isOver = (s) => isWon(s) || !!s.resigned;
export const status = (s) => ({ over: isOver(s), won: isWon(s), moves: s.moves, done: s.done.length });
export const allCards = (s) => [...s.stock, ...s.done.flat(), ...s.tab.flatMap((c) => c.map((x) => x.id))];

export function validate(s) {
  const e = [];
  try {
    if (!isObj(s) || s.game !== id || s.v !== 1) return ['Falsches Spiel oder Version'];
    if (!Array.isArray(s.tab) || s.tab.length !== 10 || !Array.isArray(s.stock) || !Array.isArray(s.done) || !isInt(s.moves)) return ['Struktur ungültig'];
    const all = allCards(s);
    if (!all.every(isValidId)) return ['Ungültige Karte'];
    if (!sameMultiset(all, spiderDeck())) e.push('Karten nicht eindeutig/vollständig');
    if (s.stock.length % 10 !== 0) e.push('Ziehreihen ungültig');
    for (const col of s.tab) if (col.length && !top(col).up) e.push('Oberste Spaltenkarte verdeckt');
    for (const run of s.done) if (run.length !== 13) e.push('Folge ungültig');
  } catch (err) { e.push(String(err.message || err)); }
  return e;
}

export function hint(state) {
  const acts = legalActions(state);
  let best = null, bestScore = -Infinity;
  for (const a of acts) {
    let sc;
    if (a.t === 'deal') sc = 1;
    else {
      const col = state.tab[a.from.col], tcol = state.tab[a.to.col];
      const empty = tcol.length === 0;
      const reveals = a.from.idx > 0 && !col[a.from.idx - 1].up;
      const breaksRun = a.from.idx > 0 && col[a.from.idx - 1].up && rank(col[a.from.idx - 1]) === rank(col[a.from.idx]) + 1;
      if (breaksRun) sc = -1;
      else if (empty) sc = a.from.idx === 0 ? -1 : (reveals ? 40 : 5);
      else sc = 50 + (reveals ? 30 : 0) + (col.length - a.from.idx);
    }
    if (sc > bestScore) { bestScore = sc; best = a; }
  }
  return bestScore >= 0 ? best : null;
}
