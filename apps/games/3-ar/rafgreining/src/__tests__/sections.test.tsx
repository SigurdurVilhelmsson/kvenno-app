// @vitest-environment jsdom
import { checkSections, setUpPlay } from '@shared/testing/sections';

import { RafhudunScreen } from '../components/RafhudunScreen';
import { RafkeridScreen } from '../components/RafkeridScreen';
import { StraumurScreen } from '../components/StraumurScreen';
import { VatnslausnirScreen } from '../components/VatnslausnirScreen';
import { RAFHUDUN_ITEMS } from '../data/rafhudun';
import { RAFKERID_ITEMS } from '../data/rafkerid';
import { STRAUMUR_ITEMS } from '../data/straumur';
import { VATNSLAUSNIR_ITEMS } from '../data/vatnslausnir';

/** Every counted section played through its real buttons. */

setUpPlay();

checkSections([
  { name: 'Rafkerið', Section: RafkeridScreen, items: RAFKERID_ITEMS, taught: true },
  { name: 'Vatnslausnir', Section: VatnslausnirScreen, items: VATNSLAUSNIR_ITEMS, taught: true },
  { name: 'Straumur', Section: StraumurScreen, items: STRAUMUR_ITEMS, taught: true },
  { name: 'Rafhúðun', Section: RafhudunScreen, items: RAFHUDUN_ITEMS, taught: true },
]);
