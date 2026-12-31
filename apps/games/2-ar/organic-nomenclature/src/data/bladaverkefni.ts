import { type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The
 * molecules are this game's own. Never take a task or a
 * number from a class test, which is confidential.
 */

/** A drawing in an answer: its name, and one line of SMILES for `LineView`. */
export interface Drawn {
  name: string;
  smiles: string;
  tag?: string;
}

export const DRAWN: readonly Drawn[] = [
  { tag: 'a', name: '3-etýl-2-metýlhexan', smiles: 'CC(C)C(CC)CCC' },
  { tag: 'b', name: 'pent-2-ýn', smiles: 'CC#CCC' },
  { tag: 'c', name: '3-metýlbútan-2-on', smiles: 'CC(C)C(C)=O' },
];

export const TEIKNA: PaperTask = {
  id: 'teikna',
  heading: 'Frá nafni að mynd',
  task: ['Teiknaðu grindarmynd af hverju efni.'],
  parts: DRAWN.map(({ name }) => name),
  solution: [
    'Ég byrja aftast í nafninu. Þar stendur lengsta keðjan og virknihópurinn. Síðan bæti ég hliðarhópunum á.',
    'a) Hexan er sex kolefna keðja. Metýlhópur er á kolefni 2 og etýlhópur á kolefni 3.',
    'b) Pent er fimm kolefna keðja. Þrítengið byrjar á kolefni 2, svo það er á milli kolefna 2 og 3. Keðjan er bein við þrítengið.',
    'c) Bútan er fjögurra kolefna keðja. Endingin -on segir að þetta er ketón og að C=O er á kolefni 2. Metýlhópur er á kolefni 3.',
  ],
  checks: [
    { id: 'kedja', text: 'Lengsta keðjan hefur jafn mörg kolefni og nafnið segir.' },
    { id: 'saeti', text: 'Hver hliðarhópur og hvert fjöltengi er á réttu kolefni.' },
    { id: 'etyl', text: 'Etýlhópurinn hefur tvö kolefni en metýlhópurinn eitt.' },
    { id: 'fjogur', text: 'Ekkert kolefni hefur fleiri en fjögur tengi.' },
  ],
};

export const PENTANES: readonly Drawn[] = [
  { name: 'pentan', smiles: 'CCCCC' },
  { name: '2-metýlbútan', smiles: 'CC(C)CC' },
  { name: '2,2-dímetýlprópan', smiles: 'CC(C)(C)C' },
];

export const THRJU_EFNI: PaperTask = {
  id: 'thrju-efni',
  heading: 'Ein formúla, þrjú efni',
  task: ['Þrjú ólík efni hafa sameindaformúluna C₅H₁₂.'],
  parts: ['Teiknaðu efnin þrjú.', 'Gefðu þeim nafn.'],
  solution: [
    'a) Ég stytti lengstu keðjuna um eitt kolefni í einu og set kolefnin sem losna á keðjuna sem hliðarhópa.',
    'Fimm kolefni í röð: engir hliðarhópar.',
    'Fjögur í röð: einn metýlhópur. Hann getur aðeins verið á kolefni 2. Á enda keðjunnar yrði hann hluti af henni, og kolefni 3 er kolefni 2 talið frá hinum endanum.',
    'Þrjú í röð: tveir metýlhópar, báðir á kolefni 2.',
    'b) Nöfnin eru pentan, 2-metýlbútan og 2,2-dímetýlprópan.',
  ],
  checks: [
    { id: 'fimm', text: 'Hver mynd hefur fimm kolefni og tólf vetni.' },
    { id: 'olik', text: 'Engar tvær myndir eru sama efnið, teiknað á annan hátt.' },
    { id: 'nafn', text: 'Hvert nafn er byggt á lengstu keðjunni á myndinni.' },
    { id: 'di', text: 'Ég skrifaði bæði sætisnúmerin og dí- í 2,2-dímetýlprópan.' },
  ],
};

export const CORRECTED: readonly Drawn[] = [
  { tag: 'a', name: '3-metýlpentan', smiles: 'CCC(C)CC' },
  { tag: 'b', name: '2-metýlpentan', smiles: 'CC(C)CCC' },
  { tag: 'c', name: 'pent-1-en', smiles: 'C=CCCC' },
];

export const RONG_NOFN: PaperTask = {
  id: 'rong-nofn',
  heading: 'Finndu villuna í nafninu',
  task: [
    'Hægt er að teikna efni eftir þessum nöfnum en ekkert þeirra er rétt nafn. Teiknaðu hvert efni, útskýrðu villuna og skrifaðu rétta nafnið.',
  ],
  parts: ['2-etýlbútan', '4-metýlpentan', 'pent-4-en'],
  solution: [
    'a) Lengsta keðjan er ekki bútan. Ef talið er í gegnum etýlhópinn fást fimm kolefni í röð. Metýlhópur er þá á kolefni 3 og rétta nafnið er 3-metýlpentan.',
    'b) Talið er frá röngum enda. Hliðarhópurinn á að fá lægsta mögulega númer. Frá hinum endanum er hann á kolefni 2 og rétta nafnið er 2-metýlpentan.',
    'c) Hér er líka talið frá röngum enda. Tvítengið á að fá lægsta mögulega númer. Það byrjar á kolefni 1 og rétta nafnið er pent-1-en.',
  ],
  checks: [
    { id: 'mynd', text: 'Ég teiknaði hvert efni eins og ranga nafnið lýsir því.' },
    { id: 'kedja', text: 'Ég leitaði að lengstu keðjunni, líka fyrir horn.' },
    { id: 'endi', text: 'Ég taldi frá báðum endum og bar númerin saman.' },
    { id: 'skyring', text: 'Ég skrifaði hver villan er, ekki aðeins rétta nafnið.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [TEIKNA, THRJU_EFNI, RONG_NOFN];
