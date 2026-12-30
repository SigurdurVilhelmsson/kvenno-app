import { type ReactNode } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  SectionBar,
  Segments,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import {
  ACID_CHOICES,
  BLODRUR_TITLE,
  ENOUGH,
  FLASKS,
  FLASK_C,
  FLASK_PAGE,
  FLASK_PREDICTION,
  GRAM_PREDICTION,
  MOLECULE_PREDICTION,
  MOST_RUNS,
  RUN_CHOICES,
  STRIP_CHOICES,
  TABLE_PAGE,
  TABLE_REACTION,
  WATER,
  WATER_START,
  flaskLine,
  isC,
  larger,
  tableAfter,
  tableLine,
  waterEnd,
  waterMade,
  type BalloonPrediction,
  type Flask,
} from '../data/blodrur';
import {
  AcidKey,
  BalloonFlask,
  ChangeTable,
  MassBars,
  MoleculeKey,
  MoleculeRows,
  type MoleculeRow,
} from './BlodrurViews';

/**
 * Þrjár blöðrur: a reaction stops when one reactant runs out, met before part 1 states the rule.
 * Three predictions and two pages to try things on; nothing is counted, so it ends `Lokið`.
 */

const STATUS = 'mt-2 text-center text-sm font-semibold text-warm-800';

function Found({ sentences }: { sentences: readonly string[] }) {
  return sentences.map((sentence, place) => (
    <p key={sentence} className={place > 0 ? 'mt-1' : 'font-semibold'}>
      <Unbroken text={sentence} />
    </p>
  ));
}

