import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  BalanceView,
  FeedbackPanel,
  LabAction,
  LabBench,
  LabField,
  LabRecord,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type LabRecordRow,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  COEFFICIENTS,
  GROUPS,
  GROUP_HEADINGS,
  ITEM_COUNT,
  LAB_ACTIONS,
  LAB_STEPS,
  MASS_ELEMENTS,
  PRODUCTS,
  REACTANTS,
  SPECIES,
  WEIGHED_SALT,
  answerText,
  atomCounts,
  atomicMass,
  chainFor,
  choiceReason,
  formulaOf,
  groupById,
  groupCells,
  groupLabel,
  itemIndex,
  itemsFor,
  judge,
  judgeEquation,
  labStatus,
  molarMass,
  predictionFor,
  weighedFormulaOf,
  type Chain,
  type Coefficients,
  type GroupId,
  type ItemType,
  type Species,
  type Typed,
  type Verdict,
} from '../data/alOgKopar';
import {
  AtomTable,
  BeakerView,
  ChoiceList,
  DataTable,
  EntryAlert,
  EquationBuilder,
  GroupPicker,
  Tools,
} from './AlOgKoparViews';

export const AL_OG_KOPAR_TITLE = 'Ál og kopar';

/** The one uncounted prediction stands in the sequence too. */
const STEPS = ITEM_COUNT + 1;

/** Every coefficient at one: the equation as it is first written down. */
const ONES: Coefficients = { al: 1, salt: 1, alcl3: 1, cu: 1 };

const AT: Record<ItemType, number> = {
  equation: itemIndex('equation'),
  observe: itemIndex('observe'),
  molarMass: itemIndex('molarMass'),
  startMoles: itemIndex('startMoles'),
  limiting: itemIndex('limiting'),
  used: itemIndex('used'),
  formed: itemIndex('formed'),
  left: itemIndex('left'),
  endMasses: itemIndex('endMasses'),
};

/** The rows of the class worksheet's table, in its order. */
type RecordRow = 'mass' | 'molar' | 'start' | 'change' | 'end' | 'endMass';
const RECORD_ROWS: { key: RecordRow; label: string }[] = [
  { key: 'mass', label: 'Massi í byrjun (g)' },
  { key: 'molar', label: 'Mólmassi (g/mól)' },
  { key: 'start', label: 'Í byrjun (mól)' },
  { key: 'change', label: 'Breyting (mól)' },
  { key: 'end', label: 'Mól í lokin (mól)' },
  { key: 'endMass', label: 'Massi í lokin (g)' },
];

/** The row of the Mæliblað an item fills in. */
const ROW_OF: Partial<Record<ItemType, RecordRow>> = {
  observe: 'mass',
  molarMass: 'molar',
  startMoles: 'start',
  used: 'change',
  formed: 'change',
  left: 'end',
  endMasses: 'endMass',
};

/** The glass once the ál is in: what the student has just seen, and what a prediction starts from. */
const GLASS_NOW = 'Bikarglas með blágrænni lausn. Rauðbrúnt efni sest á álið.';

/** What the glass shows once the reaction has run to its end, for the prediction. */
const glassAtEnd = (chain: Chain) =>
  chain.excess === 'salt'
    ? ({
        liquid: 'ljos',
        solid: 'kopar',
        label: 'Bikarglas með ljósblágrænni lausn. Á botninum er aðeins kopar.',
      } as const)
    : ({
        liquid: 'litlaus',
        solid: 'al-kopar',
        label: 'Bikarglas með litlausri lausn. Á botninum er ál, þakið kopar.',
      } as const);

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Ál og kopar": the class lab Verkleg æfing, Takmarkandi þáttur, as a bench.
 * Each of the worksheet's six groups weighs its own ál and kopar(II)klóríð,
 * dissolves the salt, drops the ál in and fills in the worksheet's table line
 * by line: the equation, the molar masses, the moles at the start, which
 * reactant limits, what is used and formed, what is left and the masses at
 * the end.
 *
 * One line is a prediction, once the limiting reactant is known: what the
 * glass looks like next lesson. It is not counted.
 */
