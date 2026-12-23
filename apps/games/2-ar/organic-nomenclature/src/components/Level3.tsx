import { PhoneDisclosure } from '@shared/components';

import { ChoiceLevel, type ChoiceItem, type LevelProps } from './ChoiceLevel';

/**
 * Stig 3: eight functional groups, and cis and trans. Three teaching pages, then eighteen
 * questions on the shared practice loop (docs/game-ux-standard.md). The pages and the loop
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
  description: string;
}

const functionalGroups: FunctionalGroup[] = [
  {
    nameIcelandic: 'Alkóhól',
    formula: '-OH',
    suffix: '-ól',
    example: 'CH₃OH',
    exampleName: 'metanól',
    description: 'Hýdroxýlhópur bundinn við kolefni',
  },
  {
    nameIcelandic: 'Aldehýð',
    formula: '-CHO',
    suffix: '-al',
    example: 'CH₃CHO',
    exampleName: 'etanal',
    description: 'Karbónýlhópur í enda keðju',
  },
  {
    nameIcelandic: 'Ketón',
    formula: 'C-CO-C',
    suffix: '-ón',
    example: 'CH₃COCH₃',
    exampleName: 'própanón',
    description: 'Karbónýlhópur í miðri keðju',
  },
  {
    nameIcelandic: 'Karboxýlsýra',
    formula: '-COOH',
    suffix: '-sýra',
    example: 'CH₃COOH',
    exampleName: 'etansýra',
    description: 'Karboxýlhópur (sýruhópur)',
  },
  // The four groups below follow the book's kafli 20.2–20.4 (m68847–m68849): ethers, esters,
  // amines and amides, each named as the book names its own examples.
  {
    nameIcelandic: 'Eter',
    formula: 'C–O–C',
    suffix: 'alkoxý-',
    affixLabel: 'Forskeyti',
    example: 'CH₃OCH₂CH₃',
    exampleName: 'metoxýetan',
    description:
      'Súrefnisatóm milli tveggja kolefnisatóma. Eter hefur ekkert viðskeyti: minni alkýlhópurinn og súrefnið eru nefnd sem alkoxýhópur (metoxý-, etoxý-) framan við lengri keðjuna. Almennt heiti: etýlmetýleter.',
  },
  {
    nameIcelandic: 'Ester',
    formula: '-COO-C',
    suffix: '-óat',
    example: 'CH₃COOCH₃',
    exampleName: 'metýletanóat',
    description:
      'Myndast úr karboxýlsýru og alkóhóli. Alkýlhópur alkóhólsins kemur fyrst, svo sýran með -óat í stað -sýra: etansýra og metanól gefa metýletanóat (metýlasetat).',
  },
  {
    nameIcelandic: 'Amín',
    formula: '-NH₂',
    suffix: '-amín',
    example: 'CH₃NH₂',
    exampleName: 'metýlamín',
    description:
      'Nituratóm með stakt rafeindapar og þrjú tengi við kolefni eða vetni. Alkýlhóparnir á nitrinu eru taldir upp: metýlamín, dímetýlamín, trímetýlamín. Amín eru veikir basar, eins og ammoníak.',
  },
  {
    nameIcelandic: 'Amíð',
    formula: '-CONH₂',
    suffix: '-amíð',
    example: 'CH₃CONH₂',
    exampleName: 'etanamíð',
    description:
      'Nituratóm tengt kolefni karbónýlhóps. Myndast úr karboxýlsýru og amíni eða ammoníaki, eins og ester úr sýru og alkóhóli. Etanamíð heitir líka asetamíð.',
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
}

const challenges: Challenge[] = [
  // Identification challenges
  {
    id: 1,
    type: 'identify',
    question: 'Hvaða virknihópur er í CH₃OH?',
    formula: 'CH₃OH',
    correctAnswer: 'Alkóhól (-OH)',
    options: ['Alkóhól (-OH)', 'Aldehýð (-CHO)', 'Karboxýlsýra (-COOH)', 'Ketón (C=O)'],
    explanation: 'CH₃OH hefur -OH hóp sem er hýdroxýlhópur (alkóhól)',
  },
  {
    id: 2,
    type: 'identify',
    question: 'Hvaða virknihópur er í CH₃COOH?',
    formula: 'CH₃COOH',
    correctAnswer: 'Karboxýlsýra (-COOH)',
    options: ['Alkóhól (-OH)', 'Aldehýð (-CHO)', 'Karboxýlsýra (-COOH)', 'Ketón (C=O)'],
    explanation: '-COOH hópurinn er karboxýlhópur (sýruhópur)',
  },
  {
    id: 3,
    type: 'identify',
    question: 'Hvaða virknihópur er í CH₃CHO?',
    formula: 'CH₃CHO',
    correctAnswer: 'Aldehýð (-CHO)',
    options: ['Alkóhól (-OH)', 'Aldehýð (-CHO)', 'Karboxýlsýra (-COOH)', 'Ketón (C=O)'],
    explanation: '-CHO er aldehýðhópur (karbónýl í enda keðju)',
  },

  // Naming challenges
  {
    id: 4,
    type: 'name',
    question: 'Hvað heitir CH₃CH₂OH?',
    formula: 'CH₃CH₂OH',
    correctAnswer: 'etanól',
    options: ['metanól', 'etanól', '1-própanól', 'etanal'],
    explanation: '2 kolefni (et-) + alkóhól (-ól) = etanól',
  },
  {
    id: 5,
    type: 'name',
    question: 'Hvað heitir CH₃CH₂COOH?',
    formula: 'CH₃CH₂COOH',
    correctAnswer: 'própansýra',
    options: ['etansýra', 'própansýra', '1-própanól', 'própan'],
    explanation: '3 kolefni (próp-) + karboxýlsýra (-sýra) = própansýra',
  },
  {
    id: 6,
    type: 'name',
    question: 'Hvað heitir HCHO?',
    formula: 'HCHO',
    correctAnswer: 'metanal',
    options: ['metanal', 'etanal', 'metanól', 'metansýra'],
    explanation: '1 kolefni (met-) + aldehýð (-al) = metanal (einnig kallað formaldehýð)',
  },
  {
    id: 7,
    type: 'name',
    question: 'Hvað heitir CH₃COCH₃?',
    formula: 'CH₃COCH₃',
    correctAnswer: 'própanón',
    options: ['etanón', 'própanón', '1-própanól', 'própan'],
    explanation: '3 kolefni (próp-) + ketón (-ón) = própanón (einnig kallað asetón)',
  },

  // Structure challenges
  {
    id: 8,
    type: 'structure',
    question: 'Hvaða formúlu hefur METANÓL?',
    correctAnswer: 'CH₃OH',
    options: ['CH₃OH', 'CH₃CHO', 'HCOOH', 'CH₄'],
    explanation: 'Metanól = 1 kolefni + alkóhól = CH₃ + OH = CH₃OH',
  },
  {
    id: 9,
    type: 'structure',
    question: 'Hvaða formúlu hefur ETANSÝRA?',
    correctAnswer: 'CH₃COOH',
    options: ['CH₃COOH', 'CH₃CHO', 'CH₃OH', 'C₂H₆'],
    explanation: 'Etansýra = 2 kolefni + karboxýlsýra = CH₃COOH (edik)',
  },
  {
    id: 10,
    type: 'structure',
    // The number says which carbon carries the OH, as Stig 2 numbers double bonds and
    // branches. Without it the name fits CH₃CH(OH)CH₃ too, the book's 2-própanól (kafli 20).
    question: 'Hvaða formúlu hefur 1-PRÓPANÓL?',
    correctAnswer: 'CH₃CH₂CH₂OH',
    options: ['CH₃CH₂CH₂OH', 'CH₃CH₂CHO', 'CH₃CH₂COOH', 'CH₃CH(OH)CH₃'],
    explanation:
      '1-própanól = 3 kolefni + alkóhól á kolefni 1 = CH₃CH₂CH₂OH. Á kolefni 2 væri það 2-própanól, CH₃CH(OH)CH₃.',
  },

  // The four groups of kafli 20.2–20.4. Each name is one the book prints.
  {
    id: 11,
    type: 'identify',
    question: 'Hvaða virknihópur er í CH₃OCH₃?',
    formula: 'CH₃OCH₃',
    correctAnswer: 'Eter (C–O–C)',
    options: ['Eter (C–O–C)', 'Alkóhól (-OH)', 'Ester (-COO-C)', 'Ketón (C=O)'],
    explanation:
      'Súrefnið situr milli tveggja kolefnisatóma og ber ekkert vetni, svo þetta er eter (metoxýmetan, dímetýleter). Alkóhól hefði -OH.',
  },
  {
    id: 12,
    type: 'identify',
    question: 'Hvaða virknihópur er í CH₃CONH₂?',
    formula: 'CH₃CONH₂',
    correctAnswer: 'Amíð (-CONH₂)',
    options: ['Amíð (-CONH₂)', 'Amín (-NH₂)', 'Ketón (C=O)', 'Karboxýlsýra (-COOH)'],
    explanation:
      'Nitrið er tengt kolefni karbónýlhóps (C=O), svo þetta er amíð: etanamíð. Í amíni er nitrið tengt kolefni án C=O.',
  },
  {
    id: 13,
    type: 'name',
    question: 'Hvað heitir CH₃CH₂OCH₂CH₃ í IUPAC-kerfinu?',
    formula: 'CH₃CH₂OCH₂CH₃',
    correctAnswer: 'etoxýetan',
    options: ['etoxýetan', 'metoxýprópan', '1-bútanól', 'etýlasetat'],
    explanation:
      'Etoxýhópur (CH₃CH₂O–) á etankeðju = etoxýetan. Almenna heitið er díetýleter. 1-bútanól hefur sömu sameindaformúlu, C₄H₁₀O, en er alkóhól: það er hverfa etoxýetans.',
  },
  {
    id: 14,
    type: 'name',
    question: 'Hvað heitir CH₃COOCH₃?',
    formula: 'CH₃COOCH₃',
    correctAnswer: 'metýletanóat',
    options: ['metýletanóat', 'etýlmetanóat', 'etansýra', 'metoxýetan'],
    explanation:
      'Sýruhlutinn CH₃COO– kemur úr etansýru (etanóat) og metýlhópurinn úr metanóli = metýletanóat, líka kallað metýlasetat. Etýlmetanóat væri HCOOCH₂CH₃, úr metansýru og etanóli.',
  },
  {
    id: 15,
    type: 'name',
    question: 'Hvað heitir (CH₃)₂NH?',
    formula: '(CH₃)₂NH',
    correctAnswer: 'dímetýlamín',
    options: ['dímetýlamín', 'metýlamín', 'trímetýlamín', 'etanamíð'],
    explanation:
      'Tveir metýlhópar á nitrinu = dímetýlamín. Etýlamín, CH₃CH₂NH₂, hefur sömu sameindaformúlu, C₂H₇N: amínin tvö eru hverfur.',
  },

  // Cis and trans (kafli 20.1, m68846).
  {
    id: 16,
    type: 'isomer',
    question: 'Hvað heitir 2-búten þegar metýlhóparnir tveir eru sömu megin við tvítengið?',
    correctAnswer: 'cis-2-búten',
    options: ['cis-2-búten', 'trans-2-búten', '1-búten', '2-bútýn'],
    explanation:
      'Sömu megin er cis, hvor sínum megin er trans. Hverfurnar tvær hafa sömu formúlu, C₄H₈, en ólíka rúmfræði og ólíkt suðumark.',
  },
  {
    id: 17,
    type: 'isomer',
    question: 'Hvers vegna eru til tvær hverfur af 2-búteni en aðeins ein af bútani?',
    correctAnswer: 'Kolefnisatómin geta ekki snúist um tvítengið',
    options: [
      'Kolefnisatómin geta ekki snúist um tvítengið',
      'Tvítengi er lengra en eintengi',
      'Búten hefur fleiri vetnisatóm en bútan',
      'Metýlhóparnir hrinda hvor öðrum frá',
    ],
    explanation:
      'Kolefnisatóm snúast frjálslega um eintengi, svo allar afstöður hópanna í bútani eru sama sameindin. Pí-tengið heldur tvítenginu stífu, svo afstaða hópanna í 2-búteni er föst.',
  },
  {
    id: 18,
    type: 'isomer',
    question: 'Hvert þessara efna á sér cis- og trans-hverfu?',
    correctAnswer: '2-penten',
    options: ['2-penten', '1-penten', 'pentan', 'própen'],
    explanation:
      'Hvort kolefni tvítengisins þarf að bera tvo ólíka hópa. Í 2-penteni ber annað metýlhóp og vetni, hitt etýlhóp og vetni. Í 1-penteni og própeni ber kolefni 1 tvö vetnisatóm, og pentan hefur ekkert tvítengi.',
  },
];

/** The challenges in the order they are asked, for the tests. */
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
      aria-label="cis-2-búten með báða metýlhópana sömu megin við tvítengið, og trans-2-búten með þá hvor sínum megin"
      className="grid grid-cols-2 gap-2 text-warm-800"
    >
      {one(false, 'cis-2-búten')}
      {one(true, 'trans-2-búten')}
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
  'Alkóhól (-OH)': 'Alkóhól hefur –OH á kolefni sem ber ekkert tvítengt súrefni.',
  'Aldehýð (-CHO)': 'Aldehýð hefur C=O í enda keðju, með vetni á sama kolefni.',
  'Karboxýlsýra (-COOH)': 'Karboxýlsýra hefur bæði C=O og –OH á sama kolefni.',
  'Ketón (C=O)': 'Ketón hefur C=O á kolefni inni í keðju, milli tveggja kolefna.',
  'Ester (-COO-C)': 'Ester hefur C=O og við hlið þess súrefni sem tengist öðru kolefni.',
  'Amín (-NH₂)': 'Í amíni er nitrið tengt kolefni sem ber ekkert C=O.',
  // A name, by the formula it stands for.
  metanól: 'Metanól er CH₃OH: eitt kolefni, alkóhól.',
  '1-própanól': '1-própanól er CH₃CH₂CH₂OH: þrjú kolefni, alkóhól.',
  etanal: 'Etanal er CH₃CHO: tvö kolefni, aldehýð.',
  etansýra: 'Etansýra er CH₃COOH: tvö kolefni, karboxýlsýra.',
  metansýra: 'Metansýra er HCOOH: eitt kolefni, karboxýlsýra.',
  própan: 'Própan er CH₃CH₂CH₃: þrjú kolefni og enginn virknihópur.',
  etanón:
    'Etanón er ekki til: í ketóni er C=O milli tveggja kolefna, svo að kolefnin eru minnst þrjú.',
  metoxýprópan: 'Metoxýprópan er CH₃OCH₂CH₂CH₃: metoxýhópur á própankeðju.',
  '1-bútanól': '1-bútanól er CH₃CH₂CH₂CH₂OH: alkóhól, með –OH.',
  etýlasetat: 'Etýlasetat er CH₃COOCH₂CH₃: ester, með C=O.',
  etýlmetanóat: 'Etýlmetanóat er HCOOCH₂CH₃: úr metansýru og etanóli.',
  metoxýetan: 'Metoxýetan er CH₃OCH₂CH₃: eter, án C=O.',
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
  'CH₃CH(OH)CH₃': 'CH₃CH(OH)CH₃ er 2-própanól: –OH er á kolefni 2.',
  // Cis and trans.
  'trans-2-búten': 'Í trans-2-búteni eru metýlhóparnir hvor sínum megin við tvítengið.',
  '1-búten': 'Í 1-búteni er tvítengið við enda keðjunnar, milli kolefna 1 og 2.',
  '2-bútýn': '2-bútýn hefur þrítengi, ekki tvítengi.',
  'Tvítengi er lengra en eintengi':
    'Tvítengi er styttra en eintengi, og lengd tengis ræður engu um fjölda hverfa.',
  'Búten hefur fleiri vetnisatóm en bútan': 'Búten, C₄H₈, hefur færri vetnisatóm en bútan, C₄H₁₀.',
  'Metýlhóparnir hrinda hvor öðrum frá':
    'Hóparnir hrinda hver öðrum frá í bútani líka, og samt er bútan aðeins ein sameind.',
  '1-penten': 'Í 1-penteni ber kolefni 1 tvö vetnisatóm.',
  pentan: 'Pentan hefur ekkert tvítengi.',
  própen: 'Í própeni ber kolefni 1 tvö vetnisatóm.',
};

