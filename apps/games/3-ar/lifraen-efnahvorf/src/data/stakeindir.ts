import type { PredictionOption } from '@shared/components';

import type { Monomer } from '../engine/radicals';
import type { MoleculeChoice } from './moleculeChoice';

export const STAKEINDIR_TITLE = '8. Stakeindir og fjölliður';

export const LIGHT_PREDICTION: {
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
} = {
  setup:
    'CH₄ og Cl₂ eru saman í lokuðu íláti í myrkri og ekkert gerist. Svo er kveikt á sterku ljósi og efnin hvarfast hratt. Tengjaorka {C–H} er 415 kJ/mól og tengjaorka {Cl–Cl} er 243 kJ/mól.',
  question: 'Hvað gerir ljósið í fyrsta skrefinu?',
  options: [
    { id: 'klor', label: 'Það klýfur Cl₂ í tvö klóratóm' },
    { id: 'metan', label: 'Það klýfur CH₄ í CH₃ og H' },
    { id: 'jonir', label: 'Það breytir Cl₂ í Cl⁺ og Cl⁻' },
  ],
  outcome: 'klor',
  explanation:
    '{Cl–Cl} er veikara tengið, svo það rofnar fyrst. Hvort klóratóm heldur einni rafeind úr parinu. Eind með staka rafeind heitir {stakeind} og er skrifuð með punkti: Cl•.',
};

/** How many CH₃Cl the student makes before the chain may end. */
export const WANTED = 3;

export const CHAIN_PAGE = {
  heading: 'Fylgdu einu klóratómi',
  body: 'Ljós hefur klofið Cl₂ og nú er eitt Cl• á ferð. Veldu hverju stakeindin mætir. Búðu til þrjár sameindir af CH₃Cl og stöðvaðu svo keðjuna.',
  tooSoon: 'Keðjan stöðvaðist. Kveiktu aftur á ljósinu og reyndu að ná þremur CH₃Cl.',
  found:
    'Stakeind sem mætir venjulegri sameind skilur alltaf eftir nýja stakeind. Þess vegna dugar eitt Cl• í margar sameindir af CH₃Cl. Keðjan stöðvast fyrst þegar tvær stakeindir mætast og staku rafeindirnar verða að pari.',
};

export const MONOMERS: readonly Monomer[] = [
  {
    id: 'eten',
    name: 'eten',
    halves: ['CH₂', 'CH₂'],
    polymer: 'pólýetýlen',
    use: 'notað í plastpoka og slöngur',
  },
  {
    id: 'kloreten',
    name: 'klóreten',
    halves: ['CH₂', 'CHCl'],
    polymer: 'PVC',
    use: 'notað í rör og gólfdúka',
  },
  {
    id: 'tetrafluoreten',
    name: 'tetraflúoreten',
    halves: ['CF₂', 'CF₂'],
    polymer: 'Teflon',
    use: 'notað á steikarpönnur',
  },
];

export const POLYMER_PAGE = {
  heading: 'Keðja sem lengist',
  body: 'Stakeindin R• mætir sameind með tvítengi. Bættu við einliðum og fylgstu með stöku rafeindinni. Prófaðu öll þrjú efnin.',
  found:
    'Í hvert sinn opnast eitt {π-tengi}. Önnur rafeindin fer í nýja tengið og hin verður eftir á endanum, svo keðjan getur lengst áfram. Sama einingin endurtekur sig og efnið heitir {fjölliða}.',
};

