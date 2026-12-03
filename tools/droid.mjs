// Oberflächentest-Helfer für Android (adb + uiautomator). Nur Entwicklung.
// node tools/droid.mjs <serial> <cmd> [arg]   cmd: dump | list | tap <text> | tapxy x y | shot <datei> | back | text
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [serial, cmd, ...args] = process.argv.slice(2);
const adb = (...a) => execFileSync('adb', ['-s', serial, ...a], { encoding: 'buffer', maxBuffer: 64 << 20 });

function nodes() {
  adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml');
  const xml = adb('shell', 'cat', '/sdcard/ui.xml').toString('utf8');
  const out = [];
  for (const tag of xml.match(/<node [^>]*>/g) || []) {
    const at = (k) => { const m = new RegExp(` ${k}="([^"]*)"`).exec(tag); return m ? m[1] : ''; };
    const b = /\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(at('bounds'));
    if (!b) continue;
    const bb = [+b[1], +b[2], +b[3], +b[4]];
    out.push({ text: at('text'), desc: at('content-desc'), x: (bb[0] + bb[2]) >> 1, y: (bb[1] + bb[3]) >> 1, b: bb });
  }
  return out;
}
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#10;/g, ' ');

function tapLabel(q) {
  if (q.startsWith('@')) {
    // Position im Tableau: Spalten nach x gruppiert, Karten nach y sortiert
    const [col, idx] = q.slice(1).split(',').map(Number);
    const tab = nodes().map((n) => ({ ...n, desc: n.desc || n.text })).filter((n) => /^((Pik|Herz|Karo|Kreuz) |verdeckte Karte$|leere Spalte )/.test(dec(n.desc)));
    const xs = [...new Set(tab.map((n) => n.x))].sort((a, b) => a - b);
    const c = tab.filter((n) => n.x === xs[col]).sort((a, b) => a.y - b.y);
    const n = idx < 0 ? c[c.length - 1] : c[idx];
    if (!n) return false;
    adb('shell', 'input', 'tap', String(n.x), String(n.y));
    return true;
  }
  const all = nodes().filter((n) => n.b[2] - n.b[0] > 4 && n.b[3] - n.b[1] > 2);
  if (q.startsWith('^')) {
    const p = all.filter((n) => dec(n.desc).startsWith(q.slice(1)) || dec(n.text).startsWith(q.slice(1)));
    if (!p.length) return false;
    adb('shell', 'input', 'tap', String(p[0].x), String(p[0].y));
    return true;
  }
  const exact = all.filter((n) => dec(n.desc) === q || dec(n.text) === q);
  if (!exact.length) return false;
  const n = exact[exact.length - 1];
  adb('shell', 'input', 'tap', String(n.x), String(n.y));
  return true;
}
if (cmd === 'run') {
  // Schritte: [[quelle, ziel], ...] als JSON-Datei; jede Beschriftung wird exakt gesucht und angetippt.
  const steps = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  let i = 0;
  for (const st of steps) {
    for (const q of st) {
      let ok = tapLabel(q);
      if (!ok) { execFileSync('powershell', ['-c', 'Start-Sleep -Milliseconds 600']); ok = tapLabel(q); }
      if (!ok) { console.log(`ABBRUCH bei Schritt ${i + 1}: nicht gefunden "${q}"`); process.exit(3); }
    }
    i++;
    if (i % 10 === 0) console.log(`${i}/${steps.length} Züge`);
  }
  console.log(`FERTIG ${i} Züge`);
  process.exit(0);
}
if (cmd === 'autoplay') {
  // Spielt als Mensch über die Oberfläche, bis das Ergebnis erscheint. args[0] = maumau | schwimmen
  const game = args[0];
  const sleep = (ms) => execFileSync('powershell', ['-c', `Start-Sleep -Milliseconds ${ms}`]);
  let myTurns = 0, i = 0, swaps = 0;
  for (; i < 400; i++) {
    const ns = nodes();
    const txt = ns.map((n) => dec(n.desc || n.text));
    const has = (q) => txt.some((t) => t.includes(q));
    const tapN = (pred) => { const n = ns.filter((x) => pred(dec(x.desc || x.text))).pop(); if (!n) return false; adb('shell', 'input', 'tap', String(n.x), String(n.y)); return true; };
    if (has('Revanche')) { console.log(`ENDE nach ${myTurns} eigenen Zügen: ` + txt.filter((t) => /gewinn|Unentschieden|Sieg|schwimmt|Karten übrig|Runde/.test(t)).join(' | ')); process.exit(0); }
    if (has('Weitergeben an')) { tapN((t) => t === 'Bereit'); sleep(400); continue; }
    if (has('Welche Farbe wünschst du dir?')) { tapN((t) => t.includes('Herz') && !t.includes('Welche')); sleep(400); continue; }
    if (game === 'maumau') {
      if (tapN((t) => t === '2 Karten ziehen und aussetzen' || t === 'Aussetzen')) { myTurns++; sleep(500); continue; }
      if (has('Du bist dran') || has('gezogene Karte')) {
        if (tapN((t) => t.endsWith(', spielbar') || t.endsWith('spielbar, gerade gezogen'))) { myTurns++; sleep(500); continue; }
        if (tapN((t) => t === 'Ziehen' || t === 'Weiter' || t === 'Passen')) { myTurns++; sleep(500); continue; }
      }
    } else {
      if (has('Du bist dran') || has('Letzte Runde: tauschen')) {
        myTurns++;
        if (swaps < 2 && !has('Letzte Runde')) { swaps++; tapN((t) => /^(Herz|Karo|Pik|Kreuz) /.test(t)); sleep(300); tapN((t) => t.startsWith('Mitte: ')); sleep(500); continue; }
        if (!tapN((t) => t === 'Klopfen') || has('Letzte Runde')) tapN((t) => t === 'Schieben');
        sleep(500); continue;
      }
    }
    sleep(700);
  }
  console.log('KEIN ENDE nach ' + i + ' Runden'); process.exit(4);
}
if (cmd === 'list') {
  for (const n of nodes()) { const t = dec(n.text || n.desc); if (t.trim()) console.log(`${n.x},${n.y}\t${t}`); }
} else if (cmd === 'tap') {
  const q = args.join(' ');
  for (let k = 0; k < 12 && !nodes().some((n) => dec(n.desc).includes(q) || dec(n.text).includes(q)); k++) execFileSync('powershell', ['-c', 'Start-Sleep -Milliseconds 800']);
  const all = nodes().filter((n) => n.b[2] - n.b[0] > 4);
  const exact = all.filter((n) => dec(n.desc) === q || dec(n.text) === q);
  const hit = exact.length ? exact : all.filter((n) => dec(n.desc).includes(q) || dec(n.text).includes(q));
  if (!hit.length) { console.log('NICHT GEFUNDEN: ' + q); process.exit(2); }
  const n = hit[hit.length - 1];
  // bei überlappenden Karten: oberen sichtbaren Bereich antippen
  const y = n.b[3] - n.b[1] > 60 ? Math.min(n.y, n.b[1] + 30) : n.y;
  adb('shell', 'input', 'tap', String(n.x), String(y));
  console.log(`tap ${n.x},${y} ${dec(n.desc || n.text)}`);
} else if (cmd === 'tapxy') {
  adb('shell', 'input', 'tap', args[0], args[1]);
} else if (cmd === 'shot') {
  adb('shell', 'screencap', '-p', '/sdcard/s.png');
  fs.writeFileSync(args[0], adb('exec-out', 'cat', '/sdcard/s.png'));
  console.log('shot ' + args[0]);
} else if (cmd === 'back') adb('shell', 'input', 'keyevent', '4');
else if (cmd === 'home') adb('shell', 'input', 'keyevent', '3');
else console.log('Befehle: list | tap <text> | tapxy x y | shot <datei> | back | home');
