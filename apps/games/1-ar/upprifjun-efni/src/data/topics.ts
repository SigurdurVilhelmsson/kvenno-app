import type { ReviewTopic } from '@shared/components/Sections';

import { config, density, empirical, kelvin, particles, pick, speed } from './make';
import { PRACTISED } from './practised';

/**
 * The mixed sets of the autumn course, one for each of its two tímaverkefni and one for the exam.
 * The topics follow the kinds of task those ask for; every question and number is the game's own,
 * since the tests are confidential. Three variants of each topic, one drawn per run.
 */
type Topic = keyof typeof PRACTISED;
const topic = (id: Topic, ...variants: ReviewTopic['variants']): ReviewTopic => ({
  id,
  practised: PRACTISED[id],
  variants,
});

// ---------------------------------------------------------- measuring and units

const CHAIN = topic(
  'chain',
  speed('hradi-hestur', 'Hestur á skeiði fer', 45, 'm/s'),
  speed('hradi-vindur', 'Vindurinn er', 15, 'km/klst'),
  speed('hradi-hjol', 'Hjólreiðamaður fer', 27, 'm/s')
);

const PREFIX = topic(
  'prefix',
  pick({
    id: 'forskeyti-mikro',
    prompt: 'Hvað er jafnt og 5 mg?',
    hint: 'Milli er þúsundasti hluti og míkró er milljónasti hluti.',
    right: ['5000 µg', 'Í hverju mg eru 1000 µg, því míkró er þúsund sinnum minna en milli.'],
    wrong: [
      ['0,005 µg', 'Er µg stærri eða minni eining en mg? Þarf þá fleiri eða færri af þeim?'],
      ['500 µg', 'Hve mörg núll eru á milli milli (10⁻³) og míkró (10⁻⁶)?'],
      ['0,05 g', 'Í einu grammi eru 1000 mg. Hve mörg g eru þá 5 mg?'],
    ],
  }),
  pick({
    id: 'forskeyti-nano',
    prompt: 'Hvað er jafnt og 250 nm?',
    hint: 'Nanó er 10⁻⁹ og míkró er 10⁻⁶.',
    right: ['0,25 µm', 'Í einum µm eru 1000 nm, svo deilt er með 1000.'],
    wrong: [
      ['250 000 µm', 'Er µm stærri eða minni eining en nm? Þarf þá fleiri eða færri af þeim?'],
      ['2,5 µm', 'Í einum µm eru 1000 nm, ekki 100.'],
      ['0,25 mm', 'Hve margir nm eru í einum mm?'],
    ],
  }),
  pick({
    id: 'forskeyti-kilo',
    prompt: 'Hvað er jafnt og 0,04 kg?',
    hint: 'Kíló er þúsund. Farðu í gegnum grömm.',
    right: ['4 × 10⁴ mg', '0,04 kg eru 40 g og í hverju grammi eru 1000 mg. Það gerir 40 000 mg.'],
    wrong: [
      ['400 g', 'Í einu kg eru 1000 g. Margfaldaðu aftur.'],
      ['4 × 10¹ mg', 'Þetta er fjöldi gramma. Hve mörg mg eru í hverju grammi?'],
      ['4 × 10⁻⁵ g', 'Gramm er minni eining en kíló. Á talan þá að hækka eða lækka?'],
    ],
  })
);

const DENSITY = topic(
  'density',
  density('ed-olia', { what: 'ólífuolíu', d: 0.915, unit: 'mL', given: 250, find: 'mass' }),
  density('ed-silfur', { what: 'silfurs', d: 10.5, unit: 'cm³', given: 84, find: 'volume' }),
  density('ed-etanol', { what: 'etanóls', d: 0.789, unit: 'mL', given: 50, find: 'volume' })
);

