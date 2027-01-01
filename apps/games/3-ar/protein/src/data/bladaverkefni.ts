import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';

import {
  type Amino,
  chargeAtSeven,
  chargeOf,
  formAt,
  peptideMass,
  WATER_MASS,
} from '../engine/amino';
import { ALA, ASP, GLY, LYS, pIOf, SER, THR, TYR, VAL, PHE, written } from './aminos';
import { one, signed, two } from './hledsla';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): a peptide drawn from its
 * three-letter name, an amino acid followed from low to high pH, and fish that turns white in
 * lime juice. Charges, masses and pI come from the game's own table.
 * Never take a task or a number from a class test, which is confidential.
 */

// ------------------------------------------------- 1. a peptide drawn

export const PEPTIDES: Readonly<Record<string, readonly Amino[]>> = {
  peptid: [VAL, LYS, SER],
  'peptid-2': [GLY, ASP, TYR],
  'peptid-3': [PHE, THR, ALA],
};
const SIDE: Record<string, string> = {
  basisk: 'ber +1',
  sur: 'ber −1',
};

function peptideTask(id: string): PaperTask {
  const peptide = PEPTIDES[id];
  const turned = [...peptide].reverse();
  const masses = peptide.map(({ mass }) => mass);
  const charge = chargeAtSeven(peptide);
  const charged = peptide.find(({ class: kind }) => kind in SIDE);
  return {
    id,
    heading: 'Teiknaðu þrípeptíð',
    task: [
      `Þrípeptíðið er {${written(peptide)}}. Þú mátt fletta upp hliðarkeðjunum.`,
      `Mólmassi: ${peptide.map(({ name, mass }) => `${name} {${mass} g/mól}`).join(', ')} og vatn {${WATER_MASS} g/mól}.`,
    ],
    parts: [
      'Teiknaðu peptíðið eins og það er við pH 7. Merktu peptíðtengin, amínendann og karboxýlendann.',
      'Reiknaðu mólmassa peptíðsins.',
      'Hver er heildarhleðsla þess við pH 7?',
      `Er {${written(turned)}} sama efnið? Rökstyddu svarið.`,
    ],
    solution: [
      'a) Teikningin er hér fyrir ofan. Peptíðtengin eru tvö, á milli C=O og N. Amínendinn er NH₃⁺ og karboxýlendinn COO⁻.',
      `b) Tvær vatnssameindir losna þegar tengin tvö myndast: {${masses.join(' + ')} − 2 × ${WATER_MASS}} {= ${peptideMass(masses)} g/mól}`,
      charged
        ? `c) Endarnir bera +1 og −1 og jafnast út. Hliðarkeðjan á ${charged.short} ${SIDE[charged.class]}, svo að heildarhleðslan er ${signed(charge)}.`
        : 'c) Endarnir bera +1 og −1 og jafnast út. Engin hliðarkeðjanna ber hleðslu, svo að heildarhleðslan er 0.',
      `d) Nei. Peptíð er lesið frá amínendanum. Í því fyrra er ${peptide[0].short} með lausan amínhóp en í því seinna ${turned[0].short}. Þetta eru tvö ólík efni.`,
    ],
    checks: [
      { id: 'endar', text: 'NH₃⁺ er á öðrum endanum og COO⁻ á hinum.' },
      { id: 'tengi', text: 'Peptíðtengin tvö eru merkt á milli C=O og N.' },
      { id: 'hlidar', text: 'Hver hliðarkeðja er á kolefninu á milli N og C=O.' },
      { id: 'vatn', text: 'Ég dreg tvær vatnssameindir frá, ekki þrjár.' },
      { id: 'rod', text: 'Ég rökstyð að röðin skipti máli.' },
    ],
  };
}

// ------------------------------------------------- 2. an amino acid and pH

/** The name, its genitive, and where its groups hold H⁺. */
interface Followed {
  amino: Amino;
  genitive: string;
}
export const FOLLOWED: Readonly<Record<string, Followed>> = {
  hledsla: { amino: ASP, genitive: 'aspartínsýru' },
  'hledsla-2': { amino: LYS, genitive: 'lýsíns' },
  'hledsla-3': { amino: SER, genitive: 'seríns' },
};
const STRIP_PH = 6;

/** The pKₐ values from the lowest, with the group each belongs to. */
const pksOf = ({ pk }: Amino): { value: number; group: string }[] =>
  [
    { value: pk.acid, group: 'karboxýlhópurinn' },
    { value: pk.amine, group: 'amínhópurinn' },
    ...(pk.side === undefined ? [] : [{ value: pk.side, group: 'hliðarkeðjan' }]),
  ].sort((a, b) => a.value - b.value);

/** One pH inside every stretch between the pKₐ values, and the charge of the form there. */
export const stretchesOf = (amino: Amino) => {
  const pks = pksOf(amino);
  const edges = [0, ...pks.map(({ value }) => value), 14];
  return edges.slice(1).map((edge, index) => ({
    from: index === 0 ? null : edges[index],
    to: index === pks.length ? null : edge,
    charge: chargeOf(amino, formAt(amino, (edges[index] + edge) / 2)),
    form: formAt(amino, (edges[index] + edge) / 2),
    loses: index === 0 ? null : pks[index - 1].group,
  }));
};
const stretchWords = ({ from, to }: { from: number | null; to: number | null }): string =>
  from === null
    ? `Undir pH ${two(to!)}`
    : to === null
      ? `Yfir pH ${two(from)}`
      : `Á milli pH ${two(from)} og ${two(to)}`;