export function AlOgKopar({ onBack, onComplete }: Props) {
  // The group picked on the opening page, and the one the bench was started with.
  const [choice, setChoice] = useKept<GroupId | null>('AlOgKopar.choice', null);
  const [groupId, setGroupId] = useKept<GroupId | null>('AlOgKopar.groupId', null);
  const chain = useMemo(() => chainFor(groupById(groupId ?? 1)), [groupId]);
  const { group } = chain;
  const items = useMemo(() => itemsFor(chain), [chain]);
  const prediction = useMemo(() => predictionFor(chain), [chain]);

  const wide = useIsWide();
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [predicted, setPredicted] = useKept('AlOgKopar.predicted', false);
  const predicting = groupId !== null && !predicted && index === prediction.before;

  // What the student has set, done, picked and typed.
  const [coefficients, setCoefficients] = useKept<Coefficients>('AlOgKopar.coefficients', ONES);
  const [labDone, setLabDone] = useKept('AlOgKopar.labDone', 0);
  const [picked, setPicked] = useKept<string | null>('AlOgKopar.picked', null);
  const [typed, setTyped] = useKept<Typed>('AlOgKopar.typed', {});
  const [verdict, setVerdict] = useKept<Verdict | null>('AlOgKopar.verdict', null);
  // An entry that cannot be marked is asked for again here, and no try is used.
  const [asking, setAsking] = useKept<string | null>('AlOgKopar.asking', null);

  const clearItem = () => {
    setPicked(null);
    setTyped({});
    setVerdict(null);
    setAsking(null);
  };

  const step = index + 1 + (predicted && prediction.before <= index ? 1 : 0);

  const cardRef = useItemTop<HTMLDivElement>(`${index}:${predicting ? 'spa' : 'item'}`, {
    gap: 0,
  });
  useScreenTop(done ? 'done' : groupId === null ? 'pick' : 'play');
  const promptRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(answered, () => ({
    bottom: nextRef.current,
    tops: [promptRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('AlOgKopar.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries, cardRef]);

  // The question opens where the last lab action was. A phone brings it and
  // Athuga into view, and focus goes to it: the button that had it is gone,
  // and it must not fall to <body>.
  const inLab = item.type === 'observe' && labDone < LAB_STEPS.length;
  const observed = item.type === 'observe' && !inLab;
  useLayoutEffect(() => {
    if (!observed) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [observed, cardRef]);

  // The bench opens on its tallest step. On a small phone the page top would
  // leave Athuga under the screen, so the step is shown down to it instead.
  const opened = groupId !== null;
  useLayoutEffect(() => {
    if (!opened) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [opened, cardRef]);

  // The line that asks again must not push Athuga under the screen.
  useLayoutEffect(() => {
    if (asking === null) return;
    revealSpan(checkRef.current, [cardRef.current, promptRef.current, controlRef.current]);
  }, [asking, cardRef]);

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const fields = item.fields ?? [];
  const canCheck =
    item.type === 'equation'
      ? // Every coefficient at one is the equation before anything is done to it.
        SPECIES.some((species) => coefficients[species] !== 1)
      : item.options
        ? !inLab && picked !== null
        : fields.every((field) => (typed[field.key] ?? '').trim() !== '');

  const check = () => {
    if (answered || !canCheck) return;
    if (item.type === 'equation') {
      const result = judgeEquation(coefficients);
      setVerdict(result);
      run.check(result.right);
      return;
    }
    if (item.options) {
      run.check(item.options.some((option) => option.id === picked && option.correct));
      return;
    }
    const result = judge(chain, item, typed);
    if (result.ask) {
      setAsking(result.hint);
      return;
    }
    setAsking(null);
    setVerdict(result);
    run.check(result.right);
  };
  const retry = () => {
    run.retry();
    // A single choice is made again; coefficients and typed answers stay to be corrected.
    if (item.options) setPicked(null);
    setRetries((n) => n + 1);
  };
  const next = () => {
    clearItem();
    run.next();
  };

  // Rendered inside the game's <main>, with no game header over it: no page frame here.
  const frame = (body: ReactNode, position?: { current: number; total: number }) => (
    <div className="max-w-4xl mx-auto">
      <SectionBar title={AL_OG_KOPAR_TITLE} onBack={onBack} position={position} />
      <div ref={cardRef}>{body}</div>
    </div>
  );

  if (done) {
    return (
      <ResultScreen
        title={AL_OG_KOPAR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        repeats={false}
        onAgain={() => {
          clearItem();
          setPredicted(false);
          setCoefficients(ONES);
          setLabDone(0);
          setGroupId(null);
          run.restart();
        }}
      >
        <p>Spáin telst ekki með.</p>
        <p className="mt-2">
          Hjá hópi {group.id} var {formulaOf(chain.limiting)} takmarkandi hvarfefnið og fræðilegar
          heimtur álklóríðs voru {chain.endMass.alcl3.text} g.
        </p>
      </ResultScreen>
    );
  }

  if (groupId === null) {
    return frame(
      <div
        className="space-y-3 rounded-xl bg-white p-4 shadow-lg phone:p-3"
        data-item-start
        tabIndex={-1}
      >
        <p className="font-semibold text-warm-800">Veldu hópinn þinn.</p>
        <p className="text-sm text-warm-600">
          Hóparnir vigta mismikið, eins og á vinnuseðlinum. Í tilrauninni eru notaðar tölur þíns
          hóps.
        </p>
        <GroupPicker
          headings={GROUP_HEADINGS}
          groups={GROUPS.map((g) => ({ id: g.id, label: groupLabel(g), cells: groupCells(g) }))}
          selected={choice}
          onSelect={(id) => setChoice(id as GroupId)}
        />
        <div className="flex">
          <ActionButton onClick={() => setGroupId(choice)} disabled={choice === null}>
            Byrja
          </ActionButton>
        </div>
      </div>
    );
  }

  const position = { current: step, total: STEPS };

  if (predicting) {
    const glass = glassAtEnd(chain);
    return frame(
      <div>
        <PredictionStep
          key="spa"
          setup={
            <div className="space-y-3">
              <p className="text-sm text-warm-700">{prediction.setup}</p>
              {wide && (
                <BeakerView liquid="blagraen" solid="al-kopar" label={GLASS_NOW} caption="Núna" />
              )}
            </div>
          }
          question={prediction.question}
          options={prediction.options}
          outcome={prediction.outcome}
          explanation={prediction.explanation}
          onDone={() => setPredicted(true)}
        >
          <BeakerView
            liquid={glass.liquid}
            solid={glass.solid}
            label={glass.label}
            // Beside the glass as it is now, on a laptop, the two are told apart.
            caption={wide ? 'Í næstu kennslustund' : undefined}
          />
        </PredictionStep>
      </div>,
      position
    );
  }

  // The panel prints the verdict itself; this is the reason under it. A first
  // wrong try says what to look at, never the answer.
  const reason = item.options
    ? picked
      ? choiceReason(item, picked, run.showAnswer)
      : ''
    : run.isRight || run.showAnswer
      ? answerText(chain, item)
      : (verdict?.hint ?? '');

  const feedback = answered && (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      <FeedbackPanel
        feedback={{ isCorrect: run.isRight, explanation: reason }}
        config={{ showExplanation: true }}
      />
    </div>
  );

  const actions = (
    <PracticeActions
      run={run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      canCheck={canCheck}
      checkRef={checkRef}
      nextRef={nextRef}
    />
  );

  const resolved = (where: number) =>
    index > where || (index === where && answered && (run.isRight || run.showAnswer));

  // The Mæliblað: the worksheet's table, a column for each substance. A mass
  // is written down as it is weighed and the rest as the student works it out.
  const weighed: Record<Species, boolean> = {
    salt: labDone >= 1,
    al: labDone >= 3,
    alcl3: true,
    cu: true,
  };
  const isReactant = (species: Species) => (REACTANTS as Species[]).includes(species);
  const cell = (row: RecordRow, species: Species): string | null => {
    const reactant = isReactant(species);
    switch (row) {
      case 'mass':
        if (!reactant) return '0';
        return weighed[species] ? chain.mass[species as 'al' | 'salt'].text : null;
      case 'molar':
        return species === 'al' || species === 'cu' || resolved(AT.molarMass)
          ? molarMass(species).text
          : null;
      case 'start':
        if (!reactant) return '0';
        return resolved(AT.startMoles) ? chain.start[species as 'al' | 'salt'].text : null;
      case 'change':
        return resolved(reactant ? AT.used : AT.formed)
          ? `${reactant ? '−' : '+'}${chain.change[species].text}`
          : null;
      case 'end':
        return resolved(AT.left) ? chain.end[species].text : null;
      default:
        return resolved(AT.endMasses) ? chain.endMass[species].text : null;
    }
  };
  const recordRows: LabRecordRow[] = RECORD_ROWS.map((row) => ({
    key: row.key,
    label: row.label,
    current: ROW_OF[item.type] === row.key,
    cells: Object.fromEntries(SPECIES.map((species) => [species, cell(row.key, species)])),
  }));
  const record = (
    <div className="space-y-1">
      <LabRecord
        dense
        rowHeading={`Hópur ${group.id}`}
        columns={SPECIES.map((species) => ({
          key: species,
          // The coefficients stand over the columns once the equation is the student's.
          label:
            resolved(AT.equation) && COEFFICIENTS[species] !== 1
              ? `${COEFFICIENTS[species]}${formulaOf(species)}`
              : formulaOf(species),
        }))}
        rows={recordRows}
      />
      {/* The column is headed as the equation writes the salt; the balance met it with its water. */}
      {weighed.salt && (
        <p className="px-1 text-xs text-warm-600" data-record-note>
          Saltið var vigtað sem {WEIGHED_SALT.formula}. Massi og mólmassi í dálki{' '}
          {formulaOf('salt')} eru því með kristalvatninu.
        </p>
      )}
    </div>
  );

  // What stands beside the question: the tools while the lab is done, and
  // otherwise the lines of the Mæliblað the answer is worked out from.
  const fromRecord = (columns: string[], rows: { label: string; cells: string[] }[]) => (
    <DataTable caption="Af mæliblaðinu" rowHeading="Efni" columns={columns} rows={rows} />
  );
  const apparatus = (): ReactNode => {
    switch (item.type) {
      case 'equation':
        return <AtomTable counts={atomCounts(coefficients)} />;
      case 'observe':
        if (!inLab) {
          // The weighing is done and on the Mæliblað: the balance makes way.
          return <BeakerView liquid="blagraen" solid="al-kopar" label={GLASS_NOW} />;
        }
        return (
          <Tools>
            <BalanceView
              shown={labDone === 1 ? group.salt : labDone === 3 ? group.al : null}
              onPan={labDone === 1 ? 'powder' : labDone === 3 ? 'metal' : 'none'}
            />
            <BeakerView
              liquid={labDone >= 2 ? 'blagraen' : 'tomt'}
              solid="ekkert"
              label={labDone >= 2 ? 'Bikarglas með blágrænni lausn.' : 'Tómt bikarglas.'}
            />
          </Tools>
        );
      case 'molarMass':
        return (
          <DataTable
            caption="Atómmassar"
            rowHeading="Frumefni"
            columns={['g/mól']}
            rows={MASS_ELEMENTS.map((element) => ({
              label: element,
              cells: [atomicMass(element).text],
            }))}
          />
        );
      case 'startMoles':
        return fromRecord(
          ['Massi (g)', 'Mólmassi (g/mól)'],
          REACTANTS.map((species) => ({
            label: weighedFormulaOf(species),
            cells: [chain.mass[species].text, molarMass(species).text],
          }))
        );
      case 'limiting':
      case 'used':
        return fromRecord(
          ['Í byrjun (mól)', 'Stuðull'],
          REACTANTS.map((species) => ({
            label: formulaOf(species),
            cells: [chain.start[species].text, String(COEFFICIENTS[species])],
          }))
        );
      case 'formed':
        return fromRecord(
          ['Breyting (mól)'],
          REACTANTS.map((species) => ({
            label: formulaOf(species),
            cells: [`−${chain.change[species].text}`],
          }))
        );
      case 'left':
        return fromRecord(
          ['Í byrjun (mól)', 'Breyting (mól)'],
          [
            {
              label: formulaOf(chain.excess),
              cells: [chain.start[chain.excess].text, `−${chain.change[chain.excess].text}`],
            },
          ]
        );
      default:
        return fromRecord(
          ['Mól í lokin (mól)', 'Mólmassi (g/mól)'],
          ([...PRODUCTS, chain.excess] as Species[]).map((species) => ({
            label: weighedFormulaOf(species),
            cells: [chain.end[species].text, molarMass(species).text],
          }))
        );
    }
  };

  const act = () => setLabDone((n) => Math.min(n + 1, LAB_STEPS.length));

  const controls = (
    <div ref={controlRef} tabIndex={-1} className="space-y-3 outline-none phone:space-y-2">
      {item.type === 'equation' && (
        <EquationBuilder value={coefficients} onChange={setCoefficients} disabled={answered} />
      )}
      {inLab && (
        <LabAction armKey={labDone} onClick={act}>
          {LAB_ACTIONS[LAB_STEPS[labDone]]}
        </LabAction>
      )}
      {item.type === 'observe' && (
        <p role="status" className="text-sm text-warm-700" data-lab-status>
          {labStatus(group, labDone)}
        </p>
      )}
      {!inLab && item.options && (
        <ChoiceList
          options={item.options}
          selected={picked}
          onSelect={setPicked}
          disabled={answered}
          label="Svarmöguleikar"
        />
      )}
      {fields.map((field) => (
        <LabField
          key={field.key}
          label={field.label}
          unit={field.unit}
          prefix={field.prefix}
          value={typed[field.key] ?? ''}
          onChange={(value) => {
            setTyped((was) => ({ ...was, [field.key]: value }));
            setAsking(null);
          }}
          onEnter={check}
          disabled={answered}
        />
      ))}
      {asking !== null && !answered && <EntryAlert text={asking} />}
    </div>
  );

  return frame(
    <LabBench
      task={
        <div ref={promptRef}>
          <p className="font-semibold text-warm-800">{item.prompt}</p>
          {item.note && <p className="mt-1 text-sm text-warm-600">{item.note}</p>}
        </div>
      }
      apparatus={apparatus()}
      apparatusLabel={item.type === 'observe' ? 'Tækin' : 'Gögn'}
      controls={controls}
      feedback={feedback}
      actions={actions}
      record={record}
    />,
    position
  );
}
