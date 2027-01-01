import { inVersions } from '@shared/components';

import type { Item } from '../items';
import { orderItem } from './order';

/**
 * 5. Jónunarorka og rafeindasækni: what it takes to pull an electron off an atom, what is let go
 * when one is added, and the places where a filled or a crowded subshell breaks the trend.
 *
 * Every number is the school's book's (Efnafræði 2e, kafli 6, m68735). `IE1` and `EA` are from
 * its two figures, which round to tens and to ones, and `SC` is a row of its table of successive
 * ionisation energies. The figure of electron affinities prints −20 for S and −30 for Ne, which
 * fit no other source (S is about −200), so neither element is used here.
 */
export const ORKA_TITLE = '5. Jónunarorka og rafeindasækni';

/** Fyrsta jónunarorka, kJ/mól. */
export const IE1 = {
  Na: 490,
  K: 420,
  Rb: 400,
  Mg: 730,
  Zn: 910,
  Ga: 580,
  C: 1090,
  Pb: 710,
  F: 1680,
  Cl: 1250,
} as const;

/** Rafeindasækni, kJ/mól: negative where energy is let go. */
export const EA = {
  Na: -53,
  Mg: 230,
  Al: -44,
  Si: -120,
  F: -322,
  Cl: -348,
  Br: -324,
} as const;

/** Skandíum, 1st to 5th, rounded to ones. */
export const SC = [633, 1235, 2389, 7091, 8843] as const;

/** The book's rows for Sc, Ca and K. Each has one jump, from the last gildisrafeind inwards. */
const JUMPS = [
  {
    energies: SC,
    valence: 3,
    worked:
      'Fjórða talan er um þrefalt hærri en sú þriðja, en hækkunin er um tvöföld í skrefunum á undan. Þrjár fyrstu rafeindirnar eru gildisrafeindir og sú fjórða kjarnarafeind. Frumefnið er skandíum.',
  },
  {
    energies: [590, 1145, 4912, 6491, 8153],
    valence: 2,
    worked:
      'Þriðja talan er um fjórfalt hærri en önnur talan, en hækkunin er um tvöföld í skrefinu á undan. Tvær fyrstu rafeindirnar eru gildisrafeindir og sú þriðja kjarnarafeind. Frumefnið er kalsíum.',
  },
  {
    energies: [419, 3052, 4420, 5877, 7976],
    valence: 1,
    worked:
      'Önnur talan er um sjöfalt hærri en sú fyrsta, en hækkunin er miklu minni í skrefunum á eftir. Fyrsta rafeindin er gildisrafeind og sú næsta kjarnarafeind. Frumefnið er kalíum.',
  },
] as const;

/** `−348`, `+230`: with a true minus sign, and a plus where the sign is the point. */
export const signed = (value: number): string => (value < 0 ? `−${Math.abs(value)}` : `+${value}`);

const kJ = (value: number | string) => `{${value} kJ/mól}`;
/** `{Na −53}, {Mg +230}` */
const affinity = (...symbols: (keyof typeof EA)[]) => symbols.map((s) => `{${s} ${signed(EA[s])}}`);

const IE_THINGS = ['Cl', 'Rb', 'F', 'Mg'] as const;
export const IE_ORDER = [...IE_THINGS].sort((a, b) => IE1[a] - IE1[b]);
const EA_THINGS = ['Si', 'Cl', 'Al', 'Br'] as const;
export const EA_ORDER = [...EA_THINGS].sort((a, b) => EA[b] - EA[a]);

const TRANSFERS = [
  {
    from: 'Na',
    to: 'Cl',
    atoms: ['Natríumatóm', 'klóratómi'],
    names: ['natríum', 'klór'],
  },
  {
    from: 'K',
    to: 'F',
    atoms: ['Kalíumatóm', 'flúoratómi'],
    names: ['kalíum', 'flúor'],
  },
  {
    from: 'Na',
    to: 'Br',
    atoms: ['Natríumatóm', 'brómatómi'],
    names: ['natríum', 'bróm'],
  },
] as const;

/** What moving one electron from Na to Cl costs, both in the gas phase. */
export const TRANSFER = IE1.Na + EA.Cl;

