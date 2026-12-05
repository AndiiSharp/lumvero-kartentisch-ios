// Lumvero Kartentisch – App-Hülle: Übersicht, Besetzung, Tisch, Dialoge, Speichern, Spielerwechsel, Bots.
import { GAMES, HELP } from './rules.js';
import * as store from './core/store.js';
import * as stats from './core/stats.js';
import { finishPlan } from './engine/autofinish.js';
import * as solo from './ui/solo.js';
import * as multi from './ui/multi.js';
import { randomSeed } from './core/rng.js';
import { SUITS, SUIT_SYM, SUIT_NAME } from './core/cards.js';
import { esc } from './ui/dom.js';

const ENGINES = { ...solo.ENGINES, ...multi.ENGINES };
const META = Object.fromEntries(GAMES.map((g) => [g.id, g]));
const isMulti = (g) => META[g].mode === 'multi';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.getElementById('app');

const app = {
  screen: 'home', game: null, data: null, revealed: null, dialog: null, setup: null,
  ui: { sel: null, targets: [], hint: null, msg: '', swapHand: null, swapTable: null },
};
let botTimer = null, botToken = 0;

// ---------- Navigation ----------
function go(screen, { replace = false } = {}) {
  stopBot();
  app.screen = screen; app.dialog = null;
  resetUi();
  if (screen === 'home') { app.game = null; app.data = null; }
  try { (replace || screen === 'home' ? history.replaceState : history.pushState).call(history, { s: screen }, ''); } catch { /* ignore */ }
  render();
}
window.addEventListener('popstate', () => {
  if (app.dialog && app.dialog.cancel !== false) { app.dialog = null; try { history.pushState({ s: app.screen }, ''); } catch { /* */ } render(); return; }
  if (app.screen !== 'home') { stopBot(); app.screen = 'home'; app.game = null; app.data = null; app.dialog = null; resetUi(); render(); }
});
function resetUi() { app.ui = { sel: null, targets: [], hint: null, msg: '', swapHand: null, swapTable: null }; }

// ---------- Spielstände ----------
function seatsFromKinds(kinds) {
  const humans = kinds.filter((k) => k === 'human').length;
  let h = 0, b = 0;
  return kinds.map((k) => (k === 'human' ? { kind: k, name: humans === 1 ? 'Du' : `Spieler ${++h}` } : { kind: k, name: `Bot ${++b}` }));
}
function startNew(game, kinds) {
  const E = ENGINES[game];
  // Testumgebung: fester Seed nur, wenn die native Hülle ihn per Startparameter gesetzt hat.
  const seed = Number.isInteger(window.__LK_TEST_SEED) ? window.__LK_TEST_SEED >>> 0 : randomSeed();
  const setup = isMulti(game) ? { kinds } : {};
  const state = isMulti(game) ? E.newGame({ seed, seats: seatsFromKinds(kinds) }) : E.newGame({ seed });
  app.game = game; app.data = { state, undo: [], setup, counted: false }; app.revealed = null;
  if (!store.write(game, app.data)) toast('Speichern nicht möglich – Speicher voll?');
  go('game', { replace: app.screen === 'setup' });
}
function openGame(game) {
  const r = store.read(game, ENGINES[game]);
  if (r.status === 'ok') {
    app.game = game; app.data = r.data; app.revealed = null;
    // Stände aus 1.0.0 kennen kein „counted“: bereits beendete Partien nicht nachträglich zählen.
    if (!('counted' in app.data)) app.data.counted = ENGINES[game].isOver(app.data.state);
    go('game'); return;
  }
  if (r.status === 'corrupt') return corruptDialog(game, r.error);
  newFlow(game, false);
}
function corruptDialog(game, err) {
  app.dialog = {
    title: 'Spielstand beschädigt',
    html: `<p>Der Spielstand für ${esc(META[game].name)} konnte nicht geladen werden (${esc(err)}). Er wird nicht als gültig geladen. Andere Spielstände sind nicht betroffen.</p>`,
    buttons: [{ label: 'Verwerfen und neu beginnen', act: 'discard', game, primary: true }, { label: 'Abbrechen', act: 'close' }],
  };
  render();
}
function newFlow(game, confirmOverwrite) {
  const proceed = () => { if (isMulti(game)) { app.setup = { game, kinds: ['human', 'bot'] }; app.game = game; go('setup'); } else startNew(game); };
  if (confirmOverwrite) {
    app.dialog = {
      title: 'Neue Partie?', html: `<p>Die laufende Partie ${esc(META[game].name)} wird dabei überschrieben.</p>`,
      buttons: [{ label: 'Neue Partie', act: 'confirmNew', game, primary: true }, { label: 'Abbrechen', act: 'close' }],
    };
    app._proceed = proceed; render(); return;
  }
  proceed();
}

