import { ERAS } from '../data/eras';
import { REGIONS } from '../data/regions';
import { AttributeKey, EraId, PersonCard, Rarity, RegionId } from '../types/game';

export const CARD_ROW_BYTES = 14;

const RARITY_LIST: readonly Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR'];
const RARITY_TO_IDX = new Map<Rarity, number>(RARITY_LIST.map((r, i) => [r, i]));
const REGION_TO_IDX = new Map<RegionId, number>(REGIONS.map((r, i) => [r.id, i]));
const ERA_TO_IDX = new Map<EraId, number>(ERAS.map((e, i) => [e.id, i]));

export type BinderSortKey = 'score' | 'lifespan' | AttributeKey;

const SORT_BYTE_OFFSET: Record<Exclude<BinderSortKey, 'lifespan'>, number> = {
  score: 4,
  body: 7,
  mind: 8,
  joy: 9,
  fame: 10,
  charm: 11,
  luck: 12
};

function clampU8(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n >= 255 ? 255 : Math.round(n);
}

function clampU16(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n >= 65535 ? 65535 : Math.round(n);
}

export function encodeCardRow(card: PersonCard, out: Uint8Array, offset = 0): void {
  out[offset] = RARITY_TO_IDX.get(card.rarity) ?? 0;
  out[offset + 1] = REGION_TO_IDX.get(card.regionId) ?? 0;
  out[offset + 2] = ERA_TO_IDX.get(card.eraId) ?? 0;
  const stageBits =
    (card.famousStage === 0 || card.famousStage === 1 || card.famousStage === 2 ? card.famousStage : 3) << 2;
  out[offset + 3] = (card.isFamous ? 1 : 0) | (card.isFoil ? 2 : 0) | stageBits;
  out[offset + 4] = clampU8(card.score);
  const life = clampU16(card.lifespanMonths);
  out[offset + 5] = life & 0xff;
  out[offset + 6] = (life >>> 8) & 0xff;
  out[offset + 7] = clampU8(card.attributes.body);
  out[offset + 8] = clampU8(card.attributes.mind);
  out[offset + 9] = clampU8(card.attributes.joy);
  out[offset + 10] = clampU8(card.attributes.fame);
  out[offset + 11] = clampU8(card.attributes.charm);
  out[offset + 12] = clampU8(card.attributes.luck);
  out[offset + 13] = 0;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64_CHARS.length; i++) table[B64_CHARS.charCodeAt(i)] = i;
  return table;
})();

export function bytesToBase64(bytes: Uint8Array): string {
  const len = bytes.length;
  const parts: string[] = [];
  let chunk = '';
  let i = 0;
  for (; i + 2 < len; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    chunk +=
      B64_CHARS[(n >>> 18) & 63] +
      B64_CHARS[(n >>> 12) & 63] +
      B64_CHARS[(n >>> 6) & 63] +
      B64_CHARS[n & 63];
    if (chunk.length >= 8192) {
      parts.push(chunk);
      chunk = '';
    }
  }
  const rem = len - i;
  if (rem === 1) {
    const n = bytes[i];
    chunk += B64_CHARS[(n >>> 2) & 63] + B64_CHARS[(n << 4) & 63] + '==';
  } else if (rem === 2) {
    const n = (bytes[i] << 8) | bytes[i + 1];
    chunk += B64_CHARS[(n >>> 10) & 63] + B64_CHARS[(n >>> 4) & 63] + B64_CHARS[(n << 2) & 63] + '=';
  }
  if (chunk) parts.push(chunk);
  return parts.join('');
}

export function base64ToBytes(b64: string): Uint8Array {
  let cleanLen = b64.length;
  while (cleanLen > 0 && b64.charCodeAt(cleanLen - 1) === 61 /* '=' */) cleanLen--;
  const outLen = Math.floor((cleanLen * 3) / 4);
  const out = new Uint8Array(outLen);
  let outIdx = 0;
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < cleanLen; i++) {
    const code = b64.charCodeAt(i);
    const val = code < 128 ? B64_LOOKUP[code] : -1;
    if (val < 0) continue;
    acc = (acc << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[outIdx++] = (acc >>> bits) & 0xff;
    }
  }
  return outIdx === outLen ? out : out.subarray(0, outIdx);
}

export interface BinderQueryResult {
  readonly total: number;
  getKeyAt(index: number): string | undefined;
  sliceKeys(start: number, end: number): string[];
  indexOfKey(key: string): number;
}

