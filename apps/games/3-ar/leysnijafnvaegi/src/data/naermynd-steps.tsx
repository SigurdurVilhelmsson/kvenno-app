import type { ReactNode } from 'react';

import { formatDecimal, formatScientific } from '@shared/utils';

import {
  AG2CRO4,
  AGCL,
  AG_FOR_AG2CRO4,
  AG_FOR_AGCL,
  CL_GONE_AT_RED,
  COMMON_CL,
  COMMON_FACTOR,
  MIX_CONCENTRATIONS,
  MIX_VOLUME_ML,
  S_COMMON,
  S_WATER,
  WATER_PER_ION,
  mixAt,
} from '../engine/naermynd';

/**
 * The scenes of this game's Nærmynd, as data (docs/particle-view-template.md).
 * Every number in the text is computed in `engine/naermynd.ts`.
 */

export type IonKind = 'Ag' | 'Cl' | 'Na' | 'NO3' | 'CrO4';

export interface Picture {
  /** Formula units of white AgCl and red Ag₂CrO₄ in the solid at the bottom. */
  solid: { white: number; red: number };
  ions: { kind: IonKind; count: number }[];
  /** Ions in solution keep trading places with the solid. */
  exchange: boolean;
}

export type SceneKind = 'still' | 'mix' | 'mohr';

export interface Step {
  title: string;
  kind: SceneKind;
  equations: string[];
  /** Fixed pictures; the mixing and Mohr scenes compute theirs from their control. */
  picture?: Picture;
  body: ReactNode;
  /**
   * Beyond the course (`Ítarefni`; Siggi's ruling, 2026-12-23: the order of precipitation
   * with the Mohr titration). The scene's heading carries the mark. Nothing here is counted.
   */
  extra?: true;
}

const sci = (v: number) => formatScientific(v, 2);
const millions = formatDecimal(WATER_PER_ION / 1e6, 1);

/** The opening prediction's two solutions: the third of the mixing scene's four strengths. */
const PREDICTION_C = MIX_CONCENTRATIONS[2];
const PREDICTION_MIX = mixAt(PREDICTION_C);

/**
 * The one prediction Nærmynd opens on, before its scenes
 * (docs/particle-view-template.md). Its slip is the first-year rule read as a law: a salt the
 * solubility rules call insoluble comes down whenever its two ions meet. Asked on every
 * opening, never counted, kept nowhere.
 */
export const PREDICTION = {
  /** What the slip rests on; a phone shows it alone, since the picture says the rest. */
  rule: 'Eftir leysnireglunum er silfurklóríð, AgCl, „torleyst“.',
  setup: `${MIX_VOLUME_ML} mL af ${sci(PREDICTION_C)} M AgNO₃ er hellt saman við ${MIX_VOLUME_ML} mL af jafnsterkri NaCl-lausn.`,
  question: 'Fellur silfurklóríð út?',
  options: [
    { id: 'allt', label: 'Já, nær allt silfrið fellur út' },
    { id: 'hluti', label: 'Já, en aðeins lítill hluti þess' },
    { id: 'ekkert', label: 'Nei, ekkert fellur út' },
  ],
  outcome: 'ekkert',
  /** The strength of both solutions before they are mixed, M. */
  concentration: PREDICTION_C,
  caption:
    'Jónirnar eru ýktar: í raun eru þær allt of fáar til að teikna. Na⁺ og NO₃⁻ eru meðjónir.',
  explanation: `Rúmmálið tvöfaldast við blöndunina, svo [Ag⁺] = [Cl⁻] = ${sci(PREDICTION_MIX.diluted.cation)} M og Q = [Ag⁺][Cl⁻] = ${sci(PREDICTION_MIX.q)}. Það er minna en Ksp = ${sci(AGCL.ksp)}, svo ekkert fellur út: allar jónirnar haldast í lausn. „Torleyst“ salt leysist líka, aðeins mjög lítið, og þessi blanda er þynnri en mettuð lausn af AgCl. Senurnar á eftir sýna hvar mörkin liggja.`,
};

