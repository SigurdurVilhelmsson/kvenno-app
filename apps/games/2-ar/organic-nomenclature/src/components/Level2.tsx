import { useEffect, useId, useMemo, useRef } from 'react';

import {
  ActionButton,
  AnimatedMolecule,
  DragDropBuilder,
  EntryAlert,
  FeedbackPanel,
  HintButton,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import type { DraggableItemData, DropZoneData, DropResult, ZoneState } from '@shared/components';
import { CHAIN_STEMS } from '@shared/engine/organicStems';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import {
  explainName,
  nameHint,
  readName,
  wrongParts,
  type MoleculeType,
  type NameAttempt,
} from '../utils/nameCheck';
import { numbered } from '../utils/naming';
import {
  organicToMolecule,
  hasBranches,
  type OrganicBranch,
  type OrganicMolecule,
} from '../utils/organicConverter';
import type { LevelProps } from './ChoiceLevel';
import { WholeNames } from './WholeNames';

/**
 * Part 2: naming a drawn molecule. A teaching page with the three rules, then fifteen
 * molecules on the shared practice loop (docs/game-ux-standard.md), then the shared result.
 *
 * A name is built from parts, or typed; a branched molecule's name is typed, since the
 * parts hold no side group. Either way the name is taken apart and each part is compared
 * with the molecule (`utils/nameCheck`), so a first wrong try is told which part to look at
 * again and keeps what was built or typed for the second try. A right second try counts.
 * The hint never changes the count, and never gives a part of the name (`hintFor`).
 */

export const LEVEL2_TITLE = '2. Alkanar, alkenar og alkýnar';

export interface Molecule {
  id: number;
  type: 'alkane' | 'alkene' | 'alkyne';
  carbons: number;
  structure: string;
  formula: string;
  correctName: string;
  doublePosition?: number;
  triplePosition?: number;
  branches?: OrganicBranch[];
  /** Said after the verdict, beside the name's parts. */
  remark?: string;
}

/**
 * What `Vísbending` says: where to look and which of the three rules applies, never a part of
 * the name. Until 2026-12-24 each molecule carried its own hint, and most gave the name away
 * (`2 kolefni + eintengi = et + an`); a hint may not, by Siggi's rule of 2026-12-23. The
 * parts and what each stands for come after the verdict, from `explainName`. The hint follows
 * from the molecule, so a new molecule cannot bring a hint that names it.
 */
export function hintFor(molecule: Molecule): string {
  if (molecule.branches?.length) {
    return 'Finndu lengstu kolefniskeðjuna: hún ræður forskeytinu. Hliðarhópurinn fær tölu kolefnisins sem hann situr á, talið frá þeim enda sem gefur lægri tölu.';
  }
  if (molecule.type !== 'alkane' && molecule.carbons >= 4) {
    const [bond, bondDative] =
      molecule.type === 'alkene' ? ['tvítengið', 'tvítenginu'] : ['þrítengið', 'þrítenginu'];
    return `Teldu kolefnin og finndu ${bond}. Keðja með fjórum kolefnum eða fleiri þarf staðsetningartölu: númeraðu frá þeim enda sem gefur ${bondDative} lægri tölu.`;
  }
  return 'Teldu kolefnin í keðjunni: fjöldinn ræður forskeytinu. Skoðaðu svo tengin á milli þeirra: þau ráða viðskeytinu.';
}

export const molecules: Molecule[] = [
  // Alkanes
  {
    id: 1,
    type: 'alkane',
    carbons: 2,
    structure: 'C-C',
    formula: 'C₂H₆',
    correctName: 'etan',
  },
  {
    id: 2,
    type: 'alkane',
    carbons: 4,
    structure: 'C-C-C-C',
    formula: 'C₄H₁₀',
    correctName: 'bútan',
  },
  {
    id: 3,
    type: 'alkane',
    carbons: 6,
    structure: 'C-C-C-C-C-C',
    formula: 'C₆H₁₄',
    correctName: 'hexan',
  },

  // Alkenes
  {
    id: 4,
    type: 'alkene',
    carbons: 2,
    structure: 'C=C',
    formula: 'C₂H₄',
    correctName: 'eten',
    doublePosition: 1,
  },
  {
    id: 5,
    type: 'alkene',
    carbons: 3,
    structure: 'C=C-C',
    formula: 'C₃H₆',
    correctName: 'própen',
    doublePosition: 1,
  },
  {
    id: 6,
    type: 'alkene',
    carbons: 4,
    structure: 'C=C-C-C',
    formula: 'C₄H₈',
    correctName: 'bút-1-en',
    doublePosition: 1,
  },
  {
    id: 7,
    type: 'alkene',
    carbons: 4,
    structure: 'C-C=C-C',
    formula: 'C₄H₈',
    correctName: 'bút-2-en',
    doublePosition: 2,
  },

  // Alkynes
  {
    id: 8,
    type: 'alkyne',
    carbons: 2,
    structure: 'C≡C',
    formula: 'C₂H₂',
    correctName: 'etýn',
    triplePosition: 1,
  },
  {
    id: 9,
    type: 'alkyne',
    carbons: 3,
    structure: 'C≡C-C',
    formula: 'C₃H₄',
    correctName: 'própýn',
    triplePosition: 1,
  },
  {
    id: 10,
    type: 'alkyne',
    carbons: 4,
    structure: 'C≡C-C-C',
    formula: 'C₄H₆',
    correctName: 'bút-1-ýn',
    triplePosition: 1,
  },
  {
    id: 11,
    type: 'alkyne',
    carbons: 5,
    structure: 'C-C≡C-C-C',
    formula: 'C₅H₈',
    correctName: 'pent-2-ýn',
    triplePosition: 2,
  },
  {
    id: 12,
    type: 'alkene',
    carbons: 5,
    structure: 'C=C-C-C-C',
    formula: 'C₅H₁₀',
    correctName: 'pent-1-en',
    doublePosition: 1,
  },

  // Branched alkanes — exercise the parent-chain rule (find the longest C chain).
  {
    id: 13,
    type: 'alkane',
    carbons: 3,
    structure: 'C-C(-C)-C',
    formula: 'C₄H₁₀',
    correctName: '2-metýlprópan',
    branches: [{ atPosition: 2, length: 1 }],
    remark: 'Sameindin hefur sömu sameindaformúlu og bútan, C₄H₁₀, en aðra byggingu.',
  },
  {
    id: 14,
    type: 'alkane',
    carbons: 4,
    structure: 'C-C(-C)-C-C',
    formula: 'C₅H₁₂',
    correctName: '2-metýlbútan',
    branches: [{ atPosition: 2, length: 1 }],
  },
  {
    id: 15,
    type: 'alkane',
    carbons: 5,
    structure: 'C-C-C(-C)-C-C',
    formula: 'C₆H₁₄',
    correctName: '3-metýlpentan',
    branches: [{ atPosition: 3, length: 1 }],
  },
];

/** The first two rules, on the teaching page and in the list to look things up in. */
const NAME_RULE =
  'Nafnið er forskeyti (fjöldi kolefna í lengstu keðjunni) og viðskeyti (tegund tengja)';
const NUMBER_RULE =
  'Tvítengi eða þrítengi í keðju með fjórum kolefnum eða fleiri fær tölu á undan viðskeytinu';

// The worked examples of the teaching page. None of them is asked in the level. Each ends on
// its name, kept on one line: a name written with hyphens would break at one on a phone.
const EXAMPLE = { id: 0, formula: '', correctName: '' };
const EXAMPLES: Array<{
  rule: string;
  molecule: OrganicMolecule;
  label: string;
  text: string;
  name: string;
}> = [
  {
    rule: NAME_RULE,
    molecule: { ...EXAMPLE, type: 'alkane', carbons: 3 },
    label: 'Þrjú kolefni í keðju, öll tengi eintengi',
    text: 'Þrjú kolefni gefa próp- og öll tengin eru eintengi: -an.',
    name: 'própan',
  },
  {
    rule: NUMBER_RULE,
    molecule: { ...EXAMPLE, type: 'alkene', carbons: 5, doublePosition: 2 },
    label: 'Fimm kolefni í keðju, tvítengi milli annars og þriðja kolefnis',
    text: 'Fimm kolefni gefa pent- og tvítengið gefur -en. Í svo langri keðju getur tvítengið verið á fleiri en einum stað og talan segir á hvaða kolefni það byrjar. Teldu frá þeim enda sem gefur lægri tölu: frá vinstri byrjar tvítengið á kolefni 2, frá hægri á kolefni 3. Bandstrik er báðum megin við töluna.',
    name: 'pent-2-en',
  },
  {
    rule: 'Hliðarhópur fær tölu kolefnisins sem hann er tengdur við',
    molecule: { ...EXAMPLE, type: 'alkane', carbons: 5, branches: [{ atPosition: 2, length: 1 }] },
    label: 'Fimm kolefni í keðju og metýlhópur á öðru kolefni',
    text: 'Lengsta keðjan hefur fimm kolefni: pentan. Við hana er tengdur hliðarhópur með einu kolefni, metýlhópur. Hann er á kolefni 2, talið frá þeim enda sem gefur lægri tölu.',
    name: '2-metýlpentan',
  },
];

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** What a part placed in the name builder stands for. */
interface PartData {
  label: string;
  stem?: string;
  carbons?: number;
  type?: MoleculeType;
  position?: number;
}

export function Level2({ onComplete, onBack }: LevelProps) {
  // Taught before it is asked: the three rules, then the molecules.
  const [page, setPage] = useKept<'kennsla' | 'aefing'>('Level2.page', 'kennsla');
  // One molecule at a time, one second try, then the name.
  const run = usePracticeRun(molecules.length);
  const { index, answered, done, correctCount, total } = run;
  const [typed, setTyped] = useKept('Level2.typed', '');
  const [zoneState, setZoneState] = useKept<ZoneState>('Level2.zoneState', {});
  const [useDragDrop, setUseDragDrop] = useKept('Level2.useDragDrop', true);
  // The name as it was taken apart at the last check.
  const [attempt, setAttempt] = useKept<NameAttempt | null>('Level2.attempt', null);
  const [unreadable, setUnreadable] = useKept('Level2.unreadable', false);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level2.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level2.retrying', false);
  const [round, setRound] = useKept('Level2.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();
  const fieldId = useId();

  const molecule = molecules[index];
  const isBranched = hasBranches(molecule);
  // The parts hold no side group (`2-metýl-`), so a branched molecule's name is typed.
  const dragging = useDragDrop && !isBranched;

  // A screen swap (the teaching page, the molecules, the result, a new run) starts at the top
  // with the section's name focused. Each new molecule brings the card's top back and focuses
  // the molecule; on a phone in one jump, so the reveal below measures the page at rest.
  useScreenTop(page === 'kennsla' ? 'kennsla' : done ? 'done' : `play-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const moleculeRef = useRef<HTMLDivElement>(null);
  const builtRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const partsRef = useRef<HTMLParagraphElement>(null);
  // After Athuga: the molecule through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [moleculeRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: the name comes back as it was left, with the
  // molecule over it, and takes focus: the field, or the name as built (a box of its own at
  // every width, where the column around it is display:contents on a portrait phone).
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: actionsRef.current,
      tops: [cardRef.current, moleculeRef.current, partsRef.current],
      focus: fieldRef.current ?? builtRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens under the molecule and the button that opened it is gone, so focus moves
  // to the hint. On a phone it is brought into view with everything down to Athuga.
  useEffect(() => {
    if (!hintAsked) return;
    revealSpan(actionsRef.current, [hintRef.current]);
    focusTarget(hintRef.current);
  }, [hintAsked]);
  // Each molecule, each change of the way its name is given and each part put in or taken
  // out, on a phone: the page moves just far enough to show the molecule down to Athuga. A
  // slot grows by 20 px when it is filled, which alone can push Athuga under the screen. On a
  // phone too short for the whole span it shows the parts down to Athuga, with as much of the
  // molecule as is left.
  useEffect(() => {
    if (page === 'aefing' && !done) {
      revealSpan(actionsRef.current, [cardRef.current, moleculeRef.current, partsRef.current]);
    }
  }, [page, round, done, index, cardRef, useDragDrop, zoneState]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The parts a name is built from, and the places they go.
  const { nameItems, nameZones } = useMemo(() => {
    // The chip shows the stem the textbook spells the names with and part 1 teaches
    // (decision 89), so `et-` + `-an` builds `etan`. The ids keep their old spelling: they
    // are not shown, and the e2e paths select chips by them.
    const prefixes = [
      { id: 'prefix-meth', carbons: 1 },
      { id: 'prefix-eth', carbons: 2 },
      { id: 'prefix-prop', carbons: 3 },
      { id: 'prefix-but', carbons: 4 },
      { id: 'prefix-pent', carbons: 5 },
      { id: 'prefix-hex', carbons: 6 },
    ].map((p) => ({ ...p, label: `${CHAIN_STEMS[p.carbons]}-`, stem: CHAIN_STEMS[p.carbons] }));
    // A number stands between the prefix and the ending, with a hyphen on each side.
    const positions = [1, 2, 3].map((n) => ({ id: `pos-${n}`, label: `-${n}-`, position: n }));
    const suffixes: Array<{ id: string; label: string; type: MoleculeType }> = [
      { id: 'suffix-an', label: '-an', type: 'alkane' },
      { id: 'suffix-en', label: '-en', type: 'alkene' },
      { id: 'suffix-yn', label: '-ýn', type: 'alkyne' },
    ];

    // The builder wraps each part in its own padded card, so on a phone the chip drops its
    // border and fills the card's padding (the negative margins): a part is one 44 px chip
    // rather than a chip inside a card. Beside the molecule on a laptop it does the same, so
    // the nine to twelve parts stand in two rows and Athuga is on a 1366 by 768 screen with
    // the molecule. The three kinds of part differ in colour only so that they are told
    // apart: none of the colours is a verdict's.
    const chip = wide
      ? '-mx-2 -my-1 rounded-md px-2 py-1 font-bold'
      : 'px-2 py-0.5 sm:px-3 sm:py-2 rounded-lg border-2 font-bold ' +
        'phone:-mx-2 phone:-my-1 phone:px-2 phone:py-2 phone:border-0 phone:rounded-md';
    const part = (
      id: string,
      category: string,
      colours: string,
      data: PartData
    ): DraggableItemData => ({
      id,
      content: <div className={`${chip} ${colours}`}>{data.label}</div>,
      category,
      data: { ...data },
    });

    const items: DraggableItemData[] = prefixes.map((p) =>
      part(p.id, 'prefix', 'bg-sky-100 border-sky-300 text-sky-800', p)
    );
    // The number is offered only where the name has one.
    const needsPosition = molecule.carbons >= 4 && molecule.type !== 'alkane';
    if (needsPosition) {
      items.push(
        ...positions.map((p) =>
          part(p.id, 'position', 'bg-warm-100 border-warm-300 text-warm-800', p)
        )
      );
    }
    items.push(
      ...suffixes.map((s) => part(s.id, 'suffix', 'bg-teal-100 border-teal-300 text-teal-800', s))
    );

    // The places stand in the order the name is written: prefix, number, ending.
    const zones: DropZoneData[] = [
      {
        id: 'zone-prefix',
        label: 'Forskeyti',
        maxItems: 1,
        placeholder: phone ? 'forskeyti-' : '???-',
        acceptedCategories: ['prefix'],
      },
    ];
    if (needsPosition) {
      zones.push({
        id: 'zone-position',
        label: 'Staðsetningartala',
        maxItems: 1,
        placeholder: phone ? '-tala-' : '-?-',
        acceptedCategories: ['position'],
      });
    }
    zones.push({
      id: 'zone-suffix',
      label: 'Viðskeyti',
      maxItems: 1,
      placeholder: phone ? '-viðskeyti' : '-???',
      acceptedCategories: ['suffix'],
    });

    return { nameItems: items, nameZones: zones };
  }, [molecule, wide, phone]);

  const handleDrop = (result: DropResult) => {
    const { itemId, zoneId } = result;
    setZoneState((prev) => {
      const next: ZoneState = {};
      // A part sits in one place, and a place holds one part.
      for (const key of Object.keys(prev)) next[key] = prev[key].filter((id) => id !== itemId);
      next[zoneId] = [itemId];
      return next;
    });
  };
  // A part taken back out of a zone: dragged or tapped back to the pool, or displaced by a
  // swap into a full zone. Without this the mirrored state keeps it, and the built name (and
  // the checked answer) still shows a part the student has already removed.
  const handleRemove = (itemId: string, fromZoneId: string) => {
    setZoneState((prev) => ({
      ...prev,
      [fromZoneId]: (prev[fromZoneId] || []).filter((id) => id !== itemId),
    }));
  };

  const placed = (zoneId: string): PartData | undefined =>
    nameItems.find((i) => i.id === zoneState[zoneId]?.[0])?.data as PartData | undefined;
  /** The name as built so far, the way it will be read. */
  const builtName = numbered(
    placed('zone-prefix')?.stem ?? '',
    placed('zone-position')?.position ?? null,
    (placed('zone-suffix')?.label ?? '').replace('-', '')
  );
  const builtAttempt = (): NameAttempt => ({
    carbons: placed('zone-prefix')?.carbons ?? null,
    type: placed('zone-suffix')?.type ?? null,
    position: placed('zone-position')?.position ?? null,
    branch: null,
  });
  // A name has a prefix and an ending at least. A number left out where one is needed is a
  // mistake to be told about, not a name that cannot be checked.
  const canCheck = dragging
    ? !!placed('zone-prefix') && !!placed('zone-suffix')
    : typed.trim() !== '';

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. The name stays for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    const read = dragging ? builtAttempt() : readName(typed);
    // Text that is not a name of this kind is asked for again and uses no try.
    if (!read) {
      setUnreadable(true);
      return;
    }
    setUnreadable(false);
    setAttempt(read);
    run.check(wrongParts(molecule, read).length === 0);
  });
  const clearItem = () => {
    setTyped('');
    setZoneState({});
    setAttempt(null);
    setUnreadable(false);
    setShowHint(false);
    setHintAsked(false);
    setRetrying(false);
  };
  // What was built or typed stays for the second try, to be corrected.
  const handleRetry = () => {
    afterRetry.mark();
    setHintAsked(false);
    setRetrying(true);
    run.retry();
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /** The reason under the verdict. The first wrong one says which part, not the name. */
  const reason = (): string => {
    const explained = [explainName(molecule), molecule.remark].filter(Boolean).join(' ');
    if (run.isRight) return explained;
    if (!run.showAnswer) return attempt ? nameHint(molecule, attempt) : '';
    return `Rétt svar: ${molecule.correctName}.\n${explained}`;
  };

  // --- Teaching page ---
  if (page === 'kennsla') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-3xl">
          <SectionBar title={LEVEL2_TITLE} onBack={onBack} />
          <div className="mb-4 space-y-5 rounded-xl bg-white p-4 shadow-lg sm:p-6 md:p-8 phone:mb-3 phone:space-y-3 phone:p-3">
            <div>
              <h2 className="text-xl font-bold text-warm-800 phone:text-lg">Nafnareglur</h2>
              <p className="mt-2 text-warm-700">
                Nafn sameindar er lesið af byggingu hennar, einn hluta í einu. Á myndunum eru
                kolefnin númeruð, en vetnisatómin eru ekki teiknuð.
              </p>
            </div>
            {EXAMPLES.map((example, i) => (
              <div
                key={example.rule}
                data-rule={i + 1}
                className="rounded-xl border-2 border-warm-200 bg-warm-50 p-4 phone:p-3"
              >
                <h3 className="font-bold text-warm-800">
                  {i + 1}. {example.rule}
                </h3>
                <div className="my-2 flex justify-center">
                  <AnimatedMolecule
                    molecule={organicToMolecule(example.molecule)}
                    mode="organic"
                    size="md"
                    animation="none"
                    showAtomLabels={true}
                    ariaLabel={example.label}
                    fit="always"
                  />
                </div>
                <p className="text-sm text-warm-700">
                  {example.text} Nafnið er <span className="whitespace-nowrap">{example.name}</span>
                  .
                </p>
              </div>
            ))}
          </div>
          <div className="flex">
            <ActionButton onClick={() => setPage('aefing')}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL2_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const actions = (
    <div ref={actionsRef}>
      <PracticeActions
        run={run}
        onCheck={handleCheck}
        onRetry={handleRetry}
        onNext={handleNext}
        canCheck={canCheck}
        checkRef={checkRef}
        secondary={
          showHint ? undefined : (
            <HintButton
              onClick={() => {
                setShowHint(true);
                setHintAsked(true);
              }}
            />
          )
        }
      />
    </div>
  );

  // --- The molecules ---
  return (
    <div className={PAGE}>
      <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <SectionBar title={LEVEL2_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule | naming it. */}
        <div
          ref={cardRef}
          className={`rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 items-start gap-6'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-4'
          }`}
        >
          <div>
            {/* Nothing here names the family, the ending or the bond's place: the drawing is
                what the name is read from. */}
            <div
              ref={moleculeRef}
              data-item-start
              className="mb-4 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 text-center focus:outline-none sm:p-6 phone:mb-3 phone:p-3"
            >
              <h2 className="mb-2 text-lg font-bold text-warm-800 phone:mb-1 phone:text-base">
                Hvert er nafn þessarar sameindar?
              </h2>
              {/* On a phone the drawing is cropped to the atoms (fit): the square around a
                  chain is mostly empty. */}
              <div className="flex items-center justify-center py-2 phone:py-0">
                <AnimatedMolecule
                  key={molecule.id}
                  molecule={organicToMolecule(molecule)}
                  mode="organic"
                  size="lg"
                  animation="scale-in"
                  showAtomLabels={true}
                  ariaLabel={`${molecule.formula} kolefniskeðja`}
                  fit="always"
                />
              </div>
              {/* The hydrogens the formula counts are not in the drawing, so that is said on
                  the formula's own line, where it takes no height from a phone. */}
              <div className="flex flex-wrap items-baseline justify-center gap-x-3">
                <span className="font-mono text-2xl font-bold text-warm-800">
                  {molecule.formula}
                </span>
                <span className="text-xs text-warm-600">Vetnisatómin eru ekki teiknuð.</span>
              </div>
            </div>

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 p-4 focus:outline-none phone:mb-3 phone:p-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{hintFor(molecule)}</span>
              </div>
            )}
          </div>

          <div>
            <div className="space-y-4 phone:space-y-3">
              {dragging ? (
                <div>
                  {!answered && (
                    <>
                      <p
                        ref={partsRef}
                        className="mb-2 text-sm font-medium text-warm-700 phone:mb-1"
                      >
                        Settu nafnið saman úr hlutunum:
                      </p>
                      {/* On a phone: denser parts and zones (compact), and the zones side by
                          side, one row under the pool. */}
                      <DragDropBuilder
                        items={nameItems}
                        zones={nameZones}
                        initialState={zoneState}
                        onDrop={handleDrop}
                        onRemove={handleRemove}
                        poolLabel="Ýttu á hluta og svo á reit eða dragðu hann"
                        orientation="horizontal"
                        compact
                        className="phone:gap-3"
                        itemsPoolClassName="phone:p-3"
                        zonesClassName="sm:flex-row phone:flex-row phone:gap-2"
                      />
                    </>
                  )}
                  {/* The name as built: one line on a phone, and beside the molecule on a
                      laptop. It stays under the verdict. */}
                  <div
                    ref={builtRef}
                    tabIndex={-1}
                    data-built-name
                    className={`focus:outline-none rounded-xl border-2 border-warm-200 bg-warm-50 text-center ${
                      wide
                        ? 'flex flex-wrap items-baseline justify-center gap-x-2 px-4 py-2'
                        : 'p-4 phone:flex phone:flex-wrap phone:items-baseline phone:justify-center phone:gap-x-2 phone:px-3 phone:py-1.5'
                    } ${answered ? '' : 'mt-4 phone:mt-3'}`}
                  >
                    <div className={`text-sm text-warm-600 ${wide ? '' : 'mb-1 phone:mb-0'}`}>
                      Nafnið sem þú byggir:
                    </div>
                    <div className="text-2xl font-bold text-warm-800 phone:text-xl">
                      {builtName || '—'}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor={fieldId}
                    className="mb-2 block text-sm font-medium text-warm-700 phone:mb-1"
                  >
                    Skrifaðu nafnið:
                  </label>
                  <input
                    id={fieldId}
                    ref={fieldRef}
                    type="text"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    readOnly={answered}
                    placeholder="Sláðu inn nafnið..."
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    className="w-full rounded-xl border-2 border-warm-300 p-4 text-center text-xl font-bold focus:border-kvenno-orange focus:outline-none read-only:bg-warm-50 phone:p-3"
                    // Enter presses Athuga itself: an empty field checks nothing, as the
                    // disabled button does, and the check is guarded after "Reyna aftur".
                    onKeyDown={(e) => {
                      if (!isEnterPress(e)) return;
                      e.preventDefault();
                      checkRef.current?.click();
                    }}
                  />
                </div>
              )}

              {!answered && unreadable && (
                <EntryAlert
                  reason="olaesilegt"
                  empty=""
                  unreadable="Þetta er ekki hægt að lesa sem nafn. Nafn er forskeyti og viðskeyti, með tölu á undan viðskeytinu ef hennar þarf, til dæmis hex-2-en."
                />
              )}

              {/* Athuga and Næsta are separate elements, never one button relabelled. The row
                  is not pinned: from the molecule down to Athuga is at most 615 px on a
                  360 px phone, so the two are on screen together. */}
              {!answered && actions}

              {/* The way the name is given, under the action row: between the molecule and
                  the parts it took the room that keeps Athuga on a phone's screen with the
                  molecule. A branched molecule's name is typed. */}
              {!answered && (
                <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                  {isBranched ? (
                    <p className="text-xs text-warm-600">
                      Hér þarf að skrifa nafnið, því sameindin er með hliðarhóp.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setUseDragDrop(!useDragDrop)}
                      className="rounded-full bg-warm-100 px-3 py-1 text-xs text-warm-700 hover:bg-warm-200 pointer-coarse:min-h-11 pointer-coarse:px-4"
                    >
                      {dragging ? 'Skrifa nafnið í staðinn' : 'Setja nafnið saman úr hlutum'}
                    </button>
                  )}
                </div>
              )}

              {/* The verdict: the region focus moves to after Athuga. The panel prints
                  `Rétt!` or `Rangt` itself. */}
              {answered && (
                <div
                  ref={feedbackRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Niðurstaða"
                  className="focus:outline-none"
                >
                  <FeedbackPanel
                    feedback={{ isCorrect: run.isRight, explanation: reason() }}
                    explanationView={<WholeNames>{reason()}</WholeNames>}
                    config={{
                      showExplanation: true,
                      showMisconceptions: false,
                      showRelatedConcepts: false,
                      showNextSteps: false,
                    }}
                  />
                </div>
              )}

              {answered && (
                <PracticeActions
                  run={run}
                  onCheck={handleCheck}
                  onRetry={handleRetry}
                  onNext={handleNext}
                  nextRef={nextRef}
                />
              )}
            </div>
          </div>
        </div>

        {/* The rules, to look things up in: closed on a phone until opened. */}
        <PhoneDisclosure
          summary="Nafnareglur"
          className="mt-6 rounded-xl bg-white p-4 shadow-sm phone:mt-3 phone:p-2"
          buttonClassName="text-warm-700 border-transparent"
        >
          <h3 className="mb-2 font-semibold text-warm-700 phone:sr-only">Nafnareglur</h3>
          <ul className="list-disc space-y-1 pl-5 text-xs text-warm-700">
            <li>{NAME_RULE}</li>
            <li>{NUMBER_RULE}</li>
            <li>Hliðarhópur fær tölu kolefnisins sem hann er tengdur við</li>
            <li>Teldu kolefnin frá þeim enda sem gefur lægri tölu</li>
          </ul>
        </PhoneDisclosure>
      </div>
    </div>
  );
}
