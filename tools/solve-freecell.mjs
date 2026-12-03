// Einfacher FreeCell-Löser (Bestensuche) für reproduzierbare Ende-zu-Ende-Tests der Oberfläche.
// Nutzt ausschließlich die Regel-Engine (legalActions/apply) – keine eigenen Regeln.
import * as FC from '../www/js/engine/freecell.js';
import { card, label } from '../www/js/core/cards.js';

const keyOf = (s) => [...s.tab.map((c) => c.join(',')).sort(), [...s.cells].map((c) => c || '-').sort().join(','), ['S', 'H', 'D', 'C'].map((x) => s.found[x].length).join('')].join('|');

function h(s) {
  let found = 0;
  for (const x of ['S', 'H', 'D', 'C']) found += s.found[x].length;
  let blocked = 0;
  for (const col of s.tab) {
    let minRank = 99;
    for (const cid of col) { const r = card(cid).rank; if (r > minRank) blocked++; minRank = Math.min(minRank, r); }
  }
  const usedCells = s.cells.filter(Boolean).length;
  return (52 - found) * 3 + blocked * 2 + usedCells;
}

class Heap { constructor() { this.a = []; } push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a; const t = a[0]; const l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const L = 2 * i + 1, R = L + 1; let m = i; if (L < a.length && a[L].f < a[m].f) m = L; if (R < a.length && a[R].f < a[m].f) m = R; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return t; }
  get size() { return this.a.length; } }

export function solve(start, { maxNodes = 400000 } = {}) {
  const seen = new Set([keyOf(start)]);
  const open = new Heap();
  open.push({ f: h(start), s: start, path: [] });
  let n = 0;
  while (open.size && n < maxNodes) {
    const { s, path } = open.pop(); n++;
    if (FC.isWon(s)) return { path, nodes: n };
    for (const a of FC.legalActions(s)) {
      // Leere Zielspalte nur mit Teilfolge sinnvoll; ganze Spalte in leere Spalte überspringen
      if (a.from.k === 'tab' && a.to.k === 'tab' && a.from.idx === 0 && s.tab[a.to.col].length === 0) continue;
      const t = FC.apply(s, a);
      const k = keyOf(t);
      if (seen.has(k)) continue;
      seen.add(k);
      open.push({ f: h(t) + (path.length + 1) * 0.05, s: t, path: [...path, a] });
    }
  }
  return { path: null, nodes: n };
}

// Wandelt einen Zug in Antipp-Ziele (Barrierefreiheits-Beschriftungen der Oberfläche) um.
export function tapsFor(s, a) {
  const SN = { S: 'Pik', H: 'Herz', D: 'Karo', C: 'Kreuz' };
  let src;
  if (a.from.k === 'cell') src = `Freie Zelle ${a.from.i + 1}: ${label(s.cells[a.from.i])}`;
  else src = `${label(s.tab[a.from.col][a.from.idx])}, Spalte ${a.from.col + 1}, Karte ${a.from.idx + 1}`;
  let dst;
  if (a.to.k === 'found') { const f = s.found[a.to.s]; dst = f.length ? `Ablagestapel ${SN[a.to.s]}, oben ${label(f[f.length - 1])}` : `leerer Ablagestapel ${SN[a.to.s]}`; }
  else if (a.to.k === 'cell') dst = `freie Zelle ${a.to.i + 1}, leer`;
  else { const col = s.tab[a.to.col]; dst = col.length ? `${label(col[col.length - 1])}, Spalte ${a.to.col + 1}, Karte ${col.length}` : `leere Spalte ${a.to.col + 1}`; }
  return [src, dst];
}

if (process.argv[1] && process.argv[1].endsWith('solve-freecell.mjs')) {
  const seed = +process.argv[2] || 1;
  const s0 = FC.newGame({ seed });
  const t0 = Date.now();
  const r = solve(s0);
  if (!r.path) { console.log(`seed ${seed}: keine Lösung (${r.nodes} Knoten)`); process.exit(1); }
  let s = s0;
  const steps = [];
  for (const a of r.path) { steps.push(tapsFor(s, a)); s = FC.apply(s, a); }
  if (process.argv[3]) (await import('node:fs')).writeFileSync(process.argv[3], JSON.stringify(steps));
  console.log(JSON.stringify({ seed, moves: r.path.length, nodes: r.nodes, ms: Date.now() - t0, won: FC.isWon(s) }));
}