export const ORKA_ITEMS: readonly Item[] = [
  {
    id: 'jafna',
    kind: 'choice',
    prompt: 'Hvaða jafna lýsir fyrstu jónunarorku kalíums?',
    options: [
      {
        id: 'gas',
        text: 'K(g) → K⁺(g) + e⁻',
        correct: true,
        why: `Stakt kalíumatóm á gasformi missir lausustu rafeindina. Til þess þarf ${kJ(IE1.K)}.`,
      },
      {
        id: 'fast',
        text: 'K(s) → K⁺(g) + e⁻',
        why: 'Hér þarf líka orku til að losa atómin hvert frá öðru í föstum málminum. Jónunarorka á við stök atóm.',
      },
      {
        id: 'tekur',
        text: 'K(g) + e⁻ → K⁻(g)',
        why: 'Hér tekur atómið við rafeind. Hvort missir atóm rafeind eða fær þegar það jónast?',
      },
      {
        id: 'onnur',
        text: 'K⁺(g) → K²⁺(g) + e⁻',
        why: 'Hér er rafeind tekin af jón sem hefur þegar misst eina. Hvor rafeindin er tekin hér, sú fyrsta eða sú næsta?',
      },
    ],
  },
  orderItem({
    id: 'ie-rod',
    prompt: 'Raðaðu atómunum eftir fyrstu jónunarorku.',
    hint: 'Hvaða hvolf er yst í hverju atómi og hve há er virka kjarnhleðslan?',
    first: 'atómið með lægstu jónunarorkuna',
    last: 'það með hæstu',
    things: IE_THINGS,
    order: IE_ORDER,
    compare:
      'Hvort heldur fastar í ystu rafeindina? Skoðaðu hvaða hvolf er yst og svo virku kjarnhleðsluna.',
    worked: `Ysta rafeind Rb er á fimmta hvolfi og verður fyrir {+1}. Mg og Cl hafa þriðja hvolfið yst og ystu rafeindir þeirra verða fyrir {+2} og {+7}. Í F verða þær líka fyrir {+7}, en á öðru hvolfi. Tölurnar eru ${IE_ORDER.slice(
      0,
      3
    )
      .map((s) => `{${s} ${IE1[s]}}`)
      .join(', ')} og ${`{F ${IE1.F} kJ/mól}`}.`,
  }),
  inVersions<(typeof JUMPS)[number]>('stokk', JUMPS, ({ energies, valence, worked }) => ({
    prompt: 'Hve margar gildisrafeindir hefur frumefnið?',
    given: `Jónunarorkur þess, frá fyrstu til fimmtu, eru {${energies[0]}}, {${energies[1]}}, {${energies[2]}}, {${energies[3]}} og ${kJ(energies[4])}.`,
    hint: 'Kjarnarafeindir eru miklu fastar bundnar en gildisrafeindir. Hvar stekkur orkan upp?',
    tolerance: 0,
    fields: [{ label: 'Gildisrafeindir', answer: valence }],
    slip: ([typed]) =>
      typed === valence + 1
        ? 'Þú fannst stökkið. Er rafeindin sem kostar svona mikið gildisrafeind eða kjarnarafeind?'
        : 'Jónunarorkan hækkar alltaf við hverja rafeind. Leitaðu að stökkinu þar sem hún hækkar miklu meira en annars staðar.',
    worked,
  })),
  {
    id: 'zn-ga',
    kind: 'choice',
    prompt:
      'Gallíum er næst á eftir sinki í lotukerfinu. Hvers vegna er samt auðveldara að taka af því rafeind?',
    given: `Fyrsta jónunarorka er {${IE1.Zn}} í Zn og ${kJ(IE1.Ga)} í Ga.`,
    options: [
      {
        id: 'p',
        text: 'Rafeindin fer úr 4p í Ga en úr 4s í Zn',
        correct: true,
        why: 'Rafeind í 4p hefur hærri orku en rafeind í 4s og er meira skermuð, svo minna þarf til að fjarlægja hana.',
      },
      {
        id: 'fimmta',
        text: 'Ysta rafeindin í Ga er á fimmta hvolfi',
        why: 'Gallíum er í fjórðu lotu eins og sink, svo sama hvolfið er yst í báðum.',
      },
      {
        id: 'roteindir',
        text: 'Kjarni Ga hefur færri róteindir',
        why: 'Sætistalan hækkar um einn, svo kjarni Ga hefur einni róteind fleira. Skoðaðu hvaða undirhvolf eru yst.',
      },
      {
        id: 'fullt',
        text: 'Ga hefur fullt undirhvolf yst en Zn ekki',
        why: 'Skrifaðu rafeindaskipan beggja. Hvort þeirra hefur fullt undirhvolf yst?',
      },
    ],
  },
  {
    id: 'formerki',
    kind: 'choice',
    prompt: `Rafeindasækni klórs er ${kJ(signed(EA.Cl))}. Hvað segir mínusinn?`,
    options: [
      {
        id: 'losnar',
        text: 'Orka losnar þegar klóratóm tekur við rafeind',
        correct: true,
        why: `Þegar mól af klóratómum tekur við rafeindum losna {${Math.abs(EA.Cl)} kJ}. Jónin er orkulægri en atómið og laus rafeind.`,
      },
      {
        id: 'tharf',
        text: 'Orku þarf til að bæta rafeindinni við',
        why: 'Þá væri talan jákvæð, eins og jónunarorkan er alltaf.',
      },
      {
        id: 'hledsla',
        text: 'Jónin sem myndast hefur neikvæða hleðslu',
        why: 'Jónin hefur neikvæða hleðslu, en talan lýsir orkubreytingu og ekki hleðslu.',
      },
      {
        id: 'missir',
        text: 'Klóratóm missir rafeind auðveldlega',
        why: `Það kostar ${kJ(IE1.Cl)} að taka rafeind af klóratómi. Rafeindasækni lýsir því sem gerist þegar rafeind bætist við.`,
      },
    ],
  },
  orderItem({
    id: 'ea-rod',
    prompt: 'Raðaðu atómunum eftir því hve mikil orka losnar þegar þau taka við rafeind.',
    hint: 'Meira losnar þegar kjarninn togar fast í nýju rafeindina. Hugsaðu um virku kjarnhleðsluna og svo hvolfið.',
    first: 'atómið þar sem minnst losnar',
    last: 'það þar sem mest losnar',
    things: EA_THINGS,
    order: EA_ORDER,
    compare: 'Hvort togar fastar í nýja rafeind?',
    worked: `Rafeindasæknin er ${affinity('Al', 'Si', 'Br').join(', ')} og {Cl ${signed(EA.Cl)} kJ/mól}. Virka kjarnhleðslan er hæst í Br og Cl, {+7} í báðum, en í Br fer rafeindin á fjórða hvolf, fjær kjarnanum.`,
  }),
  {
    id: 'ea-mg',
    kind: 'choice',
    prompt: 'Orka losnar þegar Na tekur við rafeind en ekki þegar Mg gerir það. Hvers vegna?',
    given: `Rafeindasæknin er {${signed(EA.Na)}} í Na og ${kJ(signed(EA.Mg))} í Mg.`,
    options: [
      {
        id: 'fullt',
        text: '3s er fullt í Mg, svo rafeindin fer í 3p',
        correct: true,
        why: 'Í 3p er nýja rafeindin orkuhærri og meira skermuð. Í Na er pláss fyrir hana í 3s.',
      },
      {
        id: 'laegri',
        text: 'Virka kjarnhleðslan er lægri í Mg en í Na',
        why: 'Hún er {+1} í Na og {+2} í Mg. Skoðaðu í hvaða undirhvolf nýja rafeindin fer.',
      },
      {
        id: 'malmur',
        text: 'Mg er málmur og málmar taka ekki við rafeindum',
        why: 'Na er líka málmur og þar losnar orka. Eitthvað annað er ólíkt með atómunum.',
      },
      {
        id: 'hvolf',
        text: 'Þriðja hvolfið er fullt í Mg',
        why: 'Á þriðja hvolfi í Mg eru aðeins tvær rafeindir. Skoðaðu undirhvolfin.',
      },
    ],
  },
  {
    id: 'ea-f',
    kind: 'choice',
    prompt: 'F er minna atóm en Cl. Hvers vegna losnar samt minni orka þegar F tekur við rafeind?',
    given: `Rafeindasæknin er {${signed(EA.F)}} í F og ${kJ(signed(EA.Cl))} í Cl.`,
    options: [
      {
        id: 'throngt',
        text: 'Annað hvolfið er lítið, svo rafeindirnar þar hrinda nýju rafeindinni meira frá sér',
        correct: true,
        why: 'Sjö rafeindir eru þar fyrir á litlu svæði. Í Cl er rýmra um þær á þriðja hvolfi.',
      },
      {
        id: 'fullt',
        text: 'Annað hvolfið er fullt í F',
        why: 'Þar eru sjö rafeindir og pláss fyrir eina í viðbót.',
      },
      {
        id: 'hledsla',
        text: 'Gildisrafeindirnar í F eru meira skermaðar en í Cl',
        why: 'Í F eru aðeins tvær kjarnarafeindir. Einfalda aðferðin gefur {+7} í báðum atómum.',
      },
      {
        id: 'missir',
        text: 'F missir frekar rafeind en Cl',
        why: `Jónunarorka F er {${IE1.F}} en jónunarorka Cl ${kJ(IE1.Cl)}, svo F heldur fastar í sínar rafeindir.`,
      },
    ],
  },
  inVersions<(typeof TRANSFERS)[number]>('na-cl', TRANSFERS, ({ from, to, atoms, names }) => {
    const cost = IE1[from] + EA[to];
    return {
      prompt: `${atoms[0]} gefur ${atoms[1]} rafeind og bæði eru á gasformi. Hve mikla orku þarf í allt?`,
      given: `Fyrsta jónunarorka ${from} er ${kJ(IE1[from])} og rafeindasækni ${to} er ${kJ(signed(EA[to]))}.`,
      hint: `Fyrst missir ${names[0]} rafeind og svo tekur ${names[1]} við henni. Hvort skrefið kostar orku?`,
      tolerance: 0,
      fields: [{ label: 'Orka', unit: 'kJ/mól', answer: cost }],
      slip: ([typed]) =>
        typed === IE1[from] - EA[to]
          ? 'Hér kosta bæði skrefin orku. Hvað segir formerkið á rafeindasækninni?'
          : typed === -cost
            ? 'Formerkið er öfugt. Hvort er meira, orkan sem þarf eða orkan sem losnar?'
            : 'Leggðu saman orkubreytingar skrefanna tveggja, hvora með sínu formerki.',
      worked: `{${IE1[from]} − ${Math.abs(EA[to])} = ${cost} kJ/mól}. Flutningurinn einn og sér kostar því orku. Mun meiri orka losnar svo þegar jónirnar dragast saman í kristal.`,
    };
  }),
];
