import {
  InfoBox,
  TaughtSection,
  Unbroken,
  type ItemPictures,
  type SectionProps,
} from '@shared/components';

import { FOSFOR_START, HEILIR_ITEMS, HEILIR_TITLE, SQUARES } from '../data/heilir';
import { tHalf } from '../engine/sundrun';
import { NOW } from './colors';
import { DecayGraph } from './DecayGraph';
import { gridSize, Kjarnar } from './Kjarnar';

const PICTURES: ItemPictures = {
  graf: (out) => (
    <DecayGraph
      amount={FOSFOR_START}
      half={tHalf('P-32')}
      end={60}
      timeTicks={[0, 10, 20, 30, 40, 50, 60]}
      amountTicks={[0, 10, 20, 30, 40, 50, 60]}
      timeName="Tími (dagar)"
      amountName="Fosfór-32 (g)"
      height={230}
      marks={out ? [{ time: tHalf('P-32'), color: NOW, guides: true }] : []}
      label={`Graf af massa fosfórs-32 á móti tíma í dögum. Í upphafi eru 60 g og ferillinn fellur hratt fyrst og svo hægar.${out ? ' Lína er dregin þar sem 30 g eru eftir, við rúmlega 14 daga.' : ' Eftir 10 daga eru um 37 g eftir, eftir 20 daga um 23 g og eftir 30 daga um 14 g.'}`}
    />
  ),
};

const SIDE = 8;
const SIZE = gridSize(SIDE * SIDE, SIDE);
/** The nuclei go in an order that looks like chance and is the same every time. */
const RANK = Array.from({ length: SIDE * SIDE }, (_, i) => (i * 37 + 11) % 64);

/** 1. Helmingað í huganum: whole half-lives, for which nobody needs a calculator. */
export function HeilirScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={HEILIR_TITLE}
      heading="Helmingurinn fer, aftur og aftur"
      items={HEILIR_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            <strong>Helmingunartími</strong>,{' '}
            <Unbroken text="{t½}, er tíminn sem það tekur helming kjarnanna að sundrast. Hann er alltaf jafnlangur, svo það þarf aðeins að telja hve margir helmingunartímar eru liðnir og helminga jafnoft." />
          </p>
          <p>
            Þegar tveir helmingunartímar eru liðnir er ekki allt farið, heldur er helmingurinn af
            helmingnum eftir. Það er fjórðungur.
          </p>
          <InfoBox kind="remember">
            Hiti, þrýstingur og efnatengi breyta helmingunartímanum ekki. Sundrunin verður í
            kjarnanum og efnahvörf ná ekki þangað.
          </InfoBox>
        </>
      }
      beside={
        <div
          className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg bg-warm-50 p-3 phone:grid-cols-4 phone:gap-x-2 phone:p-2"
          role="img"
          aria-label="64 kjarnar. Eftir einn helmingunartíma eru 32 heilir, eftir tvo 16 og eftir þrjá 8."
        >
          {SQUARES.map(({ n, left, share }) => (
            <div key={n} className="text-center text-sm text-warm-700 phone:text-xs">
              <svg
                viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
                className="mx-auto block h-auto w-full max-w-32"
                aria-hidden="true"
              >
                <Kjarnar whole={RANK.map((rank) => rank < left)} columns={SIDE} />
              </svg>
              <span className="mt-1 block font-bold text-warm-900">{share}</span>
              <span className="block">{n === 0 ? 'í upphafi' : `${n} · t½`}</span>
            </div>
          ))}
        </div>
      }
    />
  );
}
