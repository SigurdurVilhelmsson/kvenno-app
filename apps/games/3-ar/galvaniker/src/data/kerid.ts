import { inVersions, type PracticeItem } from '@shared/components';
import { givenE } from '@shared/engine/potentials';

/**
 * 1. Kerið: what stands where in a galvanic cell and what moves. Which electrode is the anóða is
 * read off E°, and everything else follows from it.
 */
export const KERID_TITLE = '1. Kerið';

export const KERID_ITEMS: readonly PracticeItem[] = [
  {
    id: 'anoda',
    kind: 'choice',
    prompt: 'Hvort raftroðið verður anóða?',
    given: givenE('Fe2+/Fe', 'Sn2+/Sn'),
    hint: 'Við anóðuna verður oxun. Hvort málmatómið lætur frekar af hendi rafeindir?',
    options: [
      {
        id: 'fe-laust',
        text: 'Járn, því það oxast frekar',
        correct: true,
        why: 'E° er lægra fyrir járn, svo járn oxast og tinjónirnar taka við rafeindunum.',
      },
      {
        id: 'fe-tekur',
        text: 'Járn, því jónir þess afoxast frekar',
        why: 'Hvort verður afoxun við anóðu eða katóðu? Og hvor jónin hefur lægra E°?',
      },
      {
        id: 'sn-laust',
        text: 'Tin, því það oxast frekar',
        why: 'Hátt E° þýðir að jónirnar taka fúslega við rafeindum. Hvort E° er hærra?',
      },
      {
        id: 'sn-tekur',
        text: 'Tin, því jónir þess afoxast frekar',
        why: 'Jónir tins afoxast frekar. Hvað heitir raftroðið þar sem afoxun verður?',
      },
    ],
  },
  {
    id: 'rafeindir',
    kind: 'choice',
    prompt: 'Hvert fara rafeindirnar í þessu keri?',
    given: givenE('Ag+/Ag', 'Cu2+/Cu'),
    hint: 'Finndu fyrst anóðuna. Þar losna rafeindirnar.',
    options: [
      {
        id: 'cu-vir',
        text: 'Frá kopar til silfurs um vírinn',
        correct: true,
        why: 'Kopar hefur lægra E° og oxast. Rafeindirnar fara um vírinn, því þær ferðast ekki lausar um lausn.',
      },
      {
        id: 'ag-vir',
        text: 'Frá silfri til kopars um vírinn',
        why: 'Rafeindir fara frá efninu sem oxast. Hvor málmurinn hefur lægra E°?',
      },
      {
        id: 'cu-bru',
        text: 'Frá kopar til silfurs um saltbrúna',
        why: 'Í saltbrúnni eru jónir á ferð. Lausar rafeindir komast ekki um vatnslausn.',
      },
      {
        id: 'ag-bru',
        text: 'Frá silfri til kopars um saltbrúna',
        why: 'Lausar rafeindir komast ekki um vatnslausn. Skoðaðu líka hvor málmurinn oxast.',
      },
    ],
  },
  {
    id: 'saltbru',
    kind: 'choice',
    prompt: 'Í saltbrúnni er KNO₃. Hvert fara jónirnar úr henni?',
    given: 'Í kerinu er sink anóða og kopar katóða.',
    hint: 'Við anóðuna bætast katjónir í lausnina. Hvaða jónir halda henni óhlaðinni?',
    options: [
      {
        id: 'rett',
        text: 'NO₃⁻ að sinki og K⁺ að kopar',
        correct: true,
        why: 'Í lausn sinks fjölgar Zn²⁺ og þangað fer NO₃⁻. Í lausn kopars fækkar Cu²⁺ og þangað fer K⁺. Báðar lausnir haldast óhlaðnar.',
      },
      {
        id: 'ofugt',
        text: 'K⁺ að sinki og NO₃⁻ að kopar',
        why: 'Í lausn sinks fjölgar Zn²⁺. Verður lausnin óhlaðin ef fleiri katjónir bætast við?',
      },
      {
        id: 'bada-kopar',
        text: 'Báðar jónirnar að kopar',
        why: 'Í lausn sinks fjölgar Zn²⁺ jafnt og þétt. Hvað heldur henni óhlaðinni?',
      },
      {
        id: 'hvergi',
        text: 'Hvorug, því saltbrúin leiðir rafeindir',
        why: 'Rafeindirnar fara um vírinn. Hvað verður um hleðslu lausnanna ef engar jónir eru á ferð?',
      },
    ],
  },
  {
    id: 'thyngist',
    kind: 'choice',
    prompt: 'Kerið er látið ganga lengi. Hvort raftroðið þyngist?',
    given: givenE('Mg2+/Mg', 'Ni2+/Ni'),
    hint: 'Við annað þeirra verða jónir að föstum málmi.',
    options: [
      {
        id: 'ni-jonir',
        text: 'Nikkel, því Ni²⁺ verður þar að málmi',
        correct: true,
        why: 'Nikkel hefur hærra E° og er katóða. Jónirnar taka við rafeindum og setjast á raftroðið, en magnesíum léttist.',
      },
      {
        id: 'ni-rafeindir',
        text: 'Nikkel, því rafeindirnar safnast þar fyrir',
        why: 'Rafeindirnar safnast ekki fyrir. Hvaða efni í lausninni tekur við þeim?',
      },
      {
        id: 'mg-jonir',
        text: 'Magnesíum, því Mg²⁺ verður þar að málmi',
        why: 'Magnesíum hefur lægra E°. Hvort verður þar oxun eða afoxun?',
      },
      {
        id: 'hvorugt',
        text: 'Hvorugt, því raftroðin leiða bara strauminn',
        why: 'Það á við um platínu. Hér taka málmarnir sjálfir þátt í hálfhvörfunum.',
      },
    ],
  },
  {
    id: 'halfhvarf',
    kind: 'choice',
    prompt: 'Hvaða hálfhvarf verður við katóðuna?',
    given: givenE('Zn2+/Zn', 'Ag+/Ag'),
    options: [
      {
        id: 'ag-afoxast',
        text: 'Ag⁺ + e⁻ → Ag',
        correct: true,
        why: 'Silfur hefur hærra E°, svo Ag⁺ tekur við rafeindunum sem sinkið missir.',
      },
      {
        id: 'ag-oxast',
        text: 'Ag → Ag⁺ + e⁻',
        why: 'Hér missir silfur rafeind. Hvort verður við katóðuna, oxun eða afoxun?',
      },
      {
        id: 'zn-oxast',
        text: 'Zn → Zn²⁺ + 2e⁻',
        why: 'Þetta hálfhvarf verður í kerinu, en það er oxun. Við hvort raftroðið er hún?',
      },
      {
        id: 'zn-afoxast',
        text: 'Zn²⁺ + 2e⁻ → Zn',
        why: 'Þetta er afoxun, en bæði efnin geta ekki afoxast. Hvor jónin tekur frekar við rafeindum?',
      },
    ],
  },
  {
    id: 'styrkur',
    kind: 'choice',
    prompt: 'Hvað verður um styrk jónanna á meðan kerið gengur?',
    given: 'Í kerinu er sink anóða og silfur katóða.',
    options: [
      {
        id: 'rett',
        text: '[Zn²⁺] hækkar og [Ag⁺] lækkar',
        correct: true,
        why: 'Sinkið fer út í lausnina sem Zn²⁺ og Ag⁺ fer úr lausninni og sest á raftroðið.',
      },
      {
        id: 'ofugt',
        text: '[Zn²⁺] lækkar og [Ag⁺] hækkar',
        why: 'Skrifaðu hálfhvörfin. Hvor jónin myndast og hvor eyðist?',
      },
      {
        id: 'baedi-laekka',
        text: 'Báðir lækka',
        why: 'Skoðaðu anóðuna betur. Hvað verður um málmatómin sem missa rafeindir þar?',
      },
      {
        id: 'obreytt',
        text: 'Hvorugur breytist, því saltbrúin jafnar styrkinn',
        why: 'Saltbrúin heldur lausnunum óhlöðnum með sínum eigin jónum. Hvaða jónir taka þátt í hálfhvörfunum?',
      },
    ],
  },
  inVersions(
    'hlutfall',
    [
      { al: 2, words: 'Tvö' },
      { al: 4, words: 'Fjögur' },
      { al: 6, words: 'Sex' },
    ],
    ({ al, words }) => ({
      prompt: `Hve mörg mól af kopar myndast þegar {${al} mól} af áli hvarfast í kerinu?`,
      given: 'Al → Al³⁺ + 3e⁻\nCu²⁺ + 2e⁻ → Cu',
      hint: `Hve mörg mól af rafeindum gefa {${al} mól} af áli?`,
      tolerance: 0,
      fields: [{ label: 'Kopar', unit: 'mól', answer: (al * 3) / 2 }],
      slip: ([typed]) =>
        typed === al
          ? 'Hér passa rafeindirnar ekki. Ál gefur þrjár en Cu²⁺ tekur aðeins við tveimur.'
          : typed === al * 3
            ? 'Það er fjöldi rafeindanna. Hve margar þarf til að mynda eitt koparatóm?'
            : 'Teldu fyrst rafeindirnar sem álið gefur. Þær fara allar til kopars.',
      worked: `${words} mól af áli gefa {${al} · 3 = ${al * 3} mól} af rafeindum. Hvert mól af kopar tekur við tveimur, svo {${al * 3} / 2 = ${(al * 3) / 2} mól} myndast.`,
    })
  ),
  {
    id: 'platina',
    kind: 'choice',
    prompt: 'Hvers vegna er platína í hálfkerinu með Fe³⁺ og Fe²⁺?',
    options: [
      {
        id: 'leidir',
        text: 'Jónirnar eru í lausn, svo eitthvað fast þarf að leiða rafeindirnar',
        correct: true,
        why: 'Platína leiðir rafeindir til jónanna en hvarfast ekki sjálf. Hún er óvirkt raftroð.',
      },
      {
        id: 'gefur',
        text: 'Platína gefur rafeindirnar sem Fe³⁺ tekur við',
        why: 'Þá myndi platínan eyðast. Rafeindirnar koma frá anóðunni.',
      },
      {
        id: 'eini',
        text: 'Aðrir málmar leiða ekki straum í lausn',
        why: 'Allir málmar leiða straum. Hugsaðu til dæmis um hvað yrði um raftroð úr sinki í lausn með Fe³⁺.',
      },
      {
        id: 'ver',
        text: 'Platína ver járnið gegn ryði',
        why: 'Ekkert fast járn er í hálfkerinu, aðeins tvær jónir járns.',
      },
    ],
  },
];
