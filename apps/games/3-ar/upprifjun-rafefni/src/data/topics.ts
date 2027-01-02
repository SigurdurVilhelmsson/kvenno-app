import type { ReviewTopic } from '@shared/components/Sections';
import { atomConfig, ionConfig, shorthand } from '@shared/engine/electrons';

import {
  amountLeft,
  bindingPerNucleon,
  carbonAge,
  cellVoltage,
  diluted,
  effective,
  electrode,
  freeEnergy,
  leftAfter,
  likelyDecay,
  notation,
  pick,
  plated,
  seriesSteps,
  slater,
} from './make';
import { PRACTISED } from './practised';

/**
 * The three mixed sets, one for each chapter test of the course. The topics and their share
 * follow the kinds of task those tests ask for; every question and number is the game's own,
 * since the tests are confidential. Three variants of each topic, one drawn per run.
 */
type Topic = keyof typeof PRACTISED;
const topic = (id: Topic, ...variants: ReviewTopic['variants']): ReviewTopic => ({
  id,
  practised: PRACTISED[id],
  variants,
});

// ------------------------------------------------- lotubundnir eiginleikar

const atom = (z: number) => shorthand(atomConfig(z));
const ion = (z: number, charge: number) => shorthand(ionConfig(z, charge));
const FILL_HINT =
  'Teldu rafeindirnar fyrst. Þegar jón myndast úr hliðarmálmi fara 4s-rafeindirnar á undan.';