// ---------- Aktionen ----------
function act(action) {
  const E = ENGINES[app.game];
  const prev = app.data.state;
  let next;
  try { next = E.apply(prev, action); } catch (e) { toast(e.name === 'IllegalMove' ? 'Dieser Zug ist nicht erlaubt.' : 'Fehler: ' + e.message); return; }
  if (!isMulti(app.game) && action.t !== 'resign') { app.data.undo.push(prev); if (app.data.undo.length > 60) app.data.undo.shift(); }
  commit(next);
}
// Neuen Stand übernehmen, beendete Solopartien einmalig in die Statistik eintragen, speichern, zeichnen.
function commit(next) {
  app.data.state = next;
  const E = ENGINES[app.game];
  if (!isMulti(app.game) && E.isOver(next) && !app.data.counted) {
    const st = E.status(next);
    stats.record(app.game, { won: st.won, moves: st.moves });
    app.data.counted = true;
  }
  store.write(app.game, app.data); // vor dem Anzeigen speichern: ein harter Abbruch verliert keinen Zug
  resetUi();
  render();
}
function autoFinish() {
  const plan = finishPlan(ENGINES[app.game], app.data.state);
  if (!plan) return toast('Automatisch beenden ist gerade nicht möglich.');
  app.data.undo.push(app.data.state); if (app.data.undo.length > 60) app.data.undo.shift();
  commit(plan.state);
}
function undo() {
  if (isMulti(app.game) || !app.data.undo.length) return;
  app.data.state = app.data.undo.pop();
  store.write(app.game, app.data);
  resetUi(); render();
}

// ---------- Bots ----------
function stopBot() { botToken++; clearTimeout(botTimer); botTimer = null; }
function scheduleBot() {
  stopBot();
  if (app.screen !== 'game' || !app.data || !isMulti(app.game) || app.dialog) return;
  const s = app.data.state, E = ENGINES[app.game];
  if (E.isOver(s) || s.seats[s.cur].kind !== 'bot') return;
  const token = botToken, stamp = JSON.stringify([s.cur, s.phase, s.last, s.turn ?? s.turns]);
  botTimer = setTimeout(() => {
    if (token !== botToken || app.screen !== 'game') return;
    const cur = app.data.state;
    if (E.isOver(cur) || cur.seats[cur.cur].kind !== 'bot' || JSON.stringify([cur.cur, cur.phase, cur.last, cur.turn ?? cur.turns]) !== stamp) return;
    const a = E.bot(E.view(cur, cur.cur));
    if (!a) { toast('Bot hat keinen Zug gefunden.'); return; }
    act(a);
  }, reduced() ? 350 : 950);
}

// ---------- Datenschutz beim App-Wechsel ----------
function humanCount() { return app.data && isMulti(app.game) ? app.data.state.seats.filter((p) => p.kind === 'human').length : 0; }
function hidePrivate() {
  if (app.screen === 'game' && humanCount() > 1 && app.revealed !== null) { app.revealed = null; render(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hidePrivate(); });
window.addEventListener('pagehide', hidePrivate);
window.addEventListener('blur', hidePrivate);
document.addEventListener('pause', hidePrivate);

// ---------- Rendering ----------
let toastTimer = null;
function toast(msg) {
  app.ui.msg = msg; render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { app.ui.msg = ''; const t = document.querySelector('.toast'); if (t) t.remove(); }, 2600);
}

