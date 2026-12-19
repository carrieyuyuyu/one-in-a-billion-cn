import { FamousPersonDef } from '../types/game';
import { FAMOUS_EXTRA_ANCIENT } from './famousExtraAncient';
import { FAMOUS_EXTRA_WEI_TANG } from './famousExtraWeiTang';
import { FAMOUS_EXTRA_SONG_YUAN } from './famousExtraSongYuan';
import { FAMOUS_EXTRA_MING } from './famousExtraMing';
import { FAMOUS_EXTRA_QING } from './famousExtraQing';
import { FAMOUS_EXTRA_MODERN } from './famousExtraModern';
import { FAMOUS_EXTRA_800_ANCIENT } from './famousExtra800Ancient';
import { FAMOUS_EXTRA_800_TANG_SONG } from './famousExtra800TangSong';
import { FAMOUS_EXTRA_800_MING_QING } from './famousExtra800MingQing';
import { FAMOUS_EXTRA_800_MODERN } from './famousExtra800Modern';

export const FAMOUS_CHUNK_2: FamousPersonDef[] = [
  ...FAMOUS_EXTRA_ANCIENT,
  ...FAMOUS_EXTRA_WEI_TANG,
  ...FAMOUS_EXTRA_SONG_YUAN,
  ...FAMOUS_EXTRA_MING,
  ...FAMOUS_EXTRA_QING,
  ...FAMOUS_EXTRA_MODERN,
  ...FAMOUS_EXTRA_800_ANCIENT,
  ...FAMOUS_EXTRA_800_TANG_SONG,
  ...FAMOUS_EXTRA_800_MING_QING,
  ...FAMOUS_EXTRA_800_MODERN
];
