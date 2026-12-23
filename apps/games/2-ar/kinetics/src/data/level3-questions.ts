export interface MechanismStep {
  equation: string;
  type: 'fast' | 'slow' | 'equilibrium';
  label?: string;
}

export interface MechanismChallenge {
  id: number;
  title: string;
  description: string;
  overallReaction: string;
  mechanism: MechanismStep[];
  question: string;
  type:
    | 'identify_intermediate'
    | 'rate_determining'
    | 'rate_law'
    | 'identify_catalyst'
    | 'molecularity';
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  hint: string;
  conceptExplanation: string;
}

export const challenges: MechanismChallenge[] = [
  {
    id: 1,
    title: 'Milliefni',
    description: 'Milliefni myndast í einu skrefi og eyðist í öðru.',
    overallReaction: '2NO₂ + F₂ → 2NO₂F',
    mechanism: [
      { equation: 'NO₂ + F₂ → NO₂F + F', type: 'slow', label: 'Skref 1 (hægt)' },
      { equation: 'NO₂ + F → NO₂F', type: 'fast', label: 'Skref 2 (hratt)' },
    ],
    question: 'Hvert er milliefnið í þessum hvarfgangi?',
    type: 'identify_intermediate',
    options: [
      {
        id: 'a',
        text: 'F (flúoratóm)',
        correct: true,
        explanation: 'F myndast í skrefi 1 og eyðist í skrefi 2 - klassískt milliefni!',
      },
      {
        id: 'b',
        text: 'NO₂',
        correct: false,
        explanation: 'NO₂ er hvarfefni sem er til staðar í upphafi.',
      },
      { id: 'c', text: 'NO₂F', correct: false, explanation: 'NO₂F er lokaafurð, ekki milliefni.' },
      {
        id: 'd',
        text: 'F₂',
        correct: false,
        explanation: 'F₂ er hvarfefni sem er til staðar í upphafi.',
      },
    ],
    hint: 'Milliefni birtist á hægri hlið eins skrefs og vinstri hlið annars',
    conceptExplanation:
      'Milliefni eru efni sem myndast og eyðast innan hvarfgangsins. Þau eru aldrei meðal upphaflegra hvarfefna eða lokaafurða.',
  },
  {
    id: 2,
    title: 'Hraðatakmarkandi skref',
    description: 'Hægasta skrefið ræður heildarhraðanum.',
    overallReaction: '2O₃ → 3O₂',
    mechanism: [
      { equation: 'O₃ ⇌ O₂ + O', type: 'equilibrium', label: 'Skref 1 (hratt jafnvægi)' },
      { equation: 'O + O₃ → 2O₂', type: 'slow', label: 'Skref 2 (hægt)' },
    ],
    question: 'Hvert skref er hraðatakmarkandi?',
    type: 'rate_determining',
    options: [
      {
        id: 'a',
        text: 'Skref 2 (hægt)',
        correct: true,
        explanation: 'Hægasta skrefið er alltaf hraðatakmarkandi - það er "flöskuhálsinn".',
      },
      {
        id: 'b',
        text: 'Skref 1 (hratt jafnvægi)',
        correct: false,
        explanation: 'Hröð skref bíða eftir hægari skrefum.',
      },
      {
        id: 'c',
        text: 'Bæði skref jafn mikilvæg',
        correct: false,
        explanation: 'Eitt skref ræður alltaf heildarhraðanum.',
      },
      {
        id: 'd',
        text: 'Hvorugt skref',
        correct: false,
        explanation: 'Í hvarfgangi er alltaf eitt skref hraðatakmarkandi.',
      },
    ],
    hint: 'Hugsaðu um umferð: hægasti bíllinn ákvarðar hraða allra',
    conceptExplanation:
      'Hraðatakmarkandi skref er hægasta grunnskrefið. Heildarhraðinn getur aldrei verið hraðari en hægasta skrefið.',
  },
  {
    id: 3,
    title: 'Hraðalögmál úr hvarfgangi',
    description: 'Hraðalögmálið ræðst af hraðatakmarkandi skrefi.',
    overallReaction: '2NO + Br₂ → 2NOBr',
    mechanism: [
      { equation: 'NO + Br₂ ⇌ NOBr₂', type: 'equilibrium', label: 'Skref 1 (hratt jafnvægi)' },
      { equation: 'NOBr₂ + NO → 2NOBr', type: 'slow', label: 'Skref 2 (hægt)' },
    ],
    question: 'Hvert er hraðalögmálið fyrir þetta hvarf?',
    type: 'rate_law',
    options: [
      {
        id: 'a',
        text: 'hraði = k[NO]²[Br₂]',
        correct: true,
        explanation:
          "Skref 2 er hægt, en NOBr₂ er milliefni. Setjum jafnvægi frá skrefi 1 inn → [NOBr₂] = K[NO][Br₂], svo hraði = k'[NO][Br₂][NO] = k[NO]²[Br₂].",
      },
      {
        id: 'b',
        text: 'hraði = k[NO][Br₂]',
        correct: false,
        explanation: 'Þetta vantar annan NO þátt frá skrefi 2.',
      },
      {
        id: 'c',
        text: 'hraði = k[NOBr₂][NO]',
        correct: false,
        explanation:
          'Þetta fæst beint úr skrefi 2, en NOBr₂ er milliefni og má ekki vera í hraðalögmáli.',
      },
      {
        id: 'd',
        text: 'hraði = k[Br₂]',
        correct: false,
        explanation: 'Þetta tekur ekki tillit til NO styrks.',
      },
    ],
    hint: 'Milliefni má ekki vera í hraðalögmáli - notaðu jafnvægið til að losna við það',
    conceptExplanation:
      'Þegar milliefni er í hraðatakmarkandi skrefi, notum við jafnvægislíkinguna til að skipta því út fyrir upprunalegu hvarfefnin.',
  },
  {
    id: 4,
    title: 'Hvatar í hvarfgangi',
    description: 'Hvatar lækka virkjunarorku en breytast ekki sjálfir.',
    overallReaction: '2H₂O₂ → 2H₂O + O₂ (hvataður af I⁻)',
    mechanism: [
      { equation: 'H₂O₂ + I⁻ → H₂O + IO⁻', type: 'slow', label: 'Skref 1' },
      { equation: 'H₂O₂ + IO⁻ → H₂O + O₂ + I⁻', type: 'fast', label: 'Skref 2' },
    ],
    question: 'Hvaða efni er hvatinn í þessu hvarfi?',
    type: 'identify_catalyst',
    options: [
      {
        id: 'a',
        text: 'I⁻ (joðíð)',
        correct: true,
        explanation: 'I⁻ eyðist í skrefi 1 og myndast aftur í skrefi 2 - klassískt hvataeinkenni!',
      },
      {
        id: 'b',
        text: 'IO⁻',
        correct: false,
        explanation: 'IO⁻ er milliefni (myndast og eyðist), ekki hvati.',
      },
      { id: 'c', text: 'H₂O₂', correct: false, explanation: 'H₂O₂ er hvarfefni sem eyðist.' },
      { id: 'd', text: 'O₂', correct: false, explanation: 'O₂ er myndefni hvarfsins.' },
    ],
    hint: 'Hvati birtist bæði sem hvarfefni og myndefni í heildarferlinu',
    conceptExplanation:
      'Hvati tekur þátt í hvörfum en myndast aftur. Í hvarfgangi sést þetta þar sem hvatinn eyðist í einu skrefi og myndast í öðru.',
  },
  {
    id: 5,
    title: 'Samræmi við tilraun',
    description: 'Hvarfgangur verður að passa við mælt hraðalögmál.',
    overallReaction: 'Cl₂ + CHCl₃ → CCl₄ + HCl',
    mechanism: [
      { equation: 'Cl₂ ⇌ 2Cl', type: 'equilibrium', label: 'Skref 1 (hratt jafnvægi)' },
      { equation: 'Cl + CHCl₃ → CCl₃ + HCl', type: 'slow', label: 'Skref 2 (hægt)' },
      { equation: 'CCl₃ + Cl → CCl₄', type: 'fast', label: 'Skref 3 (hratt)' },
    ],
    question: 'Ef þessi hvarfgangur er réttur, hvert ætti hraðalögmálið að vera?',
    type: 'rate_law',
    options: [
      {
        id: 'a',
        text: 'hraði = k[CHCl₃][Cl₂]^½',
        correct: true,
        explanation:
          "Skref 2 er hægt: hraði = k'[Cl][CHCl₃]. Frá jafnvægi skrefs 1: [Cl] = √(K[Cl₂]). Þannig: hraði = k[CHCl₃][Cl₂]^½.",
      },
      {
        id: 'b',
        text: 'hraði = k[Cl₂][CHCl₃]',
        correct: false,
        explanation: 'Þetta væri rétt ef skref 2 notaði Cl₂ beint.',
      },
      {
        id: 'c',
        text: 'hraði = k[Cl][CHCl₃]',
        correct: false,
        explanation: 'Cl er milliefni - ekki má vera í lokahraðalögmáli.',
      },
      {
        id: 'd',
        text: 'hraði = k[Cl₂]',
        correct: false,
        explanation: 'CHCl₃ tekur þátt í hraðatakmarkandi skrefi.',
      },
    ],
    hint: 'Jafnvægi Cl₂ ⇌ 2Cl gefur [Cl] = √(K[Cl₂])',
    conceptExplanation:
      'Þegar milliefni (Cl) er í hraðatakmarkandi skrefi og kemur frá jafnvægi, þá kemur brotveldi (½) í hraðalögmálið.',
  },
  {
    id: 6,
    title: 'Greina hvarfgang',
    description: 'Samræmdu hvarfgang og hraðalögmál.',
    overallReaction: '2N₂O₅ → 4NO₂ + O₂',
    mechanism: [
      { equation: 'N₂O₅ ⇌ NO₂ + NO₃', type: 'equilibrium', label: 'Skref 1 (hratt jafnvægi)' },
      { equation: 'NO₂ + NO₃ → NO₂ + O₂ + NO', type: 'slow', label: 'Skref 2 (hægt)' },
      { equation: 'NO + NO₃ → 2NO₂', type: 'fast', label: 'Skref 3 (hratt)' },
    ],
    question: 'Hvaða milliefni eru í þessum hvarfgangi?',
    type: 'identify_intermediate',
    options: [
      {
        id: 'a',
        text: 'NO₃ og NO',
        correct: true,
        explanation:
          'NO₃ myndast í skrefi 1 og eyðist í skrefum 2 og 3. NO myndast í skrefi 2 og eyðist í skrefi 3.',
      },
      {
        id: 'b',
        text: 'Aðeins NO₃',
        correct: false,
        explanation: 'NO myndast líka tímabundið innan hvarfgangsins.',
      },
      {
        id: 'c',
        text: 'Aðeins NO₂',
        correct: false,
        explanation: 'NO₂ er lokaafurð, ekki milliefni.',
      },
      { id: 'd', text: 'Aðeins NO', correct: false, explanation: 'NO₃ er einnig milliefni.' },
    ],
    hint: 'Leitaðu að efnum sem myndast og eyðast innan hvarfgangsins',
    conceptExplanation:
      'Í flóknum hvarfgöngum geta verið mörg milliefni. Þau eru öll efni sem myndast og eyðast innan ferlisins.',
  },
  {
    id: 7,
    title: 'Sameindatala',
    description: 'Sameindatala grunnhvarfs er fjöldi hvarfefnaeinda sem taka þátt í því.',
    overallReaction: '2NO + O₂ → 2NO₂',
    mechanism: [{ equation: '2NO + O₂ → 2NO₂', type: 'slow', label: 'Eitt grunnhvarf' }],
    question: 'Hver er sameindatala þessa grunnhvarfs og hvert er hraðalögmál þess?',
    type: 'molecularity',
    options: [
      {
        id: 'a',
        text: 'Þrísameindahvarf: hraði = k[NO]²[O₂]',
        correct: true,
        explanation:
          'Tvær NO-sameindir og ein O₂-sameind rekast saman samtímis: þrjár hvarfefnaeindir. Í grunnhvarfi verða stuðlarnir að veldum í hraðalögmálinu.',
      },
      {
        id: 'b',
        text: 'Tvísameindahvarf: hraði = k[NO][O₂]',
        correct: false,
        explanation:
          'Stuðullinn 2 fyrir framan NO þýðir tvær NO-sameindir, svo eindirnar eru þrjár og [NO] er í öðru veldi.',
      },
      {
        id: 'c',
        text: 'Þrísameindahvarf, en hraðalögmálið þarf að mæla',
        correct: false,
        explanation:
          'Það gildir um heildarhvarf. Hraðalögmál grunnhvarfs má leiða beint út frá jöfnu þess.',
      },
      {
        id: 'd',
        text: 'Einsameindahvarf: hraði = k[O₂]',
        correct: false,
        explanation: 'Einsameindahvarf hefur aðeins eina hvarfefnaeind, en hér eru þær þrjár.',
      },
    ],
    hint: 'Teldu hvarfefnaeindirnar vinstra megin, stuðlana með',
    conceptExplanation:
      'Grunnhvarf er einsameinda-, tvísameinda- eða þrísameindahvarf eftir því hve margar hvarfefnaeindir taka þátt. Þrísameindahvörf eru sjaldgæf, því sjaldan rekast þrjár eindir saman samtímis, en hvarf NO við O₂ virðist vera eitt þeirra (kafli 12, Hvarfgangar).',
  },
  {
    id: 8,
    title: 'Grunnhvarf eða heildarhvarf?',
    description: 'Mælt hraðalögmál heildarhvarfsins er hraði = k[C₄H₈].',
    overallReaction: 'C₄H₈ → 2C₂H₄',
    mechanism: [{ equation: 'C₄H₈ → 2C₂H₄', type: 'slow', label: 'Fyrirhugað grunnhvarf' }],
    question: 'Gæti niðurbrot sýklóbútans gerst í einu grunnhvarfi?',
    type: 'molecularity',
    options: [
      {
        id: 'a',
        text: 'Já: einsameindahvarf hefur fyrsta stigs hraðalögmál, eins og mælt var',
        correct: true,
        explanation:
          'Ein C₄H₈-sameind brotnar niður, svo grunnhvarfið væri einsameindahvarf með hraði = k[C₄H₈]. Það er mælda hraðalögmálið.',
      },
      {
        id: 'b',
        text: 'Nei: stuðullinn 2 fyrir framan C₂H₄ gerir það annars stigs',
        correct: false,
        explanation:
          'Myndefnin koma ekki inn í hraðalögmál grunnhvarfs. Aðeins hvarfefnaeindirnar ráða því.',
      },
      {
        id: 'c',
        text: 'Nei: heildarhvarf getur aldrei verið grunnhvarf',
        correct: false,
        explanation:
          'Sum heildarhvörf gerast í einu skrefi, og þá er heildarhvarfið líka grunnhvarf.',
      },
      {
        id: 'd',
        text: 'Já, en það væri tvísameindahvarf því tvær sameindir myndast',
        correct: false,
        explanation:
          'Sameindatala telur hvarfefnaeindirnar, ekki myndefnin. Hér er hvarfefnaeindin ein.',
      },
    ],
    hint: 'Hvaða stig hefur hraðalögmál einsameindahvarfs?',
    conceptExplanation:
      'Þegar hraðalögmál sem spáð er út frá fyrirhuguðu grunnhvarfi passar við mælt hraðalögmál, er grunnhvarfið sennilegur hvarfgangur. Bókin tekur niðurbrot sýklóbútans sem dæmi (kafli 12, Hvarfgangar).',
  },
];
