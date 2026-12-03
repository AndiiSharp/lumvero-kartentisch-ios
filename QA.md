# QA – Lumvero Kartentisch 1.0.0

Stand: 03.12.2026. Jede Zeile: Plattform · Gerät · Version/Build · erwartet · tatsächlich · Status.

## Prüfumgebungen

| Kürzel | Plattform | Gerät | App |
|---|---|---|---|
| A | Android 16 (API 36) | Emulator „Kartentisch_Small“ (Nexus-5-Profil, 1080×1920), Serial emulator-5600 | Release-APK 1.0.0 (versionCode 1), v2-signiert, CN=Lumvero Studio |
| W | Web (Chromium) | 375×667 (iPhone SE-Größe), lokaler Testserver | Stand des www/-Ordners |
| I | iOS-Simulator | iPhone „Pro Max“ (6,9") und kleines iPhone, GitHub Actions macOS, Xcode latest-stable | Release-Simulator-Build 1.0.0, Lauf siehe unten |
| N | Node 26 | – | Engine-Tests `npm test` |

Finales APK: `android/app/build/outputs/apk/release/app-release.apk`, 3 343 632 Bytes,
SHA-256 `4799AD05FBDB750BCF124420135A9704766FF39EE6C44AADBF15389BF1EE6421`,
Signaturzertifikat SHA-256 `f91f6c4e74aba5ee764dd30ce47fc4c6820d19d0cc3fe8714db7639d8b77122a`.
Berechtigungen laut aapt2: nur die von AndroidX erzeugte `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`; **kein INTERNET**.

## Matrix

| # | Fall | Pl. | Build | Erwartet | Tatsächlich | Status |
|---|---|---|---|---|---|---|
| 1 | Engine-Tests inkl. Fuzzing (~150 000 Solo-Züge, 1 800 Mehrspieler-Partien 2/3/4 Plätze) | N | – | alle grün, jede Partie endet | 24/24 grün, alle Partien beendet | OK |
| 2 | Klondike Seed 12 komplett über die Oberfläche | A | final (Beschriftungen neu) | „Gewonnen!“ | 114 Züge, „Gewonnen!“ | OK |
| 3 | FreeCell Seed 303 komplett, **Flugmodus** | A | final (SHA oben) | „Gewonnen!“ | 108 Züge, „Gewonnen!“ | OK |
| 4 | Spider Seed 21 komplett, Flugmodus | A | final (SHA oben, Beschriftungs-Tipps) | „Gewonnen!“, 8/8 Folgen | 100 Züge, „Gewonnen!“, Folgen 8/8 | OK |
| 5 | Mau-Mau gegen Bot bis Ergebnis | A | Vorversion | Ergebnis + Revanche | „Du hast gewonnen!“ | OK |
| 6 | Schwimmen gegen 2 Bots bis Ergebnis | A | final-1 | Ergebnis + Revanche | „Bot 2 gewinnt die Runde!“ nach Klopfen | OK |
| 7 | Schwimmen 2 Menschen + Bot: Übergabe | A | final-1 | keine Kartenwerte sichtbar oder im Bedienungshilfen-Baum | Baum enthält nur „Weitergeben an / Spieler 1 / Bereit“ | OK |
| 8 | dto. App-Wechsel nach „Bereit“ | A | final-1 | danach wieder Übergabe | „Weitergeben an“ | OK |
| 9 | dto. Neustart (force-stop) | A | final-1 | Übergabe, gleicher Stand | Übergabe, gleicher Stand | OK |
| 10 | dto. bis Ergebnis | A | final-1 | Ergebnis | „Geteilter Sieg“ (Gleichstand geteilt) | OK |
| 11 | Neustart bei offener Strafe (Mau-Mau Seed 1, Startkarte ♦7) | A | final-2 | gleicher Stand, Strafe nicht doppelt | Stapel 21, 5 Karten, Strafknopf unverändert | OK |
| 12 | Strafe annehmen → Home → beenden → Start (Bot war dran) | A | final-2 | Strafe 1×, Botzug 1× | 9 Karten (7+2), Bot 4→3 Karten, genau ein „Bot 1 legt ♥K“, Stand nach 3 s unverändert | OK |
| 13 | Harter Abbruch < 4 s nach einem Zug **ohne** Hintergrund | A | final-2 | kein doppelter Zug | letzter Zug verworfen, Stand davor schlüssig | Grenze (s. u.) |
| 14 | Kaltstart offline, Züge, force-stop, Fortsetzen | A | final | gleicher Stand, nicht neu gemischt | identische Karten/Stapel | OK |
| 15 | App-Umschalter-Datenschutz | A | vor Fix | keine Hand im Umschalter | **Hand sichtbar** (Live-Kachel) | Fehler → behoben |
| 16 | dto. nach Fix (Abdeckung bei Fokusverlust/Pause + `setRecentsScreenshotEnabled(false)`) | A | final | einfarbige Fläche | „Lumvero Kartentisch“-Fläche bzw. leere Kachel | OK |
| 17 | Kleiner Bildschirm, 5 Handkarten | A | vor Fix | Aktionsknopf sichtbar | Hand brach um, Knopf unter Leiste | Fehler → behoben |
| 18 | dto. nach Fix | A | final | eine Reihe, Knopf sichtbar | eine Reihe, Knopf sichtbar | OK |
| 19 | Schrift 130 % (font_scale 1.3), Übersicht | A | final | lesbar, nichts abgeschnitten | lesbar, Kacheln wachsen | OK |
| 20 | Schrift 130 %, Mau-Mau mit 9 Karten | A | final | Aktion immer erreichbar | „Ziehen“ fest über der Leiste; 2. Kartenreihe per Scrollen | OK (Grenze) |
| 21 | Zurück-Taste aus Partie | A | vor Fix | Übersicht | App wurde geschlossen | Fehler → behoben |
| 22 | dto. nach Fix | A | final | 1× → Übersicht, 2× → verlassen | wie erwartet | OK |
| 23 | Text „Du hat geklopft“ | A | vor Fix | „Du hast geklopft“ | falsch | Fehler → behoben |
| 24 | Übergabe ohne Kartenflackern, Reload | W | – | 0 Kartenflächen im DOM | 0 | OK |
| 25 | Blur erzwingt Übergabe | W | – | Übergabe | Übergabe | OK |
| 26 | Bube-Wunsch, Bot spielt | W | – | Dialog, Wunsch angezeigt | wie erwartet | OK |
| 27 | iOS: Übersicht, FreeCell 303, Klondike 12, Spider 21, Mau-Mau gegen Bot, Schwimmen-Übergabe inkl. Neustart; kleines iPhone | I | Lauf 2 | alle Abläufe grün | FreeCell vollständig gespielt; Abbruch nur an Screenshot-Pfad (Maestro-Regel) und Spider-Start | Fehler im Testskript → behoben |
| 28 | dto. (9 Abläufe: groß 6, klein 3) | I | Lauf 47178820493, Xcode 26.3, macOS-15-Intel; Build 7 | alle grün, Screenshots | 9/9 OK, FreeCell/Klondike/Spider „Gewonnen!“, Mau-Mau-Ergebnis, Übergabe auch nach Neustart; kleines iPhone lesbar | OK |
| 29 | Upload + Verarbeitung | I | Build 7 | hochgeladen, VALID, keine Exportverschlüsselung | „Upload succeeded“, `VALID`, `usesNonExemptEncryption=false` | OK |

## Dokumentierte Grenzen

- **Speichern bei hartem Abbruch:** Der Spielstand wird vor jedem Zeichnen in den WebView-Speicher geschrieben. Der
  WebView schreibt verzögert auf die Platte. Wird der Prozess innerhalb weniger Sekunden nach einem Zug hart beendet,
  ohne dass die App in den Hintergrund ging, kann dieser letzte Zug fehlen. Der Stand ist dann der schlüssige Stand
  davor: nichts doppelt, nicht neu gemischt. Beim normalen Weg (Home/App-Wechsel, danach Beenden) blieb der Zug erhalten (#12).
- **App-Umschalter Android:** `setRecentsScreenshotEnabled(false)` gibt es erst ab Android 13. Die zusätzliche
  Abdeckfläche wirkt auf allen Versionen, sobald die App den Fokus verliert. Bildschirmfotos sind bewusst nicht
  gesperrt (kein FLAG_SECURE). Wer bei aufgedeckter Hand selbst ein Bildschirmfoto macht, sieht die Hand.
- **App-Umschalter iOS:** Beim Verlassen deckt eine einfarbige Ansicht das Fenster ab (`sceneWillResignActive`). Im
  Simulator ist der App-Umschalter nicht automatisiert prüfbar; geprüft ist, dass die Web-Oberfläche danach wieder die
  Übergabe zeigt.
- **Systemsicherung:** Android-Auto-Backup (`allowBackup=true`) kann Spielstände im Rahmen der Gerätesicherung des
  Nutzers sichern. Die App selbst lädt nichts hoch.
- **Große Schrift + viele Karten:** Ab etwa 8 Handkarten bei 130 % Schrift muss die zweite Kartenreihe gescrollt
  werden; die Aktionsknöpfe bleiben immer sichtbar.
