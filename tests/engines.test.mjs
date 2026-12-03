import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../www/js/engine/klondike.js';
import * as SP from '../www/js/engine/spider.js';
import * as FC from '../www/js/engine/freecell.js';
import * as MM from '../www/js/engine/maumau.js';
import * as SW from '../www/js/engine/schwimmen.js';
import { piquetDeck, standardDeck } from '../www/js/core/cards.js';
import { next } from '../www/js/core/rng.js';

const throwsIllegal = (fn) => assert.throws(fn, /nicht erlaubt/);
const seats = (kinds) => kinds.map((k, i) => ({ kind: k, name: (k === 'bot' ? 'Bot ' : 'Mensch ') + (i + 1) }));

function rngPicker(seed) { let s = seed >>> 0; return (n) => { const r = next(s); s = r.state; return Math.floor(r.value * n); }; }

// ---------- Klondike ----------
test('Klondike: Aufbau eindeutig und vollständig', () => {
  const s = K.newGame({ seed: 7 });
  assert.deepEqual(K.validate(s), []);
  assert.equal(s.stock.length, 24);
  assert.deepEqual(s.tab.map((c) => c.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(s.tab.every((c) => c.filter((x) => x.up).length === 1));
});

test('Klondike: Talon ziehen und unbegrenzte Umläufe', () => {
  let s = K.newGame({ seed: 3 });
  const orig = s.stock.slice();
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 24; i++) s = K.apply(s, { t: 'draw' });
    assert.equal(s.stock.length, 0); assert.equal(s.waste.length, 24);
    throwsIllegal(() => K.apply(s, { t: 'draw' }));
    s = K.apply(s, { t: 'recycle' });
    assert.deepEqual(s.stock, orig, 'Reihenfolge nach Umlauf erhalten');
  }
  assert.deepEqual(K.validate(s), []);
});

test('Klondike: illegale Züge abgelehnt, nur König in leere Spalte', () => {
  const s = K.newGame({ seed: 11 });
  s.tab[0] = [];
  s.waste.push(s.stock.pop());
  const w = s.waste[s.waste.length - 1];
  const isKing = w.endsWith('13');
  if (!isKing) throwsIllegal(() => K.apply(s, { t: 'move', from: { k: 'waste' }, to: { k: 'tab', col: 0 } }));
  throwsIllegal(() => K.apply(s, { t: 'move', from: { k: 'tab', col: 3, idx: 0 }, to: { k: 'found', s: 'H' } }));
});

test('Klondike: Sieg erst mit allen 52 Karten, Aufdecken automatisch', () => {
  const s = K.newGame({ seed: 1 });
  s.stock = []; s.waste = [];
  for (const x of ['S', 'H', 'D', 'C']) s.found[x] = Array.from({ length: 12 }, (_, i) => x + (i + 1));
  s.tab = [[{ id: 'S13', up: false }, { id: 'H13', up: true }], [{ id: 'D13', up: true }], [{ id: 'C13', up: true }], [], [], [], []];
  assert.deepEqual(K.validate(s), []);
  let t = K.apply(s, { t: 'move', from: { k: 'tab', col: 0, idx: 1 }, to: { k: 'found', s: 'H' } });
  assert.equal(t.tab[0][0].up, true, 'verdeckte Karte aufgedeckt');
  assert.equal(K.status(t).won, false);
  t = K.apply(t, { t: 'move', from: { k: 'tab', col: 1, idx: 0 }, to: { k: 'found', s: 'D' } });
  t = K.apply(t, { t: 'move', from: { k: 'tab', col: 2, idx: 0 }, to: { k: 'found', s: 'C' } });
  assert.equal(K.status(t).won, false);
  t = K.apply(t, { t: 'move', from: { k: 'tab', col: 0, idx: 0 }, to: { k: 'found', s: 'S' } });
  assert.equal(K.status(t).won, true);
  assert.deepEqual(K.legalActions(t), []);
});

