import {
  ActionButton,
  EquationText,
  ExploreOnward,
  ExplorePage,
  InfoBox,
  SectionBar,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useArmedAfter, useScreenTop } from '@shared/utils';

import {
  ACID_EXAMPLE,
  ACID_REACTIONS,
  BASE_EXAMPLE,
  BASE_REACTIONS,
  type Medium,
} from '../data/heildarjofnur';
import {
  add,
  balanceHalf,
  ELECTRON,
  HYDROXIDE,
  isBalanced,
  neutralise,
  PROTON,
  times,
  WATER,
  write,
  type Equation,
} from '../engine/heildarjafna';
import { unfinished } from '../utils/heildarjafna-texti';
import { CountTable } from './CountTable';
import { HalfBox } from './HalfBox';
import { HeildarjafnaPractice, skeletonOf, type SectionProps } from './HeildarjafnaPractice';
import { Stepper, TermSteppers, type TermRow } from './TermSteppers';

/** The sections' names, on their menu cards, bars and results. */
export const HEILDAR_TITLE: Readonly<Record<Medium, string>> = {
  syra: 'Jöfnur í súrri lausn',
  basi: 'Jöfnur í basískri lausn',
};

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/**
 * Whole redox equations in acid or in base (book ch. 17, m68821): a page to try things on, where
 * the student finds what the method rests on, the book's worked example, and the practice.
 */
export function HeildarjafnaScreen({ medium, onComplete, onBack }: SectionProps) {
  const [page, setPage] = useKept<'kanna' | 'daemi' | 'aefing'>('HeildarjafnaScreen.page', 'kanna');
  const title = HEILDAR_TITLE[medium];
  const armed = useArmedAfter(400, page);
  useScreenTop(page, { anyWidth: true });

  if (page === 'aefing') {
    return (
      <div className={PAGE}>
        <HeildarjafnaPractice
          title={title}
          medium={medium}
          reactions={medium === 'syra' ? ACID_REACTIONS : BASE_REACTIONS}
          onComplete={onComplete}
          onBack={onBack}
        />
      </div>
    );
  }
  if (page === 'daemi') {
    return (
      <div className={PAGE}>
        <div className="mx-auto max-w-5xl">
          <SectionBar title={title} onBack={onBack} />
          {medium === 'syra' ? <AcidExample /> : <BaseExample />}
          <div className="mx-auto flex max-w-2xl">
            <ActionButton onClick={armed(() => setPage('aefing'))}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }
  const onNext = () => setPage('daemi');
  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-4xl">
        <SectionBar title={title} onBack={onBack} />
        {medium === 'syra' ? <TryAcid onNext={onNext} /> : <TryBase onNext={onNext} />}
      </div>
    </div>
  );
}

const TRY_ACID = { from: 'BrO₃⁻', to: 'Br⁻' };
const TRY_ROWS: readonly TermRow[] = [
  { left: TRY_ACID.from, right: TRY_ACID.to, least: 1 },
  ...[WATER, PROTON, ELECTRON].map((f): TermRow => ({ left: f, right: f, least: 0 })),
];

