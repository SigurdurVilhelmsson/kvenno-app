import { InfoBox, TaughtSection, Unbroken, type SectionProps } from '@shared/components';
import { stepsBetween, written } from '@shared/engine/nuclei';

import { EXAMPLE, RADIR_ITEMS, RADIR_TITLE } from '../data/radir';

const { from, to } = EXAMPLE;
const { alfa, beta } = stepsBetween(from, to)!;

/** 4. Geislasundrunarraðir: how many decays of each kind lie between two nuclei. */
export function RadirScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={RADIR_TITLE}
      heading="Teldu sundranirnar án þess að fylgja röðinni"
      items={RADIR_ITEMS}
      words={
        <>
          <p>
            Þungur kjarni nær sjaldan að beltinu í einu skrefi. Hann verður að nýjum óstöðugum
            kjarna, sá að þeim næsta, og svo áfram þar til kjarninn er stöðugur. Þetta heitir{' '}
            <strong>geislasundrunarröð</strong>.
          </p>
          <p>
            Kjarninn sem sundrast er <strong>móðurkjarnategundin</strong> og sá sem verður til er{' '}
            <strong>dótturkjarnategundin</strong>.
          </p>
          <InfoBox kind="remember">
            Byrjaðu á massatölunni. Hún lækkar um fjóra í hverri alfasundrun og breytist ekki við
            betasundrun.
          </InfoBox>
        </>
      }
      beside={
        <div className="rounded-lg bg-warm-50 p-3">
          <h3 className="font-semibold text-warm-800">
            <Unbroken text={`Frá {${written(from)}} til {${written(to)}}`} />
          </h3>
          <ol className="mt-2 space-y-1.5 text-sm text-warm-700">
            {[
              ['Massatalan lækkar', `{${from.a} − ${to.a} = ${from.a - to.a}}`],
              ['Alfasundranir', `{${from.a - to.a} / 4 = ${alfa}}`],
              ['Sætistalan eftir þær', `{${from.z} − ${alfa} · 2 = ${from.z - 2 * alfa}}`],
              ['Betasundranir', `{${to.z} − ${from.z - 2 * alfa} = ${beta}}`],
            ].map(([name, working]) => (
              <li key={name} className="rounded-lg bg-white px-3 py-2 phone:px-2 phone:py-1.5">
                <span className="block text-xs text-warm-600">{name}</span>
                <span className="font-semibold text-warm-900">
                  <Unbroken text={working} />
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-warm-700">
            Þessi röð er næstum horfin af jörðinni. Neptúníum-237 sundrast of hratt til að endast
            frá upphafi hennar.
          </p>
        </div>
      }
    />
  );
}