// ---------- Spider ----------
test('Spider: Aufbau 54 + 50, Austeilen mit leerer Spalte verboten', () => {
  let s = SP.newGame({ seed: 5 });
  assert.deepEqual(SP.validate(s), []);
  assert.equal(s.stock.length, 50);
  assert.deepEqual(s.tab.map((c) => c.length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
  const empty = structuredClone(s);
  empty.stock.push(...empty.tab[9].map((x) => x.id).slice(0, 0));
  // Spalte 9 leeren: Karten in Spalte 0 verschieben (Teststand)
  empty.tab[0].push(...empty.tab[9].map((x) => ({ ...x, up: false })));
  empty.tab[0][empty.tab[0].length - 1].up = true;
  empty.tab[9] = [];
  assert.equal(SP.canDeal(empty), false);
  throwsIllegal(() => SP.apply(empty, { t: 'deal' }));
  s = SP.apply(s, { t: 'deal' });
  assert.equal(s.stock.length, 40);
  assert.deepEqual(SP.validate(s), []);
});

test('Spider: komplette Folge wird nach Zug entfernt, Sieg nach 8 Folgen', () => {
  const s = SP.newGame({ seed: 9 });
  // Teststand: 7 Folgen erledigt, Spalte 0 hat K..2, Spalte 1 hat A, Rest leer, Stapel leer
  const runs = Array.from({ length: 7 }, (_, d) => Array.from({ length: 13 }, (_, i) => `S${13 - i}_${d}`));
  s.done = runs; s.stock = [];
  s.tab = Array.from({ length: 10 }, () => []);
  s.tab[0] = Array.from({ length: 12 }, (_, i) => ({ id: `S${13 - i}_7`, up: true }));
  s.tab[1] = [{ id: 'S1_7', up: true }];
  assert.deepEqual(SP.validate(s), []);
  const t = SP.apply(s, { t: 'move', from: { col: 1, idx: 0 }, to: { col: 0 } });
  assert.equal(t.done.length, 8);
  assert.equal(t.tab[0].length, 0);
  assert.equal(SP.status(t).won, true);
});

test('Spider: Ziehreihe vervollständigt Folge -> automatisch entfernt', () => {
  const s = SP.newGame({ seed: 2 });
  // Teststand: Spalte 0 = K..2 offen, Ziehreihe legt A auf Spalte 0
  const used = new Set();
  const col0 = Array.from({ length: 12 }, (_, i) => `S${13 - i}_0`); col0.forEach((c) => used.add(c));
  const rest = SP.newGame({ seed: 2 }).tab.flatMap((c) => c.map((x) => x.id)).concat(s.stock).filter((c) => !used.has(c) && c !== 'S1_0');
  const stockRow = ['S1_0', ...rest.splice(0, 9)];
  s.tab = Array.from({ length: 10 }, (_, i) => (i === 0 ? col0.map((id) => ({ id, up: true })) : []));
  for (let i = 1; i < 10; i++) s.tab[i] = [{ id: rest.shift(), up: true }];
  s.stock = [...stockRow, ...rest.splice(0, 10)];
  s.done = [];
  // restliche Karten als verdeckte Karten unter Spalte 1 legen
  s.tab[1] = [...rest.map((id) => ({ id, up: false })), ...s.tab[1]];
  assert.deepEqual(SP.validate(s), []);
  const t = SP.apply(s, { t: 'deal' });
  assert.equal(t.done.length, 1);
  assert.equal(t.tab[0].length, 0);
  assert.deepEqual(SP.validate(t), []);
});

test('Spider: Ausnahme – Austeilen bei < 10 Tableaukarten trotz leerer Spalte', () => {
  const s = SP.newGame({ seed: 4 });
  const all = SP.allCards(s);
  s.done = []; s.tab = Array.from({ length: 10 }, () => []);
  // 5 Folgen erledigt (65), 30 im Stapel, 9 im Tableau
  const deck = all.slice();
  const runs = []; for (let d = 0; d < 5; d++) runs.push(Array.from({ length: 13 }, (_, i) => `S${13 - i}_${d}`));
  const used = new Set(runs.flat());
  const rest = deck.filter((c) => !used.has(c));
  s.done = runs; s.stock = rest.slice(0, 30);
  rest.slice(30).forEach((id, i) => s.tab[i].push({ id, up: true }));
  assert.equal(rest.slice(30).length, 9);
  assert.deepEqual(SP.validate(s), []);
  assert.equal(SP.canDeal(s), true);
});

// ---------- FreeCell ----------
test('FreeCell: Aufbau 52 offen, 8 Spalten', () => {
  const s = FC.newGame({ seed: 1 });
  assert.deepEqual(FC.validate(s), []);
  assert.deepEqual(s.tab.map((c) => c.length), [7, 7, 7, 7, 6, 6, 6, 6]);
});

test('FreeCell: Mehrkartenzug, leere Zielspalte zählt nicht als Hilfsspalte', () => {
  const s = FC.newGame({ seed: 1 });
  const deck = standardDeck();
  // Teststand: Spalte 0 = S10 H9 C8 D7 (4er-Folge); Spalten 6,7 leer; 3 Zellen belegt (1 frei)
  const seq = ['S10', 'H9', 'C8', 'D7'];
  const cells = ['C1', 'C2', 'C3'];
  const rest = deck.filter((c) => !seq.includes(c) && !cells.includes(c));
  s.tab = [seq.slice(), ...Array.from({ length: 5 }, (_, i) => rest.slice(i * 9, i * 9 + 9)), [], []];
  s.tab[1] = s.tab[1].concat(rest.slice(45));
  s.cells = [...cells, null]; s.found = { S: [], H: [], D: [], C: [] };
  assert.deepEqual(FC.validate(s), []);
  // Ziel leere Spalte 7: Kapazität = (1+1) * 2^1 (nur Spalte 6 als Hilfe) = 4
  assert.equal(FC.capacity(s, 7), 4);
  // Mit nur einer leeren Spalte (Ziel) -> 2
  const s2 = structuredClone(s); s2.tab[6] = [s2.tab[1].pop()];
  assert.equal(FC.capacity(s2, 7), 2);
  throwsIllegal(() => FC.apply(s2, { t: 'move', from: { k: 'tab', col: 0, idx: 1 }, to: { k: 'tab', col: 7 } })); // 3 Karten > 2
  const ok = FC.apply(s2, { t: 'move', from: { k: 'tab', col: 0, idx: 2 }, to: { k: 'tab', col: 7 } }); // 2 Karten
  assert.deepEqual(ok.tab[7], ['C8', 'D7']);
  const ok4 = FC.apply(s, { t: 'move', from: { k: 'tab', col: 0, idx: 0 }, to: { k: 'tab', col: 7 } }); // 4 Karten = Kapazität
  assert.deepEqual(ok4.tab[7], seq);
  assert.deepEqual(FC.validate(ok4), []);
});

test('FreeCell: Zelle, Ablage, Sieg', () => {
  const s = FC.newGame({ seed: 1 });
  for (const x of ['S', 'H', 'D', 'C']) s.found[x] = Array.from({ length: 12 }, (_, i) => x + (i + 1));
  s.tab = [['S13'], ['H13'], [], [], [], [], [], []]; s.cells = ['D13', 'C13', null, null];
  assert.deepEqual(FC.validate(s), []);
  throwsIllegal(() => FC.apply(s, { t: 'move', from: { k: 'tab', col: 0, idx: 0 }, to: { k: 'cell', i: 0 } }));
  let t = s;
  for (const a of [{ from: { k: 'tab', col: 0, idx: 0 }, to: { k: 'found', s: 'S' } }, { from: { k: 'tab', col: 1, idx: 0 }, to: { k: 'found', s: 'H' } },
    { from: { k: 'cell', i: 0 }, to: { k: 'found', s: 'D' } }]) { t = FC.apply(t, { t: 'move', ...a }); assert.equal(FC.status(t).won, false); }
  t = FC.apply(t, { t: 'move', from: { k: 'cell', i: 1 }, to: { k: 'found', s: 'C' } });
  assert.equal(FC.status(t).won, true);
});

// ---------- Mau-Mau ----------
function mmDeck(hands, start, drawTop = []) {
  const used = new Set([...hands.flat(), start, ...drawTop]);
  const rest = piquetDeck().filter((c) => !used.has(c));
  const order = [];
  for (let r = 0; r < 5; r++) for (let p = 0; p < hands.length; p++) order.push(hands[p][r]);
  return [...order, start, ...drawTop, ...rest];
}

test('Mau-Mau: Startkarte Sieben -> Platz 1 zieht 2 und setzt aus', () => {
  const deck = mmDeck([['H8', 'H9', 'H10', 'H12', 'H13'], ['S8', 'S9', 'S10', 'S12', 'S13']], 'C7', ['D9', 'D10']);
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck });
  assert.equal(s.phase, 'penalty'); assert.equal(s.cur, 0);
  assert.deepEqual(MM.legalActions(s), [{ t: 'accept' }]);
  throwsIllegal(() => MM.apply(s, { t: 'play', card: 'H9' }));
  s = MM.apply(s, { t: 'accept' });
  assert.equal(s.hands[0].length, 7); assert.ok(s.hands[0].includes('D9') && s.hands[0].includes('D10'));
  assert.equal(s.cur, 1); assert.equal(s.phase, 'play');
  assert.deepEqual(MM.validate(s), []);
});

