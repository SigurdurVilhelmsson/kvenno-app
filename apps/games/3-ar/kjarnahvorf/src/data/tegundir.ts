import { inVersions, type PracticeItem } from '@shared/components';
import { after, neutrons, nuclide, ratio, written } from '@shared/engine/nuclei';
import { formatDecimal } from '@shared/utils';

/**
 * 3. Tegundir sundrunar: where a nucleus stands against the belt says how it decays, and what
 * is sent out says what stops it. The rules of m68854; what stops each radiation, m68858.
 */
export const TEGUNDIR_TITLE = '3. Tegundir sundrunar';

const two = (value: number) => formatDecimal(value, 2);

export const TEGUNDIR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'natrium',
    kind: 'choice',
    prompt: 'Natríum-24 er merkt á kortið. Hvernig sundrast það?',
    options: [
      {
        id: 'jaeind',
        text: 'Með jáeindaútgeislun',
        why: 'Þá fjölgar nifteindum og kjarninn færist upp og til vinstri. Er beltið í þá átt?',
      },
      {
        id: 'beta',
        text: 'Með betasundrun',
        correct: true,
        why: 'Kjarninn er fyrir ofan beltið, með of margar nifteindir. Ein þeirra verður að róteind og eftir er magnesíum-24.',
      },
      {
        id: 'alfa',
        text: 'Með alfasundrun',
        why: 'Hún er algengust hjá kjörnum með fleiri en 83 róteindir. Hve margar eru þær hér?',
      },
      {
        id: 'gamma',
        text: 'Með gammaútgeislun einni saman',
        why: 'Gammageislar breyta ekki fjölda eindanna, svo kjarninn stæði áfram á sama stað.',
      },
    ],
  },
  {
    id: 'neon',
    kind: 'choice',
    prompt: 'Neon-19 er merkt á kortið. Hvernig sundrast það?',
    options: [
      {
        id: 'nifteind',
        text: 'Það sendir frá sér nifteind',
        why: 'Þá færist kjarninn beint niður. Vantar hann ekki frekar nifteindir?',
      },
      {
        id: 'beta',
        text: 'Það sendir frá sér betaeind',
        why: 'Þá verður nifteind að róteind. Hvort á kjarninn of mikið af nifteindum eða róteindum?',
      },
      {
        id: 'alfa',
        text: 'Það sendir frá sér alfaeind',
        why: 'Það gera helst mjög þungir kjarnar. Hvað þarf til að hækka hlutfallið n/p?',
      },
      {
        id: 'jaeind',
        text: 'Það sendir frá sér jáeind',
        correct: true,
        why: 'Kjarninn er fyrir neðan beltið, með of fáar nifteindir. Róteind verður að nifteind og eftir er flúor-19, sem er stöðugt.',
      },
    ],
  },
  {
    id: 'reykskynjari',
    kind: 'choice',
    prompt: 'Í mörgum reykskynjurum er ameríkíum-241. Hvernig sundrast það?',
    given: `{${written('Am-241')}}`,
    options: [
      {
        id: 'alfa',
        text: 'Með alfasundrun',
        correct: true,
        why: 'Róteindirnar eru 95. Svo þungir kjarnar losa sig oftast við tvær róteindir og tvær nifteindir í einu.',
      },
      {
        id: 'beta',
        text: 'Með betasundrun',
        why: 'Hún á við kjarna fyrir ofan beltið. Nær beltið svona langt til hægri?',
      },
      {
        id: 'jaeind',
        text: 'Með jáeindaútgeislun',
        why: 'Hún á helst við létta kjarna með of fáar nifteindir. Hve margar róteindir eru hér?',
      },
      {
        id: 'hremming',
        text: 'Með rafeindarhremmingu',
        why: 'Hún lækkar sætistöluna aðeins um einn. Hvaða sundrun kemur þungum kjarna hraðar nær beltinu?',
      },
    ],
  },
  {
    id: 'orvar',
    kind: 'choice',
    prompt: 'Örvarnar byrja allar í sama kjarna. Hver þeirra sýnir betasundrun?',
    given: 'Lárétti ásinn er fjöldi róteinda og sá lóðrétti fjöldi nifteinda.',
    inOrder: true,
    options: [
      {
        id: 'a',
        text: 'Ör A',
        why: 'Hún fer tvo reiti niður og tvo til vinstri. Hvaða eind tekur tvær nifteindir og tvær róteindir með sér?',
      },
      {
        id: 'b',
        text: 'Ör B',
        why: 'Þar fjölgar nifteindum og róteindum fækkar. Hvað gerist við betasundrun?',
      },
      {
        id: 'c',
        text: 'Ör C',
        correct: true,
        why: 'Nifteindum fækkar um eina og róteindum fjölgar um eina.',
      },
      {
        id: 'd',
        text: 'Ör D',
        why: 'Þar fækkar nifteindum, en róteindirnar eru jafnmargar. Hvað verður um nifteindina við betasundrun?',
      },
    ],
  },
  inVersions(
    'kobalt',
    [
      { id: 'Co-60', name: 'Kóbalt-60', dative: 'kóbalti-60' },
      { id: 'Sr-90', name: 'Strontíum-90', dative: 'strontíum-90' },
      { id: 'Cs-137', name: 'Sesíum-137', dative: 'sesíum-137' },
    ],
    ({ id, name, dative }) => {
      const start = nuclide(id);
      const end = after(start, 'beta');
      const [n, z] = [neutrons(start), start.z];
      const [first, last] = [ratio(start), ratio(end)];
      return {
        prompt: `${name} sundrast með betasundrun. Hvert er n/p fyrir og eftir?`,
        given: `{${written(start)}}`,
        hint: 'Teldu eindirnar fyrir sundrunina og breyttu svo einni nifteind í róteind.',
        tolerance: 0.01,
        fields: [
          { label: 'n/p fyrir', answer: first, digits: 2 },
          { label: 'n/p eftir', answer: last, digits: 2 },
        ],
        slip: ([before, afterwards]) => {
          if (Math.abs(before - start.a / z) < 0.011)
            return 'Fyrri talan er massatalan deilt með sætistölunni. Teldu nifteindirnar einar.';
          if (Math.abs(before - 1 / first) < 0.011)
            return 'Fyrra hlutfallið snýr öfugt. Nifteindirnar eiga að vera í teljaranum.';
          if (Math.abs(before - first) > 0.011)
            return `Byrjaðu á ${dative}. Hve margar nifteindir eru í því á móti ${z} róteindum?`;
          if (Math.abs(afterwards - (n - 1) / z) < 0.011)
            return 'Nifteindunum fækkar um eina. Hvað verður um hana?';
          if (Math.abs(afterwards - (n + 1) / (z - 1)) < 0.011)
            return 'Hér er róteind orðin að nifteind. Betasundrun er á hinn veginn.';
          return 'Fyrri talan er rétt. Hve margar eru róteindirnar og nifteindirnar eftir betasundrun?';
        },
        worked: `Fyrir er hlutfallið {${n}/${z} = ${two(first)}} og eftir er það {${n - 1}/${z + 1} = ${two(last)}}. Hlutfallið lækkar, svo kjarninn færist niður að beltinu.`,
      };
    }
  ),
  {
    id: 'fjolgar',
    kind: 'several',
    prompt: 'Hvað af þessu fjölgar nifteindum í kjarna?',
    options: [
      { id: 'alfa', text: 'Alfasundrun', why: 'Alfaeindin tekur tvær nifteindir með sér.' },
      {
        id: 'beta',
        text: 'Betasundrun',
        why: 'Þá verður nifteind að róteind. Er þetta í rétta átt?',
      },
      {
        id: 'jaeind',
        text: 'Jáeindaútgeislun',
        correct: true,
        why: 'Róteind verður að nifteind og jáeind fer.',
      },
      {
        id: 'hremming',
        text: 'Rafeindarhremming',
        correct: true,
        why: 'Róteind og rafeind verða að nifteind.',
      },
      {
        id: 'gamma',
        text: 'Gammaútgeislun',
        why: 'Gammageislar breyta ekki fjölda kjarnaeindanna.',
      },
    ],
    missing: 'Þig vantar aðra leið. Leitaðu að sundrun þar sem róteind verður að nifteind.',
    worked:
      'Bæði jáeindaútgeislun og rafeindarhremming breyta róteind í nifteind. Sú fyrri er algengari í léttum kjörnum og sú seinni í þungum.',
  },
  {
    id: 'rafsvid',
    kind: 'choice',
    prompt: 'Þrír geislar fara milli hlaðinna platna. Í hverjum þeirra eru betaeindir?',
    inOrder: true,
    options: [
      {
        id: 'a',
        text: 'Geisli A',
        correct: true,
        why: 'Betaeindir eru neikvæðar og dragast að plús. Þær eru líka svo léttar að þær sveigja mest.',
      },
      {
        id: 'b',
        text: 'Geisli B',
        why: 'Þessi geisli sveigir ekkert. Hvað segir það um hleðslu hans?',
      },
      {
        id: 'c',
        text: 'Geisli C',
        why: 'Þessi dregst að mínus. Hvaða hleðslu hafa þá eindirnar?',
      },
    ],
  },
  {
    id: 'stodva',
    kind: 'order',
    prompt: 'Raðaðu geislunum eftir því hve auðvelt er að stöðva þá.',
    given: 'α eru alfaeindir, β eru betaeindir og γ eru gammageislar.',
    first: 'þá sem stöðvast fyrst',
    last: 'þá sem komast lengst',
    things: ['β', 'γ', 'α'],
    order: ['α', 'β', 'γ'],
    inTime: true,
    slip: (order) =>
      order[0] === 'γ'
        ? 'Ljós með mikilli orku rekst sjaldan á atóm. Er þá auðvelt að stöðva það?'
        : order[2] === 'γ'
          ? 'Sá síðasti er réttur. Hvor hinna er þyngri og með meiri hleðslu og rekst því fyrr á?'
          : 'Þungar og hlaðnar eindir rekast oft á atóm á leiðinni. Hvað kemst þá lengst?',
    worked:
      'Pappírsblað stöðvar alfaeindir og þunnur málmur betaeindir. Gammageislar fara í gegnum hvort tveggja og þykkt blý þarf til að draga úr þeim.',
  },
  {
    id: 'radongas',
    kind: 'choice',
    prompt:
      'Radon er geislavirkt gas og sendir frá sér alfaeindir, sem húðin stöðvar. Hvers vegna er það samt hættulegt?',
    options: [
      {
        id: 'edalgas',
        text: 'Það hvarfast við húðina og leysir hana upp',
        why: 'Radon er eðalgas. Hve auðveldlega hvarfast eðalgös?',
      },
      {
        id: 'nifteindir',
        text: 'Alfaeindirnar verða að gammageislum í loftinu',
        why: 'Alfaeind er helíumkjarni. Getur hún orðið að ljósi?',
      },
      {
        id: 'hledsla',
        text: 'Alfaeindirnar safna hleðslu utan á líkamann',
        why: 'Þær stöðvast í ystu frumum húðarinnar, sem eru dauðar. Hvar er engin slík vörn?',
      },
      {
        id: 'lungu',
        text: 'Það berst í lungun og sundrast þar',
        correct: true,
        why: 'Í lungunum er engin húð sem hlífir. Þar lenda alfaeindirnar beint á lifandi frumum og skaða þær.',
      },
    ],
  },
];