function homeHTML() {
  const tiles = GAMES.map((g) => {
    const r = store.read(g.id, ENGINES[g.id]);
    let btns;
    if (r.status === 'ok') {
      const over = ENGINES[g.id].isOver(r.data.state);
      btns = `<button class="btn primary" data-act="continue" data-game="${g.id}" aria-label="${g.name} ${over ? 'Ergebnis' : 'fortsetzen'}">${over ? 'Ergebnis' : 'Fortsetzen'}</button><button class="btn" data-act="new" data-game="${g.id}" aria-label="${g.name} neue Partie">Neue Partie</button>`;
    } else if (r.status === 'corrupt') {
      btns = `<span class="warn">Spielstand beschädigt</span><button class="btn" data-act="corrupt" data-game="${g.id}">Ansehen</button>`;
    } else btns = `<button class="btn primary" data-act="start" data-game="${g.id}" aria-label="${g.name} spielen">Spielen</button>`;
    const sl = g.mode === 'multi' ? '' : stats.line(g.id);
    return `<section class="tile t-${g.id}" aria-label="${g.name}, ${g.tag}">
      <div class="tile-head"><span class="tile-ic" aria-hidden="true">${tileIcon(g.id)}</span><div><h2>${g.name}<span class="tag">${g.tag}</span></h2><p>${g.blurb}</p>${sl ? `<p class="tile-stats">${sl}</p>` : ''}</div></div>
      <div class="tile-btns">${btns}</div></section>`;
  }).join('');
  return `<main class="home"><header class="brand"><h1>Lumvero <span>Kartentisch</span></h1><p>5 Kartenspiele · offline · ohne Konto</p></header><div class="tiles">${tiles}</div>
  <footer class="foot">Alle Spielstände bleiben auf diesem Gerät.</footer></main>`;
}
function tileIcon(id) {
  return { klondike: '<span class="r">♥</span>♠', spider: '♠♠', freecell: '<span class="r">♦</span>♣', maumau: 'B<span class="r">♥</span>', schwimmen: '31' }[id];
}

function setupHTML() {
  const { game, kinds } = app.setup;
  const n = kinds.length, humans = kinds.filter((k) => k === 'human').length;
  const rows = kinds.map((k, i) => `<div class="seatrow"><span>Platz ${i + 1}</span><div class="seg" role="group" aria-label="Platz ${i + 1}">
    <button class="${k === 'human' ? 'on' : ''}" data-act="kind" data-i="${i}" data-kind="human" aria-pressed="${k === 'human'}">Mensch</button>
    <button class="${k === 'bot' ? 'on' : ''}" data-act="kind" data-i="${i}" data-kind="bot" aria-pressed="${k === 'bot'}">Bot</button></div></div>`).join('');
  return `<main class="setup"><header class="bar"><button class="btn icon" data-act="home" aria-label="Zur Übersicht">‹</button><h1>${esc(META[game].name)}</h1></header>
    <section class="panel"><h2>Anzahl Plätze</h2><div class="seg wide" role="group" aria-label="Anzahl Plätze">${[2, 3, 4].map((x) => `<button class="${x === n ? 'on' : ''}" data-act="count" data-n="${x}" aria-pressed="${x === n}">${x}</button>`).join('')}</div>
    <h2>Besetzung</h2>${rows}
    <p class="note">${humans === 0 ? 'Mindestens ein Platz muss ein Mensch sein.' : humans > 1 ? 'Mehrere Menschen spielen an einem Gerät: Vor jedem Zug wird das Gerät weitergegeben, die Hände bleiben bis „Bereit“ verdeckt.' : 'Du spielst gegen Bots.'}</p>
    <button class="btn primary big" data-act="begin" ${humans === 0 ? 'disabled' : ''}>Spiel starten</button></section></main>`;
}

