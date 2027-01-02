import type { ReviewTopic } from '@shared/components/Sections';
import { APPENDIX_D1_ACIDS, APPENDIX_D2_BASES } from '@shared/data/appendix-d';

import {
  bufferPh,
  freeEnergy,
  gasVolume,
  gramsPerLitre,
  iceConstant,
  partialPressure,
  pick,
  sci,
  startConcentration,
  titrated,
  weakPh,
} from './make';
import { PRACTISED } from './practised';

/**
 * The two mixed sets, one for the practice exam in October and one for the final. The topics
 * follow the kinds of task those ask for; every question and number is the game's own, since the
 * tests are confidential. Three variants of each topic, one drawn per run.
 */
type Topic = keyof typeof PRACTISED;
const topic = (id: Topic, ...variants: ReviewTopic['variants']): ReviewTopic => ({
  id,
  practised: PRACTISED[id],
  variants,
});
const ka = (id: keyof typeof APPENDIX_D1_ACIDS) => APPENDIX_D1_ACIDS[id].ka[0];

const GAS = topic(
  'gasLaw',
  gasVolume('gas-n2', { formula: 'N₂', grams: 7, celsius: 25, atm: 1.1 }),
  gasVolume('gas-co2', { formula: 'CO₂', grams: 5.5, celsius: 15, atm: 0.95 }),
  gasVolume('gas-ch4', { formula: 'CH₄', grams: 2.4, celsius: 40, atm: 1.25 })
);
const PARTIAL = topic(
  'partial',
  partialPressure('hlut-he', { one: 'He', other: 'Ar', n: [0.3, 0.9], atm: 1.6 }),
  partialPressure('hlut-o2', { one: 'O₂', other: 'N₂', n: [0.5, 1.5], atm: 1.2 }),
  partialPressure('hlut-h2', { one: 'H₂', other: 'CO₂', n: [0.45, 0.15], atm: 2 })
);

const EXPRESSION = topic(
  'expression',
  pick({
    id: 'staeda-fe',
    prompt: 'Hver er stæðan fyrir Kc?',
    given: ['{Fe₃O₄(s) + 4H₂(g) ⇌} {3Fe(s) + 4H₂O(g)}'],
    hint: 'Hvaða efni breyta ekki styrk sínum þótt þau eyðist eða myndist?',
    right: ['{[H₂O]⁴ / [H₂]⁴}', 'Föstu efnin eru ekki í stæðunni og stuðlarnir verða veldisvísar.'],
    wrong: [
      ['{[Fe]³[H₂O]⁴ / ([Fe₃O₄][H₂]⁴)}', 'Hvaða hlutverk hefur fast efni í K?'],
      ['{[H₂O] / [H₂]}', 'Hvað verður um stuðlana úr jöfnunni?'],
      ['{[H₂]⁴ / [H₂O]⁴}', 'Hvort er í teljara, hvarfefnin eða myndefnin?'],
    ],
  }),
  pick({
    id: 'staeda-snua',
    prompt: 'Fyrir {A + B ⇌ 2C} er Kc = 25. Hvert er Kc fyrir {2C ⇌ A + B}?',
    hint: 'Hvað verður um teljara og nefnara þegar jöfnunni er snúið við?',
    right: ['0,040', 'Teljari og nefnari skipta um sæti, svo fastinn er {1 / 25 = 0,040}.'],
    wrong: [
      ['−25', 'Getur hlutfall af styrkjum verið neikvætt?'],
      ['25', 'Jafnvægið er sama blanda, en stæðan er skrifuð á hvolfi.'],
      ['12,5', 'Hvers vegna ætti að deila með tveimur?'],
    ],
  }),
  pick({
    id: 'staeda-tvofalda',
    prompt: 'Fyrir {X ⇌ Y} er Kc = 3,0. Hvert er Kc fyrir {2X ⇌ 2Y}?',
    hint: 'Skrifaðu báðar stæðurnar. Hvað gera stuðlarnir við styrkina?',
    right: ['9,0', 'Hver styrkur fer í annað veldi, svo fastinn gerir það líka: {3,0² = 9,0}.'],
    wrong: [
      ['6,0', 'Stuðlarnir margfalda ekki K. Hvað gera þeir?'],
      ['3,0', 'Stæðan breytist þegar stuðlarnir breytast. Skrifaðu hana upp.'],
      ['1,7', 'Þetta er kvaðratrótin. Hún ætti við ef jafnan væri helminguð.'],
    ],
  })
);