const FIGURES = topic(
  'figures',
  pick({
    id: 'stafir-null',
    prompt: 'Hve margir markverðir stafir eru í 0,00820?',
    hint: 'Núll fremst sýna aðeins hvar komman er. Hvað með núll aftast á eftir kommu?',
    right: ['3', 'Tölustafirnir 8, 2 og núllið aftast eru markverðir. Núllin fremst eru það ekki.'],
    wrong: [
      ['2', 'Núllið aftast er á eftir kommu. Hvers vegna ætli það hafi verið skrifað?'],
      ['5', 'Hvaða núll sýna aðeins hvar komman er?'],
      ['6', 'Hvaða núll sýna aðeins hvar komman er?'],
    ],
  }),
  pick({
    id: 'stafir-margf',
    prompt: 'Ferningur er 4,2 cm á breidd og 3,15 cm á hæð. Hvernig á að skrifa flatarmálið?',
    hint: 'Við margföldun ræður sú mæling sem hefur fæsta markverða stafi.',
    right: ['13 cm²', '4,2 hefur tvo markverða stafi og 3,15 þrjá. Svarið fær því tvo.'],
    wrong: [
      ['13,23 cm²', 'Þetta er það sem reiknivélin sýnir. Hve nákvæmar eru mælingarnar?'],
      ['13,2 cm²', 'Hve marga markverða stafi hefur ónákvæmari mælingin?'],
      ['10 cm²', 'Talan er námunduð of mikið. Hve marga markverða stafi á svarið að hafa?'],
    ],
  }),
  pick({
    id: 'stafir-mitt',
    prompt: 'Hve margir markverðir stafir eru í 50,07?',
    hint: 'Hvað gildir um núll sem eru á milli annarra tölustafa?',
    right: ['4', 'Núll á milli annarra tölustafa eru alltaf markverð.'],
    wrong: [
      ['2', 'Núllin eru á milli annarra tölustafa. Hvaða regla gildir um þau?'],
      ['3', 'Gildir sama regla um bæði núllin?'],
      ['1', 'Byrjaðu á fyrsta tölustaf sem er ekki núll og teldu þaðan.'],
    ],
  })
);

const ACCURACY = topic(
  'accuracy',
  pick({
    id: 'naekvaemni-vog',
    prompt: '50,0 g lóð er vigtað þrisvar: 48,1 g, 48,0 g og 48,1 g. Hvernig eru mælingarnar?',
    hint: 'Hittni segir hve nálægt réttu gildi mælingin er. Nákvæmni segir hve svipaðar mælingarnar eru.',
    right: [
      'Nákvæmar en ekki hittnar',
      'Mælingarnar eru næstum eins, en allar um 2 g undir réttu gildi. Vogin er líklega vitlaust stillt.',
    ],
    wrong: [
      ['Hittnar en ekki nákvæmar', 'Berðu tölurnar saman við 50,0 g. Eru þær nálægt því?'],
      ['Bæði hittnar og nákvæmar', 'Mælingarnar eru líkar hver annarri. En eru þær réttar?'],
      ['Hvorki hittnar né nákvæmar', 'Hve mikið munar á hæstu og lægstu mælingunni?'],
    ],
  }),
  pick({
    id: 'naekvaemni-hiti',
    prompt:
      'Suðumark vatns mælist 97 °C, 103 °C og 100 °C. Rétt gildi er 100 °C. Hvernig eru mælingarnar saman?',
    hint: 'Skoðaðu meðaltalið og dreifinguna hvort í sínu lagi.',
    right: [
      'Hittnar en ekki nákvæmar',
      'Meðaltalið er 100 °C, sem er rétt gildi, en mælingarnar eru dreifðar.',
    ],
    wrong: [
      ['Nákvæmar en ekki hittnar', 'Hvert er meðaltalið? Og eru mælingarnar líkar?'],
      ['Bæði hittnar og nákvæmar', 'Hve mikið munar á hæstu og lægstu mælingunni?'],
      ['Hvorki hittnar né nákvæmar', 'Reiknaðu meðaltalið og berðu það saman við rétt gildi.'],
    ],
  }),
  pick({
    id: 'naekvaemni-taeki',
    prompt: 'Hvort mælitækið á að nota til að mæla 20 mL af vatni sem nákvæmast, og hvers vegna?',
    hint: 'Hve þétt eru strikin á hvoru tæki?',
    right: [
      '25 mL mæliglas, því strikin eru þéttari',
      'Óvissan fer eftir því hve langt er á milli strika. Á mæliglasinu má áætla hluta úr millilítra.',
    ],
    wrong: [
      ['250 mL bikarglas, því það er stærra', 'Hve langt er á milli strika á bikarglasi?'],
      [
        '250 mL bikarglas, því vatnið fyllir það ekki',
        'Ræður plássið því hve vel er hægt að lesa af?',
      ],
      ['Það skiptir engu máli', 'Berðu saman hve margir mL eru á milli strika á hvoru tæki.'],
    ],
  })
);