export const PERIODIC_TITLE = 'Fyrir prófið úr lotubundnum eiginleikum';
export const PERIODIC_TOPICS: readonly ReviewTopic[] = [
  topic(
    'config',
    pick({
      id: 'skipan-ni',
      prompt: 'Hver er rafeindaskipan Ni²⁺?',
      hint: FILL_HINT,
      right: [ion(28, 2), 'Nikkel hefur 28 rafeindir. Tvær fara úr 4s og átta eru eftir í 3d.'],
      wrong: [
        ['[Ar] 4s² 3d⁶', 'Fjöldinn er réttur. Úr hvaða undirhvolfi fara rafeindirnar fyrst?'],
        [atom(28), 'Þetta er rafeindaskipan atómsins. Hve margar rafeindir vantar í jónina?'],
      ],
    }),
    pick({
      id: 'skipan-br',
      prompt: 'Hver er rafeindaskipan Br í grunnástandi?',
      hint: 'Eftir 4s kemur 3d og svo 4p. Hve margar rafeindir rúmast í hverju?',
      right: [atom(35), 'Bróm hefur 35 rafeindir. Argon gefur 18, 4s tvær, 3d tíu og 4p fimm.'],
      wrong: [
        ['[Ar] 4s² 4p⁵', 'Hér eru 25 rafeindir. Hvaða undirhvolf vantar á milli 4s og 4p?'],
        [
          '[Ar] 4s² 4d¹⁰ 4p⁵',
          'Fjöldinn er réttur. Á hvaða hvolfi er d-undirhvolfið í fjórðu lotu?',
        ],
      ],
    }),
    pick({
      id: 'skipan-se',
      prompt: 'Hve margar óparaðar rafeindir eru í Se í grunnástandi?',
      hint: 'Selen er í flokki 16. Hve margar rafeindir eru þá í 4p og hvernig raðast þær á svigrúmin þrjú?',
      right: [
        'Tvær',
        'Í 4p eru fjórar rafeindir í þremur svigrúmum. Eitt par myndast og tvær rafeindir eru stakar.',
      ],
      wrong: [
        ['Engin', 'Teiknaðu kassana þrjá í 4p. Hvernig raðast fjórar rafeindir í þá?'],
        ['Fjórar', 'Í 4p eru aðeins þrjú svigrúm. Geta fjórar rafeindir þá allar verið stakar?'],
        ['Sex', 'Þetta er fjöldi gildisrafeinda. Hverjar þeirra eru paraðar?'],
      ],
    })
  ),
  topic('zeff', effective('zeff-cl', 17), effective('zeff-mg', 12), effective('zeff-n', 7)),
  topic('slater', slater('slater-p', 15), slater('slater-o', 8), slater('slater-al', 13)),
  topic(
    'size',
    pick({
      id: 'staerd-ca',
      prompt: 'Hvaða atóm er stærst?',
      hint: 'Atóm stækka niður eftir flokki. Hvað gerist frá vinstri til hægri í lotu?',
      right: [
        'Ca',
        'Ysta hvolf kalsíums er það fjórða en hin eru með gildisrafeindir á þriðja hvolfi.',
      ],
      wrong: [
        ['Mg', 'Magnesíum er í sama flokki og kalsíum en ofar. Hvort þeirra hefur fleiri hvolf?'],
        ['S', 'Virk kjarnhleðsla hækkar til hægri í lotunni. Stækka atómin eða minnka þá?'],
      ],
    }),
    pick({
      id: 'staerd-rod',
      prompt: 'Í hvaða röð stækka atómin?',
      hint: 'Berðu saman tvö og tvö. Hver þeirra eru í sama flokki og hver í sömu lotu?',
      right: [
        'F < Cl < Na',
        'F er á öðru hvolfi. Cl og Na eru í þriðju lotu og þar er Na lengst til vinstri, svo að það er stærst.',
      ],
      wrong: [
        ['Cl < F < Na', 'F og Cl eru í sama flokki. Hvort þeirra hefur fleiri hvolf?'],
        ['F < Na < Cl', 'Na og Cl eru í sömu lotu. Í hvora átt hækkar virk kjarnhleðsla?'],
        ['Na < Cl < F', 'Röðin er öfug. Hvort heldur kjarninn fastar í rafeindirnar í F eða Na?'],
      ],
    }),
    pick({
      id: 'staerd-hvers-vegna',
      prompt: 'Hvers vegna minnka atómin frá Li til Ne?',
      hint: 'Hvað bætist við í kjarnanum og hvað á ysta hvolfinu í hverju skrefi?',
      right: [
        'Virk kjarnhleðsla hækkar og dregur rafeindirnar nær',
        'Í hverju skrefi bætist róteind í kjarnann. Nýja rafeindin fer á sama hvolf og skermar lítið.',
      ],
      wrong: [
        ['Rafeindunum fækkar', 'Rafeindirnar eru þrjár í Li og tíu í Ne.'],
        ['Hvolfunum fækkar', 'Gildisrafeindirnar eru á öðru hvolfi í þeim öllum.'],
        ['Kjarnarafeindirnar verða fleiri', 'Þær eru tvær í þeim öllum. Hvað breytist þá?'],
      ],
    })
  ),
  {
    id: 'ions',
    practised: PRACTISED.size,
    variants: [
      pick({
        id: 'jonir-minnst',
        prompt: 'Jónirnar hafa allar 10 rafeindir. Hver þeirra er minnst?',
        hint: 'Rafeindirnar eru jafnmargar. Hvað er þá ólíkt í jónunum?',
        right: [
          'Mg²⁺',
          'Í kjarna Mg²⁺ eru 12 róteindir, fleiri en í hinum. Þær draga sömu 10 rafeindirnar nær sér.',
        ],
        wrong: [
          ['Na⁺', 'Í kjarnanum eru 11 róteindir. Er einhver jónanna með fleiri?'],
          ['F⁻', 'Í kjarnanum eru 9 róteindir og þær þurfa að halda í 10 rafeindir.'],
          ['O²⁻', 'Í kjarnanum eru aðeins 8 róteindir. Draga þær rafeindirnar fast að sér?'],
        ],
      }),
      pick({
        id: 'jonir-staerst',
        prompt: 'Jónirnar hafa allar sömu rafeindaskipan og argon. Hver þeirra er stærst?',
        hint: 'Hve margar róteindir eru í hverjum kjarna?',
        right: [
          'S²⁻',
          'Brennisteinn hefur 16 róteindir, færri en hin. Kjarninn heldur því laust í 18 rafeindir.',
        ],
        wrong: [
          ['Cl⁻', 'Í kjarnanum eru 17 róteindir. Er einhver jónanna með færri?'],
          ['K⁺', 'Í kjarnanum eru 19 róteindir. Heldur hann þá laust eða fast í rafeindirnar?'],
          ['Ca²⁺', 'Í kjarnanum eru 20 róteindir, flestar af þeim öllum.'],
        ],
      }),
      pick({
        id: 'jonir-jarn',
        prompt: 'Í hvaða röð stækka eindirnar?',
        hint: 'Kjarninn er sá sami. Hvað breytist þegar rafeindir fara?',
        right: [
          'Fe³⁺ < Fe²⁺ < Fe',
          'Kjarninn er sá sami en rafeindunum fækkar. Þær sem eftir eru hrinda hver annarri minna frá sér og dragast nær.',
        ],
        wrong: [
          [
            'Fe < Fe²⁺ < Fe³⁺',
            'Röðin er öfug. Hafa jónirnar fleiri eða færri rafeindir en atómið?',
          ],
          ['Fe²⁺ < Fe³⁺ < Fe', 'Hvor jónin hefur færri rafeindir?'],
        ],
      }),
    ],
  },
  topic(
    'ionisation',
    pick({
      id: 'jonun-mest',
      prompt: 'Hvert þessara frumefna hefur hæsta fyrstu jónunarorku?',
      hint: 'Fyrsta jónunarorka er orkan sem þarf til að taka lausustu rafeindina af atómi.',
      right: [
        'F',
        'Gildisrafeindir F eru á öðru hvolfi og virka kjarnhleðslan er há. Þær sitja því fast.',
      ],
      wrong: [
        ['Br', 'F og Br eru í sama flokki. Hvort heldur fastar í ystu rafeindirnar?'],
        ['Li', 'Li er lengst til vinstri í sömu lotu og F. Hvar er virka kjarnhleðslan hærri?'],
        ['K', 'K er neðarlega í flokki 1. Missir það rafeind auðveldlega eða treglega?'],
      ],
    }),
    pick({
      id: 'jonun-stokk',
      prompt: 'Hjá hvaða frumefni er langstærsta stökkið á milli annarrar og þriðju jónunarorku?',
      hint: 'Stökkið verður þegar gildisrafeindirnar eru búnar og taka þarf kjarnarafeind.',
      right: [
        'Mg',
        'Mg hefur tvær gildisrafeindir. Þriðja rafeindin er kjarnarafeind á öðru hvolfi og situr miklu fastar.',
      ],
      wrong: [
        ['Na', 'Na hefur eina gildisrafeind. Hvar verður stökkið þá?'],
        ['Al', 'Al hefur þrjár gildisrafeindir. Hvar verður stökkið þá?'],
        ['Si', 'Si hefur fjórar gildisrafeindir. Hvar verður stökkið þá?'],
      ],
    }),
    pick({
      id: 'jonun-al',
      prompt:
        'Jónunarorka hækkar almennt til hægri í lotu. Hvers vegna er hún samt lægri í Al en í Mg?',
      hint: 'Úr hvaða undirhvolfi fer fyrsta rafeindin í hvoru atómi?',
      right: [
        'Rafeindin sem fer úr Al er í 3p, sem er orkuhærra en 3s',
        'Í Mg fer rafeind úr fullu 3s. Í Al er ein rafeind í 3p. Hún er orkuhærri og 3s-rafeindirnar skerma hana svolítið.',
      ],
      wrong: [
        ['Al hefur færri róteindir en Mg', 'Sætistala Al er 13 og Mg er 12.'],
        ['Gildisrafeindir Al eru á fjórða hvolfi', 'Bæði frumefnin eru í þriðju lotu.'],
        ['Al er málmur en Mg ekki', 'Bæði frumefnin eru málmar. Skoðaðu rafeindaskipanina.'],
      ],
    })
  ),
  topic(
    'oxide',
    pick({
      id: 'oxid-basi',
      prompt: 'Hvaða oxíð gefur basíska lausn þegar það hvarfast við vatn?',
      hint: 'Oxíð málma og oxíð málmleysingja hegða sér ólíkt. Hvert þessara er úr málmi?',
      right: ['BaO', 'Baríum er málmur í flokki 2. Oxíðjónin tekur H⁺ af vatni og úr verður OH⁻.'],
      wrong: [
        ['SO₂', 'Brennisteinn er málmleysingi. Hvernig verður lausnin þá?'],
        ['CO₂', 'Kolefni er málmleysingi. Hugsaðu um sódavatn.'],
      ],
    }),
    pick({
      id: 'oxid-syra',
      prompt: 'Hvaða oxíð gefur súra lausn þegar það hvarfast við vatn?',
      hint: 'Oxíð málma og oxíð málmleysingja hegða sér ólíkt. Hvert þessara er úr málmleysingja?',
      right: [
        'SO₃',
        'Brennisteinn er málmleysingi. Oxíðið hvarfast við vatn og úr verður brennisteinssýra.',
      ],
      wrong: [
        ['K₂O', 'Kalíum er málmur. Oxíð málma gefa oftast OH⁻ í vatni.'],
        ['CaO', 'Kalsíum er málmur. Oxíð málma gefa oftast OH⁻ í vatni.'],
      ],
    }),
    pick({
      id: 'oxid-malmur',
      prompt: 'Hvert frumefnanna hefur mesta málmeiginleika?',
      hint: 'Málmur missir gildisrafeindir auðveldlega. Hvar í lotukerfinu er jónunarorkan lægst?',
      right: [
        'Rb',
        'Rúbidíum er í flokki 1 og neðarlega í honum. Það missir ystu rafeindina auðveldast af þessum.',
      ],
      wrong: [
        [
          'Sn',
          'Tin er í sömu lotu og rúbidíum en lengra til hægri. Hvort missir rafeind auðveldar?',
        ],
        ['Mg', 'Berðu saman hve langt ystu rafeindirnar eru frá kjarnanum í Mg og Rb.'],
        ['Ge', 'Germaníum er hálfmálmur. Er málmur á meðal þessara?'],
      ],
    })
  ),
  topic(
    'unknown',
    pick({
      id: 'othekkt-mg',
      prompt:
        'Frumefni X er í þriðju lotu. Það leiðir rafstraum og myndar oxíðið XO. Hvert er það?',
      hint: 'Hver er hleðsla X í XO, ef hleðsla oxíðjónar er 2−?',
      right: ['Mg', 'Í XO ber X hleðsluna 2+. Í þriðju lotu er það málmurinn í flokki 2.'],
      wrong: [
        ['Na', 'Hleðsla natríumjónar er 1+. Hvernig er þá formúla oxíðsins?'],
        ['Al', 'Hleðsla áljónar er 3+. Hvernig er þá formúla oxíðsins?'],
        ['Ca', 'Hleðslan passar. Í hvaða lotu er kalsíum?'],
      ],
    }),
    pick({
      id: 'othekkt-br',
      prompt: 'Jónin X⁻ hefur sömu rafeindaskipan og krypton. Hvert er frumefnið X?',
      hint: 'Krypton hefur 36 rafeindir. Hve margar hefur atómið X þá?',
      right: [
        'Br',
        'Jónin X⁻ hefur einni rafeind fleira en atómið. Atómið hefur því 35 rafeindir.',
      ],
      wrong: [
        ['Rb', 'Rb fær þessa rafeindaskipan með því að missa rafeind. Hver væri þá hleðslan?'],
        ['Se', 'Se vantar tvær rafeindir. Hver væri þá hleðslan?'],
        ['Cl', 'Cl⁻ hefur 18 rafeindir. Hvaða eðalgas er með þær?'],
      ],
    }),
    pick({
      id: 'othekkt-k',
      prompt:
        'Mjúkur málmur X hvarfast kröftuglega við vatn og oxíðið er X₂O. Atómið er stærra en natríumatóm en minna en rúbidíumatóm. Hvert er frumefnið?',
      hint: 'Í hvaða flokki er málmur sem myndar X₂O?',
      right: [
        'K',
        'X₂O segir að hleðsla X sé 1+, svo að X er í flokki 1. Þar er kalíum á milli natríums og rúbidíums.',
      ],
      wrong: [
        ['Li', 'Litla atómið efst í flokknum er minna en natríumatóm.'],
        ['Ca', 'Hleðsla kalsíumjónar er 2+. Hvernig er þá formúla oxíðsins?'],
        ['Cs', 'Flokkurinn er réttur. Er Cs stærra eða minna en Rb?'],
      ],
    })
  ),
];

