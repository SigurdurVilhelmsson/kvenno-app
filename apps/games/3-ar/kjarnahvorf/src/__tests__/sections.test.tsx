// @vitest-environment jsdom
import { checkSections, setUpPlay } from '@shared/testing/sections';

import { BreytingarScreen } from '../components/BreytingarScreen';
import { JofnurScreen } from '../components/JofnurScreen';
import { RadirScreen } from '../components/RadirScreen';
import { StodugleikiScreen } from '../components/StodugleikiScreen';
import { TegundirScreen } from '../components/TegundirScreen';
import { BREYTINGAR_ITEMS } from '../data/breytingar';
import { JOFNUR_ITEMS } from '../data/jofnur';
import { RADIR_ITEMS } from '../data/radir';
import { STODUGLEIKI_ITEMS } from '../data/stodugleiki';
import { TEGUNDIR_ITEMS } from '../data/tegundir';

/** Every counted section played through its real buttons. */

setUpPlay();

checkSections([
  { name: 'Kjarnajöfnur', Section: JofnurScreen, items: JOFNUR_ITEMS, taught: true },
  { name: 'Stöðugir kjarnar', Section: StodugleikiScreen, items: STODUGLEIKI_ITEMS, taught: true },
  { name: 'Tegundir sundrunar', Section: TegundirScreen, items: TEGUNDIR_ITEMS, taught: true },
  { name: 'Geislasundrunarraðir', Section: RadirScreen, items: RADIR_ITEMS, taught: true },
  { name: 'Frumefnabreytingar', Section: BreytingarScreen, items: BREYTINGAR_ITEMS, taught: true },
]);