test('Mau-Mau: Startkarte Acht -> Aussetzen, Startkarte Bube -> kein Wunsch, kein Bube drauf', () => {
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: mmDeck([['H8', 'H9', 'C11', 'H12', 'H13'], ['S8', 'S9', 'S10', 'S12', 'S13']], 'C8') });
  assert.equal(s.phase, 'penalty'); s = MM.apply(s, { t: 'accept' });
  assert.equal(s.hands[0].length, 5); assert.equal(s.cur, 1);
  s = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: mmDeck([['H8', 'C9', 'D11', 'H12', 'H13'], ['S8', 'S9', 'S10', 'S12', 'S13']], 'C11') });
  assert.equal(s.phase, 'play'); assert.equal(s.wish, null);
  const plays = MM.legalActions(s).filter((a) => a.t === 'play').map((a) => a.card);
  assert.deepEqual([...new Set(plays)], ['C9']);
});

test('Mau-Mau: Bube wünscht, Wunsch gilt, Bube auf Bube verboten', () => {
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'human']), deck: mmDeck([['H11', 'H9', 'D9', 'S12', 'C10'], ['S11', 'S9', 'C9', 'D12', 'D13']], 'H7'.replace('7', '10')) });
  s = MM.apply(s, { t: 'play', card: 'H11', wish: 'D' });
  assert.equal(s.wish, 'D'); assert.equal(s.cur, 1);
  const plays = MM.legalActions(s).filter((a) => a.t === 'play').map((a) => a.card);
  assert.deepEqual(plays.sort(), ['D12', 'D13']);
  throwsIllegal(() => MM.apply(s, { t: 'play', card: 'S11', wish: 'S' }));
  s = MM.apply(s, { t: 'play', card: 'D12' });
  assert.equal(s.wish, null);
});