const QUOTIENT = topic(
  'quotient',
  pick({
    id: 'q-laegra',
    prompt: 'Kc = 6,0. Í blöndu er {[A] = 0,50 M} og {[B] = 1,0 M}. Í hvora átt fer hvarfið?',
    given: ['{A(g) ⇌ B(g)}'],
    hint: 'Reiknaðu Q og berðu það saman við K.',
    right: ['Til hægri, því Q = 2,0 er lægra en K', 'Q þarf að hækka, svo meira myndast af B.'],
    wrong: [
      ['Til vinstri, því Q = 2,0 er lægra en K', 'Q er rétt. Þarf þá meira eða minna af myndefni?'],
      ['Til hægri, því Q = 0,50 er lægra en K', 'Hvort er í teljara, A eða B?'],
      ['Í hvoruga, því kerfið er í jafnvægi', 'Kerfið er aðeins í jafnvægi ef Q = K.'],
    ],
  }),
  pick({
    id: 'q-haerra',
    prompt: 'Kc = 4,0. Í blöndu er {[A] = 0,20 M} og {[B] = 1,0 M}. Í hvora átt fer hvarfið?',
    given: ['{A(g) ⇌ 2B(g)}'],
    hint: 'Hvaða veldisvísir er á [B]?',
    right: ['Til vinstri, því Q = 5,0 er hærra en K', 'Q þarf að lækka, svo B breytist í A.'],
    wrong: [
      ['Til hægri, því Q = 5,0 er hærra en K', 'Q er rétt. Þarf þá meira eða minna af myndefni?'],
      ['Til hægri, því Q = 0,20 er lægra en K', 'Hvort er í teljara, hvarfefnið eða myndefnið?'],
      ['Í hvoruga, því K breytist ekki', 'K breytist ekki, en er Q það sama og K?'],
    ],
  }),
  pick({
    id: 'q-dn',
    prompt: 'Hvort er Kp hærra eða lægra en Kc við 500 K?',
    given: ['{2NH₃(g) ⇌ N₂(g) + 3H₂(g)}'],
    hint: 'Kp = Kc(RT)^Δn. Hvert er formerki Δn?',
    right: [
      'Kp er hærra',
      'Mólum af gasi fjölgar um tvö, svo {Δn = +2}. RT er um 41, svo Kp er miklu hærra.',
    ],
    wrong: [
      ['Kp er lægra', 'Teldu mól af gasi báðum megin. Fjölgar þeim eða fækkar?'],
      ['Þau eru jöfn', 'Það gildir aðeins þegar jafn mörg mól af gasi eru báðum megin.'],
    ],
  })
);

const ICE = topic(
  'ice',
  iceConstant('ice-1', { left: 'X₂', right: 'X', start: 0.8, end: 0.5 }),
  iceConstant('ice-2', { left: 'Y₂', right: 'Y', start: 0.45, end: 0.3 }),
  iceConstant('ice-3', { left: 'Z₂', right: 'Z', start: 1.2, end: 1 })
);

