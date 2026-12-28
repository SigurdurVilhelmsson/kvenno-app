import type { PredictionOption } from '@shared/components';

import { atomOf, type Arrow, type Scene, type Source } from '../engine/push';
import { AMMONIA_PROTON, CATION_BROMIDE, HYDROXIDE_BROMOMETHANE, PROTON_ETHENE } from './scenes';

export const KANNA_TITLE = 'Hvar eru rafeindirnar?';

export interface Prediction {
  id: string;
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
}

export const WHICH_ATOM: Prediction = {
  id: 'kolefni',
  setup:
    'Hýdroxíðjón, OH⁻, rekst á brómmetan, CH₃Br. Bláu punktarnir eru stök rafeindapör. Súrefnið getur notað eitt þeirra í nýtt tengi.',
  question: 'Við hvaða atóm í CH₃Br tengist súrefnið?',
  options: [
    { id: 'vetni', label: 'Eitt af vetnisatómunum' },
    { id: 'kolefni', label: 'Kolefnisatómið' },
    { id: 'brom', label: 'Brómatómið' },
  ],
  outcome: 'kolefni',
  explanation:
    'Bróm er rafneikvæðara en kolefni og dregur rafeindirnar í tenginu til sín. Kolefnið verður þá svolítið plúshlaðið, δ+, og dregur að sér mínushlaðið súrefnið. Brómið fer með rafeindirnar úr gamla tenginu.',
};

export const WHERE_PROTON: Prediction = {
  id: 'tvitengi',
  setup: 'Vetnisjón, H⁺, á enga rafeind. Hún mætir eteni, sem er óhlaðið og á engin stök pör.',
  question: 'Hvað verður um H⁺?',
  options: [
    { id: 'ekkert', label: 'Ekkert, því eten er óhlaðið' },
    { id: 'tvitengi', label: 'Það tengist kolefni með pari úr tvítenginu' },
    { id: 'vetni', label: 'Það tengist einu af vetnisatómum etens' },
  ],
  outcome: 'tvitengi',
  explanation:
    'Í tvítengi eru tvö rafeindapör. Parið í π-tenginu er utan við línuna milli kjarnanna og er laust fyrir. Það myndar nýtt tengi við H⁺. Hitt kolefnið missir par og verður plúshlaðið.',
};

export interface Meeting {
  id: string;
  /** Its button. */
  text: string;
  scene: Scene;
  /** What gives the pair, and every arrow of the step. */
  from: Source;
  arrows: readonly Arrow[];
  /** Where the atoms end up. */
  after: Readonly<Record<string, [number, number]>>;
  gives: string;
  takes: string;
  /** Said once it is found. */
  finding: string;
}

export const MEETINGS: readonly Meeting[] = [
  {
    id: 'brommetan',
    text: 'OH⁻ og CH₃Br',
    scene: HYDROXIDE_BROMOMETHANE,
    from: { atom: 'O' },
    arrows: [
      { from: { atom: 'O' }, to: 'C' },
      { from: { bond: 'C-Br' }, to: 'Br' },
    ],
    after: { O: [81, 70], Br: [250, 70] },
    gives: 'stakt par á O',
    takes: 'C sem er δ+',
    finding: 'Súrefnið gefur stakt par. Kolefnið tekur við því og brómið fer.',
  },
  {
    id: 'ammoniak',
    text: 'NH₃ og H⁺',
    scene: AMMONIA_PROTON,
    from: { atom: 'N' },
    arrows: [{ from: { atom: 'N' }, to: 'H' }],
    after: { H: [128, 50] },
    gives: 'stakt par á N',
    takes: 'H⁺',
    finding: 'Nitrið gefur sitt eina staka par. H⁺ tekur við því og NH₄⁺ myndast.',
  },
  {
    id: 'katjon',
    text: 'Br⁻ og (CH₃)₃C⁺',
    scene: CATION_BROMIDE,
    from: { atom: 'Br' },
    arrows: [{ from: { atom: 'Br' }, to: 'C' }],
    after: { Br: [174, 90] },
    gives: 'stakt par á Br',
    takes: 'C⁺',
    finding: 'Brómíðjónin gefur stakt par. Kolefnið með plúshleðsluna tekur við því.',
  },
  {
    id: 'eten',
    text: 'Eten og H⁺',
    scene: PROTON_ETHENE,
    from: { bond: 'b-c' },
    arrows: [{ from: { bond: 'b-c' }, to: 'H' }],
    after: { H: [83, 42], b: [83, 110] },
    gives: 'π-tengi',
    takes: 'H⁺',
    finding: 'π-tengið gefur par. H⁺ tekur við því og hitt kolefnið verður plúshlaðið.',
  },
];

export const SEARCH_PAGE = {
  heading: 'Hver gefur rafeindirnar?',
  body: 'Hér mætast tvö efni, fjórum sinnum. Ýttu á staðinn þar sem parið er sem fer í nýja tengið: á atóm með stakt par eða á tengi.',
  found:
    'Alltaf gefur annar rafeindapar og hinn tekur við því. Sá sem gefur er {kjarnsækinn} og á stakt par eða π-tengi. Sá sem tekur við er {rafsækinn} og er plúshlaðinn eða δ+.',
};

export const KANNA_SUMMARY =
  'Efnahvarf verður þegar rafeindapar færist. Kjarnsækið efni gefur parið úr stöku pari eða π-tengi. Rafsækið efni tekur við því, af því að það er plúshlaðið eða δ+.';

/** What stands where the student pressed, when the pair of the new bond is not there. */
export function notHere(scene: Scene, pressed: Source): string {
  if ('bond' in pressed) {
    return 'Þetta er σ-tengi og heldur atómunum saman. Parið í nýja tengið kemur annars staðar frá.';
  }
  return atomOf(scene, pressed.atom).pairs === 0
    ? 'Hér er ekkert stakt par til að gefa.'
    : 'Hér eru líka stök pör, en súrefnið er mínushlaðið og gefur frekar.';
}
