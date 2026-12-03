// Gemeinsamer Solo-Tisch für Klondike, Spider und FreeCell. Die UI fragt die Engine nach legalen Zügen
// und erfindet keine eigenen Regeln.
import * as K from '../engine/klondike.js';
import * as SP from '../engine/spider.js';
import * as FC from '../engine/freecell.js';
import { SUITS, SUIT_SYM, SUIT_NAME, label as labelOf } from '../core/cards.js';
import { face, back, slot } from './dom.js';

export const ENGINES = { klondike: K, spider: SP, freecell: FC };
const COLS = { klondike: 7, spider: 10, freecell: 8 };

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const normFrom = (game, f) => (game === 'spider' ? { k: 'tab', col: f.col, idx: f.idx } : f);
const normTo = (game, t) => (game === 'spider' ? { k: 'tab', col: t.col } : t);

export function movesFrom(game, state, src) {
  return ENGINES[game].legalActions(state).filter((a) => a.t === 'move' && same(normFrom(game, a.from), src));
}
function targetsOf(game, moves) { return moves.map((a) => normTo(game, a.to)); }

// FreeCell speichert offene Karten als IDs, Klondike/Spider als {id, up}.
const viewCol = (game, col) => (game === 'freecell' ? col.map((id) => ({ id, up: true })) : col);

export function geom(game) {
  const cols = COLS[game];
  const W = Math.min(window.innerWidth || 375, 900);
  const gap = cols >= 10 ? 3 : 5, pad = 6;
  const cw = Math.max(26, Math.floor(Math.min((W - pad * 2 - gap * (cols - 1)) / cols, 92)));
  const ch = Math.round(cw * 1.42);
  const H = (window.innerHeight || 700) - ch - 160; // Kopf, obere Reihe, Werkzeugleiste
  return { cols, cw, ch, gap, pad, H: Math.max(H, ch * 2) };
}

function columnHTML(game, col, ci, g, ui) {
  const n = col.length;
  let dOff = Math.max(g.ch * 0.11, 5), uOff = Math.max(g.ch * 0.30, 15);
  const nDown = col.filter((x) => !x.up).length, nUp = n - nDown;
  const need = nDown * dOff + Math.max(nUp - 1, 0) * uOff + g.ch;
  if (need > g.H && n > 1) {
    const f = Math.max((g.H - g.ch) / (nDown * dOff + Math.max(nUp - 1, 0) * uOff), 0.45);
    dOff *= f; uOff *= f;
  }
  const sel = ui.sel && ui.sel.k === 'tab' && ui.sel.col === ci ? ui.sel.idx : -1;
  const isTarget = ui.targets.some((t) => t.k === 'tab' && t.col === ci);
  const hintSrc = ui.hint && ui.hint.from && ui.hint.from.k === 'tab' && ui.hint.from.col === ci ? ui.hint.from.idx : -1;
  const hintTgt = ui.hint && ui.hint.to && ui.hint.to.k === 'tab' && ui.hint.to.col === ci;
  let y = 0, html = '';
  if (!n) html = slot({ cls: (isTarget ? 'target ' : '') + (hintTgt ? 'hint' : ''), attrs: `data-k="tab" data-col="${ci}" data-idx="-1"`, aria: `leere Spalte ${ci + 1}`, text: game === 'klondike' ? 'K' : '' });
  col.forEach((x, idx) => {
    const top = idx === n - 1;
    const cls = [idx >= sel && sel >= 0 ? 'sel' : '', top && isTarget ? 'target' : '', hintSrc >= 0 && idx >= hintSrc ? 'hint' : '', top && hintTgt ? 'hint' : ''].join(' ');
    const step = x.up ? uOff : dOff;
    // Tipp- und Vorlesefläche = sichtbarer Streifen der Karte; die Karte selbst ragt darunter.
    const h = top ? g.ch : Math.max(Math.round(step), 4);
    // Eindeutige Beschriftung (auch bei doppelten Karten in Spider): Karte, Spalte, Position.
    const lab = (x.up ? labelOf(x.id) : 'verdeckte Karte') + `, Spalte ${ci + 1}, Karte ${idx + 1}`;
    html += `<div class="strip" role="${x.up ? 'button' : 'img'}" ${x.up ? 'tabindex="0"' : ''} aria-label="${lab}" data-k="tab" data-col="${ci}" data-idx="${idx}" style="top:${Math.round(y)}px;height:${h}px">` +
      (x.up ? face(x.id, { cls, attrs: 'aria-hidden="true"' }) : back({ cls, attrs: 'aria-hidden="true"' })) + '</div>';
    y += step;
  });
  const height = Math.round((n ? y - (col[n - 1].up ? uOff : dOff) : 0) + g.ch);
  return `<div class="col" style="height:${height}px">${html}</div>`;
}