export class CardIndex {
  private buf = new Uint8Array(4096 * CARD_ROW_BYTES);
  private slotKeys: string[] = [];
  private slotByKey = new Map<string, number>();
  private nextSlot = 0;
  private rarityCounts: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  private eraCounts = new Int32Array(ERAS.length);
  private famousKeys = new Set<string>();
  public version = 0;

  get size(): number {
    return this.slotByKey.size;
  }

  reset(): void {
    this.slotKeys = [];
    this.slotByKey.clear();
    this.nextSlot = 0;
    this.rarityCounts = [0, 0, 0, 0, 0];
    this.eraCounts.fill(0);
    this.famousKeys.clear();
    this.version += 1;
  }

  has(key: string): boolean {
    return this.slotByKey.has(key);
  }

  private ensureCapacity(minSlots: number): void {
    const curSlots = this.buf.length / CARD_ROW_BYTES;
    if (minSlots <= curSlots) return;
    let nextSlots = Math.max(4096, curSlots);
    while (nextSlots < minSlots) nextSlots *= 2;
    const nextBuf = new Uint8Array(nextSlots * CARD_ROW_BYTES);
    nextBuf.set(this.buf);
    this.buf = nextBuf;
  }

  private applyCounters(slot: number, key: string, delta: 1 | -1): void {
    const off = slot * CARD_ROW_BYTES;
    const r = this.buf[off];
    const e = this.buf[off + 2];
    const flags = this.buf[off + 3];
    if (r < 5) this.rarityCounts[r] = Math.max(0, this.rarityCounts[r] + delta);
    if (e < this.eraCounts.length) this.eraCounts[e] = Math.max(0, this.eraCounts[e] + delta);
    if (flags & 1) {
      if (delta > 0) this.famousKeys.add(key);
      else this.famousKeys.delete(key);
    }
  }

  addCard(card: PersonCard): void {
    const existing = this.slotByKey.get(card.id);
    if (existing !== undefined) {
      this.applyCounters(existing, card.id, -1);
      encodeCardRow(card, this.buf, existing * CARD_ROW_BYTES);
      this.applyCounters(existing, card.id, 1);
      this.version += 1;
      return;
    }
    const slot = this.nextSlot++;
    this.ensureCapacity(this.nextSlot);
    this.slotKeys.push(card.id);
    this.slotByKey.set(card.id, slot);
    encodeCardRow(card, this.buf, slot * CARD_ROW_BYTES);
    this.applyCounters(slot, card.id, 1);
    this.version += 1;
  }

  addRawRow(key: string, src: Uint8Array, srcOffset = 0): void {
    const existing = this.slotByKey.get(key);
    if (existing !== undefined) {
      this.applyCounters(existing, key, -1);
      this.buf.set(src.subarray(srcOffset, srcOffset + CARD_ROW_BYTES), existing * CARD_ROW_BYTES);
      this.applyCounters(existing, key, 1);
      this.version += 1;
      return;
    }
    const slot = this.nextSlot++;
    this.ensureCapacity(this.nextSlot);
    this.slotKeys.push(key);
    this.slotByKey.set(key, slot);
    this.buf.set(src.subarray(srcOffset, srcOffset + CARD_ROW_BYTES), slot * CARD_ROW_BYTES);
    this.applyCounters(slot, key, 1);
    this.version += 1;
  }

  removeKey(key: string): void {
    const slot = this.slotByKey.get(key);
    if (slot === undefined) return;
    this.applyCounters(slot, key, -1);
    this.slotByKey.delete(key);
    this.slotKeys[slot] = '';
    this.version += 1;

    const holes = this.nextSlot - this.slotByKey.size;
    if (holes > 4096 && holes > this.nextSlot * 0.3) {
      this.compact();
    }
  }

  private compact(): void {
    let writeSlot = 0;
    const newKeys: string[] = [];
    this.slotByKey.clear();
    for (let readSlot = 0; readSlot < this.nextSlot; readSlot++) {
      const k = this.slotKeys[readSlot];
      if (!k) continue;
      if (writeSlot !== readSlot) {
        this.buf.copyWithin(
          writeSlot * CARD_ROW_BYTES,
          readSlot * CARD_ROW_BYTES,
          (readSlot + 1) * CARD_ROW_BYTES
        );
      }
      newKeys.push(k);
      this.slotByKey.set(k, writeSlot);
      writeSlot++;
    }
    this.slotKeys = newKeys;
    this.nextSlot = writeSlot;
  }

