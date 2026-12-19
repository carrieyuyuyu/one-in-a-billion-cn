import { FamousPersonDef } from '../types/game';
import { FAMOUS_CORE } from './famous';
import { FAMOUS_CHUNK_2 } from './famousChunk2';
import { FAMOUS_CHUNK_3 } from './famousChunk3';
import { FAMOUS_CHUNK_4 } from './famousChunk4';

/** 完整历史名人库（同步汇总版，供离线包与脚本直接使用，顺序与历史版本完全一致） */
export const FAMOUS_PEOPLE: FamousPersonDef[] = [
  ...FAMOUS_CORE,
  ...FAMOUS_CHUNK_2,
  ...FAMOUS_CHUNK_3,
  ...FAMOUS_CHUNK_4
];
