import type { ReactNode } from 'react';

import { InfoBox, LabField, OptionList } from '@shared/components';
import { Orkurit } from '@shared/components/Orkurit';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  anyTask,
  choiceTask,
  numberTask,
  type AnyTask,
  type ControlProps,
  type NumberItem,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';

import {
  CATALYST,
  DELTA_H,
  EA_SLOW,
  KOMPLEX,
  MATCH,
  MILLIEFNI,
  ORKURIT_TITLE,
  PROFILES,
  SLOW,
  STEPS,
  letterOf,
  placesSlip,
  rightPlaces,
  type EnergyItem,
  type PlacesItem,
} from '../data/orkurit';

/** Room between the question and the curve it is about. */
const under = (drawing: ReactNode) => <div className="mt-3 phone:mt-2">{drawing}</div>;

// ------------------------------------------------------------ places on the curve

interface Places {
  picked: readonly string[];
}
const NO_PLACES: Places = { picked: [] };

function placesTask(item: PlacesItem): Task<Places> {
  const right = rightPlaces(item).map(letterOf);
  const letters = item.profile.map((_, i) => letterOf(i));
  const same = (picked: readonly string[]) =>
    picked.length === right.length && right.every((letter) => picked.includes(letter));
  return {
    id: item.id,
    question: item.prompt,
    given: under(<Orkurit profile={item.profile} marks="letters" />),
    hint: item.hint,
    empty: NO_PLACES,
    control: ({ entry, change, answered }: ControlProps<Places>) => (
      <OptionList
        multiple
        centered
        label={item.prompt}
        className="grid grid-cols-4 gap-2"
        options={letters.map((letter) => ({ id: letter, label: letter }))}
        selected={new Set(entry.picked)}
        onSelect={(letter) =>
          change({
            picked: entry.picked.includes(letter)
              ? entry.picked.filter((other) => other !== letter)
              : [...entry.picked, letter],
          })
        }
        disabled={answered}
      />
    ),
    ready: ({ picked }) => picked.length > 0,
    right: ({ picked }) => same(picked),
    slip: ({ picked }) =>
      placesSlip(
        item,
        picked.map((letter) => letters.indexOf(letter))
      ),
    answer: right.join(', ').replace(/, (\w)$/, ' og $1'),
    why: item.why,
  };
}

// ------------------------------------------------------------------ numbers

const toggleSign = (typed: string) =>
  /^\s*[-−]/.test(typed) ? typed.replace(/^\s*[-−]/, '') : `−${typed}`;

function energyTask(item: EnergyItem, drawing: ReactNode): AnyTask {
  const number: NumberItem = { ...item, unit: 'kJ/mól' };
  const task = numberTask(number, under(drawing));
  if (!item.signed) return anyTask(task);
  return anyTask({
    ...task,
    control: ({ entry, change, answered, enter }) => (
      <div className="mx-auto flex max-w-md items-end gap-2">
        <div className="min-w-0 flex-1">
          <LabField
            label={item.label}
            unit={number.unit}
            value={entry.typed}
            onChange={(typed) => change({ typed })}
            onEnter={enter}
            disabled={answered}
          />
        </div>
        {/* The decimal keypad has no minus key on an iPhone. Touch screens only. */}
        <button
          type="button"
          onClick={() => change({ typed: toggleSign(entry.typed) })}
          disabled={answered}
          aria-label="Skipta um formerki"
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-50 pointer-coarse:inline-flex"
        >
          ±
        </button>
      </div>
    ),
  });
}

// ------------------------------------------------------- the curve that fits

const MATCH_RANGE = [
  Math.min(...MATCH.options.flatMap(({ profile }) => profile)),
  Math.max(...MATCH.options.flatMap(({ profile }) => profile)),
] as const;

interface Curve {
  picked: string | null;
}
const NO_CURVE: Curve = { picked: null };

const matchTask: Task<Curve> = {
  id: MATCH.id,
  question: MATCH.prompt,
  hint: MATCH.hint,
  empty: NO_CURVE,
  control: ({ entry, change, answered }) => (
    <OptionList
      centered
      label={MATCH.prompt}
      className="grid grid-cols-3 gap-2"
      options={MATCH.options.map(({ id, profile }) => ({
        id,
        label: (
          <span className="block">
            <Orkurit profile={profile} small range={MATCH_RANGE} />
            {id}
          </span>
        ),
      }))}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  ),
  ready: ({ picked }) => picked !== null,
  right: ({ picked }) => MATCH.options.find(({ id }) => id === picked)?.correct === true,
  slip: ({ picked }) => MATCH.options.find(({ id }) => id === picked)!.why,
  answer: `orkurit ${MATCH.options.find(({ correct }) => correct)!.id}`,
  why: MATCH.options.find(({ correct }) => correct)!.why,
};

const TASKS: AnyTask[] = [
  anyTask(choiceTask(STEPS, under(<Orkurit profile={PROFILES.threeSteps} />))),
  anyTask(placesTask(MILLIEFNI)),
  anyTask(placesTask(KOMPLEX)),
  anyTask(choiceTask(SLOW, under(<Orkurit profile={PROFILES.slowMiddle} />))),
  energyTask(EA_SLOW, <Orkurit profile={PROFILES.slowSecond} marks="energies" />),
  energyTask(DELTA_H, <Orkurit profile={PROFILES.twoSteps} marks="energies" />),
  energyTask(
    CATALYST,
    <>
      <Orkurit profile={PROFILES.uncatalysed} catalysed={PROFILES.catalysed} marks="energies" />
      <p className="mt-1 text-center text-sm text-warm-700">
        Heil lína: án hvata. Brotin lína: með hvata.
      </p>
    </>
  ),
  anyTask(matchTask),
];

/** Orkurit með mörgum skrefum: what a curve with more than one top says about a reaction. */
export function OrkuritScreen(props: SectionProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
      <CountedSection
        {...props}
        title={ORKURIT_TITLE}
        total={TASKS.length}
        opening={(onDone) => (
          <TeachingPage
            heading="Hvert skref hefur sinn tind"
            onStart={onDone}
            words={
              <>
                <p>
                  Mörg hvörf fara fram í fleiri en einu skrefi. Á orkuritinu er þá einn tindur fyrir
                  hvert skref.
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <strong>Efst á tindi</strong> er virkjaður komplex. Þar eru gömul tengi að rofna
                    og ný að myndast.
                  </li>
                  <li>
                    <strong>Í dalnum</strong> á milli tinda er milliefni.
                  </li>
                  <li>
                    <strong>ΔH</strong> er munurinn á orku myndefnanna og hvarfefnanna.
                  </li>
                </ul>
                <InfoBox kind="remember">
                  Virkjunarorka skrefs (Ea) er mæld frá dalnum á undan og upp á tindinn. Skrefið með
                  mestu virkjunarorkuna er hægast. Það er hraðatakmarkandi.
                </InfoBox>
              </>
            }
            beside={<Orkurit profile={PROFILES.teaching} explained />}
          />
        )}
      >
        {(run) => <OneTask run={run} task={TASKS[run.index]} />}
      </CountedSection>
    </div>
  );
}
