import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  type SectionProps,
} from '@shared/components/Sections';

import { ALPHA_LINOLENIC, OLEIC, PALMITIC } from '../data/acids';
import { FITUSYRUR_ITEMS, FITUSYRUR_TITLE } from '../data/fitusyrur';
import { AcidView } from './ChainView';
import { taskOf } from './tasks';

const TASKS = FITUSYRUR_ITEMS.map(taskOf);

/** Fitusýrur: reading an acid from its drawing, and what the drawing says of how it melts. */
export function FitusyrurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={FITUSYRUR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const KINDS = [
  { acid: PALMITIC, name: 'Mettuð', words: 'Ekkert tvítengi á milli kolefna. Keðjan er bein.' },
  { acid: OLEIC, name: 'Einómettuð', words: 'Eitt tvítengi, oftast cis.' },
  { acid: ALPHA_LINOLENIC, name: 'Fjölómettuð', words: 'Tvö tvítengi eða fleiri.' },
];

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Löng keðja með COOH á endanum"
      onStart={onStart}
      words={
        <>
          <p>
            Fitusýra er karboxýlsýra með langri, ógreinóttri keðju. Kolefnin eru oftast 12 til 20 og
            fjöldi þeirra er slétt tala. Hvert horn á línunni er kolefni og CH₃-endinn líka.
          </p>
          <div>
            <p>
              Ómettuð fitusýra fær <strong>ómega-tölu</strong>. Talið er frá CH₃-endanum að fyrsta
              tvítenginu. Hér er það á þriðja kolefni, svo að þetta er ómega-3 fitusýra.
            </p>
            <div className="mt-2">
              <AcidView acid={ALPHA_LINOLENIC} numbered />
            </div>
          </div>
          <InfoBox kind="remember">
            Kolefnið í COOH telst með þegar kolefnin eru talin, en C=O telst ekki með tvítengjunum í
            keðjunni.
          </InfoBox>
        </>
      }
      beside={KINDS.map(({ acid, name, words }) => (
        <div key={acid.id} className="rounded-lg border border-warm-200 p-3 text-sm phone:p-2">
          <AcidView acid={acid} />
          <p className="mt-1 font-bold text-warm-800">{name}</p>
          <p className="text-warm-700">{words}</p>
        </div>
      ))}
    />
  );
}