test('Mau-Mau: Sieben und Acht, keine Strafstapelung, Ziehen und Weiterspielen', () => {
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'bot', 'bot']), deck: mmDeck([['H7', 'H8', 'C9', 'S9', 'D9'], ['S7', 'S8', 'C10', 'S10', 'D10'], ['C12', 'C13', 'D12', 'D13', 'S12']], 'H9', ['H10', 'C7', 'C8']) });
  s = MM.apply(s, { t: 'play', card: 'H7' });
  assert.equal(s.cur, 1); assert.equal(s.phase, 'penalty');
  throwsIllegal(() => MM.apply(s, { t: 'play', card: 'S7' }));
  s = MM.apply(s, { t: 'accept' });
  assert.equal(s.hands[1].length, 7); assert.equal(s.cur, 2);
  // Platz 3 zieht freiwillig, gezogene Karte passt nicht (C8 auf H7? Farbe nein, Wert nein) -> Weiter
  s = MM.apply(s, { t: 'draw' });
  assert.equal(s.phase, 'drawn'); assert.equal(s.drawn, 'C8');
  assert.deepEqual(MM.legalActions(s), [{ t: 'pass' }]);
  s = MM.apply(s, { t: 'pass' });
  assert.equal(s.cur, 0);
  s = MM.apply(s, { t: 'play', card: 'H8' });
  assert.equal(s.cur, 1); assert.equal(s.phase, 'penalty'); assert.equal(s.pending.draw, 0);
  s = MM.apply(s, { t: 'accept' });
  assert.equal(s.hands[1].length, 7); assert.equal(s.cur, 2);
  assert.deepEqual(MM.validate(s), []);
});

