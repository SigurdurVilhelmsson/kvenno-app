import { CHAIN_STEMS } from '@shared/engine/organicStems';
import { useKept } from '@shared/hooks';

import { ChoiceLevel, type ChoiceItem, type LevelProps, type TeachingPage } from './ChoiceLevel';
import { MoleculeBuilder } from './MoleculeBuilder';

/**
 * Part 1: the two parts of a name. Three teaching pages (the prefixes, the endings, the
 * Sameindasmiður to try both on), then ten questions on the shared practice loop
 * (docs/game-ux-standard.md). The pages and the loop itself are `ChoiceLevel`'s.
 */

export const LEVEL1_TITLE = '1. Forskeyti og viðskeyti';

interface PrefixRule {
  carbons: number;
  prefix: string;
  example: string;
  formula: string;
}

interface SuffixRule {
  bondType: string;
  suffix: string;
  bondSymbol: string;
  description: string;
}

const prefixes: PrefixRule[] = [
  { carbons: 1, prefix: 'met-', example: 'metan', formula: 'CH₄' },
  { carbons: 2, prefix: 'et-', example: 'etan', formula: 'C₂H₆' },
  { carbons: 3, prefix: 'próp-', example: 'própan', formula: 'C₃H₈' },
  { carbons: 4, prefix: 'bút-', example: 'bútan', formula: 'C₄H₁₀' },
  { carbons: 5, prefix: 'pent-', example: 'pentan', formula: 'C₅H₁₂' },
  { carbons: 6, prefix: 'hex-', example: 'hexan', formula: 'C₆H₁₄' },
  { carbons: 7, prefix: 'hept-', example: 'heptan', formula: 'C₇H₁₆' },
  { carbons: 8, prefix: 'okt-', example: 'oktan', formula: 'C₈H₁₈' },
  { carbons: 9, prefix: 'nón-', example: 'nónan', formula: 'C₉H₂₀' },
  { carbons: 10, prefix: 'dek-', example: 'dekan', formula: 'C₁₀H₂₂' },
];

const suffixes: SuffixRule[] = [
  {
    bondType: 'Eintengi',
    suffix: '-an',
    bondSymbol: 'C–C',
    description: 'Öll tengin í keðjunni eru eintengi. Efnið er alkani.',
  },
  {
    bondType: 'Tvítengi',
    suffix: '-en',
    bondSymbol: 'C=C',
    description: 'Eitt tengið í keðjunni er tvítengi. Efnið er alkeni.',
  },
  {
    bondType: 'Þrítengi',
    suffix: '-ýn',
    bondSymbol: 'C≡C',
    description: 'Eitt tengið í keðjunni er þrítengi. Efnið er alkýni.',
  },
];

interface QuizQuestion {
  id: number;
  type: 'prefix' | 'suffix' | 'name';
  question: string;
  correctAnswer: string;
  options: string[];
}

const quizQuestions: QuizQuestion[] = [
  {
    id: 1,
    type: 'prefix',
    question: 'Hvað táknar forskeytið met-?',
    correctAnswer: '1 kolefni',
    options: ['1 kolefni', '2 kolefni', '3 kolefni', '4 kolefni'],
  },
  {
    id: 2,
    type: 'prefix',
    question: 'Hvað táknar forskeytið próp-?',
    correctAnswer: '3 kolefni',
    options: ['2 kolefni', '3 kolefni', '4 kolefni', '5 kolefni'],
  },
  {
    id: 3,
    type: 'suffix',
    question: 'Hvað táknar viðskeytið -an?',
    correctAnswer: 'Eintengi',
    options: ['Eintengi', 'Tvítengi', 'Þrítengi'],
  },
  {
    id: 4,
    type: 'suffix',
    question: 'Hvað táknar viðskeytið -en?',
    correctAnswer: 'Tvítengi',
    options: ['Eintengi', 'Tvítengi', 'Þrítengi'],
  },
  {
    id: 5,
    type: 'prefix',
    question: 'Hvaða forskeyti táknar 5 kolefni?',
    correctAnswer: 'pent-',
    options: ['bút-', 'pent-', 'hex-', 'hept-'],
  },
  {
    id: 6,
    type: 'suffix',
    question: 'Hvað táknar viðskeytið -ýn?',
    correctAnswer: 'Þrítengi',
    options: ['Eintengi', 'Tvítengi', 'Þrítengi'],
  },
  {
    id: 7,
    type: 'name',
    question: 'Hvað heitir C₂H₆?',
    correctAnswer: 'etan',
    options: ['metan', 'etan', 'própan', 'bútan'],
  },
  {
    id: 8,
    type: 'name',
    question: 'Hvað heitir C₃H₄ með þrítengi?',
    correctAnswer: 'própýn',
    options: ['própen', 'própýn', 'própan', 'bútýn'],
  },
  {
    id: 9,
    type: 'prefix',
    question: 'Hvaða forskeyti táknar 8 kolefni?',
    correctAnswer: 'okt-',
    options: ['hex-', 'hept-', 'okt-', 'nón-'],
  },
  {
    id: 10,
    type: 'name',
    question: 'Hvað heitir C₂H₄ með tvítengi?',
    correctAnswer: 'eten',
    options: ['etan', 'eten', 'etýn', 'própen'],
  },
];

