// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/islenskubraut/
// Regenerate: pnpm islenskubraut:build
//
// Edit the YAML, not this file. A test fails if this file drifts from it.

import type { Level } from '../types/islenskubraut.js';

export interface GiskaAnswer {
  question: string;
  chips: string[];
}

export interface GiskaItem {
  name: string;
  answers: GiskaAnswer[];
}

export interface Giskaleikur {
  /** A teacher has checked the descriptions; until then the card page does not link the PDF. */
  confirmed: boolean;
  levels: Record<Level, GiskaItem[]>;
}

export const giskaleikur: Record<string, Giskaleikur> = {
  dyr: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'hundur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana', 'á kvöldin'],
            },
          ],
        },
        {
          name: 'köttur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'hestur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'kind',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'hæna',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana'],
            },
          ],
        },
        {
          name: 'þorskur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['syndir'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á veturna', 'á sumrin'],
            },
          ],
        },
        {
          name: 'lundi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['flýgur', 'syndir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'refur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'ljón',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'fíll',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hali'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'úlfaldi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'slanga',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn', 'á sumrin'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'hundur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'geltir'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana', 'á kvöldin'],
            },
          ],
        },
        {
          name: 'köttur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt', 'mjálmar'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'hestur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'tagl', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir', 'bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'kind',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'dindill', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'hæna',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'fugl'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir', 'goggur', 'tveir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana'],
            },
          ],
        },
        {
          name: 'þorskur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'fiskur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur', 'sporður'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt', 'blautt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['syndir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['í sjónum'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á veturna', 'á sumrin'],
            },
          ],
        },
        {
          name: 'lundi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'fugl'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir', 'goggur', 'tveir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['flýgur', 'syndir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'refur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'ljón',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'öskrar'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'fíll',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['gróft', 'þurrt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'úlfaldi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir', 'bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'slanga',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt', 'þurrt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn', 'á sumrin'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'hundur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'loðið'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'geltir'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana', 'á kvöldin', 'daglega'],
            },
          ],
        },
        {
          name: 'köttur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['gæludýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'loðið'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt', 'mjálmar', 'hvæsir'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['börn', 'fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['heima'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'hestur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'tagl', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir', 'bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'kind',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'dindill', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'loðið'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ', 'úti'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'hæna',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'fugl'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir', 'goggur', 'tveir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['á sveitabæ'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á morgnana'],
            },
          ],
        },
        {
          name: 'þorskur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'fiskur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur', 'sporður'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt', 'blautt', 'hált'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['syndir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['í sjónum'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á veturna', 'á sumrin'],
            },
          ],
        },
        {
          name: 'lundi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'fugl'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['fjaðrir', 'goggur', 'tveir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['flýgur', 'syndir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'refur',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'rófa', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'loðið'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í náttúrunni', 'á hálendinu'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin', 'sjaldan'],
            },
          ],
        },
        {
          name: 'ljón',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'öskrar'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á kvöldin'],
            },
          ],
        },
        {
          name: 'fíll',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['gróft', 'þurrt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'úlfaldi',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['húsdýr', 'spendýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['feldur', 'hali', 'fjórir fætur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'loðið'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Hvað gerir það?',
              chips: ['hleypur'],
            },
            {
              question: 'Hver hugsar um það?',
              chips: ['fullorðnir', 'bændur'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'slanga',
          answers: [
            {
              question: 'Hvers konar dýr er þetta?',
              chips: ['villt dýr', 'skriðdýr'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hreistur'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt', 'þurrt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt', 'hvæsir'],
            },
            {
              question: 'Hvar er hægt að finna það?',
              chips: ['úti', 'í dýragarðinum', 'í náttúrunni', 'í skóginum'],
            },
            {
              question: 'Hvenær sést það?',
              chips: ['á daginn', 'á sumrin'],
            },
          ],
        },
      ],
    },
  },
  matur: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'epli',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt', 'grænt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'súrt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
          ],
        },
        {
          name: 'banani',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'sítróna',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'gulrót',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['appelsínugult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'tómatur',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'mjólk',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'í búð'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'kaffi',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['brúnt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['beiskt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'á veitingastað'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'epli',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt', 'grænt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'súrt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart', 'slétt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð', 'fersk'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt', 'kúlulaga'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
          ],
        },
        {
          name: 'banani',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt', 'bogið'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'sítróna',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart', 'gróft'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['fersk'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að elda með', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['kokkar'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'gulrót',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['appelsínugult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt', 'oddhvasst'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að elda með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'tómatur',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'slétt'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að elda með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'mjólk',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur', 'mjólkurvara'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['kalt', 'blautt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'í búð', 'í skólanum'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'kaffi',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['brúnt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['beiskt', 'sterkt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['heitt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð', 'sterk'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'á veitingastað'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'ostur',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['mjólkurvara'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['salt', 'milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['sterk'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ferkantað'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'epli',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt', 'grænt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'súrt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart', 'slétt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð', 'fersk'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt', 'kúlulaga'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
          ],
        },
        {
          name: 'banani',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð', 'sæt'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt', 'bogið'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'heima'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
        {
          name: 'sítróna',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['ávöxtur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart', 'gróft'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['fersk'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['sporöskjulaga'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að elda með', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['kokkar'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
          ],
        },
        {
          name: 'gulrót',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['appelsínugult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['sætt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ílangt', 'oddhvasst'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að elda með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'í garðinum'],
            },
          ],
        },
        {
          name: 'tómatur',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['grænmeti'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['súrt', 'ferskt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'slétt'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['kringlótt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða', 'til að elda með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð', 'í garðinum'],
            },
          ],
        },
        {
          name: 'mjólk',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur', 'mjólkurvara'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['kalt', 'blautt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['engin'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka', 'til að baka með'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'í búð', 'í skólanum'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat', 'daglega'],
            },
          ],
        },
        {
          name: 'kaffi',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['drykkur'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['brúnt'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['beiskt', 'sterkt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['heitt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['góð', 'sterk', 'ilmandi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að drekka', 'til að njóta'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['heima', 'á veitingastað'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat', 'daglega'],
            },
          ],
        },
        {
          name: 'ostur',
          answers: [
            {
              question: 'Hvers konar matur er þetta?',
              chips: ['mjólkurvara'],
            },
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult'],
            },
            {
              question: 'Hvernig bragðast það?',
              chips: ['salt', 'milt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Hvernig lykt er af því?',
              chips: ['sterk'],
            },
            {
              question: 'Hvernig er það í laginu?',
              chips: ['ferkantað'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að borða'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að finna þetta?',
              chips: ['í búð'],
            },
            {
              question: 'Hvenær er það borðað eða drukkið?',
              chips: ['í morgunmat'],
            },
          ],
        },
      ],
    },
  },
  farartaeki: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'bíll',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'rúta',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'reiðhjól',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að leika sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'flugvél',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['í loftinu'],
            },
          ],
        },
        {
          name: 'skip',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'án hjóla'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að flytja vörur'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á sjónum'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'bíll',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir', 'bílstjórar'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni', 'á þjóðveginum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'rúta',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'með hjólum', 'langt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'bílstjórar'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'reiðhjól',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að leika sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'flugvél',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'langt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'flugmenn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['í loftinu', 'á flugvellinum'],
            },
          ],
        },
        {
          name: 'skip',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'án hjóla'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að flytja vörur', 'til að vinna'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['sjómenn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á sjónum'],
            },
          ],
        },
        {
          name: 'mótorhjól',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'drynur'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni', 'á þjóðveginum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin', 'um helgar'],
            },
          ],
        },
        {
          name: 'lest',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'langt', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á virkum dögum'],
            },
          ],
        },
        {
          name: 'sleði',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'án hjóla', 'lágt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr tré', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að leika sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['börn'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'bíll',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir', 'bílstjórar'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni', 'á þjóðveginum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf', 'daglega'],
            },
          ],
        },
        {
          name: 'rúta',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'með hjólum', 'langt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'bílstjórar'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'reiðhjól',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að leika sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'börn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'flugvél',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'langt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'flugmenn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['í loftinu', 'á flugvellinum'],
            },
          ],
        },
        {
          name: 'skip',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'án hjóla'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['lágt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að flytja vörur', 'til að vinna'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['sjómenn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á sjónum', 'í höfninni'],
            },
          ],
        },
        {
          name: 'mótorhjól',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'drynur'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að keppa'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á götunni', 'á þjóðveginum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin', 'um helgar'],
            },
          ],
        },
        {
          name: 'lest',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['stórt', 'langt', 'með hjólum'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að ferðast', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['á lestarstöðinni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á virkum dögum'],
            },
          ],
        },
        {
          name: 'sleði',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['lítið', 'án hjóla', 'lágt'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['ekkert'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr tré', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að leika sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['börn'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'þyrla',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['án hjóla'],
            },
            {
              question: 'Hvaða hljóð gefur það frá sér?',
              chips: ['hátt', 'drynur'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr málmi'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að bjarga fólki', 'til að flytja vörur'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['flugmenn'],
            },
            {
              question: 'Hvar er hægt að nota/finna þetta?',
              chips: ['í loftinu'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['í sérstökum tilvikum'],
            },
          ],
        },
      ],
    },
  },
  manneskja: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'nemandi',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['barn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['lærir', 'leikur sér'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kennari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'kennir'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kokkur',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'eldar'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'söngvari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['syngur'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'nemandi',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['barn', 'unglingur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['lærir', 'leikur sér'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kennari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'kennir'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kokkur',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'eldar'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'söngvari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn', 'fræg/frægur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['syngur'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'læknir',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'læknar fólk'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['á sjúkrahúsi'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á daginn', 'á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'íþróttamaður',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn', 'fræg/frægur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['keppir'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á daginn', 'um helgar'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'nemandi',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['barn', 'unglingur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['lærir', 'leikur sér'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kennari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'kennir'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'kokkur',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'eldar'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'söngvari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn', 'fræg/frægur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['syngur'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í vinnunni', 'á sviði', 'í sjónvarpi'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'læknir',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'læknar fólk'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['á sjúkrahúsi'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á daginn', 'á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'íþróttamaður',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn', 'fræg/frægur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['keppir'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['í sjónvarpi'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á daginn', 'um helgar'],
            },
          ],
        },
        {
          name: 'leikari',
          answers: [
            {
              question: 'Hvers konar manneskja er þetta?',
              chips: ['fullorðin/fullorðinn', 'fræg/frægur'],
            },
            {
              question: 'Hvað gerir hún/hann?',
              chips: ['vinnur', 'skapar list'],
            },
            {
              question: 'Hvar er hún/hann?',
              chips: ['á sviði', 'í sjónvarpi'],
            },
            {
              question: 'Hvenær er hún/hann þar?',
              chips: ['á kvöldin'],
            },
          ],
        },
      ],
    },
  },
  stadir: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'hús',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið', 'lágt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr tré', 'úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['býr', 'sefur'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'úti á landi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'skóli',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['engin'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['lærir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['börn'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'búð',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['góð'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['verslar'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'sundlaug',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'lágt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['vond'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['syndir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'um helgar'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'hús',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið', 'lágt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr tré', 'úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['býr', 'sefur', 'hvílir sig'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'úti á landi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'skóli',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['engin'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['lærir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['börn', 'nemendur', 'kennarar'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'búð',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['góð'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['verslar'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á daginn'],
            },
          ],
        },
        {
          name: 'sundlaug',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'lágt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['vond', 'sterk'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['syndir', 'hvílir sig'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'um helgar'],
            },
          ],
        },
        {
          name: 'sjúkrahús',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'hátt', 'nýtt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['sterk'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini', 'úr gleri'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['vinnur'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['læknar'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'kirkja',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['hátt', 'gamalt', 'fallegt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini', 'úr tré'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'úti á landi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['um helgar'],
            },
          ],
        },
        {
          name: 'leikvöllur',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið', 'lágt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr tré', 'úr plasti'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['leikur sér'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['börn'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'í úthverfi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á daginn', 'um helgar'],
            },
          ],
        },
        {
          name: 'veitingastaður',
          answers: [
            {
              question: 'Hvernig lykt er þar?',
              chips: ['góð'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['borðar', 'vinnur'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'hús',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið', 'lágt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr tré', 'úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['býr', 'sefur', 'hvílir sig'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'úti á landi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'skóli',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['engin'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['lærir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['börn', 'nemendur', 'kennarar'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'á virkum dögum'],
            },
          ],
        },
        {
          name: 'búð',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['góð'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['verslar'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á daginn', 'daglega'],
            },
          ],
        },
        {
          name: 'sundlaug',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'lágt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['vond', 'sterk', 'stingandi'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['syndir', 'hvílir sig', 'stundar íþróttir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á morgnana', 'um helgar'],
            },
          ],
        },
        {
          name: 'sjúkrahús',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'hátt', 'nýtt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['sterk'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini', 'úr gleri'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['vinnur'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['læknar'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'kirkja',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['hátt', 'gamalt', 'fallegt', 'sögulegt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini', 'úr tré'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'úti á landi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['um helgar', 'á hátíðum'],
            },
          ],
        },
        {
          name: 'leikvöllur',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['lítið', 'lágt'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr tré', 'úr plasti'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['leikur sér', 'skemmtir sér'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['börn'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'í úthverfi'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á daginn', 'um helgar'],
            },
          ],
        },
        {
          name: 'veitingastaður',
          answers: [
            {
              question: 'Hvernig lykt er þar?',
              chips: ['góð', 'ilmandi'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['borðar', 'vinnur', 'skemmtir sér'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í bænum', 'í miðborginni'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á kvöldin', 'um helgar'],
            },
          ],
        },
        {
          name: 'bókasafn',
          answers: [
            {
              question: 'Hvernig lítur þetta út?',
              chips: ['stórt', 'nútímalegt'],
            },
            {
              question: 'Hvernig lykt er þar?',
              chips: ['engin'],
            },
            {
              question: 'Úr hverju er það byggt?',
              chips: ['úr steini', 'úr gleri'],
            },
            {
              question: 'Hvað gerir maður þar?',
              chips: ['lærir'],
            },
            {
              question: 'Hverjir fara þangað?',
              chips: ['nemendur'],
            },
            {
              question: 'Hvar er þetta?',
              chips: ['í miðborginni'],
            },
            {
              question: 'Hvenær fer fólk þangað?',
              chips: ['á virkum dögum'],
            },
          ],
        },
      ],
    },
  },
  klaednadur: {
    confirmed: false,
    levels: {
      A1: [
        {
          name: 'bolur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'buxur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['blátt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'jakki',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['svart'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út', 'til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
          ],
        },
        {
          name: 'skór',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að verja sig'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
      ],
      A2: [
        {
          name: 'bolur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'buxur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['blátt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['gróft'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'jakki',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['svart'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út', 'til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
          ],
        },
        {
          name: 'skór',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að verja sig', 'til að stunda íþróttir'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'íþróttamenn'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'peysa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'hlýtt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr ull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni', 'úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'úlpa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['grænt', 'stórt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hlýtt'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér', 'til að verja sig'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'húfa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult', 'lítið'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'hlýtt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr ull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['börn'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'sokkar',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['svart', 'lítið'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
      ],
      B1: [
        {
          name: 'bolur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á sumrin'],
            },
          ],
        },
        {
          name: 'buxur',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['blátt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['gróft'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['í skólanum'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'jakki',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['svart'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['slétt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að líta vel út', 'til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['fullorðnir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
          ],
        },
        {
          name: 'skór',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['hvítt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hart'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri', 'úr plasti'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að verja sig', 'til að stunda íþróttir'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir', 'íþróttamenn'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf'],
            },
          ],
        },
        {
          name: 'peysa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['rautt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'hlýtt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr ull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni', 'úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'úlpa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['grænt', 'stórt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['hlýtt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr gerviefnum'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér', 'til að verja sig'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'húfa',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['gult', 'lítið'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt', 'hlýtt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr ull'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['börn'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
        {
          name: 'sokkar',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['svart', 'lítið'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr bómull'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['allir'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['inni'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['alltaf', 'daglega'],
            },
          ],
        },
        {
          name: 'hanskar',
          answers: [
            {
              question: 'Hvernig lítur það út?',
              chips: ['brúnt'],
            },
            {
              question: 'Hvernig er það viðkomu?',
              chips: ['mjúkt'],
            },
            {
              question: 'Úr hverju er það gert?',
              chips: ['úr leðri'],
            },
            {
              question: 'Til hvers er það notað?',
              chips: ['til að hlýja sér', 'til að vinna'],
            },
            {
              question: 'Hver notar þetta?',
              chips: ['iðnaðarmenn'],
            },
            {
              question: 'Hvar er hægt að nota þetta?',
              chips: ['úti'],
            },
            {
              question: 'Hvenær er þetta notað?',
              chips: ['á veturna'],
            },
          ],
        },
      ],
    },
  },
};
