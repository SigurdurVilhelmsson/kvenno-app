import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';
import { centresOf } from '@shared/engine/chirality';
import type { Fischer } from '@shared/engine/fischer';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): chirality centres found in
 * molecules the student draws from their names, a pair of mirror images drawn as crosses, and why
 * the nose tells two mirror images apart. R and S are not taught, so no task asks for them.
 * Never take a task or a molecule list from a class test, which is confidential.
 */

// ------------------------------------------------- 1. centres in three molecules

interface Searched {
  smiles: string;
  why: string;
}
const SETS: Readonly<Record<string, readonly Searched[]>> = {
  midjur: [
    { smiles: 'CC(Cl)CCC', why: 'Á kolefni 2 eru H, Cl, CH₃ og própýlhópur.' },
    {
      smiles: 'CC(C)CCO',
      why: 'Á kolefni 3 eru tveir CH₃-hópar. Hin kolefnin bera öll tvö eða þrjú vetni.',
    },
    {
      smiles: 'CC(O)C(C)CC',
      why: 'Á kolefni 2 eru H, OH, CH₃ og restin af keðjunni. Á kolefni 3 eru H, CH₃, CH₂CH₃ og hinn endinn með OH-hópnum.',
    },
  ],
  'midjur-2': [
    {
      smiles: 'CCC(O)CC',
      why: 'Á kolefni 3 eru tveir etýlhópar. Hin kolefnin bera öll tvö eða þrjú vetni.',
    },
    { smiles: 'CC(Br)C(=O)O', why: 'Á kolefni 2 eru H, Br, CH₃ og COOH.' },
    {
      smiles: 'CC1CCCCC1Cl',
      why: 'Kolefnin með CH₃ og Cl eru hlið við hlið. Leiðirnar tvær um hringinn eru því ólíkar frá hvoru um sig og hvort þeirra ber líka H.',
    },
  ],
  'midjur-3': [
    {
      smiles: 'C=CC(Cl)CC',
      why: 'Á kolefni 3 eru H, Cl, CH₂CH₃ og CH=CH₂. Kolefnin í tvítenginu bera aðeins þrjá hópa.',
    },
    {
      smiles: 'CC(Br)C(Br)C(C)C',
      why: 'Á kolefnum 2 og 3 eru H, Br og tveir ólíkir hlutar af keðjunni. Á kolefni 4 eru tveir CH₃-hópar.',
    },
    {
      smiles: 'OC1CCCC1',
      why: 'Kolefnið með OH-hópnum ber H og OH, en leiðirnar tvær um hringinn eru eins.',
    },
  ],
};
const COUNTS = ['engin hendnimiðja', 'ein hendnimiðja', 'tvær hendnimiðjur'];

export const SEARCHED = Object.fromEntries(
  Object.entries(SETS).map(([id, set]) => [
    id,
    set.map(({ smiles }) => {
      const mol = parseSmiles(smiles);
      return { mol, name: nameMolecule(mol).name, centres: centresOf(mol) };
    }),
  ])
);

const centresTask = (id: string): PaperTask => ({
  id,
  heading: 'Finndu hendnimiðjurnar',
  task: [
    'Hér eru nöfn þriggja sameinda. Teiknaðu grindarmynd af hverri og merktu allar hendnimiðjur með stjörnu.',
    'Skrifaðu hvaða fjórir hópar eru á hverri hendnimiðju. Hver sameindanna er ekki hendin og hvers vegna?',
  ],
  parts: SEARCHED[id].map(({ name }) => `{${name}}`),
  solution: [
    'Teikningarnar eru hér fyrir ofan. Hendnimiðjurnar eru dökkgrænar á þeim.',
    ...SEARCHED[id].map(
      ({ name, centres }, index) =>
        `${'abc'[index]}) {${name}}: ${COUNTS[centres.length]}. ${SETS[id][index].why}`
    ),
    `{${SEARCHED[id].find(({ centres }) => centres.length === 0)!.name}} er ekki hendin, því að þar er ekkert kolefni með fjóra ólíka hópa.`,
  ],
  checks: [
    { id: 'teikning', text: 'Sameindirnar þrjár eru rétt teiknaðar eftir nöfnunum.' },
    { id: 'merkt', text: 'Hver hendnimiðja er merkt og engin önnur kolefni.' },
    { id: 'hopar', text: 'Hóparnir fjórir eru skrifaðir við hverja hendnimiðju.' },
    { id: 'ekki', text: 'Ég skrifa hvers vegna ein sameindin er ekki hendin.' },
  ],
});

// ------------------------------------------------- 2. a pair of mirror images