// ---------------------------------------------------------------------------------------
// The reason under a verdict. Each option gets a sentence about itself, read off the two
// tables above, so a first wrong try is told what its own choice stands for and not what
// the answer is.
// ---------------------------------------------------------------------------------------

const BOND_WORD: Record<string, string> = { an: 'eintengi', en: 'tvítengi', ýn: 'þrítengi' };

/** `própen` as its stem, the carbons the stem stands for, and its ending. */
function nameParts(name: string): { stem: string; carbons: number; ending: string } | null {
  for (const [carbons, stem] of Object.entries(CHAIN_STEMS)) {
    if (name.startsWith(stem)) {
      return { stem, carbons: Number(carbons), ending: name.slice(stem.length) };
    }
  }
  return null;
}

/** What an option stands for, in one sentence. `correct` is the question's answer. */
export function quizReason(option: string, correct: string): string {
  const count = /^(\d+) kolefni$/.exec(option);
  if (count) {
    const rule = prefixes.find((p) => p.carbons === Number(count[1]));
    if (rule) return `Forskeytið fyrir ${rule.carbons} kolefni er ${rule.prefix}.`;
  }
  const prefix = prefixes.find((p) => p.prefix === option);
  if (prefix) return `${prefix.prefix} stendur fyrir ${prefix.carbons} kolefni.`;
  const suffix = suffixes.find((s) => s.bondType === option);
  if (suffix) return `${suffix.bondType} milli kolefna fær viðskeytið ${suffix.suffix}.`;
  const name = nameParts(option);
  if (!name || !(name.ending in BOND_WORD)) {
    throw new Error(`part 1: no reason for the option "${option}"`);
  }
  const stem = `${name.stem}- stendur fyrir ${name.carbons} kolefni`;
  const ending = `-${name.ending} þýðir ${BOND_WORD[name.ending]}`;
  if (option === correct) return `${stem} og ${ending}.`;
  return name.stem === nameParts(correct)?.stem ? `${ending}.` : `${stem}.`;
}

/** The ten questions, each option with its reason. */
export const LEVEL1_ITEMS: readonly ChoiceItem[] = quizQuestions.map((q) => ({
  id: q.id,
  question: q.question,
  options: q.options.map((text) => ({
    text,
    correct: text === q.correctAnswer,
    explanation: quizReason(text, q.correctAnswer),
  })),
}));

// ---------------------------------------------------------------------------------------
// The teaching pages
// ---------------------------------------------------------------------------------------

const H2 = 'text-xl font-bold text-warm-800 phone:text-lg';

