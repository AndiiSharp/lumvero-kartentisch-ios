// Lokale Persistenz: ein Spielstand pro Spiel (localStorage, nur auf dem Gerät).
const KEY = (g) => `lumvero.kartentisch.v1.${g}`;

export function read(game, engine) {
  let raw;
  try { raw = localStorage.getItem(KEY(game)); } catch { return { status: 'none' }; }
  if (raw == null) return { status: 'none' };
  try {
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || d.game !== game || !d.state) throw new Error('Format unbekannt');
    const errs = engine.validate(d.state);
    if (errs.length) throw new Error(errs[0]);
    // Rückgängig-Stände einzeln prüfen; ungültige verwerfen, die Partie bleibt erhalten.
    d.undo = Array.isArray(d.undo) ? d.undo.filter((u) => engine.validate(u).length === 0) : [];
    return { status: 'ok', data: d };
  } catch (e) {
    return { status: 'corrupt', error: String(e.message || e) };
  }
}

export function write(game, data) {
  try {
    localStorage.setItem(KEY(game), JSON.stringify({ ...data, v: 1, game, savedAt: Date.now() }));
    return true;
  } catch {
    // Speicher voll: Rückgängig-Verlauf kürzen und erneut versuchen
    try { localStorage.setItem(KEY(game), JSON.stringify({ ...data, undo: [], v: 1, game, savedAt: Date.now() })); return true; } catch { return false; }
  }
}

export function remove(game) { try { localStorage.removeItem(KEY(game)); } catch { /* ignore */ } }