function gameHTML() {
  const g = app.game, s = app.data.state, E = ENGINES[g];
  const over = E.isOver(s);
  let body = '', status = '', tools = '';
  if (!isMulti(g)) {
    body = solo.render(g, s, app.ui);
    status = solo.statusLine(g, s);
    tools = `<button class="tool" data-act="home">Übersicht</button><button class="tool" data-act="menu">Neu</button><button class="tool" data-act="help">Hilfe</button>` +
      `<button class="tool" data-act="hint">Hinweis</button><button class="tool" data-act="undo" ${app.data.undo.length ? '' : 'disabled'}>Rückgängig</button>`;
    if (!over && (g === 'klondike' || g === 'freecell') && finishPlan(E, s)) {
      body += `<div class="finish-bar"><button class="btn primary" data-act="autofinish">Automatisch beenden</button></div>`;
    }
  } else {
    const humans = s.seats.filter((p) => p.kind === 'human');
    let viewer;
    if (humans.length === 1) viewer = s.seats.findIndex((p) => p.kind === 'human');
    else viewer = !over && s.seats[s.cur].kind === 'human' && app.revealed === s.cur ? s.cur : null;
    if (!over && humans.length > 1 && s.seats[s.cur].kind === 'human' && app.revealed !== s.cur) {
      // Übergabe: nur der Übergabebildschirm wird gerendert, keine Karten im DOM.
      return `<main class="handoff" aria-live="assertive"><div class="handoff-box"><p class="small">${esc(META[g].name)}</p><h1>Weitergeben an</h1><p class="who">${esc(s.seats[s.cur].name)}</p>
        <p>Alle Hände sind verdeckt. Erst tippen, wenn nur ${esc(s.seats[s.cur].name)} auf den Bildschirm schaut.</p>
        <button class="btn primary big" data-act="ready" autofocus>Bereit</button><button class="btn ghost" data-act="home">Zur Übersicht</button></div></main>`;
    }
    body = multi.render(g, s, over ? null : viewer, app.ui);
    status = g === 'maumau' ? `${s.seats.length} Plätze · Stapel ${s.draw.length}` : `${s.seats.length} Plätze`;
    tools = `<button class="tool" data-act="home">Übersicht</button><button class="tool" data-act="menu">Neu</button><button class="tool" data-act="help">Hilfe</button>`;
  }
  return `<main class="game"><header class="bar"><h1>${esc(META[g].name)}</h1><span class="status">${status}</span></header>
    <div class="table-area">${body}</div><nav class="toolbar" aria-label="Spielmenü">${tools}</nav></main>${over ? resultHTML() : ''}`;
}

function resultHTML() {
  const g = app.game, s = app.data.state;
  let title, body;
  if (isMulti(g)) ({ title, body } = multi.resultHTML(g, s));
  else {
    const st = ENGINES[g].status(s);
    title = st.won ? 'Gewonnen!' : 'Partie aufgegeben';
    const sl = stats.line(g);
    body = `<p>${st.won ? `Geschafft in ${st.moves} Zügen.` : 'Diese Partie zählt als Niederlage.'}</p>` + (sl ? `<p class="stats">${sl}</p>` : '');
  }
  return `<div class="overlay result" role="dialog" aria-modal="true" aria-labelledby="rt"><div class="dlg"><h2 id="rt">${title}</h2>${body}
    <div class="dlg-btns"><button class="btn primary" data-act="rematch">Revanche</button><button class="btn" data-act="leave">Zur Übersicht</button></div></div></div>`;
}