export const RADICAL_ITEMS: readonly MoleculeChoice[] = [
  {
    id: 'hvad-er',
    prompt: 'Hver þessara einda er stakeind?',
    options: [
      {
        id: 'atom',
        text: 'Cl•',
        correct: true,
        why: 'Klóratómið hefur sjö gildisrafeindir. Þrjú pör og ein stök.',
      },
      {
        id: 'anjon',
        text: 'Cl⁻',
        why: 'Klóríðjónin hefur átta gildisrafeindir og þær eru allar í pörum.',
      },
      {
        id: 'katjon',
        text: 'Cl⁺',
        why: 'Hér vantar heilt par upp á áttuhvolfið, en engin rafeind er stök.',
      },
      {
        id: 'sameind',
        text: 'Cl₂',
        why: 'Í sameindinni eru allar rafeindir í pörum, líka þær í tenginu.',
      },
    ],
    hint: 'Teldu gildisrafeindir hverrar eindar. Klór hefur sjö. Er talan slétt eða oddatala?',
  },
  {
    id: 'upphaf',
    prompt: 'Hvert þessara skrefa kemur keðjunni af stað?',
    options: [
      {
        id: 'klofnun',
        text: 'Cl₂ → 2Cl•',
        correct: true,
        why: 'Engin stakeind er fyrir en tvær verða til. Þetta er upphafsskrefið og það þarf ljós.',
      },
      {
        id: 'metan',
        text: 'Cl• + CH₄ → HCl + CH₃•',
        why: 'Hér er stakeind fyrir, svo keðjan er þegar farin af stað.',
      },
      {
        id: 'klor',
        text: 'CH₃• + Cl₂ → CH₃Cl + Cl•',
        why: 'Hér er stakeind fyrir, svo keðjan er þegar farin af stað.',
      },
      {
        id: 'lok',
        text: 'CH₃• + Cl• → CH₃Cl',
        why: 'Hér eru tvær stakeindir fyrir og engin eftir á.',
      },
    ],
    hint: 'Teldu stakeindirnar vinstra og hægra megin við örina.',
  },
  {
    id: 'framhald',
    prompt: 'Cl• + CH₃CH₃ → HCl + CH₃CH₂•. Hvers konar skref er þetta?',
    inOrder: true,
    options: [
      {
        id: 'upphaf',
        text: 'Upphafsskref',
        why: 'Í upphafsskrefi er engin stakeind vinstra megin við örina.',
      },
      {
        id: 'framhald',
        text: 'Framhaldsskref',
        correct: true,
        why: 'Ein stakeind hverfur og ný verður til, svo keðjan heldur áfram.',
      },
      {
        id: 'lok',
        text: 'Lokaskref',
        why: 'Í lokaskrefi er engin stakeind hægra megin við örina.',
      },
    ],
    hint: 'Teldu stakeindirnar vinstra og hægra megin við örina.',
  },
  {
    id: 'lok',
    prompt: 'Hvert þessara skrefa stöðvar keðju?',
    options: [
      {
        id: 'butan',
        text: 'CH₃CH₂• + CH₃CH₂• → CH₃CH₂CH₂CH₃',
        correct: true,
        why: 'Tvær stakeindir mætast og staku rafeindirnar mynda tengi. Engin stakeind er eftir.',
      },
      {
        id: 'brom',
        text: 'Br₂ → 2Br•',
        why: 'Hér verða til tvær stakeindir. Þá fer keðja af stað.',
      },
      {
        id: 'vetni',
        text: 'Br• + CH₃CH₃ → HBr + CH₃CH₂•',
        why: 'Hér er enn ein stakeind eftir og hún hvarfast áfram.',
      },
      {
        id: 'etyl',
        text: 'CH₃CH₂• + Br₂ → CH₃CH₂Br + Br•',
        why: 'Hér er enn ein stakeind eftir og hún hvarfast áfram.',
      },
    ],
    hint: 'Leitaðu að skrefi þar sem engin stakeind er eftir hægra megin við örina.',
  },
  {
    id: 'stodugleiki',
    prompt: 'Hver þessara stakeinda er stöðugust?',
    options: [
      {
        id: 'metyl',
        text: 'CH₃•',
        why: 'Hér er ekkert kolefni við hliðina á því sem hefur stöku rafeindina.',
      },
      {
        id: 'etyl',
        text: 'CH₃CH₂•',
        why: 'Þetta er 1° stakeind. Er einhver með fleiri kolefni í kring?',
      },
      {
        id: 'isopropyl',
        text: '(CH₃)₂CH•',
        why: 'Þetta er 2° stakeind. Er einhver með fleiri kolefni í kring?',
      },
      {
        id: 'tert',
        text: '(CH₃)₃C•',
        correct: true,
        why: 'Þetta er 3° stakeind. Röðin er sú sama og hjá katjónum: 3° > 2° > 1° > metýl.',
      },
    ],
    hint: 'Kolefni vantar eina rafeind upp á áttuhvolfið. Kolefnin í kring bæta það upp að hluta, alveg eins og hjá katjónum.',
  },
  {
    id: 'hvar',
    prompt: 'Br• tekur vetni af bútani. Hvar losnar vetnið helst?',
    smiles: 'CCCC',
    options: [
      {
        id: 'midja',
        text: 'Af öðru kolefninu í miðjunni',
        correct: true,
        why: 'Þá verður til 2° stakeind, sem er stöðugri en 1°. Myndefnið verður mest 2-brómbútan.',
      },
      {
        id: 'endi',
        text: 'Af öðru endakolefninu',
        why: 'Þá verður til 1° stakeind. Er hægt að fá stöðugri stakeind?',
      },
      {
        id: 'jafnt',
        text: 'Jafnt af þeim öllum',
        why: 'Stakeindirnar sem verða eftir eru misstöðugar, svo kolefnin eru ekki jafngild.',
      },
    ],
    hint: 'Hvers konar stakeind verður eftir þegar vetni fer af endakolefni? En af kolefni í miðjunni?',
  },
  {
    id: 'eining',
    prompt: 'Própen, {CH₂=CHCH₃}, myndar fjölliðu. Hver er endurtekna einingin?',
    options: [
      {
        id: 'rett',
        text: '–CH₂–CH(CH₃)–',
        correct: true,
        why: 'Kolefnin tvö í tvítenginu fara í keðjuna en CH₃ verður hliðarhópur. Fjölliðan heitir pólýprópýlen.',
      },
      {
        id: 'bein',
        text: '–CH₂–CH₂–CH₂–',
        why: 'Hér eru öll þrjú kolefnin í keðjunni. Aðeins kolefnin í tvítenginu mynda ný tengi.',
      },
      {
        id: 'tvitengi',
        text: '–CH=C(CH₃)–',
        why: 'Hér er tvítengið enn til staðar. Það opnast þegar keðjan lengist.',
      },
    ],
    hint: 'Opnaðu tvítengið og láttu hvort kolefni þess fá eitt nýtt tengi út á við. Allt annað helst á sínum stað.',
  },
  {
    id: 'einlida',
    prompt: 'Hluti af fjölliðu er –CH₂–CCl₂–CH₂–CCl₂–. Hver er einliðan?',
    options: [
      {
        id: 'rett',
        text: 'CH₂=CCl₂',
        correct: true,
        why: 'Endurtekna einingin er –CH₂–CCl₂–. Í einliðunni er tvítengi á milli kolefnanna tveggja.',
      },
      {
        id: 'mettud',
        text: 'CH₃–CHCl₂',
        why: 'Hér er ekkert tvítengi til að opna, svo efnið getur ekki lengt keðjuna.',
      },
      {
        id: 'samhverf',
        text: 'CHCl=CHCl',
        why: 'Hér er eitt klór á hvoru kolefni. Skoðaðu hvernig klórin raðast í keðjunni.',
      },
      {
        id: 'fjogur',
        text: 'CCl₂=CCl₂',
        why: 'Hér er klór á báðum kolefnunum en í keðjunni er það á öðru hverju.',
      },
    ],
    hint: 'Finndu tvö kolefni sem endurtaka sig og settu tvítengi á milli þeirra.',
  },
  {
    id: 'pi-tengi',
    prompt: 'Hvað verður um {π-tengið} í einliðunni þegar keðjan lengist?',
    options: [
      {
        id: 'opnast',
        text: 'Það opnast og ný eintengi myndast út á við',
        correct: true,
        why: 'Önnur rafeindin fer í σ-tengi við keðjuna og hin verður eftir á endanum.',
      },
      {
        id: 'helst',
        text: 'Það helst í fjölliðunni',
        why: 'Kolefnin í keðjunni hafa þá of mörg tengi. Teldu tengi hvers kolefnis.',
      },
      {
        id: 'vetni',
        text: 'Það rofnar og vetni sest á kolefnin',
        why: 'Engu vetni er bætt við. Einliðan fer öll í keðjuna.',
      },
    ],
    hint: 'Teldu tengi hvers kolefnis í keðjunni. Þau eiga að vera fjögur.',
  },
];