test('Mau-Mau: gezogene passende Karte darf sofort gelegt werden', () => {
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: mmDeck([['C8', 'C9', 'D9', 'S12', 'C10'], ['S8', 'S9', 'C12', 'D12', 'D13']], 'H10', ['H12']) });
  s = MM.apply(s, { t: 'draw' });
  assert.deepEqual(MM.legalActions(s).map((a) => a.t).sort(), ['pass', 'play']);
  throwsIllegal(() => MM.apply(s, { t: 'play', card: 'C10' })); // nur die gezogene
  s = MM.apply(s, { t: 'play', card: 'H12' });
  assert.equal(s.cur, 1);
});

test('Mau-Mau: leerer Nachziehstapel wird aus Ablage neu gemischt; nichts verfügbar -> Passen', () => {
  let s = MM.newGame({ seed: 5, seats: seats(['human', 'bot']), deck: mmDeck([['H8', 'C9', 'D9', 'S12', 'C10'], ['S8', 'S9', 'C12', 'D12', 'D13']], 'H10') });
  // Teststand: Nachziehstapel leer, Ablage hat 3 Karten
  const extra = s.draw.splice(0);
  s.hands[1].push(...extra.slice(0, extra.length - 2)); s.discard = [extra[extra.length - 2], extra[extra.length - 1], s.discard[0]];
  assert.deepEqual(MM.validate(s), []);
  const topBefore = s.discard[2];
  s = MM.apply(s, { t: 'draw' });
  assert.equal(s.discard.length, 1); assert.equal(s.discard[0], topBefore);
  assert.equal(s.draw.length, 1);
  assert.deepEqual(MM.validate(s), []);
  // Alles weg: Ablage nur oberste Karte, Stapel leer
  const t = structuredClone(s); t.phase = 'play'; t.drawn = null; t.hands[0].push(...t.draw.splice(0));
  assert.ok(MM.legalActions(t).some((a) => a.t === 'pass'));
  assert.ok(!MM.legalActions(t).some((a) => a.t === 'draw'));
});

test('Mau-Mau: letzte Karte Sonderkarte beendet sofort ohne Wirkung', () => {
  let s = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: mmDeck([['H7', 'C9', 'D9', 'S12', 'C10'], ['S8', 'S9', 'C12', 'D12', 'D13']], 'H10') });
  s.draw.push(...s.hands[0].splice(1)); // Teststand: Platz 1 hat nur noch H7
  assert.deepEqual(MM.validate(s), []);
  s = MM.apply(s, { t: 'play', card: 'H7' });
  assert.equal(s.phase, 'over'); assert.equal(s.winner, 0); assert.equal(s.pending, null);
  assert.equal(s.hands[1].length, 5);
  // letzter Bube ohne Wunsch
  let u = MM.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: mmDeck([['H11', 'C9', 'D9', 'S12', 'C10'], ['S8', 'S9', 'C12', 'D12', 'D13']], 'H10') });
  u.draw.push(...u.hands[0].splice(1));
  assert.deepEqual(MM.legalActions(u).filter((a) => a.t === 'play'), [{ t: 'play', card: 'H11' }]);
  u = MM.apply(u, { t: 'play', card: 'H11' });
  assert.equal(u.phase, 'over'); assert.equal(u.wish, null);
});

// ---------- Schwimmen ----------
function swDeck(hands, table, rest = []) {
  const used = new Set([...hands.flat(), ...table, ...rest]);
  const others = piquetDeck().filter((c) => !used.has(c));
  const order = [];
  for (let r = 0; r < 3; r++) for (let p = 0; p < hands.length; p++) order.push(hands[p][r]);
  return [...order, ...table, ...rest, ...others];
}

