import type { PredictionCard } from '../components/Pages';
import type { HalfId } from '../engine/ker';

/**
 * Kanna: a meter shows only the difference between two half-cells. The student adds two
 * differences to a third, and then looks for where the zero of a table of single values could
 * stand. Only then is the hydrogen electrode given its zero. Nothing here is counted.
 */
export const KANNA_TITLE = 'Kanna';

export const SUM: PredictionCard = {
  setup:
    'Sink og kopar gefa saman {1,10 V} í keri. Kopar og silfur gefa {0,46 V}. Koparinn er katóða í fyrra kerinu en anóða í því seinna.',
  question: 'Hvaða spennu gefa sink og silfur saman?',
  options: [
    { id: 'munur', label: '0,64 V, muninn á tölunum tveimur' },
    { id: 'medaltal', label: '0,78 V, meðaltal þeirra' },
    { id: 'summa', label: '1,56 V, summu þeirra' },
  ],
  outcome: 'summa',
  explanation:
    'Kopar er á milli hinna tveggja. Bilið frá sinki upp í silfur er því bilin tvö samanlögð, eins og hæð í stiga.',
};

/** The half-cells on the ladder, any of which can be given the zero. */
export const RUNGS: readonly HalfId[] = ['Ag', 'Cu', 'H2', 'Zn'];
/** The search is over when this many have been tried, vetni among them. */
export const ZEROS_TO_TRY = 3;

export const ZERO = {
  heading: 'Hvar á núllið að vera?',
  body: 'Mælir sýnir aðeins muninn á tveimur hálfkerum. Til að gefa hverju hálfkeri eina tölu þarf eitt þeirra að fá núllið. Prófaðu nokkur, vetnið líka. Hvað breytist, og hvað ekki?',
  found:
    'Tölurnar breytast en bilin aldrei, svo núllið má vera hvar sem er. Samið var um vetni. Hálfkerið þar sem {2H⁺ + 2e⁻ → H₂} gerist heitir staðalvetnisraftroð og fær {0 V}. Tala hvers hálfkers miðað við það heitir staðalafoxunarspenna, E°.',
};

export const MASS: PredictionCard = {
  setup:
    'E° er {−0,76 V} fyrir sink og {+0,34 V} fyrir kopar. Ker úr þeim er látið ganga í nokkra daga.',
  question: 'Hvað verður um raftroðin?',
  options: [
    { id: 'sink', label: 'Sinkið léttist og koparinn þyngist' },
    { id: 'kopar', label: 'Koparinn léttist og sinkið þyngist' },
    { id: 'baedi', label: 'Bæði léttast jafnmikið' },
  ],
  outcome: 'sink',
  explanation:
    'Sinkið gefur rafeindir og fer út í lausnina sem Zn²⁺. Rafeindirnar fara um vírinn til koparsins, og þar taka Cu²⁺-jónir við þeim og setjast á raftroðið.',
};

export const KANNA_SUMMARY =
  'Spenna kers er munurinn á E° hálfkeranna tveggja. Rafeindirnar fara frá því sem hefur lægra E° til þess sem hefur hærra.';
