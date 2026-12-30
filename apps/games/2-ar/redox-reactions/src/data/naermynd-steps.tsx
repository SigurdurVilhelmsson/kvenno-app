import type { ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import {
  CONCENTRATION_M,
  CU_START,
  E_CELL,
  ELECTRONS,
  VOLUME_ML,
  amountsAt,
} from '../engine/naermynd';

/**
 * The scenes of this game's Nærmynd, as data (docs/particle-view-template.md).
 * Every number in the text is computed in `engine/naermynd.ts`.
 */

export interface Step {
  title: string;
  /** Extent of reaction in mmól; `null` gives the student the slider. */
  xi: number | null;
  equations: string[];
  /** Draw the electrons moving through the plate. */
  electrons?: boolean;
  body: ReactNode;
}

const d = (v: number, digits = 2) => formatDecimal(v, digits);
const mmol = (v: number) => `${d(v)} mmól`;

const HALF = CU_START / 2;

/**
 * The one prediction the Nærmynd opens on, before its first scene: the colour of the solution
 * once the reaction has run out. It is asked every time the section opens and is never counted.
 * The slip it is after: that the blue belongs to the solution and stays, whatever the ions do.
 */
export const PREDICTION = {
  setup:
    'Sinkplötu er stungið ofan í bláa koparsúlfatlausn, CuSO₄(aq), og hún látin standa þar til hvarfinu er lokið. Meira en nóg er af sinki.',
  question: 'Hvernig er lausnin þá á litinn?',
  options: [
    { id: 'bla', label: 'Jafnblá og í byrjun' },
    { id: 'litlaus', label: 'Litlaus' },
    { id: 'dekkri', label: 'Dekkri blá' },
  ],
  outcome: 'litlaus',
  /** The extent the outcome draws: every copper ion used up. */
  xi: CU_START,
  explanation: `Lausnin verður litlaus. Það eru koparjónirnar, Cu²⁺, sem gera hana bláa. Hver þeirra tekur við ${ELECTRONS} rafeindum frá sinkinu og sest á plötuna sem koparatóm, svo af ${mmol(
    CU_START
  )} í byrjun eru ${mmol(
    amountsAt(CU_START).Cu2
  )} eftir. Í staðinn koma sinkjónir, Zn²⁺, sem eru litlausar eins og súlfatjónirnar.`,
};

export const STEPS: Step[] = [
  {
    title: 'Sinkplata í koparsúlfatlausn',
    xi: 0,
    equations: ['CuSO₄(aq) → Cu²⁺(aq) + SO₄²⁻(aq)'],
    body: (
      <>
        <p>
          Í bikarglasinu eru {d(VOLUME_ML, 1)} mL af {d(CONCENTRATION_M, 3)} M koparsúlfatlausn og í
          henni eru {mmol(CU_START)} af Cu²⁺ og jafnmikið af SO₄²⁻. Það eru koparjónirnar sem gera
          lausnina bláa.
        </p>
        <p>Sinkplötunni er stungið ofan í. Fylgstu með yfirborði hennar og lit lausnarinnar.</p>
      </>
    ),
  },
  {
    title: 'Rafeindir flytjast',
    xi: 1,
    electrons: true,
    equations: ['Oxun: Zn(s) → Zn²⁺(aq) + 2e⁻', 'Afoxun: Cu²⁺(aq) + 2e⁻ → Cu(s)'],
    body: (
      <>
        <p>
          Þar sem koparjón snertir plötuna gefur sinkatóm frá sér {ELECTRONS} rafeindir og fer út í
          lausnina sem Zn²⁺. Rafeindirnar fara gegnum málminn að koparjón, sem tekur við þeim og
          sest á plötuna sem koparatóm.
        </p>
        <p>
          Sinkið oxast og koparjónin afoxast. Hvert sinkatóm gefur jafnmargar rafeindir og hver
          koparjón tekur við, svo eitt sinkatóm hvarfast við eina koparjón.
        </p>
      </>
    ),
  },
  {
    title: 'Meðjónin',
    xi: HALF,
    equations: ['Zn(s) + CuSO₄(aq) → ZnSO₄(aq) + Cu(s)', 'Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)'],
    body: (
      <>
        <p>
          Hálfnað: {mmol(amountsAt(HALF).Cu)} af kopar hafa sest á plötuna og{' '}
          {mmol(amountsAt(HALF).Zn2)} af Zn²⁺ eru komin í lausnina. Súlfatjónunum hefur ekkert
          fækkað: þær eru enn {mmol(amountsAt(HALF).SO4)}.
        </p>
        <p>
          SO₄²⁻ er <strong>meðjón</strong>: hún er í lausninni fyrir og eftir en tekur ekki þátt í
          hvarfinu. Þess vegna er henni sleppt í neðri jöfnunni, nettójónajöfnunni.
        </p>
      </>
    ),
  },
  {
    title: 'Hvarfinu lýkur',
    xi: CU_START,
    equations: ['Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)'],
    body: (
      <>
        <p>
          Allar koparjónirnar eru farnar og lausnin er orðin litlaus. Kopar hefur sest á plötuna og{' '}
          {mmol(amountsAt(CU_START).electrons)} af rafeindum hafa farið frá sinki til kopars.
        </p>
        <p>
          Hvarfið er sjálfgengt: það gerist af sjálfu sér þegar sinkið snertir lausnina. Ef
          koparplata er sett í sinksúlfatlausn gerist ekkert. Séu sinkið og koparjónirnar hvort í
          sínu bikarglasinu og vír á milli knýr sama hvarf rafeindirnar um vírinn með {d(E_CELL)}
          &nbsp;V spennu. Um það fjallar æfingin Kerspenna.
        </p>
      </>
    ),
  },
  {
    title: 'Kannaðu sjálf/ur',
    xi: null,
    electrons: true,
    equations: ['Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)'],
    body: (
      <p>
        Dragðu sleðann og fylgstu með: hver koparjón sem hverfur úr lausninni verður að koparatómi á
        plötunni og í staðinn fer sinkjón út í lausnina. Súlfatjónirnar standa í stað.
      </p>
    ),
  },
];
