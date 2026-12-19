import { FamousPersonDef } from '../types/game';
import { FAMOUS_EXTRA_EMPERORS } from './famousExtraEmperors';
import { FAMOUS_EXTRA_EMPERORS_2 } from './famousExtraEmperors2';
import { FAMOUS_EXTRA_ANCIENT_2 } from './famousExtraAncient2';

export const FAMOUS_CHUNK_4: FamousPersonDef[] = [
  ...FAMOUS_EXTRA_EMPERORS,
  ...FAMOUS_EXTRA_EMPERORS_2,
  ...FAMOUS_EXTRA_ANCIENT_2
];
