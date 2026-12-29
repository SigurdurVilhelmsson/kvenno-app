import type { ReactNode } from 'react';

import { InfoBox } from '@shared/components';

import { TASK } from '../utils/balanceWords';
import type { LevelConfig } from './Level';

/** One step of the worked example: its number, and what is done. */
function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warm-200 text-xs font-bold text-warm-800"
      >
        {n}
      </span>
      <p>{children}</p>
    </li>
  );
}

const CARD = 'mb-4 rounded-xl bg-white p-6 shadow-lg phone:mb-3 phone:p-4';

function Level1Intro() {
  return (
    <>
      <div className={CARD}>
        <h2 className="text-xl font-bold text-warm-800 mb-3">Af hverju stillum við efnajöfnur?</h2>
        <p className="text-warm-700 text-sm leading-relaxed mb-3">
          <strong>Massavarðveislulögmálið</strong> segir að atóm hverfi ekki og myndist ekki í
          efnahvörfum. Þau raðast bara saman á nýjan hátt. Ef 4 vetnisatóm eru vinstra megin við
          örina verða 4 vetnisatóm að vera hægra megin.
        </p>
        <p className="text-warm-700 text-sm leading-relaxed mb-3">
          Við stillum jöfnu með <strong>stuðlum</strong>. Stuðull er talan fyrir framan efni og
          margfaldar öll atóm í því: í 2H<sub>2</sub>O eru 4 H og 2 O.
        </p>
        <InfoBox kind="remember">
          Fjöldi atóma af hverju frumefni er sá sami beggja megin við örina. Þú mátt breyta
          stuðlunum en aldrei litlu tölunum: þær segja hvaða efni þetta er.
        </InfoBox>
      </div>

      <div className={CARD}>
        <h3 className="text-lg font-bold text-warm-800 mb-3">Dæmi: Vatn myndast</h3>
        <InfoBox className="mb-4 text-center">
          <p className="mb-1 font-mono text-lg text-warm-800">
            H<sub>2</sub> + O<sub>2</sub> → H<sub>2</sub>O
          </p>
          <p className="text-xs text-warm-600">Óstillt efnajafna</p>
        </InfoBox>
        {/* At text-sm a subscript renders at 10.5px; keep the digits legible on a phone. */}
        <ol className="space-y-3 text-sm text-warm-700 pointer-coarse:[&_sub]:text-[12px]">
          <Step n={1}>
            <strong>Telja atóm:</strong> Vinstra megin eru 2 H og 2 O. Hægra megin eru 2 H og 1 O.
            Það vantar súrefni hægra megin.
          </Step>
          <Step n={2}>
            <strong>
              Setja 2 framan við H<sub>2</sub>O:
            </strong>{' '}
            Þá eru 4 H og 2 O hægra megin. Súrefnið er stillt, en nú vantar vetni vinstra megin.
          </Step>
          <Step n={3}>
            <strong>
              Setja 2 framan við H<sub>2</sub>:
            </strong>{' '}
            Þá eru 4 H beggja megin og allt er stillt.
          </Step>
        </ol>
        <InfoBox className="mt-4 text-center">
          <p className="font-mono text-lg text-warm-800">
            <strong>2</strong>H<sub>2</sub> + O<sub>2</sub> → <strong>2</strong>H<sub>2</sub>O
          </p>
          <p className="mt-1 text-xs text-warm-600">Stillt efnajafna: 4 H og 2 O beggja megin</p>
        </InfoBox>
      </div>

      <div className={`${CARD} sm:mb-6`}>
        <h3 className="text-lg font-bold text-warm-800 mb-3">Aðferð til að stilla</h3>
        {/* The book's principle rather than a fixed order of element kinds (decisions item 48):
            the old list put súrefni third and vetni last, against the book and this game's
            own part 2 hint, which both leave súrefni for the end. */}
        <ol className="space-y-2 text-sm text-warm-700 list-decimal list-inside">
          <li>
            Byrjaðu á frumefnum sem koma fyrir í <strong>aðeins einu efni</strong> hvorum megin við
            örina.
          </li>
          <li>
            Geymdu frumefni sem koma fyrir í <strong>fleiri en einu efni</strong> þar til síðast.
            Oftast eru það <strong>súrefni</strong> og <strong>vetni</strong>.
          </li>
          <li>
            Frumefni sem stendur eitt og sér, eins og O<sub>2</sub> eða H<sub>2</sub>, er best að
            stilla allra síðast, því stuðull þess breytir engu öðru.
          </li>
          <li>Teldu öll atómin aftur í lokin.</li>
        </ol>
        <p className="mt-3 text-sm text-warm-700">
          Í stuttri jöfnu, eins og jöfnu vatnsins, skiptir röðin litlu. Í lengri jöfnum sparar hún
          þér mikla vinnu.
        </p>
      </div>
    </>
  );
}

export const LEVEL1_CONFIG: LevelConfig = {
  difficulty: 'easy',
  title: '1. Atómin talin',
  menuDescription: 'Stilla einfaldar efnajöfnur með litlum stuðlum',
  bgFrom: 'from-green-50',
  intro: <Level1Intro />,
  instructions: 'Stilltu efnajöfnuna með + og −. Notaðu lægstu heilu tölurnar sem ganga upp.',
  highlightUnbalancedOnHint: true,
  showTray: true,
  hintSource: 'reaction-hint',
};

export const LEVEL2_CONFIG: LevelConfig = {
  difficulty: 'medium',
  title: '2. Fleiri frumefni í jöfnu',
  menuDescription:
    'Jöfnur með fleiri frumefnum og stærri stuðlum. Notaðu lægstu heilu tölurnar sem ganga upp.',
  bgFrom: 'from-blue-50',
  instructions: TASK,
  hintSource: 'reaction-hint',
};

export const LEVEL3_CONFIG: LevelConfig = {
  difficulty: 'hard',
  title: '3. Brunajöfnur og lengri jöfnur',
  menuDescription:
    'Brunajöfnur og aðrar jöfnur sem þarf að stilla í fleiri skrefum. Notaðu lægstu heilu tölurnar sem ganga upp.',
  bgFrom: 'from-purple-50',
  instructions: TASK,
  hintSource: 'dynamic-unbalanced',
};