  /** 将指定顺序的一批卡片导出为连续的 14*N 字节块 */
  exportRowsForKeys(keys: readonly string[]): Uint8Array | null {
    const out = new Uint8Array(keys.length * CARD_ROW_BYTES);
    for (let i = 0; i < keys.length; i++) {
      const slot = this.slotByKey.get(keys[i]);
      if (slot === undefined) return null;
      const srcOff = slot * CARD_ROW_BYTES;
      out.set(this.buf.subarray(srcOff, srcOff + CARD_ROW_BYTES), i * CARD_ROW_BYTES);
    }
    return out;
  }

  getRarityIdx(key: string): number {
    const slot = this.slotByKey.get(key);
    return slot === undefined ? -1 : this.buf[slot * CARD_ROW_BYTES];
  }

  isFamousKey(key: string): boolean {
    const slot = this.slotByKey.get(key);
    return slot === undefined ? false : (this.buf[slot * CARD_ROW_BYTES + 3] & 1) !== 0;
  }

  getSummary(): {
    total: number;
    eraCount: number;
    totalEras: number;
    rarityCounts: readonly [number, number, number, number, number];
    famousKeys: ReadonlySet<string>;
  } {
    let eraCount = 0;
    for (let i = 0; i < this.eraCounts.length; i++) {
      if (this.eraCounts[i] > 0) eraCount += 1;
    }
    return {
      total: this.slotByKey.size,
      eraCount,
      totalEras: ERAS.length,
      rarityCounts: this.rarityCounts,
      famousKeys: this.famousKeys
    };
  }

  /** O(|favorites|) 计算非收藏可融 N / R 卡数量，与总持卡数无关 */
  countFusableByRarity(favSet: ReadonlySet<string>): { N: number; R: number } {
    let favN = 0;
    let favR = 0;
    for (const id of favSet) {
      const r = this.getRarityIdx(id);
      if (r === 0) favN += 1;
      else if (r === 1) favR += 1;
    }
    return {
      N: Math.max(0, this.rarityCounts[0] - favN),
      R: Math.max(0, this.rarityCounts[1] - favR)
    };
  }

  /** 按持有顺序挑选指定稀有度的非收藏材料卡 key，无需还原 PersonCard */
  pickRarityMaterialKeys(
    fromRarity: 'N' | 'R',
    orderedKeys: readonly string[],
    favSet: ReadonlySet<string>,
    needed: number
  ): string[] {
    const targetIdx = fromRarity === 'N' ? 0 : 1;
    const picked: string[] = [];
    if (needed <= 0) return picked;
    for (let i = 0; i < orderedKeys.length; i++) {
      const k = orderedKeys[i];
      if (favSet.has(k)) continue;
      const slot = this.slotByKey.get(k);
      if (slot === undefined) continue;
      if (this.buf[slot * CARD_ROW_BYTES] === targetIdx) {
        picked.push(k);
        if (picked.length >= needed) break;
      }
    }
    return picked;
  }

  /** 挑选名人升阶所需的 N/R 燃料卡（优先普通人，再使用非候选名人，最后候选名人） */
  pickFamousFuelKeys(
    orderedKeys: readonly string[],
    favSet: ReadonlySet<string>,
    needed: number,
    excludeId?: string,
    candidateIds?: ReadonlySet<string>
  ): string[] {
    if (needed <= 0) return [];
    const nonFamous: string[] = [];
    const famousNonCand: string[] = [];
    const famousCand: string[] = [];

    for (let i = 0; i < orderedKeys.length; i++) {
      const k = orderedKeys[i];
      if (k === excludeId || favSet.has(k)) continue;
      const slot = this.slotByKey.get(k);
      if (slot === undefined) continue;
      const off = slot * CARD_ROW_BYTES;
      const r = this.buf[off];
      if (r !== 0 && r !== 1) continue;
      const isFamous = (this.buf[off + 3] & 1) !== 0;
      if (!isFamous) {
        nonFamous.push(k);
        if (nonFamous.length >= needed) return nonFamous;
      } else if (candidateIds && candidateIds.has(k)) {
        famousCand.push(k);
      } else {
        famousNonCand.push(k);
      }
    }

    const merged = [...nonFamous, ...famousNonCand, ...famousCand];
    return merged.slice(0, needed);
  }

