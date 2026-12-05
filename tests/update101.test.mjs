import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../www/js/engine/klondike.js';
import * as FC from '../www/js/engine/freecell.js';
import { finishPlan } from '../www/js/engine/autofinish.js';

// localStorage-Ersatz für die Statistik
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const stats = await import('../www/js/core/stats.js');

function klondikeEndgame() {
  const s = K.newGame({ seed: 1 });
  s.stock = []; s.waste = [];
  for (const x of ['S', 'H', 'D', 'C']) s.found[x] = Array.from({ length: 10 }, (_, i) => x + (i + 1));
  // offene Folgen K-D-B, abwechselnde Farben
  s.tab = [
    [{ id: 'S13', up: true }, { id: 'H12', up: true }, { id: 'S11', up: true }],
    [{ id: 'H13', up: true }, { id: 'S12', up: true }, { id: 'H11', up: true }],
    [{ id: 'D13', up: true }, { id: 'C12', up: true }, { id: 'D11', up: true }],
    [{ id: 'C13', up: true }, { id: 'D12', up: true }, { id: 'C11', up: true }],
    [], [], [],
  ];
  assert.deepEqual(K.validate(s), []);
  return s;
}

test('Automatisch beenden: Klondike-Endspiel wird gewonnen, nur legale Ablagezüge', () => {
  const s = klondikeEndgame();
  const p = finishPlan(K, s);
  assert.ok(p);
  assert.equal(p.steps.length, 12);
  assert.ok(p.steps.every((a) => a.to.k === 'found'));
  assert.equal(K.status(p.state).won, true);
  assert.equal(p.state.moves, s.moves + 12);
  // Ausgangsstand unverändert (Rückgängig bleibt korrekt)
  assert.deepEqual(K.validate(s), []);
  assert.equal(K.status(s).won, false);
});

test('Automatisch beenden: nicht angeboten bei verdeckter Karte oder Talon', () => {
  const s = klondikeEndgame();
  s.tab[0][0].up = false;
  assert.equal(finishPlan(K, s), null);
  const t = klondikeEndgame();
  t.stock = [t.tab[3].pop().id];
  assert.equal(finishPlan(K, t), null);
  assert.equal(finishPlan(K, K.newGame({ seed: 5 })), null);
});

test('Automatisch beenden: FreeCell nur, wenn reine Ablagezüge reichen', () => {
  assert.equal(finishPlan(FC, FC.newGame({ seed: 303 })), null);
  const s = FC.newGame({ seed: 303 });
  for (const x of ['S', 'H', 'D', 'C']) s.found[x] = Array.from({ length: 11 }, (_, i) => x + (i + 1));
  s.cells = ['S12', null, null, null];
  s.tab = [['S13'], ['H13', 'H12'], ['D13', 'C12'], ['C13', 'D12'], [], [], [], []];
  assert.deepEqual(FC.validate(s), []);
  const p = finishPlan(FC, s);
  assert.ok(p);
  assert.equal(FC.status(p.state).won, true);
  // blockiert: Dame liegt unter dem König derselben Farbe
  const b = FC.newGame({ seed: 303 });
  for (const x of ['S', 'H', 'D', 'C']) b.found[x] = Array.from({ length: 11 }, (_, i) => x + (i + 1));
  b.cells = [null, null, null, null];
  b.tab = [['S12', 'S13'], ['H13', 'H12'], ['D13', 'D12'], ['C13', 'C12'], [], [], [], []];
  assert.deepEqual(FC.validate(b), []);
  assert.equal(finishPlan(FC, b), null);
});

test('Statistik: zählt Partien, Siege und Bestwert; robust gegen kaputte Daten', () => {
  mem.clear();
  assert.equal(stats.line('klondike'), '');
  stats.record('klondike', { won: false, moves: 40 });
  stats.record('klondike', { won: true, moves: 120 });
  stats.record('klondike', { won: true, moves: 98 });
  stats.record('klondike', { won: true, moves: 130 });
  assert.deepEqual(stats.get('klondike'), { played: 4, won: 3, best: 98 });
  assert.equal(stats.line('klondike'), 'Siege: 3 von 4 · Bestwert: 98 Züge');
  assert.equal(stats.get('freecell').played, 0);
  mem.set('lumvero.kartentisch.v1.stats', '{kaputt');
  assert.deepEqual(stats.get('klondike'), { played: 0, won: 0, best: null });
  stats.record('spider', { won: true, moves: 200 });
  assert.equal(stats.get('spider').won, 1);
});
