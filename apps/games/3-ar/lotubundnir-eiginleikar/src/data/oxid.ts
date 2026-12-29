import type { Item } from '../items';
import { orderItem } from './order';
import { IE1 } from './orka';

/**
 * 6. Málmar, málmleysingjar og oxíð: metallic character follows from a low ionisation energy, and
 * what an element does with oxygen follows from metallic character.
 *
 * The chemistry is the school's book's: metallic character in kafli 6 (m68735), and in kafli 18
 * „Flest málmoxíð eru basaanhýdríð“ (m68837) and „Flest málmleysingjaoxíð eru sýruanhýdríð, sem
 * þýðir að þau hvarfast við vatn og mynda súrar lausnir“ (m68832). CO, N₂O and NO are its
 * exceptions, and Al₂O₃ is both acidic and basic, so none of the four is an option here.
 */
export const OXID_TITLE = '6. Málmar, málmleysingjar og oxíð';

const METALLIC = ['Mg', 'P', 'Cs', 'Si'] as const;
const PERIOD_3_OXIDES = ['SiO₂', 'Na₂O', 'SO₃', 'MgO'] as const;

export const OXID_ITEMS: readonly Item[] = [
  orderItem({
    id: 'malmeinkenni',
    prompt: 'Raðaðu frumefnunum eftir málmeiginleikum.',
    hint: 'Málmur missir gildisrafeindir auðveldlega. Hvar í lotukerfinu er jónunarorkan lægst?',
    first: 'það sem líkist málmi minnst',
    last: 'það sem líkist málmi mest',
    things: METALLIC,
    order: ['P', 'Si', 'Mg', 'Cs'],
    compare: 'Hvort missir gildisrafeindir auðveldar?',
    worked:
      'P er málmleysingi, Si hálfmálmur og Mg málmur, öll í þriðju lotu. Cs er neðst í flokki 1. Þar er jónunarorkan lægst og málmeiginleikarnir mestir.',
  }),
  {
    id: 'c-pb',
    kind: 'choice',
    prompt: 'Kolefni er málmleysingi en blý, í sama flokki, er málmur. Hvers vegna?',
    given: `Fyrsta jónunarorka er {${IE1.C}} í C og {${IE1.Pb} kJ/mól} í Pb.`,
    options: [
      {
        id: 'fjaer',
        text: 'Gildisrafeindir blýs eru á sjötta hvolfi, svo auðveldara er að taka þær',
        correct: true,
        why: 'Málmeiginleikar byggjast á rafeindum sem auðvelt er að fjarlægja. Þeir aukast því niður eftir flokki.',
      },
      {
        id: 'fleiri',
        text: 'Blý hefur fleiri gildisrafeindir en kolefni',
        why: 'Þau eru í sama flokki og hafa bæði fjórar gildisrafeindir.',
      },
      {
        id: 'thungt',
        text: 'Blý er þungt, og þung frumefni eru málmar',
        why: 'Joð er líka þungt en er málmleysingi. Hvað ræður því hve laust atóm heldur í rafeindirnar?',
      },
      {
        id: 'haerri',
        text: 'Jónunarorka blýs er hærri',
        why: 'Lestu tölurnar aftur. Málmar hafa lága jónunarorku, ekki háa.',
      },
    ],
  },
  {
    id: 'jonaefni',
    kind: 'choice',
    prompt: 'Eitt þessara oxíða er jónaefni. Hvert?',
    options: [
      {
        id: 'sro',
        text: 'SrO',
        correct: true,
        why: 'Strontíum er málmur í flokki 2 og gefur súrefni tvær rafeindir. Oxíðið er byggt úr {Sr²⁺} og {O²⁻}.',
      },
      {
        id: 'seo2',
        text: 'SeO₂',
        why: 'Selen er málmleysingi í flokki 16. Hvað gera tveir málmleysingjar við rafeindirnar sínar?',
      },
      {
        id: 'n2o3',
        text: 'N₂O₃',
        why: 'Nitur er málmleysingi og heldur fast í sínar rafeindir, svo það deilir þeim með súrefni.',
      },
      {
        id: 'cl2o',
        text: 'Cl₂O',
        why: 'Klór hefur háa jónunarorku og gefur súrefni ekki rafeind. Leitaðu að málmi.',
      },
    ],
  },
  {
    id: 'sur-lausn',
    kind: 'choice',
    prompt: 'Oxíð er sett í vatn og pH lækkar í 4. Hvaða oxíð getur það verið?',
    options: [
      {
        id: 'co2',
        text: 'CO₂',
        correct: true,
        why: 'Kolefni er málmleysingi og oxíðið er súrt: {CO₂ + H₂O → H₂CO₃}, kolsýra.',
      },
      {
        id: 'cs2o',
        text: 'Cs₂O',
        why: 'Sesíum er málmur. Hvort lækkar málmoxíð pH eða hækkar það?',
      },
      {
        id: 'cao',
        text: 'CaO',
        why: 'Oxíð kalsíums myndar hýdroxíð í vatni. Hvaða áhrif hafa OH⁻-jónir á pH?',
      },
      {
        id: 'na2o',
        text: 'Na₂O',
        why: 'Natríum er málmur í flokki 1. Oxíð þess gefur OH⁻-jónir í vatni.',
      },
    ],
  },
  {
    id: 'hydroxid',
    kind: 'choice',
    prompt: 'BaO hvarfast við vatn. Hvað myndast?',
    options: [
      {
        id: 'baoh2',
        text: 'Ba(OH)₂',
        correct: true,
        why: 'Baríum er málmur, svo oxíðið er basískt: {BaO + H₂O → Ba(OH)₂}.',
      },
      {
        id: 'bah2',
        text: 'BaH₂ og O₂',
        why: 'Oxíðjónin tekur við H⁺ úr vatninu. Hvaða jónir verða þá til?',
      },
      {
        id: 'syra',
        text: 'H₂BaO₂, sýra',
        why: 'Sýrur myndast úr oxíðum málmleysingja. Baríum er málmur.',
      },
      {
        id: 'ba',
        text: 'Ba og H₂O₂',
        why: 'Þá þyrfti Ba²⁺ að taka við tveimur rafeindum. Baríum heldur hleðslunni í þessu hvarfi.',
      },
    ],
  },
  {
    id: 'oxosyra',
    kind: 'choice',
    prompt: 'N₂O₅ hvarfast við vatn. Hvað myndast?',
    options: [
      {
        id: 'hno3',
        text: 'HNO₃',
        correct: true,
        why: 'Nitur er málmleysingi, svo oxíðið er súrt: {N₂O₅ + H₂O → 2HNO₃}, saltpéturssýra.',
      },
      {
        id: 'hno2',
        text: 'HNO₂',
        why: 'Hún myndast úr N₂O₃. Teldu súrefnisatómin í N₂O₅ og H₂O.',
      },
      {
        id: 'nh3',
        text: 'NH₃ og O₂',
        why: 'Vatnið bætist við oxíðið í einu lagi og ekkert súrefni losnar. Teldu atómin sem lagt er af stað með.',
      },
      {
        id: 'basi',
        text: 'N(OH)₅, basi',
        why: 'Hýdroxíð sem gefa OH⁻ myndast úr oxíðum málma. Hvers konar frumefni er nitur?',
      },
    ],
  },
  orderItem({
    id: 'oxid-rod',
    prompt: 'Raðaðu oxíðum þriðju lotu frá því basískasta til þess súrasta.',
    hint: 'Málmeiginleikarnir minnka til hægri í lotunni. Hvaða áhrif hefur það á oxíðin?',
    first: 'það basískasta',
    last: 'það súrasta',
    things: PERIOD_3_OXIDES,
    order: ['Na₂O', 'MgO', 'SiO₂', 'SO₃'],
    compare: 'Hvort frumefnið með súrefninu er meiri málmur?',
    worked:
      'Oxíðin breytast frá basískum til súrra eftir því sem málmeiginleikarnir minnka frá Na til S. Si er hálfmálmur, og SiO₂ er súrt en hvarfast ekki við vatn.',
  }),
  {
    id: 'mgo-syra',
    kind: 'choice',
    prompt: 'MgO leysist lítið í vatni en vel í saltsýru. Hvers vegna?',
    options: [
      {
        id: 'basiskt',
        text: 'Oxíðið er basískt og hvarfast við sýruna',
        correct: true,
        why: 'Salt og vatn myndast: {MgO + 2HCl → MgCl₂ + H₂O}. MgCl₂ er auðleyst.',
      },
      {
        id: 'surt',
        text: 'Oxíðið er súrt, og líkt leysist í líku',
        why: 'Hvort er Mg málmur eða málmleysingi? Það segir til um oxíðið.',
      },
      {
        id: 'sameind',
        text: 'Oxíðið er sameindaefni og sýran brýtur sameindirnar',
        why: 'Mg er málmur með lága jónunarorku. Úr hverju er oxíð hans þá byggt?',
      },
      {
        id: 'vatn',
        text: 'Í saltsýru er meira vatn',
        why: 'Þá myndi það leysast í hreinu vatni líka. Hvað er í sýrunni sem er ekki í vatninu?',
      },
    ],
  },
  {
    id: 'othekkt-oxid',
    kind: 'choice',
    prompt:
      'Oxíð frumefnis er gas við stofuhita, og vatn sem tekur við því verður súrt. Hvers konar frumefni er þetta?',
    options: [
      {
        id: 'malmleysingi',
        text: 'Málmleysingi',
        correct: true,
        why: 'Bæði einkennin benda til þess: sameindaefni geta verið gas við stofuhita, og oxíð málmleysingja eru flest súr.',
      },
      {
        id: 'malmur',
        text: 'Málmur í flokki 1 eða 2',
        why: 'Oxíð þeirra eru jónaefni, sem eru föst við stofuhita. Í vatni gefa þau OH⁻.',
      },
      {
        id: 'edalgas',
        text: 'Eðalgas',
        why: 'Eðalgas er gas við stofuhita, en hér er það oxíðið. Hve auðveldlega hvarfast eðalgös við súrefni?',
      },
    ],
  },
];
