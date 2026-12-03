// Reproduzierbarer Zufall (mulberry32). Der Zustand ist eine 32-Bit-Zahl und wird im Spielstand gespeichert,
// damit ein Neustart nie neu mischt.
export function next(stateNum) {
  let t = (stateNum + 0x6D2B79F5) >>> 0;
  let r = t;
  r = Math.imul(r ^ (r >>> 15), r | 1);
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
  return { state: t, value: ((r ^ (r >>> 14)) >>> 0) / 4294967296 };
}

// Mischt eine Kopie; gibt { arr, rng } mit neuem RNG-Zustand zurück.
export function shuffle(list, rngState) {
  const arr = list.slice();
  let s = rngState >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    const n = next(s); s = n.state;
    const j = Math.floor(n.value * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { arr, rng: s };
}

export function randomSeed() {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) { const a = new Uint32Array(1); c.getRandomValues(a); return a[0]; }
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
