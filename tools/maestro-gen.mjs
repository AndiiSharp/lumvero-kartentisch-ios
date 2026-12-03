// Erzeugt Maestro-Abläufe (iOS-Simulator) für reproduzierbare Solo-Partien aus den Test-Lösern.
// node tools/maestro-gen.mjs <zielordner>   – nutzt dieselben Barrierefreiheits-Beschriftungen wie tools/droid.mjs.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = process.argv[2] || '.maestro/gen';
fs.mkdirSync(outDir, { recursive: true });
const rx = (s) => s.replace(/[.*+?()[\]{}|^$\\]/g, '\\$&');
const q = (s) => JSON.stringify(s);

// Spiel, Seed (muss lösbar sein, siehe Android-Abnahme), Screenshot nach Zug n (0 = keiner)
const plan = [
  { game: 'freecell', name: 'FreeCell', seed: 303, shotAt: 0 },
  { game: 'klondike', name: 'Klondike', seed: 12, shotAt: 30 },
  { game: 'spider', name: 'Spider', seed: 21, shotAt: 0 },
];
for (const p of plan) {
  const tmp = path.join(outDir, `${p.game}.json`);
  execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'solve.mjs'), p.game, String(p.seed), tmp], { stdio: 'inherit' });
  const steps = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  fs.rmSync(tmp);
  const lines = ['appId: de.lumvero.kartentisch', '---',
    `- extendedWaitUntil: { visible: ${q(rx(`${p.name} spielen`))}, timeout: 20000 }`,
    // Start absichern: Tisch muss erscheinen (Werkzeugleiste „Hinweis“), sonst erneut antippen
    '- retry:', '    maxRetries: 3', '    commands:',
    `      - tapOn: ${q(rx(`${p.name} spielen`))}`,
    '      - extendedWaitUntil: { visible: "Hinweis", timeout: 8000 }'];
  steps.forEach((st, i) => {
    for (const t of st) lines.push(`- tapOn: ${q(t.startsWith('^') ? rx(t.slice(1)) + '.*' : rx(t))}`);
    if (p.shotAt && i + 1 === p.shotAt) lines.push('- takeScreenshot: 02-solo-' + p.game);
  });
  lines.push(`- extendedWaitUntil: { visible: "Gewonnen!", timeout: 10000 }`, '- takeScreenshot: ende-' + p.game);
  fs.writeFileSync(path.join(outDir, `${p.game}.yaml`), lines.join('\n') + '\n');
  console.log(`${p.game}: ${steps.length} Züge`);
}
