// Level 1: Conceptual challenges for understanding titration curves

import type { TieredHints } from '@shared/types';

export interface Level1Challenge {
  id: number;
  type: 'match-curve' | 'predict-color' | 'choose-indicator' | 'curve-feature';
  questionIs: string;

  // For multiple choice
  options?: {
    id: string;
    labelIs: string;
    isCorrect: boolean;
    /**
     * On a wrong option, the mistake that leads to it: the last wrong verdict prints it after
     * the panel's words `Algeng villa:`, so it is worded as the mistake, and then what is true
     * instead. It gives the answer away, so a first wrong verdict never shows it. Questions 3
     * and 4 read a colour off a litvísir's range, and no wrong colour names a mistake.
     */
    mistake?: string;
    /**
     * A curve to draw as the option, unlabelled: the student reads the shape.
     * `labelIs` then describes it to a screen reader, and shows after the result.
     */
    curve?: 'strong-strong' | 'weak-strong' | 'strong-weak';
  }[];

  // For visual elements
  curveType?: 'strong-strong' | 'weak-strong' | 'strong-weak';
  pH?: number;
  indicatorId?: string;

  /**
   * What `Vísbending` opens, one at a time: where to look, how to think about it, and the
   * method. None of them gives the answer (`second-try.test.tsx`).
   */
  hints: Pick<TieredHints, 'topic' | 'strategy' | 'method'>;
  explanationIs: string;
}