const TEMPERATURE = topic(
  'temperature',
  kelvin('hiti-stofa', 'Í stofunni eru', 22, 'K'),
  kelvin('hiti-nitur', 'Suðumark niturs er', 77, '°C'),
  kelvin('hiti-frost', 'Úti eru', -8, 'K')
);

// ------------------------------------------------------------ atoms and the table

const PARTICLES = topic(
  'particles',
  particles('eindir-ca', 20, 42, 2),
  particles('eindir-cl', 17, 37, -1),
  particles('eindir-fe', 26, 56, 3)
);

const SYMBOLS = topic(
  'symbols',
  pick({
    id: 'takn-k',
    prompt: 'Hvaða frumefni hefur táknið K?',
    hint: 'Táknið kemur úr latneska heitinu, sem er líkt því íslenska.',
    right: ['Kalíum', 'Á ensku heitir það potassium, en táknið er dregið af kalium.'],
    wrong: [
      ['Kalsíum', 'Það hefur tveggja stafa tákn. Hvert er það?'],
      ['Kolefni', 'Tákn þess er líka einn stafur. Hvaða stafur?'],
      ['Krypton', 'Það er eðalgas með tveggja stafa tákn.'],
    ],
  }),
  pick({
    id: 'takn-mn',
    prompt: 'Hvert er tákn frumefnisins mangans?',
    hint: 'Magnesíum og mangan hafa lík tákn. Hvor stafurinn kemur á eftir M?',
    right: ['Mn', 'Mangan er frumefni 25, í hópi hliðarmálma.'],
    wrong: [
      ['Mg', 'Þetta er tákn magnesíums. Hvaða stafur greinir mangan frá því?'],
      ['Ma', 'Ekkert frumefni hefur þetta tákn. Leitaðu meðal hliðarmálmanna.'],
      ['Mo', 'Þetta er tákn mólýbdens. Leitaðu í lotunni fyrir ofan.'],
    ],
  }),
  pick({
    id: 'takn-pb',
    prompt: 'Hvaða frumefni hefur táknið Pb?',
    hint: 'Táknið er dregið af latneska heitinu plumbum.',
    right: ['Blý', 'Latneska heitið er plumbum. Á ensku heitir frumefnið lead.'],
    wrong: [
      ['Fosfór', 'Tákn þess er aðeins einn stafur.'],
      ['Platína', 'Tákn hennar byrjar líka á P. Hver er seinni stafurinn?'],
      ['Tin', 'Latneska heitið á tini er stannum. Hvert er þá tákn þess?'],
    ],
  })
);

const GROUPS = topic(
  'groups',
  pick({
    id: 'flokkur-halogen',
    prompt: 'Hver þessara frumefna eru öll halógenar?',
    hint: 'Halógenar eru í flokki 17.',
    right: ['Cl, Br og I', 'Þau eru öll í flokki 17 og hafa sjö gildisrafeindir.'],
    wrong: [
      ['He, Ne og Ar', 'Þau eru í flokki 18. Hvað kallast hann?'],
      ['O, S og Se', 'Í hvaða flokki eru þau?'],
      ['Cl, S og P', 'Þau eru í sömu lotu. Eru þau í sama flokki?'],
    ],
  }),
  pick({
    id: 'flokkur-alkali',
    prompt: 'Hver þessara frumefna eru öll alkalímálmar?',
    hint: 'Alkalímálmar eru í flokki 1.',
    right: ['Na, K og Rb', 'Þau eru öll í flokki 1 og hafa eina gildisrafeind.'],
    wrong: [
      ['Be, Mg og Ca', 'Þau eru í flokki 2. Hvað kallast hann?'],
      ['Na, Mg og Al', 'Þau eru í sömu lotu. Eru þau í sama flokki?'],
      ['Cu, Ag og Au', 'Í hvaða hluta lotukerfisins eru þau?'],
    ],
  }),
  pick({
    id: 'flokkur-hvad',
    prompt: 'Hvaða tvö frumefni haga sér líkast?',
    hint: 'Hvort skiptir meira máli, að vera í sömu lotu eða í sama flokki?',
    right: ['Ca og Sr', 'Þau eru í sama flokki og hafa jafn margar gildisrafeindir.'],
    wrong: [
      ['Ca og K', 'Þau eru hlið við hlið. Hve margar gildisrafeindir hefur hvort þeirra?'],
      ['S og Cl', 'Þau eru í sömu lotu. Hve margar gildisrafeindir hefur hvort þeirra?'],
      ['N og Ne', 'Annað þeirra hvarfast varla við nokkuð. Hvort þeirra?'],
    ],
  })
);

