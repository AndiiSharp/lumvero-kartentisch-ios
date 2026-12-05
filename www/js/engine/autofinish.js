// Automatisch beenden (Klondike, FreeCell): nur anbieten, wenn reine Ablagezüge die Partie sicher gewinnen.
// Nutzt ausschließlich legalActions/apply der Engine, erfindet also keine eigenen Regeln.

const toFound = (a) => a.t === 'move' && a.to.k === 'found' && a.from.k !== 'found';

// Liefert die Zugfolge bis zum Sieg oder null, wenn reine Ablagezüge nicht reichen.
export function finishPlan(E, state) {
  if (!E.isWon || E.isOver(state)) return null;
  // Klondike: nur bei leerem Talon/Abwurf und ohne verdeckte Karten – sonst wäre Ziehen nötig.
  if (state.stock && state.waste && (state.stock.length || state.waste.length)) return null;
  if (state.tab.some((col) => col.some((x) => x && typeof x === 'object' && !x.up))) return null;
  const steps = [];
  let s = state;
  for (let guard = 0; guard < 60 && !E.isWon(s); guard++) {
    const a = E.legalActions(s).find(toFound);
    if (!a) return null;
    s = E.apply(s, a);
    steps.push(a);
  }
  return E.isWon(s) ? { steps, state: s } : null;
}
