// Erzeugt Support- und Datenschutzseite (DE + EN) für GitHub Pages (Ordner docs/).
// node tools/make-legal.mjs <kontakt.json>   – Kontaktdaten werden nicht erfunden, sondern aus der Datei gelesen.
import fs from 'node:fs';
const k = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const contact = `${esc(k.name)}<br>${esc(k.strasse)}<br>${esc(k.plz_ort)}<br>${esc(k.land)}<br>E-Mail: <a href="mailto:${esc(k.email)}">${esc(k.email)}</a>`;
const name = 'Lumvero Kartentisch';
const de = 'Lumvero Kartentisch funktioniert vollständig offline und nutzt keine Internetverbindung. Die App erhebt, speichert und überträgt keine personenbezogenen Daten an uns oder Dritte. Es gibt kein Benutzerkonto, keine Werbung, keine In-App-Käufe und keine Analyse- oder Tracking-Dienste. Spielstände und die Besetzung der Plätze (Mensch oder Bot, Namen wie „Spieler 1“) werden ausschließlich lokal auf diesem Gerät gespeichert und beim Löschen der App entfernt. Die App fordert keine Berechtigungen für Standort, Kontakte, Kamera, Mikrofon oder Mitteilungen an.';
const en = 'Lumvero Kartentisch works completely offline and does not use an internet connection. The app does not collect, store or transmit any personal data to us or third parties. There is no user account, no advertising, no in-app purchases and no analytics or tracking services. Saved games and the seat setup (human or bot, names such as “Spieler 1”) are stored only on this device and are removed when you delete the app. The app does not request access to location, contacts, camera, microphone or notifications.';
const css = 'body{font-family:-apple-system,system-ui,Segoe UI,Roboto,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.55;color:#1d2a33}h1{font-size:28px}h2{margin-top:36px}a{color:#0a66c2}.muted{color:#666;font-size:14px}nav a{margin-right:14px}@media (prefers-color-scheme:dark){body{background:#111;color:#eee}a{color:#6cb6ff}.muted{color:#aaa}}';
const page = (title, body) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}</style></head><body>${body}</body></html>\n`;
const stand = new Date().toLocaleDateString('de-DE');
const mail = `<a href="mailto:${esc(k.email)}?subject=${encodeURIComponent(name + ' Support')}">${esc(k.email)}</a>`;
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/datenschutz.html', page(`${name} – Datenschutz / Privacy`, `
<nav><a href="index.html">Support</a></nav>
<h1>${name} – Datenschutzerklärung</h1><p>${de}</p>
<h2>Verantwortlicher</h2><p>${contact}</p>
<h2>Deine Rechte</h2><p>Du hast nach der DSGVO das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren. Da wir keine personenbezogenen Daten über dich speichern, liegen uns in der Regel keine Daten vor.</p>
<p class="muted">Stand: ${stand}</p>
<hr><h1>${name} – Privacy Policy</h1><p>${en}</p>
<h2>Controller</h2><p>${contact}</p>
<h2>Your rights</h2><p>Under the GDPR you have the right to access, rectification, erasure, restriction of processing, data portability and objection, and the right to lodge a complaint with a supervisory authority. As we do not store personal data about you, we usually hold no data about you.</p>
<p class="muted">Last updated: ${stand}</p>`));
fs.writeFileSync('docs/index.html', page(`${name} – Support`, `
<nav><a href="datenschutz.html">Datenschutz / Privacy</a></nav>
<h1>${name} – Support</h1>
<p>Fünf Kartenspiele offline: Klondike, Spider, FreeCell, Mau-Mau und Schwimmen. Die Spielregeln stehen in der App unter „Hilfe“.</p>
<p>Fragen, Fehler oder Wünsche? Schreib uns eine E-Mail an ${mail}. Wir antworten in der Regel innerhalb weniger Tage.</p>
<p>Questions, bugs or ideas? Email us at ${mail}. We usually reply within a few days.</p>
<h2>Impressum</h2><p>${contact}</p>`));
console.log('docs/index.html, docs/datenschutz.html erzeugt');
