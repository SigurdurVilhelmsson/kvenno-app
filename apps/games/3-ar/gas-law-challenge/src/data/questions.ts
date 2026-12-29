import { GasLawQuestion } from '../types';

/**
 * Complete bank of gas law questions
 * Based on Ideal Gas Law: PV = nRT where R = 0.08206 L·atm/(mol·K)
 */
export const questions: GasLawQuestion[] = [
  // ===== EASY LEVEL (10 Questions) =====
  {
    id: 1,
    emoji: '🎈',
    scenario_is:
      'Þú blæst upp blöðru fyrir afmælisveislu. Loftið í henni er 37 °C, eins og andardrátturinn. Hvert er rúmmál blöðrunnar?',
    difficulty: 'Auðvelt',
    gasLaw: 'ideal',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,0' },
      T: { value: 310, unit: 'K', celsius: 37 },
      n: { value: 0.15, unit: 'mól' },
    },
    find: 'V',
    answer: 3.8,
    tolerance: 0.08,
    hints: [
      'Finndu V (rúmmál). Einangraðu V í PV = nRT',
      'Notaðu: V = nRT/P. Breyttu hitastiginu fyrst í kelvin: K = °C + 273',
      'Settu inn: V = (0,15)(0,08206)(310)/(1,0)',
      'Reiknaðu: V = 3,816 L, sem er 3,8 L með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'V = 3,816 L ≈ 3,8 L',
      steps: [
        'Breyta hitastiginu í kelvin: T = 37 + 273 = 310 K',
        'Byrja á PV = nRT',
        'Einangra V: V = nRT/P',
        'Setja inn: V = (0,15 mól)(0,08206 L·atm/(mól·K))(310 K) / (1,0 atm)',
        'Reikna: V = 3,816 L',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (1,0 atm og 0,15 mól), svo svarið er V = 3,8 L',
      ],
    },
  },

  {
    id: 2,
    emoji: '🚴',
    scenario_is:
      'Loftið í hjólbarða reiðhjólsins þíns er mælt að morgni. Hversu mörg mól af lofti eru í honum?',
    difficulty: 'Auðvelt',
    gasLaw: 'ideal',
    given: {
      P: { value: 2.5, unit: 'atm' },
      V: { value: 2.0, unit: 'L', label: '2,0' },
      T: { value: 288, unit: 'K' },
    },
    find: 'n',
    answer: 0.21,
    tolerance: 0.004,
    hints: [
      'Finndu n (mólfjölda). Einangraðu n í PV = nRT',
      'Notaðu: n = PV/(RT)',
      'Settu inn: n = (2,5)(2,0)/[(0,08206)(288)]',
      'Reiknaðu: n = 0,2116 mól, sem er 0,21 mól með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'n = 0,2116 mól ≈ 0,21 mól',
      steps: [
        'Byrja á PV = nRT',
        'Einangra n: n = PV/(RT)',
        'Setja inn: n = (2,5 atm)(2,0 L) / [(0,08206 L·atm/(mól·K))(288 K)]',
        'Reikna: n = 0,2116 mól',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (2,5 atm og 2,0 L), svo svarið er n = 0,21 mól',
      ],
    },
  },

  {
    id: 3,
    emoji: '🥤',
    scenario_is:
      'Tóm gosflaska er fyllt af koldíoxíði og tappinn skrúfaður á. Hver er þrýstingurinn í flöskunni?',
    difficulty: 'Auðvelt',
    gasLaw: 'ideal',
    given: {
      V: { value: 2.0, unit: 'L', label: '2,0' },
      T: { value: 298, unit: 'K' },
      n: { value: 0.3, unit: 'mól', label: '0,30' },
    },
    find: 'P',
    answer: 3.7,
    tolerance: 0.07,
    hints: [
      'Finndu P (þrýsting). Einangraðu P í PV = nRT',
      'Notaðu: P = nRT/V',
      'Settu inn: P = (0,30)(0,08206)(298)/(2,0)',
      'Reiknaðu: P = 3,668 atm, sem er 3,7 atm með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'P = 3,668 atm ≈ 3,7 atm',
      steps: [
        'Byrja á PV = nRT',
        'Einangra P: P = nRT/V',
        'Setja inn: P = (0,30 mól)(0,08206 L·atm/(mól·K))(298 K) / (2,0 L)',
        'Reikna: P = 3,668 atm',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (2,0 L og 0,30 mól), svo svarið er P = 3,7 atm',
      ],
    },
  },

  {
    id: 4,
    emoji: '🧪',
    scenario_is: 'Gassýni er geymt í lokuðu íláti í efnafræðistofunni. Hvert er hitastig gassins?',
    difficulty: 'Auðvelt',
    gasLaw: 'ideal',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,00' },
      V: { value: 5.0, unit: 'L', label: '5,00' },
      n: { value: 0.2, unit: 'mól', label: '0,200' },
    },
    find: 'T',
    answer: 305,
    tolerance: 6,
    hints: [
      'Finndu T (hitastig). Einangraðu T í PV = nRT',
      'Notaðu: T = PV/(nR)',
      'Settu inn: T = (1,00)(5,00)/[(0,200)(0,08206)]',
      'Reiknaðu: T = 305 K',
    ],
    solution: {
      calculation: 'T = 305 K',
      steps: [
        'Byrja á PV = nRT',
        'Einangra T: T = PV/(nR)',
        'Setja inn: T = (1,00 atm)(5,00 L) / [(0,200 mól)(0,08206 L·atm/(mól·K))]',
        'Reikna: T = 305 K',
      ],
    },
  },

  // ===== MEDIUM LEVEL (6 Questions) =====
  {
    id: 5,
    emoji: '🤿',
    scenario_is:
      'Kafari fyllir poka af lofti á 10 m dýpi, þar sem þrýstingurinn er 2,00 atm. Hversu mörg mól af lofti eru í pokanum?',
    difficulty: 'Miðlungs',
    gasLaw: 'ideal',
    given: {
      P: { value: 2.0, unit: 'atm', label: '2,00' },
      V: { value: 12.0, unit: 'L', label: '12,0' },
      T: { value: 283, unit: 'K' },
    },
    find: 'n',
    answer: 1.03,
    tolerance: 0.02,
    hints: [
      'Finndu n (mólfjölda). Einangraðu n í PV = nRT',
      'Notaðu: n = PV/(RT)',
      'Settu inn: n = (2,00)(12,0)/[(0,08206)(283)]',
      'Reiknaðu: n = 1,03 mól',
    ],
    solution: {
      calculation: 'n = 1,03 mól',
      steps: [
        'Byrja á PV = nRT',
        'Einangra n: n = PV/(RT)',
        'Setja inn: n = (2,00 atm)(12,0 L) / [(0,08206 L·atm/(mól·K))(283 K)]',
        'Reikna: n = 1,03 mól',
      ],
    },
  },

  {
    id: 6,
    emoji: '🎈',
    scenario_is:
      'Loftið í loftbelg er hitað í 127 °C við 1,0 atm. Hvert er rúmmál 150 móla af lofti við þann hita?',
    difficulty: 'Miðlungs',
    gasLaw: 'ideal',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,0' },
      T: { value: 400, unit: 'K', celsius: 127 },
      n: { value: 150, unit: 'mól' },
    },
    find: 'V',
    answer: 4900,
    tolerance: 98,
    hints: [
      'Finndu V (rúmmál). Einangraðu V í PV = nRT',
      'Notaðu: V = nRT/P. Breyttu hitastiginu fyrst í kelvin: K = °C + 273',
      'Settu inn: V = (150)(0,08206)(400)/(1,0)',
      'Reiknaðu: V = 4924 L, sem er 4900 L með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'V = 4924 L ≈ 4900 L',
      steps: [
        'Breyta hitastiginu í kelvin: T = 127 + 273 = 400 K',
        'Byrja á PV = nRT',
        'Einangra V: V = nRT/P',
        'Setja inn: V = (150 mól)(0,08206 L·atm/(mól·K))(400 K) / (1,0 atm)',
        'Reikna: V = 4924 L',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (1,0 atm), svo svarið er V = 4900 L, eða 4,9 × 10³ L (um 4,9 m³)',
      ],
    },
  },

  // ===== HARD LEVEL (4 Questions) =====
  {
    id: 7,
    emoji: '🏭',
    scenario_is: 'Gaskútur í verksmiðju er undir miklum þrýstingi. Hver er þrýstingurinn í kútnum?',
    difficulty: 'Erfitt',
    gasLaw: 'ideal',
    given: {
      V: { value: 50.0, unit: 'L', label: '50,0' },
      T: { value: 298, unit: 'K' },
      n: { value: 82.0, unit: 'mól', label: '82,0' },
    },
    find: 'P',
    answer: 40.1,
    tolerance: 0.8,
    hints: [
      'Finndu P (þrýsting). Einangraðu P í PV = nRT',
      'Notaðu: P = nRT/V',
      'Settu inn: P = (82,0)(0,08206)(298)/(50,0)',
      'Reiknaðu: P = 40,1 atm',
    ],
    solution: {
      calculation: 'P = 40,1 atm',
      steps: [
        'Byrja á PV = nRT',
        'Einangra P: P = nRT/V',
        'Setja inn: P = (82,0 mól)(0,08206 L·atm/(mól·K))(298 K) / (50,0 L)',
        'Reikna: P = 40,1 atm, um 40 sinnum meira en þrýstingur andrúmsloftsins',
      ],
    },
  },

  {
    id: 8,
    emoji: '🤿',
    scenario_is:
      'Lítill kafarakútur liggur úti á bryggju í frosti. Í honum er þrýstingurinn 11,0 atm. Hvert er hitastig loftsins í kútnum?',
    difficulty: 'Erfitt',
    gasLaw: 'ideal',
    given: {
      P: { value: 11.0, unit: 'atm', label: '11,0' },
      V: { value: 3.0, unit: 'L', label: '3,00' },
      n: { value: 1.5, unit: 'mól', label: '1,50' },
    },
    find: 'T',
    answer: 268,
    tolerance: 5,
    hints: [
      'Finndu T (hitastig). Einangraðu T í PV = nRT',
      'Notaðu: T = PV/(nR)',
      'Settu inn: T = (11,0)(3,00)/[(1,50)(0,08206)]',
      'Reiknaðu: T = 268 K',
    ],
    solution: {
      calculation: 'T = 268 K',
      steps: [
        'Byrja á PV = nRT',
        'Einangra T: T = PV/(nR)',
        'Setja inn: T = (11,0 atm)(3,00 L) / [(1,50 mól)(0,08206 L·atm/(mól·K))]',
        'Reikna: T = 268 K (um −5 °C)',
      ],
    },
  },

  // ===== ATMOSPHERIC APPLICATIONS =====
  {
    id: 9,
    emoji: '🏔️',
    scenario_is:
      'Á toppi Everest (8849 m) er loftþrýstingur aðeins 0,33 atm og hitinn um −30 °C. Hversu mörg mól eru í 5,0 L af útiloftinu?',
    difficulty: 'Miðlungs',
    gasLaw: 'ideal',
    given: {
      P: { value: 0.33, unit: 'atm' },
      V: { value: 5.0, unit: 'L', label: '5,0' },
      T: { value: 243, unit: 'K', celsius: -30 },
    },
    find: 'n',
    answer: 0.083,
    tolerance: 0.002,
    hints: [
      'Finndu n (mólfjölda). Einangraðu n í PV = nRT',
      'Notaðu: n = PV/(RT). Breyttu hitastiginu fyrst í kelvin: K = °C + 273',
      'Settu inn: n = (0,33)(5,0)/[(0,08206)(243)]',
      'Reiknaðu: n = 0,08275 mól, sem er 0,083 mól með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'n = 0,08275 mól ≈ 0,083 mól',
      steps: [
        'Breyta hitastiginu í kelvin: T = −30 + 273 = 243 K',
        'Byrja á PV = nRT',
        'Einangra n: n = PV/(RT)',
        'Setja inn: n = (0,33 atm)(5,0 L) / [(0,08206 L·atm/(mól·K))(243 K)]',
        'Reikna: n = 0,08275 mól',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (0,33 atm og 5,0 L), svo svarið er n = 0,083 mól. Það er um 40 % af því sem væri í 5,0 L við sjávarmál.',
      ],
    },
  },

  {
    id: 10,
    emoji: '✈️',
    scenario_is:
      'Farþegaflugvél flýgur í 10 km hæð. Úti er þrýstingurinn 0,26 atm og hitastigið −50 °C. Hvert er rúmmál 0,50 móla af útiloftinu?',
    difficulty: 'Miðlungs',
    gasLaw: 'ideal',
    given: {
      P: { value: 0.26, unit: 'atm' },
      T: { value: 223, unit: 'K', celsius: -50 },
      n: { value: 0.5, unit: 'mól', label: '0,50' },
    },
    find: 'V',
    answer: 35,
    tolerance: 0.7,
    hints: [
      'Finndu V (rúmmál). Einangraðu V í PV = nRT',
      'Notaðu: V = nRT/P. Breyttu hitastiginu fyrst í kelvin: K = °C + 273',
      'Settu inn: V = (0,50)(0,08206)(223)/(0,26)',
      'Reiknaðu: V = 35,19 L, sem er 35 L með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'V = 35,19 L ≈ 35 L',
      steps: [
        'Breyta hitastiginu í kelvin: T = −50 + 273 = 223 K',
        'Byrja á PV = nRT',
        'Einangra V: V = nRT/P',
        'Setja inn: V = (0,50 mól)(0,08206 L·atm/(mól·K))(223 K) / (0,26 atm)',
        'Reikna: V = 35,19 L',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir (0,26 atm og 0,50 mól), svo svarið er V = 35 L. Við 1,0 atm og 15 °C tækju sömu 0,50 mól um 12 L.',
      ],
    },
  },

  {
    id: 11,
    emoji: '🌧️',
    scenario_is:
      'Lægð gengur yfir landið. Í 25,0 L af útiloftinu er 1,00 mól af lofti. Hver er loftþrýstingurinn?',
    difficulty: 'Miðlungs',
    gasLaw: 'ideal',
    given: {
      V: { value: 25.0, unit: 'L', label: '25,0' },
      T: { value: 288, unit: 'K' },
      n: { value: 1.0, unit: 'mól', label: '1,00' },
    },
    find: 'P',
    answer: 0.945,
    tolerance: 0.019,
    hints: [
      'Finndu P (þrýsting). Einangraðu P í PV = nRT',
      'Notaðu: P = nRT/V',
      'Settu inn: P = (1,00)(0,08206)(288)/(25,0)',
      'Reiknaðu: P = 0,945 atm',
    ],
    solution: {
      calculation: 'P = 0,945 atm',
      steps: [
        'Byrja á PV = nRT',
        'Einangra P: P = nRT/V',
        'Setja inn: P = (1,00 mól)(0,08206 L·atm/(mól·K))(288 K) / (25,0 L)',
        'Reikna: P = 0,945 atm, aðeins lægri en 1 atm eins og við er að búast í lægð',
      ],
    },
  },

  {
    id: 12,
    emoji: '🚀',
    scenario_is:
      'Fyrir geimgöngu var þrýstingurinn í geimskutlu lækkaður í 0,700 atm, líkt og í 3000 m hæð á jörðu. Hve mörg mól voru þá í 50,0 L af loftinu?',
    difficulty: 'Erfitt',
    gasLaw: 'ideal',
    given: {
      P: { value: 0.7, unit: 'atm', label: '0,700' },
      V: { value: 50.0, unit: 'L', label: '50,0' },
      T: { value: 295, unit: 'K' },
    },
    find: 'n',
    answer: 1.45,
    tolerance: 0.03,
    hints: [
      'Finndu n (mólfjölda). Einangraðu n í PV = nRT',
      'Notaðu: n = PV/(RT)',
      'Settu inn: n = (0,700)(50,0)/[(0,08206)(295)]',
      'Reiknaðu: n = 1,45 mól',
    ],
    solution: {
      calculation: 'n = 1,45 mól',
      steps: [
        'Byrja á PV = nRT',
        'Einangra n: n = PV/(RT)',
        'Setja inn: n = (0,700 atm)(50,0 L) / [(0,08206 L·atm/(mól·K))(295 K)]',
        'Reikna: n = 1,45 mól',
      ],
    },
  },

  {
    id: 13,
    emoji: '🎿',
    scenario_is:
      'Á skíðasvæði í 2500 m hæð er loftþrýstingurinn 0,740 atm. Í 10,0 L af útiloftinu eru 0,350 mól. Hvert er hitastigið á svæðinu?',
    difficulty: 'Erfitt',
    gasLaw: 'ideal',
    given: {
      P: { value: 0.74, unit: 'atm', label: '0,740' },
      V: { value: 10.0, unit: 'L', label: '10,0' },
      n: { value: 0.35, unit: 'mól', label: '0,350' },
    },
    find: 'T',
    answer: 258,
    tolerance: 5,
    hints: [
      'Finndu T (hitastig). Einangraðu T í PV = nRT',
      'Notaðu: T = PV/(nR)',
      'Settu inn: T = (0,740)(10,0)/[(0,350)(0,08206)]',
      'Reiknaðu: T = 258 K (um −15 °C)',
    ],
    solution: {
      calculation: 'T = 258 K',
      steps: [
        'Byrja á PV = nRT',
        'Einangra T: T = PV/(nR)',
        'Setja inn: T = (0,740 atm)(10,0 L) / [(0,350 mól)(0,08206 L·atm/(mól·K))]',
        'Reikna: T = 258 K',
        'Breyta í °C: 258 − 273 = −15 °C',
      ],
    },
  },

  // ===== BOYLE'S LAW (P₁V₁ = P₂V₂) =====
  {
    id: 14,
    emoji: '💉',
    scenario_is:
      'Sprauta í efnafræðistofu inniheldur 10,0 mL af gasi við 1,0 atm. Þú ýtir á stimpilinn þar til þrýstingurinn er 2,5 atm, en hitastigið breytist ekki. Hvert er nýja rúmmálið?',
    difficulty: 'Auðvelt',
    gasLaw: 'boyles',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,0' },
      V: { value: 10.0, unit: 'mL', label: '10,0' },
    },
    second: { P: { value: 2.5, unit: 'atm' } },
    find: 'V',
    answer: 4.0,
    tolerance: 0.08,
    hints: [
      'Lögmál Boyles: P₁V₁ = P₂V₂ (T og n eru föst)',
      'V₂ = P₁V₁ / P₂',
      'V₂ = (1,0 atm)(10,0 mL) / (2,5 atm)',
      'V₂ = 4,0 mL',
    ],
    solution: {
      calculation: 'V₂ = 4,0 mL',
      steps: [
        'Lögmál Boyles: P₁V₁ = P₂V₂ (T og n eru föst)',
        'Einangra V₂: V₂ = P₁V₁ / P₂',
        'Setja inn: V₂ = (1,0 atm)(10,0 mL) / (2,5 atm)',
        'Einingarnar: atm·mL/atm = mL (atm styttist út)',
        'V₂ = 4,0 mL',
      ],
    },
  },

  {
    id: 15,
    emoji: '🛥️',
    scenario_is:
      'Blaðra með 6,0 L af lofti er bundin utan á kafbát við yfirborð sjávar, þar sem þrýstingurinn er 1,0 atm. Kafbáturinn kafar og blaðran minnkar í 2,0 L, en hitastigið breytist ekki. Hver er þrýstingurinn á því dýpi?',
    difficulty: 'Miðlungs',
    gasLaw: 'boyles',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,0' },
      V: { value: 6.0, unit: 'L', label: '6,0' },
    },
    second: { V: { value: 2.0, unit: 'L', label: '2,0' } },
    find: 'P',
    answer: 3.0,
    tolerance: 0.06,
    hints: [
      'Lögmál Boyles gildir: P₁V₁ = P₂V₂',
      'P₂ = P₁V₁ / V₂ þar sem V₂ = 2,0 L',
      'P₂ = (1,0)(6,0) / 2,0',
      'P₂ = 3,0 atm',
    ],
    solution: {
      calculation: 'P₂ = 3,0 atm',
      steps: [
        'Lögmál Boyles: P₁V₁ = P₂V₂',
        'Einangra P₂: P₂ = P₁V₁ / V₂',
        'V₂ = 2,0 L (gefið í verkefninu)',
        'Setja inn: P₂ = (1,0 atm)(6,0 L) / (2,0 L)',
        'Einingarnar: atm·L/L = atm (L styttist út)',
        'P₂ = 3,0 atm',
      ],
    },
  },

  // ===== CHARLES'S LAW (V₁/T₁ = V₂/T₂) =====
  {
    id: 16,
    emoji: '🧪',
    scenario_is:
      'Gas í strokki með lausum stimpli hefur rúmmálið 3,0 L við 27 °C. Það er hitað í 177 °C við fastan þrýsting. Hvert er nýja rúmmálið?',
    difficulty: 'Auðvelt',
    gasLaw: 'charles',
    given: {
      V: { value: 3.0, unit: 'L', label: '3,0' },
      T: { value: 300, unit: 'K', celsius: 27 },
    },
    second: { T: { value: 450, unit: 'K', celsius: 177 } },
    find: 'V',
    answer: 4.5,
    tolerance: 0.09,
    hints: [
      'Lögmál Charles: V₁/T₁ = V₂/T₂ (P og n eru föst)',
      'V₂ = V₁ × T₂/T₁. Hitastigin þurfa að vera í kelvinum: K = °C + 273',
      'V₂ = 3,0 × 450/300',
      'V₂ = 4,5 L',
    ],
    solution: {
      calculation: 'V₂ = 4,5 L',
      steps: [
        'Breyta hitastigunum í kelvin: T₁ = 27 + 273 = 300 K og T₂ = 177 + 273 = 450 K',
        'Lögmál Charles: V₁/T₁ = V₂/T₂ (P og n eru föst)',
        'Einangra V₂: V₂ = V₁ × T₂/T₁',
        'Setja inn: V₂ = (3,0 L)(450 K) / (300 K)',
        'Einingarnar: L·K/K = L (K styttist út)',
        'V₂ = 4,5 L',
      ],
    },
  },

  {
    id: 17,
    emoji: '🎈',
    scenario_is:
      'Blaðra hefur rúmmál 8,00 L við 293 K (20 °C). Hún gleymist í bíl á sólríkum degi og rúmmálið verður 8,80 L við fastan þrýsting. Hvert er nýja hitastigið?',
    difficulty: 'Miðlungs',
    gasLaw: 'charles',
    given: {
      V: { value: 8.0, unit: 'L', label: '8,00' },
      T: { value: 293, unit: 'K' },
    },
    second: { V: { value: 8.8, unit: 'L', label: '8,80' } },
    find: 'T',
    answer: 322,
    tolerance: 6.4,
    hints: [
      'Lögmál Charles: V₁/T₁ = V₂/T₂',
      'T₂ = T₁ × V₂/V₁ þar sem V₂ = 8,80 L',
      'T₂ = 293 × 8,80/8,00',
      'T₂ = 322,3 K, sem er 322 K með þremur markverðum stöfum (um 49 °C)',
    ],
    solution: {
      calculation: 'T₂ = 322,3 K ≈ 322 K',
      steps: [
        'Lögmál Charles: V₁/T₁ = V₂/T₂',
        'Einangra T₂: T₂ = T₁ × V₂/V₁',
        'V₂ = 8,80 L (gefið í verkefninu)',
        'Setja inn: T₂ = (293 K)(8,80 L) / (8,00 L)',
        'Einingarnar: K·L/L = K (L styttist út)',
        'T₂ = 322,3 K',
        'Gögnin hafa þrjá markverða stafi, svo svarið er T₂ = 322 K (um 49 °C, heitur bíll!)',
      ],
    },
  },

  // ===== GAY-LUSSAC'S LAW (P₁/T₁ = P₂/T₂) =====
  {
    id: 18,
    emoji: '🔥',
    scenario_is:
      'Þrýstingurinn í lokuðu þrýstihylki í efnafræðistofu er 2,0 atm við 27 °C. Hylkið er hitað í 177 °C. Rúmmálið er fast. Hver er nýi þrýstingurinn?',
    difficulty: 'Auðvelt',
    gasLaw: 'gay-lussac',
    given: {
      P: { value: 2.0, unit: 'atm', label: '2,0' },
      T: { value: 300, unit: 'K', celsius: 27 },
    },
    second: { T: { value: 450, unit: 'K', celsius: 177 } },
    find: 'P',
    answer: 3.0,
    tolerance: 0.06,
    hints: [
      'Lögmál Gay-Lussacs: P₁/T₁ = P₂/T₂ (V og n eru föst)',
      'P₂ = P₁ × T₂/T₁. Hitastigin þurfa að vera í kelvinum: K = °C + 273',
      'P₂ = 2,0 × 450/300',
      'P₂ = 3,0 atm',
    ],
    solution: {
      calculation: 'P₂ = 3,0 atm',
      steps: [
        'Breyta hitastigunum í kelvin: T₁ = 27 + 273 = 300 K og T₂ = 177 + 273 = 450 K',
        'Lögmál Gay-Lussacs: P₁/T₁ = P₂/T₂ (V og n eru föst)',
        'Einangra P₂: P₂ = P₁ × T₂/T₁',
        'Setja inn: P₂ = (2,0 atm)(450 K) / (300 K)',
        'Einingarnar: atm·K/K = atm (K styttist út)',
        'P₂ = 3,0 atm',
      ],
    },
  },

  {
    id: 19,
    emoji: '🚙',
    scenario_is:
      'Heildarþrýstingur loftsins í dekki er 2,20 atm við 288 K (15 °C). Eftir akstur á sólríkum degi er hann 2,50 atm. Rúmmálið er fast. Hvert er nýja hitastigið? (Dekkjamælir sýnir yfirþrýsting, um 1 atm minna en heildarþrýstinginn og lögmálið gildir aðeins um heildarþrýsting.)',
    difficulty: 'Miðlungs',
    gasLaw: 'gay-lussac',
    given: {
      P: { value: 2.2, unit: 'atm', label: '2,20' },
      T: { value: 288, unit: 'K' },
    },
    second: { P: { value: 2.5, unit: 'atm', label: '2,50' } },
    find: 'T',
    answer: 327,
    tolerance: 6.5,
    hints: [
      'Lögmál Gay-Lussacs: P₁/T₁ = P₂/T₂',
      'T₂ = T₁ × P₂/P₁ þar sem P₂ = 2,50 atm',
      'T₂ = 288 × 2,50/2,20',
      'T₂ = 327,3 K, sem er 327 K með þremur markverðum stöfum (um 54 °C)',
    ],
    solution: {
      calculation: 'T₂ = 327,3 K ≈ 327 K',
      steps: [
        'Lögmál Gay-Lussacs: P₁/T₁ = P₂/T₂',
        'Einangra T₂: T₂ = T₁ × P₂/P₁',
        'P₂ = 2,50 atm (gefið í verkefninu)',
        'Setja inn: T₂ = (288 K)(2,50 atm) / (2,20 atm)',
        'Einingarnar: K·atm/atm = K (atm styttist út)',
        'T₂ = 327,3 K',
        'Gögnin hafa þrjá markverða stafi, svo svarið er T₂ = 327 K (um 54 °C, heitt dekk!)',
      ],
    },
  },

  // ===== COMBINED GAS LAW (P₁V₁/T₁ = P₂V₂/T₂) =====
  {
    id: 20,
    emoji: '🎈',
    scenario_is:
      'Veðurbelgur er fylltur við jörðu: P₁ = 1,0 atm, V₁ = 5,0 L og t₁ = 20 °C. Hann stígur þangað sem P₂ = 0,50 atm og t₂ = −20 °C. Hvert er nýja rúmmálið?',
    difficulty: 'Miðlungs',
    gasLaw: 'combined',
    given: {
      P: { value: 1.0, unit: 'atm', label: '1,0' },
      V: { value: 5.0, unit: 'L', label: '5,0' },
      T: { value: 293, unit: 'K', celsius: 20 },
    },
    second: {
      P: { value: 0.5, unit: 'atm', label: '0,50' },
      T: { value: 253, unit: 'K', celsius: -20 },
    },
    find: 'V',
    answer: 8.6,
    tolerance: 0.17,
    hints: [
      'Sameinaða gaslögmálið: P₁V₁/T₁ = P₂V₂/T₂ (n er fast)',
      'V₂ = V₁ × (P₁/P₂) × (T₂/T₁). Hitastigin þurfa að vera í kelvinum: K = °C + 273',
      'V₂ = 5,0 × (1,0/0,50) × (253/293)',
      'V₂ = 5,0 × 2,0 × 0,8635 = 8,635 L, sem er 8,6 L með tveimur markverðum stöfum',
    ],
    solution: {
      calculation: 'V₂ = 8,635 L ≈ 8,6 L',
      steps: [
        'Breyta hitastigunum í kelvin: T₁ = 20 + 273 = 293 K og T₂ = −20 + 273 = 253 K',
        'Sameinaða gaslögmálið: P₁V₁/T₁ = P₂V₂/T₂',
        'Einangra V₂: V₂ = V₁ × (P₁/P₂) × (T₂/T₁)',
        'Setja inn: V₂ = (5,0 L)(1,0 atm / 0,50 atm)(253 K / 293 K)',
        'Einingarnar: L × (atm/atm) × (K/K) = L (atm og K styttast út)',
        'V₂ = 5,0 × 2,0 × 0,8635 = 8,635 L',
        'Minnsti fjöldi markverðra stafa í gögnunum er tveir, svo svarið er V₂ = 8,6 L',
      ],
    },
  },

  {
    id: 21,
    emoji: '🏭',
    scenario_is:
      'Gas í lokuðu íláti í verksmiðju: P₁ = 3,0 atm, V₁ = 10,0 L og t₁ = 27 °C. Því er þjappað þar til P₂ = 6,0 atm og V₂ = 6,0 L. Hvert er nýja hitastigið í kelvinum?',
    difficulty: 'Erfitt',
    gasLaw: 'combined',
    given: {
      P: { value: 3.0, unit: 'atm', label: '3,0' },
      V: { value: 10.0, unit: 'L', label: '10,0' },
      T: { value: 300, unit: 'K', celsius: 27 },
    },
    second: {
      P: { value: 6.0, unit: 'atm', label: '6,0' },
      V: { value: 6.0, unit: 'L', label: '6,0' },
    },
    find: 'T',
    answer: 360,
    tolerance: 7,
    hints: [
      'Sameinaða gaslögmálið: P₁V₁/T₁ = P₂V₂/T₂',
      'T₂ = T₁ × (P₂/P₁) × (V₂/V₁). T₁ þarf að vera í kelvinum: K = °C + 273',
      'T₂ = 300 × (6,0/3,0) × (6,0/10,0)',
      'T₂ = 300 × 2,0 × 0,60 = 360 K',
    ],
    solution: {
      calculation: 'T₂ = 360 K',
      steps: [
        'Breyta hitastiginu í kelvin: T₁ = 27 + 273 = 300 K',
        'Sameinaða gaslögmálið: P₁V₁/T₁ = P₂V₂/T₂',
        'Einangra T₂: T₂ = T₁ × (P₂/P₁) × (V₂/V₁)',
        'P₂ = 6,0 atm og V₂ = 6,0 L (gefin í verkefninu)',
        'Setja inn: T₂ = (300 K)(6,0 atm / 3,0 atm)(6,0 L / 10,0 L)',
        'Einingarnar: K × (atm/atm) × (L/L) = K (atm og L styttast út)',
        'T₂ = 300 × 2,0 × 0,60 = 360 K (um 87 °C)',
      ],
    },
  },

  // ===== AVOGADRO'S LAW (V₁/n₁ = V₂/n₂) =====
  {
    id: 22,
    emoji: '🎈',
    scenario_is:
      'Blaðra inniheldur 2,0 L af lofti, alls 0,10 mól. Þú blæst meira lofti í hana þar til mólfjöldinn er 0,30 mól. Þrýstingur og hitastig eru föst. Hvert er nýja rúmmálið?',
    difficulty: 'Auðvelt',
    gasLaw: 'avogadro',
    given: {
      V: { value: 2.0, unit: 'L', label: '2,0' },
      n: { value: 0.1, unit: 'mól', label: '0,10' },
    },
    second: { n: { value: 0.3, unit: 'mól', label: '0,30' } },
    find: 'V',
    answer: 6.0,
    tolerance: 0.12,
    hints: [
      'Lögmál Avogadros: V₁/n₁ = V₂/n₂ (P og T eru föst)',
      'V₂ = V₁ × n₂/n₁ þar sem n₂ = 0,30 mól',
      'V₂ = 2,0 × 0,30/0,10',
      'V₂ = 6,0 L',
    ],
    solution: {
      calculation: 'V₂ = 6,0 L',
      steps: [
        'Lögmál Avogadros: V₁/n₁ = V₂/n₂ (P og T eru föst)',
        'Einangra V₂: V₂ = V₁ × n₂/n₁',
        'n₂ = 0,30 mól (gefið í verkefninu)',
        'Setja inn: V₂ = (2,0 L)(0,30 mól) / (0,10 mól)',
        'Einingarnar: L·mól/mól = L (mól styttist út)',
        'V₂ = 6,0 L (þrisvar sinnum fleiri mól taka þrisvar sinnum meira rúmmál)',
      ],
    },
  },

  {
    id: 23,
    emoji: '⚗️',
    scenario_is:
      'Í strokki með lausum stimpli eru 0,20 mól af gasi og rúmmálið er 5,0 L. Gasi er bætt við þar til rúmmálið er 12,5 L, við fastan þrýsting og fast hitastig. Hversu mörg mól eru þá í strokknum?',
    difficulty: 'Miðlungs',
    gasLaw: 'avogadro',
    given: {
      V: { value: 5.0, unit: 'L', label: '5,0' },
      n: { value: 0.2, unit: 'mól', label: '0,20' },
    },
    second: { V: { value: 12.5, unit: 'L' } },
    find: 'n',
    answer: 0.5,
    tolerance: 0.01,
    hints: [
      'Lögmál Avogadros: V₁/n₁ = V₂/n₂',
      'n₂ = n₁ × V₂/V₁ þar sem V₂ = 12,5 L',
      'n₂ = 0,20 × 12,5/5,0',
      'n₂ = 0,50 mól',
    ],
    solution: {
      calculation: 'n₂ = 0,50 mól',
      steps: [
        'Lögmál Avogadros: V₁/n₁ = V₂/n₂',
        'Einangra n₂: n₂ = n₁ × V₂/V₁',
        'V₂ = 12,5 L (gefið í verkefninu)',
        'Setja inn: n₂ = (0,20 mól)(12,5 L) / (5,0 L)',
        'Einingarnar: mól·L/L = mól (L styttist út)',
        'n₂ = 0,50 mól (rúmmálið er 2,5 sinnum meira, svo mólin eru 2,5 sinnum fleiri)',
      ],
    },
  },
];

