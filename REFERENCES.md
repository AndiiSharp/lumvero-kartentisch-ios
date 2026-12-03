# Referenzanalyse – Lumvero Kartentisch

Grundlage: die öffentlichen Store-Einträge (Beschreibungstext und Angaben), abgerufen am 03.12.2026.
Keine der Apps wurde installiert, dekompiliert oder kopiert. Code, Screens, Kartensätze, Sounds,
Marken und Texte wurden nicht übernommen. „Beobachtet“ heißt hier: so steht es im Store-Eintrag;
es ist kein Laufzeittest.

| # | App (Quelle) | Beobachtet | Übernommenes Muster | Bewusst anders |
|---|---|---|---|---|
| 1 | Grand Solitaire Collection – https://apps.apple.com/app/id599544046 | Große Sammlung von Patience-Varianten, offline spielbar, kostenlos. Werbung lässt sich per In-App-Kauf abschalten. | Eine Übersicht als Startpunkt für mehrere Spiele | Nur fünf feste Spiele statt einer langen Liste; nie Werbung, kein Kauf |
| 2 | Solitaire (MobilityWare) – https://apps.apple.com/app/id359917414 | Klassisches Klondike, kostenlos, optionales Abo gegen Werbung. FreeCell und Spider gibt es vom selben Anbieter als eigene Apps. | Klondike mit „1 Karte ziehen“ als einfacher Einstieg | Alle Spiele in einer App, kein Abo, kein Konto |
| 3 | Solitaire Games: 5 Card Pack – https://apps.apple.com/us/app/-/id6504647250 | Fünf Patiencen (Klondike, Spider, FreeCell, Pyramide, TriPeaks) in einer App, offline spielbar. | Fünf gleichrangige Kacheln, jede mit eigenem Spielstand | Mischt Solo-Patiencen mit Mehrspieler-Spielen (Mau-Mau, Schwimmen); komplett auf Deutsch |
| 4 | Mau Mau – Das Kartenspiel – https://apps.apple.com/de/app/mau-mau-das-kartenspiel/id439275253 | Offline gegen den Computer oder online in Räumen mit bis zu 6 Spielern. Kostenlos mit In-App-Käufen, werbefrei nur per Abo. | Offline-Partie gegen Computergegner als Standard | Kein Online-Modus; eine schriftlich festgelegte Hausregel (RULES.md) statt wählbarer Regelvielfalt |
| 5 | Play Mau Mau – https://apps.apple.com/app/id6755611524 | Nur offline, Computergegner, mehrere lokale Spielerprofile; laut Eintrag ohne Werbung, Konto und Tracking. | Datenschutzhaltung: keine Konten, keine Analyse, keine Netzwerkzugriffe | Statt Profilen Weitergabe an einem Gerät mit Übergabebildschirm, der alle Hände verdeckt (auch nach Neustart) |
| 6 | Schwimmen \| 31 \| Hosn Obe – https://apps.apple.com/DE/app/id1207752026 | Gegen den Computer oder online mit bis zu drei Freunden; Werbung und In-App-Käufe. Der Anbieter verweist auf viele regionale Varianten. | Regelvarianten offen benennen und in der Hilfe erklären | Genau eine dokumentierte Variante (31 sofort, Klopfen erst nach einer Runde, Feuer = 30,5); nur lokal, ohne Werbung |

## Drei daraus abgeleitete Gestaltungsentscheidungen

1. **Wenige Tipps bis zum Spiel:** Solo-Spiele starten mit einem Tipp auf „Spielen“. Mau-Mau und Schwimmen brauchen
   einen Zwischenschritt (Plätze: Mensch oder Bot), sonst nichts.
2. **Legale Ziele sichtbar machen:** Nach dem Antippen einer Karte werden nur die erlaubten Ziele hervorgehoben.
   Grundlage ist dieselbe Liste legaler Aktionen, die auch Hinweis und Bots verwenden. Ziehen ist nicht nötig.
3. **Automatisch speichern, pro Spiel getrennt:** Jeder Zug wird vor dem Zeichnen gespeichert. Eine neue Partie
   überschreibt einen laufenden Spielstand erst nach Rückfrage. Beschädigte Spielstände werden angezeigt und nie
   stillschweigend geladen.
