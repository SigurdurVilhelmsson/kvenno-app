import type { ReviewTopic } from '@shared/components/Sections';

import {
  atom,
  choice,
  configuration,
  heating,
  heatOfGrams,
  hess,
  ion,
  likeNoble,
  nameOf,
  oxidationNumber,
  profileEnthalpy,
  rateConstant,
  rateLaw,
  slowBarrier,
  whichIsSlow,
} from './make';
import { PRACTISED } from './practised';

/**
 * The two mixed sets. The topics and their share follow the kinds of task the class's practice
 * test and final test ask for; every question and number is the game's own, since the tests are
 * confidential. Three variants of each topic, one drawn per run.
 */
const SIGN: ReviewTopic = {
  id: 'sign',
  practised: PRACTISED.sign,
  variants: [
    choice({
      id: 'formerki-hitnar',
      prompt: 'Tveimur lausnum er blandað í glasi og glasið hitnar. Hvað á við um hvarfið?',
      hint: 'Hvaðan kemur varminn sem hitar glasið?',
      options: [
        {
          id: 'right',
          text: 'Það er útvermið og ΔH < 0',
          correct: true,
          why: 'Hvarfið gefur frá sér varma og hann hitar lausnina og glasið. Vermi kerfisins lækkar, svo ΔH < 0.',
        },
        {
          id: 'sign',
          text: 'Það er útvermið og ΔH > 0',
          why: 'Kerfið gefur frá sér varma. Hækkar vermi þess þá eða lækkar?',
        },
        {
          id: 'reversed',
          text: 'Það er innvermið og ΔH > 0',
          why: 'Innvermið hvarf tekur til sín varma. Hvað yrði þá um hita glassins?',
        },
        {
          id: 'both',
          text: 'Það er innvermið og ΔH < 0',
          why: 'Fer varminn inn í hvarfið eða út úr því þegar glasið hitnar?',
        },
      ],
    }),
    choice({
      id: 'formerki-uppgufun',
      prompt: 'Vatn gufar upp af húðinni og hún kólnar. Hvað á við um uppgufunina?',
      hint: 'Hvaðan fær vatnið varmann sem þarf til að gufa upp?',
      options: [
        {
          id: 'right',
          text: 'Hún er innvermin og ΔH > 0',
          correct: true,
          why: 'Vatnið tekur varma frá húðinni til að gufa upp. Vermi þess hækkar, svo ΔH > 0.',
        },
        {
          id: 'sign',
          text: 'Hún er innvermin og ΔH < 0',
          why: 'Vatnið tekur til sín varma. Hækkar vermi þess þá eða lækkar?',
        },
        {
          id: 'reversed',
          text: 'Hún er útvermin og ΔH < 0',
          why: 'Útvermið ferli gefur varma til umhverfisins. Hvað yrði þá um húðina?',
        },
        {
          id: 'both',
          text: 'Hún er útvermin og ΔH > 0',
          why: 'Fer varminn til húðarinnar eða frá henni þegar hún kólnar?',
        },
      ],
    }),
    choice({
      id: 'formerki-snuid',
      prompt:
        'H₂(g) + Cl₂(g) → 2HCl(g) hefur ΔH = −184,6 kJ. Hvert er ΔH fyrir HCl(g) → ½H₂(g) + ½Cl₂(g)?',
      hint: 'Tvennt hefur breyst í jöfnunni: áttin og fjöldi móla.',
      options: [
        {
          id: 'right',
          text: '+92,3 kJ',
          correct: true,
          why: 'Jöfnunni er snúið við, svo formerkið breytist. Stuðlarnir eru helmingi lægri, svo ΔH helmingast.',
        },
        {
          id: 'sign',
          text: '−92,3 kJ',
          why: 'Jöfnunni var snúið við. Hvað verður þá um formerkið?',
        },
        {
          id: 'half',
          text: '+184,6 kJ',
          why: 'Formerkið er rétt. Hve mörg mól af HCl eru í jöfnunni?',
        },
        {
          id: 'double',
          text: '+369,2 kJ',
          why: 'Formerkið er rétt. Eru mólin fleiri eða færri en í fyrri jöfnunni?',
        },
      ],
    }),
  ],
};