/** The student's own flask beside C, with two settings to change. */
function FlaskPage({ onDone }: { onDone: () => void }) {
  const [flask, setFlask] = useKept<Flask>('FlaskPage.flask', {
    strips: FLASK_C.strips,
    acidMl: FLASK_C.acidMl,
  });
  /** Every setting tried but the one it opens on, which is C itself. */
  const [tried, setTried] = useKept<string[]>('FlaskPage.tried', []);
  const [reached, setReached] = useKept('FlaskPage.reached', false);
  const found = reached && tried.length >= ENOUGH;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const change = (next: Flask) => {
    const key = `${next.strips}/${next.acidMl}`;
    setFlask(next);
    if (!isC(next) && !tried.includes(key)) setTried([...tried, key]);
    if (larger(next)) setReached(true);
  };

  return (
    <ExplorePage
      heading={FLASK_PAGE.heading}
      body={FLASK_PAGE.body}
      view={
        <div ref={viewRef}>
          <div className="mx-auto grid max-w-sm grid-cols-2 gap-4 phone:max-w-[17rem]">
            <BalloonFlask name="C" flask={FLASK_C} run />
            <BalloonFlask name="Þín flaska" flask={flask} run />
          </div>
          <AcidKey />
          <div className="mt-2 space-y-2">
            <Segments
              label="Bútar"
              options={STRIP_CHOICES.map((value) => ({ value, text: value }))}
              columns={4}
              value={flask.strips}
              onChoose={(strips) => change({ ...flask, strips })}
            />
            <Segments
              label="Sýra (mL)"
              options={ACID_CHOICES.map((value) => ({ value, text: value }))}
              columns={3}
              value={flask.acidMl}
              onChoose={(acidMl) => change({ ...flask, acidMl })}
            />
          </div>
        </div>
      }
    >
      <p role="status" className={STATUS} data-flask-line>
        {flaskLine(flask, tried.length, reached)}
      </p>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Found sentences={FLASK_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** The rows of molecules after the reaction has run `runs` times, or been asked to. */
function tableRows(runs: number): MoleculeRow[] {
  const { reactant1, reactant2, products } = TABLE_REACTION;
  const colors = [reactant1.color, reactant2.color, products[0].color];
  return tableAfter(runs).map(({ formula, coeff, before, change, after }, place) => {
    const color = colors[place];
    if (change > 0) {
      const there = coeff * Math.min(runs, MOST_RUNS);
      return { formula, color, used: 0, there, missing: after - there };
    }
    return {
      formula,
      color,
      used: Math.min(before, -change),
      there: Math.max(after, 0),
      missing: Math.max(-after, 0),
    };
  });
}

const rowsLabel = (rows: readonly MoleculeRow[]) =>
  `Sameindir: ${rows.map(({ formula, there }) => `${there} ${formula}`).join(', ')}.`;

function TablePage({ onDone }: { onDone: () => void }) {
  const [runs, setRuns] = useKept('TablePage.runs', 0);
  /** Found once is found: trying another number does not take the way on away again. */
  const [found, setFound] = useKept('TablePage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const rows = tableRows(runs);

  return (
    <ExplorePage
      heading={TABLE_PAGE.heading}
      body={TABLE_PAGE.body}
      view={
        <div ref={viewRef}>
          <MoleculeRows rows={rows} label={rowsLabel(rows)} />
          <MoleculeKey missing />
          <div className="mt-2">
            <Segments
              label="Fjöldi skipta"
              options={RUN_CHOICES.map((value) => ({ value, text: value }))}
              columns={4}
              value={runs}
              onChoose={(value) => {
                setRuns(value);
                if (value === MOST_RUNS) setFound(true);
              }}
            />
          </div>
        </div>
      }
    >
      <ChangeTable columns={tableAfter(runs)} />
      <p role="status" className={STATUS} data-table-line>
        <Unbroken text={tableLine(runs)} />
      </p>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Found sentences={TABLE_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** 6 H₂ and 4 O₂, and what has become of them once the student has said which runs out. */
function waterRows(revealed: boolean): MoleculeRow[] {
  const { reactant1, reactant2, products } = WATER;
  const used = revealed ? [waterEnd.r1Used, waterEnd.r2Used] : [0, 0];
  return [
    { ...reactant1, used: used[0], there: WATER_START.r1 - used[0] },
    { ...reactant2, used: used[1], there: WATER_START.r2 - used[1] },
    { ...products[0], used: 0, there: revealed ? waterMade : 0 },
  ];
}

function PredictionPicture({
  id,
  revealed,
}: {
  id: BalloonPrediction['id'];
  revealed: boolean;
}): ReactNode {
  switch (id) {
    case 'blodrur':
      return (
        <>
          <div className="mx-auto grid max-w-md grid-cols-3 gap-2 phone:max-w-[18rem]">
            {FLASKS.map(({ id: name, ...flask }) => (
              <BalloonFlask key={name} name={name} flask={flask} run={revealed} top={19} />
            ))}
          </div>
          {revealed && <AcidKey />}
        </>
      );
    case 'sameindir': {
      const rows = waterRows(revealed);
      return (
        <>
          <MoleculeRows rows={rows} label={rowsLabel(rows)} />
          {revealed && <MoleculeKey />}
        </>
      );
    }
    case 'gromm':
      return <MassBars run={revealed} />;
  }
}

/** The pages in the order they are met. */
const PAGES = [FLASK_PREDICTION, FlaskPage, MOLECULE_PREDICTION, TablePage, GRAM_PREDICTION];

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function BlodrurScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('BlodrurScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => (index + 1 === PAGES.length ? onComplete() : setIndex((n) => n + 1));
  const Page = PAGES[index];

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={BLODRUR_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: PAGES.length }}
      />
      <div ref={pageRef}>
        {typeof Page === 'function' ? (
          <Page onDone={next} />
        ) : (
          <PredictionStep
            key={Page.id}
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700 phone:mb-1">
                  <Unbroken text={Page.setup} />
                </p>
                <PredictionPicture id={Page.id} revealed={revealed} />
              </>
            )}
            question={Page.question}
            options={[...Page.options]}
            outcome={Page.outcome}
            explanation={Page.explanation.map((sentence, place) => (
              <p key={sentence} className={place > 0 ? 'mt-1' : ''}>
                <Unbroken text={sentence} />
              </p>
            ))}
            onDone={next}
          >
            {null}
          </PredictionStep>
        )}
      </div>
    </div>
  );
}
