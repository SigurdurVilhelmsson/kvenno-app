import type { PracticeItem } from '@shared/components';

import { decayConstant, near, shareLeft, tHalf } from '../engine/sundrun';

/**
 * 3. Virkni og mælingar: how many decays a second a sample has, what a Geiger counter counts,
 * and which isotope suits what is to be followed (21.4–21.5 in the class's book).
 */
export const VIRKNI_TITLE = '3. Virkni og mælingar';

const PER_MINUTE = 4500;
const BQ = PER_MINUTE / 60;
const TC_LEFT = 800 * shareLeft(9, tHalf('Tc-99m'));
const COUNTED = 340;
const BACKGROUND = 40;
const LATER = (COUNTED - BACKGROUND) / 2 + BACKGROUND;
const ATOMS = 2e12;
const K_HOUR = decayConstant(tHalf('Tc-99m'));
const ACTIVITY = (K_HOUR / 3600) * ATOMS;

export const VIRKNI_ITEMS: readonly PracticeItem[] = [
  {
    id: 'bq',
    kind: 'number',
    prompt: 'Í sýni verða {4500 sundranir} á mínútu. Hver er virknin í bekerelum?',
    tolerance: 0,
    fields: [{ label: 'Virkni', unit: 'Bq', answer: BQ, percent: 1, digits: 0 }],
    slip: ([typed]) =>
      near(typed, PER_MINUTE * 60)
        ? 'Hér er margfaldað með 60. Eru sundranirnar fleiri eða færri á sekúndu en á mínútu?'
        : near(typed, PER_MINUTE)
          ? 'Þetta er fjöldinn á mínútu. Við hvaða tíma miðast bekerel?'
          : 'Bekerel er fjöldi sundrana á sekúndu.',
    worked: '{4500 / 60 = 75} sundranir á sekúndu, sem eru {75 Bq}.',
  },
  {
    id: 'helmingur',
    kind: 'choice',
    prompt: 'Geislavirku sýni er skipt í tvo jafna hluta. Hvað á við um hvorn hluta?',
    options: [
      {
        id: 'baedi',
        text: 'Bæði virknin og helmingunartíminn helmingast',
        why: 'Kjarnarnir eru færri, en breytast líkurnar á að hver þeirra sundrist?',
      },
      {
        id: 'virkni',
        text: 'Virknin helmingast en ekki helmingunartíminn',
        correct: true,
        why: 'Virknin er k · N. Kjarnarnir eru helmingi færri en k er það sama og helmingunartíminn fer aðeins eftir k.',
      },
      {
        id: 'timi',
        text: 'Helmingunartíminn helmingast en ekki virknin',
        why: 'Virknin er k · N. Hvor stærðin breytist þegar sýninu er skipt?',
      },
      {
        id: 'hvorugt',
        text: 'Hvorki virknin né helmingunartíminn breytist',
        why: 'Hvor hluti hefur aðeins helminginn af kjörnunum. Verða þá jafnmargar sundranir í honum á sekúndu?',
      },
    ],
  },
  {
    id: 'teknetin',
    kind: 'number',
    prompt: 'Klukkan 8 er virkni teknetíums-99m í sprautu {800 MBq}. Hver er hún klukkan 17?',
    given: 'Helmingunartíminn er {6,0 klst.}',
    tolerance: 0,
    fields: [{ label: 'Virkni', unit: 'MBq', answer: TC_LEFT, percent: 2, digits: 0 }],
    slip: ([typed]) =>
      near(typed, 800 * (1 - 9 / 12))
        ? 'Hér er reiknað með að virknin minnki jafnmikið á hverri klukkustund. Gerir hún það?'
        : near(typed, 800 - TC_LEFT)
          ? 'Þetta er það sem virknin hefur minnkað um. Hver er hún þá?'
          : near(typed, 400) || near(typed, 200)
            ? 'Níu klukkustundir eru ekki heill fjöldi helmingunartíma. Notaðu jöfnuna.'
            : 'Virknin er í réttu hlutfalli við N, svo hana má setja í jöfnuna í stað N.',
    worked: `{k = 0,1155 klst⁻¹} og {kt = 1,04}, svo {e^(−1,04) = 0,354} af virkninni eru eftir. Það eru {${Math.round(TC_LEFT)} MBq}.`,
  },
  {
    id: 'bakgrunnur',
    kind: 'number',
    prompt: 'Hvað telur neminn á mínútu þegar einn helmingunartími er liðinn?',
    given: `Geiger-nemi telur {${COUNTED}} á mínútu hjá sýninu, en {${BACKGROUND}} á mínútu þegar ekkert sýni er nálægt.`,
    hint: 'Geislun er alls staðar í umhverfinu. Hve mikið af talningunni kemur frá sýninu?',
    tolerance: 0,
    fields: [{ label: 'Talning', unit: 'á mínútu', answer: LATER, percent: 1, digits: 0 }],
    slip: ([typed]) =>
      near(typed, COUNTED / 2)
        ? 'Hér helmingast líka geislunin frá umhverfinu. Gerir hún það þótt sýnið sundrist?'
        : near(typed, (COUNTED - BACKGROUND) / 2)
          ? 'Þetta er geislunin frá sýninu einu. Hvað mælir neminn fleira?'
          : 'Skiptu talningunni í tvennt: það sem kemur frá sýninu og það sem kemur frá umhverfinu. Hvor hlutinn helmingast?',
    worked: `Frá sýninu koma {${COUNTED} − ${BACKGROUND} = 300} á mínútu, sem verða 150. Umhverfið gefur áfram {${BACKGROUND}}, svo neminn telur {${LATER}}.`,
  },
  {
    id: 'atom',
    kind: 'number',
    prompt: 'Hver er virkni sýnis með {2,0 × 10¹²} atómum af teknetíumi-99m?',
    given: '{t½ = 6,0 klst. = 21 600 s}. Virknin er {A = k · N}.',
    tolerance: 0,
    fields: [{ label: 'A', unit: 'Bq', answer: ACTIVITY, percent: 3, scientific: true, digits: 2 }],
    slip: ([typed]) =>
      near(typed, K_HOUR * ATOMS)
        ? 'Hér er k á klukkustund. Bekerel er fjöldi sundrana á sekúndu.'
        : near(typed, ATOMS / 21600)
          ? 'Hér er reiknað með k = 1/t½. Hvaða tala á að standa í teljaranum?'
          : 'Reiknaðu fyrst k úr helmingunartímanum í sekúndum og margfaldaðu svo með fjölda atóma.',
    worked:
      '{k = 0,693 / 21 600 s = 3,2 × 10⁻⁵ s⁻¹}, svo {A = 3,2 × 10⁻⁵ · 2,0 × 10¹² = 6,4 × 10⁷ Bq}.',
  },
  {
    id: 'mynd',
    kind: 'choice',
    prompt:
      'Læknir þarf mynd af líffæri. Efni er sprautað í sjúklinginn og nemi utan við líkamann mælir geislunina. Hvaða samsæta hentar best?',
    options: [
      {
        id: 'alfa',
        text: 'Alfageislar, helmingunartími {6 klst.}',
        why: 'Tíminn er góður. Hve langt kemst alfaeind í gegnum vef?',
      },
      {
        id: 'stutt',
        text: 'Gammageislar, helmingunartími {0,5 s}',
        why: 'Geislunin kemst út úr líkamanum. Hve mikið er eftir þegar efnið er komið í líffærið?',
      },
      {
        id: 'gott',
        text: 'Gammageislar, helmingunartími {6 klst.}',
        correct: true,
        why: 'Gammageislar komast út úr líkamanum. Tíminn dugar fyrir myndatökuna og nær allt er horfið eftir nokkra daga. Þetta á við teknetíum-99m.',
      },
      {
        id: 'langt',
        text: 'Gammageislar, helmingunartími {30 ár}',
        why: 'Geislunin kemst út úr líkamanum. Hve lengi væri sjúklingurinn geislavirkur?',
      },
    ],
  },
  {
    id: 'sporefni',
    kind: 'choice',
    prompt:
      'Planta fær áburð sem er blandaður svolitlum fosfór-32. Hvers vegna sýnir geislunin líka hvert venjulegur fosfór fer í plöntunni?',
    options: [
      {
        id: 'smitar',
        text: 'Geislunin gerir allan fosfór í plöntunni geislavirkan',
        why: 'Betageislun gerir aðra kjarna ekki geislavirka. Hvað eiga samsætur sama frumefnis sameiginlegt?',
      },
      {
        id: 'eins',
        text: 'Samsætur sama frumefnis hvarfast eins',
        correct: true,
        why: 'Efnahvörf ráðast af rafeindunum og þær eru jafnmargar í báðum. Samsæta sem er notuð svona heitir geislavirkt sporefni.',
      },
      {
        id: 'thyngri',
        text: 'Fosfór-32 er þyngri og dregur hinn með sér',
        why: 'Atómin eru laus hvert frá öðru í áburðinum. Hvað ræður því hvernig fosfór hvarfast?',
      },
      {
        id: 'verdur',
        text: 'Fosfór-32 verður að venjulegum fosfór þegar hann sundrast',
        why: 'Við betasundrun fjölgar róteindunum um eina. Er þetta þá enn fosfór?',
      },
    ],
  },
  {
    id: 'nemi',
    kind: 'choice',
    prompt: 'Hvað verður til þess að straumur fer um Geiger-nemann?',
    options: [
      {
        id: 'jonar',
        text: 'Geislunin jónar gasið í rörinu',
        correct: true,
        why: 'Rafeindirnar og jónirnar fara hvorar að sínu raftroði. Hver straumpúls er ein talning.',
      },
      {
        id: 'hitar',
        text: 'Geislunin hitar vírinn í rörinu',
        why: 'Ein eind hitar vírinn ekki svo að mælist. Hvað gerir hún við atómin sem hún rekst á?',
      },
      {
        id: 'festist',
        text: 'Geislavirkir kjarnar setjast á vírinn',
        why: 'Kjarnarnir sitja eftir í sýninu. Það er geislunin sem fer inn í rörið.',
      },
      {
        id: 'straumur',
        text: 'Geislunin er sjálf rafstraumur sem fer inn í vírinn',
        why: 'Neminn telur líka gammageisla og þeir eru óhlaðnir.',
      },
    ],
  },
];