const GRAMS: ReviewTopic = {
  id: 'grams',
  practised: PRACTISED.grams,
  variants: [
    heatOfGrams({
      id: 'gromm-eten',
      reaction: {
        left: [
          [1, 'C₂H₄', 'g'],
          [3, 'O₂', 'g'],
        ],
        right: [
          [2, 'CO₂', 'g'],
          [2, 'H₂O', 'l'],
        ],
      },
      formula: 'C₂H₄',
      grams: 5,
      told: '5,00 g af eteni, C₂H₄, brenna',
    }),
    heatOfGrams({
      id: 'gromm-jarn',
      reaction: {
        left: [
          [4, 'Fe', 's'],
          [3, 'O₂', 'g'],
        ],
        right: [[2, 'Fe₂O₃', 's']],
      },
      formula: 'Fe',
      grams: 10,
      told: '10,0 g af járni í handhitara ryðga',
    }),
    heatOfGrams({
      id: 'gromm-h2s',
      reaction: {
        left: [
          [2, 'H₂S', 'g'],
          [3, 'O₂', 'g'],
        ],
        right: [
          [2, 'SO₂', 'g'],
          [2, 'H₂O', 'g'],
        ],
      },
      formula: 'H₂S',
      grams: 8,
      told: '8,00 g af H₂S brenna',
    }),
  ],
};

const HEAT: ReviewTopic = {
  id: 'heat',
  practised: PRACTISED.heat,
  variants: [
    heating({
      id: 'varmi-vatn',
      prompt: '350 g af vatni eru hituð úr 12,0 °C í 90,0 °C. Hve mikinn varma þarf?',
      grams: 350,
      specificHeat: 4.184,
      from: 12,
      to: 90,
    }),
    heating({
      id: 'varmi-kopar',
      prompt:
        'Koparpottur er 800 g og hitnar úr 21,0 °C í 175,0 °C. Hve mikinn varma tekur hann til sín?',
      grams: 800,
      specificHeat: 0.385,
      from: 21,
      to: 175,
    }),
    heating({
      id: 'varmi-lausn',
      prompt:
        'Hvarf fer fram í 150 g af lausn og hún hitnar úr 20,0 °C í 33,0 °C. Hve mikill varmi fer í lausnina?',
      grams: 150,
      specificHeat: 4.184,
      from: 20,
      to: 33,
    }),
  ],
};

const HESS: ReviewTopic = {
  id: 'hess',
  practised: PRACTISED.hess,
  variants: [
    hess({
      id: 'hess-co',
      target: {
        left: [
          [2, 'C', 's'],
          [1, 'O₂', 'g'],
        ],
        right: [[2, 'CO', 'g']],
      },
      given: [
        {
          reaction: {
            left: [
              [1, 'C', 's'],
              [1, 'O₂', 'g'],
            ],
            right: [[1, 'CO₂', 'g']],
          },
          times: 2,
        },
        {
          reaction: {
            left: [
              [2, 'CO', 'g'],
              [1, 'O₂', 'g'],
            ],
            right: [[2, 'CO₂', 'g']],
          },
          times: -1,
        },
      ],
      why: 'Fyrri jafnan er tvöfölduð og þeirri seinni snúið við. Þá styttist 2CO₂ út.',
    }),
    hess({
      id: 'hess-no2',
      target: {
        left: [
          [2, 'NO', 'g'],
          [1, 'O₂', 'g'],
        ],
        right: [[2, 'NO₂', 'g']],
      },
      given: [
        {
          reaction: {
            left: [
              [1, 'N₂', 'g'],
              [2, 'O₂', 'g'],
            ],
            right: [[2, 'NO₂', 'g']],
          },
          times: 1,
        },
        {
          reaction: {
            left: [
              [1, 'N₂', 'g'],
              [1, 'O₂', 'g'],
            ],
            right: [[2, 'NO', 'g']],
          },
          times: -1,
        },
      ],
      why: 'Fyrri jafnan er óbreytt og þeirri seinni snúið við. Þá styttist N₂ út.',
    }),
    hess({
      id: 'hess-so3',
      target: {
        left: [
          [2, 'S', 's'],
          [3, 'O₂', 'g'],
        ],
        right: [[2, 'SO₃', 'g']],
      },
      given: [
        {
          reaction: {
            left: [
              [1, 'S', 's'],
              [1, 'O₂', 'g'],
            ],
            right: [[1, 'SO₂', 'g']],
          },
          times: 2,
        },
        {
          reaction: {
            left: [
              [2, 'SO₂', 'g'],
              [1, 'O₂', 'g'],
            ],
            right: [[2, 'SO₃', 'g']],
          },
          times: 1,
        },
      ],
      why: 'Fyrri jafnan er tvöfölduð og sú seinni óbreytt. Þá styttist 2SO₂ út.',
    }),
  ],
};

