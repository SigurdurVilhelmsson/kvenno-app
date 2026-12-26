import type { ReactNode } from 'react';

import { Ball, CardPicture, SmallMolecule, Stick, Unknown, metal } from '@shared/components';
import { ELEMENT_VISUALS } from '@shared/components/AnimatedMolecule';

import {
  FLAT_CROSS,
  PAPER_ANGLE,
  TETRAHEDRAL_ANGLE,
  WATER_ANGLE,
  WATER_SITES,
  degrees,
} from '../data/kanna';
import { CO2, H2O, SKAUTUN_ITEMS, type SkautunItem } from '../data/skautun';
import { polarity } from '../utils/dipoles';
import { MoleculeDrawing } from './DipoleViews';

/**
 * The pictures on Kanna's three predictions (docs/drawing-style.md): what the student has to go
 * on, with a question mark where the answer goes, and the answer in the same place once the
 * prediction is in.
 */

const METHANE = SKAUTUN_ITEMS.find((m) => m.id === 'ch4') as SkautunItem;

/** One half of a picture that sets two drawings side by side, with its name under it. */
function Half({ name, detail, children }: { name: string; detail?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">{children}</div>
      <p
        aria-hidden="true"
        className="mt-1 text-sm leading-tight text-warm-700 phone:text-xs phone:leading-tight"
      >
        <span className="block font-bold text-warm-900">{name}</span>
        {detail}
      </p>
    </div>
  );
}

const PAIR =
  'mx-auto grid max-w-sm grid-cols-2 gap-x-6 text-center phone:max-w-[17rem] phone:gap-x-3';
const DRAWN = 'mx-auto phone-land:max-h-32';

/** The formula laid flat on paper, and the molecule itself, whose angle is asked about. */
export function MethanePicture({ revealed }: { revealed: boolean }) {
  return (
    <figure data-card-picture className={PAIR}>
      <Half name="Á blaði">
        <MoleculeDrawing
          molecule={METHANE}
          sites={FLAT_CROSS}
          angle={{ between: [0, 2], label: degrees(PAPER_ANGLE) }}
          onPaper
          label={`Lewis-formúla metans á blaði: kolefni í miðju og fjögur vetnisatóm, upp, niður, til vinstri og til hægri, með ${degrees(PAPER_ANGLE)} á milli tengja.`}
          className={`${DRAWN} rounded-sm border border-warm-200 bg-white p-1 shadow-sm`}
        />
      </Half>
      <Half name="Sameindin sjálf">
        <MoleculeDrawing
          molecule={METHANE}
          angle={{ between: [0, 1], label: degrees(TETRAHEDRAL_ANGLE) }}
          asked={!revealed}
          label={
            revealed
              ? `Metan sem ferflötungur: eitt tengi upp, eitt niður til vinstri, eitt sem vísar að þér og eitt sem vísar frá þér. Milli tengja eru ${degrees(TETRAHEDRAL_ANGLE)}.`
              : 'Hornið í sameindinni sjálfri er það sem spurt er um.'
          }
          className={DRAWN}
        />
      </Half>
    </figure>
  );
}

const O_COLOR = ELEMENT_VISUALS.O.color;
const H_COLOR = ELEMENT_VISUALS.H.color;
const H_EDGE = ELEMENT_VISUALS.H.strokeColor;
const BOND = 66;

/** A point on the circle where a hydrogen can stand, `angle` degrees round from the first one. */
function site(angle: number, reach = BOND) {
  const first = 90 + WATER_ANGLE / 2;
  const at = ((first - angle) * Math.PI) / 180;
  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(Math.cos(at) * reach), y: round(Math.sin(at) * reach) };
}

/**
 * Water with one hydrogen in place and the other anywhere on its arc. The lone pairs are named
 * under it and not drawn: on the drawing they would show which way the bonds are pressed.
 */
function OpenWater() {
  const first = site(0);
  const from = site(82);
  const to = site(198);
  const middle = site(140);
  return (
    <svg
      viewBox="-68 -52 150 112"
      width={150}
      height={112}
      role="img"
      aria-label="Vatn: súrefni með einu vetnisatómi á sínum stað. Hvar hitt vetnisatómið stendur, og þar með hornið, er það sem spurt er um."
      className={`block h-auto max-w-full ${DRAWN}`}
    >
      <path
        d={`M${from.x} ${from.y} A${BOND} ${BOND} 0 0 0 ${to.x} ${to.y}`}
        fill="none"
        stroke="#8a8178"
        strokeWidth={2}
        strokeDasharray="4 5"
        strokeLinecap="round"
      />
      <circle cx={middle.x} cy={middle.y} r={15} fill="#ffffff" />
      <Unknown x={middle.x} y={middle.y} size={30} />
      <Stick x1={0} y1={0} x2={first.x} y2={first.y} color="#8b98a5" width={6} />
      <Ball x={0} y={0} r={13} color={O_COLOR} text="O" textColor="#ffffff" textSize={14} />
      <Ball x={first.x} y={first.y} r={11} color={H_COLOR} stroke={H_EDGE} text="H" textSize={14} />
    </svg>
  );
}

