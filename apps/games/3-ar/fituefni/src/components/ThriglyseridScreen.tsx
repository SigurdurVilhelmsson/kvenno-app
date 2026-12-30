import { InfoBox, PredictionStep } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { OLEIC, PALMITIC, TRANS_OLEIC } from '../data/acids';
import { FAT_ITEMS, THRIGLYSERID_TITLE, WATER } from '../data/thriglyserid';
import { FatView } from './ChainView';
import { AcidFigure, taskOf } from './tasks';

const TASKS = FAT_ITEMS.map(taskOf);

/** Þríglýseríð: a fat made, read, hardened with hydrogen, and what trans is. */
export function ThriglyseridScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={THRIGLYSERID_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const MADE = [PALMITIC, PALMITIC, PALMITIC] as const;

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useKept('Opening.page', 0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  return (
    <div ref={topRef}>
      {page === 0 ? (
        <PredictionStep
          setup={(revealed) => (
            <>
              <p className="text-sm text-warm-700">{WATER.setup}</p>
              <div className="mt-2" data-made={revealed}>
                <FatView
                  acids={MADE}
                  apart={!revealed}
                  label={
                    revealed
                      ? 'Glýseról og þrjár palmitínsýrur, tengdar með þremur estertengjum.'
                      : 'Glýseról með þremur OH-hópum og þrjár palmitínsýrur við hlið þess, ótengdar.'
                  }
                />
                <p className="mt-1 text-center text-sm font-semibold text-warm-800">
                  {revealed ? 'Fita og 3 H₂O' : 'Glýseról og þrjár fitusýrur'}
                </p>
              </div>
            </>
          )}
          question={WATER.question}
          options={WATER.options}
          outcome={WATER.outcome}
          explanation={WATER.explanation}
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

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Fita hert með vetni"
      onStart={onStart}
      words={
        <>
          <p>
            Jurtaolía er að mestu ómettuð og fljótandi. Hana má herða með vetni. Olían er hituð með
            nikkeli, sem er hvati, og H₂ bætist á tvítengin. Hvarfið heitir <strong>vetnun</strong>.
          </p>
          <p>
            Ef vetnunin er stöðvuð á miðri leið eru sum tvítengi enn til staðar, en hluti þeirra
            hefur snúist úr cis í trans. Þannig verður <strong>transfita</strong> til. Hún hækkar
            LDL-kólesteról í blóði meira en önnur fita.
          </p>
          <InfoBox kind="watch">
            Í fitu eru keðjurnar teiknaðar beinar svo að þær rekist ekki hver á aðra. Cis-tvítengi
            er þar lárétt og keðjan er neðan við það báðum megin.
          </InfoBox>
        </>
      }
      beside={[
        { acid: OLEIC, name: 'cis: báðir hlutar keðjunnar eru sömu megin við tvítengið' },
        { acid: TRANS_OLEIC, name: 'trans: hlutarnir eru hvor sínum megin við tvítengið' },
      ].map(({ acid, name }) => (
        <div key={acid.id} className="rounded-lg border border-warm-200 p-3 phone:p-2">
          <AcidFigure acid={acid} name={<span className="text-sm">{name}</span>} />
        </div>
      ))}
    />
  );
}
