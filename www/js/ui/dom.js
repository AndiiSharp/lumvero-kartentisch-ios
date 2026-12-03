import { card, SUIT_SYM, rankShort, label } from '../core/cards.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Kartenvorderseite. Farbe (rot/schwarz) UND Symbol unterscheiden die Farben.
export function face(id, { cls = '', attrs = '', button = false, aria } = {}) {
  const c = card(id), sym = SUIT_SYM[c.suit];
  const role = button ? 'role="button" tabindex="0"' : 'role="img"';
  return `<div class="card face ${c.red ? 'red' : 'black'} s-${c.suit} ${cls}" ${role} aria-label="${esc(aria || label(id))}" ${attrs}>` +
    `<span class="ci" aria-hidden="true"><b>${rankShort(c.rank)}</b><i>${sym}</i></span><span class="cc" aria-hidden="true">${sym}</span></div>`;
}
export function back({ cls = '', attrs = '', aria = 'verdeckte Karte', button = false } = {}) {
  const role = button ? 'role="button" tabindex="0"' : 'role="img"';
  return `<div class="card back ${cls}" ${role} aria-label="${esc(aria)}" ${attrs}><span class="bm" aria-hidden="true">L</span></div>`;
}
export function slot({ cls = '', attrs = '', text = '', aria = 'leerer Platz', button = true } = {}) {
  const role = button ? 'role="button" tabindex="0"' : 'role="img"';
  return `<div class="card slot ${cls}" ${role} aria-label="${esc(aria)}" ${attrs}><span aria-hidden="true">${esc(text)}</span></div>`;
}
export const short = (id) => { const c = card(id); return `${SUIT_SYM[c.suit]}${rankShort(c.rank)}`; };
