import type { LevelConfig } from './Level';

function Level1Intro() {
  return (
    <>
      <div className="bg-white rounded-xl shadow-lg p-6 mb-4 phone:p-4 phone:mb-3">
        <h2 className="text-xl font-bold text-warm-800 mb-3">Af hverju stillum við efnajöfnur?</h2>
        <p className="text-warm-700 text-sm leading-relaxed mb-3">
          <strong>Massavarðveislulögmálið</strong> segir að atóm hverfa ekki og myndast ekki í
          efnahvörfum — þau raðast bara saman á nýjan hátt. Fjöldi atóma af hverju frumefni verður
          að vera sá sami beggja megin við örina.
        </p>
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
          Ef 4 vetnisatóm eru vinstra megin verða 4 vetnisatóm að vera hægra megin.
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 mb-4 phone:p-4 phone:mb-3">
        <h3 className="text-lg font-bold text-warm-800 mb-3">Dæmi: Vatn myndast</h3>
        <div className="bg-warm-50 rounded-lg p-4 mb-4 text-center">
          <p className="font-mono text-lg text-warm-800 mb-1">
            H<sub>2</sub> + O<sub>2</sub> → H<sub>2</sub>O
          </p>
          <p className="text-xs text-warm-500">Óstillt efnajafna</p>
        </div>
        {/* At text-sm a subscript renders at 10.5px; keep the digits legible on a phone. */}
        <div className="space-y-3 text-sm text-warm-700 pointer-coarse:[&_sub]:text-[12px]">
          <div className="flex items-start gap-2">
            <span className="bg-blue-100 text-blue-700 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0">
              1
            </span>
            <p>
              <strong>Telja atóm:</strong> Vinstri: 2 H, 2 O. Hægri: 2 H, 1 O. Súrefni er óstillt!
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="bg-blue-100 text-blue-700 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0">
              2
            </span>
            <p>
              <strong>
                Setja 2 framan við H<sub>2</sub>O:
              </strong>{' '}
              Nú er hægri hliðin 2 H<sub>2</sub>O = 4 H og 2 O. Súrefni stillt!
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="bg-blue-100 text-blue-700 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0">
              3
            </span>
            <p>
              <strong>Athuga vetni:</strong> Hægri: 4 H. Vinstri: 2 H. Setja 2 framan við H
              <sub>2</sub> — nú eru 4 H beggja megin.
            </p>
          </div>
        </div>
        <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 text-center">
          <p className="font-mono text-lg text-green-800">
            <strong>2</strong>H<sub>2</sub> + O<sub>2</sub> → <strong>2</strong>H<sub>2</sub>O
          </p>
          <p className="text-xs text-green-600 mt-1">Stillt efnajafna — 4 H og 2 O beggja megin</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6 mb-6 phone:p-4 phone:mb-4">
        <h3 className="text-lg font-bold text-warm-800 mb-3">Aðferð til að stilla</h3>
        {/* The book's principle rather than a fixed order of element kinds (decisions item 48):
            the old list put súrefni third and vetni last, against the book and this game's
            own Stig 2 hint, which both leave súrefni for the end. */}
        <ol className="space-y-2 text-sm text-warm-700 list-decimal list-inside">
          <li>
            Byrjaðu á frumefni sem kemur fyrir í <strong>aðeins einu efni</strong> hvorum megin við
            örina.
          </li>
          <li>Stilltu síðan önnur frumefni sem koma aðeins fyrir í einu efni hvorum megin.</li>
          <li>
            Geymdu frumefni sem koma fyrir í <strong>fleiri en einu efni</strong> til síðast. Oftast
            eru það <strong>súrefni</strong> og <strong>vetni</strong>.
          </li>
          <li>
            Frumefni sem stendur eitt og sér, eins og O<sub>2</sub> eða H<sub>2</sub>, er best að
            stilla allra síðast, því stuðull þess breytir engu öðru.
          </li>
        </ol>
        <p className="text-xs text-warm-500 mt-3">Athugaðu alltaf allan fjölda í lokin!</p>
      </div>
    </>
  );
}

export const LEVEL1_CONFIG: LevelConfig = {
  difficulty: 'easy',
  title: 'Stig 1: Einfaldar jöfnur',
  menuDescription: 'Stilla einfaldar efnajöfnur með litlum stuðlum',
  bgFrom: 'from-green-50',
  intro: <Level1Intro />,
  instructions:
    'Notaðu + og - takkana til að breyta stuðlum og stilla efnajöfnuna. Notaðu lægstu heilu tölurnar sem ganga upp.',
  highlightUnbalancedOnHint: true,
  showTray: true,
  hintSource: 'reaction-hint',
};

export const LEVEL2_CONFIG: LevelConfig = {
  difficulty: 'medium',
  title: 'Stig 2: Miðlungs jöfnur',
  menuDescription:
    'Jöfnur með fleiri frumefnum og stærri stuðlum. Notaðu lægstu heilu tölurnar sem ganga upp.',
  bgFrom: 'from-blue-50',
  hintSource: 'reaction-hint',
};

export const LEVEL3_CONFIG: LevelConfig = {
  difficulty: 'hard',
  title: 'Stig 3: Erfiðar jöfnur',
  menuDescription:
    'Brunajöfnur, einföld skiptihvörf og flóknari jöfnur. Notaðu lægstu heilu tölurnar sem ganga upp.',
  bgFrom: 'from-purple-50',
  hintSource: 'dynamic-unbalanced',
};