export const LEVEL1_CHALLENGES: Level1Challenge[] = [
  {
    id: 1,
    type: 'match-curve',
    questionIs:
      'Hver þessara ferla sýnir títrun á sterkri sýru með sterkum basa (t.d. HCl með NaOH)?',
    options: [
      {
        id: 'A',
        labelIs:
          'pH byrjar lágt (um 1), hækkar hægt, stekkur upp í jafngildispunktinum (pH 7) og endar hátt',
        isCorrect: true,
        curve: 'strong-strong',
      },
      {
        id: 'B',
        labelIs:
          'pH byrjar í um 3, hækkar hægt, stekkur upp í jafngildispunktinum (yfir pH 7) og endar hátt',
        isCorrect: false,
        mistake:
          'Að horfa aðeins á lok ferilsins. Ferlar sterkrar og veikrar sýru enda eins; upphafs-pH og jafngildispunkturinn greina þá að.',
        curve: 'weak-strong',
      },
      {
        id: 'C',
        labelIs:
          'pH byrjar hátt (um 11), lækkar hægt, fellur í jafngildispunktinum (undir pH 7) og endar lágt',
        isCorrect: false,
        mistake:
          'Að víxla sýrunni og basanum. Ferill sem byrjar hátt og lækkar sýnir basa í flöskunni og sýru í búrettunni.',
        curve: 'strong-weak',
      },
    ],
    curveType: 'strong-strong',
    hints: {
      topic: 'Skoðaðu fyrst hvar hver ferill byrjar og í hvora áttina hann fer.',
      strategy: 'Hugsaðu um upphafs-pH og hvar jafngildispunkturinn er.',
      method:
        'Sterk sýra klofnar að fullu, svo upphafs-pH er mjög lágt. Saltið sem myndast er hlutlaust. Hvar er jafngildispunkturinn þá?',
    },
    explanationIs:
      'Saltið sem myndast (t.d. NaCl) breytir ekki pH, svo jafngildispunkturinn er við pH 7. Upphafs-pH er lágt (um 1), því sterk sýra klofnar að fullu.',
  },
  {
    id: 2,
    type: 'match-curve',
    questionIs:
      'Hvað einkennir títrunarferil þegar veik sýra er títruð með sterkum basa (t.d. CH₃COOH með NaOH)?',
    options: [
      {
        id: 'A',
        labelIs: 'Jafngildispunktur við pH 7',
        isCorrect: false,
        mistake:
          'Að halda að pH sé alltaf 7 í jafngildispunktinum. Svo er aðeins þegar bæði sýran og basinn eru sterk.',
      },
      {
        id: 'B',
        labelIs: 'Stuðpúðasvæði þar sem pH breytist lítið og jafngildispunktur yfir pH 7',
        isCorrect: true,
      },
      {
        id: 'C',
        labelIs: 'Mjög lágt upphafs-pH (um 1)',
        isCorrect: false,
        mistake:
          'Að halda að upphafs-pH fari aðeins eftir styrknum. Veik sýra klofnar aðeins að hluta, svo pH er hærra en í HCl-lausn af sama styrk.',
      },
      {
        id: 'D',
        labelIs: 'Jafngildispunktur undir pH 7',
        isCorrect: false,
        mistake:
          'Að víxla sýrunni og basanum. Jafngildispunkturinn er undir pH 7 þegar veikur basi er títraður með sterkri sýru.',
      },
    ],
    curveType: 'weak-strong',
    hints: {
      topic: 'Berðu veiku sýruna saman við sterka sýru af sama styrk. Hvað verður öðruvísi?',
      strategy:
        'Veik sýra klofnar ekki að fullu, svo upphafs-pH er hærra. Hugsaðu hvað myndast í jafngildispunktinum.',
      method:
        'Í jafngildispunktinum er öll sýran orðin að samoka basa sínum. Er lausn af honum súr, hlutlaus eða basísk?',
    },
    explanationIs:
      'Þrennt einkennir ferilinn. Upphafs-pH er hærra (t.d. 2,87 í 0,100 M ediksýru), því veik sýra klofnar aðeins að hluta. Kringum hálfjafngildispunkt er stuðpúðasvæði, þar sem pH er nálægt pKₐ. Jafngildispunkturinn er yfir pH 7, því samoka basinn (t.d. CH₃COO⁻) er basískur.',
  },
  {
    id: 3,
    type: 'predict-color',
    questionIs:
      'Fenólftalín skiptir um lit, úr litlausu í bleikt, við pH 8,3–10,0. Hvernig er það á litinn í jafngildispunktinum þegar HCl er títrað með NaOH (pH 7)?',
    pH: 7.0,
    indicatorId: 'phenolphthalein',
    options: [
      {
        id: 'A',
        labelIs: 'Bleikt',
        isCorrect: false,
      },
      {
        id: 'B',
        labelIs: 'Litlaust',
        isCorrect: true,
      },
      {
        id: 'C',
        labelIs: 'Rautt',
        isCorrect: false,
      },
    ],
    hints: {
      topic: 'Litvísir hefur einn lit neðan við litskiptabil sitt og annan ofan við það.',
      strategy: 'Fenólftalín byrjar að skipta um lit við pH 8,3. Berðu það saman við pH 7.',
      method:
        'Spurningin telur litina upp frá lágu pH til hás. Undir litskiptabilinu hefur litvísirinn fyrri litinn, yfir því þann seinni.',
    },
    explanationIs:
      'pH 7 er undir litskiptabilinu, svo fenólftalín er litlaust. Það kemur ekki að sök: ferillinn er nær lóðréttur í jafngildispunktinum, svo brot úr dropa í viðbót lyftir pH upp fyrir 8,3 og lausnin verður bleik. Fenólftalín hentar því við títrun sterkrar sýru með sterkum basa, eins og metýlrautt og brómþýmólblátt.',
  },
  {
    id: 4,
    type: 'predict-color',
    questionIs:
      'Metýlappelsínugult skiptir um lit, úr rauðu í gult, við pH 3,1–4,4. Hvernig er það á litinn við pH 2?',
    pH: 2.0,
    indicatorId: 'methyl-orange',
    options: [
      {
        id: 'A',
        labelIs: 'Appelsínugult',
        isCorrect: false,
      },
      {
        id: 'B',
        labelIs: 'Gult',
        isCorrect: false,
      },
      {
        id: 'C',
        labelIs: 'Rautt',
        isCorrect: true,
      },
    ],
    hints: {
      topic: 'Er pH 2 undir litskiptabilinu, inni á því eða yfir því?',
      strategy:
        'pH 2 er undir litabreytingasviðinu, 3,1–4,4. Hvaða lit hefur litvísirinn í súrri lausn?',
      method:
        'Spurningin telur litina upp frá lágu pH til hás. Undir litabreytingasviðinu hefur litvísirinn fyrri litinn, yfir því þann seinni og inni í því blandast þeir.',
    },
    explanationIs:
      'pH 2 er undir litabreytingasviðinu, svo metýlappelsínugult er rautt. Í svo súrri lausn hefur litvísirinn tekið við róteind og þannig er hann rauður.',
  },
  {
    id: 5,
    type: 'curve-feature',
    questionIs: 'Ferillinn sýnir títrun á veikri sýru með sterkum basa. Hvar er stuðpúðasvæðið?',
    curveType: 'weak-strong',
    options: [
      {
        id: 'A',
        labelIs: 'Í jafngildispunktinum',
        isCorrect: false,
        mistake:
          'Að leita að stuðpúðasvæðinu í jafngildispunktinum. Þar er öll veika sýran búin og pH breytist mest.',
      },
      {
        id: 'B',
        labelIs: 'Beggja vegna hálfjafngildispunkts, þar sem pH er innan við 1 frá pKₐ',
        isCorrect: true,
      },
      {
        id: 'C',
        labelIs: 'Eftir jafngildispunkt',
        isCorrect: false,
        mistake:
          'Að halda að hver flatur kafli sé stuðpúði. Eftir jafngildispunkt er veika sýran búin og OH⁻ sem bætt er við bætist aðeins við það sem fyrir er.',
      },
      {
        id: 'D',
        labelIs: 'Við upphaf títrunar',
        isCorrect: false,
        mistake:
          'Að halda að veika sýran ein sé stuðpúði. Stuðpúði þarf líka samoka basann og hann myndast fyrst þegar basa er bætt við.',
      },
    ],
    hints: {
      topic: 'Á stuðpúðasvæði breytist pH lítið þótt basa sé bætt við.',
      strategy:
        'Stuðpúði myndast þegar bæði veik sýra og samoka basi hennar eru til staðar í sambærilegu magni.',
      method:
        'Í upphafi er nær eingöngu veika sýran (HA) í flöskunni og í jafngildispunktinum nær eingöngu samoka basi hennar (A⁻). Hvar á leiðinni þar á milli er jafnmikið af hvoru?',
    },
    explanationIs:
      'Við hálfjafngildispunkt er helmingur sýrunnar orðinn að samoka basa: [HA] = [A⁻], svo pH = pKₐ. Þar í kring, á bilinu pKₐ − 1 til pKₐ + 1, er nóg af báðum og pH breytist minnst.',
  },
  {
    id: 6,
    type: 'choose-indicator',
    questionIs: 'Hvernig er besti litvísirinn valinn fyrir títrun?',
    options: [
      {
        id: 'A',
        labelIs:
          'Litvísirinn þarf að skipta um lit á bratta kafla ferilsins, í jafngildispunktinum',
        isCorrect: true,
      },
      {
        id: 'B',
        labelIs: 'Allir litvísar virka fyrir allar títranir',
        isCorrect: false,
        mistake:
          'Að halda að einu gildi hvaða litvísir er notaður. Metýlappelsínugult skiptir til dæmis um lit við pH 3,1–4,4, löngu fyrir jafngildispunktinn þegar ediksýra er títruð með NaOH.',
      },
      {
        id: 'C',
        labelIs: 'Fenólftalín er alltaf besti kosturinn',
        isCorrect: false,
        mistake:
          'Að nota alltaf sama litvísinn. Þegar veikur basi er títraður með sterkri sýru missir fenólftalín litinn löngu fyrir jafngildispunktinn.',
      },
      {
        id: 'D',
        labelIs: 'Litvísirinn þarf að skipta um lit við pH 7',
        isCorrect: false,
        mistake:
          'Að halda að litvísir verði að skipta um lit við pH 7. Hann þarf að gera það þar sem ferillinn er brattastur og sá staður er ekki alltaf við pH 7.',
      },
    ],
    hints: {
      topic: 'Litaskiptin segja þér hvenær þú átt að hætta að títra.',
      strategy:
        'Jafngildispunktur er ekki alltaf við pH 7. Hvað á litvísirinn að sýna þér þegar hann skiptir um lit?',
      method:
        'Í jafngildispunktinum er ferillinn nær lóðréttur: einn dropi breytir pH um nokkrar einingar. Hvað gerist ef litvísirinn skiptir um lit löngu fyrir þann kafla eða löngu eftir hann?',
    },
    explanationIs:
      'Góður litvísir skiptir um lit á bratta kafla ferilsins, svo endapunkturinn fellur innan dropa frá jafngildispunktinum. Hjá sterkri sýru og sterkum basa nær sá kafli frá pH 4 upp í 10, svo nokkrir litvísar duga, t.d. fyrir HCl með NaOH: brómþýmólblátt, metýlrautt og fenólftalín. Hjá veikri sýru er hann styttri og ofar, t.d. fyrir CH₃COOH með NaOH: fenólftalín.',
  },
  {
    id: 7,
    type: 'match-curve',
    questionIs:
      'Ammóníak (NH₃, veikur basi) er títrað með saltsýru (HCl). Hvaða lýsing passar við ferilinn og litvísinn?',
    options: [
      {
        id: 'A',
        labelIs:
          'pH byrjar í um 11 og lækkar; jafngildispunktur er undir pH 7 (um 5,3); metýlrautt',
        isCorrect: true,
      },
      {
        id: 'B',
        labelIs: 'pH byrjar í um 11 og lækkar; jafngildispunktur er við pH 7; brómþýmólblátt',
        isCorrect: false,
        mistake:
          'Að halda að pH sé alltaf 7 í jafngildispunktinum. Hér er veik sýra (NH₄⁺) í flöskunni, svo pH er undir 7.',
      },
      {
        id: 'C',
        labelIs:
          'pH byrjar í um 11 og lækkar; jafngildispunktur er yfir pH 7 (um 8,7); fenólftalín',
        isCorrect: false,
        mistake:
          'Að víxla sýrunni og basanum. Jafngildispunkturinn er yfir pH 7 þegar veik sýra er títruð með sterkum basa.',
      },
      {
        id: 'D',
        labelIs: 'pH byrjar lágt og hækkar; jafngildispunktur er undir pH 7 (um 5,3); metýlrautt',
        isCorrect: false,
        mistake:
          'Að horfa á lausnina í búrettunni. Ferillinn sýnir pH í flöskunni og þar er basinn í byrjun.',
      },
    ],
    curveType: 'strong-weak',
    hints: {
      topic: 'Ferillinn sýnir pH í flöskunni, ekki í búrettunni. Hér er basinn í flöskunni.',
      strategy: 'Hvað er í flöskunni í upphafi og hvað er eftir í henni í jafngildispunktinum?',
      method:
        'Sýru er bætt í basa, svo pH lækkar. Í jafngildispunktinum er NH₄⁺ eftir, sem er veik sýra. Veldu svo litvísi sem skiptir um lit á bratta kaflanum.',
    },
    explanationIs:
      'Í upphafi er aðeins veikur basi í flöskunni, svo pH er um 11 og það lækkar þegar sýrunni er bætt við. Í jafngildispunktinum er allt NH₃ orðið að NH₄⁺, sem er veik sýra, svo pH er undir 7 (um 5,3). Metýlrautt (pH 4,4–6,2) skiptir um lit innan við 0,1 mL frá jafngildispunktinum; brómþýmólblátt og fenólftalín skipta um lit of snemma.',
  },
];