const SHIFT = topic(
  'shift',
  pick({
    id: 'hlidrun-rummal',
    prompt: 'Rúmmálið er minnkað. Hvað gerist?',
    given: ['{CO(g) + 2H₂(g) ⇌ CH₃OH(g)}, {ΔH < 0}'],
    hint: 'Hve mörg mól af gasi eru hvorum megin?',
    right: [
      'Jafnvægið hliðrast til hægri og K breytist ekki',
      'Þrjú mól eru vinstra megin en eitt hægra megin. Aðeins hiti breytir K.',
    ],
    wrong: [
      [
        'Jafnvægið hliðrast til hægri og K hækkar',
        'Áttin er rétt. Hvað þarf að breytast til að K breytist?',
      ],
      [
        'Jafnvægið hliðrast til vinstri og K breytist ekki',
        'Hvorum megin tekur gasið minna pláss?',
      ],
      ['Ekkert hliðrast', 'Það ætti við ef jafn mörg mól af gasi væru báðum megin.'],
    ],
  }),
  pick({
    id: 'hlidrun-hiti',
    prompt: 'K er 0,15 við 300 K og 2,4 við 500 K. Hvað segir það um hvarfið til hægri?',
    hint: 'Hvort myndast meira eða minna af myndefnum þegar hitað er?',
    right: [
      'Það er innvermið, ΔH > 0',
      'K hækkar með hita, svo jafnvægið hliðrast til hægri þegar varmi bætist við. Hvarfið notar þá varma.',
    ],
    wrong: [
      [
        'Það er útvermið, ΔH < 0',
        'Hvort lækkar K eða hækkar við hitun þegar hvarf gefur frá sér varma?',
      ],
      ['Það er sjálfgengt, ΔG < 0', 'K segir hvar jafnvægið er. Hvað segir breytingin með hita?'],
      [
        'Ekkert, því K fer ekki eftir hita',
        'Tölurnar tvær eru ólíkar. Hvað breyttist á milli þeirra?',
      ],
    ],
  }),
  pick({
    id: 'hlidrun-hvati',
    prompt: 'Hvað gerir hvati við kerfi sem er ekki enn komið í jafnvægi?',
    hint: 'Hefur hvati áhrif á hraða, á stöðu jafnvægis eða á hvort tveggja?',
    right: [
      'Jafnvægi næst fyrr, á sama stað',
      'Hvatinn flýtir hvarfinu í báðar áttir. K og styrkirnir við jafnvægi eru óbreytt.',
    ],
    wrong: [
      ['Meira myndast af myndefnum', 'Breytir hvati K?'],
      [
        'Aðeins framhvarfið verður hraðara',
        'Hvatinn lækkar virkjunarorkuna. Í hvora átt gildir það?',
      ],
      ['Jafnvægi næst fyrr og K hækkar', 'Fyrri hlutinn er réttur. Hvað eitt getur breytt K?'],
    ],
  })
);

const BASICS = topic(
  'basics',
  pick({
    id: 'samoka-hco3',
    prompt: 'Hver er samoka sýra HPO₄²⁻?',
    hint: 'Samoka sýra er eindin eftir að hún tekur við einni H⁺.',
    right: ['H₂PO₄⁻', 'Ein H⁺ bætist við: einu vetni meira og hleðslan hækkar um einn.'],
    wrong: [
      ['PO₄³⁻', 'Þetta er samoka basinn. Hvort bætist H⁺ við eða fer?'],
      ['H₃PO₄', 'Hér hafa tvær H⁺ bæst við.'],
      ['H₂PO₄²⁻', 'Vetnin eru rétt. Hvað verður um hleðsluna þegar H⁺ bætist við?'],
    ],
  }),
  pick({
    id: 'oh-basisk',
    prompt: 'Í lausn er {[OH⁻] = 2,0 × 10⁻⁹ M} við 25 °C. Hvernig er lausnin?',
    hint: 'Í hreinu vatni er [OH⁻] = 1,0 × 10⁻⁷ M.',
    right: ['Súr', '[OH⁻] er lægra en í hreinu vatni, svo [H⁺] er hærra. pH er um 5,3.'],
    wrong: [
      ['Basísk', 'Er 10⁻⁹ hærri eða lægri tala en 10⁻⁷?'],
      ['Hlutlaus', 'Hvert er [OH⁻] í hlutlausri lausn?'],
    ],
  }),
  pick({
    id: 'ph-sterk',
    prompt: 'Hvert er pH í {0,0050 M} lausn af Ba(OH)₂?',
    hint: 'Hve margar OH⁻ koma úr hverri formúlueiningu?',
    right: ['12,00', '[OH⁻] er {2 · 0,0050 = 0,010 M}, svo pOH = 2,00 og pH = 12,00.'],
    wrong: [
      ['11,70', 'Hér er reiknað með einni OH⁻. Hvað segir formúlan?'],
      ['2,00', 'Þetta er pOH. Er lausnin súr?'],
      ['2,30', 'Ba(OH)₂ er basi. Hvort fæst [H⁺] eða [OH⁻] úr styrknum?'],
    ],
  })
);