/**
 * Get questions filtered by difficulty
 */
export function getQuestionsByDifficulty(difficulty: string): GasLawQuestion[] {
  return questions.filter((q) => q.difficulty === difficulty);
}

/**
 * Get a random question
 */
export function getRandomQuestion(): GasLawQuestion {
  return questions[Math.floor(Math.random() * questions.length)];
}

/**
 * Gas-law curriculum level (introduced in iter 5 P3 restructure).
 *
 * Level 1: Ideal gas law only — students learn PV=nRT as the central relationship.
 * Level 2: Boyle/Charles/Gay-Lussac — simplifications of the ideal law when one or more
 *          variables are held constant.
 * Level 3: Combined gas law + Avogadro — recognising that conservation of moles / constant
 *          conditions turn PV=nRT into the combined form, and that equal volumes of any gas
 *          at the same T and P contain equal moles.
 */
export type Level = 1 | 2 | 3;

const LEVEL_LAWS: Record<Level, GasLawQuestion['gasLaw'][]> = {
  1: ['ideal'],
  2: ['boyles', 'charles', 'gay-lussac'],
  3: ['combined', 'avogadro'],
};

/**
 * Return all questions for a given curriculum level.
 */
export function getQuestionsForLevel(level: Level): GasLawQuestion[] {
  const laws = LEVEL_LAWS[level];
  return questions.filter((q) => laws.includes(q.gasLaw));
}

/**
 * Return a random question filtered to the given level.
 */
export function getRandomQuestionForLevel(level: Level): GasLawQuestion {
  const pool = getQuestionsForLevel(level);
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * A practice round for a level: every question of the level once, in a random order.
 *
 * A round has an end, so it can report `N af M rétt` (mobile-pass decision 1 (b)); drawing
 * at random with replacement had none, and repeated questions inside one sitting. The
 * shuffle runs forward, so a `Math.random` pinned to 0 leaves the level's own order.
 */
export function getPracticeDeck(level: Level): GasLawQuestion[] {
  const deck = [...getQuestionsForLevel(level)];
  for (let i = 0; i < deck.length - 1; i++) {
    const j = i + Math.floor(Math.random() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Get question by ID
 */
export function getQuestionById(id: number): GasLawQuestion | undefined {
  return questions.find((q) => q.id === id);
}
