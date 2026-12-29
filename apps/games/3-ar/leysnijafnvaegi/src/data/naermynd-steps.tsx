import type { ReactNode } from 'react';

import { formatDecimal, formatScientific } from '@shared/utils';

import { Sci } from '../components/Sci';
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
/** Rounded down to whole hundreds, so it holds for the two solubilities as they are printed. */
const timesLess = Math.floor(COMMON_FACTOR / 100) * 100;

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
  setup: `${MIX_VOLUME_ML} mL af ${sci(PREDICTION_C)} M AgNO₃ er hellt saman við ${MIX_VOLUME_ML} mL af NaCl-lausn með sama styrk.`,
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
    'Í raun eru jónirnar miklu færri á móti vatninu en hér er teiknað. Na⁺ og NO₃⁻ eru meðjónir.',
  explanation: `Rúmmálið tvöfaldast við blöndunina, svo [Ag⁺] = [Cl⁻] = ${sci(PREDICTION_MIX.diluted.cation)} M. Hvarfstuðullinn Q er margfeldi þeirra: Q = [Ag⁺][Cl⁻] = ${sci(PREDICTION_MIX.q)}. Það er minna en Ksp = ${sci(AGCL.ksp)}, svo ekkert fellur út. „Torleyst“ salt leysist líka, bara mjög lítið, og þessi blanda er þynnri en mettuð lausn af AgCl. Á næstu síðum sérðu hvar mörkin liggja.`,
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
          Silfurklóríð liggur á botni glass með vatni. Svolítið af því leysist upp. Þegar lausnin er
          mettuð er styrkur hvorrar jónar <Sci value={S_WATER} unit="M" />. Sú tala í öðru veldi er
          Ksp.
        </p>
        <p>
          Upplausnin hættir ekki: jónir losna úr kristalnum og aðrar setjast á hann, jafnhratt, svo
          styrkurinn helst sá sami. Það er jafnvægið sem Ksp lýsir.
        </p>
        <p>
          Í raun er aðeins ein Ag⁺ á hverjar {millions} milljónir vatnssameinda. Hér eru teiknaðar
          miklu fleiri svo að þær sjáist.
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
          Nú er {formatDecimal(COMMON_CL, 3)} M natríumklóríðlausn í glasinu í stað vatns. Cl⁻ er
          samjón: jón sem er bæði í saltinu og í lausninni fyrir.
        </p>
        <p>
          Þegar svona mikið er af Cl⁻ þarf aðeins örlítið Ag⁺ til að margfeldið [Ag⁺][Cl⁻] nái Ksp.
          Mólarleysnin er því aðeins <Sci value={S_COMMON} unit="M" />. Það er meira en {timesLess}{' '}
          sinnum minna en í hreinu vatni. Þetta eru samjónahrif.
        </p>
        <p>Hér er teiknuð ein Ag⁺ en voru þrjár á síðustu mynd. Í raun er munurinn miklu meiri.</p>
      </>
    ),
  },
  {
    title: 'Tveimur lausnum blandað saman',
    kind: 'mix',
    equations: ['Ag⁺(aq) + Cl⁻(aq) → AgCl(s)?', 'Q = [Ag⁺][Cl⁻] á móti Ksp'],
    body: (
      <>
        <p>
          Jafnmiklu af AgNO₃-lausn og NaCl-lausn er hellt saman. Rúmmálið tvöfaldast, svo styrkur
          hverrar jónar helmingast.
        </p>
        <p>
          Q er reiknað úr styrknum eftir blöndun. Ef Q er stærra en Ksp fellur AgCl út þar til Q =
          Ksp. Ef Q er minna en Ksp myndast ekkert botnfall. Prófaðu alla fjóra styrkina.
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
          Með Mohr-títrun er styrkur Cl⁻ mældur: Ag⁺ er bætt út í þar til allt Cl⁻ er fallið út. Hér
          er líka CrO₄²⁻ í lausninni og í upphafi er 0,010 M af hvorri jón.
        </p>
        <p>
          Hvítt AgCl fellur út þegar [Ag⁺] nær <Sci value={AG_FOR_AGCL} unit="M" /> en rautt Ag₂CrO₄
          ekki fyrr en við <Sci value={AG_FOR_AG2CRO4} unit="M" />. Samt er Ksp þess lægra,{' '}
          <Sci value={AG2CRO4.ksp} /> á móti <Sci value={AGCL.ksp} />. Ástæðan er að [Ag⁺] er í öðru
          veldi í Ksp fyrir Ag₂CrO₄, svo tölurnar er ekki hægt að bera beint saman.
        </p>
        <p>
          Þegar rauði liturinn birtist er {formatDecimal(CL_GONE_AT_RED * 100, 1)} % af Cl⁻ fallið
          út. CrO₄²⁻ er því litvísir: rauði liturinn segir að Cl⁻ sé næstum búið.
        </p>
      </>
    ),
  },
];