const RANKING = topic(
  'ranking',
  pick({
    id: 'rod-sterkasti-basi',
    prompt: 'Hver þessara jóna er sterkasti basinn?',
    given: [
      `{HNO₂: Ka = ${sci(ka('nitrous'))}}`,
      `{C₆H₅COOH: Ka = ${sci(ka('benzoic'))}}`,
      `{HCN: Ka = ${sci(ka('hydrocyanic'))}}`,
    ],
    hint: 'Hver sýranna er veikust?',
    right: ['CN⁻', 'HCN er veikasta sýran, svo samoka basi hennar er sterkastur.'],
    wrong: [
      ['NO₂⁻', 'HNO₂ er sterkasta sýran af þessum. Hvernig er þá samoka basinn?'],
      ['C₆H₅COO⁻', 'Ein sýranna er enn veikari en C₆H₅COOH.'],
    ],
  }),
  pick({
    id: 'rod-laegst-ph',
    prompt: 'Lausnirnar eru allar 0,10 M. Í hverri er pH lægst?',
    given: [
      `{HF: Ka = ${sci(ka('hydrofluoric'))}}`,
      `{HCOOH: Ka = ${sci(ka('formic'))}}`,
      `{C₆H₅OH: Ka = ${sci(ka('phenol'))}}`,
    ],
    hint: 'Hver sýranna klofnar mest?',
    right: ['HF', 'Ka er hæst hjá HF, svo hún klofnar mest og gefur mest af H⁺.'],
    wrong: [
      ['HCOOH', 'Ein sýranna er með hærra Ka.'],
      ['C₆H₅OH', 'Þessi er með lægsta Ka. Klofnar hún þá mest eða minnst?'],
    ],
  }),
  pick({
    id: 'rod-pka',
    prompt: 'Sýra HA er með pKa = 3,2 en HB er með pKa = 6,2. Hvað er rétt?',
    hint: 'Hvað þýðir munur upp á 1 í pKa fyrir Ka?',
    right: [
      'Ka er 1000 sinnum hærra hjá HA',
      'Lægra pKa þýðir sterkari sýru, og munur upp á 3 er {10³ = 1000}.',
    ],
    wrong: [
      ['Ka er 1000 sinnum hærra hjá HB', 'Hvort hefur sterkari sýra hærra eða lægra pKa?'],
      ['Ka er 3 sinnum hærra hjá HA', 'pKa er logri. Hvað þýðir þá munur upp á 3?'],
      ['Ka er tvöfalt hærra hjá HB', 'pKa er ekki í réttu hlutfalli við Ka.'],
    ],
  })
);

const WEAK = topic(
  'weak',
  weakPh('veik-bensoe', { of: 'bensósýru', formula: 'C₆H₅COOH', ka: ka('benzoic'), c: 0.025 }),
  weakPh('veik-hf', { of: 'flússýru', formula: 'HF', ka: ka('hydrofluoric'), c: 0.85 }),
  weakPh('veik-edik', { of: 'ediksýru', formula: 'CH₃COOH', ka: ka('acetic'), c: 0.06 })
);
const START = topic(
  'start',
  startConcentration('upphaf-edik', {
    of: 'ediksýru',
    formula: 'CH₃COOH',
    k: ka('acetic'),
    ph: 2.7,
  }),
  startConcentration('upphaf-nh3', {
    of: 'ammóníaki',
    formula: 'NH₃',
    k: APPENDIX_D2_BASES.ammonia.kb,
    ph: 11.2,
    base: true,
  }),
  startConcentration('upphaf-bensoe', {
    of: 'bensósýru',
    formula: 'C₆H₅COOH',
    k: ka('benzoic'),
    ph: 2.45,
  })
);