/** What a name is made of, and the ten prefixes. */
const PrefixPage = (
  <>
    <div>
      <h2 className={H2}>Hvað er IUPAC-nafnakerfið?</h2>
      <p className="mt-2 text-warm-700">
        <strong>IUPAC</strong> (International Union of Pure and Applied Chemistry) setti reglur til
        að nefna sameindir á samræmdan hátt. Lífræn efni eru efni úr kolefni, oftast með vetni, og
        nafn þeirra segir til um bygginguna.
      </p>
    </div>
    {/* The two parts this level teaches. */}
    <div data-name-parts className="grid grid-cols-2 gap-3 text-sm">
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-3 text-center">
        <div className="font-bold text-warm-800">Forskeyti</div>
        <div className="text-warm-600">Fjöldi kolefna</div>
      </div>
      <div className="rounded-lg border border-warm-200 bg-warm-50 p-3 text-center">
        <div className="font-bold text-warm-800">Viðskeyti</div>
        <div className="text-warm-600">Tegund tengja</div>
      </div>
    </div>
    <div>
      <h3 className="font-bold text-warm-800">Forskeyti (fjöldi kolefna)</h3>
      <p className="text-warm-700">Forskeytið segir hversu mörg kolefni eru í keðjunni.</p>
    </div>
    <table className="w-full text-center text-sm sm:text-base">
      <thead>
        <tr className="border-b-2 border-warm-200 text-warm-600">
          <th scope="col" className="py-1 font-semibold">
            Kolefni
          </th>
          <th scope="col" className="py-1 font-semibold">
            Forskeyti
          </th>
          <th scope="col" className="py-1 font-semibold">
            Dæmi
          </th>
          <th scope="col" className="py-1 font-semibold">
            Formúla
          </th>
        </tr>
      </thead>
      <tbody>
        {prefixes.map((p) => (
          <tr key={p.carbons} className="border-b border-warm-100">
            <td className="py-1.5 font-bold text-warm-800">{p.carbons}</td>
            <td className="py-1.5 font-bold text-teal-700">{p.prefix}</td>
            <td className="py-1.5 text-warm-800">{p.example}</td>
            <td className="py-1.5 font-mono text-warm-600">{p.formula}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
);

/** The three endings. */
const SuffixPage = (
  <>
    <div>
      <h2 className={H2}>Viðskeyti (tegund tengja)</h2>
      <p className="mt-2 text-warm-700">
        Viðskeytið segir hvernig kolefnin í keðjunni eru tengd saman.
      </p>
    </div>
    <div className="grid grid-cols-3 gap-3 phone:gap-2">
      {suffixes.map((s) => (
        <div
          key={s.suffix}
          data-suffix-card={s.suffix}
          className="rounded-xl border-2 border-warm-200 bg-warm-50 p-3 text-center phone:px-1 phone:py-2"
        >
          <div className="text-2xl font-bold text-teal-700 sm:text-3xl">{s.suffix}</div>
          <div className="font-semibold text-warm-800">{s.bondType}</div>
          <div className="my-2 font-mono text-xl font-bold text-warm-800 sm:text-2xl">
            {s.bondSymbol}
          </div>
          <div className="text-xs text-warm-600 sm:text-sm">{s.description}</div>
        </div>
      ))}
    </div>
    <p className="text-warm-700">
      Alkani er <strong>mettað</strong> efni: kolefnin bera eins mörg vetnisatóm og þau geta. Alkeni
      og alkýni eru <strong>ómettuð</strong>.
    </p>
    <p className="text-warm-700">
      Forskeyti og viðskeyti mynda saman nafnið. Tvö kolefni með tvítengi á milli:{' '}
      <span className="whitespace-nowrap">
        et- + -en = <strong>eten</strong>
      </span>
      .
    </p>
  </>
);

/** What the Sameindasmiður asks a student to try before the questions open. */
type Tried = 'carbons' | 'bond';

export function Level1(props: LevelProps) {
  // The page with the Sameindasmiður is for trying things: the questions open once the
  // number of carbons and a bond have both been changed, which is what moves the two parts
  // of the name.
  const [tried, setTried] = useKept<ReadonlySet<Tried>>('Level1.tried', new Set());
  const markTried = (what: Tried) =>
    setTried((prev) => (prev.has(what) ? prev : new Set([...prev, what])));

  const builderPage: TeachingPage = {
    ready: tried.size === 2,
    waiting: `Prófaðu að breyta fjölda kolefna og tengi (${tried.size}/2)`,
    content: (
      <>
        <div>
          <h2 className={H2}>Prófaðu sjálf/ur!</h2>
          <p className="mt-2 text-warm-700">Byggðu sameindir og sjáðu hvernig nafnið breytist.</p>
        </div>
        <MoleculeBuilder maxCarbons={8} initialCarbons={4} onTried={markTried} />
        <div className="rounded-xl border border-warm-200 bg-warm-50 p-4 phone:p-3">
          <h3 className="mb-2 font-semibold text-warm-800">Taktu eftir:</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-warm-700">
            <li>
              <strong>Forskeytið</strong> breytist þegar þú bætir við kolefni eða tekur það af.
            </li>
            <li>
              <strong>Viðskeytið</strong> breytist þegar þú breytir tengi.
            </li>
            <li>
              Í keðju með fjórum kolefnum eða fleiri getur tvítengi eða þrítengi verið á fleiri en
              einum stað. Þá kemur <strong>staðsetningartala</strong> á undan viðskeytinu og segir á
              hvaða kolefni tengið byrjar.
            </li>
          </ul>
        </div>
      </>
    ),
  };

  return (
    <ChoiceLevel
      {...props}
      title={LEVEL1_TITLE}
      pages={[{ content: PrefixPage }, { content: SuffixPage }, builderPage]}
      items={LEVEL1_ITEMS}
    />
  );
}