const NAMES: ReviewTopic = {
  id: 'names',
  practised: PRACTISED.names,
  variants: [
    nameOf('nafn-butanol', 'CC(O)CC', 'Fjögurra kolefna keðja með OH á næstysta kolefninu.', [
      {
        id: 'right',
        text: 'bútan-2-ól',
        correct: true,
        why: 'Keðjan er fjögur kolefni og OH-hópurinn á kolefni 2 þegar talið er frá nær endanum.',
      },
      { id: 'far', text: 'bútan-3-ól', why: 'Byrjaðu að telja hinum megin. Hvor talan er lægri?' },
      {
        id: 'length',
        text: 'própan-2-ól',
        why: 'Teldu kolefnin. Hvert horn og hver endi er kolefni.',
      },
      {
        id: 'family',
        text: 'bútan-2-on',
        why: 'Endingin -on er fyrir ketón, C=O. Hvaða hópur er hér?',
      },
    ]),
    nameOf('nafn-metylpentan', 'CC(C)CCC', 'Greinótt keðja með einföldum tengjum.', [
      {
        id: 'right',
        text: '2-metýlpentan',
        correct: true,
        why: 'Lengsta keðjan er fimm kolefni og metýlhópurinn er á kolefni 2 frá nær endanum.',
      },
      {
        id: 'far',
        text: '4-metýlpentan',
        why: 'Byrjaðu að telja hinum megin. Hvor talan er lægri?',
      },
      {
        id: 'length',
        text: '2-metýlbútan',
        why: 'Teldu lengstu keðjuna aftur, frá enda til enda.',
      },
      {
        id: 'all',
        text: 'hexan',
        why: 'Kolefnin eru sex, en þau eru ekki öll í einni óslitinni keðju.',
      },
    ]),
    nameOf('nafn-penten', 'C=CCCC', 'Fimm kolefna keðja með tvítengi í endanum.', [
      {
        id: 'right',
        text: 'pent-1-en',
        correct: true,
        why: 'Keðjan er fimm kolefni og tvítengið byrjar á kolefni 1.',
      },
      { id: 'far', text: 'pent-4-en', why: 'Byrjaðu að telja hinum megin. Hvor talan er lægri?' },
      {
        id: 'family',
        text: 'pent-1-ýn',
        why: 'Endingin -ýn er fyrir þrítengi. Hve margar línur eru í tenginu?',
      },
      {
        id: 'length',
        text: 'bút-1-en',
        why: 'Teldu kolefnin. Hvert horn og hver endi er kolefni.',
      },
    ]),
  ],
};

const CONFIG: ReviewTopic = {
  id: 'config',
  practised: PRACTISED.config,
  variants: [
    configuration(
      'skipan-v',
      'vanadíns, V (Z = 23),',
      atom(23),
      'V hefur 23 rafeindir. Argon geymir 18, tvær fara í 4s og þrjár í 3d.',
      [
        { text: '[Ar] 3d⁵', why: 'Hvort fyllist á undan, 4s eða 3d?' },
        { text: '[Ar] 4s² 4p³', why: 'Hvaða svigrúm fyllast næst á eftir 4s?' },
        { text: '[Ar] 4s² 3d⁵', why: 'Teldu rafeindirnar. Hér eru þær 25.' },
      ]
    ),
    configuration(
      'skipan-co',
      'kóbalt(II)jónarinnar, Co²⁺ (Z = 27),',
      ion(27, 2),
      'Co hefur [Ar] 4s² 3d⁷. Rafeindirnar tvær fara úr 4s, svo eftir er 3d⁷.',
      [
        { text: '[Ar] 4s² 3d⁵', why: 'Úr hvoru hvolfinu fara rafeindirnar fyrst, 3. eða 4.?' },
        { text: '[Ar] 4s² 3d⁷', why: 'Þetta er atómið Co. Hve margar rafeindir hefur jónin?' },
        { text: '[Ar] 4s² 3d⁹', why: 'Jákvæð jón hefur misst rafeindir, ekki bætt þeim við sig.' },
      ]
    ),
    configuration(
      'skipan-ge',
      'germaníums, Ge (Z = 32),',
      atom(32),
      'Ge hefur 32 rafeindir. Argon geymir 18, tvær fara í 4s, tíu í 3d og tvær í 4p.',
      [
        { text: '[Ar] 4s² 4p²', why: 'Teldu rafeindirnar. Hér eru þær 22. Hvaða svigrúm vantar?' },
        { text: '[Ar] 4s² 4d¹⁰ 4p²', why: 'Hvert er fyrsta hvolfið sem hefur d-svigrúm?' },
        { text: '[Ar] 4s² 3d¹²', why: 'Hve margar rafeindir komast mest fyrir í 3d?' },
      ]
    ),
  ],
};