const PAIRS = topic(
  'pairs',
  pick({
    id: 'por-ekki',
    prompt: 'Hvert parið myndar EKKI stuðpúða?',
    hint: 'Í stuðpúða er veikt efni og samoka efni þess.',
    right: ['HCl og NaCl', 'HCl er sterk sýra og klofnar öll. Cl⁻ tekur ekki við H⁺.'],
    wrong: [
      ['HF og KF', 'HF er veik sýra. Hver er samoka basi hennar?'],
      ['NH₃ og NH₄Br', 'NH₃ er veikur basi. Hver er samoka sýra hans?'],
      ['NaH₂PO₄ og Na₂HPO₄', 'Hve margar H⁺ skilja jónirnar tvær að?'],
    ],
  }),
  pick({
    id: 'por-naoh',
    prompt: 'Í lausn eru 0,30 mól af CH₃COOH. Hve mikið af NaOH gerir hana að stuðpúða?',
    hint: 'Hvað þarf að vera eftir þegar OH⁻ hefur hvarfast?',
    right: [
      '0,15 mól',
      'Helmingur sýrunnar verður CH₃COO⁻ og helmingurinn er eftir. Þá er pH = pKa.',
    ],
    wrong: [
      ['0,30 mól', 'Hve mikið er þá eftir af sýrunni?'],
      ['0,60 mól', 'Þetta er meira en sýran getur tekið við. Hvað er þá umfram í lausninni?'],
      ['Ekkert, hún er stuðpúði fyrir', 'Í henni er nóg af sýru. Er nóg af samoka basanum?'],
    ],
  }),
  pick({
    id: 'por-hvers',
    prompt: 'Hvað gerist í stuðpúða úr HF og NaF þegar dálítið af HCl bætist við?',
    hint: 'Hvort efnið í stuðpúðanum tekur við H⁺?',
    right: [
      'F⁻ tekur við H⁺ og verður HF',
      'Sterka sýran hverfur og í staðinn kemur veik sýra, svo pH lækkar aðeins lítið.',
    ],
    wrong: [
      ['HF tekur við H⁺', 'Hvort er HF sýran eða basinn í stuðpúðanum?'],
      ['Na⁺ tekur við H⁺', 'Geta tvær jákvæðar jónir hvarfast svona?'],
      ['Ekkert hvarfast, H⁺ þynnist bara', 'Hvað væri þá ólíkt með stuðpúða og hreinu vatni?'],
    ],
  })
);

const BUFFER = topic(
  'buffer',
  bufferPh('studpudi-edik', {
    acid: 'CH₃COOH',
    base: 'CH₃COONa',
    ka: ka('acetic'),
    na: 0.18,
    nb: 0.27,
  }),
  bufferPh('studpudi-maura', {
    acid: 'HCOOH',
    base: 'HCOONa',
    ka: ka('formic'),
    na: 0.25,
    nb: 0.2,
    naoh: 0.05,
  }),
  bufferPh('studpudi-hf', {
    acid: 'HF',
    base: 'NaF',
    ka: ka('hydrofluoric'),
    na: 0.4,
    nb: 0.2,
    naoh: 0.04,
  })
);

const TITRATION = topic(
  'titration',
  titrated('titrun-1', { ml: 25, base: 32.5, m: 0.12 }),
  titrated('titrun-2', { ml: 15, base: 21, m: 0.08 }),
  titrated('titrun-3', { ml: 50, base: 18.4, m: 0.25 })
);

