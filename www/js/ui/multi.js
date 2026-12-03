// Gemeinsamer Mehrspieler-Tisch für Mau-Mau und Schwimmen.
// Es wird nur die Hand des sichtbaren Platzes (viewer) in den DOM geschrieben; fremde Hände nur als Anzahl.
import * as MM from '../engine/maumau.js';
import * as SW from '../engine/schwimmen.js';
import { SUITS, SUIT_SYM, SUIT_NAME, card, label } from '../core/cards.js';
import { face, back, esc, short } from './dom.js';

export const ENGINES = { maumau: MM, schwimmen: SW };

const isDu = (s, p) => s.seats[p].name === 'Du';
const nm = (s, p) => esc(s.seats[p].name);
const vb = (s, p, du, er) => `${nm(s, p)} ${isDu(s, p) ? du : er}`;

export function lastText(game, s) {
  const L = s.last || {};
  if (game === 'maumau') {
    if (L.t === 'start') return `Startkarte: ${short(L.card)}`;
    if (L.t === 'play') return vb(s, L.seat, 'legst', 'legt') + ` ${short(L.card)}` + (L.wish ? ` und ${isDu(s, L.seat) ? 'wünschst dir' : 'wünscht sich'} ${SUIT_SYM[L.wish]} ${SUIT_NAME[L.wish]}` : '');
    if (L.t === 'draw') return vb(s, L.seat, 'ziehst', 'zieht') + ' eine Karte';
    if (L.t === 'pass') return vb(s, L.seat, 'bist', 'ist') + ' fertig';
    if (L.t === 'accept') return L.n ? vb(s, L.seat, 'ziehst', 'zieht') + ` ${L.n} Karten und ${isDu(s, L.seat) ? 'setzt' : 'setzt'} aus` : vb(s, L.seat, 'setzt', 'setzt') + ' aus';
    return '';
  }
  let t = '';
  if (L.t === 'swap') t = vb(s, L.seat, 'tauschst', 'tauscht') + ` ${short(L.hand)} gegen ${short(L.table)}`;
  else if (L.t === 'swapAll') t = vb(s, L.seat, 'tauschst', 'tauscht') + ' alle drei Karten';
  else if (L.t === 'pass') t = vb(s, L.seat, 'schiebst', 'schiebt');
  else if (L.t === 'knock') t = vb(s, L.seat, 'klopfst', 'klopft') + ' – letzte Runde!';
  if (L.newTable) t += ' · Alle haben geschoben: drei neue Karten in der Mitte';
  return t;
}

export function turnText(game, s, viewer) {
  if (s.phase === 'over') return 'Runde beendet';
  const p = s.cur;
  if (viewer !== p) return `${nm(s, p)} ${s.seats[p].kind === 'bot' ? 'überlegt …' : 'ist am Zug'}`;
  if (game === 'maumau') {
    if (s.phase === 'penalty') return s.pending.draw ? 'Sieben! Du musst 2 Karten ziehen und aussetzen.' : 'Acht! Du musst aussetzen.';
    if (s.phase === 'drawn') return MM.canPlay(s, s.drawn) ? 'Die gezogene Karte passt: legen oder „Weiter“.' : 'Die gezogene Karte passt nicht: „Weiter“.';
    return 'Du bist dran: passende Karte legen oder ziehen.';
  }
  if (s.knocker !== null) return 'Letzte Runde: tauschen oder schieben.';
  return 'Du bist dran: Handkarte und Mittelkarte antippen zum Tauschen.';
}

function seatsHTML(game, s, viewer) {
  return s.seats.map((p, i) => {
    const cur = s.cur === i && s.phase !== 'over';
    const extra = game === 'maumau' ? `${s.hands[i].length} Karten` : (s.knocker === i ? 'hat geklopft' : '');
    const mini = game === 'maumau' ? `<span class="mini-backs" aria-hidden="true">${'<i></i>'.repeat(Math.min(s.hands[i].length, 8))}</span>` : '';
    return `<div class="seat ${cur ? 'cur' : ''} ${i === viewer ? 'me' : ''}" aria-label="${esc(p.name)}${p.kind === 'bot' ? ' (Bot)' : ''}${cur ? ', am Zug' : ''}${extra ? ', ' + extra : ''}">` +
      `<b>${esc(p.name)}</b>${p.kind === 'bot' ? '<span class="bot">Bot</span>' : ''}${mini}<small>${extra}</small></div>`;
  }).join('');
}

export function render(game, s, viewer, ui) {
  return game === 'maumau' ? renderMM(s, viewer, ui) : renderSW(s, viewer, ui);
}

