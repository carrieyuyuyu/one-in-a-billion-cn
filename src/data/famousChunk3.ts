import { FamousPersonDef } from '../types/game';
import { FAMOUS_EXTRA_822 } from './famousExtra822';
import { FAMOUS_EXTRA_900_ANCIENT } from './famousExtra900Ancient';
import { FAMOUS_EXTRA_900_MODERN } from './famousExtra900Modern';
import { FAMOUS_EXTRA_ANCIENT_REPL } from './famousExtraAncientRepl';
import { FAMOUS_EXTRA_950 } from './famousExtra950';
import { FAMOUS_EXTRA_1000 } from './famousExtra1000';
import { FAMOUS_EXTRA_1040 } from './famousExtra1040';

export const FAMOUS_CHUNK_3: FamousPersonDef[] = [
  ...FAMOUS_EXTRA_822,
  ...FAMOUS_EXTRA_900_ANCIENT,
  ...FAMOUS_EXTRA_900_MODERN,
  ...FAMOUS_EXTRA_ANCIENT_REPL,
  ...FAMOUS_EXTRA_950,
  ...FAMOUS_EXTRA_1000,
  ...FAMOUS_EXTRA_1040
];