const KIND: Record<Challenge['type'], string> = {
  identify: 'Þekkja virknihóp',
  name: 'Nefna sameind',
  structure: 'Finna formúlu',
  isomer: 'Cis og trans',
};

/** A full stop where the data left one out: a reason is read as a sentence. */
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** The eighteen questions, each option with its reason. A wrong option without one throws. */
export const LEVEL3_ITEMS: readonly ChoiceItem[] = challenges.map((challenge) => ({
  id: challenge.id,
  kind: KIND[challenge.type],
  question: challenge.question,
  formula: challenge.formula,
  options: challenge.options.map((text) => {
    const correct = text === challenge.correctAnswer;
    const explanation = correct ? challenge.explanation : WRONG_OPTION_REASONS[text];
    if (!explanation) throw new Error(`Stig 3, question ${challenge.id}: no reason for "${text}"`);
    return { text, correct, explanation: sentence(explanation) };
  }),
}));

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
      <p className="mt-2 text-sm text-warm-700">{group.description}</p>
    </div>
  );
}

const groupsPage = (heading: string, groups: readonly FunctionalGroup[]) => (
  <>
    <div>
      <h2 className={H2}>{heading}</h2>
      <p className="mt-2 text-warm-700">Virknihópar ákvarða eiginleika og nafn sameindar.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {groups.map((group) => (
        <GroupCard key={group.nameIcelandic} group={group} />
      ))}
    </div>
  </>
);