function foundSlot(state, s, ui) {
  const f = state.found[s];
  const isT = ui.targets.some((t) => t.k === 'found' && t.s === s);
  const hint = ui.hint && ui.hint.to && ui.hint.to.k === 'found' && ui.hint.to.s === s;
  const selF = ui.sel && ui.sel.k === 'found' && ui.sel.s === s;
  const cls = `${isT ? 'target' : ''} ${hint ? 'hint' : ''} ${selF ? 'sel' : ''}`;
  const attrs = `data-k="found" data-s="${s}"`;
  return f.length ? face(f[f.length - 1], { cls, attrs, button: true, aria: `Ablagestapel ${SUIT_NAME[s]}, oben ${labelOf(f[f.length - 1])}` })
    : slot({ cls: cls + ' fslot', attrs, text: SUIT_SYM[s], aria: `leerer Ablagestapel ${SUIT_NAME[s]}` });
}

export function render(game, state, ui) {
  const g = geom(game);
  const style = `--cw:${g.cw}px;--ch:${g.ch}px;--gap:${g.gap}px;--cols:${g.cols}`;
  let top = '';
  if (game === 'klondike') {
    const hintStock = ui.hint && (ui.hint.t === 'draw' || ui.hint.t === 'recycle');
    const stock = state.stock.length
      ? back({ cls: hintStock ? 'hint' : '', attrs: 'data-k="stock"', button: true, aria: `Talon, ${state.stock.length} Karten. Antippen zum Ziehen` })
      : slot({ cls: hintStock ? 'hint' : '', attrs: 'data-k="stock"', text: state.waste.length ? '↻' : '', aria: state.waste.length ? 'Talon leer. Antippen für neuen Umlauf' : 'Talon leer' });
    const w = state.waste;
    const selW = ui.sel && ui.sel.k === 'waste';
    const hintW = ui.hint && ui.hint.from && ui.hint.from.k === 'waste';
    const waste = w.length ? face(w[w.length - 1], { cls: `${selW ? 'sel' : ''} ${hintW ? 'hint' : ''}`, attrs: 'data-k="waste"', button: true }) : slot({ button: false, aria: 'Abwurf leer' });
    top = `${stock}${waste}<div class="card spacer"></div>${SUITS.map((s) => foundSlot(state, s, ui)).join('')}`;
  } else if (game === 'freecell') {
    const cells = state.cells.map((cid, i) => {
      const isT = ui.targets.some((t) => t.k === 'cell') && cid === null;
      const hintT = ui.hint && ui.hint.to && ui.hint.to.k === 'cell' && cid === null && i === state.cells.indexOf(null);
      const selC = ui.sel && ui.sel.k === 'cell' && ui.sel.i === i;
      const hintS = ui.hint && ui.hint.from && ui.hint.from.k === 'cell' && ui.hint.from.i === i;
      const attrs = `data-k="cell" data-i="${i}"`;
      return cid ? face(cid, { cls: `${selC ? 'sel' : ''} ${hintS ? 'hint' : ''}`, attrs, button: true, aria: `Freie Zelle ${i + 1}: ${labelOf(cid)}` })
        : slot({ cls: `${isT ? 'target' : ''} ${hintT ? 'hint' : ''} cell`, attrs, aria: `freie Zelle ${i + 1}, leer` });
    }).join('');
    top = cells + SUITS.map((s) => foundSlot(state, s, ui)).join('');
  } else {
    const deals = state.stock.length / 10;
    const hintStock = ui.hint && ui.hint.t === 'deal';
    const stock = deals ? back({ cls: `${hintStock ? 'hint' : ''} ${SP.canDeal(state) ? '' : 'dim'}`, attrs: 'data-k="stock"', button: true, aria: `Ziehreihen: ${deals}. Antippen zum Austeilen` })
      : slot({ button: false, aria: 'keine Ziehreihen mehr' });
    let doneSlots = '';
    for (let i = 0; i < 8; i++) doneSlots += state.done[i] ? face(state.done[i][0], { cls: 'small-done', aria: `Folge ${i + 1} erledigt` }) : slot({ button: false, cls: 'fslot', text: '', aria: `Folge ${i + 1} offen` });
    top = `${stock}<div class="badge" aria-label="${deals} Ziehreihen übrig">${deals}×</div>${doneSlots}`;
  }
  const cols = state.tab.map((col, ci) => columnHTML(game, viewCol(game, col), ci, g, ui)).join('');
  return `<div class="solo g-${game}" style="${style}"><div class="row top">${top}</div><div class="row tab">${cols}</div></div>`;
}
export function statusLine(game, state) {
  const st = ENGINES[game].status(state);
  if (game === 'spider') return `Züge: ${st.moves} · Folgen: ${st.done}/8`;
  if (game === 'klondike') return `Züge: ${st.moves} · Talon: ${state.stock.length}`;
  return `Züge: ${st.moves} · Freie Zellen: ${state.cells.filter((c) => !c).length}`;
}

