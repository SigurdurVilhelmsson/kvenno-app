import { inVersions, type PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { near } from '../engine/sundrun';

/**
 * 6. Geislaskammtur: from the energy a tissue takes up to the harm it does (21.6 in the Icelandic
 * book). Siggi teaches Gy and Sv and asked for it on 2027-01-01. The RBE values are the book's.
 */
export const SKAMMTUR_TITLE = '6. Geislaskammtur';

/** Relative biological effectiveness, as the book rounds it. */
export const RBE = { alfa: 10, nifteindir: 2, beta: 1, gamma: 1 } as const;

const d = (value: number) => printDecimal(value);

export const SKAMMTUR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'maelieining',
    kind: 'choice',
    prompt: 'Hvaða mælieining segir mest um hve mikinn skaða geislun getur gert í líkamanum?',
    options: [
      {
        id: 'bq',
        text: 'Bekerel (Bq)',
        why: 'Bekerel telur sundranir í sýninu. Segir talan hve mikið af geisluninni lendir í líkamanum?',
      },
      {
        id: 'gy',
        text: 'Gray (Gy)',
        why: 'Gray mælir orkuna sem vefurinn tekur í sig. Er sama orka jafnskaðleg frá öllum tegundum geislunar?',
      },
      {
        id: 'sv',
        text: 'Sívert (Sv)',
        correct: true,
        why: 'Sívert tekur bæði með orkuna sem vefurinn tekur í sig og tegund geislunarinnar.',
      },
      {
        id: 'mev',
        text: 'Megaelektrónuvolt (MeV)',
        why: 'MeV mælir orku einnar eindar. Hve margar eindir lenda í vefnum og hve þungur er hann?',
      },
    ],
  },
  inVersions<{ joules: number; mass: number; label: string }>(
    'gray',
    [
      { joules: 0.02, mass: 0.5, label: '{0,020 J}' },
      { joules: 0.03, mass: 2, label: '{0,030 J}' },
    ],
    ({ joules, mass, label }) => {
      const dose = joules / mass;
      return {
        prompt: `Vefur sem er {${d(mass)} kg} tekur í sig ${label} af geislun. Hver er skammturinn í gray?`,
        tolerance: 0,
        fields: [{ label: 'Skammtur', unit: 'Gy', answer: dose, percent: 1, digits: 3 }],
        slip: ([typed]) =>
          near(typed, joules * mass)
            ? 'Hér er margfaldað með massanum. Hvað þýðir J/kg?'
            : near(typed, mass / joules)
              ? 'Hér er deilt í öfugri röð. Hvort stendur orkan eða massinn í teljaranum í J/kg?'
              : near(typed, dose * 1000)
                ? 'Þetta er skammturinn í milligray. Spurt er um gray.'
                : 'Eitt gray er eitt júl á hvert kílógramm af vef.',
        worked: `{${d(joules)} J / ${d(mass)} kg = ${d(dose)} Gy}.`,
      };
    }
  ),
  {
    id: 'sama',
    kind: 'choice',
    prompt: 'Þrír jafnþungir vefir taka í sig jafnmikla orku. Hver þeirra skaðast mest?',
    given: 'Einn fær alfageislun, annar betageislun og sá þriðji gammageislun.',
    options: [
      {
        id: 'alfa',
        text: 'Sá sem fær alfageislun',
        correct: true,
        why: 'Alfaeind skilar allri orkunni á örstuttri leið, svo skemmdirnar verða þéttar. RBE er um 10 fyrir alfa en 1 fyrir beta og gamma.',
      },
      {
        id: 'beta',
        text: 'Sá sem fær betageislun',
        why: 'Betaeindir dreifa orkunni á lengri leið en alfaeindir. Hvort verða skemmdirnar þéttari eða dreifðari?',
      },
      {
        id: 'gamma',
        text: 'Sá sem fær gammageislun',
        why: 'Gammageislar komast lengst. En hér taka vefirnir í sig jafnmikla orku. Hvaða geislun skilar henni á stystri leið?',
      },
      {
        id: 'jafnt',
        text: 'Þeir skaðast allir jafnmikið',
        why: 'Skammturinn er sá sami í gray. En hvað bætist við þegar hann er reiknaður í sívert?',
      },
    ],
  },
  inVersions<{ dose: number; rbe: number; who: string; of: string }>(
    'sivert',
    [
      { dose: 0.015, rbe: RBE.alfa, who: 'alfageislun', of: 'alfageislun' },
      { dose: 0.04, rbe: RBE.nifteindir, who: 'nifteindageislun', of: 'nifteindir' },
    ],
    ({ dose, rbe, who, of }) => {
      const answer = Math.round(dose * rbe * 1000) / 1000;
      return {
        prompt: `Vefur fær {${d(dose)} Gy} af ${who}. Hver er skammturinn í sívert?`,
        given: `RBE er um ${rbe} fyrir ${of}.`,
        tolerance: 0,
        fields: [{ label: 'Skammtur', unit: 'Sv', answer, percent: 1, digits: 3 }],
        slip: ([typed]) =>
          near(typed, dose / rbe)
            ? 'Hér er deilt með RBE. Er þessi geislun meira eða minna skaðleg en gammageislun?'
            : near(typed, dose)
              ? 'Þetta er skammturinn í gray. Hvar kemur tegund geislunarinnar inn?'
              : near(typed, answer * 1000)
                ? 'Þetta er skammturinn í millisívert. Spurt er um sívert.'
                : 'Margfaldaðu skammtinn í gray með RBE.',
        worked: `{${rbe} · ${d(dose)} Gy = ${d(answer)} Sv}.`,
      };
    }
  ),
  {
    id: 'innan',
    kind: 'choice',
    prompt:
      'Efni sem sendir frá sér alfageisla er varla hættulegt utan á húðinni en mjög hættulegt í lungunum. Hvers vegna?',
    options: [
      {
        id: 'hud',
        text: 'Ysta lag húðarinnar stöðvar geislana, en í lungunum hlífir ekkert',
        correct: true,
        why: 'Alfaeindir komast ekki í gegnum dauðar frumur yst á húðinni. Í lungunum lenda þær beint á lifandi frumum.',
      },
      {
        id: 'hiti',
        text: 'Kjarnarnir sundrast hraðar í hitanum í lungunum',
        why: 'Helmingunartíminn breytist ekki með hita. Hve langt komast alfaeindir í gegnum efni?',
      },
      {
        id: 'loft',
        text: 'Súrefnið í lungunum hvarfast við alfaeindirnar',
        why: 'Skaðinn verður þegar geislunin jónar atóm í frumunum. Hvað er á milli efnisins og lifandi frumna á hvorum stað?',
      },
      {
        id: 'gamma',
        text: 'Í lungunum verða alfageislar að gammageislum',
        why: 'Kjarninn ræður tegund geislunarinnar, ekki staðurinn. Hve langt komast alfaeindir í gegnum efni?',
      },
    ],
  },
  {
    id: 'rem',
    kind: 'number',
    prompt: 'Meðalmaður í Bandaríkjunum fær um {620 mrem} á ári. Hve mörg millisívert eru það?',
    given: '{1 Sv = 100 rem}',
    tolerance: 0,
    fields: [{ label: 'Skammtur', unit: 'mSv', answer: 6.2, percent: 1, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 62000)
        ? 'Hér er margfaldað með 100. Hvor mælieiningin er stærri, sívert eða rem?'
        : near(typed, 0.0062)
          ? 'Þetta er skammturinn í sívert. Spurt er um millisívert.'
          : 'Í einu millisívert eru 100 millirem, eins og 100 rem eru í einu sívert.',
    worked: '{620 mrem / 100 = 6,2 mSv}.',
  },
  {
    id: 'minnka',
    kind: 'several',
    prompt: 'Hvað minnkar skammtinn sem starfsmaður fær frá gammageislandi sýni?',
    hint: 'Hvað breytir því hve mikið af geisluninni lendir á starfsmanninum?',
    options: [
      {
        id: 'fjaer',
        text: 'Að standa fjær sýninu',
        correct: true,
        why: 'Geislunin dreifist í allar áttir, svo minna af henni lendir á þeim sem er fjær.',
      },
      {
        id: 'timi',
        text: 'Að vera styttra hjá því',
        correct: true,
        why: 'Skammturinn safnast upp með tímanum.',
      },
      {
        id: 'bly',
        text: 'Að hafa þykkt blý á milli',
        correct: true,
        why: 'Þétt efni eins og blý tekur í sig hluta geislunarinnar.',
      },
      {
        id: 'pappir',
        text: 'Að vefja sýnið í pappír',
        why: 'Pappír stöðvar alfaeindir. Hve langt komast gammageislar?',
      },
      {
        id: 'kaela',
        text: 'Að kæla sýnið',
        why: 'Hiti breytir ekki helmingunartímanum. Breytist virknin þá við kælingu?',
      },
    ],
    missing: 'Þetta er rétt svo langt sem það nær, en fleira minnkar skammtinn.',
    worked: 'Fjarlægð, stuttur tími og þétt efni á milli draga úr skammtinum.',
  },
];
