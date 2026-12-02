export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randomSeed(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] >>> 0;
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

export function pickOne<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickWeighted<T>(items: readonly T[], getWeight: (item: T) => number, rng: () => number): T {
  let total = 0;
  for (const item of items) {
    total += Math.max(0, getWeight(item));
  }
  if (total <= 0) return items[0];
  let r = rng() * total;
  for (const item of items) {
    r -= Math.max(0, getWeight(item));
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/** 与编号绑定的确定性随机流（编号可超过 2^32） */
export function randomFor(id: number, salt = 0): () => number {
  const mix = (seed: number) => {
    let x = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return x ^ (x >>> 15);
  };
  const high = Math.floor(id / 4294967296);
  let a = mix((id | 0) ^ salt);
  let b = mix(high ^ salt ^ 0x85ebca6b);
  let c = mix((id | 0) ^ 0x9e3779b9);
  let d = mix(high ^ 0x6d2b79f5);
  return () => {
    const value = (a + b + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + value) | 0;
    return (value >>> 0) / 4294967296;
  };
}
