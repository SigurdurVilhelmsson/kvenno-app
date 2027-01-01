// @vitest-environment jsdom
import { checkSections, setUpPlay } from '@shared/testing/sections';

import { BergScreen } from '../components/BergScreen';
import { HeilirScreen } from '../components/HeilirScreen';
import { KolefniScreen } from '../components/KolefniScreen';
import { SkammturScreen } from '../components/SkammturScreen';
import { StudullScreen } from '../components/StudullScreen';
import { VirkniScreen } from '../components/VirkniScreen';
import { BERG_ITEMS } from '../data/berg';
import { HEILIR_ITEMS } from '../data/heilir';
import { KOLEFNI_ITEMS } from '../data/kolefni';
import { STUDULL_ITEMS } from '../data/reiknad';
import { SKAMMTUR_ITEMS } from '../data/skammtur';
import { VIRKNI_ITEMS } from '../data/virkni';

/** Every counted section played through its real buttons. */

setUpPlay();

checkSections([
  { name: 'Helmingað í huganum', Section: HeilirScreen, items: HEILIR_ITEMS, taught: true },
  { name: 'Reiknað með stuðli', Section: StudullScreen, items: STUDULL_ITEMS, taught: true },
  { name: 'Virkni og mælingar', Section: VirkniScreen, items: VIRKNI_ITEMS, taught: true },
  { name: 'Aldur með kolefni-14', Section: KolefniScreen, items: KOLEFNI_ITEMS, taught: true },
  { name: 'Aldur bergs', Section: BergScreen, items: BERG_ITEMS, taught: true },
  { name: 'Geislaskammtur', Section: SkammturScreen, items: SKAMMTUR_ITEMS, taught: true },
]);
