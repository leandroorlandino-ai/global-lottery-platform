/** Gerador aleatório: devolve um número em [0, 1). */
export type Random = () => number;

/** Aleatoriedade criptográfica, usada para surpresinha e simulações. */
export function cryptoRandom(): number {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0] / 2 ** 32;
}

/** Gerador determinístico (mulberry32), usado só em testes. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sorteia `picks` números distintos entre 1 e `size`, em ordem crescente. */
export function pickUnique(size: number, picks: number, random: Random): number[] {
  if (!Number.isInteger(size) || !Number.isInteger(picks) || picks < 0 || picks > size) {
    throw new Error(`Não é possível escolher ${picks} números entre 1 e ${size}.`);
  }
  const pool = Array.from({ length: size }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, picks).sort((a, b) => a - b);
}
