import { Beaker, InfoBox } from '@shared/components';

import { OXID_ITEMS, OXID_TITLE } from '../data/oxid';
import type { SectionProps } from './ItemPractice';
import { TaughtSection } from './Teach';

/** What each oxide makes of water, with an indicator in both glasses: blue in base, red in acid. */
const GLASSES = [
  { x: 48, color: '#60a5fa', oxide: 'Na₂O í vatni', pH: 'pH hærra en 7' },
  { x: 248, color: '#f87171', oxide: 'SO₃ í vatni', pH: 'pH lægra en 7' },
] as const;

function OxideGlasses() {
  return (
    <svg
      viewBox="0 0 400 168"
      className="block h-auto w-full"
      role="img"
      aria-label="Tvö bikarglös með litvísi. Natríumoxíð í vatni gefur bláa lausn með pH hærra en 7. Brennisteinstríoxíð í vatni gefur rauða lausn með pH lægra en 7."
    >
      {GLASSES.map(({ x, color, oxide, pH }) => (
        <g key={oxide}>
          <Beaker x={x} y={12} width={104} height={100} level={48} color={color} />
          <g textAnchor="middle" fill="#1c1917" aria-hidden="true">
            <text x={x + 52} y={136} fontSize={17} fontWeight={700}>
              {oxide}
            </text>
            <text x={x + 52} y={158} fontSize={16}>
              {pH}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** 6. Málmar, málmleysingjar og oxíð: a loosely held electron, and what it does to an oxide. */
export function OxidScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={OXID_TITLE}
      heading="Hvað gerir frumefni að málmi?"
      items={OXID_ITEMS}
      words={
        <>
          <p>
            <strong>Málmar</strong> hafa lága jónunarorku og missa gildisrafeindir auðveldlega.
            Málmeiginleikar aukast því niður eftir flokki og minnka til hægri í lotu.
          </p>
          <p>
            <strong>Málmleysingjar</strong> halda fast í sínar rafeindir. Á milli þeirra og málmanna
            eru <strong>hálfmálmar</strong>, til dæmis kísill.
          </p>
          <p>
            Þessi munur sést þegar frumefnið er komið í oxíð og oxíðið er sett í vatn. Hér er
            litvísir í báðum glösum.
          </p>
          <OxideGlasses />
        </>
      }
      beside={
        <>
          <InfoBox heading="Oxíð málma" level={3}>
            <p>
              Málmurinn gefur súrefni rafeindir, svo flest þeirra eru <strong>jónaefni</strong>. Þau
              eru <strong>basísk</strong>: í vatni gefa þau hýdroxíð.
            </p>
            <p className="mt-2 whitespace-nowrap text-center font-semibold">Na₂O + H₂O → 2NaOH</p>
          </InfoBox>
          <InfoBox heading="Oxíð málmleysingja" level={3}>
            <p>
              Atómin deila rafeindum, svo þau eru <strong>sameindaefni</strong>. Flest þeirra eru{' '}
              <strong>súr</strong>: í vatni gefa þau sýru.
            </p>
            <p className="mt-2 whitespace-nowrap text-center font-semibold">SO₃ + H₂O → H₂SO₄</p>
          </InfoBox>
          <InfoBox kind="remember">
            Oxíð sem leysist ekki í vatni sýnir samt hvort það er basískt eða súrt: það hvarfast við
            sýru eða basa.
          </InfoBox>
        </>
      }
    />
  );
}
