import type { ReactNode } from 'react';

import { ExtraMark, PhoneDisclosure } from '@shared/components';

import { ChoiceLevel, type ChoiceExtras, type ChoiceItem, type LevelProps } from './ChoiceLevel';
import { GroupDrawing, type DrawnPart } from './GroupDrawing';

/**
 * Stig 3: the five functional groups the course teaches (alkóhól, aldehýð, ketón,
 * karboxýlsýra, ester), on two teaching pages and eleven questions on the shared practice
 * loop (docs/game-ux-standard.md). The level ends there, `N af 11 rétt`.
 *
 * Eter, amín, amíð and cis and trans belong to the elective course on organic chemistry
 * (Siggi, 2026-12-23), so they are `Ítarefni`: two pages and seven questions opened from the
 * result, each with the mark at its heading, and never counted. The pages and the loop
 * itself are `ChoiceLevel`'s.
 */

export const LEVEL3_TITLE = 'Stig 3: Hagnýtar sameindir';

interface FunctionalGroup {
  nameIcelandic: string;
  formula: string;
  suffix: string;
  /** What the name ending is called on the card: an ether's group is a prefix (kafli 20.2). */
  affixLabel?: 'Forskeyti';
  example: string;
  exampleName: string;
  /** The example written out with its bonds, and what that shows, for a screen reader. */
  drawn: readonly DrawnPart[];
  drawnLabel: string;
  description: ReactNode;
  /** Beyond the course: taught and asked only in the level's Ítarefni. */
  extra?: true;
}

/** An ending in running text stays on one line: `-sýra` would break after its hyphen. */
const Whole = ({ children }: { children: string }) => (
  <span className="whitespace-nowrap">{children}</span>
);