function chargeTask(id: string): PaperTask {
  const { amino, genitive } = FOLLOWED[id];
  const stretches = stretchesOf(amino);
  const neutral = stretches.find(({ charge }) => charge === 0)!;
  const pI = pIOf(amino);
  const pks = pksOf(amino);
  const answer =
    Math.abs(pI - STRIP_PH) < 0.5
      ? `pH ${STRIP_PH} er mjög nálægt pI, svo að heildarhleðslan er nánast 0. Sameindin hreyfist varla.`
      : pI < STRIP_PH
        ? `pH ${STRIP_PH} er hærra en pI. Þá er heildarhleðslan mínus og sameindin fer að jákvæða raftroðinu.`
        : `pH ${STRIP_PH} er lægra en pI. Þá er heildarhleðslan plús og sameindin fer að neikvæða raftroðinu.`;
  return {
    id,
    heading: 'Amínósýra við hækkandi pH',
    task: [
      `pKₐ-gildi ${genitive}: ${pks.map(({ value, group }) => `${group} {${two(value)}}`).join(', ')}.`,
    ],
    parts: [
      `Byrjaðu við pH 1 og teiknaðu hvert form ${genitive} af öðru eftir því sem pH hækkar.`,
      'Skrifaðu heildarhleðslu við hvert form og á hvaða pH-bili mest er af því.',
      'Við hvaða pH er heildarhleðslan 0? Hvað er það pH kallað?',
      `Lausn með {pH ${STRIP_PH}} er sett í rafdrátt. Hvert fer sameindin, ef hún hreyfist?`,
    ],
    solution: [
      `a) Við pH 1 halda allir hóparnir H⁺. Þeir missa það svo einn af öðrum, sá með lægsta pKₐ fyrst. Formin eru hér fyrir ofan.`,
      'b) Hleðslan lækkar um 1 í hvert sinn sem H⁺ fer:',
      ...stretches.map(
        (stretch) =>
          `${stretchWords(stretch)}: ${signed(stretch.charge)}${stretch.loses ? `. Nú hefur ${stretch.loses} misst H⁺.` : ''}`
      ),
      `c) Mitt á milli {${two(neutral.from!)}} og {${two(neutral.to!)}}, við um það bil {pH ${one(pI)}}. Það er kallað pI.`,
      `d) ${answer}`,
    ],
    checks: [
      {
        id: 'form',
        text: `Formin eru ${stretches.length === 4 ? 'fjögur' : 'þrjú'} og rétt teiknuð.`,
      },
      { id: 'rod', text: 'Hópurinn með lægsta pKₐ missir H⁺ fyrst.' },
      { id: 'hledsla', text: 'Heildarhleðslan lækkar um 1 á milli forma.' },
      {
        id: 'pi',
        text: `pI ${genitive} er á milli tveggja pKₐ-gilda, sitt hvorum megin við formið með hleðsluna 0.`,
      },
      { id: 'raftrod', text: 'Ég ber pH saman við pI til að finna hleðsluna.' },
    ],
  };
}

// ------------------------------------------------- 3. fish in lime juice

const FISH: PaperTask = {
  id: 'fiskur',
  heading: 'Fiskur í límónusafa',
  task: [
    'Hrár fiskur er settur í límónusafa. Eftir nokkra klukkutíma er hann hvítur og stífur eins og soðinn fiskur, þótt hann hafi aldrei hitnað. Safinn er um pH 2.',
  ],
  parts: [
    'Hvað gerir sýran við hleðslur á hliðarkeðjum súrra og basískra amínósýra?',
    'Hvaða kraftar eða tengi í próteininu rofna við það?',
    'Hvaða stig byggingarinnar breytast og hvert þeirra breytist ekki? Rökstyddu svarið.',
    'Fiskurinn verður ekki aftur glær þótt safinn sé skolaður af honum. Hvers vegna?',
  ],
  solution: [
    'a) Við pH 2 er mikið af H⁺. COO⁻ á súrum hliðarkeðjum tekur við H⁺ og verður COOH, svo að mínusinn hverfur. Basísku hliðarkeðjurnar halda sínum plús.',
    'b) Saltbrýrnar rofna, því að þær þurfa bæði plús og mínus. Vetnistengi raskast líka. Eftir er mikið af plúsum sem hrinda hver öðrum frá sér og keðjan raknar sundur.',
    'c) Fjórða, þriðja og annars stigs bygging breytast, því að veikir kraftar á milli hluta keðjunnar halda þeim saman. Fyrsta stigs bygging er röð amínósýranna. Peptíðtengin eru samgild og rofna ekki í safanum. Þetta er afmyndun.',
    'd) Óskautuðu hliðarkeðjurnar sem voru inni í próteininu eru komnar út og festast við næstu keðjur. Úr verður net sem dreifir ljósi og er því hvítt og stíft. Keðjurnar eru flæktar saman og finna ekki aftur sína fyrri lögun.',
  ],
  checks: [
    { id: 'coo', text: 'COO⁻ tekur við H⁺ og missir hleðsluna.' },
    { id: 'saltbru', text: 'Ég nefni að saltbrýr rofni.' },
    { id: 'stig', text: 'Fyrsta stigs bygging er sú eina sem breytist ekki.' },
    { id: 'peptid', text: 'Ég nefni að peptíðtengin eru samgild og rofna ekki.' },
    { id: 'net', text: 'Ég nefni að keðjurnar festast saman í net.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  Object.keys(PEPTIDES).map(peptideTask),
  Object.keys(FOLLOWED).map(chargeTask),
  FISH,
];
