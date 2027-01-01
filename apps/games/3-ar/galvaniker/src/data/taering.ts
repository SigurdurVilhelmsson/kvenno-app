import { inVersions, type PracticeItem } from '@shared/components';
import type { Couple } from '@shared/data/electrode-potentials';
import { E, givenE, volts } from '@shared/engine/potentials';
import { printDecimal } from '@shared/utils';

/**
 * 6. Tæring: a galvanic cell nobody built. Iron is the anóða in one place and oxygen takes up
 * the electrons in another, so everything about rust follows from the two sides.
 */
export const TAERING_TITLE = '6. Tæring';

const e = (couple: Couple) => volts(E(couple));

/** E°cell when oxygen and water oxidise a metal, from the two decimals beside the task. */
const corroding = (metal: Couple) => Math.round((E('O2/OH-') - E(metal)) * 100) / 100;
export const RUST = corroding('Fe2+/Fe');
/** The rows beside the choice of a fórnaranóða, highest E° first. */
export const PROTECT_ROWS: readonly Couple[] = [
  'Cu2+/Cu',
  'Sn2+/Sn',
  'Ni2+/Ni',
  'Fe2+/Fe',
  'Zn2+/Zn',
  'Al3+/Al',
  'Mg2+/Mg',
];

export const TAERING_ITEMS: readonly PracticeItem[] = [
  {
    id: 'surefni',
    kind: 'choice',
    prompt: 'Nagli úr járni ryðgar ekki í soðnu vatni með olíu ofan á. Hvers vegna?',
    given: 'Við suðuna fer loftið úr vatninu og olían heldur nýju lofti frá.',
    options: [
      {
        id: 'tekur',
        text: 'Súrefni vantar til að taka við rafeindum járnsins',
        correct: true,
        why: 'Járn oxast ekki nema eitthvað taki við rafeindunum. Í ryðmyndun er það súrefni.',
      },
      {
        id: 'gefur',
        text: 'Súrefni vantar til að gefa járninu rafeindir',
        why: 'Járnið oxast þegar það ryðgar. Hvort vantar það þá rafeindir eða eitthvað sem tekur við þeim?',
      },
      {
        id: 'oxast',
        text: 'Járn oxast ekki í heitu vatni',
        why: 'Naglinn ryðgar ekki heldur þegar vatnið er orðið kalt. Hvað var í vatninu fyrir suðu?',
      },
      {
        id: 'olia',
        text: 'Olían leggst á naglann og ver hann',
        why: 'Olían flýtur ofan á vatninu en naglinn er á kafi. Hverju heldur hún frá?',
      },
    ],
  },
  inVersions<{ metal: string; couple: Couple; when: string; name: string; gen: string }>(
    'spenna',
    [
      { metal: 'Fe', couple: 'Fe2+/Fe', when: 'járn ryðgar', name: 'járn', gen: 'járns' },
      { metal: 'Zn', couple: 'Zn2+/Zn', when: 'sink tærist', name: 'sink', gen: 'sinks' },
    ],
    ({ metal, couple, when, name, gen }) => {
      const answer = corroding(couple);
      const itself = `${when} af sjálfu sér`;
      return {
        prompt: `Hver er staðalkerspennan þegar ${when}?`,
        given: `2${metal} + O₂ + 2H₂O → 2${metal}²⁺ + 4OH⁻\n${givenE(couple, 'O2/OH-')}`,
        hint: 'Hvort efnið afoxast?',
        tolerance: 0.02,
        fields: [{ label: 'E°cell', unit: 'V', answer, signed: true, digits: 2 }],
        slip: ([typed]) =>
          Math.abs(typed + answer) < 0.021
            ? `Talan er rétt en formerkið ekki. ${itself[0].toUpperCase()}${itself.slice(1)}, svo hvert er formerkið?`
            : Math.abs(typed - (E('O2/OH-') + E(couple))) < 0.021
              ? 'Hér eru gildin lögð saman. Kerspenna er munur á þeim, svo gættu að mínusmerkinu.'
              : `Dragðu E° ${gen} frá E° súrefnis. Stuðlarnir breyta engu.`,
        worked: `Súrefni afoxast og ${name} oxast: {0,40 − (${printDecimal(E(couple), 2)}) = ${printDecimal(answer, 2)} V}. Spennan er jákvæð, svo ${itself}.`,
      };
    }
  ),
  {
    id: 'kopar',
    kind: 'choice',
    prompt: 'Járnrör er skrúfað saman við koparrör í röku lofti. Hvað gerist?',
    given: givenE('Fe2+/Fe', 'Cu2+/Cu'),
    options: [
      {
        id: 'jarn',
        text: 'Járnið tærist hraðar, því það verður anóða',
        correct: true,
        why: 'Járn hefur lægra E° og oxast. Rafeindirnar fara í koparinn og þar tekur súrefni við þeim.',
      },
      {
        id: 'kopar-anoda',
        text: 'Koparinn tærist hraðar, því hann verður anóða',
        why: 'Hvor málmurinn hefur lægra E° og lætur frekar af hendi rafeindir?',
      },
      {
        id: 'ver',
        text: 'Járnið tærist hægar, því það verður katóða',
        why: 'Málmur sem er katóða er varinn. Hvort raftroðið hefur hærra E°?',
      },
      {
        id: 'ekkert',
        text: 'Ekkert breytist, því enginn vír er á milli',
        why: 'Rörin snertast. Þarf þá vír til að rafeindirnar komist á milli?',
      },
    ],
  },
  {
    id: 'fornaranoda',
    kind: 'several',
    prompt: 'Hvaða málmar geta verið fórnaranóða fyrir járn?',
    hint: 'Fórnaranóðan á að oxast í stað járnsins.',
    options: [
      { id: 'mg', text: 'Mg', correct: true, why: 'E° er lægra en fyrir járn.' },
      { id: 'zn', text: 'Zn', correct: true, why: 'E° er lægra en fyrir járn.' },
      { id: 'al', text: 'Al', correct: true, why: 'E° er lægra en fyrir járn.' },
      {
        id: 'ni',
        text: 'Ni',
        why: `Nikkel getur það ekki. E° þess er {${e('Ni2+/Ni')}}, hærra en fyrir járn. Hvort þeirra oxast þá?`,
      },
      {
        id: 'sn',
        text: 'Sn',
        why: `Tin getur það ekki. E° þess er {${e('Sn2+/Sn')}}, hærra en fyrir járn. Hvort þeirra oxast þá?`,
      },
      {
        id: 'cu',
        text: 'Cu',
        why: `Kopar getur það ekki. E° hans er {${e('Cu2+/Cu')}}, hærra en fyrir járn. Hvort þeirra oxast þá?`,
      },
    ],
    missing: 'Þetta er rétt svo langt sem það nær, en fleiri málmar geta þetta.',
    worked: `Þeir málmar sem hafa lægra E° en {${e('Fe2+/Fe')}} oxast í stað járnsins. Þess vegna eru slíkar anóður á skipum og í hitakútum.`,
  },
  {
    id: 'rispa',
    kind: 'choice',
    prompt: 'Tvær húðaðar járnplötur rispast niður í járn. Á hvorri ryðgar járnið í rispunni?',
    given: `Önnur er húðuð með tini og hin með sinki.\nE° er {${e('Fe2+/Fe')}} fyrir járn, {${e('Sn2+/Sn')}} fyrir tin og {${e('Zn2+/Zn')}} fyrir sink.`,
    hint: 'Hugsaðu um hvora rispu sem ker. Hvor málmurinn er anóða?',
    options: [
      {
        id: 'tin',
        text: 'Þeirri með tininu, því þar er járnið anóða',
        correct: true,
        why: 'Járn hefur lægra E° en tin og oxast. Við sinkið er járnið katóða og sinkið tærist í þess stað.',
      },
      {
        id: 'sink',
        text: 'Þeirri með sinkinu, því þar er járnið anóða',
        why: 'Berðu saman E° sinks og járns. Hvort þeirra oxast frekar?',
      },
      {
        id: 'badum',
        text: 'Báðum jafnt, því rispan hleypir súrefni að',
        why: 'Súrefni kemst að á báðum stöðum. Hvor málmurinn gefur því rafeindirnar?',
      },
      {
        id: 'tin-oxast',
        text: 'Þeirri með tininu, því tinið oxast og smitar járnið',
        why: 'Platan er rétt valin. En hvor málmurinn hefur lægra E° og oxast sá sem hefur hærra E°?',
      },
    ],
  },
  {
    id: 'salt',
    kind: 'choice',
    prompt: 'Bílar ryðga hraðar þar sem salti er dreift á vegi. Hvers vegna?',
    options: [
      {
        id: 'jonir',
        text: 'Jónirnar bera hleðslu milli anóðu og katóðu',
        correct: true,
        why: 'Saltvatn gegnir hlutverki saltbrúar. Í hreinu vatni eru fáar jónir og hvarfið er hægara.',
      },
      {
        id: 'oxari',
        text: 'Saltið er sterkur oxari og tekur rafeindir af járninu',
        why: 'Hvorki Na⁺ né Cl⁻ tekur rafeindir af járni. Hvaða efni gerir það?',
      },
      {
        id: 'anoda',
        text: 'Saltið verður anóða í stað járnsins',
        why: 'Þá myndi saltið verja járnið. Hvað gera jónir í lausn í galvaníkeri?',
      },
      {
        id: 'vatn',
        text: 'Saltið heldur vatninu frá járninu',
        why: 'Þá myndi járnið ryðga hægar. Hvað gera jónir í lausn í galvaníkeri?',
      },
    ],
  },
];
