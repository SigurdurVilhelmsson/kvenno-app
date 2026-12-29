import { InfoBox, TaughtSection, type ItemPictures, type SectionProps } from '@shared/components';
import { after, nuclide } from '@shared/engine/nuclei';

import { TEGUNDIR_ITEMS, TEGUNDIR_TITLE } from '../data/tegundir';
import {
  ALFA_COLOR,
  BETA_COLOR,
  JAEIND_COLOR,
  KjarnaKort,
  WHOLE,
  type KortArrow,
} from './KjarnaKort';
import { RafsvidPicture } from './RafsvidPicture';

const NA = nuclide('Na-24');
const NE = nuclide('Ne-19');

/** One light nucleus on the chart, and where it goes once the answer is out. */
const near = (
  start: typeof NA,
  decay: 'beta' | 'jaeind',
  name: string,
  words: { start: string; end: string }
) => {
  const end = after(start, decay);
  const n = start.a - start.z;
  function NearPicture(out: boolean) {
    return (
      <KjarnaKort
        protons={[start.z - 4, start.z + 4]}
        neutrons={[n - 4, n + 3]}
        stepZ={1}
        stepN={1}
        height={236}
        marks={[
          { at: start, text: name, side: decay === 'beta' ? 'left' : 'right' },
          ...(out ? [{ at: end, filled: true }] : []),
        ]}
        arrows={
          out ? [{ from: start, to: end, color: decay === 'beta' ? BETA_COLOR : JAEIND_COLOR }] : []
        }
        label={`${words.start}${out ? ` ${words.end}` : ''}`}
      />
    );
  }
  return NearPicture;
};

/** Four arrows from one nucleus, and one of them is what a beta decay does. */
const FROM = { z: 5, a: 11 };
const LETTERS: readonly KortArrow[] = [
  { from: FROM, to: { z: 3, a: 7 }, color: '#44403c', text: 'A', dx: -14, dy: -8 },
  { from: FROM, to: { z: 4, a: 11 }, color: '#44403c', text: 'B', dx: -14, dy: -10 },
  { from: FROM, to: { z: 6, a: 11 }, color: '#44403c', text: 'C', dx: 14, dy: -10 },
  { from: FROM, to: { z: 5, a: 10 }, color: '#44403c', text: 'D', dx: 14, dy: 0 },
];

const PICTURES: ItemPictures = {
  natrium: near(NA, 'beta', 'Natríum-24', {
    start:
      'Kort yfir kjarna með 7 til 15 róteindir. Natríum-24 er fyrir ofan stöðugu kjarnana, með 11 róteindir og 13 nifteindir.',
    end: 'Ör liggur þaðan niður til hægri að magnesíum-24.',
  }),
  neon: near(NE, 'jaeind', 'Neon-19', {
    start:
      'Kort yfir kjarna með 6 til 14 róteindir. Neon-19 er fyrir neðan stöðugu kjarnana, með 10 róteindir og 9 nifteindir.',
    end: 'Ör liggur þaðan upp til vinstri að flúor-19.',
  }),
  orvar: () => (
    <KjarnaKort
      protons={[3, 6]}
      neutrons={[4, 7]}
      stepZ={1}
      stepN={1}
      height={212}
      dots={[]}
      marks={[{ at: FROM }]}
      arrows={LETTERS}
      label="Fjórar örvar frá sama kjarna. Ör A fer tvo reiti til vinstri og tvo niður. Ör B fer einn til vinstri og einn upp. Ör C fer einn til hægri og einn niður. Ör D fer einn beint niður."
    />
  ),
  rafsvid: () => <RafsvidPicture />,
};

/** 3. Tegundir sundrunar: the way back to the belt from each side of it. */
export function TegundirScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={TEGUNDIR_TITLE}
      heading="Sundrunin færir kjarnann nær beltinu"
      items={TEGUNDIR_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>Staða kjarnans á kortinu segir oftast til um hvernig hann sundrast:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Of margar nifteindir:</strong> nifteind verður að róteind og betaeind fer.
              Þetta er <strong>betasundrun</strong>.
            </li>
            <li>
              <strong>Of fáar nifteindir:</strong> róteind verður að nifteind. Annaðhvort fer jáeind
              úr kjarnanum (<strong>jáeindaútgeislun</strong>) eða hann tekur til sín rafeind af
              innsta hvolfi (<strong>rafeindarhremming</strong>).
            </li>
            <li>
              <strong>Fleiri en 83 róteindir:</strong> alfaeind fer og tekur tvær róteindir og tvær
              nifteindir með sér. Þetta er <strong>alfasundrun</strong>.
            </li>
          </ul>
          <p>
            Oft er kjarninn orkuríkur eftir sundrunina og sendir þá líka frá sér gammageisla. Það
            heitir <strong>gammaútgeislun</strong>.
          </p>
        </>
      }
      beside={
        <>
          <KjarnaKort
            {...WHOLE}
            regions={[
              { z: 28, n: 88, lines: ['Betasundrun'], color: BETA_COLOR },
              {
                z: 73,
                n: 42,
                lines: ['Jáeindaútgeislun', 'eða rafeindarhremming'],
                color: JAEIND_COLOR,
              },
              { z: 80, n: 142, lines: ['Alfasundrun'], color: ALFA_COLOR },
            ]}
            label="Stöðugleikabeltið. Fyrir ofan það stendur betasundrun, fyrir neðan það jáeindaútgeislun eða rafeindarhremming, og ofan við efri enda þess alfasundrun."
          />
          <InfoBox kind="watch">
            Þetta er þumalputtaregla. Margir þungir kjarnar sundrast líka með betasundrun, eins og
            úranröðin sýnir.
          </InfoBox>
        </>
      }
    />
  );
}
