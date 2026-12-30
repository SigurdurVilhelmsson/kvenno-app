import { useId } from 'react';

import {
  ActionButton,
  ItemPractice,
  type ItemControls,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useArmedAfter } from '@shared/utils';

import {
  EXPLAIN,
  LETTER,
  LETTERED,
  LINURIT_ITEMS,
  LINURIT_TITLE,
  type LineId,
} from '../data/linurit';
import { isPlot, type Points } from '../items';
import { Plot } from './Plot';
import { ZeffGraph } from './ZeffGraph';

const upTo = (z: number) => Array.from({ length: z - 2 }, (_, i) => i + 3);

const ALL: readonly LineId[] = ['valence', 'first', 'slater', 'simple'];

/** The graph as it stands on a test: four lines with letters and no names. */
function LetteredGraph() {
  const letter = (id: LineId) => LETTER[id];
  return (
    <ZeffGraph
      lines={ALL.map((id) => ({ id }))}
      names="letters"
      max={18}
      height={260}
      label={`Línurit yfir virka kjarnhleðslu frá Li til Ar, fjórar línur. Lína ${letter('first')} hækkar jafnt og þétt upp í rúmlega 17. Línur ${letter('valence')}, ${letter('slater')} og ${letter('simple')} hækka frá Li til Ne, falla við Na og hækka aftur til Ar. Lína ${letter('simple')} er 8 við Ne og við Ar. Línur ${letter('valence')} og ${letter('slater')} enda báðar við tæplega 7. Lína ${letter('slater')} er bein innan hvorrar lotu, en lína ${letter('valence')} ekki alveg.`}
    />
  );
}

const PICTURES: ItemPictures = {
  'hvar-na': (out) => (
    <ZeffGraph
      lines={[{ id: 'simple', over: upTo(out ? 11 : 10) }]}
      label={
        out
          ? 'Línan hækkar um einn í hverju skrefi, frá 1 við Li í 8 við Ne og fellur í 1 við Na.'
          : 'Línan hækkar um einn í hverju skrefi, frá 1 við Li í 8 við Ne.'
      }
    />
  ),
  halli: () => (
    <ZeffGraph
      lines={[
        { id: 'simple', over: upTo(10) },
        { id: 'slater', over: upTo(10) },
      ]}
      names="key"
      label="Tvær línur frá Li til Ne. Einfalda aðferðin fer úr 1 í 8 og regla Slaters úr 1,3 í 5,85."
    />
  ),
  ...Object.fromEntries([...LETTERED].map((id) => [id, () => <LetteredGraph />])),
};

const CONTROLS: ItemControls = Object.fromEntries(
  LINURIT_ITEMS.filter(isPlot).map((item) => [
    item.id,
    (props) => <Plot {...props} entry={props.entry as Points} item={item} />,
  ])
);

/** 3. Línurit frá Li til Ar: placed by the student, read without names, and put into words. */
export function LinuritScreen(props: SectionProps) {
  return (
    <ItemPractice
      {...props}
      title={LINURIT_TITLE}
      items={LINURIT_ITEMS}
      pictures={PICTURES}
      controls={CONTROLS}
      closing={(onDone) => <ExplainPage onDone={onDone} />}
    />
  );
}

function ExplainPage({ onDone }: { onDone: () => void }) {
  const armed = useArmedAfter(400, true);
  return (
    <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-6">
        <div>
          <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{EXPLAIN.heading}</h2>
          <p className="mb-3 mt-1 text-warm-700 phone:text-sm">{EXPLAIN.lead}</p>
          <LetteredGraph />
          <p className="mt-2 text-sm text-warm-600">{EXPLAIN.note}</p>
        </div>
        <div className="mt-4 space-y-4 lg:mt-0">
          {EXPLAIN.questions.map((q) => (
            <OwnWords key={q.id} name={q.id} question={q.question} model={q.model} />
          ))}
        </div>
      </div>
      <div className="mx-auto mt-4 flex max-w-2xl">
        <ActionButton onClick={armed(onDone)}>Sjá niðurstöður</ActionButton>
      </div>
    </div>
  );
}

function OwnWords({ name, question, model }: { name: string; question: string; model: string }) {
  const id = useId();
  const [open, setOpen] = useKept(`OwnWords.${name}.open`, false);
  const [words, setWords] = useKept(`OwnWords.${name}.words`, '');
  return (
    <div>
      <label htmlFor={id} className="block font-semibold text-warm-800 phone:text-sm">
        {question}
      </label>
      <textarea
        id={id}
        rows={2}
        value={words}
        onChange={(event) => setWords(event.target.value)}
        className="mt-1 w-full rounded-xl border-2 border-warm-300 bg-white px-3 py-2 text-base text-warm-900 focus:border-kvenno-orange focus:outline-none"
      />
      {open ? (
        <p
          className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
          role="status"
          data-model
        >
          {model}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-11 rounded-lg border border-warm-400 bg-white px-3 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-100"
        >
          {EXPLAIN.open}
        </button>
      )}
    </div>
  );
}