const functionalGroups: FunctionalGroup[] = [
  {
    nameIcelandic: 'Alkóhól',
    formula: '–OH',
    suffix: '-ól',
    example: 'CH₃OH',
    exampleName: 'metanól',
    drawn: [{ text: 'CH₃' }, { text: 'OH', group: true }],
    drawnLabel: 'OH-hópur tengdur við kolefni.',
    description: 'OH-hópur á kolefni. Hann heitir hýdroxýlhópur.',
  },
  {
    nameIcelandic: 'Aldehýð',
    formula: '–CHO',
    suffix: '-al',
    example: 'CH₃CHO',
    exampleName: 'etanal',
    drawn: [{ text: 'CH₃' }, { text: 'C', group: true, oxygen: true }, { text: 'H', group: true }],
    drawnLabel: 'Endakolefni með súrefni á tvítengi og vetni.',
    description:
      'C=O á enda keðju, með vetni á sama kolefni. C=O heitir karbónýlhópur og er líka í hópunum hér á eftir.',
  },
  {
    nameIcelandic: 'Ketón',
    formula: 'C–CO–C',
    suffix: '-on',
    example: 'CH₃COCH₃',
    exampleName: 'própanon',
    drawn: [{ text: 'CH₃' }, { text: 'C', group: true, oxygen: true }, { text: 'CH₃' }],
    drawnLabel: 'Kolefni með súrefni á tvítengi, milli tveggja kolefna.',
    description: 'C=O inni í keðju, milli tveggja kolefna.',
  },
  {
    nameIcelandic: 'Karboxýlsýra',
    formula: '–COOH',
    suffix: '-sýra',
    example: 'CH₃COOH',
    exampleName: 'etansýra',
    drawn: [{ text: 'CH₃' }, { text: 'C', group: true, oxygen: true }, { text: 'OH', group: true }],
    drawnLabel: 'Endakolefni með súrefni á tvítengi og OH-hóp.',
    description: 'C=O og OH-hópur á sama kolefni. Saman heita þau karboxýlhópur.',
  },
  // The ester follows the book's kafli 20.3 (m68848); its ending is the class booklet's `-at`
  // (Siggi, 2026-12-23). It is the last family the course teaches.
  {
    nameIcelandic: 'Ester',
    formula: '–COO–C',
    suffix: '-at',
    example: 'CH₃COOCH₃',
    exampleName: 'metýletanat',
    drawn: [
      { text: 'CH₃' },
      { text: 'C', group: true, oxygen: true },
      { text: 'O', group: true },
      { text: 'CH₃' },
    ],
    drawnLabel: 'Kolefni með súrefni á tvítengi, og annað súrefni milli þess og næsta kolefnis.',
    description: (
      <>
        Ester myndast úr karboxýlsýru og alkóhóli. Fremst í nafninu stendur hópurinn úr alkóhólinu.
        Hann er tengdur við súrefnið, lengst til hægri á myndinni: metýl. Svo kemur nafn sýrunnar,
        með <Whole>-at</Whole> í stað <Whole>-sýra</Whole>: etansýra verður etanat. Annað algengt
        heiti á metýletanati er metýlasetat.
      </>
    ),
  },
  // Ítarefni: ethers, amines and amides, named as the book names its own examples (kafli
  // 20.2 and 20.4, m68847 and m68849).
  {
    extra: true,
    nameIcelandic: 'Eter',
    formula: 'C–O–C',
    suffix: 'alkoxý-',
    affixLabel: 'Forskeyti',
    example: 'CH₃OCH₂CH₃',
    exampleName: 'metoxýetan',
    drawn: [{ text: 'CH₃' }, { text: 'O', group: true }, { text: 'CH₂' }, { text: 'CH₃' }],
    drawnLabel: 'Súrefni milli tveggja kolefna.',
    description:
      'Súrefnisatóm milli tveggja kolefnisatóma. Eter hefur ekkert viðskeyti. Styttri keðjan og súrefnið eru nefnd saman framan við lengri keðjuna: metoxý- með einu kolefni, etoxý- með tveimur. Annað algengt heiti á metoxýetani er etýlmetýleter.',
  },
  {
    extra: true,
    nameIcelandic: 'Amín',
    formula: '–NH₂',
    suffix: '-amín',
    example: 'CH₃NH₂',
    exampleName: 'metýlamín',
    drawn: [{ text: 'CH₃' }, { text: 'NH₂', group: true }],
    drawnLabel: 'NH₂-hópur tengdur við kolefni.',
    description:
      'Nituratóm með stakt rafeindapar og þrjú tengi við kolefni eða vetni. Kolefnishóparnir á nitrinu eru taldir með dí- (tveir) og trí- (þrír): metýlamín, dímetýlamín, trímetýlamín. Amín eru veikir basar, eins og ammoníak.',
  },
  {
    extra: true,
    nameIcelandic: 'Amíð',
    formula: '–CONH₂',
    suffix: '-amíð',
    example: 'CH₃CONH₂',
    exampleName: 'etanamíð',
    drawn: [
      { text: 'CH₃' },
      { text: 'C', group: true, oxygen: true },
      { text: 'NH₂', group: true },
    ],
    drawnLabel: 'Kolefni með súrefni á tvítengi og NH₂-hóp.',
    description:
      'Nituratóm tengt við kolefnið í C=O. Myndast úr karboxýlsýru og amíni eða ammoníaki, eins og ester úr sýru og alkóhóli. Annað algengt heiti á etanamíði er asetamíð.',
  },
];

interface Challenge {
  id: number;
  type: 'identify' | 'name' | 'structure' | 'isomer';
  question: string;
  formula?: string;
  structure?: string;
  correctAnswer: string;
  options: string[];
  explanation: string;
  /** Beyond the course: asked in the level's Ítarefni, after its result, and not counted. */
  extra?: true;
}