function renderMM(s, viewer, ui) {
  const my = viewer !== null && s.cur === viewer && s.phase !== 'over';
  const legal = my ? MM.legalActions(s) : [];
  const playable = new Set(legal.filter((a) => a.t === 'play').map((a) => a.card));
  const canDraw = legal.some((a) => a.t === 'draw');
  const top = s.discard[s.discard.length - 1];
  const wish = s.wish ? `<div class="wish ${s.wish === 'H' || s.wish === 'D' ? 'red' : ''}" aria-label="Wunschfarbe ${SUIT_NAME[s.wish]}">Wunsch: <b>${SUIT_SYM[s.wish]}</b> ${SUIT_NAME[s.wish]}</div>` : '';
  const pile = s.draw.length + s.discard.length - 1 > 0
    ? back({ cls: canDraw ? 'playable' : '', attrs: 'data-k="draw"', button: canDraw, aria: `Nachziehstapel, ${s.draw.length} Karten${canDraw ? '. Antippen zum Ziehen' : ''}` })
    : `<div class="card slot" role="img" aria-label="Nachziehstapel leer"></div>`;
  let hand = '';
  if (viewer !== null) {
    hand = s.hands[viewer].map((cid) => {
      const p = playable.has(cid);
      const isDrawn = s.phase === 'drawn' && cid === s.drawn && my;
      return face(cid, { cls: `${p ? 'playable' : my ? 'dim' : ''} ${isDrawn ? 'drawn' : ''}`, attrs: `data-k="hand" data-id="${cid}"`, button: my, aria: `${label(cid)}${p ? ', spielbar' : ''}${isDrawn ? ', gerade gezogen' : ''}` });
    }).join('');
  } else hand = `<p class="hidden-hand">Hände verdeckt</p>`;
  let actions = '';
  if (my) {
    if (s.phase === 'penalty') actions = `<button class="btn primary big" data-act="mm" data-a="accept">${s.pending.draw ? '2 Karten ziehen und aussetzen' : 'Aussetzen'}</button>`;
    else if (s.phase === 'drawn') actions = `<button class="btn primary" data-act="mm" data-a="pass">Weiter</button>`;
    else actions = canDraw ? `<button class="btn ${playable.size ? '' : 'primary'}" data-act="mm" data-a="draw">Ziehen</button>` : `<button class="btn primary" data-act="mm" data-a="pass">Passen</button>`;
  }
  return `<div class="multi g-maumau">
    <div class="seats">${seatsHTML('maumau', s, viewer)}</div>
    <div class="center">${pile}<div class="discard">${face(top, { cls: 'topcard', aria: `Ablage oben: ${label(top)}` })}</div>${wish}</div>
    <p class="last" aria-live="polite">${lastText('maumau', s)}</p>
    <p class="turn ${my ? 'mine' : ''}" aria-live="polite">${turnText('maumau', s, viewer)}</p>
    <div class="hand" style="--n:${Math.max(1, Math.min(7, s.hands[viewer ?? 0]?.length || 1))}" aria-label="Deine Hand">${hand}</div>
    <div class="actions">${actions}</div>
  </div>`;
}

function renderSW(s, viewer, ui) {
  const my = viewer !== null && s.cur === viewer && s.phase !== 'over';
  const table = s.table.map((cid) => face(cid, { cls: ui.swapTable === cid ? 'sel' : my ? 'playable' : '', attrs: `data-k="table" data-id="${cid}"`, button: my, aria: `Mitte: ${label(cid)}` })).join('');
  let hand = '', val = '';
  if (viewer !== null) {
    hand = s.hands[viewer].map((cid) => face(cid, { cls: ui.swapHand === cid ? 'sel' : '', attrs: `data-k="hand" data-id="${cid}"`, button: my, aria: `${label(cid)}` })).join('');
    val = `<p class="value">Dein Wert: <b>${SW.fmtValue(SW.handValue(s.hands[viewer]))}</b></p>`;
  } else hand = `<p class="hidden-hand">Hände verdeckt</p>`;
  let actions = '';
  if (my) {
    const kn = SW.canKnock(s);
    actions = `<button class="btn" data-act="sw" data-a="swapAll">Alle tauschen</button><button class="btn" data-act="sw" data-a="pass">Schieben</button>` +
      `<button class="btn ${kn ? '' : 'disabled'}" data-act="sw" data-a="knock" ${kn ? '' : 'aria-disabled="true"'}>Klopfen</button>`;
  }
  const info = `Runde ${s.round} · Stapel: ${s.stock.length}${s.knocker !== null ? ` · ${vb(s, s.knocker, 'hast', 'hat')} geklopft` : ''}`;
  return `<div class="multi g-schwimmen">
    <div class="seats">${seatsHTML('schwimmen', s, viewer)}</div>
    <p class="info">${info}</p>
    <div class="center table3" aria-label="Mitte">${table}</div>
    <p class="last" aria-live="polite">${lastText('schwimmen', s)}</p>
    <p class="turn ${my ? 'mine' : ''}" aria-live="polite">${turnText('schwimmen', s, viewer)}</p>
    <div class="hand three" aria-label="Deine Hand">${hand}</div>${val}
    <div class="actions">${actions}</div>
  </div>`;
}