const CONFIG = topic(
  'config',
  config('skipan-s', 16, 'full'),
  config('skipan-al', 13, 'full'),
  config('skipan-k', 19, 'full')
);
const SHORTHAND = topic(
  'shorthand',
  config('thettad-mn', 25, 'short'),
  config('thettad-zn', 30, 'short'),
  config('thettad-sr', 38, 'short')
);

const VALENCE = topic(
  'valence',
  pick({
    id: 'gildi-n',
    prompt: 'Hve margar gildisrafeindir hefur nitur, N?',
    hint: 'Gildisrafeindir eru rafeindirnar á ysta hvolfinu.',
    right: ['Fimm', 'Nitur er í flokki 15. Á ysta hvolfinu eru tvær rafeindir í 2s og þrjár í 2p.'],
    wrong: [
      ['Þrjár', 'Þetta eru rafeindirnar í 2p. Er 2s líka á ysta hvolfinu?'],
      ['Sjö', 'Þetta eru allar rafeindir atómsins. Hverjar þeirra eru á ysta hvolfinu?'],
      ['Fimmtán', 'Þetta er númer flokksins. Hvað segir það um gildisrafeindirnar?'],
    ],
  }),
  pick({
    id: 'gildi-mg',
    prompt: 'Hvaða jón myndar magnesíum og hvers vegna?',
    hint: 'Hve margar rafeindir þarf að losa til að ysta hvolfið tæmist?',
    right: [
      'Mg²⁺, því gildisrafeindirnar eru tvær',
      'Þegar þær eru farnar hefur jónin sömu rafeindaskipan og neon.',
    ],
    wrong: [
      [
        'Mg⁺, því það er málmur',
        'Allir málmar mynda jákvæðar jónir. En hve margar gildisrafeindir hefur Mg?',
      ],
      ['Mg²⁻, því flokkurinn er 2', 'Taka málmar við rafeindum eða láta þær af hendi?'],
      ['Mg³⁺, því lotan er 3', 'Hvort segir til um fjölda gildisrafeinda, lotan eða flokkurinn?'],
    ],
  }),
  pick({
    id: 'gildi-se',
    prompt: 'Hver þessara jóna hefur sömu rafeindaskipan og krypton, frumefni 36?',
    hint: 'Teldu rafeindirnar í hverri jón.',
    right: ['Se²⁻', 'Selen er frumefni 34 og hefur tekið við tveimur rafeindum: {34 + 2 = 36}.'],
    wrong: [
      ['S²⁻', 'Brennisteinn er frumefni 16. Hve margar rafeindir hefur jónin?'],
      ['K⁺', 'Kalíum er frumefni 19. Hve margar rafeindir hefur jónin?'],
      ['Br⁺', 'Bróm er frumefni 35. Bætist við rafeind eða fer hún þegar hleðslan er +1?'],
    ],
  })
);

// ------------------------------------------------------------ names and formulas

const SORTING = topic(
  'sorting',
  pick({
    id: 'flokkun-k2co3',
    prompt: 'Hvert þessara efna er jónaefni?',
    hint: 'Leitaðu að málmi eða fjölatóma jón.',
    right: ['K₂CO₃', 'Kalíum er málmur og karbónat er fjölatóma jón.'],
    wrong: [
      ['CO₂', 'Eru kolefni og súrefni málmar eða málmleysingjar?'],
      ['CS₂', 'Eru kolefni og brennisteinn málmar eða málmleysingjar?'],
      ['NCl₃', 'Eru nitur og klór málmar eða málmleysingjar?'],
    ],
  }),
  pick({
    id: 'flokkun-so3',
    prompt: 'Hvert þessara efna er sameindaefni?',
    hint: 'Sameindaefni eru aðeins úr málmleysingjum.',
    right: ['SO₃', 'Brennisteinn og súrefni eru bæði málmleysingjar.'],
    wrong: [
      ['Na₂S', 'Er natríum málmur eða málmleysingi?'],
      ['NH₄Br', 'Enginn málmur er hér, en er einhver fjölatóma jón í formúlunni?'],
      ['CuO', 'Er kopar málmur eða málmleysingi?'],
    ],
  }),
  pick({
    id: 'flokkun-nh4',
    prompt: 'Hvers vegna er NH₄NO₃ jónaefni þótt enginn málmur sé í því?',
    hint: 'Skiptu formúlunni í tvo hluta sem eru í jónatöflunni.',
    right: [
      'Það er úr tveimur fjölatóma jónum',
      'Ammóníum, NH₄⁺, er jákvæð jón og nítrat, NO₃⁻, neikvæð.',
    ],
    wrong: [
      ['Nitur er málmur', 'Hvar er nitur í lotukerfinu?'],
      ['Í því eru þrjú frumefni', 'Í sykri eru líka þrjú frumefni. Er hann jónaefni?'],
      ['Í því er súrefni', 'Súrefni er í CO₂. Er það jónaefni?'],
    ],
  })
);