test('Schwimmen: Kartenwerte, gleiche Farbe, Drilling, 31', () => {
  assert.equal(SW.handValue(['H1', 'H13', 'C9']), 21);
  assert.equal(SW.handValue(['H7', 'C8', 'D9']), 9);
  assert.equal(SW.handValue(['H12', 'C12', 'D12']), 30.5);
  assert.equal(SW.handValue(['S1', 'S10', 'S11']), 31);
  assert.equal(SW.fmtValue(30.5), '30½');
});

test('Schwimmen: Tauschen, Alle tauschen, Klopfen erst ab Runde 2, letzte Runde', () => {
  let s = SW.newGame({ seed: 1, seats: seats(['human', 'bot', 'bot']), deck: swDeck([['H7', 'C8', 'D9'], ['S7', 'S8', 'S9'], ['C7', 'C9', 'D7']], ['H1', 'H10', 'D8']) });
  assert.ok(!SW.legalActions(s).some((a) => a.t === 'knock'));
  s = SW.apply(s, { t: 'swap', hand: 'C8', table: 'H1' });
  assert.deepEqual(s.hands[0], ['H7', 'H1', 'D9']); assert.ok(s.table.includes('C8'));
  s = SW.apply(s, { t: 'swapAll' });
  assert.deepEqual(s.hands[1], ['C8', 'H10', 'D8']);
  s = SW.apply(s, { t: 'pass' });
  assert.equal(s.cur, 0);
  assert.ok(SW.legalActions(s).some((a) => a.t === 'knock'));
  s = SW.apply(s, { t: 'knock' });
  assert.equal(s.knocker, 0);
  assert.ok(!SW.legalActions(s).some((a) => a.t === 'knock'));
  s = SW.apply(s, { t: 'pass' });
  assert.equal(s.phase, 'play');
  s = SW.apply(s, { t: 'pass' });
  assert.equal(s.phase, 'over'); assert.equal(s.endReason, 'klopfen');
  assert.deepEqual(SW.validate(s), []);
});

test('Schwimmen: vollständige Passrunde erneuert Mitte; Stapel leer beendet', () => {
  let s = SW.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: swDeck([['H7', 'C8', 'D9'], ['S7', 'S8', 'C9']], ['H1', 'H10', 'D8']) });
  const old = s.table.slice();
  s = SW.apply(s, { t: 'pass' }); s = SW.apply(s, { t: 'pass' });
  assert.notDeepEqual(s.table, old); assert.deepEqual(s.out, old);
  assert.equal(s.stock.length, 32 - 6 - 3 - 3);
  assert.deepEqual(SW.validate(s), []);
  // Passrunde wird durch Tausch unterbrochen
  s = SW.apply(s, { t: 'pass' }); s = SW.apply(s, { t: 'swapAll' }); s = SW.apply(s, { t: 'pass' });
  assert.equal(s.out.length, 3);
  // Stapel fast leer
  const t = structuredClone(s); t.out.push(...t.stock.splice(0, t.stock.length - 2)); t.passes = 0;
  let u = SW.apply(t, { t: 'pass' }); u = SW.apply(u, { t: 'pass' });
  assert.equal(u.phase, 'over'); assert.equal(u.endReason, 'stapelleer');
});

test('Schwimmen: 31 beendet sofort; 31 beim Austeilen; Gleichstand', () => {
  let s = SW.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: swDeck([['S1', 'S10', 'C9'], ['H7', 'H8', 'D9']], ['S11', 'D10', 'D8']) });
  s = SW.apply(s, { t: 'swap', hand: 'C9', table: 'S11' });
  assert.equal(s.phase, 'over'); assert.equal(s.endReason, 'einunddreissig');
  assert.deepEqual(s.result.winners, [0]); assert.deepEqual(s.result.losers, [1]);
  const d = SW.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: swDeck([['H7', 'H8', 'D9'], ['S1', 'S10', 'S12']], ['C11', 'D10', 'D8']) });
  assert.equal(d.phase, 'over'); assert.deepEqual(d.result.winners, [1]);
  const tie = SW.newGame({ seed: 1, seats: seats(['human', 'bot', 'bot']), deck: swDeck([['H7', 'H8', 'D9'], ['C7', 'C8', 'S9'], ['S1', 'S10', 'D7']], ['C11', 'D10', 'D8']) });
  // Werte: 15, 15, 21
  tie.knocker = 2; tie.turns = 3; tie.cur = 0;
  let r = SW.apply(tie, { t: 'pass' }); r = SW.apply(r, { t: 'pass' });
  assert.equal(r.phase, 'over'); assert.deepEqual(r.result.losers, [0, 1]); assert.deepEqual(r.result.winners, [2]);
  const all = SW.newGame({ seed: 1, seats: seats(['human', 'bot']), deck: swDeck([['H7', 'H8', 'D9'], ['C7', 'C8', 'S9']], ['C11', 'D10', 'D8']) });
  all.knocker = 1; all.turns = 2; all.cur = 0;
  const z = SW.apply(all, { t: 'pass' });
  assert.equal(z.result.draw, true); assert.deepEqual(z.result.losers, []);
});

