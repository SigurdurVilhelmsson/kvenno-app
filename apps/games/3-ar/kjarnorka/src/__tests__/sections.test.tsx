// @vitest-environment jsdom
import { checkSections, setUpPlay } from '@shared/testing/sections';

import { BindiorkaScreen } from '../components/BindiorkaScreen';
import { KjarnaeindScreen } from '../components/KjarnaeindScreen';
import { KlofnunScreen } from '../components/KlofnunScreen';
import { OfnScreen } from '../components/OfnScreen';
import { OrkanScreen } from '../components/OrkanScreen';
import { BINDIORKA_ITEMS } from '../data/bindiorka';
import { KJARNAEIND_ITEMS } from '../data/kjarnaeind';
import { KLOFNUN_ITEMS } from '../data/klofnun';
import { OFN_ITEMS } from '../data/ofn';
import { ORKAN_ITEMS } from '../data/orkan';

/** Every counted section played through its real buttons. */

setUpPlay();

checkSections([
  {
    name: 'Massarýrð og bindiorka',
    Section: BindiorkaScreen,
    items: BINDIORKA_ITEMS,
    taught: true,
  },
  {
    name: 'Bindiorka á hverja kjarnaeind',
    Section: KjarnaeindScreen,
    items: KJARNAEIND_ITEMS,
    taught: true,
  },
  { name: 'Klofnun og samruni', Section: KlofnunScreen, items: KLOFNUN_ITEMS, taught: true },
  { name: 'Orka úr kjarnahvarfi', Section: OrkanScreen, items: ORKAN_ITEMS, taught: true },
  { name: 'Kjarnaofninn', Section: OfnScreen, items: OFN_ITEMS, taught: true },
]);