const IONS: ReviewTopic = {
  id: 'ions',
  practised: PRACTISED.ions,
  variants: [
    likeNoble('jon-ar', { name: 'argon', z: 18 }, [
      { symbol: 'Ca²⁺', z: 20, charge: 2 },
      { symbol: 'Mg²⁺', z: 12, charge: 2 },
      { symbol: 'Br⁻', z: 35, charge: -1 },
      { symbol: 'Al³⁺', z: 13, charge: 3 },
    ]),
    likeNoble('jon-kr', { name: 'krypton', z: 36 }, [
      { symbol: 'Se²⁻', z: 34, charge: -2 },
      { symbol: 'S²⁻', z: 16, charge: -2 },
      { symbol: 'K⁺', z: 19, charge: 1 },
      { symbol: 'I⁻', z: 53, charge: -1 },
    ]),
    likeNoble('jon-xe', { name: 'xenon', z: 54 }, [
      { symbol: 'Ba²⁺', z: 56, charge: 2 },
      { symbol: 'Sr²⁺', z: 38, charge: 2 },
      { symbol: 'Br⁻', z: 35, charge: -1 },
      { symbol: 'Rb⁺', z: 37, charge: 1 },
    ]),
  ],
};

const RATE: ReviewTopic = {
  id: 'rate',
  practised: PRACTISED.rate,
  variants: [
    rateLaw(
      {
        id: 'hradi-21',
        equation: 'X + Y → Z',
        orders: [2, 1],
        k: 4,
        start: [0.15, 0.15],
        times: [2, 2],
      },
      [
        [1, 1],
        [1, 2],
        [2, 0],
      ]
    ),
    rateLaw(
      {
        id: 'hradi-11',
        equation: '2X + Y → Z',
        orders: [1, 1],
        k: 0.8,
        start: [0.25, 0.25],
        times: [2, 3],
      },
      [
        [2, 1],
        [1, 2],
        [1, 0],
      ]
    ),
    rateLaw(
      {
        id: 'hradi-02',
        equation: 'X + Y → Z',
        orders: [0, 2],
        k: 1.5,
        start: [0.4, 0.4],
        times: [2, 2],
      },
      [
        [1, 1],
        [1, 2],
        [0, 1],
      ]
    ),
  ],
};

const K: ReviewTopic = {
  id: 'k',
  practised: PRACTISED.rate,
  variants: [
    rateConstant({ id: 'k-3', orders: [1, 2], k: 6, at: [0.4, 0.25] }),
    rateConstant({ id: 'k-2', orders: [1, 1], k: 0.4, at: [0.25, 0.3] }),
    rateConstant({ id: 'k-1', orders: [1, 0], k: 0.05, at: [0.6, 0.35] }),
  ],
};

const PROFILE: ReviewTopic = {
  id: 'profile',
  practised: PRACTISED.profile,
  variants: [
    slowBarrier('orkurit-ea', [0, 45, 25, 85, -15]),
    profileEnthalpy('orkurit-dh', [0, 70, 30, 50, -45]),
    whichIsSlow('orkurit-skref', [0, 55, -5, 65, 35, 80, 20]),
  ],
};

