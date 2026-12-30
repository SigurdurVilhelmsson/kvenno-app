import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  type SectionProps,
} from '@shared/components/Sections';

import { OLEIC, TRIOLEIN } from '../data/acids';
import { SAPA_TITLE, SOAP_ITEMS } from '../data/sapa';
import { AcidView, FatView } from './ChainView';
import { taskOf } from './tasks';

const TASKS = SOAP_ITEMS.map(taskOf);

/** Sápa: the amounts before the soap lab, and how the soap works after it. */
export function SapaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={SAPA_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Basi rýfur estertengin"
      onStart={onStart}
      words={
        <>
          <p>
            Sápa er búin til úr fitu og sterkum basa. OH⁻ ræðst á hvert estertengi og rýfur það.
            Glýserólið losnar og eftir verða þrjár fitusýrujónir. Salt þeirra með Na⁺ er sápan.
          </p>
          <p className="rounded-lg bg-warm-50 p-3 text-center font-semibold text-warm-800 phone:p-2">
            fita + 3 NaOH → glýseról + 3 sápa
          </p>
          <InfoBox kind="watch">
            <Words text="Fyrstu spurningarnar eru um skammtinn sem bekkurinn notar: {300 g} af olíu, {60 %} ólífuolía og {40 %} kókosolía. NaOH er ætandi. Það er leyst rólega upp í vatni og vatnið hitnar mikið." />
          </InfoBox>
        </>
      }
      beside={
        <>
          <figure className="rounded-lg border border-warm-200 p-3 phone:p-2">
            <FatView acids={TRIOLEIN} />
            <figcaption className="mt-1 text-center text-sm text-warm-700">
              Þríóleín, algengasta fitan í ólífuolíu
            </figcaption>
          </figure>
          <figure className="rounded-lg border border-warm-200 p-3 phone:p-2">
            <AcidView
              acid={OLEIC}
              salt
              label="Olíusýra sem hefur misst róteind: COO⁻ á öðrum endanum og Na⁺ við hlið þess."
            />
            <figcaption className="mt-1 text-center text-sm text-warm-700">
              Sápa: annar endinn ber hleðslu en hinn er löng keðja
            </figcaption>
          </figure>
        </>
      }
    />
  );
}
