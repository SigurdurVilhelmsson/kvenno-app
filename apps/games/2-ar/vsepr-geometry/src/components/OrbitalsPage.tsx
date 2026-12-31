import { ActionButton, ExtraMark, InfoBox, SectionBar, Segments } from '@shared/components';
import { useKept } from '@shared/hooks';

import { hybridOf, HYBRIDS } from '../data/hybrids';
import { EXAMPLE_NONPOLAR, EXAMPLE_POLAR } from '../data/part3';
import { ARROW_RULE, BOND_MOMENT, RULE } from '../data/skautun';
import { ArrowLegend, SummedMolecule } from './DipoleViews';
import { HybridPicture, OverlapPictures } from './HybridPicture';

const CARD = 'mb-6 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:mb-3 phone:p-3';
const HEADING = 'mb-2 text-2xl font-bold text-warm-800 phone:text-xl';
const TEXT = 'text-warm-700 phone:text-sm';

/** What each kind of bond is made of. */
export const BONDS: readonly { name: string; made: string }[] = [
  { name: 'Eintengi', made: '1 σ-tengi' },
  { name: 'Tvítengi', made: '1 σ-tengi og 1 π-tengi' },
  { name: 'Þrítengi', made: '1 σ-tengi og 2 π-tengi' },
];

interface OrbitalsPageProps {
  title: string;
  /**
   * Which of the three sections stand on the page. `all` is the whole part, for EFNA3LÍ05. In
   * EFNA2EH05 the part opens on `polarity`, and its Ítarefni on `orbitals`, which is marked.
   */
  shows?: 'all' | 'polarity' | 'orbitals';
  onBack: () => void;
  onStart: () => void;
}

/**
 * The page part 3 opens on, in the order its questions come: how the orbitals of an atom
 * blend, what σ and π bonds are, and how bond moments add up to a polar molecule or cancel.
 */
export function OrbitalsPage({ title, shows = 'all', onBack, onStart }: OrbitalsPageProps) {
  const [regions, setRegions] = useKept<number>('OrbitalsPage.regions', 2);

  const mark = shows === 'orbitals' && <ExtraMark afterWords className="ml-2 align-middle" />;

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={title} onBack={onBack} />

      {shows !== 'polarity' && (
        <>
          <section className={CARD}>
            <h2 className={HEADING}>Svigrúmablöndun{mark}</h2>
            <div className={`space-y-3 ${TEXT}`}>
              <p>
                Svigrúm er svæðið í atómi þar sem líklegast er að finna rafeind. Tengi myndast þegar
                svigrúm tveggja atóma skarast. s- og p-svigrúm atóms vísa samt ekki í sömu áttir og
                tengin í sameindinni. Það er skýrt með <strong>svigrúmablöndun</strong>: svigrúmin
                blandast og úr þeim verða jafnmörg <strong>blendingssvigrúm</strong>, eitt fyrir
                hvert svæði rafeindaþéttleika.
              </p>
              <p>Veldu fjölda svæða og sjáðu hvaða svigrúm blandast.</p>
            </div>
            <div className="mx-auto my-3 max-w-md">
              <Segments
                label="Svæði rafeindaþéttleika á atóminu"
                options={HYBRIDS.map((hybrid) => ({
                  value: hybrid.regions as number,
                  text: hybrid.regions,
                }))}
                value={regions}
                onChoose={setRegions}
                stacked
              />
            </div>
            <div className="rounded-xl border border-warm-200 p-3 sm:min-h-56 sm:content-center phone:p-2">
              <HybridPicture hybrid={hybridOf(regions)} />
            </div>
            <p className="mt-2 text-center text-xs text-warm-600">
              Rauði punkturinn er kjarni atómsins. Hvert blátt p-svigrúm hefur tvo flipa, en hver
              fjólublár flipi er eitt blendingssvigrúm.
            </p>
            <InfoBox kind="watch" className="mt-3">
              Nafnið segir hvaða svigrúm blönduðust. Í sp² eru það eitt s-svigrúm og tvö p-svigrúm.
              Talan uppi er fjöldi svigrúma, ekki rafeinda.
            </InfoBox>
          </section>

          <section className={CARD}>
            <h2 className={HEADING}>σ-tengi og π-tengi{mark}</h2>
            <p className={`mb-3 ${TEXT}`}>
              Svigrúm tveggja atóma geta skarast á tvo vegu. Línan milli kjarnanna heitir{' '}
              <strong>tengiás</strong>.
            </p>
            <OverlapPictures />
            <dl className="mt-3 divide-y divide-warm-200 rounded-lg border border-warm-200 px-3 text-sm">
              {BONDS.map(({ name, made }) => (
                <div key={name} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-warm-600">{name}</dt>
                  <dd className="font-bold text-warm-800">{made}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
      {shows !== 'orbitals' && (
        <section className={CARD}>
          <h2 className={HEADING}>Skautuð sameind</h2>
          <div className={`mb-3 space-y-3 ${TEXT}`}>
            <p>
              {BOND_MOMENT} {ARROW_RULE}
            </p>
            <p>
              <strong>Tvískautsvægi</strong> sameindar er summa tvískautsvægja tengjanna. Örvarnar
              eru lagðar saman með því að raða þeim hverri á eftir annarri. Endi þær þar sem þær
              byrjuðu er summan núll.{' '}
            </p>{' '}
            <p> {RULE}</p>
          </div>
          <div className="grid gap-2 lg:grid-cols-2">
            <SummedMolecule molecule={EXAMPLE_NONPOLAR} framed narrow />
            <SummedMolecule molecule={EXAMPLE_POLAR} framed narrow />
          </div>
          <div className="mt-2">
            <ArrowLegend sum />{' '}
            <p className="mt-1 text-xs text-warm-600">Ótengd pör eru aðeins sýnd á miðatóminu.</p>
          </div>
        </section>
      )}

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onStart}>Byrja</ActionButton>
      </div>
    </div>
  );
}