// ---------- Massentests: zufällige legale Züge / Bots ----------
function fuzzSolo(E, seeds, steps) {
  let moves = 0, illegalRejected = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    let s = E.newGame({ seed });
    const pick = rngPicker(seed * 7919);
    for (let i = 0; i < steps && !E.isOver(s); i++) {
      const L = E.legalActions(s);
      if (!L.length) break;
      // Hinweis muss legal sein
      const h = E.hint(s);
      if (h) assert.ok(L.some((a) => JSON.stringify(a) === JSON.stringify(h)) || h.to?.k === 'cell');
      s = E.apply(s, L[pick(L.length)]);
      moves++;
      const errs = E.validate(s);
      assert.deepEqual(errs, [], `seed ${seed} step ${i}`);
    }
    try { E.apply(s, { t: 'move', from: { k: 'tab', col: 99, idx: 0 }, to: { k: 'tab', col: 0 } }); } catch { illegalRejected++; }
  }
  return { moves, illegalRejected };
}

test('Massentest Klondike/Spider/FreeCell: Karten bleiben vollständig', () => {
  for (const E of [K, SP, FC]) {
    const r = fuzzSolo(E, 150, 400);
    assert.equal(r.illegalRejected, 150);
    console.log(`  ${E.id}: ${r.moves} zufällige legale Züge geprüft`);
  }
});

function fuzzMulti(E, nSeats, games, humansRandom) {
  let turns = 0, over = 0;
  for (let g = 1; g <= games; g++) {
    const kinds = Array.from({ length: nSeats }, (_, i) => (i === 0 ? 'human' : 'bot'));
    let s = E.newGame({ seed: g * 31 + nSeats, seats: seats(kinds) });
    const pick = rngPicker(g);
    let i = 0;
    while (!E.isOver(s) && i < 3000) {
      const seat = s.cur;
      const v = E.view(s, seat);
      // Bot-Sicht darf keine fremden Handkarten enthalten
      assert.equal(JSON.stringify(v).includes(JSON.stringify(s.hands[(seat + 1) % nSeats])) && s.hands[(seat + 1) % nSeats].length > 1, false);
      let a;
      if (s.seats[seat].kind === 'bot' || !humansRandom) a = E.bot(v);
      else { const L = E.legalActions(s); a = L[pick(L.length)]; }
      assert.ok(a, 'Bot liefert Aktion');
      s = E.apply(s, a);
      const errs = E.validate(s);
      assert.deepEqual(errs, [], `${E.id} game ${g} turn ${i}`);
      i++; turns++;
    }
    if (E.isOver(s)) over++;
    assert.deepEqual(E.legalActions(s).length === 0, E.isOver(s));
  }
  return { turns, over };
}

test('Massentest Mau-Mau & Schwimmen: 2/3/4 Plätze, Bots, kein Hänger', () => {
  for (const E of [MM, SW]) {
    for (const n of [2, 3, 4]) {
      const r = fuzzMulti(E, n, 200, true);
      const r2 = fuzzMulti(E, n, 100, false);
      console.log(`  ${E.id} ${n} Plätze: ${r.turns + r2.turns} Züge, ${r.over + r2.over}/300 beendet`);
      assert.ok(r.over + r2.over >= 290, 'fast alle Partien enden');
    }
  }
});
