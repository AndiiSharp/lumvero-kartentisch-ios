# Lumvero Kartentisch – Regelblatt (verbindlich für Engine und Hilfe)

Gilt für Version 1.0. Jede Regel hier ist genau so in `www/js/engine/*.js` umgesetzt
und in der Spielhilfe (`www/js/rules.js`) kurz wiedergegeben. Es gibt keine
Variantenauswahl und keine versteckten Varianten.

Kartenbezeichnungen: Farben Kreuz ♣, Pik ♠ (schwarz), Herz ♥, Karo ♦ (rot).
Werte A, 2–10, B (Bube), D (Dame), K (König).

---

## A. Klondike

**Aufbau.** 52 Karten, gemischt. Sieben Spalten: Spalte 1 erhält 1 Karte, Spalte 7
erhält 7 Karten; jeweils nur die oberste offen. Restliche 24 Karten verdeckt im Talon.
Vier leere Ablagestapel.

**Legale Aktionen.**
1. *Ziehen:* oberste Talonkarte offen auf den Ablagestapel neben dem Talon (Abwurf). Je eine Karte.
2. *Umlauf:* Ist der Talon leer und liegt mindestens eine Karte im Abwurf, wird der Abwurf
   umgedreht wieder zum Talon (Reihenfolge bleibt erhalten). Unbegrenzt viele Umläufe.
3. *Auf Spalte legen:* eine offene Karte oder eine offene Reihe (von einer offenen Karte bis
   zum Spaltenende) auf eine Spalte, deren oberste Karte offen, um genau 1 höher und von der
   anderen Farbe (rot/schwarz) ist. Quelle: Spalte, Abwurf (nur oberste Karte) oder Ablagestapel
   (nur oberste Karte).
4. *Leere Spalte:* nur ein König oder eine Reihe, die mit einem König beginnt.
5. *Ablegen:* einzelne oberste Karte von Spalte oder Abwurf auf den Ablagestapel ihrer Farbe;
   Ass auf leeren Stapel, danach jeweils der nächsthöhere Wert bis König.

**Spezialfälle.** Wird die oberste offene Karte einer Spalte entfernt und liegt darunter eine
verdeckte, wird diese automatisch aufgedeckt (Teil desselben Zugs). Talon und Abwurf leer:
Ziehen nicht möglich.

**Ende.** Sieg, sobald alle 52 Karten auf den vier Ablagestapeln liegen. Aufgeben ist jederzeit
möglich und gilt als Niederlage.

**Abrechnung.** Sieg/Niederlage und Anzahl der Züge. Keine Punkte.

---

## B. Spider (eine Kartenfarbe)

**Aufbau.** Zwei Decks, nur Pik: 8 × (A–K) = 104 Karten, gemischt. Zehn Spalten: Spalten 1–4 je
6 Karten, Spalten 5–10 je 5 Karten (54 Karten), jeweils nur die oberste offen. 50 Karten bilden
die Ziehreihen (5 × 10).

**Legale Aktionen.**
1. *Verschieben:* eine offene Karte samt allen darüberliegenden Karten, sofern diese eine
   lückenlos absteigende Folge bilden (z. B. 9-8-7), auf eine Spalte, deren oberste Karte offen
   und genau 1 höher ist als die unterste bewegte Karte.
2. *Leere Spalte:* jede bewegliche Folge (auch eine einzelne Karte beliebigen Werts) darf in eine
   leere Spalte gelegt werden.
3. *Ziehreihe austeilen:* je eine offene Karte auf jede der zehn Spalten. Nur erlaubt, wenn noch
   Ziehreihen übrig sind **und keine Spalte leer ist**.

**Spezialfälle.**
- Ausnahme zum Austeilen: Liegen im gesamten Tableau weniger als 10 Karten, darf trotz leerer
  Spalten ausgeteilt werden (sonst könnte die Partie unlösbar blockieren).