function dialogHTML() {
  const d = app.dialog;
  if (!d) return '';
  const btns = (d.buttons || []).map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-act="dlg" data-i="${i}">${esc(b.label)}</button>`).join('');
  return `<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="dt"><div class="dlg ${d.cls || ''}"><h2 id="dt">${esc(d.title)}</h2>${d.html || ''}<div class="dlg-btns">${btns}</div></div></div>`;
}
function helpDialog() {
  const h = HELP[app.game];
  app.dialog = {
    title: `So geht ${META[app.game].name}`, cls: 'help',
    html: `<h3>Ziel</h3><p>${h.ziel}</p><h3>Dein Zug</h3><ul>${h.zug.map((x) => `<li>${x}</li>`).join('')}</ul><h3>Sonderregeln</h3><ul>${h.sonder.map((x) => `<li>${x}</li>`).join('')}</ul>`,
    buttons: [{ label: 'Weiterspielen', act: 'close', primary: true }],
  };
}

function render() {
  let html;
  if (app.screen === 'home') html = homeHTML();
  else if (app.screen === 'setup') html = setupHTML();
  else html = gameHTML();
  const msg = app.ui.msg ? `<div class="toast" role="status">${esc(app.ui.msg)}</div>` : '';
  root.innerHTML = html + dialogHTML() + msg;
  const af = root.querySelector('.overlay .btn.primary, [autofocus]');
  if (af && (app.dialog || root.querySelector('.handoff, .result'))) af.focus({ preventScroll: true });
  scheduleBot();
}

// ---------- Eingaben ----------
root.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act], [data-k]');
  if (!el || el.hasAttribute('disabled')) return;
  if (el.dataset.act) return command(el.dataset.act, el);
  if (app.screen !== 'game' || app.dialog) return;
  const g = app.game, s = app.data.state;
  if (ENGINES[g].isOver(s)) return;
  if (!isMulti(g)) {
    const r = solo.tap(g, s, app.ui, el);
    if (r.action) return act(r.action);
    app.ui.sel = r.sel ?? null; app.ui.targets = r.targets ?? []; app.ui.hint = null;
    if (r.msg) toast(r.msg); else render();
  } else {
    const viewer = currentViewer();
    const r = multi.tap(g, s, viewer, app.ui, el);
    if (r.action) return act(r.action);
    if (r.wishFor) return wishDialog(r.wishFor);
    if (r.ui) { Object.assign(app.ui, r.ui); render(); }
    if (r.msg) toast(r.msg);
  }
});
root.addEventListener('keydown', (ev) => {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"]')) { ev.preventDefault(); ev.target.click(); }
});
function currentViewer() {
  const s = app.data.state;
  const humans = s.seats.filter((p) => p.kind === 'human').length;
  if (humans === 1) return s.seats.findIndex((p) => p.kind === 'human');
  return app.revealed === s.cur ? s.cur : null;
}
function wishDialog(cid) {
  app.dialog = {
    title: 'Welche Farbe wünschst du dir?', cls: 'wishdlg',
    html: `<div class="suits">${SUITS.map((x) => `<button class="btn suit ${x === 'H' || x === 'D' ? 'red' : ''}" data-act="wish" data-card="${cid}" data-s="${x}"><b>${SUIT_SYM[x]}</b> ${SUIT_NAME[x]}</button>`).join('')}</div>`,
    buttons: [{ label: 'Abbrechen', act: 'close' }],
  };
  render();
}

function command(a, el) {
  const game = el.dataset.game;
  switch (a) {
    case 'start': return newFlow(game, false);
    case 'continue': return openGame(game);
    case 'new': return newFlow(game, true);
    case 'corrupt': { const r = store.read(game, ENGINES[game]); return corruptDialog(game, r.error || 'unbekannt'); }
    case 'home': return go('home');
    case 'count': { const n = +el.dataset.n; const k = app.setup.kinds.slice(0, n); while (k.length < n) k.push('bot'); app.setup.kinds = k; return render(); }
    case 'kind': app.setup.kinds[+el.dataset.i] = el.dataset.kind; return render();
    case 'begin': if (app.setup.kinds.includes('human')) startNew(app.setup.game, app.setup.kinds.slice()); return;
    case 'ready': app.revealed = app.data.state.cur; return render();
    case 'help': helpDialog(); return render();
    case 'hint': {
      const h = ENGINES[app.game].hint(app.data.state);
      app.ui.sel = null; app.ui.targets = []; app.ui.hint = solo.hintMarks(app.game, h);
      return toast(solo.describeHint(app.game, h));
    }
    case 'undo': return undo();
    case 'autofinish': return autoFinish();
    case 'menu': {
      const btns = [{ label: 'Neue Partie', act: 'restart', primary: true }];
      if (!isMulti(app.game)) btns.push({ label: 'Aufgeben', act: 'resign' });
      btns.push({ label: 'Abbrechen', act: 'close' });
      app.dialog = { title: 'Partie beenden?', html: '<p>Eine neue Partie überschreibt die laufende.</p>', buttons: btns };
      return render();
    }
    case 'rematch': { const g = app.game; return startNew(g, app.data.setup.kinds); }
    case 'leave': store.remove(app.game); return go('home');
    case 'mm': case 'sw': { const r = multi.button(app.game, app.data.state, el.dataset.a); if (r.action) return act(r.action); return toast(r.msg); }
    case 'wish': app.dialog = null; return act({ t: 'play', card: el.dataset.card, wish: el.dataset.s });
    case 'dlg': {
      const b = app.dialog.buttons[+el.dataset.i];
      app.dialog = null;
      if (b.act === 'close') return render();
      if (b.act === 'confirmNew') { const p = app._proceed; app._proceed = null; return p(); }
      if (b.act === 'discard') { store.remove(b.game); return newFlow(b.game, false); }
      if (b.act === 'restart') { const g = app.game; if (isMulti(g)) return startNew(g, app.data.setup.kinds); return startNew(g); }
      if (b.act === 'resign') return act({ t: 'resign' });
      return render();
    }
    default: return undefined;
  }
}

window.addEventListener('resize', () => { if (app.screen === 'game') render(); });
try { history.replaceState({ s: 'home' }, ''); } catch { /* */ }
render();