const CURVE = topic(
  'curve',
  pick({
    id: 'ferill-half',
    prompt: 'Veik sýra er títruð og þarf 30,0 mL af NaOH í jafngildispunktinn. Hvar er pH = pKa?',
    hint: 'Hvenær er jafn mikið af sýrunni og samoka basanum?',
    right: ['Við 15,0 mL', 'Þá er helmingur sýrunnar orðinn samoka basi og log-liðurinn verður 0.'],
    wrong: [
      ['Við 30,0 mL', 'Þar er nær engin sýra eftir. Hvert er þá hlutfallið?'],
      ['Við 0 mL', 'Þar er nær enginn samoka basi.'],
      ['Við 60,0 mL', 'Þar er NaOH umfram og öll sýran löngu hvörfuð.'],
    ],
  }),
  pick({
    id: 'ferill-ph',
    prompt: 'Hvernig er pH í jafngildispunktinum þegar NH₃ er títrað með HCl?',
    hint: 'Hvaða jón er í lausninni þegar öll NH₃ hefur hvarfast?',
    right: ['Lægra en 7', 'Í lausninni er NH₄⁺, samoka sýra NH₃, og hún gefur frá sér H⁺.'],
    wrong: [
      ['Hærra en 7', 'Það á við þegar veik sýra er títruð með sterkum basa.'],
      ['Nákvæmlega 7', 'Það á við þegar bæði sýran og basinn eru sterk.'],
    ],
  }),
  pick({
    id: 'ferill-litvisir',
    prompt: 'Jafngildispunktur títrunar er í pH 8,9. Hvaða litvísir hentar?',
    hint: 'Hvar á litskiptabilið að vera?',
    right: [
      'Litvísir sem skiptir um lit við pH 8,2–10',
      'Litskiptabilið nær yfir jafngildispunktinn, svo liturinn breytist í miðju stökkinu.',
    ],
    wrong: [
      [
        'Litvísir sem skiptir um lit við pH 3,1–4,4',
        'Þá breytist liturinn löngu áður en sýran er búin.',
      ],
      ['Litvísir sem skiptir um lit við pH 6,0–7,6', 'Er jafngildispunkturinn inni í þessu bili?'],
      ['Hvaða litvísir sem er', 'Hvenær skiptir hver litvísir um lit?'],
    ],
  })
);

const SOLUBILITY = topic(
  'solubility',
  gramsPerLitre('leysni-caf2', 'CaF₂', 'kalsíumflúoríðs'),
  gramsPerLitre('leysni-pbf2', 'PbF₂', 'blý(II)flúoríðs'),
  gramsPerLitre('leysni-pbcl2', 'PbCl₂', 'blý(II)klóríðs')
);

const ENTROPY = topic(
  'entropy',
  pick({
    id: 'oreida-gas',
    prompt: 'Í hverju þessara hvarfa er ΔS° neikvætt?',
    hint: 'Teldu mól af gasi báðum megin.',
    right: [
      '{2CO(g) + O₂(g) → 2CO₂(g)}',
      'Þrjú mól af gasi verða að tveimur, svo óreiðan minnkar.',
    ],
    wrong: [
      ['{2H₂O₂(l) → 2H₂O(l) + O₂(g)}', 'Hér myndast gas úr vökva. Eykst óreiðan þá eða minnkar?'],
      [
        '{CaCO₃(s) → CaO(s) + CO₂(g)}',
        'Hér myndast gas úr föstu efni. Eykst óreiðan þá eða minnkar?',
      ],
      ['{H₂O(l) → H₂O(g)}', 'Í hvorum hamnum eru sameindirnar frjálsari?'],
    ],
  }),
  pick({
    id: 'oreida-hiti',
    prompt: 'Hvarf er með {ΔH° < 0} og {ΔS° < 0}. Hvenær er það sjálfgengt?',
    hint: 'Hvað verður um liðinn −TΔS° þegar hitinn hækkar?',
    right: [
      'Aðeins við lágan hita',
      'ΔH° vinnur með hvarfinu en −TΔS° á móti því, og sá liður vex með hita.',
    ],
    wrong: [
      ['Aðeins við háan hita', 'Þá er −TΔS° stór og jákvæður. Hjálpar það?'],
      ['Alltaf', 'Það á við þegar ΔH° < 0 og ΔS° > 0.'],
      ['Aldrei', 'Það á við þegar ΔH° > 0 og ΔS° < 0.'],
    ],
  }),
  pick({
    id: 'oreida-storst',
    prompt: 'Hvert þessara hefur hæst S° við 25 °C, miðað við eitt mól?',
    hint: 'Berðu fyrst saman hamina.',
    right: [
      'CO₂(g)',
      'Sameindir í gasi geta dreifst á miklu fleiri vegu en í vökva eða föstu efni.',
    ],
    wrong: [
      ['H₂O(l)', 'Í hvaða ham eru sameindirnar frjálsastar?'],
      ['NaCl(s)', 'Jónirnar sitja fastar í kristalli. Er óreiðan þá mikil?'],
      ['C(s)', 'Atómin sitja föst. Er óreiðan þá mikil?'],
    ],
  })
);