- Komplette Folge: Liegt am Ende einer Spalte eine offene, lückenlose Folge K bis A (13 Karten),
  wird sie nach dem Zug bzw. nach dem Austeilen sofort automatisch entfernt.
- Danach wird eine verdeckte oberste Karte automatisch aufgedeckt.

**Ende.** Sieg nach acht entfernten vollständigen Folgen. Aufgeben gilt als Niederlage.

**Abrechnung.** Sieg/Niederlage, Anzahl Züge, entfernte Folgen.

---

## C. FreeCell

**Aufbau.** 52 offene Karten, gemischt, reihum auf acht Spalten (Spalten 1–4: 7 Karten,
Spalten 5–8: 6 Karten). Vier freie Zellen, vier Ablagestapel, alle leer.

**Legale Aktionen.**
1. *In freie Zelle:* oberste Karte einer Spalte in eine leere Zelle (eine Karte pro Zelle).
2. *Ablegen:* oberste Karte einer Spalte oder eine Zellenkarte auf den Ablagestapel ihrer Farbe
   (Ass zuerst, dann aufsteigend bis König).
3. *Auf Spalte legen:* Zellenkarte oder Folge auf eine Spalte, deren oberste Karte um 1 höher und
   von der anderen Farbe ist; in eine leere Spalte jede Karte/Folge.
4. *Mehrkartenzug:* eine Folge (absteigend, wechselnde Farben) von n Karten ist nur erlaubt, wenn
   n ≤ (freie Zellen + 1) × 2^(leere Spalten). Die leere Zielspalte zählt dabei **nicht** als
   Hilfsspalte. Damit ist jeder Mehrkartenzug in legale Einzelzüge zerlegbar.

**Spezialfälle.** Karten vom Ablagestapel werden nicht zurückgenommen. Es gibt kein automatisches
Ablegen; erneutes Antippen einer gewählten Karte legt sie, wenn möglich, ab.

**Ende.** Sieg mit allen 52 Karten auf den Ablagestapeln. Aufgeben gilt als Niederlage.

**Abrechnung.** Sieg/Niederlage und Anzahl der Züge.

---

## D. Mau-Mau (Lumvero-Hausregel)

**Aufbau.** 32 Karten (7, 8, 9, 10, B, D, K, A in vier Farben), gemischt. 2–4 Plätze, je Mensch
oder Bot, mindestens ein Mensch. Jeder erhält 5 Karten. Die nächste Karte wird offen als
Startkarte ausgelegt, der Rest ist der Nachziehstapel. Platz 1 beginnt, Zugreihenfolge im
Uhrzeigersinn (Platz 1 → 2 → 3 → 4 → 1).

**Legale Aktionen am Zug.**
1. *Legen:* eine Karte gleicher Farbe oder gleichen Werts wie die oberste Ablagekarte.
2. *Bube:* darf auf jede Karte gelegt werden, **außer auf einen Buben**. Wer einen Buben legt,
   wünscht sich eine Farbe (Pflicht, Teil desselben Zugs). Bis zur nächsten gelegten Karte gilt
   nur die gewünschte Farbe (Buben dann nicht erlaubt).
3. *Ziehen:* statt zu legen eine Karte vom Nachziehstapel ziehen (auch wenn man legen könnte).
   Passt die gezogene Karte, darf genau diese sofort gelegt werden; sonst oder freiwillig
   „Weiter“ – der Zug endet.
4. *Passen:* nur wenn weder Nachziehstapel noch mischbare Ablagekarten vorhanden sind und keine
   Karte gelegt werden kann bzw. soll.

**Sonderkarten.**
- **Sieben:** Der nächste Spieler muss 2 Karten ziehen und setzt aus. Keine Strafstapelung
  (er kann nicht mit einer Sieben antworten).
- **Acht:** Der nächste Spieler setzt aus.
- Die Strafe wird zu Beginn des Zugs des Betroffenen angezeigt und mit einer Bestätigung
  („2 Karten ziehen“ bzw. „Aussetzen“) ausgeführt; danach ist der übernächste Spieler am Zug.

