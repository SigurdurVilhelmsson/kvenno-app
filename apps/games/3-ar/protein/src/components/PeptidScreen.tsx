import { InfoBox, PredictionStep } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { ALA, SER, written } from '../data/aminos';
import { PEPTID_ITEMS, PEPTID_TITLE, TWO } from '../data/peptid';
import type { Amino } from '../engine/amino';
import { aminoInWords, peptideInWords, PeptideView } from './PeptideView';
import { taskOf } from './tasks';

const TASKS = PEPTID_ITEMS.map(taskOf);

/** Peptíð: the bond between amino acids, the order they are read in, and what leaves. */
export function PeptidScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={PEPTID_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const BOTH = [
  [ALA, SER],
  [SER, ALA],
];

function Named({ peptide }: { peptide: readonly Amino[] }) {
  return (
    <figure className="flex min-w-0 flex-col justify-end">
      <PeptideView
        peptide={peptide}
        label={peptide.length > 1 ? peptideInWords(peptide) : aminoInWords(peptide[0])}
        tinted
      />
      <figcaption className="text-center text-sm font-semibold text-warm-800">
        {peptide.length > 1 ? written(peptide) : peptide[0].name}
      </figcaption>
    </figure>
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
              <p className="text-sm text-warm-700">{TWO.setup}</p>
              <div
                className={`mt-2 grid gap-x-3 gap-y-2 ${revealed ? 'sm:grid-cols-2 lg:grid-cols-1' : 'grid-cols-2'}`}
                data-both={revealed}
              >
                {(revealed ? BOTH : [[ALA], [SER]]).map((peptide) => (
                  <Named key={written(peptide)} peptide={peptide} />
                ))}
              </div>
            </>
          )}
          question={TWO.question}
          options={TWO.options}
          outcome={TWO.outcome}
          explanation={TWO.explanation}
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
      heading="Peptíðtengi"
      onStart={onStart}
      words={
        <>
          <p>
            Tengið á milli tveggja amínósýra heitir <strong>peptíðtengi</strong>. Það er á milli C í
            C=O og N og er sams konar og í amíði. Ein vatnssameind losnar fyrir hvert tengi.
          </p>
          <p>
            Á öðrum enda keðjunnar er frjáls amínhópur og á hinum frjáls karboxýlhópur. Peptíð er
            lesið frá <strong>amínendanum</strong> að <strong>sýruendanum</strong> og venjulega er
            amínendinn teiknaður til vinstri.
          </p>
          <InfoBox kind="remember">
            Tengin eru einu færri en amínósýrurnar. Keðja úr fleiri en um 50 amínósýrum er oftast
            kölluð prótein.
          </InfoBox>
        </>
      }
      beside={
        <div className="rounded-lg border border-warm-200 p-3 phone:p-2">
          <Named peptide={[ALA, SER]} />
          <p className="mt-2 text-sm text-warm-700">
            Stutta nafnið er skrifað með þremur stöfum fyrir hverja amínósýru. Ala er alanín og Ser
            er serín. Í þessu tvípeptíði er alanín með frjálsan amínhóp og serín með frjálsan
            karboxýlhóp.
          </p>
        </div>
      }
    />
  );
}