const GIBBS = topic(
  'gibbs',
  freeEnergy('gibbs-1', { dh: -84.5, ds: -120, t: 298 }),
  freeEnergy('gibbs-2', { dh: 52.3, ds: 165, t: 400 }),
  freeEnergy('gibbs-3', { dh: 31.2, ds: 60.3, t: 350 })
);
const GIBBS_K = topic(
  'gibbsK',
  pick({
    id: 'gk-pos',
    prompt: 'Fyrir hvarf er ΔG° = +15 kJ/mól við 298 K. Hvað segir það um K?',
    hint: 'ΔG° = −RT ln K. Hvert er formerki ln K?',
    right: [
      'K er lægra en 1',
      'ln K er neikvætt, svo meira er af hvarfefnum en myndefnum við jafnvægi.',
    ],
    wrong: [
      ['K er hærra en 1', 'Gáðu að mínusnum í jöfnunni.'],
      ['K er neikvætt', 'Getur hlutfall af styrkjum verið neikvætt?'],
      ['K er 0, því ekkert hvarfast', 'Jafnvægi næst alltaf einhvers staðar. Getur K verið núll?'],
    ],
  }),
  pick({
    id: 'gk-q',
    prompt: 'Í blöndu er Q < K. Hvað er rétt um ΔG?',
    hint: 'ΔG = ΔG° + RT ln Q og er 0 þegar Q = K.',
    right: [
      'ΔG < 0 og hvarfið er sjálfgengt til hægri',
      'Þegar Q er lægra en K vantar myndefni, svo hvarfið fer til hægri af sjálfu sér.',
    ],
    wrong: [
      [
        'ΔG > 0 og hvarfið er sjálfgengt til vinstri',
        'Í hvora átt fer hvarf þegar Q er lægra en K?',
      ],
      ['ΔG = 0, því K breytist ekki', 'ΔG er 0 aðeins í jafnvægi. Er Q = K?'],
      ['ΔG = ΔG°', 'Það á aðeins við þegar Q = 1.'],
    ],
  }),
  pick({
    id: 'gk-jafnvaegi',
    prompt: 'Kerfi er í jafnvægi. Hvað er rétt?',
    hint: 'Gerðu greinarmun á ΔG og ΔG°.',
    right: [
      'ΔG = 0, en ΔG° er yfirleitt ekki 0',
      'ΔG segir hvort hvarf fari af stað í þessari blöndu. ΔG° tilheyrir K og breytist ekki með blöndunni.',
    ],
    wrong: [
      ['ΔG° = 0, en ΔG er yfirleitt ekki 0', 'Hvort þeirra fer eftir blöndunni sem er í glasinu?'],
      ['Bæði ΔG og ΔG° eru 0', 'Hvað væri K þá, ef ΔG° = −RT ln K?'],
      ['K = 1', 'Jafnvægi þýðir Q = K. Þarf K þá að vera 1?'],
    ],
  })
);

export const MID_TITLE = 'Fyrir æfingaprófið';
export const MID_TOPICS: readonly ReviewTopic[] = [
  GAS,
  PARTIAL,
  EXPRESSION,
  QUOTIENT,
  ICE,
  SHIFT,
  BASICS,
  RANKING,
  WEAK,
  START,
];

export const FINAL_TITLE = 'Fyrir lokaprófið';
export const FINAL_TOPICS: readonly ReviewTopic[] = [
  GAS,
  QUOTIENT,
  ICE,
  SHIFT,
  WEAK,
  START,
  PAIRS,
  BUFFER,
  TITRATION,
  CURVE,
  SOLUBILITY,
  ENTROPY,
  GIBBS,
  GIBBS_K,
];
