import type { PracticeItem } from '@shared/components';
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

const MG = { energy: 3.18e-11, mol: 1 };
const MG_ANSWER = (MG.energy * AVOGADRO * MG.mol) / 1000;
const O_DEFECT = 0.13701;

export const BINDIORKA_ITEMS: readonly PracticeItem[] = [
  {
    id: 'lausar',
    kind: 'number',
    prompt: `Hvað vega eindirnar í kjarna beryllíums-9, ${written('Be-9')}, samtals þegar þær eru lausar?`,
    given: `Róteind {${printDecimal(PROTON, 6)} amu}, nifteind {${printDecimal(NEUTRON, 6)} amu}.`,
    tolerance: 0.0005,
    fields: [{ label: 'Massi', unit: 'amu', answer: looseMass('Be-9'), digits: 4 }],
    slip: ([typed]) =>
      near(typed, 5 * PROTON + 4 * NEUTRON, 0.00004)
        ? 'Hér eru róteindirnar fimm og nifteindirnar fjórar. Hvort segir sætistalan til um fjölda róteinda eða nifteinda?'
        : near(typed, 4 * PROTON + 9 * NEUTRON, 0.0005)
          ? 'Talan 9 er fjöldi allra kjarnaeinda, bæði róteinda og nifteinda.'
          : near(typed, 9, 0.0001)
            ? 'Þetta er massatalan. Notaðu massa eindanna sem er gefinn.'
            : 'Teldu fyrst róteindirnar og nifteindirnar. Neðri talan er fjöldi róteinda og sú efri fjöldi allra kjarnaeinda.',
    worked: `Róteindirnar eru 4 og nifteindirnar 5: {4 · ${printDecimal(PROTON, 6)} + 5 · ${printDecimal(NEUTRON, 6)}} = {${printDecimal(looseMass('Be-9'), 4)} amu}.`,
  },
  {
    id: 'kjarnamassi',
    kind: 'number',
    prompt: `Hvað vegur kjarni flúors-19, ${written('F-19')}?`,
    given: `Massi atómsins er ${atom('F-19')} og rafeind vegur {${printDecimal(ELECTRON, 6)} amu}.`,
    tolerance: 0.0005,
    fields: [{ label: 'Massi', unit: 'amu', answer: nuclearMass('F-19'), digits: 4 }],
    slip: ([typed]) =>
      near(typed, ATOM_MASS['F-19'], 0.00001)
        ? 'Þetta er massi atómsins. Hvað er í atóminu sem er ekki í kjarnanum?'
        : near(typed, ATOM_MASS['F-19'] - 19 * ELECTRON, 0.00001)
          ? 'Hér er massi 19 rafeinda dreginn frá. Hve margar rafeindir eru í flúoratómi?'
          : near(typed, ATOM_MASS['F-19'] - ELECTRON, 0.00001)
            ? 'Hér er ein rafeind dregin frá. Hve margar eru þær í atóminu?'
            : typed > ATOM_MASS['F-19']
              ? 'Kjarninn er hluti af atóminu, svo hann getur ekki verið þyngri en það.'
              : 'Dragðu massa rafeindanna frá massa atómsins. Rafeindirnar eru jafnmargar og róteindirnar.',
    worked: `Rafeindirnar eru 9: {${printDecimal(ATOM_MASS['F-19'], 6)} − 9 · ${printDecimal(ELECTRON, 6)}} = {${printDecimal(nuclearMass('F-19'), 4)} amu}.`,
  },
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
  {
    id: 'ryrd',
    kind: 'number',
    prompt: `Hver er massarýrð niturs-14, ${written('N-14')}?`,
    given: `Massi atómsins er ${atom('N-14')}.\n${PARTICLES_GIVEN}`,
    hint: 'Í töflunni er massi atóms, ekki kjarna.',
    tolerance: 0,
    fields: [{ label: 'Δm', unit: 'amu', answer: defect('N-14'), percent: 1, digits: 4 }],
    slip: ([typed]) =>
      near(typed, withAtom('N-14'))
        ? 'Hér er massi atómsins notaður, með rafeindunum sjö. Hvað vegur kjarninn einn?'
        : near(typed, withAtom('N-14') - 7 * ELECTRON)
          ? 'Rafeindirnar eru hluti af massa atómsins. Á þá að leggja massa þeirra við eða draga hann frá?'
          : typed < 0
            ? 'Massarýrð er jákvæð tala. Hvort er þyngra, lausu eindirnar eða kjarninn?'
            : 'Reiknaðu hvað 7 róteindir og 7 nifteindir vega samtals. Dragðu svo massa kjarnans frá því.',
    worked: `Lausu eindirnar vega {${printDecimal(looseMass('N-14'), 4)} amu} og kjarninn {${printDecimal(ATOM_MASS['N-14'], 4)} − 0,0038 = ${printDecimal(nuclearMass('N-14'), 4)} amu}. Munurinn er {${printDecimal(defect('N-14'), 4)} amu}.`,
  },
  {
    id: 'orka',
    kind: 'number',
    prompt: 'Hver er bindiorka súrefnis-16 í J á hvern kjarna?',
    given: `Massarýrðin er {${printDecimal(O_DEFECT, 5)} amu}.\n${ENERGY_GIVEN}`,
    tolerance: 0,
    fields: [
      {
        label: 'E',
        unit: 'J',
        answer: energyOf(O_DEFECT),
        percent: 1,
        digits: 3,
        scientific: true,
      },
    ],
    slip: ([typed]) =>
      unitSlip(typed, O_DEFECT) ??
      (near(typed, energyOf(O_DEFECT) / 16)
        ? 'Þetta er orkan á hverja kjarnaeind. Spurt er um allan kjarnann.'
        : 'Breyttu massarýrðinni fyrst í kg og notaðu svo {E = Δm · c²}.'),
    worked: `{Δm = ${printDecimal(O_DEFECT, 5)} · ${formatScientific(KG, 5)}} = {${formatScientific(O_DEFECT * KG, 4)} kg} og {E = Δm · (${formatScientific(C, 4)})²} = {${formatScientific(energyOf(O_DEFECT), 3)} J}.`,
  },
  {
    id: 'mol',
    kind: 'number',
    prompt: 'Hve mikla orku þarf til að sundra {1,00 móli} af magnesíum-24 kjörnum, í kJ?',
    given: `Bindiorkan er {${formatScientific(MG.energy, 3)} J} á hvern kjarna. Í einu móli eru {${formatScientific(AVOGADRO, 4)}} kjarnar.`,
    tolerance: 0,
    fields: [
      { label: 'E', unit: 'kJ', answer: MG_ANSWER, percent: 1, digits: 3, scientific: true },
    ],
    slip: ([typed]) =>
      near(typed, MG_ANSWER * 1000)
        ? 'Þetta er orkan í J. Spurt er um kJ.'
        : near(typed, MG_ANSWER * 1e6)
          ? 'Hér er margfaldað með 1000. Eru fleiri eða færri kJ en J í sömu orku?'
          : near(typed, MG_ANSWER / 24) || near(typed, (MG_ANSWER * 1000) / 24)
            ? 'Hér er deilt með 24. Bindiorkan sem er gefin er fyrir hvern kjarna, ekki hvert gramm eða hverja eind.'
            : 'Margfaldaðu orkuna fyrir einn kjarna með fjölda kjarna í einu móli og breyttu J í kJ.',
    worked: `{${formatScientific(MG.energy, 3)} · ${formatScientific(AVOGADRO, 4)}} = {${formatScientific(MG_ANSWER * 1000, 3)} J}, eða {${formatScientific(MG_ANSWER, 3)} kJ}.`,
  },
  {
    id: 'brennisteinn',
    kind: 'number',
    prompt: `Hver er bindiorka brennisteins-32, ${written('S-32')}, í J á hvern kjarna?`,
    given: `Massi atómsins er ${atom('S-32')}.\n${PARTICLES_GIVEN}\n${ENERGY_GIVEN}`,
    hint: 'Byrjaðu á massarýrðinni.',
    tolerance: 0,
    fields: [
      {
        label: 'E',
        unit: 'J',
        answer: bindingEnergy('S-32'),
        percent: 1,
        digits: 3,
        scientific: true,
      },
    ],
    slip: ([typed]) =>
      near(typed, energyOf(withAtom('S-32')))
        ? 'Hér er massi atómsins notaður, með rafeindunum 16. Hvað vegur kjarninn einn?'
        : (unitSlip(typed, defect('S-32')) ??
          'Finndu fyrst massa kjarnans, svo massarýrðina og breyttu henni í kg áður en þú margfaldar með c².'),
    worked: `Kjarninn vegur {${printDecimal(nuclearMass('S-32'), 4)} amu} og lausu eindirnar {${printDecimal(looseMass('S-32'), 4)} amu}. {Δm = ${printDecimal(defect('S-32'), 4)} amu} = {${formatScientific(defect('S-32') * KG, 4)} kg} og {E = ${formatScientific(bindingEnergy('S-32'), 3)} J}.`,
  },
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
