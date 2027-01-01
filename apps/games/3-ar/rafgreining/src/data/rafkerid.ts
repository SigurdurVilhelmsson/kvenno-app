import { inVersions, type PracticeItem } from '@shared/components';

/**
 * 1. Rafkerið: which electrode is which when a power supply drives the cell, where the ions go
 * and what forms in a molten salt, where nothing competes with the salt's own ions.
 */
export const RAFKERID_TITLE = '1. Rafkerið';

export const RAFKERID_ITEMS: readonly PracticeItem[] = [
  {
    id: 'katoda',
    kind: 'choice',
    prompt: 'Hvort raftroðið er katóða?',
    given: 'Spennugjafinn dælir rafeindum í raftroðið til hægri.',
    hint: 'Hvað verður um jón sem tekur við rafeindum?',
    options: [
      {
        id: 'h-afoxun',
        text: 'Það hægra, því þar verður afoxun',
        correct: true,
        why: 'Jónir í kerinu taka þar við rafeindunum sem dælt er inn. Afoxun verður alltaf við katóðuna.',
      },
      {
        id: 'h-oxun',
        text: 'Það hægra, því þar verður oxun',
        why: 'Rafeindum er dælt þangað. Hvort oxast eða afoxast efni sem tekur við rafeindum?',
      },
      {
        id: 'v-afoxun',
        text: 'Það vinstra, því þar verður afoxun',
        why: 'Rafeindir eru sogaðar þaðan. Hvort missir eða fær efni rafeindir þar?',
      },
      {
        id: 'v-oxun',
        text: 'Það vinstra, því þar verður oxun',
        why: 'Þar verður oxun, en hvað heitir raftroðið þar sem oxun verður?',
      },
    ],
  },
  {
    id: 'sameiginlegt',
    kind: 'choice',
    prompt: 'Hvað er eins í galvaníkeri og rafkeri?',
    hint: 'Nöfnin á raftroðunum fara eftir því sem gerist við þau.',
    options: [
      {
        id: 'oxun',
        text: 'Oxun verður við anóðuna',
        correct: true,
        why: 'Nöfnin fylgja hvarfinu: oxun við anóðu og afoxun við katóðu. Formerkin víxlast hins vegar.',
      },
      {
        id: 'minus',
        text: 'Anóðan er neikvætt hlaðin',
        why: 'Það á við um galvaníker. Hvort dælir spennugjafi rafeindum í anóðuna eða sogar þær þaðan?',
      },
      {
        id: 'sjalfgengt',
        text: 'Hvarfið í kerinu er sjálfgengt',
        why: 'Til hvers er þá spennugjafinn í rafkerinu?',
      },
      {
        id: 'orka',
        text: 'Kerið gefur frá sér raforku',
        why: 'Annað þeirra gefur raforku og hitt notar hana. Hvort gerir hvað?',
      },
    ],
  },
  {
    id: 'jonir',
    kind: 'choice',
    prompt: 'Hvert fara jónirnar í bráðnu MgCl₂?',
    given: 'Raftroðið til vinstri er tengt við mínus á spennugjafanum og það hægra við plús.',
    options: [
      {
        id: 'rett',
        text: 'Mg²⁺ til vinstri og Cl⁻ til hægri',
        correct: true,
        why: 'Katjónir dragast að katóðunni, sem er neikvætt hlaðin hér, og anjónir að anóðunni.',
      },
      {
        id: 'ofugt',
        text: 'Mg²⁺ til hægri og Cl⁻ til vinstri',
        why: 'Raftroðið til vinstri er neikvætt hlaðið. Hvor jónin dregst að því?',
      },
      {
        id: 'badar',
        text: 'Báðar til vinstri, þangað sem rafeindirnar fara',
        why: 'Jónirnar hafa gagnstæða hleðslu. Geta þær dregist að sama raftroði?',
      },
      {
        id: 'virinn',
        text: 'Þær fara um vírinn að spennugjafanum',
        why: 'Hvaða eindir bera strauminn í vírnum og hvaða eindir í bráðinni?',
      },
    ],
  },
  {
    id: 'mg',
    kind: 'choice',
    prompt: 'Hvaða hálfhvarf verður við katóðuna í bráðnu MgCl₂?',
    options: [
      {
        id: 'mg-afoxast',
        text: 'Mg²⁺ + 2e⁻ → Mg',
        correct: true,
        why: 'Mg²⁺ er eina katjónin í bráðinni og hver jón þarf tvær rafeindir.',
      },
      {
        id: 'mg-oxast',
        text: 'Mg → Mg²⁺ + 2e⁻',
        why: 'Hér missir magnesíum rafeindir. Hvort gerist það við katóðu eða anóðu?',
      },
      {
        id: 'cl-oxast',
        text: '2Cl⁻ → Cl₂ + 2e⁻',
        why: 'Þetta gerist í kerinu, en það er oxun. Við hvort raftroðið er hún?',
      },
      {
        id: 'cl-afoxast',
        text: 'Cl₂ + 2e⁻ → 2Cl⁻',
        why: 'Ekkert Cl₂ er í kerinu í upphafi. Hvaða jón í bráðinni getur tekið við rafeindum?',
      },
    ],
  },
  {
    id: 'pbbr2',
    kind: 'choice',
    prompt: 'Bráðið PbBr₂ er rafgreint. Hvað myndast við anóðuna?',
    options: [
      {
        id: 'br2',
        text: 'Bróm, Br₂',
        correct: true,
        why: 'Br⁻ missir þar rafeindir: {2Br⁻ → Br₂ + 2e⁻}. Brún brómgufa stígur upp.',
      },
      {
        id: 'pb',
        text: 'Blý, Pb',
        why: 'Pb²⁺ verður að blýi með því að taka við rafeindum. Við hvort raftroðið gerist það?',
      },
      {
        id: 'brom-jon',
        text: 'Brómíðjónir, Br⁻',
        why: 'Þær eru í bráðinni fyrir. Hvað verður um þær þegar þær missa rafeind?',
      },
      {
        id: 'h2',
        text: 'Vetni, H₂',
        why: 'Saltið er bráðið og ekkert vatn í kerinu. Hvaðan ætti vetnið að koma?',
      },
    ],
  },
  inVersions(
    'hlutfall',
    [
      { na: 4, words: 'Fjögur' },
      { na: 6, words: 'Sex' },
      { na: 10, words: 'Tíu' },
    ],
    ({ na, words }) => ({
      prompt: `Hve mörg mól af klórgasi myndast á móti {${na} mólum} af natríum?`,
      given: 'Bráðið NaCl er rafgreint.\nNa⁺ + e⁻ → Na\n2Cl⁻ → Cl₂ + 2e⁻',
      hint: `Hve margar rafeindir fara um kerið fyrir {${na} mól} af natríum?`,
      tolerance: 0,
      fields: [{ label: 'Cl₂', unit: 'mól', answer: na / 2 }],
      slip: ([typed]) =>
        typed === na
          ? 'Hve margar rafeindir losna þegar ein Cl₂-sameind myndast?'
          : typed === na * 2
            ? 'Hver Cl₂-sameind losar tvær rafeindir. Þarf þá fleiri eða færri sameindir en natríumatóm?'
            : 'Katóðan tekur við jafnmörgum rafeindum og losna við anóðuna. Teldu þær fyrst.',
      worked: `${words} mól af Na⁺ taka við {${na} mólum} af rafeindum. Hvert mól af Cl₂ gefur tvö, svo {${na} / 2 = ${na / 2} mól} myndast.`,
    })
  ),
  {
    id: 'formerki',
    kind: 'choice',
    prompt: 'Hvarf gengur aðeins ef það er knúið með rafgreiningu. Hvað á við um það?',
    options: [
      {
        id: 'rett',
        text: 'E° er neikvætt og ΔG° jákvætt',
        correct: true,
        why: 'Hvarfið er ekki sjálfgengt. Spennugjafinn þarf að gefa meiri spennu en E° er að stærð.',
      },
      {
        id: 'baedi-plus',
        text: 'E° og ΔG° eru bæði jákvæð',
        why: 'Skoðaðu formerkin í {ΔG° = −nFE°}. Geta þau verið eins?',
      },
      {
        id: 'baedi-minus',
        text: 'E° og ΔG° eru bæði neikvæð',
        why: 'Hvert er formerki ΔG° þegar hvarf er ekki sjálfgengt?',
      },
      {
        id: 'ofugt',
        text: 'E° er jákvætt og ΔG° neikvætt',
        why: 'Þannig er hvarf sem gengur af sjálfu sér. Þarf þá að knýja það?',
      },
    ],
  },
  {
    id: 'hledsla',
    kind: 'choice',
    prompt: 'Hvað gerist þegar rafhlaða er hlaðin?',
    hint: 'Hleðslutækið er spennugjafi.',
    options: [
      {
        id: 'ofugt',
        text: 'Hvarfið í rafhlöðunni er knúið öfuga leið',
        correct: true,
        why: 'Rafhlaðan er þá rafker. Efnin sem eyddust við notkun myndast aftur.',
      },
      {
        id: 'rafeindir',
        text: 'Rafhlaðan fyllist af rafeindum',
        why: 'Jafnmargar rafeindir fara út um annað raftroðið og inn um hitt. Hvað geymir þá orkuna?',
      },
      {
        id: 'hradar',
        text: 'Sama hvarf gengur hraðar en við notkun',
        why: 'Við notkun eyðast efnin sem gefa orkuna. Hvernig verða þau til aftur?',
      },
      {
        id: 'hiti',
        text: 'Hitinn frá tækinu kemur hvarfinu af stað',
        why: 'Rafhlaðan hitnar þegar hún er hlaðin, en hvað leggur hleðslutækið til?',
      },
    ],
  },
];