**Spezialfälle.**
- *Startkarte Sieben:* Platz 1 zieht 2 Karten und setzt aus. *Startkarte Acht:* Platz 1 setzt aus.
  *Startkarte Bube:* kein Wunsch; es gilt die Farbe des Buben (kein Bube darauf).
- *Leerer Nachziehstapel:* Alle Ablagekarten außer der obersten werden gemischt und bilden den
  neuen Nachziehstapel. Reicht das nicht, zieht man so viele Karten wie vorhanden.
- Kein „Mau“-Knopf, keine Ansage, keine Strafe für vergessene Ansagen.

**Ende.** Wer seine letzte Karte legt, gewinnt sofort – auch mit einer Sonderkarte; deren Wirkung
entfällt dann. Ein letzter Bube braucht keinen Wunsch.

**Abrechnung.** Sieger und Restkartenzahl aller Mitspieler. Revanche mit derselben Besetzung.

---

## E. Schwimmen (31)

**Aufbau.** 32 Karten (7–A), gemischt. 2–4 Plätze, je Mensch oder Bot, mindestens ein Mensch.
Jeder erhält 3 verdeckte Handkarten, 3 Karten liegen offen in der Mitte, der Rest ist der Stapel.
Platz 1 beginnt, Reihenfolge im Uhrzeigersinn.

**Kartenwerte.** 7–10 nach Augenzahl, B/D/K je 10, Ass 11.

**Handwert.** Gezählt werden nur Karten **derselben Farbe**; maßgeblich ist die beste Farbe
(z. B. ♥A ♥K ♣9 = 21). **Drilling** (drei Karten gleichen Werts, z. B. drei Damen) = 30½.
Höchstwert **31** = Ass + zwei Zehnerkarten derselben Farbe.

**Legale Aktionen am Zug.**
1. *Eine Karte tauschen:* eine Handkarte gegen eine Mittelkarte.
2. *Alle tauschen:* alle drei Handkarten gegen die drei Mittelkarten.
3. *Schieben (passen):* nichts tauschen.
4. *Klopfen:* nichts tauschen und die letzte Runde ankündigen. Erlaubt erst, wenn jeder Platz
   mindestens einmal am Zug war, und nur, wenn noch niemand geklopft hat.

**Spezialfälle.**
- *31:* Hat ein Spieler nach seinem Tausch 31, endet die Runde sofort. Hat jemand schon nach dem
  Austeilen 31, endet die Runde vor dem ersten Zug.
- *Letzte Runde nach Klopfen:* Jeder andere Platz ist noch genau einmal am Zug (Klopfen nicht mehr
  möglich); danach endet die Runde.
- *Vollständige Passrunde:* Schieben alle Plätze nacheinander, ohne dass dazwischen getauscht oder
  geklopft wurde, werden die drei Mittelkarten aus dem Spiel genommen und drei neue vom Stapel
  aufgedeckt. Liegen dafür weniger als 3 Karten im Stapel, endet die Runde sofort mit Abrechnung.

**Ende und Abrechnung.** Alle Hände werden aufgedeckt. Höchster Handwert gewinnt; bei Gleichstand
teilen sich alle Höchsten den Sieg. Niedrigster Handwert „schwimmt“ (verliert); bei Gleichstand
schwimmen alle Niedrigsten. Haben alle denselben Wert: Unentschieden.
V1 spielt einzelne Runden mit Revanche – keine Leben, keine Einsätze, kein Geld.

---

## Gemeinsames

- Normale Partien werden mit einem Zufallsseed gemischt (Kryptozufall des Geräts); Tests nutzen feste Seeds.
  Es wird nicht versprochen, dass Solitär-Partien lösbar sind.
- Solo-Spiele: „Rückgängig“ (letzter Zug, mehrfach) und „Hinweis“ (markiert einen legalen Zug).
- Mehrspieler-Spiele: kein Rückgängig. Bots sehen nur ihre eigene Hand und öffentliche Karten.