/** Methane, whose angle is known by now, beside water, whose angle is asked about. */
export function WaterPicture({ revealed }: { revealed: boolean }) {
  return (
    <figure data-card-picture className={PAIR}>
      <Half name="Metan" detail="4 tengi">
        <MoleculeDrawing
          molecule={METHANE}
          angle={{ between: [0, 1], label: degrees(TETRAHEDRAL_ANGLE) }}
          label={`Metan: kolefni með fjögur tengi, og ${degrees(TETRAHEDRAL_ANGLE)} á milli þeirra.`}
          className={DRAWN}
        />
      </Half>
      <Half name="Vatn" detail="2 tengi og 2 stök pör">
        {revealed ? (
          <MoleculeDrawing
            molecule={H2O}
            sites={WATER_SITES}
            angle={{ between: [0, 1], label: degrees(WATER_ANGLE) }}
            label={`Vatn: súrefni með tvö stök rafeindapör og tvö vetnisatóm. H–O–H hornið er ${degrees(WATER_ANGLE)}.`}
            className={DRAWN}
          />
        ) : (
          <OpenWater />
        )}
      </Half>
    </figure>
  );
}

const FIELD = { width: 340, height: 98 };
const PLATE = { width: 9, height: 70, top: 24 };
/** From the middle of a pair of plates to the inner side of each. */
const REACH = 58;

/** A molecule between two plates. With the field on they are charged, + on the left. */
function Plates({ at, on, children }: { at: number; on: boolean; children: ReactNode }) {
  const middle = PLATE.top + PLATE.height / 2;
  const sides = [
    { x: at - REACH - PLATE.width, sign: '+', color: '#dc2626' },
    { x: at + REACH, sign: '−', color: '#2563eb' },
  ];
  return (
    <g>
      {on &&
        [-26, 26].map((dy) => (
          <path
            key={dy}
            d={`M${at - REACH + 8} ${middle + dy} H${at + REACH - 8} m-7 -4 l7 4 l-7 4`}
            fill="none"
            stroke="#b8aea2"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      {sides.map((side) => (
        <g key={side.sign}>
          <rect
            x={side.x}
            y={PLATE.top}
            width={PLATE.width}
            height={PLATE.height}
            rx={2}
            fill={metal('#94a3b8')}
          />
          {on && (
            <Ball
              x={side.x + PLATE.width / 2}
              y={middle}
              r={10}
              color={side.color}
              text={side.sign}
              textColor="#ffffff"
              textSize={17}
            />
          )}
        </g>
      ))}
      {children}
    </g>
  );
}

/** How the two molecules lie before the field is on, degrees round from their upright drawing. */
const LIES = { co2: 32, h2o: 148 };
/** Water's oxygen, its negative end, turned to the + plate on the left. */
const TOWARD_PLUS = -90;

const CO2_TURNS = polarity(CO2).polar;
const H2O_TURNS = polarity(H2O).polar;
const reading = (turns: boolean) => (turns ? 'snýr sér' : 'snýr sér ekki');

/** A molecule's name and what it does, on one line; `null` while that is asked about. */
function Reading({ formula, turns }: { formula: string; turns: boolean | null }) {
  return (
    <>
      {formula}{' '}
      {turns === null ? (
        <strong className="text-kvenno-orange-700">?</strong>
      ) : (
        <strong className="text-warm-900">{reading(turns)}</strong>
      )}
    </>
  );
}

/** The two molecules between plates, before the field is turned on and after. */
export function FieldPicture({ revealed }: { revealed: boolean }) {
  const middle = PLATE.top + PLATE.height / 2;
  const left = FIELD.width * 0.25;
  const right = FIELD.width * 0.75;
  return (
    <div className="mx-auto max-w-sm phone:max-w-[18rem] phone-land:max-w-[17rem] [@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[15rem]">
      <CardPicture
        width={FIELD.width}
        height={FIELD.height}
        label={
          revealed
            ? `Kveikt er á rafsviðinu. CO₂ ${reading(CO2_TURNS)}. H₂O ${reading(H2O_TURNS)}: O-atómið vísar að jákvæðu plötunni og H-atómin að þeirri neikvæðu.`
            : 'Koldíoxíð, sem er línulegt, og vatn, sem er beygt, hvort á milli tveggja málmplatna. Slökkt er á rafsviðinu. Hvað gerist þegar kveikt er á því er það sem spurt er um.'
        }
        notes={[
          {
            x: FIELD.width / 2,
            y: 10,
            text: revealed ? 'Kveikt á rafsviðinu' : 'Slökkt á rafsviðinu',
          },
        ]}
        columns={[
          { at: left, name: <Reading formula="CO₂" turns={revealed ? CO2_TURNS : null} /> },
          { at: right, name: <Reading formula="H₂O" turns={revealed ? H2O_TURNS : null} /> },
        ]}
      >
        <Plates at={left} on={revealed}>
          <SmallMolecule
            name="CO2"
            x={left}
            y={middle}
            turn={revealed && CO2_TURNS ? 0 : LIES.co2}
            scale={2}
          />
        </Plates>
        <Plates at={right} on={revealed}>
          <SmallMolecule
            name="H2O"
            x={right}
            y={middle}
            turn={revealed && H2O_TURNS ? TOWARD_PLUS : LIES.h2o}
            scale={2.4}
          />
        </Plates>
      </CardPicture>
    </div>
  );
}
