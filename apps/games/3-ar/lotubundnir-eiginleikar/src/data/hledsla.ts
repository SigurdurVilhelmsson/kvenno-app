import { inVersions } from '@shared/components';
import { elementOf } from '@shared/data/periodic-table';
import { fullText, ionConfig, atomConfig, outerConfig } from '@shared/engine/electrons';

import {
  atom,
  coreElectrons,
  electrons,
  ion,
  protons,
  simpleCount,
  speciesText,
  type Species,
} from '../engine/kjarnhledsla';
import type { Item, NumberItem } from '../items';

/**
 * 1. Virk kjarnhleðsla: the simple count, and what it tells about size and ionisation energy.
 *
 * The ionisation energies are the school's book's (Efnafræði 2e, kafli 6, m68735): the first
 * ones from its figure, which rounds to tens, and kalíum's first two from its table (418,8 and
 * 3051,8). The figure and the table are never on one screen.
 */

export const HLEDSLA_TITLE = '1. Virk kjarnhleðsla';

export const IE1 = { Na: 490, K: 420, Mg: 730, Cl: 1250 } as const;
export const K_SUCCESSIVE = [418.8, 3051.8] as const;

/** The outer electrons after the noble gas inside the outermost shell: `[Ne] 3s² 3p⁶`. */
export function configText(species: Species): string {
  const z = elementOf(species.symbol).z;
  if (species.charge === 0) {
    const core = { He: 2, Ne: 10, Ar: 18 };
    const inside = coreElectrons(species);
    const gas = Object.entries(core).find(([, count]) => count === inside)![0];
    return `[${gas}] ${fullText(outerConfig(z, atomConfig(z)))}`;
  }
  return fullText(ionConfig(z, species.charge));
}

/** What went wrong in a simple count, told by the number that came out. */
export function simpleSlip(typed: number, species: Species): string {
  const p = protons(species);
  if (typed === p)
    return 'Þetta er fjöldi róteinda. Kjarnarafeindirnar skerma hluta af hleðslunni.';
  if (typed === p - (electrons(species) - 1)) {
    return 'Hér eru allar hinar rafeindirnar dregnar frá. Í einföldu aðferðinni skerma aðeins kjarnarafeindirnar.';
  }
  if (species.charge !== 0 && typed === simpleCount(atom(species.symbol))) {
    return 'Þetta er talan fyrir atómið. Jónin hefur aðra rafeindaskipan, svo teldu kjarnarafeindirnar í henni.';
  }
  if (typed === coreElectrons(species)) {
    return 'Þetta er fjöldi kjarnarafeinda. Dragðu hann frá fjölda róteinda.';
  }
  return 'Teldu rafeindirnar á hvolfunum innan við ysta hvolfið og dragðu þær frá fjölda róteinda.';
}

const workedCount = (species: Species) =>
  `Í ${speciesText(species)}: ${protons(species)} róteindir − ${coreElectrons(species)} kjarnarafeindir gefur {+${simpleCount(species)}}.`;

const COUNT_HINT =
  'Rafeindaskipanin segir hvaða hvolf er yst. Allar rafeindir á hvolfunum innan við það eru kjarnarafeindir.';

interface CountTask {
  prompt: string;
  species: readonly Species[];
  after: string;
}

const countItem = (id: string, ...tasks: [CountTask, ...CountTask[]]): NumberItem =>
  inVersions(id, tasks, ({ prompt, species, after }) => {
    const single = species.length === 1;
    return {
      prompt,
      given: species
        .map((s) => `${speciesText(s)}: ${protons(s)} róteindir, {${configText(s)}}`)
        .join('\n'),
      hint: COUNT_HINT,
      tolerance: 0,
      fields: species.map((s) => ({
        label: single ? 'Virk kjarnhleðsla' : `Í ${speciesText(s)}`,
        prefix: '+',
        answer: simpleCount(s),
      })),
      slip: (entries) => {
        const wrong = species.findIndex((s, i) => entries[i] !== simpleCount(s));
        const at = Math.max(wrong, 0);
        const why = simpleSlip(entries[at], species[at]);
        return single ? why : `${speciesText(species[at])}: ${why}`;
      },
      worked: [...species.map(workedCount), after].join('\n'),
    };
  });

