import type { ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import {
  C_REAGENT,
  ML_PER_PARTICLE,
  PARTICLES_PER_MMOL,
  PKA,
  V_CAPACITY_ACID,
  V_SAMPLE,
  countsAfter,
  pHAfter,
  type Reagent,
} from '../engine/naermynd';

/**
 * The scenes of this game's Nærmynd, as data (docs/particle-view-template.md).
 * Every number in the text is computed from `engine/naermynd.ts`, never typed.
 */
export interface Step {
  title: string;
  reagent: Reagent;
  /** mL of reagent in each glass when the scene ends. */
  volume: number;
  /** Drip the reagent in from the previous scene's volume. */
  drip: boolean;
  /** One line per glass. */
  equations: [string, string];
  body: ReactNode;
}

const ph = (glass: 'buffer' | 'water', reagent: Reagent, v: number) =>
  formatDecimal(pHAfter(glass, reagent, v), 2);

const ONE = ML_PER_PARTICLE;
const SOME = 6 * ML_PER_PARTICLE;
const PAST = 12 * ML_PER_PARTICLE;

const some = countsAfter('buffer', 'HCl', SOME);
const fresh = countsAfter('buffer', 'HCl', 0);

/**
 * The one prediction Nærmynd opens on, before its scenes
 * (docs/particle-view-template.md): where the H⁺ of the saltsýra went when the buffer's pH
 * hardly moved. Its slips are that the ions stay free, and that the buffer's acid is the
 * partner that takes them. Asked on every opening, never counted, kept nowhere.
 */
export const PREDICTION = {
  setup: `Í ${V_SAMPLE} mL af stuðpúða eru ediksýra, CH₃COOH, og asetatjónir, CH₃COO⁻, jafnmikið af hvoru. ${formatDecimal(SOME, 1)} mL af ${formatDecimal(C_REAGENT, 1)} M saltsýru er dreypt í hann og pH lækkar aðeins úr ${ph('buffer', 'HCl', 0)} í ${ph('buffer', 'HCl', SOME)}.`,
  question: 'Hvað varð um H⁺-jónirnar úr saltsýrunni?',
  options: [
    { id: 'lausar', label: 'Þær eru enn lausar í lausninni' },
    { id: 'asetat', label: 'Asetatjónir tóku við þeim og urðu að ediksýru' },
    { id: 'syra', label: 'Ediksýran tók við þeim' },
  ],
  outcome: 'asetat',
  /** mL of saltsýra in the two glasses the outcome draws: the buffer before and after. */
  volumes: [0, SOME] as number[],
  caption: `Hver ögn táknar ${formatDecimal(1 / PARTICLES_PER_MMOL, 2)} mmól. Na⁺ og Cl⁻ eru meðjónir og vatnssameindir eru ekki sýndar.`,
  explanation: `Hver H⁺ bast asetatjón: H⁺ + CH₃COO⁻ → CH₃COOH. Fyrir voru ${fresh.HA} CH₃COOH og ${fresh.A} CH₃COO⁻ á myndinni, eftir eru ${some.HA} og ${some.A}, og engin H⁺ er laus. pH fylgir hlutfalli asetats og ediksýru, svo það lækkar lítið. Í hreinu vatni tekur ekkert við H⁺: sama saltsýra færir pH þar úr ${ph('water', 'HCl', 0)} í ${ph('water', 'HCl', SOME)}. Á næstu síðum sérðu þetta gerast dropa fyrir dropa.`,
};

export const STEPS: Step[] = [
  {
    title: 'Tvö glös',
    reagent: 'HCl',
    volume: 0,
    drip: false,
    equations: ['Stuðpúði: CH₃COOH og CH₃COO⁻, jafnmikið af hvoru', 'Vatn: hreint vatn'],
    body: (
      <>
        <p>
          Í vinstra glasinu eru {V_SAMPLE} mL af stuðpúða: ediksýra, CH₃COOH, og asetatjónir,
          CH₃COO⁻, jafnmikið af hvoru. Þá er pH = pK<sub>a</sub> = {formatDecimal(PKA, 2)}. Na⁺
          fylgir asetatinu og er meðjón: hún er í lausninni en tekur ekki þátt í hvarfinu.
        </p>
        <p>
          Í hægra glasinu er jafnmikið af hreinu vatni, pH {ph('water', 'HCl', 0)}. Jafnmikið af 1,0
          M saltsýru drýpur úr búrettu í bæði glösin.
        </p>
      </>
    ),
  },
  {
    title: 'Einn dropi af saltsýru',
    reagent: 'HCl',
    volume: ONE,
    drip: true,
    equations: ['Stuðpúði: H⁺ + CH₃COO⁻ → CH₃COOH', 'Vatn: H⁺ verður eftir í lausninni'],
    body: (
      <>
        <p>
          Í stuðpúðanum finnur H⁺ asetatjón og binst henni: ein CH₃COO⁻ verður að CH₃COOH. pH lækkar
          aðeins úr {ph('buffer', 'HCl', 0)} í {ph('buffer', 'HCl', ONE)}.
        </p>
        <p>
          Í vatninu tekur ekkert við H⁺, svo hún verður eftir í lausninni. pH hrapar úr{' '}
          {ph('water', 'HCl', 0)} í {ph('water', 'HCl', ONE)}. Cl⁻ er meðjón í báðum glösum.
        </p>
      </>
    ),
  },
  {
    title: 'Fleiri dropar',
    reagent: 'HCl',
    volume: SOME,
    drip: true,
    equations: ['Stuðpúði: hver H⁺ breytir einni CH₃COO⁻ í CH₃COOH', 'Vatn: H⁺ safnast upp'],
    body: (
      <>
        <p>
          Hver H⁺ hefur breytt einni asetatjón í ediksýru. Nú eru {some.HA} CH₃COOH og {some.A}{' '}
          CH₃COO⁻, og pH fylgir hlutfalli þeirra:
        </p>
        <p>
          pH = pK<sub>a</sub> + log({some.A}/{some.HA}) = {formatDecimal(PKA, 2)} + log({some.A}/
          {some.HA}) = {formatDecimal(PKA + Math.log10(some.A / some.HA), 2)}
        </p>
        <p>
          Vatnið er komið niður í pH {ph('water', 'HCl', SOME)}: hver dropi bætir H⁺ við og ekkert
          tekur við henni.
        </p>
      </>
    ),
  },
  {
    title: 'Stuðpúðinn er búinn',
    reagent: 'HCl',
    volume: PAST,
    drip: true,
    equations: ['Stuðpúði: engin CH₃COO⁻ eftir, H⁺ verður eftir', 'Vatn: H⁺ safnast upp'],
    body: (
      <>
        <p>
          Eftir {formatDecimal(V_CAPACITY_ACID, 1)} mL er síðasta asetatjónin orðin að ediksýru.
          Stuðpúðinn getur tekið við jafnmiklu af sýru og hann á af basa, og þá er hann búinn.
        </p>
        <p>
          Eftir það verður H⁺ úr hverjum dropa eftir í lausninni, eins og í vatninu, og pH
          stuðpúðans hrapar í {ph('buffer', 'HCl', PAST)}. Stuðpúðageta segir hve miklu af sýru eða
          basa stuðpúði tekur við áður en pH breytist mikið.
        </p>
      </>
    ),
  },
  {
    title: 'Basi í staðinn',
    reagent: 'NaOH',
    volume: SOME,
    drip: true,
    equations: ['Stuðpúði: OH⁻ + CH₃COOH → CH₃COO⁻ + H₂O', 'Vatn: OH⁻ verður eftir í lausninni'],
    body: (
      <>
        <p>
          Nú byrja glösin upp á nýtt og 1,0 M natríumhýdroxíð drýpur í þau. Í stuðpúðanum tekur
          ediksýran við hverri OH⁻ og verður að asetatjón og vatni. pH hækkar aðeins í{' '}
          {ph('buffer', 'NaOH', SOME)}.
        </p>
        <p>
          Í vatninu safnast OH⁻ upp og pH hækkar í {ph('water', 'NaOH', SOME)}. Stuðpúðinn ver sig í
          báðar áttir, því hann á bæði sýru og basa.
        </p>
      </>
    ),
  },
];
