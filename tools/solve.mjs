// Test-Löser (Bestensuche, kennt alle Karten) für Klondike, Spider, FreeCell. Nur für reproduzierbare
// Oberflächentests; nutzt ausschließlich die Regel-Engines. Ausgabe: Antipp-Schritte für tools/droid.mjs bzw. Maestro.
// node tools/solve.mjs <spiel> <seed> [ausgabe.json]
import fs from 'node:fs';
import * as K from '../www/js/engine/klondike.js';
import * as SP from '../www/js/engine/spider.js';
import * as FC from '../www/js/engine/freecell.js';
import { card, label } from '../www/js/core/cards.js';
import { solve as solveFC, tapsFor as tapsFC } from './solve-freecell.mjs';

const SN = { S: 'Pik', H: 'Herz', D: 'Karo', C: 'Kreuz' };
class Heap { constructor() { this.a = []; } push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a; const t = a[0]; const l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const L = 2 * i + 1, R = L + 1; let m = i; if (L < a.length && a[L].f < a[m].f) m = L; if (R < a.length && a[R].f < a[m].f) m = R; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return t; }
  get size() { return this.a.length; } }

function search(E, start, h, key, prune, maxNodes = 300000) {
  const seen = new Set([key(start)]);
  const open = new Heap(); open.push({ f: h(start), s: start, path: [] });
  let n = 0;
  while (open.size && n < maxNodes) {
    const { s, path } = open.pop(); n++;
    if (E.isWon(s)) return { path, nodes: n };
    for (const a of E.legalActions(s)) {
      if (prune && prune(s, a)) continue;
      const t = E.apply(s, a); const k = key(t);
      if (seen.has(k)) continue; seen.add(k);
      open.push({ f: h(t) + (path.length + 1) * 0.02, s: t, path: [...path, a] });
    }
  }
  return { path: null, nodes: n };
}

const kKey = (s) => [s.tab.map((c) => c.map((x) => x.id + (x.up ? '+' : '-')).join(',')).join('|'), s.stock.join(','), s.waste.join(','), 'SHDC'.split('').map((x) => s.found[x].length).join('')].join('#');
function kH(s) {
  let f = 0; for (const x of 'SHDC') f += s.found[x].length;
  let down = 0; for (const c of s.tab) for (const x of c) if (!x.up) down++;
  return (52 - f) * 4 + down * 6 + (s.stock.length + s.waste.length) * 0.5;
}
const kPrune = (s, a) => a.t === 'move' && ((a.from.k === 'found') || (a.from.k === 'tab' && a.from.idx === 0 && s.tab[a.to.col]?.length === 0));

const sKey = (s) => [s.tab.map((c) => c.map((x) => card(x.id).rank + (x.up ? '+' : '-')).join(',')).join('|'), s.stock.length, s.done.length].join('#');
function sH(s) {
  let down = 0, breaks = 0;
  for (const c of s.tab) { for (let i = 0; i < c.length; i++) { if (!c[i].up) down++; else if (i > 0 && c[i - 1].up && card(c[i - 1].id).rank !== card(c[i].id).rank + 1) breaks++; } }
  return (8 - s.done.length) * 60 + down * 8 + breaks * 5 + s.stock.length * 0.3;
}
const sPrune = (s, a) => a.t === 'move' && a.from.idx > 0 && s.tab[a.from.col][a.from.idx - 1].up && card(s.tab[a.from.col][a.from.idx - 1].id).rank === card(s.tab[a.from.col][a.from.idx].id).rank + 1;

// Antipp-Schritte: "Beschriftung" exakt, "^Präfix", "@spalte,index" (Position im Tableau, -1 = unterste/oberste Fläche)
const strip = (id, col, idx) => `${label(id)}, Spalte ${col + 1}, Karte ${idx + 1}`;
const topOf = (s, c) => { const col = s.tab[c]; if (!col.length) return `leere Spalte ${c + 1}`; const x = col[col.length - 1]; return strip(x.id ?? x, c, col.length - 1); };
function kTaps(s, a) {
  if (a.t === 'draw' || a.t === 'recycle') return ['^Talon'];
  const src = a.from.k === 'waste' ? label(s.waste[s.waste.length - 1]) : strip(s.tab[a.from.col][a.from.idx].id, a.from.col, a.from.idx);
  let dst;
  if (a.to.k === 'found') { const f = s.found[a.to.s]; dst = f.length ? `Ablagestapel ${SN[a.to.s]}, oben ${label(f[f.length - 1])}` : `leerer Ablagestapel ${SN[a.to.s]}`; }
  else dst = topOf(s, a.to.col);
  return [src, dst];
}
function sTaps(s, a) {
  if (a.t === 'deal') return ['^Ziehreihen'];
  return [strip(s.tab[a.from.col][a.from.idx].id, a.from.col, a.from.idx), topOf(s, a.to.col)];
}
export { strip, topOf };

const [, , game, seedArg, out] = process.argv;
const seed = +seedArg || 1;
const E = { klondike: K, spider: SP, freecell: FC }[game];
const s0 = E.newGame({ seed });
const t0 = Date.now();
const r = game === 'freecell' ? solveFC(s0) : game === 'klondike' ? search(K, s0, kH, kKey, kPrune) : search(SP, s0, sH, sKey, sPrune, 400000);
if (!r.path) { console.log(JSON.stringify({ game, seed, solved: false, nodes: r.nodes, ms: Date.now() - t0 })); process.exit(1); }
let s = s0; const steps = [];
for (const a of r.path) { steps.push(game === 'freecell' ? tapsFC(s, a) : game === 'klondike' ? kTaps(s, a) : sTaps(s, a)); s = E.apply(s, a); }
if (out) fs.writeFileSync(out, JSON.stringify(steps));
console.log(JSON.stringify({ game, seed, solved: E.isWon(s), moves: r.path.length, nodes: r.nodes, ms: Date.now() - t0 }));
