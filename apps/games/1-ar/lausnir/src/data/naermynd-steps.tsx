import type { ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import {
  ACETIC_FRACTION,
  AMOUNT_MMOL,
  CONCENTRATION_M,
  UNITS,
  VOLUME_ML,
  aceticIonised,
  beakerState,
  type NaermyndSolute,
} from '../utils/naermynd';
import { CLASSES } from './electrolytes';

/**
 * The scenes of Rafkleyfi's Nærmynd, as data (docs/particle-view-template.md). Every number in
 * the text is computed in `utils/naermynd.ts`; the equations are Rafkleyfi's own.
 */

export interface Step {
  title: string;
  /** The beakers drawn, one large or three side by side. */
  beakers: NaermyndSolute[];
  equations: string[];
  body: ReactNode;
  /** Shown when a beaker in the scene draws an exaggerated pair. */
  note?: ReactNode;
}

const d = (v: number, digits = 2) => formatDecimal(v, digits);
const mmol = (v: number) => `${d(v)} mmól`;

const NACL = beakerState('nacl');
const ACETIC = beakerState('ch3cooh');
const GLUCOSE = beakerState('c6h12o6');

/** mmól of ions in a beaker: a cation and an anion for each unit that came apart. */
const ionsMmol = (pairs: number) => (2 * pairs) / (UNITS / AMOUNT_MMOL);
const ACETIC_IONS_MMOL = 2 * aceticIonised() * VOLUME_ML;

const solution = `${d(VOLUME_ML, 1)} mL af ${d(CONCENTRATION_M, 3)} M lausn`;

/**
 * The one prediction the Nærmynd opens on, before its first scene: what table salt is in water.
 * It is asked every time the section opens and is never counted. The slip it is after: that a
 * dissolved salt is whole units of NaCl spread through the water, as sugar molecules are.
 */
export const PREDICTION = {
  setup:
    'Matarsalt, NaCl, er leyst upp í vatni. Tvö rafskaut úr málmi standa ofan í lausninni og eru tengd við rafhlöðu og peru.',
  question: 'Hvað er þá í lausninni, auk vatnssameindanna?',
  options: [
    { id: 'einingar', label: 'Heilar NaCl-einingar, dreifðar um vatnið' },
    { id: 'jonir', label: 'Jónirnar Na⁺ og Cl⁻, lausar hvor frá annarri' },
    { id: 'atom', label: 'Óhlaðin natríumatóm og klóratóm' },
  ],
  outcome: 'jonir',
  /** The beaker the outcome draws. */
  beaker: 'nacl' as NaermyndSolute,
  explanation: `Í lausninni eru ${mmol(
    ionsMmol(NACL.ionPairs)
  )} af jónum, Na⁺ og Cl⁻, og engin heil NaCl-eining: hver eining losnar í sundur þegar saltið leysist upp. Jónirnar eru hlaðnar og bera strauminn milli rafskautanna og þess vegna logar peran. Óhlaðin atóm myndast ekki.`,
};

export const STEPS: Step[] = [
  {
    title: NACL.solute.name,
    beakers: ['nacl'],
    equations: [NACL.solute.dissociation ?? ''],
    body: (
      <>
        <p>
          Í bikarglasinu eru {solution}. M er mól í lítra, svo í því eru {mmol(AMOUNT_MMOL)} af
          NaCl. Í vatninu klofnar hver einasta eining í Na⁺ og Cl⁻. Því eru{' '}
          {mmol(ionsMmol(NACL.ionPairs))} af jónum í lausninni og engin heil NaCl-eining.
        </p>
        <p>
          Jónirnar bera strauminn milli rafskautanna og peran logar skært. Efni sem klofnar
          algjörlega í jónir er <strong>{CLASSES[NACL.electrolyte].name.toLowerCase()}</strong>.
        </p>
      </>
    ),
  },
  {
    title: GLUCOSE.solute.name,
    beakers: ['c6h12o6'],
    equations: ['C₆H₁₂O₆(s) → C₆H₁₂O₆(aq)'],
    body: (
      <>
        <p>
          Hér er jafnmikið af glúkósa, {mmol(AMOUNT_MMOL)}. Hann leysist vel upp, en sameindirnar
          dreifast heilar um vatnið. Engin jón myndast.
        </p>
        <p>
          Án jóna ber ekkert strauminn og peran er slökkt. Efni sem klofnar ekki í jónir er{' '}
          <strong>{CLASSES[GLUCOSE.electrolyte].name.toLowerCase()}</strong>. Að leysast upp og að
          klofna í jónir er ekki það sama.
        </p>
      </>
    ),
  },
  {
    title: ACETIC.solute.name,
    beakers: ['ch3cooh'],
    equations: [ACETIC.solute.dissociation ?? ''],
    body: (
      <>
        <p>
          Hér er líka jafnmikið af ediksýru, {mmol(AMOUNT_MMOL)}. Tvöfalda örin í jöfnunni segir að
          hún klofni aðeins að hluta. Við þennan styrk klofna um {d(100 * ACETIC_FRACTION, 1)} %
          sameindanna og hver þeirra gefur tvær jónir, svo í lausninni eru aðeins{' '}
          {mmol(ACETIC_IONS_MMOL)} af jónum.
        </p>
        <p>
          Fáar jónir bera lítinn straum og peran logar dauft. Efni sem klofnar aðeins að hluta er{' '}
          <strong>{CLASSES[ACETIC.electrolyte].name.toLowerCase()}</strong>.
        </p>
      </>
    ),
    note: (
      <>
        Jónaparið innan strikalínunnar er teiknað til að sýna hvaða jónir myndast. Af {UNITS}{' '}
        sameindum klofnar innan við ein, svo í réttu hlutfalli sæist engin jón á myndinni.
      </>
    ),
  },
  {
    title: 'Allar þrjár saman',
    beakers: ['nacl', 'ch3cooh', 'c6h12o6'],
    equations: [],
    body: (
      <>
        <p>
          Jafnmikið af hverju efni er leyst upp, {mmol(AMOUNT_MMOL)} í hverju bikarglasi. Það sem
          skilur á milli er hve mikið af jónum verður til: {mmol(ionsMmol(NACL.ionPairs))} úr
          natríumklóríði, {mmol(ACETIC_IONS_MMOL)} úr ediksýru og {mmol(0)} úr glúkósa.
        </p>
        <p>
          Birta perunnar fylgir jónunum, ekki því hve vel efnið leysist. Í saltsýru af sama styrk
          logar peran líka skært, því sýran klofnar algjörlega.
        </p>
      </>
    ),
    note: <>Jónaparið í ediksýrunni er teiknað innan strikalínu, eins og á myndinni á undan.</>,
  },
];