const challenges: Challenge[] = [
  // Identification challenges
  {
    id: 1,
    type: 'identify',
    question: 'Hvaða virknihópur er í þessari sameind?',
    formula: 'CH₃OH',
    correctAnswer: 'Alkóhól (–OH)',
    options: ['Alkóhól (–OH)', 'Aldehýð (–CHO)', 'Karboxýlsýra (–COOH)', 'Ketón (C–CO–C)'],
    explanation: 'CH₃OH hefur OH-hóp á kolefni, svo þetta er alkóhól',
  },
  {
    id: 2,
    type: 'identify',
    question: 'Hvaða virknihópur er í þessari sameind?',
    formula: 'CH₃COOH',
    correctAnswer: 'Karboxýlsýra (–COOH)',
    options: ['Alkóhól (–OH)', 'Aldehýð (–CHO)', 'Karboxýlsýra (–COOH)', 'Ketón (C–CO–C)'],
    explanation: 'Kolefnið í –COOH hefur bæði C=O og OH-hóp, svo þetta er karboxýlsýra',
  },
  {
    id: 3,
    type: 'identify',
    question: 'Hvaða virknihópur er í þessari sameind?',
    formula: 'CH₃CHO',
    correctAnswer: 'Aldehýð (–CHO)',
    options: ['Alkóhól (–OH)', 'Aldehýð (–CHO)', 'Karboxýlsýra (–COOH)', 'Ketón (C–CO–C)'],
    explanation: 'Kolefnið í –CHO hefur C=O og vetni og er á enda keðjunnar, svo þetta er aldehýð',
  },

  // Naming challenges
  {
    id: 4,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: 'CH₃CH₂OH',
    correctAnswer: 'etanól',
    options: ['metanól', 'etanól', 'própan-1-ól', 'etanal'],
    explanation: '2 kolefni (et-) + alkóhól (-ól) = etanól',
  },
  {
    id: 5,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: 'CH₃CH₂COOH',
    correctAnswer: 'própansýra',
    options: ['etansýra', 'própansýra', 'própan-1-ól', 'própan'],
    explanation: '3 kolefni (próp-) + karboxýlsýra (-sýra) = própansýra',
  },
  {
    id: 6,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: 'HCHO',
    correctAnswer: 'metanal',
    options: ['metanal', 'etanal', 'metanól', 'metansýra'],
    explanation: '1 kolefni (met-) + aldehýð (-al) = metanal (einnig kallað formaldehýð)',
  },
  {
    id: 7,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: 'CH₃COCH₃',
    correctAnswer: 'própanon',
    options: ['etanon', 'própanon', 'própan-1-ól', 'própan'],
    explanation: '3 kolefni (próp-) + ketón (-on) = própanon (einnig kallað asetón)',
  },

  // Structure challenges
  {
    id: 8,
    type: 'structure',
    question: 'Hvaða formúlu hefur metanól?',
    correctAnswer: 'CH₃OH',
    options: ['CH₃OH', 'CH₃CHO', 'HCOOH', 'CH₄'],
    explanation: 'Metanól = 1 kolefni + alkóhól = CH₃ + OH = CH₃OH',
  },
  {
    id: 9,
    type: 'structure',
    question: 'Hvaða formúlu hefur etansýra?',
    correctAnswer: 'CH₃COOH',
    options: ['CH₃COOH', 'CH₃CHO', 'CH₃OH', 'C₂H₆'],
    explanation: 'Etansýra = 2 kolefni + karboxýlsýra = CH₃COOH (edik)',
  },
  {
    id: 10,
    type: 'structure',
    // The number says which carbon carries the OH, as Stig 2 numbers double bonds and
    // branches. Without it the name fits CH₃CH(OH)CH₃ too, própan-2-ól (the book's kafli 20).
    question: 'Hvaða formúlu hefur própan-1-ól?',
    correctAnswer: 'CH₃CH₂CH₂OH',
    options: ['CH₃CH₂CH₂OH', 'CH₃CH₂CHO', 'CH₃CH₂COOH', 'CH₃CH(OH)CH₃'],
    explanation:
      'Própan-1-ól = 3 kolefni + alkóhól á kolefni 1 = CH₃CH₂CH₂OH. Á kolefni 2 væri það própan-2-ól, CH₃CH(OH)CH₃.',
  },

  // The groups of kafli 20.2–20.4, with the book's names but for the forms ruled on
  // 2026-12-23: the alcohol's number before `-ól`, and the ester's `-at`. Only the ester
  // (14) is course material; the questions on eter, amín and amíð are Ítarefni.
  {
    id: 11,
    extra: true,
    type: 'identify',
    question: 'Hvaða virknihópur er í þessari sameind?',
    formula: 'CH₃OCH₃',
    correctAnswer: 'Eter (C–O–C)',
    options: ['Eter (C–O–C)', 'Alkóhól (–OH)', 'Ester (–COO–C)', 'Ketón (C–CO–C)'],
    explanation:
      'Súrefnið situr milli tveggja kolefnisatóma og ber ekkert vetni, svo þetta er eter (metoxýmetan, dímetýleter). Alkóhól hefði –OH.',
  },
  {
    id: 12,
    extra: true,
    type: 'identify',
    question: 'Hvaða virknihópur er í þessari sameind?',
    formula: 'CH₃CONH₂',
    correctAnswer: 'Amíð (–CONH₂)',
    options: ['Amíð (–CONH₂)', 'Amín (–NH₂)', 'Ketón (C–CO–C)', 'Karboxýlsýra (–COOH)'],
    explanation:
      'Nitrið er tengt kolefni karbónýlhóps (C=O), svo þetta er amíð: etanamíð. Í amíni er nitrið tengt kolefni án C=O.',
  },
  {
    id: 13,
    extra: true,
    type: 'name',
    question: 'Hvað heitir þessi sameind í IUPAC-kerfinu?',
    formula: 'CH₃CH₂OCH₂CH₃',
    correctAnswer: 'etoxýetan',
    options: ['etoxýetan', 'metoxýprópan', 'bútan-1-ól', 'etýlasetat'],
    explanation:
      'Etoxýhópur (CH₃CH₂O–) á etankeðju = etoxýetan. Almenna heitið er díetýleter. Bútan-1-ól hefur sömu sameindaformúlu, C₄H₁₀O, en er alkóhól: það er hverfa etoxýetans.',
  },
  {
    id: 14,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: 'CH₃COOCH₃',
    correctAnswer: 'metýletanat',
    // Every option is of a family the course teaches; própansýra is the ester's own hverfa.
    options: ['metýletanat', 'etýlmetanat', 'etansýra', 'própansýra'],
    explanation:
      'Sýruhlutinn CH₃COO– kemur úr etansýru (etanat) og metýlhópurinn úr metanóli = metýletanat, líka kallað metýlasetat. Etýlmetanat væri HCOOCH₂CH₃, úr metansýru og etanóli.',
  },
  {
    id: 15,
    extra: true,
    type: 'name',
    question: 'Hvað heitir þessi sameind?',
    formula: '(CH₃)₂NH',
    correctAnswer: 'dímetýlamín',
    options: ['dímetýlamín', 'metýlamín', 'trímetýlamín', 'etanamíð'],
    explanation:
      'Tveir metýlhópar á nitrinu = dímetýlamín. Etýlamín, CH₃CH₂NH₂, hefur sömu sameindaformúlu, C₂H₇N: amínin tvö eru hverfur.',
  },

  // Cis and trans (kafli 20.1, m68846): Ítarefni.
  {
    id: 16,
    extra: true,
    type: 'isomer',
    question: 'Hvað heitir bút-2-en þegar metýlhóparnir tveir eru sömu megin við tvítengið?',
    correctAnswer: 'cis-bút-2-en',
    options: ['cis-bút-2-en', 'trans-bút-2-en', 'bút-1-en', 'bút-2-ýn'],
    explanation:
      'Sömu megin er cis, hvor sínum megin er trans. Hverfurnar tvær hafa sömu formúlu, C₄H₈, en ólíka rúmfræði og ólíkt suðumark.',
  },
  {
    id: 17,
    extra: true,
    type: 'isomer',
    question: 'Hvers vegna eru til tvær hverfur af bút-2-eni en aðeins ein af bútani?',
    correctAnswer: 'Kolefnisatómin geta ekki snúist um tvítengið',
    options: [
      'Kolefnisatómin geta ekki snúist um tvítengið',
      'Tvítengi er lengra en eintengi',
      'Búten hefur fleiri vetnisatóm en bútan',
      'Metýlhóparnir hrinda hvor öðrum frá',
    ],
    explanation:
      'Kolefnisatóm snúast frjálslega um eintengi, svo allar afstöður hópanna í bútani eru sama sameindin. Pí-tengið heldur tvítenginu stífu, svo afstaða hópanna í bút-2-eni er föst.',
  },
  {
    id: 18,
    extra: true,
    type: 'isomer',
    question: 'Hvert þessara efna á sér cis- og trans-hverfu?',
    correctAnswer: 'pent-2-en',
    options: ['pent-2-en', 'pent-1-en', 'pentan', 'própen'],
    explanation:
      'Hvort kolefni tvítengisins þarf að bera tvo ólíka hópa. Í pent-2-eni ber annað metýlhóp og vetni, hitt etýlhóp og vetni. Í pent-1-eni og própeni ber kolefni 1 tvö vetnisatóm, og pentan hefur ekkert tvítengi.',
  },
];