export const HLEDSLA_ITEMS: readonly Item[] = [
  countItem(
    'surefni',
    {
      prompt: 'Hver er virka kjarnhleðslan sem gildisrafeind í súrefnisatómi verður fyrir?',
      species: [atom('O')],
      after: 'Gildisrafeindirnar eru á sama hvolfi og eru ekki taldar með þeim sem skerma.',
    },
    {
      prompt: 'Hver er virka kjarnhleðslan sem gildisrafeind í nituratómi verður fyrir?',
      species: [atom('N')],
      after: 'Gildisrafeindirnar eru á sama hvolfi og eru ekki taldar með þeim sem skerma.',
    },
    {
      prompt: 'Hver er virka kjarnhleðslan sem gildisrafeind í fosfóratómi verður fyrir?',
      species: [atom('P')],
      after: 'Gildisrafeindirnar eru á sama hvolfi og eru ekki taldar með þeim sem skerma.',
    }
  ),
  {
    id: 'be-o',
    kind: 'choice',
    prompt: 'Hvort er minna, beryllíumatóm eða súrefnisatóm?',
    given: 'Virk kjarnhleðsla er {+2} í Be og {+6} í O.',
    options: [
      {
        id: 'be',
        text: 'Be, því það hefur færri rafeindir',
        why: 'Fjöldi rafeinda ræður ekki stærðinni þegar þær eru á sama hvolfi. Berðu saman hve fast kjarninn togar í þær.',
      },
      {
        id: 'o-hvolf',
        text: 'O, því það hefur færri hvolf',
        why: 'Hvolfin eru jafnmörg í atómunum tveimur. Leitaðu að öðrum mun á þeim.',
      },
      {
        id: 'o',
        text: 'O, því kjarninn togar fastar í sama hvolf',
        correct: true,
        why: 'Ysta hvolfið er annað hvolf í báðum atómum. Í O verða rafeindirnar þar fyrir {+6} en aðeins {+2} í Be, svo þær eru nær kjarnanum.',
      },
      {
        id: 'eins',
        text: 'Þau eru jafnstór, því hvolfin eru jafnmörg',
        why: 'Hvolfin eru jafnmörg, en kjarninn togar misfast í ysta hvolfið.',
      },
    ],
  },
  countItem(
    'kalium',
    {
      prompt: 'Hver er virka kjarnhleðslan sem gildisrafeind í kalíumatómi verður fyrir?',
      species: [atom('K')],
      after:
        'Róteindirnar eru 19, en ysta rafeindin verður aðeins fyrir jafnmiklu togi og frá einni.',
    },
    {
      prompt: 'Hver er virka kjarnhleðslan sem gildisrafeind í kalsíumatómi verður fyrir?',
      species: [atom('Ca')],
      after:
        'Róteindirnar eru 20, en ystu rafeindirnar verða aðeins fyrir jafnmiklu togi og frá tveimur.',
    }
  ),
  {
    id: 'na-k',
    kind: 'choice',
    prompt: 'Hvort atómið heldur ystu rafeindinni fastar, Na eða K?',
    given: 'Virk kjarnhleðsla er {+1} í báðum atómum.',
    options: [
      {
        id: 'k',
        text: 'K, því það hefur fleiri róteindir',
        why: 'Róteindirnar eru fleiri í K, en kjarnarafeindirnar eru það líka. Eftir stendur {+1} í báðum.',
      },
      {
        id: 'na',
        text: 'Na, því rafeindin er nær kjarnanum',
        correct: true,
        why: `Rafeindin er á þriðja hvolfi í Na en á því fjórða í K. Sama hleðsla togar veikar í rafeind sem er fjær. Fyrsta jónunarorkan er {${IE1.Na} kJ/mól} í Na og {${IE1.K} kJ/mól} í K.`,
      },
      {
        id: 'eins',
        text: 'Þau halda henni jafnfast, því talan er sú sama',
        why: 'Virka kjarnhleðslan segir ekki allt. Á hvaða hvolfi er rafeindin í hvoru atómi?',
      },
    ],
  },
  countItem(
    'kaliumjon',
    {
      prompt:
        'Kalíum missir gildisrafeindina og verður K⁺. Hver er virka kjarnhleðslan sem ystu rafeindirnar í jóninni verða fyrir?',
      species: [ion('K', 1)],
      after: 'Nú er þriðja hvolfið yst, svo rafeindirnar þar eru ekki lengur kjarnarafeindir.',
    },
    {
      prompt:
        'Kalsíum missir gildisrafeindirnar tvær og verður Ca²⁺. Hver er virka kjarnhleðslan sem ystu rafeindirnar í jóninni verða fyrir?',
      species: [ion('Ca', 2)],
      after: 'Nú er þriðja hvolfið yst, svo rafeindirnar þar eru ekki lengur kjarnarafeindir.',
    }
  ),
  {
    id: 'onnur-jonun',
    kind: 'choice',
    prompt: 'Hve há er önnur jónunarorka kalíums, þegar K⁺ missir rafeind?',
    given: `Sú fyrsta er {${Math.round(K_SUCCESSIVE[0])} kJ/mól}. Virk kjarnhleðsla er {+1} í K og {+9} í K⁺.`,
    options: [
      {
        id: 'sjofold',
        text: 'Um sjöfalt hærri',
        correct: true,
        why: `Hún er {${Math.round(K_SUCCESSIVE[1])} kJ/mól}. Rafeindin er tekin af þriðja hvolfi, nær kjarnanum, og verður fyrir {+9} í stað {+1}.`,
      },
      {
        id: 'svipud',
        text: 'Svipuð',
        why: 'Hún væri svipuð ef rafeindirnar væru á sama hvolfi og fyndu jafnmikið tog. Hvorugt á við hér.',
      },
      {
        id: 'tvofold',
        text: 'Um tvöfalt hærri',
        why: 'Það vantar mikið upp á. Togið er margfalt meira og rafeindin er auk þess nær kjarnanum.',
      },
      {
        id: 'laegri',
        text: 'Lægri, því jónin hefur færri rafeindir',
        why: 'Jónin hefur jákvæða hleðslu og heldur rafeindunum fastar en atómið.',
      },
    ],
  },
  countItem(
    'klorid',
    {
      prompt:
        'Klór bætir við sig rafeind og verður Cl⁻. Hver er virka kjarnhleðslan sem ystu rafeindirnar í jóninni verða fyrir?',
      species: [ion('Cl', -1)],
      after:
        'Nýja rafeindin fór á ysta hvolfið. Kjarnarafeindirnar eru jafnmargar og áður, svo talan er sú sama og í Cl.',
    },
    {
      prompt:
        'Brennisteinn bætir við sig tveimur rafeindum og verður S²⁻. Hver er virka kjarnhleðslan sem ystu rafeindirnar í jóninni verða fyrir?',
      species: [ion('S', -2)],
      after:
        'Nýju rafeindirnar fóru á ysta hvolfið. Kjarnarafeindirnar eru jafnmargar og áður, svo talan er sú sama og í S.',
    }
  ),
  {
    id: 'mg-cl',
    kind: 'choice',
    prompt: 'Hvor er fyrsta jónunarorka klórs?',
    given: `Önnur þessara talna er jónunarorka magnesíums og hin klórs: {${IE1.Mg} kJ/mól} og {${IE1.Cl} kJ/mól}.`,
    options: [
      {
        id: 'laegri-fleiri',
        text: `${IE1.Mg}, því klór hefur fleiri rafeindir að taka af`,
        why: 'Það skiptir ekki máli hve margar rafeindirnar eru, heldur hve fast kjarninn heldur þeirri sem fer.',
      },
      {
        id: 'haerri',
        text: `${IE1.Cl}, því virka kjarnhleðslan er hærri`,
        correct: true,
        why: 'Ystu rafeindirnar eru á þriðja hvolfi í báðum. Þær verða fyrir {+7} í Cl en {+2} í Mg, svo erfiðara er að taka rafeind af klóri.',
      },
      {
        id: 'laegri-tekur',
        text: `${IE1.Mg}, því klór vill taka við rafeindum`,
        why: 'Klór tekur við rafeind af því að kjarninn togar fast í ysta hvolfið. Hvað þýðir það þegar taka á rafeind af því?',
      },
      {
        id: 'haerri-staerra',
        text: `${IE1.Cl}, því klóratóm er stærra`,
        why: 'Klóratóm er minna en magnesíumatóm. Rafeind í stóru atómi er líka lausari en í litlu, ekki fastari.',
      },
    ],
  },
  countItem(
    'al',
    {
      prompt: 'Hver er virk kjarnhleðsla sem ystu rafeindirnar verða fyrir í Al og í Al³⁺?',
      species: [atom('Al'), ion('Al', 3)],
      after:
        'Þegar allar gildisrafeindirnar eru farnar er annað hvolfið yst og þar er togið miklu meira.',
    },
    {
      prompt: 'Hver er virk kjarnhleðsla sem ystu rafeindirnar verða fyrir í Mg og í Mg²⁺?',
      species: [atom('Mg'), ion('Mg', 2)],
      after:
        'Þegar allar gildisrafeindirnar eru farnar er annað hvolfið yst og þar er togið miklu meira.',
    }
  ),
];