const IsomerPage = (
  <>
    <h2 className={H2}>Cis og trans</h2>
    <p className="text-warm-800">
      Kolefnisatóm geta snúist frjálslega um eintengi en ekki um tvítengi: tvítengið er stíft. Því
      eru til tvær <strong>hverfur</strong> af 2-búteni, með sömu formúlu, C₄H₈, en ólíka rúmfræði.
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
      bera tvo ólíka hópa: 1-búten á sér enga cis- eða trans-hverfu, því kolefni 1 ber tvö
      vetnisatóm (Efnafræði 2e, kafli 20, „Vetniskolefni“).
    </p>
  </>
);

const PAGES = [
  { content: groupsPage('Virknihópar', functionalGroups.slice(0, 4)) },
  { content: groupsPage('Eter, ester, amín og amíð', functionalGroups.slice(4)) },
  { content: IsomerPage },
];

/** Each group's mark and the part of the name it gives: a table to look things up in. */
const Reference = (
  <PhoneDisclosure
    summary="Virknihópar og nafnhlutar"
    className="mt-6 rounded-xl bg-white p-4 shadow-sm phone:mt-3 phone:p-2"
    buttonClassName="text-warm-700 border-transparent"
  >
    <h3 className="mb-2 font-semibold text-warm-700 phone:sr-only">Virknihópar og nafnhlutar</h3>
    <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
      {functionalGroups.map((fg) => (
        <div key={fg.nameIcelandic} className="rounded border border-warm-200 bg-warm-50 p-2">
          <div className="whitespace-nowrap font-mono font-bold text-warm-800">{fg.formula}</div>
          <div className="whitespace-nowrap text-warm-700">{fg.suffix}</div>
        </div>
      ))}
    </div>
  </PhoneDisclosure>
);

export function Level3(props: LevelProps) {
  return (
    <ChoiceLevel
      {...props}
      title={LEVEL3_TITLE}
      pages={PAGES}
      items={LEVEL3_ITEMS}
      reference={Reference}
    />
  );
}
