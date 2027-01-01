import { inVersions, type NumberItem, type PracticeItem } from '@shared/components';
import { nuclide, stepsBetween, written, type NuclideLike } from '@shared/engine/nuclei';

/**
 * 4. Geislasundrunarraðir: counting the decays between two nuclei, and which end a series can
 * have. The counts come from the engine.
 */
export const RADIR_TITLE = '4. Geislasundrunarraðir';

/** The worked example before the practice: the series the book says has died out on Earth. */
export const EXAMPLE = { from: nuclide('Np-237'), to: nuclide('Tl-205') } as const;

function series({
  from,
  to,
  words,
}: {
  from: NuclideLike;
  to: NuclideLike;
  words: string;
}): Omit<NumberItem, 'id' | 'kind' | 'versions'> {
  const [start, end] = [nuclide(from), nuclide(to)];
  const { alfa, beta } = stepsBetween(start, end)!;
  const lost = start.a - end.a;
  return {
    prompt: words,
    given: `{${written(start)} → … → ${written(end)}}`,
    tolerance: 0,
    fields: [
      { label: 'Alfasundranir', answer: alfa },
      { label: 'Betasundranir', answer: beta },
    ],
    slip: ([typedAlfa, typedBeta]) => {
      if (typedAlfa === lost)
        return 'Þetta er munurinn á massatölunum. Hve mikið lækkar massatalan í hverri alfasundrun?';
      if (typedAlfa !== alfa)
        return 'Byrjaðu á massatölunni. Hve mikið lækkar hún alls og hve mikið í einni alfasundrun?';
      if (typedBeta === start.z - end.z)
        return 'Þetta er munurinn á sætistölunum. Hver alfasundrun lækkar sætistöluna líka, svo reiknaðu það fyrst.';
      return 'Fjöldi alfasundrana er réttur. Hver væri sætistalan eftir þær einar og hve mikið þarf hún að hækka?';
    },
    worked: `Massatalan lækkar um ${lost}, sem er {${alfa} · 4}. Alfasundranirnar færa sætistöluna í {${start.z} − ${2 * alfa} = ${start.z - 2 * alfa}} og betasundranirnar upp í ${end.z}.`,
  };
}

