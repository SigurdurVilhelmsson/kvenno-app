import type { PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { near, shareLeft, tHalf, timeTo } from '../engine/sundrun';

/**
 * 4. Aldur með kolefni-14: the clock that starts when a living thing dies, how it is read, and
 * what makes it read wrong. The activity of living wood is the book's 13,6 a minute for a gram.
 */
export const KOLEFNI_TITLE = '4. Aldur með kolefni-14';

export const C14 = tHalf('C-14');
const EIGHTH = timeTo(1 / 8, C14);
const CHARCOAL = 87.3;
const CHARCOAL_AGE = timeTo(CHARCOAL / 100, C14);
const LINEN = { now: 10.2, fresh: 13.6 };
const LINEN_AGE = timeTo(LINEN.now / LINEN.fresh, C14);
const WOOD_PERCENT = 100 * shareLeft(10_000, C14);

/** An age as it is said: to the nearest ten. */
const about = (years: number) => {
  const tens = String(Math.round(years / 10) * 10);
  return tens.length > 4 ? tens.replace(/(\d{3})$/, ' $1') : tens;
};

export const KOLEFNI_ITEMS: readonly PracticeItem[] = [
  {
    id: 'klukka',
    kind: 'choice',
    prompt: 'Hvenær fer kolefnisklukkan af stað í viðarbúti?',
    options: [
      {
        id: 'vex',
        text: 'Þegar tréð byrjar að vaxa',
        why: 'Þá tekur tréð sífellt til sín nýtt kolefni úr loftinu. Hvenær hættir það því?',
      },
      {
        id: 'deyr',
        text: 'Þegar tréð deyr',
        correct: true,
        why: 'Á meðan tréð lifir endurnýjast kolefni-14 jafnóðum. Þegar það deyr hættir það að taka til sín kolefni og ekkert bætist við.',
      },
      {
        id: 'grafinn',
        text: 'Þegar búturinn lendir í jörðu',
        why: 'Sundrunin fer ekki eftir því hvar búturinn er. Hvenær hættir nýtt kolefni að bætast við?',
      },
      {
        id: 'finnst',
        text: 'Þegar búturinn finnst',
        why: 'Þá er lesið af klukkunni. Hún hefur gengið lengi.',
      },
    ],
  },
  {
    id: 'bein',
    kind: 'number',
    prompt: 'Hve gamalt er bein þar sem {1/8} af upphaflegri virkni kolefnis-14 er eftir?',
    given: '{t½ = 5730 ár}',
    tolerance: 0,
    fields: [{ label: 'Aldur', unit: 'ár', answer: EIGHTH, percent: 1, digits: 0 }],
    slip: ([typed]) =>
      near(typed, 8 * C14)
        ? 'Hér er margfaldað með 8. Hve oft hefur virknin helmingast?'
        : near(typed, C14 / 8)
          ? 'Hér er deilt með 8. Er beinið eldra eða yngra en einn helmingunartími?'
          : 'Hve oft þarf að helminga til að 1/8 sé eftir?',
    worked: `Virknin hefur helmingast þrisvar: {3 · 5730 = 17 190} ár.`,
  },
  {
    id: 'vidarkol',
    kind: 'number',
    prompt: 'Hve gömul eru viðarkol úr fornu eldstæði?',
    given: `Í kolunum eru {${printDecimal(CHARCOAL)} %} af þeirri virkni kolefnis-14 sem er í nýjum viði. {t½ = 5730 ár}.`,
    hint: 'Hlutfallið sem er eftir er þekkt. Einangraðu t í jöfnunni.',
    tolerance: 0,
    fields: [{ label: 'Aldur', unit: 'ár', answer: CHARCOAL_AGE, percent: 2, digits: 0 }],
    slip: ([typed]) =>
      near(typed, timeTo(1 - CHARCOAL / 100, C14))
        ? 'Þetta væri aldurinn ef 12,7 % væru eftir. Hvort hlutfallið á að vera í jöfnunni?'
        : near(typed, C14 * 2 * (1 - CHARCOAL / 100))
          ? 'Hér er reiknað með að jafnmikið sundrist á hverju ári. Hverfur jafnmikið þegar minna er eftir?'
          : near(typed, CHARCOAL_AGE / Math.LN10)
            ? 'Hér er notað log, en í jöfnunni er náttúrlegi logrinn, ln.'
            : typed < 0
              ? 'Aldur getur ekki verið neikvæður. Hvernig er formerkið á ln af tölu sem er minni en 1?'
              : 'Reiknaðu fyrst k og svo ln af hlutfallinu sem er eftir. Það er −kt.',
    worked: `{k = 1,209 × 10⁻⁴ ár⁻¹} og {ln 0,873 = −0,1358}, svo kolin eru um {${about(CHARCOAL_AGE)} ára} gömul.`,
  },
  {
    id: 'lin',
    kind: 'number',
    prompt: 'Hve gamalt er línklæði sem fannst í gröf?',
    given: `Í hverju grammi af kolefni verða {${printDecimal(LINEN.now)} sundranir} á mínútu, en {${printDecimal(LINEN.fresh)}} í lifandi plöntu. {t½ = 5730 ár}.`,
    tolerance: 0,
    fields: [{ label: 'Aldur', unit: 'ár', answer: LINEN_AGE, percent: 2, digits: 0 }],
    slip: ([typed]) =>
      typed < 0
        ? 'Aldur getur ekki verið neikvæður. Hvort er deilt með virkninni sem er núna eða þeirri sem var?'
        : near(typed, C14 / 2)
          ? 'Hér er reiknað með að jafnmikið sundrist á hverju ári. Hverfur jafnmikið þegar minna er eftir?'
          : near(typed, LINEN_AGE / Math.LN10)
            ? 'Hér er notað log, en í jöfnunni er náttúrlegi logrinn, ln.'
            : 'Virkni má setja í jöfnuna í stað N. Finndu fyrst hve stór hluti hennar er eftir.',
    worked: `{10,2 / 13,6 = 0,750} og {ln 0,750 = −0,288}. Deilt með {k = 1,209 × 10⁻⁴ ár⁻¹} verða það um {${about(LINEN_AGE)} ár}.`,
  },
  {
    id: 'hluti-eftir',
    kind: 'number',
    prompt: 'Hve mörg prósent af kolefni-14 eru eftir í {10 000 ára} gömlum viði?',
    given: '{t½ = 5730 ár}',
    tolerance: 0,
    fields: [{ label: 'Eftir', unit: '%', answer: WOOD_PERCENT, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 100 - WOOD_PERCENT)
        ? 'Þetta er það sem hefur sundrast. Spurt er hvað er eftir.'
        : near(typed, 100 * (1 - 10_000 / (2 * C14)))
          ? 'Hér er reiknað með að jafnmikið sundrist á hverju ári. Hverfur jafnmikið þegar minna er eftir?'
          : near(typed, WOOD_PERCENT / 100)
            ? 'Þetta er hlutfallið. Skrifaðu það í prósentum.'
            : 'Aldurinn er milli eins og tveggja helmingunartíma. Milli hvaða talna er þá svarið?',
    worked: `{k · t = 1,209 × 10⁻⁴ · 10 000 = 1,21} og {e^(−1,21) = 0,298}, svo {${printDecimal(WOOD_PERCENT, 1)} %} eru eftir.`,
  },
  {
    id: 'raetur',
    kind: 'choice',
    prompt:
      'Nýjar rætur hafa vaxið inn í gamlan viðarbút og eru mældar með honum. Hvernig verður aldurinn sem reiknast?',
    options: [
      {
        id: 'har',
        text: 'Of hár',
        why: 'Í rótunum er mikið af kolefni-14. Er þá meira eða minna eftir í sýninu en í viðnum einum?',
      },
      {
        id: 'lagur',
        text: 'Of lágur',
        correct: true,
        why: 'Ræturnar bæta við kolefni-14, svo meira virðist vera eftir. Þess vegna eru sýni hreinsuð fyrir mælingu.',
      },
      {
        id: 'rettur',
        text: 'Réttur, því mælt er í hverju grammi',
        why: 'Hluti af hverju grammi er úr nýju rótunum. Hvaða áhrif hefur það á virknina?',
      },
      {
        id: 'tilviljun',
        text: 'Stundum of hár og stundum of lágur',
        why: 'Í nýjum rótum er alltaf meira af kolefni-14 en í gömlum viði. Í hvora áttina skekkir það aldurinn?',
      },
    ],
  },
  {
    id: 'utblastur',
    kind: 'choice',
    prompt:
      'Tré við umferðargötu tekur til sín koldíoxíð úr útblæstri bíla. Bensín er unnið úr olíu sem er milljóna ára gömul. Hvað sýnir aldursgreining á trénu?',
    hint: 'Hve mikið kolefni-14 er eftir í olíunni?',
    options: [
      {
        id: 'eldra',
        text: 'Það virðist eldra en það er',
        correct: true,
        why: 'Í olíunni er ekkert kolefni-14 eftir. Tréð fær þess vegna minna kolefni-14 úr loftinu en önnur tré, eins og hluti af því hefði þegar sundrast.',
      },
      {
        id: 'yngra',
        text: 'Það virðist yngra en það er',
        why: 'Þá þyrfti að vera meira kolefni-14 í útblæstrinum en í venjulegu lofti. Er það svo?',
      },
      {
        id: 'rett',
        text: 'Aldurinn verður réttur',
        why: 'Kolefnið í trénu kemur úr loftinu í kring. Er hlutfall kolefnis-14 það sama í útblæstri?',
      },
      {
        id: 'olia',
        text: 'Það virðist jafngamalt olíunni',
        why: 'Aðeins hluti af kolefninu í trénu kemur úr útblæstri. Hvaðan kemur hitt?',
      },
    ],
  },
  {
    id: 'hvad',
    kind: 'several',
    prompt: 'Hvað af þessu er hægt að aldursgreina með kolefni-14?',
    options: [
      {
        id: 'handrit',
        text: 'Handrit á kálfskinni frá 14. öld',
        correct: true,
        why: 'Skinnið er af dýri sem lifði fyrir um 700 árum.',
      },
      {
        id: 'risaedla',
        text: 'Risaeðlubein',
        why: 'Risaeðlur dóu út fyrir 66 milljónum ára. Hve mikið kolefni-14 er eftir í beini frá þeim tíma?',
      },
      {
        id: 'fraekorn',
        text: 'Frækorn úr 9000 ára gömlum mó',
        correct: true,
        why: 'Kornið er úr plöntu og innan við tveir helmingunartímar eru liðnir.',
      },
      {
        id: 'hringur',
        text: 'Gullhringur úr kumli',
        why: 'Gull hefur aldrei verið hluti af lifandi veru. Hvaðan ætti kolefni-14 að koma?',
      },
      {
        id: 'hraun',
        text: 'Hraunmoli úr Eldhrauni',
        why: 'Hraun er berg. Tók það einhvern tímann til sín kolefni úr loftinu?',
      },
    ],
    missing:
      'Það vantar eitt enn. Hvað fleira var hluti af lifandi veru fyrir innan við 50 000 árum?',
    worked:
      'Sýnið þarf að vera úr lífveru og ekki eldra en um 50 000 ára. Eftir þann tíma er of lítið kolefni-14 eftir til að mæla það vel.',
  },
];