/** Every challenge, taught and Ítarefni, in the order of the data, for the tests. */
export const LEVEL3_CHALLENGES: readonly Challenge[] = challenges;

/**
 * Cis- and trans-2-butene, drawn with 120° angles around the double bond as the book draws them
 * (kafli 20.1, mynd um rúmhverfur bútens). One `C=C` in the middle, a methyl group and a hydrogen
 * on each carbon.
 */
function ButeneIsomers() {
  const one = (trans: boolean, label: string) => {
    const y2 = trans ? 112 : 28;
    const h2 = trans ? 28 : 112;
    return (
      <figure className="flex flex-col items-center">
        <svg viewBox="0 0 200 140" className="w-full max-w-[200px]" aria-hidden="true">
          <line x1="70" y1="66" x2="130" y2="66" stroke="currentColor" strokeWidth="3" />
          <line x1="70" y1="74" x2="130" y2="74" stroke="currentColor" strokeWidth="3" />
          <line x1="70" y1="70" x2="38" y2="28" stroke="currentColor" strokeWidth="3" />
          <line x1="70" y1="70" x2="38" y2="112" stroke="currentColor" strokeWidth="3" />
          <line x1="130" y1="70" x2="162" y2={y2} stroke="currentColor" strokeWidth="3" />
          <line x1="130" y1="70" x2="162" y2={h2} stroke="currentColor" strokeWidth="3" />
          <text x="70" y="60" textAnchor="middle" fontSize="16" fontWeight="bold">
            C
          </text>
          <text x="130" y="60" textAnchor="middle" fontSize="16" fontWeight="bold">
            C
          </text>
          <text x="30" y="22" textAnchor="middle" fontSize="15" fill="#be185d">
            CH₃
          </text>
          <text x="30" y="130" textAnchor="middle" fontSize="15">
            H
          </text>
          <text x="170" y={y2 === 28 ? 22 : 130} textAnchor="middle" fontSize="15" fill="#be185d">
            CH₃
          </text>
          <text x="170" y={h2 === 28 ? 22 : 130} textAnchor="middle" fontSize="15">
            H
          </text>
        </svg>
        <figcaption className="font-bold">{label}</figcaption>
      </figure>
    );
  };
  return (
    <div
      role="img"
      aria-label="cis-bút-2-en með báða metýlhópana sömu megin við tvítengið, og trans-bút-2-en með þá hvor sínum megin"
      className="grid grid-cols-2 gap-2 text-warm-800"
    >
      {one(false, 'cis-bút-2-en')}
      {one(true, 'trans-bút-2-en')}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The reason under a first wrong try: what the option chosen is, and no more. A wrong
// option is a group, a name, a formula or a claim, and what it is does not depend on the
// question it stands in, so one sentence each serves every question that offers it.
// ---------------------------------------------------------------------------------------

const WRONG_OPTION_REASONS: Record<string, string> = {
  // A group, by the mark that tells it from the others.
  'Alkóhól (–OH)': 'Alkóhól hefur –OH á kolefni sem ber ekkert tvítengt súrefni.',
  'Aldehýð (–CHO)': 'Aldehýð hefur C=O í enda keðju, með vetni á sama kolefni.',
  'Karboxýlsýra (–COOH)': 'Karboxýlsýra hefur bæði C=O og –OH á sama kolefni.',
  'Ketón (C–CO–C)': 'Ketón hefur C=O á kolefni inni í keðju, milli tveggja kolefna.',
  'Ester (–COO–C)': 'Ester hefur C=O og við hlið þess súrefni sem tengist öðru kolefni.',
  'Amín (–NH₂)': 'Í amíni er nitrið tengt kolefni sem ber ekkert C=O.',
  // A name, by the formula it stands for.
  metanól: 'Metanól er CH₃OH: eitt kolefni, alkóhól.',
  'própan-1-ól': 'Própan-1-ól er CH₃CH₂CH₂OH: þrjú kolefni, alkóhól.',
  etanal: 'Etanal er CH₃CHO: tvö kolefni, aldehýð.',
  etansýra: 'Etansýra er CH₃COOH: tvö kolefni, karboxýlsýra.',
  própansýra: 'Própansýra er CH₃CH₂COOH: þrjú kolefni, karboxýlsýra.',
  metansýra: 'Metansýra er HCOOH: eitt kolefni, karboxýlsýra.',
  própan: 'Própan er CH₃CH₂CH₃: þrjú kolefni og enginn virknihópur.',
  etanon:
    'Etanon er ekki til: í ketóni er C=O milli tveggja kolefna, svo að kolefnin eru minnst þrjú.',
  metoxýprópan: 'Metoxýprópan er CH₃OCH₂CH₂CH₃: metoxýhópur á própankeðju.',
  'bútan-1-ól': 'Bútan-1-ól er CH₃CH₂CH₂CH₂OH: alkóhól, með –OH.',
  etýlasetat: 'Etýlasetat er CH₃COOCH₂CH₃: ester, með C=O.',
  etýlmetanat: 'Etýlmetanat er HCOOCH₂CH₃: úr metansýru og etanóli.',
  metýlamín: 'Metýlamín er CH₃NH₂: einn metýlhópur á nitrinu.',
  trímetýlamín: 'Trímetýlamín er (CH₃)₃N: þrír metýlhópar á nitrinu.',
  etanamíð: 'Etanamíð er CH₃CONH₂: amíð, með C=O.',
  // A formula, by the name it has.
  'CH₃OH': 'CH₃OH er metanól: eitt kolefni, alkóhól.',
  'CH₃CHO': 'CH₃CHO er etanal: aldehýð.',
  HCOOH: 'HCOOH er metansýra: karboxýlsýra.',
  'CH₄': 'CH₄ er metan: alkan, án virknihóps.',
  'C₂H₆': 'C₂H₆ er etan: alkan, án virknihóps.',
  'CH₃CH₂CHO': 'CH₃CH₂CHO er própanal: aldehýð.',
  'CH₃CH₂COOH': 'CH₃CH₂COOH er própansýra: karboxýlsýra.',
  'CH₃CH(OH)CH₃': 'CH₃CH(OH)CH₃ er própan-2-ól: –OH er á kolefni 2.',
  // Cis and trans.
  'trans-bút-2-en': 'Í trans-bút-2-eni eru metýlhóparnir hvor sínum megin við tvítengið.',
  'bút-1-en': 'Í bút-1-eni er tvítengið við enda keðjunnar, milli kolefna 1 og 2.',
  'bút-2-ýn': 'Bút-2-ýn hefur þrítengi, ekki tvítengi.',
  'Tvítengi er lengra en eintengi':
    'Tvítengi er styttra en eintengi, og lengd tengis ræður engu um fjölda hverfa.',
  'Búten hefur fleiri vetnisatóm en bútan': 'Búten, C₄H₈, hefur færri vetnisatóm en bútan, C₄H₁₀.',
  'Metýlhóparnir hrinda hvor öðrum frá':
    'Hóparnir hrinda hver öðrum frá í bútani líka, og samt er bútan aðeins ein sameind.',
  'pent-1-en': 'Í pent-1-eni ber kolefni 1 tvö vetnisatóm.',
  pentan: 'Pentan hefur ekkert tvítengi.',
  própen: 'Í própeni ber kolefni 1 tvö vetnisatóm.',
};

/** A full stop where the data left one out: a reason is read as a sentence. */
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** A question with each option's reason. A wrong option without one throws. */
const toItem = (challenge: Challenge): ChoiceItem => ({
  id: challenge.id,
  question: challenge.question,
  formula: challenge.formula,
  options: challenge.options.map((text) => {
    const correct = text === challenge.correctAnswer;
    const explanation = correct ? challenge.explanation : WRONG_OPTION_REASONS[text];
    if (!explanation) throw new Error(`Stig 3, question ${challenge.id}: no reason for "${text}"`);
    return { text, correct, explanation: sentence(explanation) };
  }),
});

/** The eleven questions the level counts: the five families the course teaches. */
export const LEVEL3_ITEMS: readonly ChoiceItem[] = challenges.filter((c) => !c.extra).map(toItem);
/** The seven Ítarefni questions, asked after the result and never counted. */
export const LEVEL3_EXTRA_ITEMS: readonly ChoiceItem[] = challenges
  .filter((c) => c.extra)
  .map(toItem);

// ---------------------------------------------------------------------------------------
// The teaching pages
// ---------------------------------------------------------------------------------------

const H2 = 'text-xl font-bold text-warm-800 phone:text-lg';

function GroupCard({ group }: { group: FunctionalGroup }) {
  return (
    <div
      data-group-card={group.nameIcelandic}
      className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-3"
    >
      <h3 className="text-center text-lg font-bold text-warm-800">{group.nameIcelandic}</h3>
      <div className="mt-2 grid grid-cols-2 gap-3 text-center">
        <div>
          <div className="text-xs text-warm-500">Virknihópur</div>
          <div className="whitespace-nowrap font-mono text-xl font-bold text-warm-800">
            {group.formula}
          </div>
        </div>
        <div>
          <div className="text-xs text-warm-500">{group.affixLabel ?? 'Viðskeyti'}</div>
          <div className="whitespace-nowrap text-xl font-bold text-teal-700">{group.suffix}</div>
        </div>
      </div>
      <p className="mt-2 text-center text-warm-800">
        <span className="text-sm text-warm-500">Dæmi: </span>
        <span className="whitespace-nowrap font-mono">{group.example}</span>,{' '}
        <strong>{group.exampleName}</strong>
      </p>
      <div className="mt-3">
        <GroupDrawing
          parts={group.drawn}
          label={`${group.exampleName[0].toUpperCase()}${group.exampleName.slice(1)}. ${group.drawnLabel}`}
        />
      </div>
      <p className="mt-3 text-sm text-warm-700">{group.description}</p>
    </div>
  );
}

/** The mark beside the heading of a page that is Ítarefni. */
const pageMark = <ExtraMark afterWords className="ml-2 align-middle" />;

const groupsPage = (
  heading: string,
  opening: ReactNode,
  groups: readonly FunctionalGroup[],
  extra = false
) => (
  <>
    <div>
      <h2 className={H2}>
        {heading}
        {extra && pageMark}
      </h2>
      <p className="mt-2 text-warm-700">{opening}</p>
    </div>
    <div className={`grid gap-3 ${groups.length > 1 ? 'sm:grid-cols-2' : ''}`}>
      {groups.map((group) => (
        <GroupCard key={group.nameIcelandic} group={group} />
      ))}
    </div>
  </>
);

const IsomerPage = (
  <>
    <h2 className={H2}>
      Cis og trans
      {pageMark}
    </h2>
    <p className="text-warm-800">
      Kolefnisatóm geta snúist frjálslega um eintengi en ekki um tvítengi: tvítengið er stíft. Því
      eru til tvær <strong>hverfur</strong> af <span className="whitespace-nowrap">bút-2-eni</span>,
      með sömu formúlu, C₄H₈, en ólíka rúmfræði.
    </p>
    <div className="rounded-xl border border-warm-200 bg-white p-3 sm:p-4">
      <ButeneIsomers />
    </div>
    <ul className="list-disc space-y-1 pl-5 text-warm-800">
      <li>
        <strong>cis-</strong>: metýlhóparnir eru sömu megin við tvítengið.
      </li>
      <li>
        <strong>trans-</strong>: metýlhóparnir eru hvor sínum megin við það.
      </li>
    </ul>
    <p className="text-sm text-warm-700">
      Hverfurnar hafa ólíka eðliseiginleika, til dæmis suðumark. Kolefni tvítengisins þurfa hvort að
      bera tvo ólíka hópa: <span className="whitespace-nowrap">bút-1-en</span> á sér enga cis- eða
      trans-hverfu, því kolefni 1 ber tvö vetnisatóm (Efnafræði 2e, kafli 20, „Vetniskolefni“).
    </p>
  </>
);

const TAUGHT_GROUPS = functionalGroups.filter((group) => !group.extra);
const EXTRA_GROUPS = functionalGroups.filter((group) => group.extra);

/** Taught before the eleven questions: the four groups of Stig 3's first page, then the ester. */
const PAGES = [
  {
    content: groupsPage(
      'Virknihópar',
      <>
        Virknihópur er hópur atóma sem ræður mestu um hvernig sameindin hvarfast. Nafnið er
        kolefniskeðjan og viðskeyti hópsins: metan með OH-hópi heitir metanól. Kolefni hópsins telst
        með í keðjunni: CH₃CHO hefur tvö kolefni og heitir etanal. Í formúlu standa atómin í einni
        línu, og myndin sýnir hvernig þau tengjast.
      </>,
      TAUGHT_GROUPS.slice(0, 4)
    ),
  },
  {
    content: groupsPage(
      'Ester',
      'Fimmti virknihópurinn tengir saman tvo hluta með súrefni. Nafnið er því í tveimur hlutum.',
      TAUGHT_GROUPS.slice(4)
    ),
  },
];
/** Read when the Ítarefni is opened, before its seven questions. */
const EXTRA_PAGES = [
  {
    content: groupsPage('Eter, amín og amíð', 'Þrír virknihópar til viðbótar.', EXTRA_GROUPS, true),
  },
  { content: IsomerPage },
];

/** Each group's mark and the part of the name it gives: a table to look things up in. */
const reference = (groups: readonly FunctionalGroup[]) => (
  <PhoneDisclosure
    summary="Virknihópar og nafnhlutar"
    className="mt-6 rounded-xl bg-white p-4 shadow-sm phone:mt-3 phone:p-2"
    buttonClassName="text-warm-700 border-transparent"
  >
    <h3 className="mb-2 font-semibold text-warm-700 phone:sr-only">Virknihópar og nafnhlutar</h3>
    <div
      className={`grid grid-cols-2 gap-2 text-center text-xs ${
        groups.length === 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
      }`}
    >
      {groups.map((fg) => (
        <div
          key={fg.nameIcelandic}
          data-reference-group={fg.nameIcelandic}
          className="rounded border border-warm-200 bg-warm-50 p-2"
        >
          <div className="font-semibold text-warm-800">{fg.nameIcelandic}</div>
          <div className="whitespace-nowrap font-mono font-bold text-warm-800">{fg.formula}</div>
          <div className="whitespace-nowrap text-warm-700">{fg.suffix}</div>
        </div>
      ))}
    </div>
  </PhoneDisclosure>
);

const TAUGHT_REFERENCE = reference(TAUGHT_GROUPS);
/** Opened from the result: pages, questions and a table that also holds the three groups. */
const EXTRAS: ChoiceExtras = {
  pages: EXTRA_PAGES,
  items: LEVEL3_EXTRA_ITEMS,
  reference: reference(functionalGroups),
};

export function Level3(props: LevelProps) {
  return (
    <ChoiceLevel
      {...props}
      title={LEVEL3_TITLE}
      pages={PAGES}
      items={LEVEL3_ITEMS}
      reference={TAUGHT_REFERENCE}
      extras={EXTRAS}
    />
  );
}
