import { type ReactNode } from 'react';

import { PredictionStep } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { CLASS_IDS, CLASSES, FLOKKAR_ITEMS, FLOKKAR_TITLE, LAYER } from '../data/flokkar';
import { BilayerView, FAT, Key, LipoproteinView, PROTEIN, TAIL, WATER_HEAD } from './pictures';
import { CLASS_PICTURES, taskOf } from './tasks';

const TASKS = FLOKKAR_ITEMS.map(taskOf);

/** Flokkar fituefna: four classes told apart, membranes, and how cholesterol travels. */
export function FlokkarScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={FLOKKAR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useKept('Opening.page', 0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  return (
    <div ref={topRef}>
      {page === 0 ? (
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">{LAYER.setup}</p>
              <div className="mt-2 space-y-1">
                <BilayerView asked={!revealed} />
                <Key
                  items={[
                    [WATER_HEAD, 'haus'],
                    [TAIL, 'hali'],
                  ]}
                />
              </div>
            </>
          )}
          question={LAYER.question}
          options={LAYER.options}
          outcome={LAYER.outcome}
          explanation={LAYER.explanation}
          onDone={() => setPage(1)}
        >
          {null}
        </PredictionStep>
      ) : (
        <Teaching onStart={onDone} />
      )}
    </div>
  );
}

const DRAWN: Record<(typeof CLASS_IDS)[number], ReactNode> = {
  vax: CLASS_PICTURES.hvalvax,
  fita: CLASS_PICTURES.fita,
  fosfolipid: CLASS_PICTURES.lesitin,
  steri: CLASS_PICTURES.testosteron,
};

function Teaching({ onStart }: { onStart: () => void }) {
  const card = (id: (typeof CLASS_IDS)[number]) => (
    <div
      key={id}
      className="rounded-lg border border-warm-200 p-3 text-sm lg:grid lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-3 phone:p-2"
    >
      <div>{DRAWN[id]}</div>
      <div className="mt-1 lg:mt-0">
        <p className="font-bold text-warm-800">{CLASSES[id].name}</p>
        <p className="text-warm-700">{CLASSES[id].words}</p>
      </div>
    </div>
  );
  return (
    <TeachingPage
      heading="Fjórir flokkar"
      onStart={onStart}
      words={
        <>
          <p>
            Fituefni eiga það sameiginlegt að leysast illa í vatni en vel í óskautuðum leysum. Að
            öðru leyti eru þau ólík.
          </p>
          {CLASS_IDS.slice(0, 3).map(card)}
        </>
      }
      beside={
        <>
          {card('steri')}
          <div className="rounded-lg border border-warm-200 p-3 text-sm phone:p-2" data-blood>
            <div className="flex items-center gap-3">
              <LipoproteinView />
              <div className="min-w-0">
                <p className="font-bold text-warm-800">Kólesteról í blóði</p>
                <p className="text-warm-700">
                  Kólesteról er steri og leysist ekki í blóðinu. Það ferðast inni í ögnum sem heita
                  lípóprótein.
                </p>
              </div>
            </div>
            <div className="mt-2">
              <Key
                items={[
                  [WATER_HEAD, 'fosfólípíð'],
                  [PROTEIN, 'prótein'],
                  [FAT, 'fita og kólesteról'],
                ]}
              />
            </div>
            <p className="mt-2 text-warm-700">
              <strong>LDL</strong> flytur kólesteról frá lifrinni til frumna, sem nota það í himnur
              og hormón. Ef of mikið er af LDL sest kólesteról í æðaveggi. <strong>HDL</strong>{' '}
              flytur kólesteról frá vefjum til lifrar, sem losar líkamann við það.
            </p>
          </div>
        </>
      }
    />
  );
}