const NAME = topic(
  'name',
  pick({
    id: 'heiti-crso4',
    prompt: 'Hvað heitir {Cr₂(SO₄)₃}?',
    hint: 'Súlfat hefur hleðsluna 2−. Hver er þá hleðsla hvorrar krómjónar?',
    right: [
      'Króm(III)súlfat',
      'Þrjár súlfatjónir gefa 6−. Tvær krómjónir jafna það út, svo hvor er 3+.',
    ],
    wrong: [
      ['Króm(II)súlfat', 'Talan er ekki fjöldi krómjóna. Reiknaðu hleðsluna út frá súlfatinu.'],
      ['Díkrómtrísúlfat', 'Þetta er jónaefni. Eru forskeyti í heitum þeirra?'],
      ['Krómsúlfat', 'Króm getur myndað fleiri en eina jón. Hvað vantar þá?'],
    ],
  }),
  pick({
    id: 'heiti-ncl3',
    prompt: 'Hvað heitir {NCl₃}?',
    hint: 'Er þetta jónaefni eða sameindaefni?',
    right: ['Niturtríklóríð', 'Þetta er sameindaefni, svo forskeytið segir fjölda klóratóma.'],
    wrong: [
      ['Nitur(III)klóríð', 'Rómverskar tölur eru við málma. Er nitur málmur?'],
      ['Niturklóríð', 'Í heiti sameindaefnis þarf að koma fram hve mörg atóm eru af hvoru.'],
      ['Tríniturklóríð', 'Við hvort frumefnið á forskeytið?'],
    ],
  }),
  pick({
    id: 'heiti-sroh',
    prompt: 'Hvað heitir {Sr(OH)₂}?',
    hint: 'Strontíum er í flokki 2. Myndar það fleiri en eina jón?',
    right: ['Strontíumhýdroxíð', 'Strontíum myndar aðeins Sr²⁺, svo enga tölu þarf í heitið.'],
    wrong: [
      ['Strontíum(II)hýdroxíð', 'Hvenær þarf að skrifa hleðslu málmsins í heitið?'],
      ['Strontíumdíhýdroxíð', 'Þetta er jónaefni. Eru forskeyti í heitum þeirra?'],
      ['Strontíumoxíð', 'Hver er neikvæða jónin? Er hún úr einu atómi?'],
    ],
  })
);

const FORMULA = topic(
  'formula',
  pick({
    id: 'formula-mno2',
    prompt: 'Hver er formúla mangan(IV)oxíðs?',
    hint: 'Rómverska talan er hleðsla mangans. Hleðsla oxíðs er 2−.',
    right: ['MnO₂', 'Mn⁴⁺ jafnast út á móti tveimur O²⁻.'],
    wrong: [
      ['MnO₄', 'Talan IV er ekki fjöldi oxíðjóna. Hvað segir hún?'],
      ['MnO', 'Jafnast hleðslurnar út?'],
      ['Mn₂O₄', 'Hleðslurnar jafnast út. En eru þetta lægstu tölurnar?'],
    ],
  }),
  pick({
    id: 'formula-nh4co3',
    prompt: 'Hver er formúla ammóníumkarbónats?',
    hint: 'Ammóníum er 1+ og karbónat 2−.',
    right: [
      '(NH₄)₂CO₃',
      'Tvær ammóníumjónir þarf á móti einni karbónatjón. Sviginn er um alla jónina.',
    ],
    wrong: [
      ['NH₄CO₃', 'Jafnast hleðslurnar út?'],
      ['NH₄(CO₃)₂', 'Hvor jónin þarf að vera tvisvar?'],
      ['(NH₃)₂CO₃', 'Ammóníak og ammóníum eru ekki það sama. Hvort er jón?'],
    ],
  }),
  pick({
    id: 'formula-albr3',
    prompt: 'Hver er formúla álbrómíðs?',
    hint: 'Ál er í flokki 13 og bróm í flokki 17.',
    right: ['AlBr₃', 'Al³⁺ þarf þrjár Br⁻ til að hleðslurnar jafnist út.'],
    wrong: [
      ['AlBr', 'Hver er hleðsla áljónarinnar?'],
      ['Al₃Br', 'Hvor jónin þarf að vera þrisvar?'],
      ['AlBr₂', 'Álið gefur frá sér allar gildisrafeindir sínar. Hve margar eru þær?'],
    ],
  })
);