const OXIDATION: ReviewTopic = {
  id: 'oxidation',
  practised: PRACTISED.oxidation,
  variants: [
    oxidationNumber({
      id: 'oxun-cr',
      of: 'króms',
      formula: 'K₂CrO₄',
      charge: 0,
      known: [
        { symbol: 'K', count: 2, number: 1 },
        { symbol: 'O', count: 4, number: -2 },
      ],
      wrong: [2, 4, 8],
    }),
    oxidationNumber({
      id: 'oxun-cl',
      of: 'klórs',
      formula: 'ClO₃⁻',
      charge: -1,
      known: [{ symbol: 'O', count: 3, number: -2 }],
      wrong: [-1, 6, 7],
    }),
    oxidationNumber({
      id: 'oxun-s',
      of: 'brennisteins',
      formula: 'H₂SO₃',
      charge: 0,
      known: [
        { symbol: 'H', count: 2, number: 1 },
        { symbol: 'O', count: 3, number: -2 },
      ],
      wrong: [-2, 2, 6],
    }),
  ],
};

const REDOX: ReviewTopic = {
  id: 'redox',
  practised: PRACTISED.redox,
  variants: [
    choice({
      id: 'redox-zn',
      prompt: 'Zn(s) + 2Ag⁺(aq) → Zn²⁺(aq) + 2Ag(s). Hvert efnanna er oxarinn?',
      hint: 'Oxarinn tekur við rafeindum. Hvort hvarfefnanna gerir það?',
      options: [
        {
          id: 'right',
          text: 'Ag⁺',
          correct: true,
          why: 'Ag⁺ fer úr +1 í 0. Það tekur við rafeindum frá Zn, afoxast og er því oxarinn.',
        },
        {
          id: 'zn',
          text: 'Zn',
          why: 'Oxunartala Zn hækkar. Gefur það frá sér rafeindir eða tekur við þeim?',
        },
        { id: 'zn2', text: 'Zn²⁺', why: 'Zn²⁺ er myndefni. Oxarinn er annað hvarfefnanna.' },
        { id: 'ag', text: 'Ag', why: 'Ag er myndefni. Oxarinn er annað hvarfefnanna.' },
      ],
    }),
    choice({
      id: 'redox-cl',
      prompt: 'Cl₂(g) + 2I⁻(aq) → 2Cl⁻(aq) + I₂(s). Hvað oxast?',
      hint: 'Það sem oxast missir rafeindir. Hvaða oxunartala hækkar?',
      options: [
        {
          id: 'right',
          text: 'I⁻',
          correct: true,
          why: 'Oxunartala joðs fer úr −1 í 0. Hún hækkar, svo I⁻ missir rafeindir og oxast.',
        },
        { id: 'cl2', text: 'Cl₂', why: 'Oxunartala klórs fer úr 0 í −1. Er það oxun eða afoxun?' },
        { id: 'cl', text: 'Cl⁻', why: 'Cl⁻ er myndefni. Það sem oxast er annað hvarfefnanna.' },
        { id: 'i2', text: 'I₂', why: 'I₂ er myndefni. Það sem oxast er annað hvarfefnanna.' },
      ],
    }),
    choice({
      id: 'redox-al',
      prompt:
        '2Al(s) + 3Cu²⁺(aq) → 2Al³⁺(aq) + 3Cu(s). Hve margar rafeindir flytjast í hvarfinu eins og það er skrifað?',
      inOrder: true,
      hint: 'Hve margar rafeindir missir hvert Al-atóm, og hve mörg eru þau?',
      options: [
        { id: '2', text: '2', why: 'Hver Cu²⁺ tekur við tveimur. Hve margar eru jónirnar?' },
        { id: '3', text: '3', why: 'Hvert Al missir þrjár. Hve mörg eru atómin?' },
        { id: '5', text: '5', why: 'Rafeindirnar sem Al missir eru þær sömu og Cu²⁺ tekur við.' },
        {
          id: '6',
          text: '6',
          correct: true,
          why: 'Tvö Al-atóm missa þrjár rafeindir hvort, alls 6. Þrjár Cu²⁺ taka við tveimur hver, líka alls 6.',
        },
      ],
    }),
  ],
};

