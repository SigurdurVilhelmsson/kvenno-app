import { inVersions, type PracticeItem } from '@shared/components';
import {
  after,
  decayEquation,
  neutrons,
  nuclide,
  PARTICLES,
  written,
  type Particle,
} from '@shared/engine/nuclei';

/**
 * 1. Kjarnajöfnur: how a nucleus and a particle are written, and that mass numbers and charges
 * each add up to the same on both sides. Every nuclide is written by the engine from its name,
 * and `items.test.ts` puts the answer in place of each question mark and checks the sums.
 */
export const JOFNUR_TITLE = '1. Kjarnajöfnur';

const sign = (particle: Particle) => PARTICLES[particle].symbol;

export const JOFNUR_ITEMS: readonly PracticeItem[] = [
  inVersions(
    'jod',
    [
      { id: 'I-131', name: 'Joð-131', use: 'er notað gegn sjúkdómum í skjaldkirtli' },
      { id: 'Co-60', name: 'Kóbalt-60', use: 'hefur verið notað í geislameðferð við krabbameini' },
      { id: 'Am-241', name: 'Ameríkíum-241', use: 'er í sumum reykskynjurum' },
    ],
    ({ id, name, use }) => {
      const kjarni = nuclide(id);
      return {
        prompt: 'Hve margar nifteindir eru í þessum kjarna?',
        given: `${name}, {${written(kjarni)}}, ${use}.`,
        tolerance: 0,
        fields: [{ label: 'Nifteindir', answer: neutrons(kjarni) }],
        slip: ([typed]) => {
          if (typed === kjarni.a)
            return 'Þetta er massatalan. Hún telur bæði róteindir og nifteindir í kjarnanum.';
          if (typed === kjarni.z) return 'Þetta er sætistalan. Hvora eindina telur hún?';
          if (typed === kjarni.a + kjarni.z)
            return 'Hér eru tölurnar lagðar saman. Róteindirnar eru þegar taldar með í massatölunni.';
          return 'Efri talan er fjöldi allra kjarnaeinda og sú neðri fjöldi róteinda. Hvað er þá eftir?';
        },
        worked: `Massatalan er fjöldi allra kjarnaeinda, svo nifteindirnar eru {${kjarni.a} − ${kjarni.z} = ${neutrons(kjarni)}}.`,
      };
    }
  ),
  {
    id: 'radon',
    kind: 'choice',
    prompt: 'Radon-222 sendir frá sér alfaeind. Hvaða kjarni verður eftir?',
    given: `{${written('Rn-222')} → ? + ${sign('alfa')}}`,
    options: [
      {
        id: 'po218',
        text: `Póloníum, {${written('Po-218')}}`,
        correct: true,
        why: 'Báðar summur stemma: {222 = 218 + 4} og {86 = 84 + 2}.',
      },
      {
        id: 'ra226',
        text: `Radíum, {${written('Ra-226')}}`,
        why: 'Hér er alfaeindinni bætt við. Hún fer burt, svo kjarninn sem er eftir er léttari en radon.',
      },
      {
        id: 'rn218',
        text: `Radon, {${written('Rn-218')}}`,
        why: 'Massatölurnar stemma. Alfaeindin tekur líka með sér tvær róteindir, svo hvað verður um neðri töluna?',
      },
      {
        id: 'po220',
        text: `Póloníum, {${written('Po-220')}}`,
        why: 'Neðri tölurnar stemma. Hve margar kjarnaeindir eru í einni alfaeind?',
      },
    ],
  },
  {
    id: 'sesium',
    kind: 'choice',
    prompt: 'Sesíum-137 sendir frá sér betaeind. Hvaða kjarni verður til?',
    given: `{${written('Cs-137')} → ? + ${sign('beta')}}`,
    options: [
      {
        id: 'xe137',
        text: `Xenon, {${written('Xe-137')}}`,
        why: 'Summa neðri talnanna hægra megin er þá 53. Hleðsla betaeindarinnar er −1, svo hvað þarf á móti?',
      },
      {
        id: 'cs136',
        text: `Sesíum, {${written('Cs-136')}}`,
        why: 'Betaeind er rafeind og hefur massatöluna 0. Breytist þá massatala kjarnans?',
      },
      {
        id: 'ba137',
        text: `Baríum, {${written('Ba-137')}}`,
        correct: true,
        why: 'Nifteind varð að róteind, svo neðri talan hækkar um einn: {55 = 56 − 1}. Massatalan breytist ekki.',
      },
      {
        id: 'ba136',
        text: `Baríum, {${written('Ba-136')}}`,
        why: 'Frumefnið er rétt. Hvaða massatölu hefur betaeindin sem fer?',
      },
    ],
  },
  {
    id: 'eindin',
    kind: 'choice',
    prompt: 'Hvaða eind vantar í jöfnuna?',
    given: `{${written('Na-22')} → ${written('Ne-22')} + ?}`,
    hint: 'Finndu fyrst hvaða massatölu og hvaða hleðslu vantar hægra megin.',
    options: [
      {
        id: 'beta',
        text: `Betaeind, {${sign('beta')}}`,
        why: 'Massatölurnar stemma, en neðri tölurnar hægra megin verða þá 9. Hvaða hleðsla gefur 11?',
      },
      {
        id: 'jaeind',
        text: `Jáeind, {${sign('jaeind')}}`,
        correct: true,
        why: 'Massatöluna 0 og hleðsluna +1 vantar: {11 = 10 + 1}. Róteind í kjarnanum varð að nifteind.',
      },
      {
        id: 'roteind',
        text: `Róteind, {${sign('roteind')}}`,
        why: 'Hleðslan stemmir. Hve há verður þá summa efri talnanna hægra megin?',
      },
      {
        id: 'nifteind',
        text: `Nifteind, {${sign('nifteind')}}`,
        why: 'Nifteind er óhlaðin og hefur massatöluna 1. Stemmir önnur hvor summan með henni?',
      },
    ],
  },
  inVersions(
    'modir',
    [
      { from: 'Po-214', left: 'blý-210', element: 'póloníum' },
      { from: 'U-238', left: 'þóríum-234', element: 'úran' },
      { from: 'Ra-226', left: 'radon-222', element: 'radíum' },
    ],
    ({ from, left, element }) => {
      const parent = nuclide(from);
      const daughter = after(parent, 'alfa');
      return {
        prompt: `Kjarni sundrast með alfasundrun og eftir verður ${left}. Hver var hann?`,
        given: `{? → ${written(daughter)} + ${sign('alfa')}}`,
        tolerance: 0,
        fields: [
          { label: 'Massatala', answer: parent.a },
          { label: 'Sætistala', answer: parent.z },
        ],
        slip: ([a, z]) => {
          if (a === daughter.a - 4 && z === daughter.z - 2)
            return `Hér er alfaeindin dregin frá ${element === 'póloníum' ? 'blýinu' : element === 'úran' ? 'þóríuminu' : 'radoninu'}. Var upphaflegi kjarninn þyngri eða léttari en það?`;
          if (a === parent.a)
            return 'Massatalan stemmir. Alfaeindin ber líka hleðslu, svo athugaðu summu neðri talnanna.';
          if (z === parent.z)
            return 'Sætistalan stemmir. Hve margar kjarnaeindir fóru með alfaeindinni?';
          return 'Leggðu saman efri tölurnar hægra megin við örina og svo þær neðri.';
        },
        worked: `Summurnar eru {${daughter.a} + 4} og {${daughter.z} + 2}. Frumefni ${parent.z} er ${element}, svo þetta var {${written(parent)}}.`,
      };
    }
  ),
  {
    id: 'hremming',
    kind: 'choice',
    prompt: 'Kjarni króms-51 tekur til sín rafeind af innsta hvolfi. Hvaða kjarni verður til?',
    given: `{${written('Cr-51')} + ${sign('beta')} → ?}`,
    options: [
      {
        id: 'mn51',
        text: `Mangan, {${written('Mn-51')}}`,
        why: 'Þá hækkar neðri talan. Rafeindin hefur hleðsluna −1 og er nú vinstra megin við örina.',
      },
      {
        id: 'v50',
        text: `Vanadíum, {${written('V-50')}}`,
        why: 'Frumefnið er rétt. Rafeindin hefur massatöluna 0, svo hver er þá summa efri talnanna?',
      },
      {
        id: 'cr50',
        text: `Króm, {${written('Cr-50')}}`,
        why: 'Þá hefði nifteind horfið. Reiknaðu báðar summurnar vinstra megin við örina.',
      },
      {
        id: 'v51',
        text: `Vanadíum, {${written('V-51')}}`,
        correct: true,
        why: 'Rafeindin og róteind verða saman að nifteind: {24 − 1 = 23}. Þetta heitir rafeindarhremming.',
      },
    ],
  },
  {
    id: 'gamma',
    kind: 'choice',
    prompt: 'Kjarni sendir aðeins frá sér gammageisla. Hvað breytist?',
    given: `Gammageisli er ljós með mjög mikilli orku, {${sign('gamma')}}.`,
    options: [
      {
        id: 'massi',
        text: 'Massatalan lækkar um einn',
        why: 'Þá þyrfti kjarnaeind að fara. Hvaða massatölu hefur gammageislinn?',
      },
      {
        id: 'frumefni',
        text: 'Hann verður að næsta frumefni á eftir',
        why: 'Þá þyrfti róteindum að fjölga. Hvaða hleðslu ber gammageislinn?',
      },
      {
        id: 'orka',
        text: 'Aðeins orka hans, sem lækkar',
        correct: true,
        why: 'Báðar tölur gammageislans eru 0. Kjarnaeindirnar eru jafnmargar og áður en liggja í orkulægri skipan.',
      },
      {
        id: 'nifteind',
        text: 'Ein nifteind verður að róteind',
        why: 'Þá færi líka rafeind úr kjarnanum. Hvað heitir sú sundrun?',
      },
    ],
  },
  {
    id: 'nytt',
    kind: 'several',
    prompt: 'Í hverju þessara verður frumefnið að öðru frumefni?',
    hint: 'Hvaða tala segir hvert frumefnið er?',
    options: [
      {
        id: 'alfa',
        text: 'Kjarni sendir frá sér alfaeind',
        correct: true,
        why: 'Tvær róteindir fara með alfaeindinni.',
      },
      {
        id: 'jon',
        text: 'Atóm missir ystu rafeind sína',
        why: 'Þá verður til jón. Breytist fjöldi róteinda í kjarnanum við það?',
      },
      {
        id: 'beta',
        text: 'Kjarni sendir frá sér betaeind',
        correct: true,
        why: 'Nifteind verður að róteind.',
      },
      {
        id: 'gamma',
        text: 'Kjarni sendir frá sér gammageisla',
        why: 'Gammageisli er ljós og hefur enga hleðslu. Breytist þá fjöldi róteinda?',
      },
      {
        id: 'jaeind',
        text: 'Kjarni sendir frá sér jáeind',
        correct: true,
        why: 'Róteind verður að nifteind.',
      },
    ],
    missing: 'Þig vantar fleiri. Fjöldi róteinda breytist í þremur þessara.',
    worked:
      'Fjöldi róteinda breytist þegar alfaeind, betaeind eða jáeind fer úr kjarnanum. Hvorki rafeindirnar utan hans né gammageislar breyta honum.',
  },
  {
    id: 'villa',
    kind: 'choice',
    prompt: 'Ein þessara kjarnajafna stemmir ekki. Hver er það?',
    options: [
      {
        id: 'sr90',
        text: `{${decayEquation('Sr-90', 'beta')}}`,
        why: 'Efri tölurnar eru {90 = 90 + 0} og þær neðri {38 = 39 − 1}. Þessi stemmir.',
      },
      {
        id: 'p32',
        text: `{${written('P-32')} → ${written('Si-32')} + ${sign('beta')}}`,
        correct: true,
        why: 'Neðri tölurnar hægra megin eru {14 − 1 = 13} en ættu að vera 15. Rétta myndefnið er brennisteinn-32.',
      },
      {
        id: 'cm244',
        text: `{${decayEquation('Cm-244', 'alfa')}}`,
        why: 'Efri tölurnar eru {244 = 240 + 4} og þær neðri {96 = 94 + 2}. Þessi stemmir.',
      },
      {
        id: 'al26',
        text: `{${decayEquation('Al-26', 'jaeind')}}`,
        why: 'Efri tölurnar eru {26 = 26 + 0} og þær neðri {13 = 12 + 1}. Þessi stemmir.',
      },
    ],
  },
];