interface Pair {
  /** As it opens a sentence, and in the genitive: `handhverfum seríns`. */
  name: string;
  genitive: string;
  formula: string;
  drawing: Fischer;
  groups: string;
}
export const PAIRS: Readonly<Record<string, Pair>> = {
  spegilmynd: {
    name: 'Mjólkursýra',
    genitive: 'mjólkursýru',
    formula: 'CH₃CH(OH)COOH',
    drawing: { top: 'COOH', bottom: 'CH₃', crossings: [{ left: 'H', right: 'OH' }] },
    groups: 'H, OH, CH₃ og COOH',
  },
  'spegilmynd-2': {
    name: 'Glýseraldehýð',
    genitive: 'glýseraldehýðs',
    formula: 'CH₂(OH)CH(OH)CHO',
    drawing: { top: 'CHO', bottom: 'CH₂OH', crossings: [{ left: 'H', right: 'OH' }] },
    groups: 'H, OH, CH₂OH og CHO',
  },
  'spegilmynd-3': {
    name: 'Serín',
    genitive: 'seríns',
    formula: 'HOCH₂CH(NH₂)COOH',
    drawing: { top: 'COOH', bottom: 'CH₂OH', crossings: [{ left: 'NH₂', right: 'H' }] },
    groups: 'H, NH₂, CH₂OH og COOH',
  },
};

function pairTask(id: string): PaperTask {
  const { name, genitive, formula, drawing, groups } = PAIRS[id];
  return {
    id,
    heading: 'Teiknaðu handhverfur',
    task: [`${name} er {${formula}}. Efnið er til sem tvær handhverfur.`],
    parts: [
      'Hvaða kolefni er hendnimiðja og hvaða fjórir hópar eru á því?',
      `Teiknaðu báðar handhverfurnar sem kross, með ${drawing.top} efst og ${drawing.bottom} neðst.`,
      'Skiptu á tveimur hópum á annarri teikningunni. Hvað færðu? Skiptu svo aftur á einhverjum tveimur. Hvað færðu þá?',
      `Í tveimur glösum eru lausnir af handhverfum ${genitive} með sama styrk, sín í hvoru. Hvernig er hægt að sjá að lausnirnar eru ekki eins?`,
    ],
    solution: [
      `a) Kolefnið í miðjunni. Á því eru ${groups}.`,
      'b) Teikningarnar eru hér fyrir ofan. Þær eru spegilmyndir og falla ekki saman.',
      'c) Ein skipti gefa hina handhverfuna. Tvenn skipti gefa aftur sömu sameindina og í upphafi, þótt teikningin geti litið öðruvísi út.',
      'd) Með skautuðu ljósi. Önnur lausnin snýr því til hægri og hin jafnmikið til vinstri. Suðumark og eðlismassi eru eins og segja ekkert.',
    ],
    checks: [
      { id: 'hopar', text: 'Hóparnir fjórir á hendnimiðjunni eru skrifaðir.' },
      {
        id: 'kross',
        text: 'Krossarnir eru eins nema hvað skipt er á hópunum til hægri og vinstri.',
      },
      { id: 'skipti', text: 'Ein skipti gefa handhverfuna og tvenn skipti sömu sameind.' },
      { id: 'ljos', text: 'Ég nefni skautað ljós og að lausnirnar snúi því hvor í sína áttina.' },
    ],
  };
}

// ------------------------------------------------- 3. two smells

const SMELL: PaperTask = {
  id: 'lykt',
  heading: 'Hvers vegna er lyktin ekki eins?',
  task: [
    'Karvón er lyktarefni í plöntum og til sem tvær handhverfur. Önnur lyktar eins og kúmen og hin eins og grænmynta. Suðumark þeirra er það sama.',
    'Í nefinu eru prótein sem lyktarefni setjast í. Þau eru líka hendin.',
  ],
  parts: [
    'Hvers vegna er suðumark handhverfanna það sama?',
    'Hvers vegna lykta þær samt ekki eins? Teiknaðu skýringarmynd með próteini og báðum handhverfunum.',
    'Nefndu hlut úr daglegu lífi sem passar aðeins við aðra af tveimur spegilmyndum. Útskýrðu hvað er líkt með honum og próteininu.',
  ],
  solution: [
    'a) Í báðum handhverfunum eru sömu atómin og sömu tengin. Kraftarnir á milli sameindanna eru því jafnsterkir og suðumarkið það sama.',
    'b) Próteinið hefur ákveðna lögun með sæti fyrir hvern hóp. Ef einn hópur situr á sínum stað í báðum handhverfunum lenda tveir hinna á víxl. Þess vegna passar aðeins önnur handhverfan í hvert prótein. Hin passar í annað prótein og heilinn skynjar aðra lykt. Myndin er hér fyrir ofan.',
    'c) Til dæmis hægri hönd og hægri hanski. Hendurnar eru spegilmyndir hvor af annarri en aðeins önnur þeirra passar í hanskann. Hanskinn er hendinn eins og próteinið.',
  ],
  checks: [
    { id: 'tengi', text: 'Ég nefni að sömu atóm og sömu tengi séu í báðum handhverfunum.' },
    { id: 'protein', text: 'Ég nefni að próteinið sé líka hendið.' },
    { id: 'mynd', text: 'Á myndinni passar önnur handhverfan í próteinið en hin ekki.' },
    { id: 'daemi', text: 'Dæmið mitt er um hlut sem passar aðeins við aðra spegilmyndina.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  Object.keys(SETS).map(centresTask),
  Object.keys(PAIRS).map(pairTask),
  SMELL,
];