export const RADIR_ITEMS: readonly PracticeItem[] = [
  inVersions(
    'thorium',
    [
      {
        from: 'Th-232',
        to: 'Pb-208',
        words: 'Þóríumröðin endar á blýi-208. Hve margar sundranir af hvorri gerð eru í henni?',
      },
      {
        from: 'U-238',
        to: 'Pb-206',
        words:
          'Röðin frá úrani-238 endar á blýi-206. Hve margar sundranir af hvorri gerð eru í henni?',
      },
      {
        from: 'Cm-244',
        to: 'Pb-208',
        words:
          'Röðin frá kúríum-244 endar á blýi-208. Hve margar sundranir af hvorri gerð eru í henni?',
      },
    ],
    series
  ),
  {
    id: 'thrjar',
    kind: 'choice',
    prompt:
      'Úran-238 sundrast þrisvar: fyrst alfasundrun og svo tvær betasundranir. Hvaða kjarni er þá kominn?',
    options: [
      {
        id: 'th234',
        text: `Þóríum, {${written('Th-234')}}`,
        why: 'Hér er aðeins alfasundrunin talin. Hvað gerist svo við tvær betasundranir?',
      },
      {
        id: 'pu238',
        text: `Plútóníum, {${written('Pu-238')}}`,
        why: 'Hér eru betasundranirnar taldar. Hvað tók alfaeindin með sér?',
      },
      {
        id: 'u234',
        text: `Úran, {${written('U-234')}}`,
        correct: true,
        why: 'Alfasundrunin tekur tvær róteindir og betasundranirnar skila tveimur. Frumefnið er aftur úran, en fjórum kjarnaeindum léttara.',
      },
      {
        id: 'ra234',
        text: `Radíum, {${written('Ra-234')}}`,
        why: 'Massatalan er rétt. Hvort hækkar eða lækkar sætistalan við betasundrun?',
      },
    ],
  },
  inVersions(
    'radonrod',
    [
      {
        from: 'Rn-222',
        to: 'Pb-206',
        words:
          'Radon-222 úr bergi verður að lokum að blýi-206. Hve margar sundranir af hvorri gerð þarf til þess?',
      },
      {
        from: 'Ra-226',
        to: 'Pb-206',
        words:
          'Radíum-226 úr bergi verður að lokum að blýi-206. Hve margar sundranir af hvorri gerð þarf til þess?',
      },
      {
        from: 'Rn-220',
        to: 'Pb-208',
        words:
          'Radon-220 úr bergi verður að lokum að blýi-208. Hve margar sundranir af hvorri gerð þarf til þess?',
      },
    ],
    series
  ),
  {
    id: 'endir',
    kind: 'choice',
    prompt: 'Fjórir blýkjarnar eru stöðugir. Á hverjum þeirra getur röðin frá úrani-235 endað?',
    hint: 'Hve mikið getur massatalan lækkað með alfasundrunum?',
    options: [
      {
        id: 'pb204',
        text: 'Blý-204',
        why: 'Massatalan þyrfti að lækka um 31. Gengur fjórir upp í þá tölu?',
      },
      {
        id: 'pb206',
        text: 'Blý-206',
        why: 'Massatalan þyrfti að lækka um 29. Gengur fjórir upp í þá tölu?',
      },
      {
        id: 'pb207',
        text: 'Blý-207',
        correct: true,
        why: 'Massatalan lækkar um 28, sem eru sjö alfasundranir. Hjá hinum er munurinn ekki margfeldi af fjórum.',
      },
      {
        id: 'pb208',
        text: 'Blý-208',
        why: 'Massatalan þyrfti að lækka um 27. Gengur fjórir upp í þá tölu?',
      },
    ],
  },
  {
    id: 'beta-med',
    kind: 'choice',
    prompt: 'Hvers vegna eru líka betasundranir í þessum röðum?',
    hint: 'Reiknaðu n/p fyrir úran-238 og aftur eftir nokkrar alfasundranir.',
    options: [
      {
        id: 'hlutfall',
        text: 'Hver alfasundrun hækkar n/p, svo nifteindirnar verða of margar',
        correct: true,
        why: 'Jafnmargar nifteindir og róteindir fara, en léttari kjarni þarf lægra hlutfall. Betasundrun lækkar það aftur.',
      },
      {
        id: 'massi',
        text: 'Betaeindirnar taka með sér þann massa sem alfaeindirnar skildu eftir',
        why: 'Betaeind hefur massatöluna 0. Breytist massatala kjarnans við betasundrun?',
      },
      {
        id: 'rafeindir',
        text: 'Atómið þarf að losna við rafeindir af hvolfunum',
        why: 'Betaeindin kemur úr kjarnanum en ekki af hvolfunum. Hvað breytist í kjarnanum þegar hún fer?',
      },
      {
        id: 'blyid',
        text: 'Alfasundrun hættir þegar 90 róteindir eru eftir',
        why: 'Radon og póloníum hafa færri róteindir en það og sundrast samt með alfasundrun. Hvað verður um hlutfallið n/p?',
      },
    ],
  },
  {
    id: 'radium',
    kind: 'choice',
    prompt:
      'Helmingur af radíum-226 sundrast á 1600 árum. Hvers vegna finnst það samt í bergi sem er milljarða ára gamalt?',
    options: [
      {
        id: 'kalt',
        text: 'Það sundrast hægar þegar það er djúpt í kalda berginu',
        why: 'Kjarnar sundrast jafnhratt hvort sem er heitt eða kalt. Hvaðan gæti nýtt radíum komið?',
      },
      {
        id: 'mikid',
        text: 'Svo mikið var af því í upphafi',
        why: 'Á milljörðum ára helmingast magnið milljón sinnum. Væri þá nokkuð eftir?',
      },
      {
        id: 'nytt',
        text: 'Nýtt radíum verður sífellt til úr úrani',
        correct: true,
        why: 'Radíum-226 er einn liður í röðinni frá úrani-238, sem sundrast mjög hægt. Það myndast því jafnóðum og það hverfur.',
      },
      {
        id: 'geimur',
        text: 'Það berst til jarðar með geislum utan úr geimnum',
        why: 'Radíum finnst þar sem úran er í berginu. Hvað segir það um uppruna þess?',
      },
    ],
  },
];