// Tippen auf Tischelemente. Gibt {action} | {wishFor} | {ui} | {msg} zurück.
export function tap(game, s, viewer, ui, el) {
  if (viewer === null || s.cur !== viewer || s.phase === 'over') return {};
  const k = el.dataset.k, cid = el.dataset.id;
  if (game === 'maumau') {
    const L = MM.legalActions(s);
    if (k === 'draw') { const a = L.find((x) => x.t === 'draw'); return a ? { action: a } : { msg: 'Ziehen ist gerade nicht möglich.' }; }
    if (k === 'hand') {
      const plays = L.filter((a) => a.t === 'play' && a.card === cid);
      if (!plays.length) {
        if (s.phase === 'penalty') return { msg: 'Erst die Strafe ausführen.' };
        if (s.phase === 'drawn') return { msg: 'Jetzt darf nur die gezogene Karte gelegt werden.' };
        return { msg: s.wish ? `Diese Karte passt nicht – gewünscht ist ${SUIT_NAME[s.wish]}.` : 'Diese Karte passt nicht.' };
      }
      if (plays[0].wish) return { wishFor: cid };
      return { action: plays[0] };
    }
    return {};
  }
  const u = { swapHand: ui.swapHand || null, swapTable: ui.swapTable || null };
  if (k === 'hand') u.swapHand = u.swapHand === cid ? null : cid;
  if (k === 'table') u.swapTable = u.swapTable === cid ? null : cid;
  if (u.swapHand && u.swapTable) return { action: { t: 'swap', hand: u.swapHand, table: u.swapTable } };
  return { ui: u };
}

export function button(game, s, a) {
  const L = ENGINES[game].legalActions(s);
  const act = L.find((x) => x.t === a);
  if (!act) return { msg: a === 'knock' ? 'Klopfen geht erst, wenn jeder einmal dran war – und nur einmal pro Runde.' : 'Nicht möglich.' };
  return { action: act };
}

export function wishActions(s, cid) { return SUITS.map((w) => ({ t: 'play', card: cid, wish: w })); }

export function resultHTML(game, s) {
  if (game === 'maumau') {
    const w = s.winner;
    const title = isDu(s, w) ? 'Du hast gewonnen!' : `${nm(s, w)} gewinnt!`;
    const rows = s.seats.map((p, i) => `<tr class="${i === w ? 'win' : ''}"><td>${esc(p.name)}</td><td>${i === w ? 'Sieger' : `${s.hands[i].length} Karten übrig`}</td></tr>`).join('');
    return { title, body: `<table class="score">${rows}</table>` };
  }
  const r = s.result;
  const reason = { klopfen: 'Nach dem Klopfen ist die letzte Runde vorbei.', einunddreissig: '31! Die Runde endet sofort.', stapelleer: 'Der Stapel reicht nicht für neue Mittelkarten.' }[s.endReason] || '';
  let title;
  if (r.draw) title = 'Unentschieden';
  else if (r.winners.length === 1) title = isDu(s, r.winners[0]) ? 'Du gewinnst die Runde!' : `${nm(s, r.winners[0])} gewinnt die Runde!`;
  else title = 'Geteilter Sieg';
  const rows = s.seats.map((p, i) => {
    const tag = r.winners.includes(i) && !r.draw ? 'Sieg' : r.losers.includes(i) ? 'schwimmt' : '';
    return `<tr class="${tag === 'Sieg' ? 'win' : tag ? 'lose' : ''}"><td>${esc(p.name)}</td><td class="mini-hand">${s.hands[i].map((c) => face(c, { cls: 'tiny' })).join('')}</td><td><b>${SW.fmtValue(r.values[i])}</b></td><td>${tag}</td></tr>`;
  }).join('');
  return { title, body: `<p>${reason}</p><table class="score">${rows}</table>` };
}
