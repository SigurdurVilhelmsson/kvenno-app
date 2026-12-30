import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';

import { AMINO_ITEMS, AMINO_TITLE } from '../data/amino';
import { capital, CLASSES, GLU, LYS, THR, VAL } from '../data/aminos';
import type { Amino } from '../engine/amino';
import { aminoInWords, PeptideView } from './PeptideView';
import { AsFischer, taskOf } from './tasks';

const TASKS = AMINO_ITEMS.map(taskOf);

/** Amínósýrur: one backbone, and the side chain that says how each of them behaves. */
export function AminoScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={AMINO_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const card = (amino: Amino) => {
  const { name, words } = CLASSES[amino.class];
  return (
    <div
      key={amino.id}
      className="flex flex-col rounded-lg border border-warm-200 p-2 text-center text-sm"
    >
      <div className="flex grow flex-col justify-end">
        <PeptideView
          peptide={[amino]}
          tinted
          label={`${capital(amino.name)}. ${aminoInWords(amino)}`}
        />
        <p className="text-xs text-warm-600">{amino.name}</p>
      </div>
      <p className="mt-1 font-bold text-warm-800">{name}</p>
      <p className="text-warm-700">{words}</p>
    </div>
  );
};

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Sami stofn, ólíkar hliðarkeðjur"
      onStart={onStart}
      words={
        <>
          <p>
            Í amínósýru eru amínhópur og karboxýlhópur, öðru nafni sýruhópur, á sama kolefni. Á því
            kolefni eru líka H og <strong>hliðarkeðja</strong>. Prótein eru gerð úr 20 amínósýrum og
            aðeins hliðarkeðjan er ólík.
          </p>
          <p>
            Við pH 7 hefur karboxýlhópurinn misst H⁺ og amínhópurinn tekið við H⁺. Sameindin ber því
            bæði mínus og plús.
          </p>
          <div className="flex items-center gap-3 rounded-lg border border-warm-200 p-2 text-sm">
            <div className="shrink-0 text-center">
              <AsFischer option={{ name: 'L-alanín', side: 'CH₃', amine: 'left' }} out />
            </div>
            <p className="text-warm-700">
              Kolefnið í miðjunni er oftast hendnimiðja. Í próteinum er aðeins{' '}
              <strong>L-myndin</strong>: NH₂ er til vinstri í Fischer-teikningu þegar COOH er efst.
            </p>
          </div>
          <InfoBox kind="remember">
            Hliðarkeðjan ræður því hvort amínósýran laðast að vatni og hvort hún ber hleðslu. Þess
            vegna er amínósýrum skipt í fjóra flokka.
          </InfoBox>
        </>
      }
      beside={<div className="grid grid-cols-2 gap-2">{[VAL, THR, GLU, LYS].map(card)}</div>}
    />
  );
}