const lonePairs = (id: string, formula: string, central: string, right: number, why: string) =>
  choice({
    id,
    prompt: `Hve mörg ótengd rafeindapör eru á ${central} í ${formula}?`,
    inOrder: true,
    hint: 'Teiknaðu Lewis-myndina á blað. Teldu fyrst allar gildisrafeindirnar.',
    options: ['Ekkert', 'Eitt', 'Tvö', 'Þrjú'].map((text, n) => ({
      id: String(n),
      text,
      correct: n === right,
      why:
        n === right
          ? why
          : 'Teldu gildisrafeindirnar aftur og athugaðu hvort hvert atóm hefur fullt áttuhvolf, eða tvær rafeindir ef það er H.',
    })),
  });

const LEWIS: ReviewTopic = {
  id: 'lewis',
  practised: PRACTISED.lewis,
  variants: [
    lonePairs(
      'lewis-h2s',
      'H₂S',
      'S-atóminu',
      2,
      'Gildisrafeindirnar eru 8. Fjórar fara í tengin tvö og hinar fjórar eru tvö ótengd pör á S.'
    ),
    lonePairs(
      'lewis-pcl3',
      'PCl₃',
      'P-atóminu',
      1,
      'Gildisrafeindirnar eru 26. Sex fara í tengin þrjú, 18 eru á Cl-atómunum og tvær eru eftir á P.'
    ),
    lonePairs(
      'lewis-cs2',
      'CS₂',
      'C-atóminu',
      0,
      'Gildisrafeindirnar eru 16. C myndar tvítengi við hvort S og hefur þá fullt áttuhvolf án ótengdra para.'
    ),
  ],
};

const POLAR: ReviewTopic = {
  id: 'polar',
  practised: PRACTISED.polar,
  variants: [
    choice({
      id: 'logun-bcl3',
      prompt: 'Hver er sameindabygging BCl₃ og er sameindin skautuð?',
      hint: 'Teldu svæði rafeindaþéttleika á miðatóminu. Vega tvískautsvægi tengjanna hvert annað upp?',
      options: [
        {
          id: 'right',
          text: 'Þríhyrningslaga flatt, óskautuð',
          correct: true,
          why: 'B hefur þrjú tengi og ekkert ótengt par. Tengin eru skautuð en vega hvert annað upp.',
        },
        {
          id: 'polar',
          text: 'Þríhyrningslaga flatt, skautuð',
          why: 'Lögunin er rétt. Leggðu saman tvískautsvægi tengjanna þriggja.',
        },
        {
          id: 'pyramid',
          text: 'Þríhyrningslaga pýramídi, skautuð',
          why: 'Pýramídi hefur ótengt par á miðatóminu. Hve margar gildisrafeindir hefur B?',
        },
        {
          id: 'tetra',
          text: 'Ferflötungur, óskautuð',
          why: 'Ferflötungur hefur fjögur tengi. Hve mörg eru þau hér?',
        },
      ],
    }),
    choice({
      id: 'logun-chcl3',
      prompt: 'Hver er sameindabygging CHCl₃ og er sameindin skautuð?',
      hint: 'Teldu svæði rafeindaþéttleika á C. Eru öll tengin eins?',
      options: [
        {
          id: 'right',
          text: 'Ferflötungur, skautuð',
          correct: true,
          why: 'C hefur fjögur tengi. Eitt er C–H og þrjú C–Cl, svo tvískautsvægi þeirra vega ekki hvert annað upp.',
        },
        {
          id: 'nonpolar',
          text: 'Ferflötungur, óskautuð',
          why: 'Lögunin er rétt. Eru öll tengin fjögur eins?',
        },
        {
          id: 'pyramid',
          text: 'Þríhyrningslaga pýramídi, skautuð',
          why: 'Teldu tengi miðatómsins aftur. H er líka tengt því.',
        },
        {
          id: 'flat',
          text: 'Þríhyrningslaga flatt, óskautuð',
          why: 'Teldu svæði rafeindaþéttleika á C. Hve mörg eru þau?',
        },
      ],
    }),
    choice({
      id: 'logun-sf2',
      prompt: 'Hver er sameindabygging SF₂ og er sameindin skautuð?',
      hint: 'Hve mörg ótengd pör eru á S? Hvaða áhrif hafa þau á lögunina?',
      options: [
        {
          id: 'right',
          text: 'Bogin, skautuð',
          correct: true,
          why: 'S hefur tvö tengi og tvö ótengd pör, svo sameindin er bogin. Tvískautsvægi tengjanna vega þá ekki hvort annað upp.',
        },
        {
          id: 'linear',
          text: 'Línuleg, óskautuð',
          why: 'Teldu gildisrafeindirnar. Eru ótengd pör á S?',
        },
        {
          id: 'nonpolar',
          text: 'Bogin, óskautuð',
          why: 'Lögunin er rétt. Í hvaða átt vísa tvískautsvægi tengjanna tveggja?',
        },
        {
          id: 'pyramid',
          text: 'Þríhyrningslaga pýramídi, skautuð',
          why: 'Pýramídi hefur þrjú tengi. Hve mörg eru þau hér?',
        },
      ],
    }),
  ],
};