// ------------------------------------------------- rafefnafræði

export const ELECTRO_TITLE = 'Fyrir prófið úr rafefnafræði';
export const ELECTRO_TOPICS: readonly ReviewTopic[] = [
  topic(
    'balance',
    pick({
      id: 'stilla-mn',
      prompt: 'Stilltu jöfnuna í súrri lausn með lægstu heilu stuðlum. Hver er stuðullinn við H⁺?',
      hint: 'Skiptu í hálfhvörf. Súrefni er jafnað með H₂O og vetni svo með H⁺.',
      given: ['{MnO₄⁻ + Fe²⁺ →} {Mn²⁺ + Fe³⁺}'],
      right: [
        '8',
        '{MnO₄⁻ + 5Fe²⁺ + 8H⁺ →} {Mn²⁺ + 5Fe³⁺ + 4H₂O}. Fjögur súrefnisatóm verða að 4 H₂O og í þau þarf 8 H⁺.',
      ],
      wrong: [
        ['4', 'Þetta er stuðullinn við H₂O. Hve mörg vetnisatóm eru í þeim?'],
        ['5', 'Þetta er fjöldi rafeinda í hálfhvarfi MnO₄⁻. Hve mörg vetnisatóm þarf í vatnið?'],
        ['2', 'Teldu súrefnisatómin í MnO₄⁻. Hve margar vatnssameindir verða til?'],
      ],
    }),
    pick({
      id: 'stilla-cr',
      prompt: 'Stilltu jöfnuna í súrri lausn með lægstu heilu stuðlum. Hver er stuðullinn við I⁻?',
      hint: 'Hve margar rafeindir tekur Cr₂O₇²⁻ við og hve margar gefur hver I⁻?',
      given: ['{Cr₂O₇²⁻ + I⁻ →} {Cr³⁺ + I₂}'],
      right: [
        '6',
        '{Cr₂O₇²⁻ + 6I⁻ + 14H⁺ →} {2Cr³⁺ + 3I₂ + 7H₂O}. Hvort krómatóm tekur við 3 rafeindum og hver I⁻ gefur eina.',
      ],
      wrong: [
        ['2', 'Atómin passa í I₂. Passa rafeindirnar líka við þær sem krómið tekur við?'],
        [
          '3',
          'Þetta er stuðullinn við I₂, eða rafeindirnar á eitt krómatóm. Hve mörg eru krómatómin?',
        ],
        ['14', 'Þetta er stuðullinn við H⁺. Spurt er um I⁻.'],
      ],
    }),
    pick({
      id: 'stilla-no',
      prompt: 'Stilltu jöfnuna í súrri lausn með lægstu heilu stuðlum. Hver er stuðullinn við Cu?',
      hint: 'Hve margar rafeindir tekur NO₃⁻ við þegar það verður að NO? Hve margar gefur Cu?',
      given: ['{Cu + NO₃⁻ →} {Cu²⁺ + NO}'],
      right: [
        '3',
        '{3Cu + 2NO₃⁻ + 8H⁺ →} {3Cu²⁺ + 2NO + 4H₂O}. Cu gefur 2 rafeindir og N tekur við 3, svo að rafeindirnar verða 6.',
      ],
      wrong: [
        [
          '1',
          'Atómin passa þannig, en hleðslan ekki. Hve margar rafeindir færast í hvoru hálfhvarfi?',
        ],
        ['2', 'Þetta er stuðullinn við NO₃⁻. Hve margar rafeindir gefa tvö koparatóm?'],
        ['8', 'Þetta er stuðullinn við H⁺. Spurt er um Cu.'],
      ],
    })
  ),
  topic(
    'cell',
    electrode('ker-zn', 'Zn2+/Zn', 'Ag+/Ag', 'Zn2+/Zn'),
    electrode('ker-cu', 'Ni2+/Ni', 'Cu2+/Cu', 'Cu2+/Cu'),
    electrode('ker-fe', 'Fe2+/Fe', 'Mg2+/Mg', 'Fe2+/Fe')
  ),
  topic(
    'notation',
    notation('kerritun-ag', 'Ag+/Ag', 'Ni2+/Ni'),
    notation('kerritun-al', 'Al3+/Al', 'Fe2+/Fe'),
    notation('kerritun-sn', 'Cu2+/Cu', 'Sn2+/Sn')
  ),
  topic(
    'strength',
    pick({
      id: 'oxari',
      prompt: 'Hvert þessara efna er sterkasti oxarinn?',
      hint: 'Oxari tekur við rafeindum. Hvort bendir hátt eða lágt E° til þess?',
      given: ['{Cl₂/Cl⁻: +1,36 V}', '{Ag⁺/Ag: +0,80 V}', '{Zn²⁺/Zn: −0,76 V}'],
      right: ['Cl₂', 'E° er hæst hjá Cl₂, svo að það tekur fúslegast við rafeindum.'],
      wrong: [
        ['Ag⁺', 'Jónin tekur við rafeindum, en er E° hennar það hæsta?'],
        ['Cl⁻', 'Cl⁻ getur gefið rafeindir. Oxari tekur við þeim.'],
        ['Zn', 'Zn gefur rafeindir fúslega. Er það þá oxari eða afoxari?'],
      ],
    }),
    pick({
      id: 'afoxari',
      prompt: 'Hvert þessara efna er sterkasti afoxarinn?',
      hint: 'Afoxari gefur rafeindir. Lestu hálfhvörfin frá hægri til vinstri.',
      given: ['{Cu²⁺/Cu: +0,34 V}', '{Fe²⁺/Fe: −0,45 V}', '{Al³⁺/Al: −1,66 V}'],
      right: ['Al', 'E° er lægst hjá áli, svo að málmurinn gefur rafeindir fúslegast.'],
      wrong: [
        ['Al³⁺', 'Jónin hefur þegar gefið rafeindirnar. Hvort formið getur gefið fleiri?'],
        ['Cu', 'Cu getur gefið rafeindir, en E° er það hæsta. Gefur það þær fúslega?'],
        ['Fe', 'Berðu E° hjá Fe og Al saman. Hvort er lægra?'],
      ],
    }),
    pick({
      id: 'oxar-hvad',
      prompt: 'Hvaða málm getur Ni²⁺ oxað við staðalaðstæður?',
      hint: 'Ni²⁺ tekur aðeins við rafeindum af málmi sem er með lægra E°.',
      given: [
        '{Ag⁺/Ag: +0,80 V}',
        '{Cu²⁺/Cu: +0,34 V}',
        '{Ni²⁺/Ni: −0,26 V}',
        '{Zn²⁺/Zn: −0,76 V}',
      ],
      right: [
        'Zn',
        'E° hjá sinki er lægra en hjá nikkel. Spennan er þá jákvæð og hvarfið sjálfgengt.',
      ],
      wrong: [
        ['Cu', 'Reiknaðu E° fyrir Ni²⁺ og Cu. Er það jákvætt?'],
        ['Ag', 'Reiknaðu E° fyrir Ni²⁺ og Ag. Er það jákvætt?'],
      ],
    })
  ),
  topic(
    'voltage',
    cellVoltage('spenna-fe-ag', 'Fe2+/Fe', 'Ag+/Ag'),
    cellVoltage('spenna-al-cu', 'Al3+/Al', 'Cu2+/Cu'),
    cellVoltage('spenna-mg-ni', 'Ni2+/Ni', 'Mg2+/Mg')
  ),
  {
    id: 'freeEnergy',
    practised: PRACTISED.voltage,
    variants: [
      freeEnergy('dg-zn-cu', 'Zn2+/Zn', 'Cu2+/Cu'),
      freeEnergy('dg-al-fe', 'Al3+/Al', 'Fe2+/Fe'),
      freeEnergy('dg-ni-ag', 'Ni2+/Ni', 'Ag+/Ag'),
    ],
  },
  topic(
    'nernst',
    diluted('nernst-zn-cu', 'Zn2+/Zn', 'Cu2+/Cu', { anode: 1, cathode: 0.001 }),
    diluted('nernst-fe-sn', 'Fe2+/Fe', 'Sn2+/Sn', { anode: 0.01, cathode: 1 }),
    diluted('nernst-ni-ag', 'Ni2+/Ni', 'Ag+/Ag', { anode: 1, cathode: 0.01 })
  ),
  topic(
    'corrosion',
    pick({
      id: 'taering-mg',
      prompt:
        'Magnesíumstykki er fest við stáltank í jörðu. Hvers vegna ryðgar tankurinn þá síður?',
      hint: 'Hvor málmurinn er með lægra E°?',
      right: [
        'Mg oxast í stað Fe',
        'E° hjá Mg er miklu lægra, svo að það gefur rafeindirnar. Járnið verður katóða og oxast ekki.',
      ],
      wrong: [
        [
          'Mg tekur við rafeindum frá Fe',
          'Mg er með lægra E°. Gefur það þá rafeindir eða tekur við þeim?',
        ],
        [
          'Mg heldur vatni frá tankinum',
          'Stykkið er aðeins á einum stað. Hvað fer á milli málmanna?',
        ],
        [
          'Mg myndar málmblöndu með Fe',
          'Málmarnir snertast aðeins. Hvað gerist á milli þeirra í röku umhverfi?',
        ],
      ],
    }),
    pick({
      id: 'taering-hvad',
      prompt: 'Hvað þarf járn til að ryðga?',
      hint: 'Í hálfhvarfinu við katóðuna afoxast lofttegund og vatn kemur líka við sögu.',
      right: [
        'Bæði súrefni og vatn',
        'Járnið oxast og O₂ afoxast. Vatn þarf í hvarfið og til að flytja jónir.',
      ],
      wrong: [
        ['Aðeins vatn', 'Nagli í soðnu, loftlausu vatni ryðgar varla. Hvað vantar?'],
        ['Aðeins súrefni', 'Nagli í alveg þurru lofti ryðgar varla. Hvað vantar?'],
        ['Salt og hita', 'Salt flýtir fyrir en ryð myndast líka án þess. Hvað oxar járnið?'],
      ],
    }),
    pick({
      id: 'taering-sn',
      prompt: 'Rispa kemur á járndós sem er húðuð með tini og járnið sést. Hvað gerist?',
      hint: 'E° hjá tini er hærra en hjá járni. Hvort þeirra oxast þá?',
      right: [
        'Járnið ryðgar hraðar en án tins',
        'Járn er með lægra E° og verður anóða við hliðina á tininu, svo að tinið ýtir undir oxun járnsins.',
      ],
      wrong: [
        [
          'Tinið oxast og ver járnið',
          'Þannig ver sink járn. Er E° hjá tini lægra eða hærra en hjá járni?',
        ],
        ['Ekkert breytist', 'Tveir ólíkir málmar snertast nú í röku lofti. Hvað myndast þá?'],
      ],
    })
  ),
  // Siggi, 2027-01-01: "Add batteries". The book's 17.5, as Galvaníker practises it.
  topic(
    'batteries',
    pick({
      id: 'rafhlada-mno2',
      prompt:
        'Í alkalínrafhlöðu eru sink og MnO₂. Hvað verður um MnO₂ þegar rafhlaðan gefur straum?',
      hint: 'Sinkið oxast. Hvað verður þá um rafeindirnar sem það lætur af hendi?',
      right: [
        'Það afoxast við katóðuna',
        'Sinkið lætur rafeindir af hendi við anóðuna. Þær fara um tækið og MnO₂ tekur við þeim við katóðuna.',
      ],
      wrong: [
        [
          'Það oxast við anóðuna',
          'Sinkið oxast. Geta bæði efnin látið rafeindir af hendi í sama keri?',
        ],
        ['Það oxast við katóðuna', 'Raftroðið er rétt. Hvað kallast hvarfið sem verður þar?'],
        ['Það breytist ekki', 'Rafeindirnar frá sinkinu þurfa að enda einhvers staðar. Hvar?'],
      ],
    }),
    pick({
      id: 'rafhlada-rod',
      prompt: 'Þrjár eins 1,5 V rafhlöður eru raðtengdar í vasaljósi. Hvaða spennu fær ljósið?',
      hint: 'Hver rafhlaða ýtir á rafeindirnar á eftir þeirri næstu. Hvað verður þá um spennurnar?',
      right: ['4,5 V', 'Spennur kera sem eru raðtengd leggjast saman: 3 · 1,5 V = 4,5 V.'],
      wrong: [
        ['1,5 V', 'Þetta er spenna einnar rafhlöðu. Hvað gerist þegar fleiri eru raðtengdar?'],
        ['0,5 V', 'Hér er deilt með fjöldanum. Skipta rafhlöðurnar spennunni á milli sín?'],
        ['3,4 V', 'Hér er 1,5 margfaldað með sjálfu sér. Hve margar spennur á að leggja saman?'],
      ],
    }),
    pick({
      id: 'rafhlada-hlada',
      prompt: 'Hvað þarf að gilda um hvarfið í rafhlöðu svo að hægt sé að hlaða hana?',
      hint: 'Hvaða efni þurfa að vera í rafhlöðunni þegar hún er fullhlaðin á ný?',
      right: [
        'Straumur utan frá getur snúið því við',
        'Við hleðslu verða hvarfefnin aftur til úr myndefnunum. Hvarfið fer þá í öfuga átt og það krefst orku.',
      ],
      wrong: [
        [
          'Það þarf að vera sjálfgengt í báðar áttir',
          'Ef hvarf er sjálfgengt í aðra áttina, er það þá sjálfgengt í hina?',
        ],
        [
          'Myndefnin þurfa að hverfa úr rafhlöðunni',
          'Úr hverju yrðu hvarfefnin þá til aftur við hleðsluna?',
        ],
        [
          'Í því mega engar rafeindir flytjast',
          'Án rafeindaflutnings yrði enginn straumur. Hvað þarf þá að gerast við hleðslu?',
        ],
      ],
    })
  ),
  topic(
    'aqueous',
    pick({
      id: 'rafgreining-na',
      prompt: 'Lausn með Na₂SO₄ er rafgreind. Hvað myndast við katóðuna?',
      hint: 'Við katóðu verður afoxun. Hvort afoxast auðveldar, Na⁺ eða vatn?',
      given: ['{H₂O/H₂: −0,83 V}', '{Na⁺/Na: −2,71 V}'],
      right: [
        'H₂',
        'E° hjá vatni er hærra en hjá Na⁺, svo að vatnið afoxast og úr verður H₂ og OH⁻.',
      ],
      wrong: [
        ['Na', 'Hvort tekur fúslegar við rafeindum, Na⁺ eða vatn?'],
        ['O₂', 'O₂ verður til þegar vatn oxast. Við hvort raftroðið gerist það?'],
        ['SO₂', 'Við katóðuna keppa vatn og Na⁺ um rafeindirnar. Hvort hefur hærra E°?'],
      ],
    }),
    pick({
      id: 'rafgreining-ag',
      prompt: 'Lausn með AgNO₃ er rafgreind. Hvað myndast við katóðuna?',
      hint: 'Við katóðu verður afoxun. Hvort afoxast auðveldar, Ag⁺ eða vatn?',
      given: ['{Ag⁺/Ag: +0,80 V}', '{H₂O/H₂: −0,83 V}'],
      right: ['Ag', 'E° hjá Ag⁺ er miklu hærra en hjá vatni, svo að silfur sest á raftroðið.'],
      wrong: [
        ['H₂', 'Vatn getur afoxast, en er eitthvað í lausninni sem tekur fúslegar við rafeindum?'],
        ['O₂', 'O₂ verður til þegar vatn oxast. Við hvort raftroðið gerist það?'],
      ],
    }),
    pick({
      id: 'rafgreining-i',
      prompt: 'Lausn með NaI er rafgreind. Hvað myndast við anóðuna?',
      hint: 'Við anóðu verður oxun. Það sem er með lægra E° gefur fyrr rafeindir.',
      given: ['{O₂/H₂O: +1,23 V}', '{I₂/I⁻: +0,54 V}'],
      right: ['I₂', 'I⁻ gefur rafeindir fúslegar en vatn, því að E° er lægra.'],
      wrong: [
        ['O₂', 'Vatn getur oxast, en er eitthvað í lausninni sem gefur rafeindir fúslegar?'],
        ['H₂', 'H₂ verður til þegar vatn afoxast. Við hvort raftroðið gerist það?'],
        ['Na', 'Na⁺ hefur þegar gefið rafeind. Hvað í lausninni getur oxast?'],
      ],
    })
  ),
  topic(
    'mass',
    plated({
      id: 'massi-cu',
      metal: 'Cu',
      of: 'kopar',
      ion: 'Cu²⁺',
      charge: 2,
      amps: 2.5,
      minutes: 45,
    }),
    plated({
      id: 'massi-cr',
      metal: 'Cr',
      of: 'krómi',
      ion: 'Cr³⁺',
      charge: 3,
      amps: 4,
      minutes: 90,
    }),
    plated({
      id: 'massi-ni',
      metal: 'Ni',
      of: 'nikkeli',
      ion: 'Ni²⁺',
      charge: 2,
      amps: 0.75,
      minutes: 120,
    })
  ),
];

