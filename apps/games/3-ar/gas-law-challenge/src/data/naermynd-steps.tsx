import type { ReactNode } from 'react';

import { formatDecimal, printDecimal } from '@shared/utils';

import { MOL_PER_PARTICLE, N0, P0, T0, celsius, stateAt, type SceneKind } from '../engine/naermynd';

/**
 * The scenes of this game's Nærmynd, as data (docs/particle-view-template.md).
 * Every number on screen is computed in `engine/naermynd.ts`.
 */

export interface Step {
  kind: SceneKind;
  title: string;
  /** What the student does, as the control's label says it. */
  action: string;
  equations: string[];
  body: ReactNode;
}

/** Twice the reading in °C: 27 °C becomes 54 °C, which is 327 K and far from twice 300 K. */
const T_HEATED = T0 + celsius(T0);
const before = stateAt('charles', T0);
const heated = stateAt('charles', T_HEATED);
const growth = (heated.V / before.V - 1) * 100;
const degC = (t: number) => printDecimal(celsius(t), 0);
const kelvin = (t: number) => formatDecimal(t, 0);
const litres = (v: number) => formatDecimal(v, 1);

/**
 * The one prediction Nærmynd opens on, before any scene (docs/game-ux-standard.md, Predict,
 * then see): the gas under a free stimpill is heated until its reading in °C has doubled.
 * The slip it is after is taking the volume to follow the Celsius number. Never counted and
 * never kept; every number is the engine's.
 */
export const PREDICTION = {
  setup: `Í strokknum er ${formatDecimal(N0, 2)} mól af gasi undir lausum stimpli. Lóðið á stimplinum heldur þrýstingnum í ${formatDecimal(P0, 2)} atm og rúmmálið er ${litres(before.V)} L. Gasið er hitað úr ${degC(T0)} °C í ${degC(T_HEATED)} °C, svo talan á hitamælinum tvöfaldast.`,
  question: 'Hvað verður um rúmmálið?',
  options: [
    { id: 'tvofalt', label: 'Það tvöfaldast' },
    { id: 'litid', label: `Það eykst um ${formatDecimal(growth, 0)} %` },
    { id: 'eins', label: 'Það breytist ekki' },
  ],
  outcome: 'litid',
  /** The two temperatures drawn, in K. */
  from: T0,
  to: T_HEATED,
  caption: `Sami strokkur fyrir og eftir hitun. Hver hringur er ${formatDecimal(MOL_PER_PARTICLE, 3)} mól.`,
  explanation: `Rúmmál gass við fastan þrýsting er í beinu hlutfalli við hitastigið í kelvinum, ekki í °C. Í kelvinum fór hitastigið úr ${kelvin(T0)} K í ${kelvin(T_HEATED)} K, sem er ${formatDecimal(growth, 0)} % hækkun, og rúmmálið jókst jafnmikið, úr ${litres(before.V)} L í ${litres(heated.V)} L. Til að tvöfalda rúmmálið þarf ${kelvin(2 * T0)} K. Skrefin fjögur á eftir sýna hvað sameindirnar gera, eitt lögmál í hverju.`,
};

export const STEPS: Step[] = [
  {
    kind: 'boyle',
    title: 'Lögmál Boyles',
    action: 'Færðu stimpilinn',
    equations: ['P₁V₁ = P₂V₂', 'T og n eru föst'],
    body: (
      <>
        <p>
          Hitastigið er fast, svo eindirnar hreyfast jafnhratt allan tímann og hver árekstur á
          stimpilinn er jafnfastur. Þegar rúmmálið minnkar verður styttra á milli árekstra, svo þeir
          verða fleiri á sekúndu.
        </p>
        <p>
          Þegar rúmmálið helmingast verða árekstrarnir tvöfalt fleiri og þrýstingurinn tvöfaldast. P
          og V eru í öfugu hlutfalli.
        </p>
      </>
    ),
  },
  {
    kind: 'charles',
    title: 'Lögmál Charles',
    action: 'Hitaðu eða kældu gasið',
    equations: ['V₁/T₁ = V₂/T₂', 'P og n eru föst'],
    body: (
      <>
        <p>
          Stimpillinn er laus og lóðið ofan á honum heldur þrýstingnum í 1,00 atm. Þegar gasið
          hitnar hreyfast eindirnar hraðar og rekast oftar og fastar á stimpilinn, svo hann lyftist
          þar til árekstrunum hefur fækkað nóg og þrýstingurinn er aftur sá sami. Í nýju stöðunni
          eru árekstrarnir færri á sekúndu en í upphafi, en hver þeirra er fastari.
        </p>
        <p>
          Línuritið sýnir rúmmálið á móti hitastiginu í °C. Framlengd hittir línan V = 0 við
          −273,15&nbsp;°C, alkul. Þess vegna er T alltaf í kelvinum í gaslögmálunum: þá er V í beinu
          hlutfalli við T.
        </p>
      </>
    ),
  },
  {
    kind: 'gayLussac',
    title: 'Lögmál Gay-Lussacs',
    action: 'Hitaðu eða kældu gasið',
    equations: ['P₁/T₁ = P₂/T₂', 'V og n eru föst'],
    body: (
      <>
        <p>
          Nú er stimpillinn læstur, svo rúmmálið breytist ekki. Hraðari eindir rekast bæði oftar og
          fastar á hann og þrýstingurinn hækkar. Í kennslubókinni heitir þetta lögmál Amontons.
        </p>
        <p>
          Súlurnar sýna hvort tveggja. Hraði eindanna er í beinu hlutfalli við √T. Ef T tvöfaldast,
          úr {kelvin(T0)} K í {kelvin(2 * T0)} K, verða árekstrarnir √2 sinnum fleiri og hver þeirra
          √2 sinnum fastari (√2 ≈ {formatDecimal(Math.SQRT2, 2)}). Þrýstingurinn verður því √2 · √2
          = 2 sinnum hærri. Þess vegna getur lokaður kútur sprungið í eldi.
        </p>
      </>
    ),
  },
  {
    kind: 'avogadro',
    title: 'Lögmál Avogadros',
    action: 'Bættu gasi við eða hleyptu því út',
    equations: ['V₁/n₁ = V₂/n₂', 'P og T eru föst'],
    body: (
      <>
        <p>
          Fleiri eindir rekast oftar á stimpilinn, svo hann lyftist þar til hver fermetri hans
          verður aftur fyrir jafnmörgum árekstrum og áður. Eindirnar hreyfast jafnhratt, því
          hitastigið er fast.
        </p>
        <p>
          Rúmmálið fylgir mólfjöldanum, sama hvert gasið er: við sama þrýsting og hitastig hefur
          eitt mól af hvaða gasi sem er sama rúmmál.
        </p>
      </>
    ),
  },
];
