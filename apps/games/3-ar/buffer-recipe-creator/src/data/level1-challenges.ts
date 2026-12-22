// Stig 1: six targets reached by adding and removing molecules. No calculation
// and no check: the page says how the pH lies against the target.

export interface Level1Challenge {
  id: number;
  system: string;
  acidFormula: string;
  baseFormula: string;
  acidName: string;
  baseName: string;
  acidNameEn?: string;
  baseNameEn?: string;
  acidNamePl?: string;
  baseNamePl?: string;
  pKa: number;
  targetPH: number;
  targetRatioMin: number; // [Base]/[Acid] minimum
  targetRatioMax: number; // [Base]/[Acid] maximum
  context: string;
  contextEn?: string;
  contextPl?: string;
  /** What reaching the target shows, printed where "Áfram" stands. */
  explanation: string;
  explanationEn?: string;
  explanationPl?: string;
}

export const LEVEL1_CHALLENGES: Level1Challenge[] = [
  {
    id: 1,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    acidNameEn: 'Acetic acid',
    baseNameEn: 'Acetate ion',
    acidNamePl: 'Kwas octowy',
    baseNamePl: 'Jon octanowy',
    pKa: 4.74,
    targetPH: 4.74,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Þú þarft að búa til stuðpúða við pH 4,74 fyrir rannsóknarstofu.',
    contextEn: 'You need to prepare a buffer at pH 4.74 for the laboratory.',
    contextPl: 'Musisz przygotować bufor o pH 4,74 do laboratorium.',
    explanation:
      'Þegar jafnt er af sýru og basa (1:1), þá er pH nákvæmlega jafnt pKa. Þetta er miðpunktur stuðpúðans!',
    explanationEn:
      'When acid and base are in equilibrium (1:1), the pH is exactly equal to pKa. This is the midpoint of the buffer!',
    explanationPl:
      'Gdy kwas i zasada są w równowadze (1:1), pH jest dokładnie równe pKa. To jest punkt środkowy buforu!',
  },
  {
    id: 2,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    acidNameEn: 'Acetic acid',
    baseNameEn: 'Acetate ion',
    acidNamePl: 'Kwas octowy',
    baseNamePl: 'Jon octanowy',
    pKa: 4.74,
    targetPH: 5.0,
    targetRatioMin: 1.6,
    targetRatioMax: 2.0,
    context: 'Þú þarft basískari stuðpúða, pH 5,0',
    contextEn: 'You need a more basic buffer, pH 5.0',
    contextPl: 'Potrzebujesz bardziej zasadowego buforu, pH 5,0',
    explanation:
      'Til að hækka pH yfir pKa þarf meira af basa. Hlutfallið [Basi]/[Sýra] > 1 gefur hærra pH.',
    explanationEn:
      'To raise pH above pKa you need more base. The ratio [Base]/[Acid] > 1 gives a higher pH.',
    explanationPl:
      'Aby podnieść pH powyżej pKa, potrzebujesz więcej zasady. Proporcja [Zasada]/[Kwas] > 1 daje wyższe pH.',
  },
  {
    id: 3,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    acidNameEn: 'Acetic acid',
    baseNameEn: 'Acetate ion',
    acidNamePl: 'Kwas octowy',
    baseNamePl: 'Jon octanowy',
    pKa: 4.74,
    targetPH: 4.5,
    targetRatioMin: 0.5,
    targetRatioMax: 0.65,
    context: 'Þú þarft súrari stuðpúða, pH 4,5',
    contextEn: 'You need a more acidic buffer, pH 4.5',
    contextPl: 'Potrzebujesz bardziej kwaśnego buforu, pH 4,5',
    explanation:
      'Til að lækka pH undir pKa þarf meira af sýru. Hlutfallið [Basi]/[Sýra] < 1 gefur lægra pH.',
    explanationEn:
      'To lower pH below pKa you need more acid. The ratio [Base]/[Acid] < 1 gives a lower pH.',
    explanationPl:
      'Aby obniżyć pH poniżej pKa, potrzebujesz więcej kwasu. Proporcja [Zasada]/[Kwas] < 1 daje niższe pH.',
  },
  {
    id: 4,
    system: 'H₂PO₄⁻ / HPO₄²⁻',
    acidFormula: 'H₂PO₄⁻',
    baseFormula: 'HPO₄²⁻',
    acidName: 'Díhýdrógenfosfat',
    baseName: 'Hýdrógenfosfat',
    acidNameEn: 'Dihydrogen phosphate',
    baseNameEn: 'Hydrogen phosphate',
    acidNamePl: 'Diwodorofosforan',
    baseNamePl: 'Wodorofosforan',
    pKa: 7.2,
    targetPH: 7.2,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Búa til stuðpúða fyrir lækningalausnir (pH 7,2)',
    contextEn: 'Prepare a buffer for medical solutions (pH 7.2)',
    contextPl: 'Przygotuj bufor do roztworów medycznych (pH 7,2)',
    explanation:
      'Fosfatstuðpúði er mikilvægur í líkamanum. Sama reglan gildir: jafnt hlutfall = pH við pKa.',
    explanationEn:
      'The phosphate buffer is important in the body. The same rule applies: equal ratio = pH at pKa.',
    explanationPl:
      'Bufor fosforanowy jest ważny w organizmie. Ta sama zasada obowiązuje: równa proporcja = pH przy pKa.',
  },
  {
    id: 5,
    system: 'H₂PO₄⁻ / HPO₄²⁻',
    acidFormula: 'H₂PO₄⁻',
    baseFormula: 'HPO₄²⁻',
    acidName: 'Díhýdrógenfosfat',
    baseName: 'Hýdrógenfosfat',
    acidNameEn: 'Dihydrogen phosphate',
    baseNameEn: 'Hydrogen phosphate',
    acidNamePl: 'Diwodorofosforan',
    baseNamePl: 'Wodorofosforan',
    pKa: 7.2,
    targetPH: 7.4,
    targetRatioMin: 1.4,
    targetRatioMax: 1.7,
    context: 'Líffræðilegur stuðpúði við pH 7,4 (blóð-pH)',
    contextEn: 'Biological buffer at pH 7.4 (blood pH)',
    contextPl: 'Bufor biologiczny o pH 7,4 (pH krwi)',
    explanation:
      'Blóð hefur pH um 7,4, sem er aðeins yfir pKa fosfats. Þess vegna er lítið meira af basa í blóði.',
    explanationEn:
      'Blood has a pH of about 7.4, which is slightly above the pKa of phosphate. That is why there is slightly more base in blood.',
    explanationPl:
      'Krew ma pH około 7,4, co jest nieco powyżej pKa fosforanu. Dlatego we krwi jest nieco więcej zasady.',
  },
  {
    id: 6,
    system: 'NH₄⁺ / NH₃',
    acidFormula: 'NH₄⁺',
    baseFormula: 'NH₃',
    acidName: 'Ammóníumjón',
    baseName: 'Ammóníak',
    acidNameEn: 'Ammonium ion',
    baseNameEn: 'Ammonia',
    acidNamePl: 'Jon amonowy',
    baseNamePl: 'Amoniak',
    pKa: 9.26,
    targetPH: 9.26,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Basískur stuðpúði fyrir efnahvörf',
    contextEn: 'Basic buffer for chemical reactions',
    contextPl: 'Zasadowy bufor do reakcji chemicznych',
    explanation:
      'Ammóníumstuðpúði virkar við hátt pH. Sama hugmynd: jafnt hlutfall gefur pH = pKa, óháð hvaða stuðpúðakerfi er notað.',
    explanationEn:
      'The ammonium buffer works at high pH. Same idea: an equal ratio gives pH = pKa, regardless of which buffer system is used.',
    explanationPl:
      'Bufor amonowy działa przy wysokim pH. Ta sama idea: równa proporcja daje pH = pKa, niezależnie od użytego układu buforowego.',
  },
];