  /** O(N) 筛选 + 稳定计数排序，返回惰性分页查询视图 */
  queryBinder(params: {
    orderedKeys: readonly string[];
    favorites: readonly string[];
    favSet: ReadonlySet<string>;
    subTab: 'all' | 'fav';
    rarityFilter: Rarity | 'ALL';
    onlyHometown: boolean;
    homeRegion: RegionId | null;
    sortKey: BinderSortKey;
    sortAscending: boolean;
  }): BinderQueryResult {
    const { orderedKeys, favorites, favSet, subTab, rarityFilter, onlyHometown, homeRegion, sortKey, sortAscending } = params;
    const wantRarity = rarityFilter === 'ALL' ? -1 : (RARITY_TO_IDX.get(rarityFilter) ?? -1);
    const wantRegion = onlyHometown && homeRegion ? (REGION_TO_IDX.get(homeRegion) ?? -1) : -1;

    // 收藏页直接走 favorites 子集，避免扫描全部持有卡
    const sourceKeys = subTab === 'fav' ? favorites : orderedKeys;
    const matchedSlots = new Int32Array(sourceKeys.length);
    let count = 0;
    const buf = this.buf;

    for (let i = 0; i < sourceKeys.length; i++) {
      const k = sourceKeys[i];
      if (subTab === 'fav' && !favSet.has(k)) continue;
      const slot = this.slotByKey.get(k);
      if (slot === undefined) continue;
      const off = slot * CARD_ROW_BYTES;
      if (wantRarity >= 0 && buf[off] !== wantRarity) continue;
      if (wantRegion >= 0 && buf[off + 1] !== wantRegion) continue;
      matchedSlots[count++] = slot;
    }

    let sortedSlots: Int32Array;
    if (count <= 1) {
      sortedSlots = matchedSlots.subarray(0, count);
    } else if (sortKey === 'lifespan') {
      let maxVal = 0;
      const vals = new Uint16Array(count);
      for (let i = 0; i < count; i++) {
        const off = matchedSlots[i] * CARD_ROW_BYTES;
        const v = buf[off + 5] | (buf[off + 6] << 8);
        vals[i] = v;
        if (v > maxVal) maxVal = v;
      }
      const buckets = new Int32Array(maxVal + 1);
      for (let i = 0; i < count; i++) buckets[vals[i]]++;
      const offsets = new Int32Array(maxVal + 1);
      let acc = 0;
      if (sortAscending) {
        for (let v = 0; v <= maxVal; v++) {
          offsets[v] = acc;
          acc += buckets[v];
        }
      } else {
        for (let v = maxVal; v >= 0; v--) {
          offsets[v] = acc;
          acc += buckets[v];
        }
      }
      sortedSlots = new Int32Array(count);
      for (let i = 0; i < count; i++) {
        const v = vals[i];
        sortedSlots[offsets[v]++] = matchedSlots[i];
      }
    } else {
      const byteOff = SORT_BYTE_OFFSET[sortKey];
      const buckets = new Int32Array(256);
      for (let i = 0; i < count; i++) {
        buckets[buf[matchedSlots[i] * CARD_ROW_BYTES + byteOff]]++;
      }
      const offsets = new Int32Array(256);
      let acc = 0;
      if (sortAscending) {
        for (let v = 0; v < 256; v++) {
          offsets[v] = acc;
          acc += buckets[v];
        }
      } else {
        for (let v = 255; v >= 0; v--) {
          offsets[v] = acc;
          acc += buckets[v];
        }
      }
      sortedSlots = new Int32Array(count);
      for (let i = 0; i < count; i++) {
        const slot = matchedSlots[i];
        const v = buf[slot * CARD_ROW_BYTES + byteOff];
        sortedSlots[offsets[v]++] = slot;
      }
    }

    const slotKeys = this.slotKeys;
    const slotByKey = this.slotByKey;
    return {
      total: count,
      getKeyAt(index: number): string | undefined {
        if (index < 0 || index >= count) return undefined;
        return slotKeys[sortedSlots[index]];
      },
      sliceKeys(start: number, end: number): string[] {
        const s = Math.max(0, start);
        const e = Math.min(count, end);
        const res: string[] = [];
        for (let i = s; i < e; i++) res.push(slotKeys[sortedSlots[i]]);
        return res;
      },
      indexOfKey(key: string): number {
        const target = slotByKey.get(key);
        if (target === undefined) return -1;
        for (let i = 0; i < count; i++) {
          if (sortedSlots[i] === target) return i;
        }
        return -1;
      }
    };
  }
}

/** 全局当前存档对应的运行时卡片紧凑索引 */
export const activeCardIndex = new CardIndex();