/** One half-reaction to balance by trying, with the count live. What it shows is the order. */
function TryAcid({ onNext }: { onNext: () => void }) {
  const [equation, setEquation] = useKept<Equation>('TryAcid.equation', {
    left: { [TRY_ACID.from]: 1 },
    right: { [TRY_ACID.to]: 1 },
  });
  const [found, setFound] = useKept('TryAcid.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const left = unfinished(equation);
  return (
    <ExplorePage
      heading={`Stilltu hálfhvarfið ${TRY_ACID.from} → ${TRY_ACID.to}`}
      body="Í súrri lausn er nóg af {H₂O} og {H⁺} og rafeindirnar koma úr hinu hálfhvarfinu. Bættu þeim við, hvorum megin sem er, þar til allt í töflunni stemmir."
      view={
        <div ref={viewRef}>
          <p
            className="mb-1 text-center font-semibold text-warm-900"
            aria-live="polite"
            data-written
          >
            <EquationText equation={write(equation)} />
          </p>
          <CountTable equation={equation} />
          <div className="mt-2">
            <TermSteppers
              rows={TRY_ROWS}
              value={equation}
              onChange={(next) => {
                setEquation(next);
                if (isBalanced(next) && !unfinished(next)) setFound(true);
              }}
            />
          </div>
        </div>
      }
    >
      {!found && left && (
        <p role="status" className="mt-3 text-sm text-warm-700">
          Allt stemmir, en það má stytta. Það sem stendur báðum megin við örina styttist út og deila
          má öllum tölunum með sömu tölu.
        </p>
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            <strong>H₂O</strong> stillir O en breytir líka fjölda H. <strong>H⁺</strong> stillir H
            en breytir hleðslunni. <strong>e⁻</strong> breytir engu nema hleðslunni.
          </p>
          <p className="mt-2">
            Þess vegna er röðin alltaf sú sama: fyrst O, svo H og síðast hleðslan.
          </p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const TRY_BASE = balanceHalf({ from: 'ClO⁻', to: 'Cl⁻' });
const PROTONS_THERE = TRY_BASE.left[PROTON];

/** A half balanced as in acid, and OH⁻ to add on both sides until no H⁺ is left. */
function TryBase({ onNext }: { onNext: () => void }) {
  const [added, setAdded] = useKept('TryBase.added', 0);
  const [found, setFound] = useKept('TryBase.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const hydroxide = { [HYDROXIDE]: added };
  const raw = add(TRY_BASE, { left: hydroxide, right: hydroxide });
  const { made, cancelled } = neutralise(raw);
  const rows: [string, Equation][] = [
    ['Eftir viðbótina', raw],
    ['H⁺ og OH⁻ verða saman að H₂O', made],
    ['Það sem stendur báðum megin stytt út', cancelled],
  ];
  return (
    <ExplorePage
      heading="Hvað verður um H⁺ í basískri lausn?"
      body="Hálfhvarfið er stillt eins og í súrri lausn, en í basískri lausn er nánast ekkert {H⁺}. Bættu jafnmörgum {OH⁻} við báðum megin þar til ekkert {H⁺} er eftir."
      view={
        <div ref={viewRef}>
          <ol className="space-y-2" aria-live="polite">
            {rows.map(([label, equation], i) => (
              <li
                key={label}
                className="rounded-lg border border-warm-200 bg-warm-50 p-3 text-center phone:p-2"
              >
                <span className="block text-xs text-warm-600">{label}</span>
                <span
                  className="font-semibold text-warm-900"
                  data-written={i === 2 ? '' : undefined}
                >
                  <EquationText equation={write(equation)} />
                </span>
              </li>
            ))}
          </ol>
          <div className="mx-auto mt-3 max-w-64">
            <Stepper
              name="OH⁻ báðum megin"
              text="OH⁻ báðum megin"
              value={added}
              least={0}
              onChange={(n) => {
                setAdded(n);
                if (n >= PROTONS_THERE) setFound(true);
              }}
            />
          </div>
        </div>
      }
    >
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            Nóg er að bæta við jafnmörgum <strong>OH⁻</strong> og <strong>H⁺</strong> eru í
            jöfnunni. Þau verða saman að vatni og vatn sem stendur báðum megin styttist út.
          </p>
          <p className="mt-2">Ef fleiri OH⁻ bætast við styttast þau bara út aftur.</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const card =
  'mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 lg:grid lg:grid-cols-2 lg:gap-x-6 phone:mb-3 phone:p-3';
const column = 'space-y-3 text-warm-700 phone:text-sm';

function Heading({ equation }: { equation: string }) {
  return (
    <h2 className="text-xl font-bold text-warm-800 phone:text-lg">
      Dæmi: <EquationText equation={equation} />
    </h2>
  );
}

const Written = ({ equation }: { equation: Equation }) => (
  <p className="mt-1 font-semibold text-warm-900">
    <EquationText equation={write(equation)} />
  </p>
);

function AcidExample() {
  const { solved } = ACID_EXAMPLE;
  return (
    <div className={card}>
      <div className={column}>
        <Heading equation={skeletonOf(ACID_EXAMPLE)} />
        <p>Skiptu hvarfinu í tvö hálfhvörf og stilltu hvort þeirra fyrir sig, alltaf í sömu röð.</p>
        <HalfBox half="oxun" heading="Oxunarhálfhvarf" equation={write(solved.oxidation)}>
          Atómin stemma strax, svo aðeins þarf að stilla hleðsluna.
        </HalfBox>
        <HalfBox half="afoxun" heading="Afoxunarhálfhvarf" equation={write(solved.reduction)}>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            <li>Cr: tvö vinstra megin, svo 2Cr³⁺ hægra megin.</li>
            <li>O: sjö vinstra megin, svo 7H₂O hægra megin.</li>
            <li>H: nú eru 14 hægra megin, svo 14H⁺ vinstra megin.</li>
            <li>Hleðslan er 12+ vinstra megin en 6+ hægra megin, svo 6e⁻ vinstra megin.</li>
          </ol>
        </HalfBox>
      </div>
      <div className={`${column} mt-3 lg:mt-0`}>
        <InfoBox heading="Margfaldaðu hálfhvörfin" level={3}>
          Afoxunin tekur við 6 rafeindum en oxunin gefur eina. Oxunin er því margfölduð með 6:
          <Written equation={times(solved.oxidation, solved.times.oxidation)} />
        </InfoBox>
        <InfoBox heading="Leggðu þau saman og styttu" level={3}>
          6e⁻ standa báðum megin við örina og styttast út:
          <Written equation={solved.acid} />
        </InfoBox>
        <InfoBox kind="remember">
          Í stilltri jöfnu stemma bæði atómin og hleðslan. Hér er hleðslan 24+ báðum megin.
        </InfoBox>
      </div>
    </div>
  );
}

function BaseExample() {
  const { solved } = BASE_EXAMPLE;
  return (
    <div className={card}>
      <div className={column}>
        <Heading equation={skeletonOf(BASE_EXAMPLE)} />
        <p>Stilltu fyrst eins og lausnin væri súr. Hýdroxíð kemur ekki við sögu fyrr en síðast.</p>
        <HalfBox half="oxun" heading="Oxunarhálfhvarf" equation={write(solved.oxidation)} />
        <HalfBox half="afoxun" heading="Afoxunarhálfhvarf" equation={write(solved.reduction)} />
        <InfoBox heading="Leggðu þau saman og styttu" level={3}>
          Bæði hálfhvörfin flytja 3 rafeindir, svo ekkert þarf að margfalda. 4H⁺ og H₂O styttast út
          ásamt rafeindunum:
          <Written equation={solved.acid} />
        </InfoBox>
      </div>
      <div className={`${column} mt-3 lg:mt-0`}>
        <InfoBox heading="Færðu jöfnuna yfir í basíska lausn" level={3}>
          Eitt H⁺ er eftir hægra megin. Bættu þess vegna einu OH⁻ við báðum megin. Hægra megin verða
          H⁺ og OH⁻ að H₂O:
          <Written equation={solved.basic} />
        </InfoBox>
        <InfoBox kind="remember">
          Í basískri lausn er ekkert H⁺ í jöfnunni og í súrri lausn er þar ekkert OH⁻.
        </InfoBox>
      </div>
    </div>
  );
}
