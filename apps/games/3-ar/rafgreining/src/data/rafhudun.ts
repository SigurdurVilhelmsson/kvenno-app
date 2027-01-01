import { inVersions, type PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { chargeFor, energyKwh } from '../engine/rafgreining';

/**
 * 4. Rafhúðun og ál: what electrolysis is used for. A thin layer of one metal on another, copper
 * made pure, and aluminium, which cannot be had from water.
 */
export const RAFHUDUN_TITLE = '4. Rafhúðun og ál';

/** What a kilogram of aluminium takes. */
const AL_CHARGE = chargeFor('Al', 1000);

export const RAFHUDUN_ITEMS: readonly PracticeItem[] = [
  {
    id: 'skeid',
    kind: 'choice',
    prompt: 'Skeið á að fá silfurhúð. Hvernig er hún tengd?',
    given: 'Skeiðin stendur í lausn með Ag⁺ og hitt raftroðið er úr silfri.',
    options: [
      {
        id: 'plus',
        text: 'Við plús, svo silfrið dragist að henni',
        why: 'Silfrið í lausninni er Ag⁺. Dregst það að plús eða mínus?',
      },
      {
        id: 'minus',
        text: 'Við mínus, svo Ag⁺ afoxist á henni',
        correct: true,
        why: 'Skeiðin er katóðan. Rafeindum er dælt í hana og Ag⁺ verður að silfri á yfirborðinu.',
      },
      {
        id: 'plus-oxun',
        text: 'Við plús, svo skeiðin oxist',
        why: 'Þá myndi málmurinn í skeiðinni leysast upp. Er það tilgangurinn?',
      },
      {
        id: 'otengd',
        text: 'Við hvorugt, hún á aðeins að standa í lausninni',
        why: 'Hvaðan ættu rafeindirnar þá að koma sem Ag⁺ þarf?',
      },
    ],
  },
  {
    id: 'styrkur',
    kind: 'choice',
    prompt: 'Hvað verður um styrk Ag⁺ í lausninni meðan skeiðin húðast?',
    given: 'Hitt raftroðið er úr silfri.',
    hint: 'Skrifaðu hálfhvörfin við bæði raftroðin.',
    options: [
      {
        id: 'laekkar',
        text: 'Hann lækkar, því Ag⁺ sest á skeiðina',
        why: 'Þá er aðeins hálf sagan sögð. Hvað gerist við silfurraftroðið á meðan?',
      },
      {
        id: 'haekkar',
        text: 'Hann hækkar, því silfurraftroðið leysist upp',
        why: 'Þá er aðeins hálf sagan sögð. Hvað gerist á skeiðinni á meðan?',
      },
      {
        id: 'fyrst',
        text: 'Hann lækkar fyrst og hækkar svo',
        why: 'Sami straumur fer um bæði raftroðin allan tímann. Getur annað þeirra verið á undan?',
      },
      {
        id: 'obreyttur',
        text: 'Hann helst óbreyttur',
        correct: true,
        why: 'Fyrir hverja Ag⁺ sem sest á skeiðina leysist ein af silfurraftroðinu. Silfrið flyst á milli.',
      },
    ],
  },
  {
    id: 'hreinsun',
    kind: 'choice',
    prompt: 'Kopar er hreinsaður með rafgreiningu. Hvað verður um silfrið í honum?',
    given:
      'Óhreini koparinn er anóðan. Spennan er rétt nógu há til að kopar oxist. E° er {+0,34 V} fyrir Cu²⁺/Cu og {+0,80 V} fyrir Ag⁺/Ag.',
    options: [
      {
        id: 'botn',
        text: 'Það oxast ekki og fellur til botns',
        correct: true,
        why: 'Koparinn umhverfis það leysist upp og silfurkornin detta niður. Botnfallið er verðmætt.',
      },
      {
        id: 'katoda',
        text: 'Það fer í lausn og sest á katóðuna',
        why: 'Til þess þyrfti silfrið að oxast. Hvort oxast fyrr, silfur eða kopar?',
      },
      {
        id: 'lausn',
        text: 'Það fer í lausn og verður þar eftir',
        why: 'Silfur hefur hærra E° en kopar. Hvað segir spennan þá um oxun þess?',
      },
      {
        id: 'gas',
        text: 'Það gufar upp við anóðuna',
        why: 'Silfur sýður ekki fyrr en yfir {2000 °C}. Hve heitt ætli sé í kerinu?',
      },
    ],
  },
  {
    id: 'al-vatn',
    kind: 'choice',
    prompt: 'Hvers vegna fæst ál ekki úr vatnslausn með Al³⁺?',
    given: 'E° er {−1,66 V} fyrir Al³⁺/Al og {−0,83 V} fyrir H₂O/H₂.',
    options: [
      {
        id: 'leysni',
        text: 'Engin álsölt leysast upp í vatni',
        why: 'AlCl₃ og fleiri álsölt eru auðleyst. Hvað annað en Al³⁺ er við katóðuna í lausn?',
      },
      {
        id: 'vatn',
        text: 'Vatnið afoxast á undan Al³⁺',
        correct: true,
        why: 'Vatn er með hærra E°, svo vetni myndast við katóðuna en ekki ál.',
      },
      {
        id: 'spenna',
        text: 'Spennan sem þarf er of há fyrir spennugjafa',
        why: 'Nokkur volt nægja í álveri. Hvað hvarfast í vatnslausn þegar spennan er hækkuð?',
      },
      {
        id: 'brennur',
        text: 'Álið brennur í vatninu jafnóðum',
        why: 'Skoðaðu E°-gildin. Verður yfirleitt til ál við katóðuna?',
      },
    ],
  },
  {
    id: 'kryolit',
    kind: 'choice',
    prompt: 'Til hvers er krýólít í keri í álveri?',
    given: 'Súrál, Al₂O₃, bráðnar við rúmlega {2000 °C}. Kerið er tæplega {1000 °C} heitt.',
    options: [
      {
        id: 'al',
        text: 'Það er efnið sem álið er unnið úr',
        why: 'Krýólít er með áli í, en það eyðist varla. Hvaða efni er bætt í kerið jafnt og þétt?',
      },
      {
        id: 'hiti',
        text: 'Það brennur og heldur kerinu heitu',
        why: 'Straumurinn hitar kerið. Hvernig getur súrál verið í vökva svo langt undir bræðslumarki sínu?',
      },
      {
        id: 'vernd',
        text: 'Það ver álið fyrir súrefni úr lofti',
        why: 'Álið liggur neðst í kerinu. Hvernig getur súrál verið í vökva svo langt undir bræðslumarki sínu?',
      },
      {
        id: 'leysir',
        text: 'Súrálið leysist upp í því bráðnu',
        correct: true,
        why: 'Bráðið krýólít er leysirinn. Þá þarf ekki að bræða súrálið sjálft og kerið þolir hitann.',
      },
    ],
  },
  inVersions('co2', [{ al: 4 }, { al: 8 }, { al: 12 }], ({ al }) => ({
    prompt: `Hve mörg mól af CO₂ myndast á móti {${al} mólum} af áli?`,
    given: 'Al³⁺ + 3e⁻ → Al\nC + 2O²⁻ → CO₂ + 4e⁻\nAnóðurnar eru úr kolefni og eyðast.',
    hint: `Hve margar rafeindir þarf fyrir {${al} mól} af áli?`,
    tolerance: 0,
    fields: [{ label: 'CO₂', unit: 'mól', answer: (al * 3) / 4 }],
    slip: ([typed]) =>
      typed === al
        ? 'Rafeindirnar þurfa að vera jafnmargar báðum megin. Eru þær jafnmargar á hvert álatóm og á hverja CO₂-sameind?'
        : typed === al * 3
          ? 'Þetta eru mólin af rafeindum. Hve margar losna fyrir hverja CO₂-sameind?'
          : 'Teldu rafeindirnar sem álið þarf og deildu með þeim sem losna þegar ein CO₂ myndast.',
    worked: `Álið þarf {${al} · 3 = ${al * 3} mól} af rafeindum og hvert mól af CO₂ gefur fjögur, svo {${al * 3} / 4 = ${(al * 3) / 4} mól}.`,
  })),
  inVersions('orka', [{ volt: 4.5 }, { volt: 4.2 }, { volt: 4.8 }], ({ volt }) => {
    const answer = energyKwh(AL_CHARGE, volt);
    return {
      prompt: 'Hve margar kílóvattstundir fara í að mynda {1,00 kg} af áli?',
      given: `Til þess þarf hleðsluna {1,07 × 10⁷ C}. Spennan á kerinu er {${printDecimal(volt, 1)} V}.\n{1 V · 1 C = 1 J} og 1 kWh er {3,6 × 10⁶ J}.`,
      hint: 'Finndu fyrst orkuna í júlum.',
      tolerance: 0,
      fields: [{ label: 'Orka', unit: 'kWh', answer, percent: 2, digits: 1 }],
      slip: ([typed]) =>
        Math.abs(typed - answer / volt) < 0.05
          ? 'Hér vantar spennuna. Orka er spenna sinnum hleðsla.'
          : Math.abs(typed - answer / volt ** 2) < 0.02
            ? 'Hér er deilt með spennunni. Þarf meiri eða minni orku þegar spennan er hærri?'
            : 'Margfaldaðu hleðsluna með spennunni. Hve margar kílóvattstundir eru það?',
      worked: `{${printDecimal(volt, 1)} · 1,07 × 10⁷ = ${printDecimal((AL_CHARGE * volt) / 1e7, 1)} × 10⁷ J}. Deilt með {3,6 × 10⁶} er það um {${printDecimal(answer, 1)} kWh}. Raunveruleg ker nota álíka mikið.`,
    };
  }),
  {
    id: 'endurvinnsla',
    kind: 'choice',
    prompt: 'Hvers vegna þarf miklu minni orku til að endurvinna ál en til að vinna það úr súráli?',
    options: [
      {
        id: 'hiti',
        text: 'Endurunnið ál bráðnar við lægri hita',
        why: 'Efnið er það sama og bræðslumarkið líka. Hvaða skref í vinnslunni notar mesta orku?',
      },
      {
        id: 'minna',
        text: 'Minna er til af því',
        why: 'Orkan er miðuð við hvert kílógramm. Hvað þarf að gera við súrál sem þarf ekki við álpappír?',
      },
      {
        id: 'malmur',
        text: 'Álið er málmur fyrir, svo ekki þarf að afoxa það',
        correct: true,
        why: 'Aðeins þarf að bræða álið. Rafeindirnar þrjár á hvert atóm voru borgaðar í upphafi.',
      },
      {
        id: 'spenna',
        text: 'Lægri spennu þarf til að rafgreina það',
        why: 'Er nokkuð að rafgreina? Í hvaða mynd er ál í dós eða álpappír?',
      },
    ],
  },
];
