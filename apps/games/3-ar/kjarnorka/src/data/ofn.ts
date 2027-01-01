import { inVersions, type PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { near } from '../engine/orka';

/**
 * 5. Kjarnaofninn: what each part of a reactor does and why, what is left when it is switched
 * off, and why there is no power station that runs on fusion.
 */
export const OFN_TITLE = '5. Kjarnaofninn';

/** The parts on the page before the practice, in the book's words (m68856). */
export const PARTS_OF_REACTOR: readonly { name: string; job: string }[] = [
  { name: 'Eldsneyti', job: 'Klofnar og gefur varma og nýjar nifteindir.' },
  { name: 'Hemilefni', job: 'Hægir á nifteindunum.' },
  { name: 'Hemilstangir', job: 'Gleypa nifteindir og stilla hraða hvarfsins.' },
  { name: 'Kælivökvi', job: 'Flytur varmann burt, þangað sem hann sýður vatn.' },
  { name: 'Innilokunarkerfi', job: 'Heldur geisluninni inni.' },
];

/** The letters on the unnamed picture of `stangir`. */
export type ReactorLetter = 'A' | 'B' | 'C' | 'D';

export const OFN_ITEMS: readonly PracticeItem[] = [
  {
    id: 'hemilefni',
    kind: 'choice',
    prompt: 'Hvert er hlutverk hemilefnisins í kjarnaofni?',
    options: [
      {
        id: 'haegir',
        text: 'Það hægir á nifteindum svo að fleiri kjarnar klofni',
        correct: true,
        why: 'Úran-235 gleypir hægar nifteindir miklu frekar en hraðar. Í mörgum ofnum er venjulegt vatn notað.',
      },
      {
        id: 'gleypir',
        text: 'Það gleypir nifteindir svo að hvarfið fari ekki úr böndunum',
        why: 'Það gera hemilstangirnar. Hemilefnið hemur ferð nifteindanna en fækkar þeim ekki.',
      },
      {
        id: 'varmi',
        text: 'Það flytur varmann úr ofninum',
        why: 'Það er hlutverk kælivökvans, þótt sama vatnið geti gegnt báðum hlutverkum.',
      },
      {
        id: 'geislun',
        text: 'Það stöðvar geislunina sem berst út um veggi ofnsins',
        why: 'Það er hlutverk innilokunarkerfisins.',
      },
    ],
  },
  {
    id: 'stangir',
    kind: 'choice',
    prompt: 'Hvar á myndinni eru stangirnar sem gleypa nifteindir og stilla hraða hvarfsins?',
    inOrder: true,
    options: [
      {
        id: 'A',
        text: 'A',
        why: 'Þessi hluti umlykur allan ofninn. Hvað heldur hann inni?',
      },
      {
        id: 'B',
        text: 'B',
        correct: true,
        why: 'Þetta eru hemilstangirnar. Þær eru dregnar upp til að herða á hvarfinu og þeim er ýtt niður til að hægja á því.',
      },
      {
        id: 'C',
        text: 'C',
        why: 'Þessar stangir hreyfast ekki. Í þeim klofnar úranið.',
      },
      {
        id: 'D',
        text: 'D',
        why: 'Þetta er vatnið. Það hægir á nifteindunum og flytur varmann burt.',
      },
    ],
  },
  {
    id: 'jafnt',
    kind: 'choice',
    prompt:
      'Við hverja klofnun losna að meðaltali um 2,5 nifteindir. Hve margar þeirra valda nýrri klofnun þegar ofninn gengur á jöfnu afli?',
    options: [
      {
        id: 'ein',
        text: 'Ein',
        correct: true,
        why: 'Þá verða jafnmargar klofnanir í hverri umferð. Hinar nifteindirnar sleppa út eða eru gleyptar án þess að kljúfa kjarna.',
      },
      {
        id: 'allar',
        text: 'Allar',
        why: 'Þá yrðu klofnanirnar 2,5 sinnum fleiri í hverri umferð. Væri aflið þá jafnt?',
      },
      {
        id: 'tvaer',
        text: 'Tvær',
        why: 'Þá myndi fjöldi klofnana tvöfaldast í hverri umferð. Væri aflið þá jafnt?',
      },
      {
        id: 'engin',
        text: 'Engin',
        why: 'Þá myndi keðjuhvarfið strax deyja út. Hvað þarf til að klofnanirnar haldi áfram?',
      },
    ],
  },
  {
    id: 'audgun',
    kind: 'choice',
    prompt:
      'Í náttúrulegu úrani er {0,7 %} af úrani-235. Í flestum ofnum þarf hlutfallið að vera {3–5 %}. Hvers vegna?',
    options: [
      {
        id: 'klofnar',
        text: 'Hægar nifteindir kljúfa úran-235 en ekki úran-238',
        correct: true,
        why: 'Ef of lítið er af úrani-235 gleypir úran-238 of margar nifteindir og keðjuhvarfið deyr út.',
      },
      {
        id: 'geislavirkt',
        text: 'Úran-238 er ekki geislavirkt og getur því ekki gefið frá sér neina orku',
        why: 'Úran-238 er geislavirkt með langan helmingunartíma. Hvað gerist þegar nifteind lendir á því?',
      },
      {
        id: 'lettara',
        text: 'Úran-235 er léttara og hitnar því hraðar',
        why: 'Munurinn á massanum er rúmt {1 %}. Hvaðan kemur orkan í ofninum?',
      },
      {
        id: 'staerra',
        text: 'Kjarni úrans-238 er of stór til að klofna, sama hvað hittir hann',
        why: 'Mjög hraðar nifteindir geta klofið hann. Hvernig eru nifteindirnar eftir hemilefnið?',
      },
    ],
  },
  {
    id: 'kaeling',
    kind: 'choice',
    prompt:
      'Allar hemilstangirnar eru komnar inn og keðjuhvarfið er hætt. Hvers vegna þarf samt að kæla eldsneytið áfram?',
    options: [
      {
        id: 'sundrun',
        text: 'Myndefni klofnunarinnar eru geislavirk og hita það áfram',
        correct: true,
        why: 'Þau halda áfram að sundrast. Fyrst eftir stöðvun er varminn nokkur prósent af fullu afli og það nægir til að bræða eldsneyti sem er ekki kælt.',
      },
      {
        id: 'nifteindir',
        text: 'Hemilstangirnar gefa frá sér varma þegar þær gleypa nifteindir og hitna því sífellt meira',
        why: 'Þegar keðjuhvarfið er hætt eru fáar nifteindir eftir. Hvað hefur safnast fyrir í eldsneytinu?',
      },
      {
        id: 'aftur',
        text: 'Keðjuhvarfið fer aftur af stað ef vatnið kólnar ekki',
        why: 'Stangirnar gleypa nifteindirnar áfram. Hvað annað í eldsneytinu gefur orku?',
      },
      {
        id: 'einangrun',
        text: 'Innilokunarkerfið kemur í veg fyrir að varminn sleppi',
        why: 'Þá myndi eldsneytið samt kólna smám saman ef enginn nýr varmi yrði til. Hvaðan kemur hann?',
      },
    ],
  },
  inVersions(
    'sesium',
    [
      { dative: 'sesíum-137', genitive: 'sesíums-137', half: 30.1 },
      { dative: 'strontíum-90', genitive: 'strontíums-90', half: 28.8 },
      { dative: 'krypton-85', genitive: 'kryptons-85', half: 10.7 },
    ],
    ({ dative, genitive, half }) => {
      const years = half * Math.log2(1000);
      return {
        prompt: `Hve mörg ár líða þar til {0,10 %} af ${dative} í notuðu eldsneyti eru eftir?`,
        given: `Helmingunartími ${genitive} er {${printDecimal(half, 1)} ár}.`,
        hint: 'Hve oft þarf að helminga?',
        tolerance: 0,
        fields: [{ label: 'Tími', unit: 'ár', answer: years, percent: 2, digits: 0 }],
        slip: ([typed]) =>
          near(typed, half * Math.log2(10))
            ? 'Eftir þennan tíma eru {10 %} eftir. Hve stór hluti er {0,10 %}?'
            : near(typed, half * 2 * 0.999)
              ? 'Hér er reiknað eins og jafnmikið sundrist á hverju ári. Það helmingast aftur og aftur.'
              : near(typed, half * 0.0014433, 0.05)
                ? 'Þetta er tíminn þar til {0,10 %} hafa sundrast. Spurt er um það sem er eftir.'
                : 'Einn þúsundasti er eftir. Hve marga helmingunartíma þarf til þess?',
        worked: `Eftir 10 helmingunartíma er {1/1024} eftir, sem er tæplega {0,10 %}. Tíminn er um {10 · ${printDecimal(half, 1)}} = {${Math.round(10 * half)} ár} eða nákvæmar {${Math.round(years)} ár}.`,
      };
    }
  ),
  {
    id: 'samrunaver',
    kind: 'choice',
    prompt: 'Hvers vegna er rafmagn ekki enn framleitt með samruna?',
    options: [
      {
        id: 'halda',
        text: 'Erfitt er að halda eldsneytinu nógu heitu nógu lengi',
        correct: true,
        why: 'Það er um hundrað milljóna gráða heitt og má hvergi snerta veggina. Því er haldið á lofti með segulsviði eða þjappað með leysigeislum.',
      },
      {
        id: 'sjaldgaeft',
        text: 'Of lítið er til af eldsneyti á jörðinni',
        why: 'Vetni-2 er í öllu vatni, um eitt atóm af hverjum 6400 vetnisatómum.',
      },
      {
        id: 'orkulitid',
        text: 'Samruni gefur minni orku úr hverju grammi en klofnun',
        why: 'Úr grammi af vetni fæst meiri orka en úr grammi af úrani.',
      },
      {
        id: 'springur',
        text: 'Keðjuhvarfið sem fylgir samrunanum gæti farið úr böndunum',
        why: 'Samruna fylgir ekkert keðjuhvarf. Hann stöðvast um leið og eldsneytið kólnar.',
      },
    ],
  },
];