const FORCES: ReviewTopic = {
  id: 'forces',
  practised: PRACTISED.forces,
  variants: [
    choice({
      id: 'kraftar-etanol',
      prompt: 'Efnin hafa svipaðan mólmassa. Hvert þeirra hefur hæst suðumark?',
      hint: 'Hvaða kraftar verka milli sameinda hvers efnis?',
      options: [
        {
          id: 'right',
          text: 'CH₃CH₂OH',
          correct: true,
          why: 'H er tengt O, svo sameindirnar mynda vetnistengi sín á milli. Þau eru sterkari en kraftarnir í hinum efnunum.',
        },
        {
          id: 'ether',
          text: 'CH₃OCH₃',
          why: 'Sameindin er skautuð. Er H tengt beint við O í henni?',
        },
        {
          id: 'propane',
          text: 'CH₃CH₂CH₃',
          why: 'Hér verka aðeins London-kraftar. Eru sterkari kraftar í einhverju hinna efnanna?',
        },
      ],
    }),
    choice({
      id: 'kraftar-halogenar',
      prompt: 'Hvert þessara efna hefur hæst suðumark?',
      hint: 'Allar sameindirnar eru óskautaðar. Hvað ræður þá styrk kraftanna?',
      options: [
        {
          id: 'right',
          text: 'I₂',
          correct: true,
          why: 'Hér verka aðeins London-kraftar. I₂ hefur flestar rafeindir, svo rafeindaský þess skautast mest og kraftarnir eru sterkastir.',
        },
        { id: 'br2', text: 'Br₂', why: 'Er einhver sameindanna með fleiri rafeindir?' },
        {
          id: 'cl2',
          text: 'Cl₂',
          why: 'Hvernig breytast London-kraftar þegar rafeindunum fjölgar?',
        },
        {
          id: 'f2',
          text: 'F₂',
          why: 'F₂ hefur fæstar rafeindir. Hvernig eru London-kraftarnir þá?',
        },
      ],
    }),
    choice({
      id: 'kraftar-vetnistengi',
      prompt: 'Í hvaða efni verka vetnistengi milli sameindanna?',
      hint: 'Vetnistengi krefst þess að H sé tengt beint við tiltekin atóm. Hver eru þau?',
      options: [
        {
          id: 'right',
          text: 'CH₃NH₂',
          correct: true,
          why: 'H er tengt beint við N og ótengt rafeindapar er á N í næstu sameind.',
        },
        { id: 'fluoride', text: 'CH₃F', why: 'F er í sameindinni, en við hvaða atóm er H tengt?' },
        {
          id: 'aldehyde',
          text: 'CH₃CHO',
          why: 'O er í sameindinni, en við hvaða atóm er H tengt?',
        },
        {
          id: 'sulfide',
          text: 'H₂S',
          why: 'H er tengt S. Er það eitt atómanna sem mynda vetnistengi?',
        },
      ],
    }),
  ],
};

export const MID_TITLE = 'Fyrir æfingaprófið';
export const MID_TOPICS: readonly ReviewTopic[] = [
  SIGN,
  GRAMS,
  HEAT,
  HESS,
  NAMES,
  RATE,
  K,
  PROFILE,
  CONFIG,
  IONS,
  OXIDATION,
  REDOX,
];

export const FINAL_TITLE = 'Fyrir lokaprófið';
export const FINAL_TOPICS: readonly ReviewTopic[] = [
  GRAMS,
  HEAT,
  HESS,
  NAMES,
  RATE,
  K,
  CONFIG,
  IONS,
  REDOX,
  LEWIS,
  POLAR,
  FORCES,
];
