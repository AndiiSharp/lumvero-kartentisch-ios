// Kurze Spielhilfe – deckt sich mit RULES.md.
export const GAMES = [
  { id: 'klondike', name: 'Klondike', mode: 'solo', tag: 'Solo', blurb: 'Der Solitär-Klassiker, eine Karte ziehen.' },
  { id: 'spider', name: 'Spider', mode: 'solo', tag: 'Solo', blurb: 'Eine Farbe, zwei Decks, zehn Spalten.' },
  { id: 'freecell', name: 'FreeCell', mode: 'solo', tag: 'Solo', blurb: 'Alle Karten offen, vier freie Zellen.' },
  { id: 'maumau', name: 'Mau-Mau', mode: 'multi', tag: '2–4 Spieler', blurb: 'Farbe oder Wert bedienen, Bube wünscht.' },
  { id: 'schwimmen', name: 'Schwimmen', mode: 'multi', tag: '2–4 Spieler', blurb: '31 sammeln – tauschen, schieben, klopfen.' },
];

export const HELP = {
  klondike: {
    ziel: 'Alle 52 Karten nach Farben von Ass bis König auf die vier Ablagestapel oben rechts legen.',
    zug: [
      'Karte antippen, dann das Ziel antippen. Mögliche Ziele leuchten auf. Nochmals auf die gewählte Karte tippen legt sie automatisch ab, wenn möglich.',
      'In den Spalten absteigend und abwechselnd rot/schwarz anlegen; ganze offene Reihen lassen sich mitnehmen.',
      'Talon oben links antippen: eine Karte ziehen. Ist er leer, beginnt ein neuer Umlauf (unbegrenzt).',
    ],
    sonder: ['In eine leere Spalte darf nur ein König (oder eine Reihe mit König vorn).', 'Verdeckte Karten werden automatisch aufgedeckt.'],
  },
  spider: {
    ziel: 'Acht vollständige Folgen von König bis Ass bilden. Fertige Folgen werden automatisch entfernt.',
    zug: [
      'Karte antippen, dann die Zielspalte. Bewegt wird die Karte samt der lückenlos absteigenden Folge darüber.',
      'Angelegt wird auf eine Karte, die genau um 1 höher ist. In eine leere Spalte passt jede Karte.',
      'Stapel oben links antippen: je eine neue Karte auf jede Spalte.',
    ],
    sonder: ['Austeilen nur, wenn keine Spalte leer ist (Ausnahme: weniger als 10 Karten im Tableau).'],
  },
  freecell: {
    ziel: 'Alle 52 Karten nach Farben von Ass bis König auf die Ablagestapel oben rechts legen.',
    zug: [
      'Karte antippen, dann Ziel antippen: Spalte (absteigend, rot/schwarz abwechselnd), freie Zelle oder Ablagestapel.',
      'Nochmals auf die gewählte Karte tippen legt sie automatisch ab, wenn möglich.',
    ],
    sonder: ['Mehrere Karten auf einmal nur so viele, wie es freie Zellen und leere Spalten erlauben: (freie Zellen + 1) × 2 hoch leere Spalten. Eine leere Zielspalte zählt nicht mit.'],
  },
  maumau: {
    ziel: 'Als Erster alle Handkarten ablegen.',
    zug: [
      'Lege eine Karte gleicher Farbe oder gleichen Werts auf die Ablage – passende Karten sind hervorgehoben.',
      'Oder „Ziehen“: Passt die gezogene Karte, darfst du sie sofort legen, sonst „Weiter“.',
    ],
    sonder: [
      'Bube: auf jede Karte außer einen Buben; du wünschst dir eine Farbe.',
      'Sieben: Der Nächste zieht 2 Karten und setzt aus. Keine Strafstapelung.',
      'Acht: Der Nächste setzt aus.',
      'Startkarte 7 oder 8 trifft Platz 1. Leerer Stapel: Ablage wird neu gemischt.',
      'Die letzte Karte darf eine Sonderkarte sein – das Spiel endet sofort. Kein „Mau“ nötig.',
    ],
  },
  schwimmen: {
    ziel: 'Am Rundenende den höchsten Handwert haben. Der niedrigste Wert „schwimmt“.',
    zug: [
      'Eine Handkarte antippen, dann eine Karte der Mitte: die beiden werden getauscht.',
      '„Alle tauschen“, „Schieben“ (nichts tun) oder „Klopfen“ (letzte Runde ansagen).',
    ],
    sonder: [
      'Werte: 7–10 nach Zahl, Bube/Dame/König 10, Ass 11. Es zählen nur Karten derselben Farbe.',
      'Drilling (drei gleiche Werte) = 30½. Höchstwert 31 beendet die Runde sofort.',
      'Klopfen erst, wenn jeder einmal dran war. Danach ist jeder andere noch genau einmal am Zug.',
      'Schieben alle nacheinander, kommen drei neue Karten in die Mitte; ist der Stapel leer, wird abgerechnet.',
    ],
  },
};