// Tipp-Logik. Gibt { action } zurück oder { sel, targets, msg }.
export function tap(game, state, ui, el) {
  const E = ENGINES[game];
  const k = el.dataset.k;
  if (k === 'stock') {
    const L = E.legalActions(state);
    const a = L.find((x) => x.t === 'draw' || x.t === 'recycle' || x.t === 'deal');
    if (a) return { action: a };
    if (game === 'spider' && state.stock.length) return { msg: 'Austeilen erst, wenn keine Spalte leer ist.' };
    return { msg: 'Kein Talon mehr.' };
  }
  let src = null, tgt = null;
  if (k === 'tab') {
    const col = +el.dataset.col, idx = +el.dataset.idx;
    tgt = { k: 'tab', col };
    if (idx >= 0 && viewCol(game, state.tab[col])[idx].up) src = { k: 'tab', col, idx };
  } else if (k === 'waste') src = { k: 'waste' };
  else if (k === 'found') { tgt = { k: 'found', s: el.dataset.s }; if (game === 'klondike' && state.found[el.dataset.s].length) src = { k: 'found', s: el.dataset.s }; }
  else if (k === 'cell') { const i = +el.dataset.i; tgt = { k: 'cell', i }; if (state.cells[i]) src = { k: 'cell', i }; }

  if (ui.sel) {
    if (src && same(src, ui.sel)) {
      // erneut angetippt: automatisch bestes Ziel
      const ms = movesFrom(game, state, ui.sel);
      const pri = (a) => { const t = normTo(game, a.to); if (t.k === 'found') return 4; if (t.k === 'tab') return state.tab[t.col].length ? 3 : 2; return 1; };
      const best = ms.sort((x, y) => pri(y) - pri(x))[0];
      return best ? { action: best } : { sel: null, targets: [], msg: 'Für diese Karte gibt es keinen Zug.' };
    }
    if (tgt) {
      const ms = movesFrom(game, state, ui.sel);
      const m = ms.find((a) => { const t = normTo(game, a.to); return t.k === tgt.k && (t.k === 'tab' ? t.col === tgt.col : t.k === 'found' ? t.s === tgt.s : true); });
      if (m) {
        if (tgt.k === 'cell') return { action: { ...m, to: { k: 'cell', i: tgt.i } } };
        return { action: m };
      }
    }
  }
  if (src) {
    const ms = movesFrom(game, state, src);
    if (ms.length) return { sel: src, targets: targetsOf(game, ms), msg: '' };
    return { sel: null, targets: [], msg: ui.sel ? 'Dieser Zug ist nicht erlaubt.' : 'Für diese Karte gibt es gerade keinen Zug.' };
  }
  return { sel: null, targets: [], msg: ui.sel ? 'Dieser Zug ist nicht erlaubt.' : '' };
}

export function describeHint(game, a) {
  if (!a) return game === 'klondike' ? 'Kein sinnvoller Zug gefunden. Du kannst neu beginnen oder aufgeben.' : 'Kein sinnvoller Zug gefunden.';
  if (a.t === 'draw') return 'Hinweis: Eine Karte vom Talon ziehen.';
  if (a.t === 'recycle') return 'Hinweis: Talon neu umlaufen lassen.';
  if (a.t === 'deal') return 'Hinweis: Neue Reihe austeilen.';
  return 'Hinweis: Markierte Karte auf das markierte Ziel legen.';
}
export function hintMarks(game, a) {
  if (!a || a.t !== 'move') return a;
  return { t: 'move', from: normFrom(game, a.from), to: normTo(game, a.to) };
}