// ------------------------------------------------- kjarnaefnafræði

export const NUCLEAR_TITLE = 'Fyrir prófið úr kjarnaefnafræði';
export const NUCLEAR_TOPICS: readonly ReviewTopic[] = [
  topic(
    'equations',
    leftAfter('kjarnajafna-ra', 'Ra-226', 'alfa'),
    leftAfter('kjarnajafna-i', 'I-131', 'beta'),
    leftAfter('kjarnajafna-f', 'F-18', 'jaeind')
  ),
  topic(
    'modes',
    likelyDecay('sundrun-o', 'O-20', 'beta'),
    likelyDecay('sundrun-ne', 'Ne-18', 'jaeind'),
    likelyDecay('sundrun-th', 'Th-230', 'alfa')
  ),
  topic(
    'stable',
    pick({
      id: 'kjarni-o',
      prompt: 'Hver þessara kjarna er stöðugur?',
      hint: 'Teldu róteindir og nifteindir. Töfratölurnar eru 2, 8, 20, 28, 50, 82 og 126.',
      right: ['O-16', 'Róteindirnar eru 8 og nifteindirnar 8. Hvort tveggja er töfratala.'],
      wrong: [
        ['O-19', 'Nifteindirnar eru 11 á móti 8 róteindum. Er það ekki of mikið í léttum kjarna?'],
        ['N-16', 'Róteindirnar eru 7 og nifteindirnar 9. Báðar tölurnar eru oddatölur.'],
      ],
    }),
    pick({
      id: 'kjarni-slett',
      prompt: 'Hvað einkennir flesta stöðuga kjarna?',
      hint: 'Kjarnaeindir parast, líkt og rafeindir í svigrúmum.',
      right: [
        'Slétt tala bæði róteinda og nifteinda',
        'Í meira en helmingi stöðugra kjarna eru báðar tölurnar sléttar. Aðeins örfáir eru með oddatölu af hvoru tveggja.',
      ],
      wrong: [
        [
          'Oddatala bæði róteinda og nifteinda',
          'Þá er bæði stök róteind og stök nifteind í kjarnanum. Gerir það hann stöðugri?',
        ],
        [
          'Jafnmargar róteindir og nifteindir',
          'Það á við um létta kjarna. Hvernig er það í þungum kjörnum?',
        ],
      ],
    }),
    pick({
      id: 'kjarni-thungt',
      prompt:
        'Hvers vegna þurfa þungir kjarnar fleiri nifteindir en róteindir til að vera stöðugir?',
      hint: 'Hvaða kraftur er á milli tveggja róteinda?',
      right: [
        'Nifteindir binda kjarnann án þess að auka fráhrindingu',
        'Róteindir hrinda hver annarri frá sér og það vegur þyngra eftir því sem þær eru fleiri. Nifteindir leggja til sterka kjarnakraftinn en enga hleðslu.',
      ],
      wrong: [
        ['Nifteindir eru neikvæðar og draga að sér róteindir', 'Hver er hleðsla nifteindar?'],
        [
          'Nifteindir eru miklu léttari en róteindir',
          'Massinn er næstum sá sami. Hvað er þá ólíkt með þeim?',
        ],
        [
          'Rafeindirnar þurfa jafnmargar nifteindir',
          'Rafeindirnar eru jafnmargar róteindunum. Skoðaðu kraftana inni í kjarnanum.',
        ],
      ],
    })
  ),
  topic(
    'series',
    seriesSteps('rod-th', 'Th-232', 'Pb-208'),
    seriesSteps('rod-u', 'U-235', 'Pb-207'),
    seriesSteps('rod-np', 'Np-237', 'Bi-209')
  ),
  topic(
    'halves',
    pick({
      id: 'helminga-tc',
      prompt:
        'Helmingunartími teknetíums-99m er 6 klukkustundir. Hve mikið er eftir af 80 mg eftir 24 klukkustundir?',
      hint: 'Hve margir helmingunartímar eru í 24 klukkustundum?',
      right: ['5 mg', 'Helmingunartímarnir eru fjórir: 80, 40, 20, 10 og 5 mg.'],
      wrong: [
        ['20 mg', 'Hér var deilt með 4. Magnið helmingast í hvert sinn.'],
        ['10 mg', 'Þetta er eftir þrjá helmingunartíma. Hve margir eru þeir?'],
        ['0 mg', 'Helmingurinn af því sem er eftir verður alltaf eftir.'],
      ],
    }),
    pick({
      id: 'helminga-timi',
      prompt: 'Virkni sýnis fellur úr 800 Bq í 100 Bq á 24 dögum. Hver er helmingunartíminn?',
      hint: 'Hve oft þarf að helminga 800 til að fá 100?',
      right: ['8 dagar', '800, 400, 200, 100: helmingað er þrisvar á 24 dögum.'],
      wrong: [
        ['3 dagar', 'Þetta er fjöldi helmingana ef tíminn er í 8 daga þrepum. Hve langur er hver?'],
        ['12 dagar', 'Þá væri aðeins helmingað tvisvar. Hver væri virknin þá?'],
        ['6 dagar', 'Þá væri helmingað fjórum sinnum. Hver væri virknin þá?'],
      ],
    }),
    pick({
      id: 'helminga-hlutfall',
      prompt: 'Hve stór hluti geislavirks efnis hefur sundrast eftir þrjá helmingunartíma?',
      hint: 'Hve mikið er eftir? Spurt er um hinn hlutann.',
      right: ['7/8', 'Eftir eru {½ × ½ × ½ = 1/8}, svo að 7/8 hafa sundrast.'],
      wrong: [
        ['1/8', 'Þetta er það sem er eftir. Hve mikið hefur þá sundrast?'],
        ['1/6', 'Hlutföllin eru margfölduð saman. Hvað er hálft sinnum hálft sinnum hálft?'],
        ['3/4', 'Þetta er eftir tvo helmingunartíma. Hvað gerist í þeim þriðja?'],
      ],
    })
  ),
  topic(
    'decay',
    amountLeft({
      id: 'timi-sr',
      name: 'strontíum-90',
      of: 'strontíums-90',
      half: 29,
      time: 50,
      unit: 'ár',
      grams: 15,
    }),
    amountLeft({
      id: 'timi-co',
      name: 'kóbalt-60',
      of: 'kóbalts-60',
      half: 5.27,
      time: 8,
      unit: 'ár',
      grams: 40,
    }),
    amountLeft({
      id: 'timi-h',
      name: 'þrívetni',
      of: 'þrívetnis',
      half: 12.3,
      time: 20,
      unit: 'ár',
      grams: 6,
    })
  ),
  topic(
    'carbon',
    carbonAge('aldur-bein', 'í beini', 72),
    carbonAge('aldur-vidur', 'í viðarkolum', 45),
    carbonAge('aldur-fra', 'í fræi', 88)
  ),
  topic(
    'activity',
    pick({
      id: 'virkni-bq',
      prompt: 'Í sýni verða 5400 sundranir á mínútu. Hver er virknin?',
      hint: 'Bekerel er fjöldi sundrana á sekúndu.',
      right: ['90 Bq', '{5400 / 60 = 90} sundranir á sekúndu.'],
      wrong: [
        ['5400 Bq', 'Þetta er fjöldinn á mínútu. Við hvaða tíma miðast bekerel?'],
        ['324 000 Bq', 'Eru sundranirnar fleiri eða færri á sekúndu en á mínútu?'],
      ],
    }),
    pick({
      id: 'virkni-bakgrunnur',
      prompt:
        'Geigerteljari sýnir 260 slög á mínútu við sýni og 20 án þess. Hvað sýnir hann við sýnið eftir einn helmingunartíma?',
      hint: 'Slögin án sýnisins koma úr umhverfinu. Minnka þau líka?',
      right: [
        '140',
        'Sýnið gefur {260 − 20 = 240} og eftir einn helmingunartíma 120. Bakgrunnurinn, 20, bætist alltaf við.',
      ],
      wrong: [
        ['130', 'Hér var öll talan helminguð. Helmingast bakgrunnurinn?'],
        ['120', 'Þetta er frá sýninu sjálfu. Hvað mælir teljarinn til viðbótar?'],
        ['240', 'Þetta er frá sýninu í upphafi. Hvað verður um það á einum helmingunartíma?'],
      ],
    }),
    pick({
      id: 'virkni-laekning',
      prompt: 'Hvers konar efni hentar best til að mynda líffæri innan úr líkamanum?',
      hint: 'Geislunin þarf að komast út úr líkamanum og hætta fljótlega.',
      right: [
        'Gammageisli og stuttur helmingunartími',
        'Gammageislar komast út úr líkamanum að myndavélinni. Stuttur helmingunartími gerir það að verkum að virknin hverfur fljótt.',
      ],
      wrong: [
        ['Alfageislar og stuttur helmingunartími', 'Komast alfaeindir í gegnum vefi líkamans?'],
        [
          'Gammageisli og langur helmingunartími',
          'Geislunin kemst út. Hve lengi væri efnið virkt í sjúklingnum?',
        ],
      ],
    })
  ),
  topic(
    'binding',
    bindingPerNucleon('bindiorka-n', 'N-14', 14.003074),
    bindingPerNucleon('bindiorka-fe', 'Fe-56', 55.934937),
    bindingPerNucleon('bindiorka-he', 'He-4', 4.002602)
  ),
  topic(
    'fission',
    pick({
      id: 'samruni-hiti',
      prompt: 'Hvers vegna þarf gífurlegan hita til að kjarnasamruni verði?',
      hint: 'Hver er hleðsla kjarnanna sem eiga að renna saman?',
      right: [
        'Kjarnarnir eru jákvætt hlaðnir og hrinda hvor öðrum frá sér',
        'Kjarnarnir þurfa að fara mjög hratt til að komast nógu nálægt hvor öðrum. Þá tekur sterki kjarnakrafturinn við.',
      ],
      wrong: [
        [
          'Hvarfið tekur til sín orku í heild',
          'Léttir kjarnar sem renna saman losa orku. Hvað hindrar þá í að mætast?',
        ],
        [
          'Nifteindirnar þurfa að losna fyrst',
          'Nifteindir bera enga hleðslu. Hvaða eindir hrinda hver annarri frá sér?',
        ],
      ],
    }),
    pick({
      id: 'samruni-hvad',
      prompt: 'Hvaða jafna sýnir kjarnasamruna?',
      hint: 'Verður til einn þyngri kjarni úr tveimur léttum eða öfugt?',
      right: [
        '²₁H + ³₁H → ⁴₂He + ¹₀n',
        'Tveir léttir kjarnar renna saman í einn þyngri. Þannig hvörf eru í sólinni.',
      ],
      wrong: [
        [
          '¹₀n + ²³⁵₉₂U → ¹⁴¹₅₆Ba + ⁹²₃₆Kr + 3 ¹₀n',
          'Hér verða tveir kjarnar til úr einum þungum. Hvað kallast það?',
        ],
        ['²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He', 'Hér fer alfaeind úr kjarna af sjálfu sér. Hvað kallast það?'],
      ],
    }),
    pick({
      id: 'klofnun-jarn',
      prompt: 'Hvers vegna losnar orka þegar úran-235 klofnar en ekki þegar járn-56 klofnar?',
      hint: 'Hvar á ferlinum yfir bindiorku á hverja kjarnaeind eru úran og járn?',
      right: [
        'Myndefni úrans eru fastar bundin en úran, en ekkert er fastar bundið en járn',
        'Orka losnar þegar kjarnaeindirnar færast ofar á ferilinn. Járn er þegar við toppinn og myndefnin yrðu neðar.',
      ],
      wrong: [
        [
          'Í járni eru engar nifteindir sem geta losnað',
          'Í járni-56 eru 30 nifteindir. Skoðaðu bindiorkuna.',
        ],
        [
          'Úran er geislavirkt og geymir því orku',
          'Geislavirkni ein og sér skýrir þetta ekki. Berðu saman bindiorku á kjarnaeind fyrir og eftir.',
        ],
        ['Járn er málmur', 'Úran er líka málmur. Hvað er ólíkt í kjörnunum?'],
      ],
    })
  ),
];
