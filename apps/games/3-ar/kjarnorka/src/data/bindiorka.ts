import { inVersions, type PracticeItem } from '@shared/components';
import { nuclide, written } from '@shared/engine/nuclei';
import { formatScientific, printDecimal } from '@shared/utils';

import {
  AVOGADRO,
  bindingEnergy,
  C,
  defect,
  ELECTRON,
  energyOf,
  KG,
  looseMass,
  near,
  NEUTRON,
  nuclearMass,
  PROTON,
} from '../engine/orka';
import { ATOM_MASS, type NuclideId } from './masses';

/**
 * 1. Massarýrð og bindiorka: from the mass of an atom in a table to the energy that would take
 * its nucleus apart. The slip most worth naming is the atom's mass used for the nucleus's.
 */
export const BINDIORKA_TITLE = '1. Massarýrð og bindiorka';

/** The constants, as every task prints them. */
export const PARTICLES_GIVEN = `Róteind {${printDecimal(PROTON, 6)} amu}, nifteind {${printDecimal(NEUTRON, 6)} amu}, rafeind {${printDecimal(ELECTRON, 6)} amu}.`;
export const ENERGY_GIVEN = `{1 amu = ${formatScientific(KG, 5)} kg} og {c = ${formatScientific(C, 4)} m/s}.`;

const atom = (id: NuclideId) => `{${printDecimal(ATOM_MASS[id], 6)} amu}`;

/** What an energy tells of the step that went wrong on the way from amu to J. */
export const unitSlip = (typed: number, amu: number, over = 1): string | null =>
  near(typed, (amu * KG * C) / over)
    ? 'Hér er margfaldað með c, en í jöfnunni er c í öðru veldi.'
    : near(typed, (amu * C * C) / over)
      ? 'Orkan kemur út í J þegar massinn er í kg. Hér er hann enn í amu.'
      : near(typed, (amu * KG) / over)
        ? 'Þetta er massinn í kg. Hvaða orka samsvarar honum?'
        : null;

/** The mass defect a student gets with the mass of the atom in place of the nucleus's. */
const withAtom = (id: NuclideId) => looseMass(id) - ATOM_MASS[id];

/** A mass defect as a task gives it, to five decimals. */
export const rounded = (id: NuclideId): number => Number(defect(id).toFixed(5));
/** A binding energy as a task gives it, to three figures. */
export const totalOf = (id: NuclideId): number => Number(bindingEnergy(id).toPrecision(3));