const ENGLISH = topic(
  'english',
  pick({
    id: 'enska-na2co3',
    prompt: 'Hvað heitir {Na₂CO₃}, natríumkarbónat, á ensku?',
    hint: 'Natríum heitir öðru nafni á ensku.',
    right: ['sodium carbonate', 'Endingin -at verður -ate og heitið er tvö orð.'],
    wrong: [
      ['natrium carbonate', 'Seinna orðið er rétt. Hvað heitir natríum á ensku?'],
      ['disodium carbonate', 'Þetta er jónaefni. Eru forskeyti í heitum þeirra?'],
      ['sodium carbide', 'Fyrra orðið er rétt. Hvernig endar heiti CO₃²⁻ á ensku?'],
    ],
  }),
  pick({
    id: 'enska-cucl2',
    prompt: 'Hvað heitir {CuCl₂}, kopar(II)klóríð, á ensku?',
    hint: 'Rómverska talan er á sama stað í báðum málum.',
    right: ['copper(II) chloride', 'Talan segir hleðslu koparsins og endingin -íð verður -ide.'],
    wrong: [
      ['copper dichloride', 'Þetta er jónaefni. Hvernig er fjöldinn þá gefinn til kynna?'],
      ['copper chloride', 'Kopar getur myndað fleiri en eina jón. Hvað vantar?'],
      ['cobalt(II) chloride', 'Talan er rétt. En hvaða málmur er cobalt?'],
    ],
  }),
  pick({
    id: 'enska-n2o3',
    prompt: 'Hvað heitir {N₂O₃}, díniturtríoxíð, á ensku?',
    hint: 'Forskeytin standa við sömu frumefni og á íslensku.',
    right: [
      'dinitrogen trioxide',
      'Forskeytin di og tri segja hve mörg atóm eru af hvoru frumefni.',
    ],
    wrong: [
      ['nitrogen trioxide', 'Hve mörg atóm eru af nitri?'],
      ['nitrogen(III) oxide', 'Er þetta jónaefni eða sameindaefni?'],
      ['trinitrogen dioxide', 'Við hvort frumefnið á hvort forskeyti?'],
    ],
  })
);

const EMPIRICAL = topic(
  'empirical',
  empirical('reynsla-c4h6', 'C₄H₆'),
  empirical('reynsla-c8h8o4', 'C₈H₈O₄'),
  empirical('reynsla-n2h4', 'N₂H₄')
);

export const FIRST_TITLE = 'Fyrir tímaverkefni 1';
export const FIRST_TOPICS: readonly ReviewTopic[] = [
  CHAIN,
  PREFIX,
  DENSITY,
  FIGURES,
  ACCURACY,
  TEMPERATURE,
];

export const SECOND_TITLE = 'Fyrir tímaverkefni 2';
export const SECOND_TOPICS: readonly ReviewTopic[] = [
  PARTICLES,
  SYMBOLS,
  GROUPS,
  VALENCE,
  CONFIG,
  SORTING,
  NAME,
  FORMULA,
  EMPIRICAL,
];

export const FINAL_TITLE = 'Fyrir lokaprófið';
export const FINAL_TOPICS: readonly ReviewTopic[] = [
  CHAIN,
  PREFIX,
  DENSITY,
  FIGURES,
  TEMPERATURE,
  PARTICLES,
  GROUPS,
  CONFIG,
  SHORTHAND,
  VALENCE,
  SORTING,
  NAME,
  ENGLISH,
  EMPIRICAL,
];