export const STEPS: Step[] = [
  {
    title: 'Mettuð lausn',
    kind: 'still',
    equations: ['AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)', `Ksp = [Ag⁺][Cl⁻] = ${sci(AGCL.ksp)}`],
    picture: {
      solid: { white: 24, red: 0 },
      ions: [
        { kind: 'Ag', count: 3 },
        { kind: 'Cl', count: 3 },
      ],
      exchange: true,
    },
    body: (
      <>
        <p>
          Silfurklóríð á botni glass með vatni. Svolítið af því leysist upp, og þegar lausnin er
          mettuð er styrkur hvorrar jónar {sci(S_WATER)} M, kvaðratrótin af Ksp.
        </p>
        <p>
          Upplausnin hættir ekki: jónir losna úr kristalnum og aðrar setjast á hann, jafnhratt, svo
          styrkurinn helst sá sami. Það er jafnvægið sem Ksp lýsir.
        </p>
        <p>
          Myndin ýkir jónirnar mikið. Í raun er ein Ag⁺ á hverjar {millions} milljónir
          vatnssameinda.
        </p>
      </>
    ),
  },
  {
    title: 'Samjón bætt við',
    kind: 'still',
    equations: ['AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)', `+ NaCl: [Cl⁻] = ${formatDecimal(COMMON_CL, 3)} M`],
    picture: {
      solid: { white: 27, red: 0 },
      ions: [
        { kind: 'Ag', count: 1 },
        { kind: 'Cl', count: 10 },
        { kind: 'Na', count: 10 },
      ],
      exchange: true,
    },
    body: (
      <>
        <p>
          Nú er glasið með {formatDecimal(COMMON_CL, 3)} M natríumklóríði í stað vatns. Klóríðið er
          samjón: það er þegar í lausninni áður en silfurklóríðið leysist.
        </p>
        <p>
          Með svo mikið Cl⁻ þarf aðeins örlítið Ag⁺ til að margfeldið [Ag⁺][Cl⁻] nái Ksp.
          Mólarleysnin fellur í {sci(S_COMMON)} M, {formatDecimal(COMMON_FACTOR, 0)} sinnum minna en
          í hreinu vatni. Silfrið sem var leyst sest aftur á kristallinn. Þetta eru samjónahrif.
        </p>
        <p>
          Myndin sýnir eina Ag⁺; í raun eru þær {formatDecimal(COMMON_FACTOR, 0)} sinnum færri en
          áður.
        </p>
      </>
    ),
  },
  {
    title: 'Tvær lausnir blandaðar',
    kind: 'mix',
    equations: ['Ag⁺(aq) + Cl⁻(aq) → AgCl(s)?', 'Q = [Ag⁺][Cl⁻] á móti Ksp'],
    body: (
      <>
        <p>
          Jöfnu rúmmáli af silfurnítratlausn og natríumklóríðlausn er hellt saman. Rúmmálið
          tvöfaldast, svo styrkur hvorrar jónar helmingast áður en nokkuð annað gerist.
        </p>
        <p>
          Ef Q, reiknað úr þynntu styrkjunum, er stærra en Ksp fellur silfurklóríð út þar til Q =
          Ksp. Ef það er minna myndast ekkert botnfall, þótt efnið sé „torleyst“ eftir
          leysnireglunum. Prófaðu styrkina.
        </p>
      </>
    ),
  },
  {
    title: 'Mohr-títrun',
    kind: 'mohr',
    extra: true,
    equations: ['Ag⁺ + Cl⁻ → AgCl(s), hvítt', '2Ag⁺ + CrO₄²⁻ → Ag₂CrO₄(s), múrsteinsrautt'],
    body: (
      <>
        <p>
          Lausnin inniheldur bæði klóríð og krómat, 0,010 M af hvoru, og silfurjónum er bætt við.
          Hvítt silfurklóríð fellur út þegar [Ag⁺] nær {sci(AG_FOR_AGCL)} M; rautt silfurkrómat ekki
          fyrr en við {sci(AG_FOR_AG2CRO4)} M, þótt Ksp þess sé lægra ({sci(AG2CRO4.ksp)} á móti{' '}
          {sci(AGCL.ksp)}). Ksp silfurkrómats hefur [Ag⁺] í öðru veldi, svo það segir ekki eitt og
          sér hvort fellur fyrst.
        </p>
        <p>
          Þegar rauði liturinn birtist er {formatDecimal(CL_GONE_AT_RED * 100, 1)} % af klóríðinu
          fallið út. Þess vegna er krómatið litvísir: rauði liturinn segir að klóríðið sé búið.
        </p>
      </>
    ),
  },
];