export const BINDIORKA_ITEMS: readonly PracticeItem[] = [
  inVersions<{ id: NuclideId; genitive: string; protons: string; neutrons: string }>(
    'lausar',
    [
      { id: 'Be-9', genitive: 'beryllíums-9', protons: 'fjórar', neutrons: 'fimm' },
      { id: 'Li-7', genitive: 'liþíums-7', protons: 'þrjár', neutrons: 'fjórar' },
      { id: 'B-11', genitive: 'bórs-11', protons: 'fimm', neutrons: 'sex' },
    ],
    ({ id, genitive, protons, neutrons }) => {
      const { z, a } = nuclide(id);
      const n = a - z;
      return {
        prompt: `Hvað vega eindirnar í kjarna ${genitive}, ${written(id)}, samtals þegar þær eru lausar?`,
        given: `Róteind {${printDecimal(PROTON, 6)} amu}, nifteind {${printDecimal(NEUTRON, 6)} amu}.`,
        tolerance: 0.0005,
        fields: [{ label: 'Massi', unit: 'amu', answer: looseMass(id), digits: 4 }],
        slip: ([typed]) =>
          near(typed, n * PROTON + z * NEUTRON, 0.00004)
            ? `Hér eru róteindirnar ${neutrons} og nifteindirnar ${protons}. Hvort segir sætistalan til um fjölda róteinda eða nifteinda?`
            : near(typed, z * PROTON + a * NEUTRON, 0.0005)
              ? `Talan ${a} er fjöldi allra kjarnaeinda, bæði róteinda og nifteinda.`
              : near(typed, a, 0.0001)
                ? 'Þetta er massatalan. Notaðu massa eindanna sem er gefinn.'
                : 'Teldu fyrst róteindirnar og nifteindirnar. Neðri talan er fjöldi róteinda og sú efri fjöldi allra kjarnaeinda.',
        worked: `Róteindirnar eru ${z} og nifteindirnar ${n}: {${z} · ${printDecimal(PROTON, 6)} + ${n} · ${printDecimal(NEUTRON, 6)}} = {${printDecimal(looseMass(id), 4)} amu}.`,
      };
    }
  ),
  inVersions<{ id: NuclideId; genitive: string; atomWord: string }>(
    'kjarnamassi',
    [
      { id: 'F-19', genitive: 'flúors-19', atomWord: 'flúoratómi' },
      { id: 'Na-23', genitive: 'natríums-23', atomWord: 'natríumatómi' },
      { id: 'P-31', genitive: 'fosfórs-31', atomWord: 'fosfóratómi' },
    ],
    ({ id, genitive, atomWord }) => {
      const { z, a } = nuclide(id);
      const whole = ATOM_MASS[id];
      return {
        prompt: `Hvað vegur kjarni ${genitive}, ${written(id)}?`,
        given: `Massi atómsins er ${atom(id)} og rafeind vegur {${printDecimal(ELECTRON, 6)} amu}.`,
        tolerance: 0.0005,
        fields: [{ label: 'Massi', unit: 'amu', answer: nuclearMass(id), digits: 4 }],
        slip: ([typed]) =>
          near(typed, whole, 0.00001)
            ? 'Þetta er massi atómsins. Hvað er í atóminu sem er ekki í kjarnanum?'
            : near(typed, whole - a * ELECTRON, 0.00001)
              ? `Hér er massi ${a} rafeinda dreginn frá. Hve margar rafeindir eru í ${atomWord}?`
              : near(typed, whole - ELECTRON, 0.00001)
                ? 'Hér er ein rafeind dregin frá. Hve margar eru þær í atóminu?'
                : typed > whole
                  ? 'Kjarninn er hluti af atóminu, svo hann getur ekki verið þyngri en það.'
                  : 'Dragðu massa rafeindanna frá massa atómsins. Rafeindirnar eru jafnmargar og róteindirnar.',
        worked: `Rafeindirnar eru ${z}: {${printDecimal(whole, 6)} − ${z} · ${printDecimal(ELECTRON, 6)}} = {${printDecimal(nuclearMass(id), 4)} amu}.`,
      };
    }
  ),
  {
    id: 'hvad',
    kind: 'choice',
    prompt: 'Hvað er bindiorka kjarna?',
    options: [
      {
        id: 'sundra',
        text: 'Orkan sem þarf til að sundra honum í stakar kjarnaeindir',
        correct: true,
        why: 'Jafnmikil orka losnaði þegar kjarninn varð til úr eindunum og massinn minnkaði sem henni nemur.',
      },
      {
        id: 'geymd',
        text: 'Orkan sem er geymd í kjarnanum og losnar úr honum þegar hann klofnar',
        why: 'Ef svo væri fengist orka með því að slíta eindirnar hverja frá annarri. Toga þær hver í aðra eða hrinda þær hver annarri frá sér?',
      },
      {
        id: 'rafeindir',
        text: 'Orkan sem heldur rafeindunum á brautum um kjarnann',
        why: 'Rafeindirnar eru utan við kjarnann. Bindiorkan snýst um eindirnar í honum.',
      },
      {
        id: 'geislun',
        text: 'Orkan sem geislavirkur kjarni sendir frá sér',
        why: 'Stöðugir kjarnar senda ekkert frá sér en hafa samt bindiorku.',
      },
    ],
  },
  inVersions<{ id: NuclideId; genitive: string; electrons: string }>(
    'ryrd',
    [
      { id: 'N-14', genitive: 'niturs-14', electrons: 'sjö' },
      { id: 'C-12', genitive: 'kolefnis-12', electrons: 'sex' },
      { id: 'F-19', genitive: 'flúors-19', electrons: 'níu' },
    ],
    ({ id, genitive, electrons }) => {
      const { z, a } = nuclide(id);
      return {
        prompt: `Hver er massarýrð ${genitive}, ${written(id)}?`,
        given: `Massi atómsins er ${atom(id)}.\n${PARTICLES_GIVEN}`,
        hint: 'Í töflum er massi atóms, ekki kjarna.',
        tolerance: 0,
        fields: [{ label: 'Δm', unit: 'amu', answer: defect(id), percent: 1, digits: 4 }],
        slip: ([typed]) =>
          near(typed, withAtom(id))
            ? `Hér er massi atómsins notaður, með rafeindunum ${electrons}. Hvað vegur kjarninn einn?`
            : near(typed, withAtom(id) - z * ELECTRON)
              ? 'Rafeindirnar eru hluti af massa atómsins. Á þá að leggja massa þeirra við eða draga hann frá?'
              : typed < 0
                ? 'Massarýrð er jákvæð tala. Hvort er þyngra, lausu eindirnar eða kjarninn?'
                : `Reiknaðu hvað ${z} róteindir og ${a - z} nifteindir vega samtals. Dragðu svo massa kjarnans frá því.`,
        worked: `Lausu eindirnar vega {${printDecimal(looseMass(id), 4)} amu} og kjarninn {${printDecimal(ATOM_MASS[id], 4)} − ${printDecimal(z * ELECTRON, 4)} = ${printDecimal(nuclearMass(id), 4)} amu}. Munurinn er {${printDecimal(defect(id), 4)} amu}.`,
      };
    }
  ),
  inVersions(
    'orka',
    [
      { genitive: 'súrefnis-16', a: 16, lost: 0.13701 },
      { genitive: 'natríums-23', a: 23, lost: rounded('Na-23') },
      { genitive: 'kalsíums-40', a: 40, lost: rounded('Ca-40') },
    ],
    ({ genitive, a, lost }) => ({
      prompt: `Hver er bindiorka ${genitive} í J á hvern kjarna?`,
      given: `Massarýrðin er {${printDecimal(lost, 5)} amu}.\n${ENERGY_GIVEN}`,
      tolerance: 0,
      fields: [
        {
          label: 'E',
          unit: 'J',
          answer: energyOf(lost),
          percent: 1,
          digits: 3,
          scientific: true,
        },
      ],
      slip: ([typed]) =>
        unitSlip(typed, lost) ??
        (near(typed, energyOf(lost) / a)
          ? 'Þetta er orkan á hverja kjarnaeind. Spurt er um allan kjarnann.'
          : 'Breyttu massarýrðinni fyrst í kg og notaðu svo {E = Δm · c²}.'),
      worked: `{Δm = ${printDecimal(lost, 5)} · ${formatScientific(KG, 5)}} = {${formatScientific(lost * KG, 4)} kg} og {E = Δm · (${formatScientific(C, 4)})²} = {${formatScientific(energyOf(lost), 3)} J}.`,
    })
  ),
  inVersions(
    'mol',
    [
      { genitive: 'magnesíums-24', a: 24, energy: 3.18e-11 },
      { genitive: 'járns-56', a: 56, energy: totalOf('Fe-56') },
      { genitive: 'kolefnis-12', a: 12, energy: totalOf('C-12') },
    ],
    ({ genitive, a, energy }) => {
      const answer = (energy * AVOGADRO) / 1000;
      return {
        prompt: `Hve mikla orku þarf til að sundra {1,00 móli} af kjörnum ${genitive}, í kJ?`,
        given: `Bindiorkan er {${formatScientific(energy, 3)} J} á hvern kjarna. Í einu móli eru {${formatScientific(AVOGADRO, 4)}} kjarnar.`,
        tolerance: 0,
        fields: [{ label: 'E', unit: 'kJ', answer, percent: 1, digits: 3, scientific: true }],
        slip: ([typed]) =>
          near(typed, answer * 1000)
            ? 'Þetta er orkan í J. Spurt er um kJ.'
            : near(typed, answer * 1e6)
              ? 'Hér er margfaldað með 1000. Eru fleiri eða færri kJ en J í sömu orku?'
              : near(typed, answer / a) || near(typed, (answer * 1000) / a)
                ? `Hér er deilt með ${a}. Bindiorkan sem er gefin er fyrir hvern kjarna, ekki hvert gramm eða hverja eind.`
                : 'Margfaldaðu orkuna fyrir einn kjarna með fjölda kjarna í einu móli og breyttu J í kJ.',
        worked: `{${formatScientific(energy, 3)} · ${formatScientific(AVOGADRO, 4)}} = {${formatScientific(answer * 1000, 3)} J}, eða {${formatScientific(answer, 3)} kJ}.`,
      };
    }
  ),
  inVersions<{ id: NuclideId; genitive: string }>(
    'brennisteinn',
    [
      { id: 'S-32', genitive: 'brennisteins-32' },
      { id: 'P-31', genitive: 'fosfórs-31' },
      { id: 'Ar-40', genitive: 'argons-40' },
    ],
    ({ id, genitive }) => ({
      prompt: `Hver er bindiorka ${genitive}, ${written(id)}, í J á hvern kjarna?`,
      given: `Massi atómsins er ${atom(id)}.\n${PARTICLES_GIVEN}\n${ENERGY_GIVEN}`,
      hint: 'Byrjaðu á massarýrðinni.',
      tolerance: 0,
      fields: [
        {
          label: 'E',
          unit: 'J',
          answer: bindingEnergy(id),
          percent: 1,
          digits: 3,
          scientific: true,
        },
      ],
      slip: ([typed]) =>
        near(typed, energyOf(withAtom(id)))
          ? `Hér er massi atómsins notaður, með rafeindunum ${nuclide(id).z}. Hvað vegur kjarninn einn?`
          : (unitSlip(typed, defect(id)) ??
            'Finndu fyrst massa kjarnans, svo massarýrðina og breyttu henni í kg áður en þú margfaldar með c².'),
      worked: `Kjarninn vegur {${printDecimal(nuclearMass(id), 4)} amu} og lausu eindirnar {${printDecimal(looseMass(id), 4)} amu}. {Δm = ${printDecimal(defect(id), 4)} amu} = {${formatScientific(defect(id) * KG, 4)} kg} og {E = ${formatScientific(bindingEnergy(id), 3)} J}.`,
    })
  ),
];

/** The example on the page before the practice, one line at a time. */
const EX = 'Li-7' satisfies NuclideId;
const { z: P, a: A } = nuclide(EX);
export const BINDIORKA_STEPS: readonly { name: string; working: string }[] = [
  {
    name: `Lausu eindirnar, ${P} róteindir og ${A - P} nifteindir`,
    working: `{${P} · ${printDecimal(PROTON, 6)} + ${A - P} · ${printDecimal(NEUTRON, 6)}} = {${printDecimal(looseMass(EX), 6)} amu}`,
  },
  {
    name: 'Kjarninn, atómið án rafeindanna',
    working: `{${printDecimal(ATOM_MASS[EX], 6)} − ${P} · ${printDecimal(ELECTRON, 6)}} = {${printDecimal(nuclearMass(EX), 6)} amu}`,
  },
  {
    name: 'Massarýrðin',
    working: `{Δm = ${printDecimal(defect(EX), 6)} amu} = {${formatScientific(defect(EX) * KG, 4)} kg}`,
  },
  {
    name: 'Bindiorkan',
    working: `{E = Δm · c²} = {${formatScientific(bindingEnergy(EX), 3)} J}`,
  },
];
