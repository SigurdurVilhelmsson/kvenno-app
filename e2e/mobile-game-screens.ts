/**
 * Recorded navigation paths to every main screen of every game, replayed by
 * mobile-games.spec.ts at phone width. Keyed `<year>/<slug>`, matching
 * scripts/build-games.mjs.
 *
 * Each path starts from a freshly loaded game (empty localStorage) and uses
 * stable navigation labels, never the text of a shuffled question. When a
 * game's navigation changes, re-record its paths rather than deleting them.
 */

export type ScreenStep =
  | { click: string }
  | { clickRole: [Parameters<import('@playwright/test').Page['getByRole']>[0], string] }
  | { css: string }
  /** Every match, in order: a pick that must be wrong whatever a shuffle put first. */
  | { cssAll: string }
  | { fill: [string, string] }
  /** Picks the option with this visible label in the `<select>` the CSS names. */
  | { select: [string, string] }
  | { press: string }
  /** Loads the game again with this query string (`?sett=titrun`), for a screen opened by its address. */
  | { query: string }
  | { wait: number };

/**
 * How a `LoopCheck` names an element: by role and accessible name, by CSS, or
 * by visible text. Like the paths, use visible labels and accessible names —
 * a rename (a terminology sweep included) updates the spec in the same change.
 */
export type LocatorSpec =
  | { role: Parameters<import('@playwright/test').Page['getByRole']>[0]; name: string }
  | { css: string }
  | { text: string };

/** The phone viewports mobile-vertical.spec.ts knows by name. */
export type LoopViewport = 'android' | 'iphone' | 'se' | 'landscape';

/**
 * One play loop on a screen — prompt, control, commit, verdict, next — that
 * mobile-vertical.spec.ts holds to the vertical-scroll guarantees
 * (docs/plans/2026-09-23-vertical-scroll-design.md §6). Replayed after the
 * screen's own `steps`, from the state those steps leave.
 */
export interface LoopCheck {
  /** Accessible name / selector of the element that states the question or target. */
  prompt: LocatorSpec;
  /** The primary action before commit (Athuga/Svara/Staðfesta/Leysa…). */
  action: LocatorSpec;
  /** Steps that answer (any answer; wrong preferred, it yields the longest feedback). */
  answer: ScreenStep[];
  /** The verdict element that appears after commit. */
  verdict: LocatorSpec;
  /** The next action after commit (Næsta…). */
  next: LocatorSpec;
  /** Elements that must be co-visible for the loop to be playable (e.g. target + running sum). */
  together?: LocatorSpec[][];
  /** Viewports where the guarantees hold; default ['android','iphone']. SE/landscape opt in. */
  viewports?: LoopViewport[];
  /** Landscape always gets the weaker "usable" check (§6.2.10), opt-in or not. Default 3. */
  landscapeScrollsToAction?: number;
  /** Allowed manual scrolls before the action is reachable; default 0. */
  scrollsToAction?: number;
  /** Skips pinned assertions, adds keyboard ones. The answer must include a `fill` step. */
  typed?: boolean;
  /**
   * The feedback is teaching-length (§3 Feedback: read in full), so `next` may
   * be one scroll below the verdict after commit instead of on screen with it.
   */
  teachingFeedback?: boolean;
  /**
   * With `teachingFeedback`: how many manual scrolls `next` may be below the
   * verdict. Default 1. Only for feedback the design keeps as a long read
   * (§5: equilibrium-shifter's explanation), where Næsta stays at its foot.
   */
  teachingFeedbackScrolls?: number;
  /**
   * The commit swaps the whole screen for a separate feedback screen, so the
   * prompt leaves with it (gas-law-challenge). The anti-skip check then
   * asserts the prompt is gone — the feedback screen is still showing, not a
   * next item — instead of asserting it is unchanged.
   */
  commitLeavesScreen?: boolean;
  /**
   * The screen deliberately passes FeedbackPanel `defaultExpanded: false`
   * (molmassi part 2), so 'Af hverju?' is not required to open expanded.
   */
  collapsedWhy?: boolean;
  /**
   * For a loop whose `next` is not the item swap (a retry, a second check in the
   * same item, a choice on an explore screen): the steps that lead on from
   * pressing `next` to the real Næsta, and that Næsta. The item-swap check
   * (§3: the new item's top on screen, focus on it, never on <body>) then runs
   * on it. Every loop's `next` is pressed and must leave focus off <body>; this
   * adds the swap for the loops whose `next` does not swap.
   */
  advance?: { steps: ScreenStep[]; next: LocatorSpec };
  /**
   * A typed loop must name in `together` (or `typedTogether`) the data the
   * answer is typed from and the input, so §6.2.8 (both within the 352 px a soft keyboard leaves) is
   * checked. Where the design keeps them further apart, this is the reason,
   * citing the design section that accepts it; the loop then names no pair.
   */
  typedDataApart?: string;
  /**
   * The §6.2.8 pairs for a typed loop, where they differ from `together`: they
   * are measured once the answer steps have run, so on a multi-step screen they
   * can name a field (and the data it is typed from) that only the answer
   * brings up, which `together`, checked on arrival, cannot. Defaults to
   * `together`.
   */
  typedTogether?: LocatorSpec[][];
  /**
   * The element whose text names the item, where the prompt's own text changes at
   * the commit: a prediction whose set-up picture, inside the prompt, shows what
   * happened once it is revealed (Millisameindakraftar's Kanna). The anti-skip
   * check then compares this element's text alone, before and after. Also where two
   * items in a row are asked in the same words.
   */
  signature?: LocatorSpec;
  /**
   * The screen's steps leave it part-way through an item: a question asked under
   * what the item has already shown (einingakedjan's repair, under the worked
   * solution). The reveal has brought the question and its row by then and the
   * item's start is above the screen, so arrival is held to the prompt being on
   * screen, with focus off <body>, in place of the item's start.
   */
  midItem?: boolean;
  /**
   * The action is a control of a page to try things on: nothing is graded, and
   * the student may press it, or its neighbour, again. So focus stays on the
   * control where a graded commit would move it to the verdict. What the press
   * found and the way on must still come on screen.
   */
  focusStays?: boolean;
}

export interface GameScreen {
  name: string;
  steps: ScreenStep[];
  loop?: LoopCheck;
}

/**
 * Varmatilraunin (`2-ar/hess-law`): the steps that carry a path past each of
 * its items. Each is answered wrong once and left with Næsta, which a first
 * wrong try offers beside Reyna aftur.
 */
const WAIT_GUARD: ScreenStep = { wait: 450 }; // Næsta, Áfram and a lab action ignore 400 ms
const varmabekkurField = (n: number) =>
  `[data-lab-controls] [data-lab-field]:nth-child(${n}) input`;
const VARMABEKKUR_OPEN: ScreenStep[] = [{ css: '[data-level-card="varmabekkur"]' }];
const VARMABEKKUR_MEASURE: ScreenStep[] = [
  WAIT_GUARD,
  { css: '[data-lab-action]' },
  WAIT_GUARD,
  { css: '[data-lab-action]' },
  WAIT_GUARD,
  { css: '[data-lab-action]' },
  WAIT_GUARD,
  { css: '[data-lab-action]' },
];
const varmabekkurAnswer = (fields: number): ScreenStep[] => [
  ...Array.from({ length: fields }, (_, i): ScreenStep => ({
    fill: [varmabekkurField(i + 1), '1'],
  })),
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const VARMABEKKUR_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** To the prediction before the readings, to the readings, the heat, ΔH, and so on. */
const VARMABEKKUR_TO_PREDICTION = [
  ...VARMABEKKUR_OPEN,
  ...VARMABEKKUR_MEASURE,
  ...varmabekkurAnswer(2),
];
const VARMABEKKUR_TO_READINGS = [...VARMABEKKUR_TO_PREDICTION, ...VARMABEKKUR_PREDICT];
const VARMABEKKUR_TO_HEAT = [...VARMABEKKUR_TO_READINGS, ...varmabekkurAnswer(2)];
const VARMABEKKUR_TO_ENTHALPY = [...VARMABEKKUR_TO_HEAT, ...varmabekkurAnswer(3)];
const VARMABEKKUR_TO_OPEN_BEAKER = [...VARMABEKKUR_TO_ENTHALPY, ...varmabekkurAnswer(2)];
const VARMABEKKUR_TO_DIFFERENCE = [...VARMABEKKUR_TO_OPEN_BEAKER, ...VARMABEKKUR_PREDICT];
/**
 * Tvær leiðir in the same game: Varmatilraunin's steps, with three measurements
 * to a run. Hvarf 2, the value the law gives for hvarf 3, then hvarf 3.
 */
const TVAER_LEIDIR_OPEN: ScreenStep[] = [{ css: '[data-level-card="tvaerleidir"]' }];
const TVAER_LEIDIR_MEASURE: ScreenStep[] = VARMABEKKUR_MEASURE.slice(0, 6);
const TVAER_LEIDIR_TO_MIXING = [
  ...TVAER_LEIDIR_OPEN,
  ...TVAER_LEIDIR_MEASURE,
  ...varmabekkurAnswer(1),
];
const TVAER_LEIDIR_TO_READINGS = [...TVAER_LEIDIR_TO_MIXING, ...VARMABEKKUR_PREDICT];
const TVAER_LEIDIR_TO_HEAT = [...TVAER_LEIDIR_TO_READINGS, ...varmabekkurAnswer(2)];
const TVAER_LEIDIR_TO_SUM = [...TVAER_LEIDIR_TO_HEAT, ...varmabekkurAnswer(2)];
const TVAER_LEIDIR_TO_DIRECT = [...TVAER_LEIDIR_TO_SUM, ...varmabekkurAnswer(1)];
const TVAER_LEIDIR_TO_WARMING = [
  ...TVAER_LEIDIR_TO_DIRECT,
  ...TVAER_LEIDIR_MEASURE,
  ...varmabekkurAnswer(1),
];
const TVAER_LEIDIR_TO_DIRECT_READINGS = [...TVAER_LEIDIR_TO_WARMING, ...VARMABEKKUR_PREDICT];
const TVAER_LEIDIR_TO_DIRECT_HEAT = [...TVAER_LEIDIR_TO_DIRECT_READINGS, ...varmabekkurAnswer(2)];
const TVAER_LEIDIR_TO_COMPARE = [...TVAER_LEIDIR_TO_DIRECT_HEAT, ...varmabekkurAnswer(2)];
/**
 * Kanna in the same game: five predictions, each answered and left with Áfram. A prediction's
 * set-up holds a picture whose question mark opens on the outcome (docs/drawing-style.md), so
 * the question's own sentence is what names the item, here and in every game that borrows this.
 */
const HESS_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const hessKannaPast = (steps: number): ScreenStep[] => [
  ...HESS_KANNA_OPEN,
  ...Array.from({ length: steps }, () => VARMABEKKUR_PREDICT).flat(),
];
const HESS_KANNA_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
  signature: { css: '[data-prediction-question]' },
};
/**
 * Rafeindabygging (`2-ar/rafeindabygging`): Kanna's six predictions on ionisation
 * energies, each answered and left with Áfram, and the Svigrúmsmyndir practice,
 * where a tap on a box puts in one electron and a second tap pairs it. The boxes
 * are named by subshell and place, since a box's accessible name changes with
 * what it holds.
 */
const RAF_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const rafKannaPast = (steps: number): ScreenStep[] => [
  ...RAF_KANNA_OPEN,
  ...Array.from({ length: steps }, () => VARMABEKKUR_PREDICT).flat(),
];
/**
 * From the third prediction on what happens is a chart, and the chart is what the
 * check names. On an upright phone the sentence `Spáin stóðst` stands between the
 * chart and Áfram, so holding those two on screen holds the sentence too. On a
 * phone on its side the chart fills the screen and the sentence is a short scroll
 * below it (REVIEW-QUEUE C42). The first two answers open in the card's own picture,
 * so there the check names the sentence, as in Lögmál Hess.
 */
const RAF_KANNA_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  verdict: { css: '[data-prediction] [role="group"] figure' },
};
const RAF_KANNA_PHONES: LoopCheck['viewports'] = ['android', 'iphone', 'se'];
/**
 * Four of the six also fit a 375 by 548 phone. The first does not, with four options
 * under a sentence that says what jónunarorka is, nor the third, with a chart in its
 * set-up.
 */
const RAF_KANNA_PREDICTION_SE: LoopCheck = {
  ...RAF_KANNA_PREDICTION,
  viewports: RAF_KANNA_PHONES,
};
/**
 * Blokkir lotukerfisins in the same game: a walk over the periodic table until the first and
 * last square of each block are found, the page with the rule, and ten items, some typed and
 * some answered with a square of the table. A square is named by its atomic number.
 */
const tableSquare = (z: number): ScreenStep => ({ css: `[data-element-table] [data-z="${z}"]` });
/** Jónir og eðalgös: past its page. Its options are shuffled where one is chosen; ions stand still. */
const EDALGOS_OPEN: ScreenStep[] = [
  { css: '[data-level-card="edalgos"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const EDALGOS_FIRST: ScreenStep = { css: '[role="radio"], [role="checkbox"]' };
const edalgosPast = (items: number): ScreenStep[] =>
  Array.from({ length: items }, () => [
    EDALGOS_FIRST,
    { clickRole: ['button', 'Athuga'] } as ScreenStep,
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] } as ScreenStep,
    WAIT_GUARD,
  ]).flat();
const EDALGOS_LOOP: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [EDALGOS_FIRST],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se'],
};

/** Tegundir tengja in Lewis-myndir: a kind for each of four substances, then choices. */
const lewisPractice = (card: string): ScreenStep[] => [
  { css: `[data-level-card="${card}"]` },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const TEGUNDIR_SORT: ScreenStep[] = ['HBr', 'KBr', 'Br₂', 'CaF₂'].map((formula) => ({
  css: `[role="group"][aria-label="${formula}"] button`,
}));
const NEXT_ITEM: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
  WAIT_GUARD,
];

const BLOKKIR_OPEN: ScreenStep[] = [{ css: '[data-level-card="blokkir"]' }, { wait: 300 }];
/** Every edge but the last: ytterbíum (70) ends the walk. */
const BLOKKIR_ALMOST_FOUND: ScreenStep[] = [
  ...BLOKKIR_OPEN,
  ...[4, 5, 10, 21, 30, 57].map(tableSquare),
];
const BLOKKIR_RULE: ScreenStep[] = [
  ...BLOKKIR_ALMOST_FOUND,
  tableSquare(70),
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  WAIT_GUARD,
];
const BLOKKIR_PRACTICE: ScreenStep[] = [
  ...BLOKKIR_RULE,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const blokkirWrite = (gas: string, text: string): ScreenStep[] => [
  { clickRole: ['radio', `[${gas}]`] },
  { fill: ['#blokkir-input', text] },
];
const blokkirPast = (answer: ScreenStep[]): ScreenStep[] => [
  ...answer,
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
  WAIT_GUARD,
];
const BLOKKIR_TO_FIND: ScreenStep[] = [
  ...BLOKKIR_PRACTICE,
  ...blokkirPast(blokkirWrite('Kr', '5s2 4d2')),
  ...blokkirPast(blokkirWrite('Xe', '6s2 4f4')),
  ...blokkirPast(blokkirWrite('Xe', '6s2 4f14 5d10 6p1')),
];
const BLOKKIR_TO_EXCEPTIONS: ScreenStep[] = [
  ...BLOKKIR_TO_FIND,
  ...[51, 74, 66, 34, 40].flatMap((z) => blokkirPast([tableSquare(z)])),
];
/**
 * Part 3 opened from the Year 1 list (2026-12-25): six elements that follow the rule are
 * counted, and Cr and Cu come after the result as Ítarefni, taught on a page of their own.
 * The first option may be right or wrong; either way Næsta leads on.
 */
const RAF_YEAR1_PART3_PLAYED: ScreenStep[] = [
  { query: '?ar=1' },
  { wait: 300 },
  { css: '[data-level-card="3"]' },
  { wait: 300 },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
  ...Array.from({ length: 6 }, (_, i): ScreenStep[] => [
    { css: '[role="radio"]' },
    { clickRole: ['button', 'Athuga'] },
    { wait: 500 },
    { clickRole: ['button', i === 5 ? 'Sjá niðurstöður' : 'Næsta'] },
    WAIT_GUARD,
  ]).flat(),
];
const RAF_YEAR1_PART3_EXTRAS: ScreenStep[] = [
  ...RAF_YEAR1_PART3_PLAYED,
  { clickRole: ['button', 'Opna ítarefni'] },
  WAIT_GUARD,
];
const svigrumBox = (subshell: string, box = 1): ScreenStep => ({
  css: `[data-orbital-diagram] [data-subshell="${subshell}"] button:nth-child(${box})`,
});
const SVIGRUM_OPEN: ScreenStep[] = [
  { css: '[data-level-card="svigrum"]' },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const SVIGRUM_FULL_INNER: ScreenStep[] = [
  svigrumBox('1s'),
  svigrumBox('1s'),
  svigrumBox('2s'),
  svigrumBox('2s'),
];
/** Kolefni drawn right: one electron in each of two 2p orbitals. */
const SVIGRUM_CARBON: ScreenStep[] = [
  ...SVIGRUM_FULL_INNER,
  svigrumBox('2p', 1),
  svigrumBox('2p', 2),
];
/** Kolefni with its two 2p electrons paired in one orbital: the count is right, Hund's rule not. */
const SVIGRUM_CARBON_PAIRED: ScreenStep[] = [
  ...SVIGRUM_FULL_INNER,
  svigrumBox('2p', 1),
  svigrumBox('2p', 1),
];
/**
 * Lewis-myndir (`2-ar/lewis-structures`): Kanna's three predictions on measured bonds,
 * each answered with its first option and left with Áfram, and the practice Besta myndin,
 * three drawn formulas for one species. The formulas are shuffled, so a path picks one by
 * the formula in its picture's name. N=C=S is the preferred one for the first species.
 */
const LEWIS_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const lewisKannaPast = (steps: number): ScreenStep[] => [
  ...LEWIS_KANNA_OPEN,
  ...Array.from({ length: steps }, () => VARMABEKKUR_PREDICT).flat(),
];
const LEWIS_KANNA_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone', 'se'],
};
const LEWIS_BESTA_OPEN: ScreenStep[] = [
  { css: '[data-level-card="besta"]' },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const lewisBestaPick = (formula: string): ScreenStep => ({ clickRole: ['radio', formula] });
/**
 * VSEPR-rúmfræði (`2-ar/vsepr-geometry`): Kanna's three predictions, on two bond angles and
 * on which molecule turns in a field, each answered with its first option and left with Áfram,
 * and the practice Skautuð eða óskautuð?, eight molecules with the same three answers in a
 * fixed order. An answer is picked by its words. A path passes a molecule on its first option
 * and Næsta, which a first wrong try offers beside Reyna aftur.
 */
const VSEPR_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const vseprKannaPast = (steps: number): ScreenStep[] => [
  ...VSEPR_KANNA_OPEN,
  ...Array.from({ length: steps }, () => VARMABEKKUR_PREDICT).flat(),
];
/** Part 3 opens on a page that explains its words; the questions follow `Byrja`. */
const VSEPR_PART3_OPEN: ScreenStep[] = [
  { clickRole: ['button', '3. Svigrúmablöndun og skautun'] },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
/** As the Year 3 list opens it: the whole part, svigrúmablöndun first. */
const VSEPR_PART3_YEAR3: ScreenStep[] = [{ query: '?ar=3' }, ...VSEPR_PART3_OPEN];
/** Leaves a question of part 3 on its first option. */
const VSEPR_PART3_PASS: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Næsta'] },
  { wait: 450 },
];
const VSEPR_PART3_RESULT: ScreenStep[] = [
  ...VSEPR_PART3_OPEN,
  ...Array.from({ length: 5 }, () => VSEPR_PART3_PASS).flat(),
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
const VSEPR_PART3_EXTRAS: ScreenStep[] = [
  ...VSEPR_PART3_RESULT,
  // The result's buttons ignore a press within 400 ms of appearing.
  { wait: 450 },
  { clickRole: ['button', 'Opna ítarefni'] },
];
const SKAUTUN_OPEN: ScreenStep[] = [
  { css: '[data-level-card="skautun"]' },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const skautunPick = (answer: string): ScreenStep => ({ clickRole: ['radio', answer] });
const SKAUTUN_AT_H = 'Skautuð: neikvæði endinn er við H-atómið';
const SKAUTUN_AT_F = 'Skautuð: neikvæði endinn er við F-atómið';
/** Where a molecule has several atoms of the kind, the answer names them in the plural. */
const SKAUTUN_AT_SIX_F = 'Skautuð: neikvæði endinn er við F-atómin';
const SKAUTUN_AT_CL = 'Skautuð: neikvæði endinn er við Cl-atómið';
const SKAUTUN_ONE_BOND = 'Óskautuð: tengið er óskautað';
const SKAUTUN_CANCEL = 'Óskautuð: tvískautsvægi tengjanna jafnast út';
const skautunPast = (molecules: number): ScreenStep[] => [
  ...SKAUTUN_OPEN,
  ...Array.from({ length: molecules }, (_, i): ScreenStep[] => [
    { css: '[role="radio"]' },
    { clickRole: ['button', 'Athuga'] },
    { wait: 500 },
    { clickRole: ['button', i === 7 ? 'Sjá niðurstöður' : 'Næsta'] },
    WAIT_GUARD,
  ]).flat(),
];
/**
 * σ- og π-tengi í stærri sameindum (`2-ar/vsepr-geometry`): one prediction and a page of rules,
 * then six molecules in a fixed order, each marked and then counted. Every carbon takes `sp³`,
 * the pen it opens with, which is wrong for each molecule, and three σ bonds and none π is
 * wrong for each too.
 */
const BONDS_CARD: ScreenStep[] = [{ css: '[data-level-card="bonds"]' }];
const BONDS_RULES: ScreenStep[] = [...BONDS_CARD, ...VARMABEKKUR_PREDICT];
const BONDS_OPEN: ScreenStep[] = [
  ...BONDS_RULES,
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const BONDS_CARBONS = [3, 4, 3, 6, 10, 8];
const bondsMark = (molecule: number): ScreenStep[] =>
  Array.from({ length: BONDS_CARBONS[molecule] }, (_, i): ScreenStep => ({
    css: `[data-line-drawing] [aria-label^="Kolefni ${i + 1} af"]`,
  }));
const BONDS_COUNT: ScreenStep[] = [{ fill: ['#bonds-sigma', '3'] }, { fill: ['#bonds-pi', '0'] }];
const bondsLeave = (next = 'Næsta'): ScreenStep[] => [
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', next] },
  { wait: 450 },
];
/** The counting step of a molecule, its marking and all the molecules before it left wrong. */
const bondsToCount = (molecule: number): ScreenStep[] => [
  ...bondsToMark(molecule),
  ...bondsMark(molecule),
  ...bondsLeave(),
];
const bondsToMark = (molecule: number): ScreenStep[] => [
  ...BONDS_OPEN,
  ...Array.from({ length: molecule }, (_, i) => [
    ...bondsMark(i),
    ...bondsLeave(),
    ...BONDS_COUNT,
    ...bondsLeave(),
  ]).flat(),
];
const bondsLoop = (answer: ScreenStep[], rest: Partial<LoopCheck>): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  // The drawing stands in the prompt, and a verdict puts marks and hydrogens on it.
  signature: { css: '[data-bonds-question]' },
  ...rest,
});
const bondsMarkLoop = (molecule: number): LoopCheck =>
  bondsLoop(bondsMark(molecule), {
    together: [[{ css: '[data-line-drawing]' }, { role: 'button', name: 'Athuga' }]],
  });
const bondsCountLoop = (next = 'Næsta'): LoopCheck =>
  bondsLoop(BONDS_COUNT, {
    next: { role: 'button', name: next },
    typed: true,
    together: [[{ css: '[data-line-drawing]' }, { css: '#bonds-sigma' }]],
  });
/**
 * Millisameindakraftar (`2-ar/intermolecular-forces`): Kanna's five predictions on boiling
 * points, each answered with its first option and left with Áfram; the one prediction that
 * opens Nærmynd, passed the same way on the way to its scenes; and the practice Hvar verkar
 * vetnistengið?, eight pairs of molecules in a fixed order, where two atoms are marked on the
 * drawing. An atom is clicked by its id in the drawing, since two atoms of a kind share a
 * name. A path passes a pair on „ekkert“ and Næsta, which a first wrong try offers beside
 * Reyna aftur.
 */
const IMF_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const imfKannaPast = (steps: number): ScreenStep[] => [
  ...IMF_KANNA_OPEN,
  ...Array.from({ length: steps }, () => VARMABEKKUR_PREDICT).flat(),
];
/**
 * What happens is a picture of its own in the first prediction: the whole graph. The picture is
 * what the check names, as in Rafeindabygging: on an upright phone `Spáin stóðst` stands between
 * the picture and Áfram, so holding those two on screen holds the sentence too, and on a phone on
 * its side the picture fills the screen with the sentence a short scroll below it
 * (REVIEW-QUEUE C52).
 */
const IMF_PICTURE_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  verdict: { css: '[data-prediction] [role="group"] figure' },
};
/** The bubble before Nærmynd's scenes opens in its own set-up, so the sentence is the verdict. */
const IMF_NAERMYND_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone', 'se'],
};
const IMF_NAERMYND_OPEN: ScreenStep[] = [{ css: '[data-level-card="naermynd"]' }];
/** Nærmynd's scenes: its opening prediction made and left. */
const IMF_NAERMYND_SCENES: ScreenStep[] = [...IMF_NAERMYND_OPEN, ...VARMABEKKUR_PREDICT];
/**
 * The other games whose Nærmynd opens on one prediction, as Millisameindakraftar's does
 * (REVIEW-QUEUE C54): Hvarfhraði, Oxun og afoxun, Útfellingarhvörf and Lausnir. Every path
 * to a scene passes the prediction with its first option and Áfram.
 */
const NAERMYND_BY_NAME: ScreenStep[] = [{ clickRole: ['button', 'Nærmynd'] }];
const naermyndScenes = (open: ScreenStep[]): ScreenStep[] => [...open, ...VARMABEKKUR_PREDICT];
/**
 * The prediction's own two screens: as it is asked, and with what happens showing.
 */
const naermyndPrediction = (open: ScreenStep[], loop: LoopCheck): GameScreen[] => [
  {
    name: 'Nærmynd — spá',
    steps: [...open, { wait: 300 }],
    loop,
  },
  {
    name: 'Nærmynd — spáin, það sem gerist',
    steps: [
      ...open,
      { css: '[role="radio"]' },
      { clickRole: ['button', 'Sjá hvað gerist'] },
      { wait: 300 },
    ],
  },
];
const VT_OPEN: ScreenStep[] = [
  { css: '[data-level-card="vetnistengi"]' },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const vtAtom = (id: string): ScreenStep => ({ css: `[data-atom="${id}"]` });
const VT_NONE: ScreenStep = { css: '[data-none]' };
const vtPast = (pairs: number): ScreenStep[] => [
  ...VT_OPEN,
  ...Array.from({ length: pairs }, (_, i): ScreenStep[] => [
    VT_NONE,
    { clickRole: ['button', 'Athuga'] },
    { wait: 500 },
    { clickRole: ['button', i === 7 ? 'Sjá niðurstöður' : 'Næsta'] },
    WAIT_GUARD,
  ]).flat(),
];
/**
 * A pair answered wrong twice: two atoms of one molecule, a samgilt tengi, which Reyna aftur
 * leaves marked, so the second try checks them again and the bond is drawn with its reason.
 */
const vtWrongTwice = (first: string, second: string, last = false): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [vtAtom(first), vtAtom(second)],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: last ? 'Sjá niðurstöður' : 'Næsta' },
  },
  together: [[{ css: '[data-pair-view]' }, { role: 'button', name: 'Athuga' }]],
  viewports: ['android', 'iphone', 'se'],
});
const SETTLE: ScreenStep = { wait: 300 };
/**
 * Ál og kopar (`1-ar/takmarkandi`), the bench for the class lab Verkleg æfing: Takmarkandi þáttur.
 * Hópur 1 is recorded: 1,00 g of ál and 2,00 g of the salt, weighed as the dihydrate (Siggi,
 * 2026-12-23), where the salt limits and ál is left. A lab action keeps focus on its button, so the
 * four are held as paths; the nine graded items and the prediction are loops. Each item is answered
 * wrong once and left with Næsta. A stepper's name is part of another's (Cu, CuCl₂), so the
 * steppers and the fields are named by the formula or the label they belong to.
 */
const AL_OPEN: ScreenStep[] = [
  { css: '[data-level-card="alOgKopar"]' },
  { clickRole: ['radio', 'Hópur 1:'] },
  { clickRole: ['button', 'Byrja'] },
];
/** The plus button over one formula's coefficient. */
const AL_RAISE_AL: ScreenStep = { css: '[data-coefficient="al"] button' };
const alField = (label: string): string =>
  `[data-lab-controls] [data-lab-field]:has(label:text-is("${label}")) input`;
const alFill = (value: string, ...labels: string[]): ScreenStep[] =>
  labels.map((label): ScreenStep => ({ fill: [alField(label), value] }));
const AL_NEXT: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const alType = (...labels: string[]): ScreenStep[] => [...alFill('1', ...labels), ...AL_NEXT];
const AL_PICK: ScreenStep[] = [{ css: '[role="radio"]' }, ...AL_NEXT];
const AL_ACT: ScreenStep[] = [WAIT_GUARD, { css: '[data-lab-action]' }];
const AL_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const AL_MOLAR = ['Mólmassi CuCl₂·2H₂O', 'Mólmassi AlCl₃'];
const AL_START = ['Al í byrjun', 'CuCl₂ í byrjun'];
const AL_USED = ['Al sem eyðist', 'CuCl₂ sem eyðist'];
const AL_FORMED = ['AlCl₃ sem myndast', 'Cu sem myndast'];
const AL_LEFT = ['Al í lokin'];
const AL_END = ['AlCl₃ í lokin', 'Cu í lokin', 'Al í lokin'];
/** The equation left with one coefficient raised: the tools, nothing weighed. */
const AL_TO_LAB = [...AL_OPEN, AL_RAISE_AL, ...AL_NEXT];
const alActs = (count: number): ScreenStep[] => [
  ...AL_TO_LAB,
  ...Array.from({ length: count }, () => AL_ACT).flat(),
];
const AL_TO_MOLAR = [...alActs(4), ...AL_PICK];
const AL_TO_START = [...AL_TO_MOLAR, ...alType(...AL_MOLAR)];
const AL_TO_LIMITING = [...AL_TO_START, ...alType(...AL_START)];
const AL_TO_PREDICTION = [...AL_TO_LIMITING, ...AL_PICK];
const AL_TO_USED = [...AL_TO_PREDICTION, ...AL_PREDICT];
const AL_TO_FORMED = [...AL_TO_USED, ...alType(...AL_USED)];
const AL_TO_LEFT = [...AL_TO_FORMED, ...alType(...AL_FORMED)];
const AL_TO_END = [...AL_TO_LEFT, ...alType(...AL_LEFT)];
/**
 * The same steps for hópur 3, where the salt is left and its two terms are close: an amount left
 * that was rounded before the subtraction is asked for again there (Siggi, 2026-12-24).
 */
const AL3_TO_LEFT: ScreenStep[] = AL_TO_LEFT.map((step) =>
  step === AL_OPEN[1] ? { clickRole: ['radio', 'Hópur 3:'] } : step
);
/** A typed item of the bench: every field filled wrong, the last one named beside the data. */
const alTypedLoop = (labels: string[], last = false): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: alFill('99', ...labels),
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: last ? 'Sjá niðurstöður' : 'Næsta' },
  typed: true,
  // The lines of the Mæliblað the answer is worked out from sit above the fields.
  together: [[{ css: '[data-data-table]' }, { css: alField(labels[labels.length - 1]) }]],
});
/**
 * Hraðatilraunin (`2-ar/kinetics`), the bench for the class lab Tilraun 2. A pour
 * is a lab action: the clock runs 15 ms to the second, so the longest run (line 1,
 * 138 s) takes about two seconds, and the question opens only when it ends. The
 * waits are for the paths; the loop checks ask for reduced motion, where the
 * reading comes at once. Each item is answered once and left with Næsta.
 */
const HRADA_OPEN: ScreenStep[] = [{ css: '[data-level-card="hradabekkur"]' }];
const HRADA_FIELD = '[data-lab-controls] [data-lab-field] input';
const hradaPour = (seconds: number): ScreenStep[] => [
  WAIT_GUARD,
  { css: '[data-lab-action]' },
  { wait: seconds * 15 + 300 },
];
const HRADA_TYPE: ScreenStep[] = [
  { fill: [HRADA_FIELD, '1'] },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const HRADA_PICK: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const HRADA_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const HRADA_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  signature: { css: '[data-prediction-question]' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
};
/** Line 1 timed and its 1/t answered: the prediction about line 2. */
const HRADA_TO_FIRST_PREDICTION = [...HRADA_OPEN, ...hradaPour(138), ...HRADA_TYPE];
/** The order in S₂O₃²⁻, before line 3 is timed (34 s). */
const HRADA_TO_THIO = [...HRADA_TO_FIRST_PREDICTION, ...HRADA_PREDICT];
const HRADA_TO_ROWS = [...HRADA_TO_THIO, ...hradaPour(34), ...HRADA_PICK];
const HRADA_TO_SECOND_PREDICTION = [...HRADA_TO_ROWS, ...HRADA_PICK];
/** The order in H⁺, before line 5 is timed (66 s). */
const HRADA_TO_ACID = [...HRADA_TO_SECOND_PREDICTION, ...HRADA_PREDICT];
const HRADA_TO_LAW = [...HRADA_TO_ACID, ...hradaPour(66), ...HRADA_PICK];
const HRADA_TO_CONSTANT = [...HRADA_TO_LAW, ...HRADA_PICK];
const HRADA_TO_MEAN = [...HRADA_TO_CONSTANT, ...HRADA_TYPE];
/**
 * Kanna in `1-ar/molmassi`: four predictions, each answered and left with
 * Áfram, then Mólvogin, a balance that also counts moles. A weighing there is a
 * lab action, not a commit: focus stays on Vigta for the next try, so the
 * balance is held as paths and the predictions as loops.
 */
// Útfellingarhvörf's Kanna opens on five predictions (2026-12-23); the pouring
// bench comes after them.
const UTF_KANNA_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const utfKannaPast = (steps: number): ScreenStep[] => [
  { clickRole: ['button', 'Kanna'] },
  ...Array.from({ length: steps }, () => UTF_KANNA_PREDICT).flat(),
];
// "Helltu saman" is a lab action: it takes no press within 400 ms of appearing
// or of a new pair.
const UTF_KANNA_BENCH: ScreenStep[] = [...utfKannaPast(5), WAIT_GUARD];
const UTF_KANNA_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  signature: { css: '[data-prediction-question]' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
};
// Part 1 opens on Reglublaðið (2026-12-23): five rules written from the salts
// of the glasses, the sheet beside the book's table, then the three equations.
// A rule is a word (the radio's second line names it apart) and its exceptions.
type UtfRuleWord = 'leysast upp í vatni' | 'mynda botnfall';
const utfRuleParts = (word: UtfRuleWord, ...exceptions: string[]): ScreenStep[] => [
  { clickRole: ['radio', word] },
  ...exceptions.map((ion): ScreenStep => ({ clickRole: ['checkbox', ion] })),
];
/** The right rule of each of the five, in the book's order. */
const UTF_RULES: ScreenStep[][] = [
  utfRuleParts('leysast upp í vatni'),
  utfRuleParts('leysast upp í vatni'),
  utfRuleParts('leysast upp í vatni', 'Ag⁺', 'Pb²⁺'),
  utfRuleParts('leysast upp í vatni', 'Ba²⁺', 'Sr²⁺'),
  utfRuleParts('mynda botnfall', 'Na⁺', 'K⁺'),
];
const utfSkiljaPast = (rules: number): ScreenStep[] => [
  { clickRole: ['button', '1. Leysnireglur og jónajöfnur'] },
  ...UTF_RULES.slice(0, rules).flatMap((rule): ScreenStep[] => [
    ...rule,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] },
  ]),
];
// The table page's Áfram and each rung's ignore a press within 400 ms of appearing.
const UTF_SKILJA_TABLE: ScreenStep[] = [...utfSkiljaPast(5), WAIT_GUARD];
const UTF_SKILJA_LADDER: ScreenStep[] = [
  ...UTF_SKILJA_TABLE,
  { clickRole: ['button', 'Áfram'] },
  { wait: 500 },
];
// Hvað er í glösunum? (2026-12-23): three puzzles of glasses that have lost
// their labels. A browser's first run deals the same glasses every time, so the
// paths can say what each holds. Naming the glasses in the order the task lists
// the solutions is wrong for every glass of every puzzle on that deal.
const GLOSIN_OPEN: ScreenStep[] = [{ css: '[data-phase-card="glosin"]' }, SETTLE];
const GLOSIN_LISTED = [
  ['NaCl', 'Na₂CO₃', 'NaNO₃'],
  ['Pb(NO₃)₂', 'Ba(NO₃)₂', 'Mg(NO₃)₂', 'KNO₃'],
  ['Ba(NO₃)₂', 'MgCl₂', 'MgSO₄', 'Na₂SO₄'],
];
/** What glass A, B, C (and D) hold on the first deal. */
const GLOSIN_HELD = [
  ['NaNO₃', 'NaCl', 'Na₂CO₃'],
  ['Ba(NO₃)₂', 'Pb(NO₃)₂', 'KNO₃', 'Mg(NO₃)₂'],
  ['MgCl₂', 'Na₂SO₄', 'Ba(NO₃)₂', 'MgSO₄'],
];
const glosinName = (formulas: string[]): ScreenStep[] =>
  formulas.map((formula, glass): ScreenStep => ({
    select: [`select[aria-label="Lausnin í glasi ${'ABCD'[glass]}"]`, formula],
  }));
// A pour is a lab action: it takes no press within 400 ms of appearing.
const glosinPour = (glass: string, reagent: string): ScreenStep[] => [
  { clickRole: ['button', `Glas ${glass}, ${reagent}: óprófað`] },
  WAIT_GUARD,
  { clickRole: ['button', 'Helltu saman'] },
];
const GLOSIN_CHECK: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, WAIT_GUARD];
/** `count` puzzles named right at once and left. */
const glosinPast = (count: number): ScreenStep[] => [
  ...GLOSIN_OPEN,
  ...GLOSIN_HELD.slice(0, count).flatMap((held, i): ScreenStep[] => [
    ...glosinName(held),
    ...GLOSIN_CHECK,
    { clickRole: ['button', i === 2 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
];
const glosinLoop = (puzzle: number): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: glosinName(GLOSIN_LISTED[puzzle]),
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: puzzle === 2 ? 'Sjá niðurstöður' : 'Næsta' },
});
const MOL_KANNA_OPEN: ScreenStep[] = [{ css: '[data-level-card="kanna"]' }];
const MOL_KANNA_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const molKannaPast = (steps: number): ScreenStep[] => [
  ...MOL_KANNA_OPEN,
  ...Array.from({ length: steps }, () => MOL_KANNA_PREDICT).flat(),
];
const MOL_KANNA_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  signature: { css: '[data-prediction-question]' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
};
const molvogWeigh = (grams: string): ScreenStep[] => [
  { fill: ['[data-lab-controls] input', grams] },
  WAIT_GUARD,
  { clickRole: ['button', 'Vigta'] },
];
const MOLVOG_TWO_MOLES: ScreenStep[] = [
  ...molKannaPast(4),
  ...molvogWeigh('12,01'),
  { clickRole: ['radio', 'Súkrósi'] },
  ...molvogWeigh('342,3'),
];
/**
 * Parts 1 to 3 of the same game: a number typed into the level's one field. No
 * molar mass reaches 5000 g/mól, and no amount here is 99999 of its unit, so
 * both are wrong on every item. A wrong first try offers `Reyna aftur` beside
 * `Næsta`; the answer comes with the second.
 */
const MOL_FIELD = { 1: '#molmassi-l1-answer', 2: '#molmassi-l2-answer', 3: '#molmassi-l3-answer' };
const MOL_WRONG = { 1: '5000', 2: '99999', 3: '99999' };
/**
 * What the answer is typed from. In part 2 that is the question: the card of
 * conversion factors stands above it, so the question is against the field.
 */
const MOL_DATA = { 1: '[data-item-start]', 2: '#molmassi-l2-question', 3: '[data-item-start]' };
type MolLevel = 1 | 2 | 3;
const MOL_OPEN: Record<MolLevel, ScreenStep[]> = {
  // Three teaching pages, then the ten.
  1: [
    { css: '[data-level-card="1"]' },
    { clickRole: ['button', 'Áfram'] },
    { clickRole: ['button', 'Áfram'] },
    { clickRole: ['button', 'Byrja'] },
  ],
  // One teaching page the first time in.
  2: [{ css: '[data-level-card="2"]' }, { clickRole: ['button', 'Byrja'] }],
  3: [{ css: '[data-level-card="3"]' }],
};
const molWrong = (level: MolLevel): ScreenStep[] => [
  { fill: [MOL_FIELD[level], MOL_WRONG[level]] },
  { clickRole: ['button', 'Athuga'] },
];
/** Wrong twice: the answer and the worked solution are out. */
const molWrongTwice = (level: MolLevel): ScreenStep[] => [
  ...molWrong(level),
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  // The field keeps what was typed, and Athuga waits 400 ms after Reyna aftur.
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
/** Past `items` items, each answered wrong once and left with Næsta. */
const molPast = (level: MolLevel, items: number): ScreenStep[] =>
  Array.from({ length: items }, (): ScreenStep[] => [
    ...molWrong(level),
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] },
    // Athuga waits 400 ms after Næsta.
    WAIT_GUARD,
  ]).flat();
/** The whole run, to the result screen. */
const molToResult = (level: MolLevel, items: number): ScreenStep[] => [
  ...MOL_OPEN[level],
  ...molPast(level, items - 1),
  ...molWrong(level),
  WAIT_GUARD,
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
const molLoop = (level: MolLevel, viewports: LoopViewport[]): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ fill: [MOL_FIELD[level], MOL_WRONG[level]] }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: MOL_DATA[level] }, { css: MOL_FIELD[level] }]],
  viewports,
  typed: true,
});
/**
 * A count of particles has two fields, the digits and a power of ten. Enter in the digits goes
 * to the power while that is empty, so both are filled: 9,9 × 10⁵ is wrong on every item.
 */
const MOL_COUNT_WRONG = (level: 2 | 3): ScreenStep[] => [
  { fill: [MOL_FIELD[level], '9,9'] },
  { fill: ['input[aria-label="Veldisvísir"]', '5'] },
];
/** Orkurit með mörgum skrefum in Hvarfhraði: its page, and item n reached by first options. */
const ORKURIT_OPEN: ScreenStep[] = [{ css: '[data-level-card="orkurit"]' }, { wait: 300 }];
const ORKURIT_CHECK: ScreenStep[] = [{ clickRole: ['button', 'Athuga'] }, { wait: 500 }];
const ORKURIT_ANSWERS: ScreenStep[] = [
  { css: '[role="radio"]' },
  { css: '[role="checkbox"]' },
  { css: '[role="checkbox"]' },
  { css: '[role="radio"]' },
  { fill: ['[data-lab-field] input', '1'] },
  { fill: ['[data-lab-field] input', '1'] },
  { fill: ['[data-lab-field] input', '1'] },
];
/** Leystu á blaði, the same in every game that has it: task n, with the answer open. */
const BLAD_OPEN: ScreenStep[] = [{ css: '[data-level-card="blad"]' }, { wait: 450 }];
const BLAD_ANSWER: ScreenStep[] = [{ clickRole: ['button', 'Sjá lausnina'] }, { wait: 500 }];
const bladAnswer = (n: number): ScreenStep[] => [
  ...BLAD_OPEN,
  ...Array.from({ length: n - 1 }, (): ScreenStep[] => [
    ...BLAD_ANSWER,
    { clickRole: ['button', 'Næsta'] },
    { wait: 450 },
  ]).flat(),
  ...BLAD_ANSWER,
];
const BLAD_PATHS = [
  { name: 'Blað — verkefni', steps: BLAD_OPEN },
  { name: 'Blað — lausn 1', steps: bladAnswer(1) },
  { name: 'Blað — lausn 2', steps: bladAnswer(2) },
  { name: 'Blað — lausn 3', steps: bladAnswer(3) },
  {
    name: 'Blað — lokið',
    steps: [...bladAnswer(3), { clickRole: ['button', 'Sjá niðurstöður'] }, { wait: 300 }],
  },
] satisfies { name: string; steps: ScreenStep[] }[];
const orkuritItem = (n: number): ScreenStep[] => [
  ...ORKURIT_OPEN,
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
  ...ORKURIT_ANSWERS.slice(0, n - 1).flatMap((answer): ScreenStep[] => [
    answer,
    ...ORKURIT_CHECK,
    { clickRole: ['button', 'Næsta'] },
    { wait: 500 },
  ]),
];

/** Hvar eru flest atóm?: past its page. No sample holds 0,01 mól of atoms. */
const MOL_FLEST_OPEN: ScreenStep[] = [
  { css: '[data-level-card="flest"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const MOL_FLEST_FIELD = '[data-lab-field] input';
const MOL_FLEST_WRONG: ScreenStep[] = [
  { css: '[role="radio"]' },
  { fill: [MOL_FLEST_FIELD, '0,01'] },
];
const molFlestPast = (items: number): ScreenStep[] =>
  Array.from({ length: items }, (): ScreenStep[] => [
    ...MOL_FLEST_WRONG,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] },
    WAIT_GUARD,
  ]).flat();
/** Jónir í lausn: past its page. Two blanks first, then numbers; 9 and 0,01 are never right. */
const LAUSNIR_JONIR_OPEN: ScreenStep[] = [
  { css: '[data-level-card="jonir"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const JONIR_BLANKS = (n: 1 | 2): ScreenStep[] =>
  Array.from({ length: n }, (_, i) => ({
    fill: [`[data-blanks] input:nth-of-type(${i + 1})`, '9'] as [string, string],
  }));
const JONIR_NUMBER: ScreenStep[] = [{ fill: [MOL_FLEST_FIELD, '0,01'] }];
/** The wrong entry for each of the eight items, in their order. */
const JONIR_WRONG: ScreenStep[][] = [
  JONIR_BLANKS(2),
  JONIR_BLANKS(2),
  JONIR_NUMBER,
  JONIR_NUMBER,
  JONIR_BLANKS(1),
  JONIR_NUMBER,
  JONIR_NUMBER,
  JONIR_NUMBER,
];
const jonirPast = (items: number): ScreenStep[] =>
  JONIR_WRONG.slice(0, items).flatMap((wrong) => [
    ...wrong,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] },
    WAIT_GUARD,
  ]);
const jonirLoop = (item: number, control: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: JONIR_WRONG[item],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: '[data-item-start]' }, { css: control }]],
  viewports: ['android', 'iphone', 'se'],
  typed: true,
});
const MOL_FLEST_LOOP: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: MOL_FLEST_WRONG,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: '[role="radiogroup"]' }, { css: MOL_FLEST_FIELD }]],
  viewports: ['android', 'iphone', 'se'],
  typed: true,
};
/** The same item left by `Reyna aftur`, checked again, and then by `Næsta`. */
const molRetryLoop = (level: MolLevel, viewports: LoopViewport[]): LoopCheck => ({
  ...molLoop(level, viewports),
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, WAIT_GUARD],
    next: { role: 'button', name: 'Næsta' },
  },
});

/**
 * Parts 1 to 3 of Takmarkandi hvarfefni (`1-ar/takmarkandi`), on the one interface since
 * 2026-12-23. Every level deals its items in a shuffled order, so no path counts on a right
 * answer. Part 1 and the first step of each part 3 problem are a choice of two with one try.
 * Part 2 and the other two steps of a part 3 problem take a typed number: no count is 9999 and
 * no mass or percentage is 0,001, so each is wrong on every item. A wrong first try offers
 * `Reyna aftur` beside `Næsta`; the answer comes with the second.
 */
type TakTyped = 2 | 3;
const TAK_FIELD = { 2: '#takmarkandi-l2-answer', 3: '#takmarkandi-l3-answer' };
const TAK_WRONG = { 2: '9999', 3: '0,001' };
const TAK_OPEN: Record<1 | 2 | 3, ScreenStep[]> = {
  // One teaching page, then the eight.
  1: [{ css: '[data-level-card="1"]' }, { clickRole: ['button', 'Byrja'] }],
  2: [{ css: '[data-level-card="2"]' }],
  // One page on the three words and an example, then the fifteen steps.
  3: [{ css: '[data-level-card="3"]' }, { clickRole: ['button', 'Byrja'] }],
};
/** A choice of two: the first option, checked. One try, so the verdict offers Næsta alone. */
const TAK_PICK: ScreenStep[] = [{ css: '[role="radio"]' }, { clickRole: ['button', 'Athuga'] }];
/** On from a verdict. Athuga waits 400 ms after Næsta. */
const TAK_ON: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Næsta'] }, WAIT_GUARD];
const takWrong = (level: TakTyped): ScreenStep[] => [
  { fill: [TAK_FIELD[level], TAK_WRONG[level]] },
  { clickRole: ['button', 'Athuga'] },
];
/** Wrong twice: the answer is out, with the worked solution where the item has one. */
const takWrongTwice = (level: TakTyped): ScreenStep[] => [
  ...takWrong(level),
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  // The field keeps what was typed, and Athuga waits 400 ms after Reyna aftur.
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
/** Past `items` items of part 1 or 2, each answered once and left with Næsta. */
const takPast = (level: 1 | 2, items: number): ScreenStep[] =>
  Array.from({ length: items }, (): ScreenStep[] => [
    ...(level === 1 ? TAK_PICK : takWrong(2)),
    ...TAK_ON,
  ]).flat();
/** The whole of part 1 or 2, to the result screen. */
const takToResult = (level: 1 | 2): ScreenStep[] => [
  ...TAK_OPEN[level],
  ...takPast(level, 7),
  ...(level === 1 ? TAK_PICK : takWrong(2)),
  WAIT_GUARD,
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
/** A part 3 problem is three steps: the choice, the theoretical yield, the percent yield. */
const TAK_L3_TO_YIELD = [...TAK_OPEN[3], ...TAK_PICK, ...TAK_ON];
const TAK_L3_TO_PERCENT = [...TAK_L3_TO_YIELD, ...takWrong(3), ...TAK_ON];
/** One problem, each step answered once, to its last verdict. */
const TAK_L3_PROBLEM = [...TAK_PICK, ...TAK_ON, ...takWrong(3), ...TAK_ON, ...takWrong(3)];
/** A choice of two, read off `data`: the equation in part 1, the masses in part 3. */
const takChoiceLoop = (data: string, viewports: LoopViewport[]): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: data }, { role: 'button', name: 'Athuga' }]],
  viewports,
});
/** A number typed from `data`, which stays against the field with the keyboard up. */
const takTypedLoop = (level: TakTyped, data: string, viewports: LoopViewport[]): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ fill: [TAK_FIELD[level], TAK_WRONG[level]] }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: data }, { css: TAK_FIELD[level] }]],
  viewports,
  typed: true,
});
/** Byrjun, breyting, lok: past its page. Four steps a problem; nothing changes by 99 mól. */
const TAK_TABLE_OPEN: ScreenStep[] = [
  { css: '[data-level-card="moltafla"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const takRowWrong = (columns: number): ScreenStep[] =>
  Array.from({ length: columns }, (_, index) => ({
    fill: [`[data-mole-table] td:nth-of-type(${index + 1}) input`, '99'] as [string, string],
  }));
const TAK_GRAMS_WRONG: ScreenStep[] = [{ fill: ['[data-lab-field] input', '9999'] }];
/** The steps of a problem with so many substances, each answered once and left. */
const takTableSteps = (columns: number): ScreenStep[][] =>
  [
    [{ css: '[role="radio"]' }] as ScreenStep[],
    takRowWrong(columns),
    takRowWrong(columns),
    TAK_GRAMS_WRONG,
  ].map((answer) => [...answer, { clickRole: ['button', 'Athuga'] }, ...TAK_ON]);
/** To the third problem, the first with four columns, and so many steps into it. */
const takTableThird = (steps: number): ScreenStep[] => [
  ...TAK_TABLE_OPEN,
  ...takTableSteps(3).flat(),
  ...takTableSteps(3).flat(),
  ...takTableSteps(4).slice(0, steps).flat(),
];
const takTableLoop = (answer: ScreenStep[], field: string, typed: boolean): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  together: [[{ css: '[data-mole-table]' }, { css: field }]],
  viewports: ['android', 'iphone', 'se'],
  ...(typed ? { typed } : {}),
});
/** The same item left by `Reyna aftur`, checked again, and then by `Næsta`. */
const takRetryLoop = (level: TakTyped, data: string, viewports: LoopViewport[]): LoopCheck => ({
  ...takTypedLoop(level, data, viewports),
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, WAIT_GUARD],
    next: { role: 'button', name: 'Næsta' },
  },
});

/**
 * Einingakeðjan (`1-ar/einingakedjan`), on the one interface since 2026-12-22.
 * A card of the pool is named by part of its accessible name, and `ekChain`
 * places cards in order: a name that starts with `~` is turned over once placed.
 * `EK_RUN` carries a chain to its outcome, and `ekSolved` adds `Næsta`. A set
 * that asks for a prediction first (part 2) takes the `EK_PREDICT` steps between.
 */
const ekCard = (name: string) => `button[aria-label^="Bæta við hlutfalli"][aria-label*="${name}"]`;
const ekChain = (...cards: string[]): ScreenStep[] =>
  cards.flatMap((card, i): ScreenStep[] =>
    card.startsWith('~')
      ? [
          { css: ekCard(card.slice(1)) },
          { css: `button[aria-label="Snúa við hlutfalli númer ${i + 1}"]` },
        ]
      : [{ css: ekCard(card) }]
  );
const ekOpen = (set: string): ScreenStep[] => [{ css: `[data-phase-card="${set}"]` }];
const EK_MG = ': 24,31 g Mg';
const EK_ATOMS = 'atóm Mg jafngildir';
const EK_MGO = ': 40,30 g MgO';
const EK_EQUATION = '2 mól Mg jafngildir 2 mól MgO';
const EK_A1 = ekChain(`~${EK_MG}`, EK_ATOMS);
const EK_B1 = ekChain(`~${EK_MG}`, `~${EK_EQUATION}`, EK_MGO);
// A pick is ignored for 400 ms after the question comes up.
const EK_PREDICT: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { css: '[role="radiogroup"] [role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
];
// The steps come one at a time, 1,2 s apart; the outcome follows the last by 0,6 s.
const EK_SHOW_ALL: ScreenStep[] = [
  WAIT_GUARD,
  { clickRole: ['button', 'Sýna öll skrefin strax'] },
  { wait: 1200 },
];
const EK_RUN: ScreenStep[] = [{ clickRole: ['button', 'Athuga'] }, ...EK_SHOW_ALL];
const EK_NEXT: ScreenStep[] = [{ clickRole: ['button', 'Næsta'] }, WAIT_GUARD];
const ekPredicted = (...cards: string[]): ScreenStep[] => [
  ...ekChain(...cards),
  ...EK_PREDICT,
  ...EK_SHOW_ALL,
  ...EK_NEXT,
];
const ekSolved = (...cards: string[]): ScreenStep[] => [
  ...ekChain(...cards),
  ...EK_RUN,
  ...EK_NEXT,
];
// Part 2's first problem with the molar mass the wrong way up: the chain fails at
// its one step, which shows after 1,2 s, and the repair is asked for 0,6 s later.
const EK_BROKEN: ScreenStep[] = [
  ...ekOpen('aefa'),
  ...ekChain(EK_MG),
  ...EK_PREDICT,
  { wait: 3000 },
];
const ekRepair = (label: string): ScreenStep[] => [
  { clickRole: ['radio', label] },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
];
// The five problems of "Keðjur með mólstyrk", in order, and the two with titration.
const EK_ML_TO_L = '~: 1000 mL';
const EK_SOLUTIONS: ScreenStep[][] = [
  ekSolved(EK_ML_TO_L, '0,100 mól NaOH'),
  ekSolved(EK_ML_TO_L, '0,100 mól NaCl', ': 58,44 g NaCl'),
  ekSolved(
    '~: 1000 mg',
    '~: 100,09 g CaCO₃',
    '~1 mól CaCO₃ jafngildir 2 mól HCl',
    '~0,100 mól HCl'
  ),
  ekSolved(EK_ML_TO_L, '0,100 mól KI', '~2 mól KI jafngildir 1 mól PbI₂', ': 461,01 g PbI₂'),
];
const EK_TITRATION: ScreenStep[] = [{ query: '?sett=titrun' }];

/**
 * Sýrufastinn (`3-ar/syrufastinn`): the steps that carry a path through Kanna's
 * three measurements, on through its guess, and past part 2's first step, where a
 * second wrong x prints it and opens the check on it and the pH field.
 */
const SYRUFASTINN_MEASURED: ScreenStep[] = [
  { clickRole: ['button', 'Kanna'] },
  { clickRole: ['button', '1,000 M'] },
  { clickRole: ['button', '0,100 M'] },
  { clickRole: ['button', '0,010 M'] },
];
const SYRUFASTINN_SEEN: ScreenStep[] = [
  ...SYRUFASTINN_MEASURED,
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  { clickRole: ['radio', 'Sama gildi í öllum lausnunum'] },
  { clickRole: ['button', 'Sjá hvað gerist'] },
];
const SYRUFASTINN_X_PRINTED: ScreenStep[] = [
  { clickRole: ['button', '2. pH veikrar sýru'] },
  { fill: ['#answer-x', '99'] },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
/** Part 3: `count` problems each answered wrong once and left with Næsta. */
const syrufastinnApplyWrong = (count: number): ScreenStep[] =>
  Array.from({ length: count }, (): ScreenStep[] => [
    { fill: ['#apply-answer', '99'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] },
  ]).flat();

// Stuðpúðasmíði. `change` base molecules added to (or, below zero, taken from) part 1's flask.
const bufferBase = (change: number): ScreenStep[] =>
  Array.from({ length: Math.abs(change) }, (): ScreenStep => ({
    clickRole: ['button', change > 0 ? 'Bæta við basasameind' : 'Fjarlægja basasameind'],
  }));
// Parts 2 and 3 past their teaching page, and then with the first puzzle's
// earlier steps answered right: fosfat at pH 7,40 against pKa 7,20.
const BUFFER_PART2: ScreenStep[] = [
  { clickRole: ['button', '2. Henderson-Hasselbalch-jafnan'] },
  { wait: 400 },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const BUFFER_PART2_RATIO: ScreenStep[] = [
  ...BUFFER_PART2,
  { clickRole: ['radio', 'Hærra'] },
  { clickRole: ['button', 'Athuga'] },
];
const BUFFER_PART2_MASS: ScreenStep[] = [
  ...BUFFER_PART2_RATIO,
  { fill: ['#buffer-l2-ratio', '1,585'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
const BUFFER_PART3: ScreenStep[] = [
  { clickRole: ['button', '3. Stuðpúði úr stofnlausnum'] },
  { wait: 400 },
  { clickRole: ['button', 'Byrja'] },
  { wait: 300 },
];
const BUFFER_PART3_MOLES: ScreenStep[] = [
  ...BUFFER_PART3,
  { fill: ['#buffer-l3-ratio', '1,585'] },
  { clickRole: ['button', 'Athuga'] },
];
const BUFFER_PART3_VOLUMES: ScreenStep[] = [
  ...BUFFER_PART3_MOLES,
  { fill: ['#buffer-l3-acid-moles', '0,00387'] },
  { fill: ['#buffer-l3-base-moles', '0,00613'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];

/**
 * Lengsta keðjan (`2-ar/organic-nomenclature`). The first drawing of every run is the
 * same one, unmirrored: three carbons in a row with two more below the middle one, so
 * its carbons can be named by their place (`row-column`). The later drawings are drawn
 * at random and cannot be recorded.
 */
const kedjaCarbon = (id: string): ScreenStep => ({ css: `[data-cell="${id}"]` });
const KEDJA_OPEN: ScreenStep[] = [{ css: '[data-level-card="chain"]' }];
const KEDJA_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const KEDJA_TO_ITEM = [...KEDJA_OPEN, ...KEDJA_PREDICT, ...KEDJA_PREDICT];
/** The straight row: a chain, but not the longest. */
const KEDJA_STRAIGHT_ROW = ['0-0', '0-1', '0-2'].map(kedjaCarbon);
const KEDJA_TO_NUMBERING = [
  ...KEDJA_TO_ITEM,
  ...['0-0', '0-1', '1-1', '2-1'].map(kedjaCarbon),
  { clickRole: ['button', 'Athuga'] } as ScreenStep,
];
const KEDJA_TO_NAME = [
  ...KEDJA_TO_NUMBERING,
  kedjaCarbon('0-0'),
  { clickRole: ['button', 'Athuga'] } as ScreenStep,
];
/** 3-metýlbútan: the number the other end gives, so the name is wrong. */
const KEDJA_WRONG_NAME: ScreenStep[] = [
  { clickRole: ['button', '3'] },
  { clickRole: ['button', 'metýl'] },
  { clickRole: ['button', 'bútan'] },
];

/**
 * Ólíkir hliðarhópar and Hringir in the same game: six drawn molecules each, in a fixed
 * order and never mirrored, so every item can be recorded. A carbon is named by its
 * number in the drawing's data and a part of the name by its text.
 */
interface NafnItem {
  /** The carbons of the chain or ring the name is built on. */
  parent: number[];
  /** The carbon that gets 1, and on a ring the one that gets 2. None where no number is asked. */
  taps: number[];
  /** The parts of the right name, left to right. */
  chips: string[];
}
const nafnCarbon = (id: number): ScreenStep => ({ css: `[data-atom="${id}"]` });
const nafnChip = (label: string): ScreenStep => ({ css: `[data-chip="${label}"]` });
const NAFN_CHECK: ScreenStep = { clickRole: ['button', 'Athuga'] };
const NAFN_GROUPS: NafnItem[] = [
  { parent: [0, 1, 2, 4, 7, 8, 9], taps: [0], chips: ['4', 'etýl', '3', 'metýl', 'hept', 'an'] },
  { parent: [0, 1, 3, 4, 5, 6, 7], taps: [0], chips: ['5', 'etýl', '2', 'metýl', 'hept', 'an'] },
  { parent: [0, 1, 2, 4, 5, 6, 7], taps: [7], chips: ['3', 'etýl', '5', 'metýl', 'hept', 'an'] },
  { parent: [0, 1, 4, 5, 6, 7], taps: [0], chips: ['4', 'etýl', '2,2', 'dímetýl', 'hex', 'an'] },
  { parent: [0, 1, 3, 4, 6, 7], taps: [0], chips: ['4', 'etýl', '2,4', 'dímetýl', 'hex', 'an'] },
  { parent: [0, 1, 2, 7, 8, 9], taps: [9], chips: ['4,4', 'díetýl', '2', 'metýl', 'hex', 'an'] },
];
const NAFN_RINGS: NafnItem[] = [
  { parent: [1, 2, 3, 4, 5], taps: [], chips: ['engin tala', 'metýl', 'hringpent', 'an'] },
  { parent: [1, 2, 3, 4, 5], taps: [1, 5], chips: ['1,2', 'dímetýl', 'hringpent', 'an'] },
  {
    parent: [2, 3, 4, 6, 7, 8],
    taps: [2, 3],
    chips: ['1', 'etýl', '3', 'metýl', 'hringhex', 'an'],
  },
  {
    parent: [1, 2, 3, 4, 8, 9],
    taps: [1, 2],
    chips: ['1', 'metýl', '4', 'própýl', 'hringhex', 'an'],
  },
  { parent: [1, 2, 3, 6, 7, 8], taps: [3, 2], chips: ['1,1,3', 'trímetýl', 'hringhex', 'an'] },
  { parent: [0, 1, 2, 3, 8, 9], taps: [9], chips: ['3', 'hringbútýl', 'hex', 'an'] },
];
/**
 * Tvítengi og þrítengi and Bensen: the same three steps. A tengi's number is a part of its
 * own, before the ending, and `engin tala` is offered there as anywhere.
 */
const NAFN_BONDS: NafnItem[] = [
  { parent: [0, 1, 2, 3, 4], taps: [0], chips: ['3', 'etýl', 'pent', '1', 'en'] },
  { parent: [0, 1, 3, 4, 5, 6], taps: [0], chips: ['2', 'metýl', 'hex', '3', 'en'] },
  { parent: [0, 1, 2, 3, 4], taps: [0], chips: ['4,4', 'dímetýl', 'pent', '2', 'ýn'] },
  { parent: [0, 1, 2, 4, 5, 6], taps: [0], chips: ['3', 'metýl', 'hexa', '1,4', 'díen'] },
  { parent: [0, 1, 2, 3, 4, 5], taps: [0], chips: ['hex', '1', 'en', '3', 'ýn'] },
  {
    parent: [1, 2, 3, 4, 5, 6],
    taps: [3, 2],
    chips: ['3', 'metýl', 'hringhex', 'engin tala', 'en'],
  },
];
const NAFN_BENZENE: NafnItem[] = [
  { parent: [2, 3, 4, 5, 6, 7], taps: [], chips: ['engin tala', 'etýl', 'bensen'] },
  { parent: [1, 2, 3, 4, 6, 7], taps: [1, 2], chips: ['1,4', 'dímetýl', 'bensen'] },
  { parent: [2, 3, 4, 5, 6, 8], taps: [2, 8], chips: ['1', 'etýl', '3', 'metýl', 'bensen'] },
  { parent: [4, 5, 6, 7, 8, 11], taps: [4, 11], chips: ['1', 'bútýl', '3', 'etýl', 'bensen'] },
  { parent: [0, 1, 2, 3, 10, 11, 12], taps: [0], chips: ['4', 'fenýl', 'hept', 'an'] },
  {
    parent: [0, 1, 3, 4, 11, 12, 13],
    taps: [0],
    chips: ['4', 'fenýl', '2', 'metýl', 'hept', 'an'],
  },
];
/**
 * Alkóhól, aldehýð og ketón and Karboxýlsýrur og esterar: the same three steps again. An
 * oxygen is a letter in the drawing and no button, so a carbon keeps the number it has in
 * the drawing's data, which counts the oxygens too. The group the name ends on has a part
 * for its number, with `engin tala` offered there, and a part for its ending.
 */
const NAFN_ALCOHOLS: NafnItem[] = [
  { parent: [0, 1, 2, 4], taps: [4], chips: ['bút', 'an', '2', 'ól'] },
  { parent: [0, 1, 3, 4], taps: [4], chips: ['3', 'metýl', 'bút', 'an', '1', 'ól'] },
  { parent: [1, 2, 4, 5], taps: [1], chips: ['bút', 'an', '1,2', 'díól'] },
  { parent: [0, 1, 2, 4], taps: [4], chips: ['2', 'metýl', 'bút', 'an', 'engin tala', 'al'] },
  {
    parent: [1, 2, 3, 4, 5],
    taps: [5, 1],
    chips: ['2', 'metýl', 'hringpent', 'an', 'engin tala', 'on'],
  },
  { parent: [0, 1, 3, 4, 6], taps: [6], chips: ['4', 'hýdroxý', 'pent', 'an', '2', 'on'] },
];
const NAFN_ACIDS: NafnItem[] = [
  { parent: [0, 1, 2, 3], taps: [], chips: ['bút', 'an', 'engin tala', 'sýra'] },
  { parent: [0, 1, 3, 4], taps: [4], chips: ['3', 'metýl', 'bút', 'an', 'engin tala', 'sýra'] },
  { parent: [0, 1], taps: [], chips: ['etýl', 'et', 'an', 'engin tala', 'at'] },
  {
    parent: [0, 1, 3],
    taps: [3],
    chips: ['etýl', '2', 'metýl', 'próp', 'an', 'engin tala', 'at'],
  },
  { parent: [0, 1, 3, 4], taps: [4], chips: ['3', 'hýdroxý', 'bút', 'an', 'engin tala', 'sýra'] },
  { parent: [0, 1, 3, 4, 5], taps: [5], chips: ['4', 'oxó', 'pent', 'an', 'engin tala', 'sýra'] },
];
/**
 * Halógenar og greinóttir hliðarhópar and Eterar, amín og amíð (EFNA3LÍ05): the same three
 * steps, with a prediction before some of the molecules. `N` is a number like the others.
 */
const NAFN_HALOGENS: NafnItem[] = [
  { parent: [0, 1, 3, 4], taps: [0], chips: ['2', 'klór', 'bút', 'an'] },
  { parent: [0, 1, 3, 4, 5], taps: [0], chips: ['2', 'bróm', '4', 'metýl', 'pent', 'an'] },
  { parent: [0, 1, 2, 3], taps: [0], chips: ['4,4', 'díflúor', 'bút', '1', 'en'] },
  {
    parent: [1, 2, 3, 4, 8, 9],
    taps: [4, 8],
    chips: ['1', 'ísóprópýl', '4', 'metýl', 'hringhex', 'an'],
  },
  {
    parent: [4, 5, 6, 7, 9, 10],
    taps: [4, 5],
    chips: ['1', 'tert-bútýl', '4', 'klór', 'hringhex', 'an'],
  },
  { parent: [0, 1, 2, 3, 7, 8, 9], taps: [0], chips: ['4', 'ísóprópýl', 'hept', 'an'] },
];
const NAFN_AMINES: NafnItem[] = [
  { parent: [0, 1, 2], taps: [2], chips: ['1', 'metoxý', 'próp', 'an'] },
  { parent: [3, 4, 5, 6, 7], taps: [], chips: ['engin tala', 'etoxý', 'hringpent', 'an'] },
  { parent: [0, 1, 3, 4], taps: [0], chips: ['bút', 'an', '2', 'amín'] },
  { parent: [0, 1, 2], taps: [2], chips: ['N', 'metýl', 'próp', 'an', '1', 'amín'] },
  { parent: [0, 1, 2, 3], taps: [], chips: ['bút', 'an', 'engin tala', 'amíð'] },
  {
    parent: [0, 1, 3, 4],
    taps: [4],
    chips: ['N,3', 'dímetýl', 'bút', 'an', 'engin tala', 'amíð'],
  },
];
type NafnPractice =
  'groups' | 'rings' | 'bonds' | 'benzene' | 'alcohols' | 'acids' | 'halogens' | 'amines';
/** Into a practice and past its one prediction, to the first molecule. */
const nafnOpen = (id: NafnPractice): ScreenStep[] => [
  { css: `[data-level-card="${id}"]` },
  ...KEDJA_PREDICT,
];
/** The chain or ring marked and checked: the numbering opens, or the name where none is asked. */
const nafnToNumbering = (item: NafnItem): ScreenStep[] => [
  ...item.parent.map(nafnCarbon),
  NAFN_CHECK,
  SETTLE,
];
/** Marked and numbered: the name's parts are open. */
const nafnToName = (item: NafnItem): ScreenStep[] => [
  ...nafnToNumbering(item),
  ...(item.taps.length > 0 ? [...item.taps.map(nafnCarbon), NAFN_CHECK, SETTLE] : []),
];
/** One molecule named right at the first try and left with Næsta. */
const nafnPast = (item: NafnItem): ScreenStep[] => [
  ...nafnToName(item),
  ...item.chips.map(nafnChip),
  NAFN_CHECK,
  WAIT_GUARD,
  { css: '[data-practice-actions] button:last-of-type' },
];
/** 4-metýl-3-etýlheptan for 4-etýl-3-metýlheptan: the side groups out of alphabetical order. */
const NAFN_GROUPS_UNORDERED = ['4', 'metýl', '3', 'etýl', 'hept', 'an'].map(nafnChip);
const NAFN_REYNA_AFTUR: ScreenStep = { clickRole: ['button', 'Reyna aftur'] };
/**
 * Steps 1 and 2: the chain, ring or numbering must be right before the next step opens,
 * so a wrong one has Reyna aftur and no Næsta.
 */
const nafnRefused = (answer: ScreenStep[]): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  together: [[{ css: '[data-line-drawing]' }, { role: 'button', name: 'Athuga' }]],
});
/** Step 3: the numbered drawing, the name's parts and Athuga on one screen. */
const nafnNameLoop = (wrong: string[], next = 'Næsta'): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: wrong.map(nafnChip),
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: next },
  together: [
    [
      { css: '[data-line-drawing]' },
      { css: '[data-slot="0"]' },
      { role: 'button', name: 'Athuga' },
    ],
  ],
});

/** Every molecule of a practice named right, with the predictions that stand before some of them. */
const nafnAll = (items: NafnItem[], predictionBefore: number[]): ScreenStep[] =>
  items.flatMap((item, index) => [
    ...(predictionBefore.includes(index) ? KEDJA_PREDICT : []),
    ...nafnPast(item),
  ]);

/**
 * Cis, trans, E og Z in the same game: eight items in a fixed order, a prediction before
 * every second one. An option is found by the name on it or by what its drawing shows. Any
 * answer leads on, since a wrong first try has Næsta beside Reyna aftur.
 */
const FORMS_OPEN: ScreenStep[] = [{ css: '[data-level-card="forms"]' }];
const FORMS_NEXT: ScreenStep[] = [
  NAFN_CHECK,
  WAIT_GUARD,
  { css: '[data-practice-actions] button:last-of-type' },
];
const formsGroup = (side: 'vinstra' | 'hægra', nth: 1 | 2): ScreenStep => ({
  css: `[data-priority-picker] [role="radiogroup"][aria-label*="${side}"] [role="radio"] >> nth=${nth - 1}`,
});
const formsLetter = (letter: 'Z' | 'E'): ScreenStep => ({
  css: `[role="radio"]:has-text("${letter}: ")`,
});
/** The priority the wrong way round on the left, and E: a wrong first try on the first letter item. */
const FORMS_PICKS: ScreenStep[] = [
  formsGroup('vinstra', 2),
  formsGroup('hægra', 1),
  formsLetter('E'),
];
const formsPast = (index: number): ScreenStep[] => [
  ...(index % 2 === 0 ? KEDJA_PREDICT : []),
  ...(index < 4 ? [{ css: `[role="${index % 2 === 0 ? 'checkbox' : 'radio'}"]` }] : FORMS_PICKS),
  ...FORMS_NEXT,
];
/** To an item, past the ones before it and the prediction that opens it, if one does. */
const formsTo = (index: number): ScreenStep[] => [
  ...FORMS_OPEN,
  ...Array.from({ length: index }, (_, before) => formsPast(before)).flat(),
  ...(index % 2 === 0 ? KEDJA_PREDICT : []),
  SETTLE,
];
const formsLoop = (answer: ScreenStep[], next = 'Reyna aftur'): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: next },
});

/**
 * Frá nafni til byggingar: a structure is built on a chain of four or a ring by picking what
 * goes on and pressing a carbon. The names stand in a fixed order.
 */
const STRUCTURE_OPEN: ScreenStep[] = [
  { css: '[data-level-card="structure"]' },
  { clickRole: ['button', 'Byrja'] },
];
const structureTool = (label: string): ScreenStep => ({
  css: `[data-structure-item] button:text-is("${label}")`,
});
const structurePut = (tool: string, carbon: number): ScreenStep[] => [
  structureTool(tool),
  { css: `[data-structure-item] [aria-label^="Kolefni ${carbon}."]` },
];
/** One item left after a wrong first try: CH₃ on carbon 2 is the answer to none of the eight. */
const STRUCTURE_WRONG = structurePut('CH₃', 2);
const structureTo = (index: number): ScreenStep[] => [
  ...STRUCTURE_OPEN,
  ...Array.from({ length: index }, () => [...STRUCTURE_WRONG, ...FORMS_NEXT]).flat(),
  SETTLE,
];
const structureLoop = (answer: ScreenStep[], next = 'Næsta'): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: next },
  // The line above the controls that says what a press did goes at the commit.
  signature: { css: '[data-target-name]' },
  // The name, the structure and Athuga: what is built is held against the name all the way.
  together: [
    [
      { css: '[data-target-name]' },
      { css: '[data-structure-item] [data-line-drawing]' },
      { role: 'button', name: 'Athuga' },
    ],
  ],
});

/**
 * Einingagreining (`1-ar/dimensional-analysis`). Part 3 draws its first
 * challenge at random, so its steps answer whatever kind comes up: a route or a
 * path is chosen where there is one (else the click lands on the explanation
 * box), the first field takes a number that is wrong for every item (on a
 * route item that is the explanation, which the next step overwrites), and the
 * explanation is written.
 */
const DA_L3_ANSWER: ScreenStep[] = [
  { css: 'main [role="radio"], main textarea' },
  { fill: ['main input, main textarea', '999'] },
  { fill: ['main textarea', 'Ég umbreytti einingunum með stuðli.'] },
];
const DA_L3_WRONG: ScreenStep[] = [...DA_L3_ANSWER, { clickRole: ['button', 'Athuga'] }];
/** Past one of Markverðir stafir's counting items: one figure, wrong or right, then Næsta. */
const DA_L0_COUNT_PAST: ScreenStep[] = [
  { css: '[role="radio"]' },
  // Athuga ignores a press within 400 ms of Næsta, and Næsta within 400 ms of appearing.
  { wait: 250 },
  { clickRole: ['button', 'Athuga'] },
  { wait: 250 },
  { clickRole: ['button', 'Næsta'] },
];

/**
 * Lotukerfið (`1-ar/lotukerfid`). Every question is answered by a pick (a cell
 * of the table, an option) or a typed number, then Athuga. `mobile-games.spec.ts`
 * does not seed the shuffle, so its paths pick what every kind of question
 * has: vetni's cell or the first option, and 9 in a field. Right or wrong,
 * Næsta follows.
 */
const LOTU_PART_2: ScreenStep = { clickRole: ['button', '2. Þekkja frumefni'] };
const LOTU_PART_3: ScreenStep = {
  clickRole: ['button', '3. Flokkar og lotubundnir eiginleikar'],
};
const LOTU_PART_1: ScreenStep = { clickRole: ['button', '1. Atómbygging'] };
const LOTU_BYRJA: ScreenStep = { clickRole: ['button', 'Byrja'] };
const LOTU_ATHUGA: ScreenStep = { clickRole: ['button', 'Athuga'] };
/** Part 2: a cell of the table, or an option where the question asks for a name. */
const LOTU_PICK_1: ScreenStep[] = [{ css: 'button[aria-label^="Vetni (H)"], [role="radio"]' }];
const LOTU_PICK_2: ScreenStep[] = [{ css: '[role="radio"]' }];
/** Part 1: the answer field, or a cell where the question is which element. */
const LOTU_PICK_3: ScreenStep[] = [
  { css: '#lotukerfid-answer, button[aria-label^="Vetni (H)"]' },
  { press: '9' },
];
/** A whole run: each question answered once and left. */
const lotuRun = (pick: ScreenStep[], count: number): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    ...pick,
    // Athuga takes no press within 400 ms of Næsta, and Næsta none within 400 ms of appearing.
    { wait: 450 },
    LOTU_ATHUGA,
    { wait: 450 },
    { clickRole: ['button', i === count - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]).flat();
// pH Títrun. Part 1 past its teaching page. Its first question shows three curves in a
// shuffled order, so a path picks one by the description a screen reader hears.
const PH_PART1: ScreenStep[] = [
  { clickRole: ['button', '1. Títrunarferlar og litvísar'] },
  { wait: 400 },
  { clickRole: ['button', 'Byrja'] },
  { wait: 400 },
];
const PH_CURVE_RIGHT: ScreenStep = { clickRole: ['radio', 'pH byrjar lágt (um 1)'] };
const PH_CURVE_WRONG: ScreenStep = { clickRole: ['radio', 'pH byrjar í um 3, hækkar hægt'] };
const PH_CURVE_OTHER_WRONG: ScreenStep = { clickRole: ['radio', 'pH byrjar hátt (um 11)'] };
// `count` of part 1's questions left behind: the first option, whatever it is, then on.
const phPart1Past = (count: number, last = 'Næsta'): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    { css: '[role="radio"]' },
    { wait: 300 },
    { clickRole: ['button', 'Athuga'] },
    { wait: 300 },
    { clickRole: ['button', i === count - 1 ? last : 'Næsta'] },
  ]).flat();
/**
 * Málmatilraunin (`2-ar/redox-reactions`), the bench for the class lab Tilraun 3. The group
 * recorded makes up BaCl₂(aq) from the dihydrate in the jar (Siggi, 2026-12-23): 244,26 g/mól
 * and 2,44 g in 100 mL. The three acts at the
 * mæliflaska are lab actions, held as paths; the eleven graded items and the two predictions
 * are loops. An entry the bench cannot mark is asked for again and uses no try, so the paths
 * type entries it can mark. Each item is answered once and left with Næsta.
 */
const MALMA_OPEN: ScreenStep[] = [
  { css: '[data-level-card="malmabekkur"]' },
  { css: '[data-salt="bacl2"]' },
  { clickRole: ['button', 'Byrja'] },
];
const malmaField = (label: string): string =>
  `[data-lab-controls] [data-lab-field]:has(label:text-is("${label}")) input`;
const MALMA_MOLAR = 'Mólmassi BaCl₂·2H₂O';
const MALMA_GRAMS = 'Massi BaCl₂·2H₂O';
/** The four oxidation numbers, in the order of the fields; the right ones are 0, 2, 2 and 0. */
const MALMA_NUMBERS = ['Mg í Mg(s)', 'Cu í CuCl₂(aq)', 'Mg í MgCl₂(aq)', 'Cu í Cu(s)'];
const malmaNumbers = (values: string[]): ScreenStep[] =>
  MALMA_NUMBERS.map((label, at): ScreenStep => ({ fill: [malmaField(label), values[at]] }));
const MALMA_NEXT: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const MALMA_PICK: ScreenStep[] = [{ css: '[role="radio"]' }, ...MALMA_NEXT];
const MALMA_ACT: ScreenStep[] = [WAIT_GUARD, { css: '[data-lab-action]' }];
const MALMA_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const MALMA_TO_GRAMS: ScreenStep[] = [
  ...MALMA_OPEN,
  { fill: [malmaField(MALMA_MOLAR), '244,26'] },
  ...MALMA_NEXT,
];
const MALMA_TO_FLASK: ScreenStep[] = [
  ...MALMA_TO_GRAMS,
  { fill: [malmaField(MALMA_GRAMS), '2,44'] },
  ...MALMA_NEXT,
];
const malmaActs = (count: number): ScreenStep[] => [
  ...MALMA_TO_FLASK,
  ...Array.from({ length: count }, () => MALMA_ACT).flat(),
];
/** Magnesium in the two salt solutions: the prediction, then four items about glas 2. */
const MALMA_TO_SALTS = [...malmaActs(3), ...MALMA_PICK];
const MALMA_TO_ROW = [...MALMA_TO_SALTS, ...MALMA_PREDICT];
const MALMA_TO_EQUATION = [...MALMA_TO_ROW, ...MALMA_PICK];
const MALMA_TO_OXIDISED = [...MALMA_TO_EQUATION, ...MALMA_PICK];
const MALMA_TO_NUMBERS = [...MALMA_TO_OXIDISED, ...MALMA_PICK];
/** Three metals in saltsýra: the prediction, three items, and one about two other pairs. */
const MALMA_TO_ACID = [...MALMA_TO_NUMBERS, ...malmaNumbers(['0', '2', '2', '0']), ...MALMA_NEXT];
const MALMA_TO_ACID_ROW = [...MALMA_TO_ACID, ...MALMA_PREDICT];
const MALMA_TO_ACID_EQUATION = [...MALMA_TO_ACID_ROW, ...MALMA_PICK];
const MALMA_TO_ACID_OXIDISED = [...MALMA_TO_ACID_EQUATION, ...MALMA_PICK];
const MALMA_TO_TRANSFER = [...MALMA_TO_ACID_OXIDISED, ...MALMA_PICK];
const MALMA_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  signature: { css: '[data-prediction-question]' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
};
/** A choice of the bench; the option taken is a wrong one. */
const malmaChoice = (option = 1, last = false): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: `[data-lab-controls] [role="radio"]:nth-of-type(${option})` }],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [
      WAIT_GUARD,
      { css: `[data-lab-controls] [role="radio"]:nth-of-type(${option})` },
      { clickRole: ['button', 'Athuga'] },
      { wait: 500 },
    ],
    next: { role: 'button', name: last ? 'Sjá niðurstöður' : 'Næsta' },
  },
});
/**
 * Lausnatilraunin (`1-ar/lausnir`, 2026-12-23): the bench for the class lab Blöndun lausna,
 * here with vinnuseðill A (CuCl₂, weighed as the dihydrate in the jar: Siggi, 2026-12-23). The
 * worksheet is picked on the opening page, a page to read. The three acts at each mæliflaska
 * are lab actions, held as paths; the eight graded items and the prediction are loops. An
 * entry the bench cannot mark is asked for again and uses no try, so the paths type entries
 * it can mark. A wrong first try offers `Næsta` beside `Reyna aftur`, so a path goes on
 * whichever option it took.
 */
const LAUSN_OPEN: ScreenStep[] = [
  { css: '[data-level-card="lausnabekkur"]' },
  { css: '[data-sheet="a"]' },
  { clickRole: ['button', 'Byrja'] },
];
const lausnField = (label: string): string =>
  `[data-lab-controls] [data-lab-field]:has(label:text-is("${label}")) input`;
const LAUSN_MOLAR = 'Mólmassi CuCl₂·2H₂O';
const LAUSN_GRAMS = 'Massi CuCl₂·2H₂O';
const LAUSN_VOLUME = 'Rúmmál úr lausn 1';
const LAUSN_ION = 'Mólstyrkur Cl⁻ í lausn 2';
const LAUSN_NEXT: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
const lausnType = (label: string, value: string): ScreenStep[] => [
  { fill: [lausnField(label), value] },
  ...LAUSN_NEXT,
];
const LAUSN_PICK: ScreenStep[] = [{ css: '[data-lab-controls] [role="radio"]' }, ...LAUSN_NEXT];
const LAUSN_ACT: ScreenStep[] = [WAIT_GUARD, { css: '[data-lab-action]' }];
const lausnActs = (before: ScreenStep[], count: number): ScreenStep[] => [
  ...before,
  ...Array.from({ length: count }, () => LAUSN_ACT).flat(),
];
/** Lausn 1: the molar mass, the mass, three acts at the flask and two items about it. */
const LAUSN_TO_GRAMS = [...LAUSN_OPEN, ...lausnType(LAUSN_MOLAR, '170,48')];
const LAUSN_TO_FLASK = [...LAUSN_TO_GRAMS, ...lausnType(LAUSN_GRAMS, '1,70')];
const LAUSN_TO_MARK = lausnActs(LAUSN_TO_FLASK, 3);
const LAUSN_TO_WATER = [...LAUSN_TO_MARK, ...LAUSN_PICK];
/** Lausn 2: the prediction, the volume, the tool, three acts, the ion and the last item. */
const LAUSN_TO_PREDICTION = [...LAUSN_TO_WATER, ...LAUSN_PICK];
const LAUSN_TO_VOLUME: ScreenStep[] = [
  ...LAUSN_TO_PREDICTION,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const LAUSN_TO_TOOL = [...LAUSN_TO_VOLUME, ...lausnType(LAUSN_VOLUME, '25')];
const LAUSN_TO_DILUTION = [...LAUSN_TO_TOOL, ...LAUSN_PICK];
const LAUSN_TO_ION = lausnActs(LAUSN_TO_DILUTION, 3);
const LAUSN_TO_PAST = [...LAUSN_TO_ION, ...lausnType(LAUSN_ION, '0,02')];
/** Part 3 of `1-ar/lausnir`: its ten counted problems, each answered wrong once. */
const LAUSN_L3_RESULT: ScreenStep[] = [
  { css: '[data-level-card="3"]' },
  ...Array.from({ length: 10 }, (_, i): ScreenStep[] => [
    { fill: ['#lausnir-l3-answer', '999'] },
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i < 9 ? 'Næsta' : 'Sjá niðurstöður'] },
    { wait: 150 },
  ]).flat(),
  SETTLE,
];
/** The problem in ppm or ppb, opened from that result. */
const LAUSN_L3_EXTRA: ScreenStep[] = [
  ...LAUSN_L3_RESULT,
  WAIT_GUARD,
  { clickRole: ['button', 'Opna ítarefni'] },
  SETTLE,
];
/** The three portrait phones: every item of the bench fits each of them whole. */
const LAUSN_PHONES: LoopViewport[] = ['android', 'iphone', 'se'];
/** A typed item, answered with a number the bench marks wrong and names the slip of. */
const lausnTyped = (label: string, wrong: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ fill: [lausnField(label), wrong] }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: 'Næsta' },
  },
  typed: true,
  // The numbers the answer is worked out from sit above the field.
  together: [[{ css: '[data-facts]' }, { css: lausnField(label) }]],
  viewports: LAUSN_PHONES,
});
/**
 * A choice of a bench, answered wrong. The first option is a wrong one in all four of
 * Lausnatilraunin's; `wrong` names another where a bench's first option is the right one.
 */
const lausnChoice = (last = false, wrong = 1): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: `[data-lab-controls] [role="radio"]:nth-of-type(${wrong})` }],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [
      WAIT_GUARD,
      { css: `[data-lab-controls] [role="radio"]:nth-of-type(${wrong})` },
      { clickRole: ['button', 'Athuga'] },
      { wait: 500 },
    ],
    next: { role: 'button', name: last ? 'Sjá niðurstöður' : 'Næsta' },
  },
  viewports: LAUSN_PHONES,
});
/**
 * Stuðpúðasmíði's two practices, `Er þetta stuðpúði?` (eight glasses, one try each) and
 * `Stuðpúði eftir pöntun` (nine items in two parts). A path passes an item with one answer
 * and Næsta, which a wrong first try offers beside Reyna aftur; a teaching page's button
 * ignores a press within 400 ms of the page.
 */
const BLANDA_RADIO = '[data-aefing-item] [role="radio"]';
const BLANDA_FIELD = '[data-aefing-item] input';
const BLANDA_BASE_FIELD = '[data-aefing-item] label:nth-of-type(2) input';
const blandaPage = (card: string): ScreenStep[] => [
  { css: `[data-level-card="${card}"]` },
  { wait: 400 },
];
const BLANDA_CHOICE: ScreenStep[] = [{ css: BLANDA_RADIO }, ...LAUSN_NEXT];
const BLANDA_TYPED: ScreenStep[] = [{ fill: [BLANDA_FIELD, '99'] }, ...LAUSN_NEXT];
const BLANDA_RECIPE: ScreenStep[] = [
  { fill: [BLANDA_FIELD, '0,20'] },
  { fill: [BLANDA_BASE_FIELD, '0,20'] },
  ...LAUSN_NEXT,
];
/** The glasses: every one is called a buffer. */
const BLANDA_GLASSES: ScreenStep[] = [
  ...blandaPage('sort'),
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
];
const blandaGlass = (passed: number): ScreenStep[] => [
  ...BLANDA_GLASSES,
  ...Array.from({ length: passed }, () => BLANDA_CHOICE).flat(),
];
/** The orders: two typed pH and a choice, the second page, then pair, ratio and recipe twice. */
const BLANDA_ORDERS: ScreenStep[] = [
  ...blandaPage('order'),
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
];
const BLANDA_TO_CAPACITY = [...BLANDA_ORDERS, ...BLANDA_TYPED, ...BLANDA_TYPED];
const BLANDA_TO_PAGE2 = [...BLANDA_TO_CAPACITY, ...BLANDA_CHOICE];
const BLANDA_TO_PAIR: ScreenStep[] = [
  ...BLANDA_TO_PAGE2,
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const BLANDA_TO_RATIO = [...BLANDA_TO_PAIR, ...BLANDA_CHOICE];
const BLANDA_TO_RECIPE = [...BLANDA_TO_RATIO, ...BLANDA_TYPED];
const BLANDA_TO_PAIR2 = [...BLANDA_TO_RECIPE, ...BLANDA_RECIPE];
const BLANDA_TO_RECIPE2 = [...BLANDA_TO_PAIR2, ...BLANDA_CHOICE, ...BLANDA_TYPED];
/** A second try with the answer left as it stood: the right one is then shown. */
const BLANDA_AGAIN: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
];
/** A buffer called no buffer: one try, so Næsta comes at once. */
const BLANDA_GLASS_LOOP: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: `${BLANDA_RADIO}:nth-of-type(2)` }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: LAUSN_PHONES,
};
/** The way on from a wrong first try: a second one, with the answer left as it stood. */
const BLANDA_ADVANCE: LoopCheck['advance'] = {
  // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
  steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
  next: { role: 'button', name: 'Næsta' },
};
const blandaChoice = (wrong: number): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: `${BLANDA_RADIO}:nth-of-type(${wrong})` }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  advance: BLANDA_ADVANCE,
  viewports: LAUSN_PHONES,
});
/** A typed item, beside the question or the order that its numbers stand in. */
const blandaTyped = (answer: ScreenStep[], beside: string, field: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  advance: BLANDA_ADVANCE,
  typed: true,
  together: [[{ css: beside }, { css: field }]],
  viewports: LAUSN_PHONES,
});

/**
 * Blöðrutilraunin (`3-ar/gas-law-challenge`, 2026-12-24): the bench for the class lab
 * Tilraun 3, Hlutleysing sýru með gasmyndun. It is built from the parts Lausnatilraunin is,
 * so its paths use that bench's helpers. The acts at the bottle and the tape are lab
 * actions, held as paths; the eight graded items and the prediction are loops. An entry the
 * bench cannot mark is asked for again and uses no try, so the paths type entries it can
 * mark. The first option of the limiting reactant is the right one, so that loop picks the
 * second.
 */
const BLODRU_OPEN: ScreenStep[] = [{ css: '[data-menu-card="blodrubekkur"]' }, { wait: 400 }];
const BLODRU_GRAMS = 'Massi matarsóda';
const BLODRU_ATM = 'Loftþrýstingur';
const BLODRU_VOLUME = 'Rúmmál';
const BLODRU_RADIUS = 'Radíus';
const BLODRU_MOLES = 'CO₂ sem myndaðist';
const BLODRU_YIELD = 'Prósentuheimtur';
/** The set-up: the mass, three acts at the bottle, then which reactant runs out. */
const BLODRU_TO_SETUP = [...BLODRU_OPEN, ...lausnType(BLODRU_GRAMS, '4,20')];
const BLODRU_TO_LIMITING = lausnActs(BLODRU_TO_SETUP, 3);
const BLODRU_TO_ATM = [...BLODRU_TO_LIMITING, ...LAUSN_PICK];
/** The most the reaction can give, and the prediction of the balloon before it fills. */
const BLODRU_TO_MOST = [...BLODRU_TO_ATM, ...lausnType(BLODRU_ATM, '0,990')];
const BLODRU_TO_PREDICTION = [...BLODRU_TO_MOST, ...lausnType(BLODRU_VOLUME, '1,22')];
const BLODRU_TO_TAPE: ScreenStep[] = [
  ...BLODRU_TO_PREDICTION,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** The balloon measured, then its radius and volume, the CO₂ in it and the yield. */
const BLODRU_TO_BALLOON = lausnActs(BLODRU_TO_TAPE, 1);
const blodruBalloon = (radius: string, volume: string): ScreenStep[] => [
  { fill: [lausnField(BLODRU_RADIUS), radius] },
  { fill: [lausnField(BLODRU_VOLUME), volume] },
];
const BLODRU_TO_MOLES = [...BLODRU_TO_BALLOON, ...blodruBalloon('6,21', '1,00'), ...LAUSN_NEXT];
const BLODRU_TO_YIELD = [...BLODRU_TO_MOLES, ...lausnType(BLODRU_MOLES, '0,0410')];
const BLODRU_TO_UNCERTAINTY = [...BLODRU_TO_YIELD, ...lausnType(BLODRU_YIELD, '82,0')];
/**
 * Magnesíumtilraunin (`3-ar/gas-law-challenge`, 2026-12-24): the screen for the class lab
 * Tilraun 1, Upprifjun með athugunum. It is the same lab run as Blöðrutilraunin, so its paths
 * use the same helpers. The acts at the flame, the glass and the match are lab actions, held
 * as paths; the eleven graded items and the prediction are loops. A path goes on from a
 * choice by its first option, right or wrong: `Næsta` follows either. The first option is the
 * right one in two choices (what is oxidised, the water formed), so those loops pick the
 * second.
 */
const MG_OPEN: ScreenStep[] = [{ css: '[data-menu-card="magnesiumbekkur"]' }, { wait: 400 }];
const MG_COEFFICIENTS = ['Stuðull Mg', 'Stuðull HCl', 'Stuðull MgCl₂', 'Stuðull H₂'];
const MG_MOST = 'Mesti massi Mg';
const MG_LONGEST = 'Lengsti bútur';
const MG_MOLES = 'Magnesíum í bútnum';
const MG_MOLAR = '[Mg²⁺]';
const MG_STOCK = 'Megn saltsýra';
const mgFill = (labels: string[], values: string[]): ScreenStep[] =>
  labels.map((label, i) => ({ fill: [lausnField(label), values[i]] }));
/** The burning: three acts at the flame, its equation, the sign of ΔH and the prediction. */
const MG_TO_BURN = lausnActs(MG_OPEN, 3);
const MG_TO_HEAT = [...MG_TO_BURN, ...LAUSN_PICK];
const MG_TO_PREDICTION = [...MG_TO_HEAT, ...LAUSN_PICK];
const MG_TO_OXIDISED: ScreenStep[] = [
  ...MG_TO_PREDICTION,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** The acid: the coefficients, two acts at the glass and the longest piece it dissolves. */
const MG_TO_EQUATION = [...MG_TO_OXIDISED, ...LAUSN_PICK];
const MG_TO_ACID = [
  ...MG_TO_EQUATION,
  ...mgFill(MG_COEFFICIENTS, ['1', '2', '1', '1']),
  ...LAUSN_NEXT,
];
const MG_TO_LONGEST = lausnActs(MG_TO_ACID, 2);
const MG_TO_STRIP = [
  ...MG_TO_LONGEST,
  ...mgFill([MG_MOST, MG_LONGEST], ['0,122', '7,6']),
  ...LAUSN_NEXT,
];
/** The piece in the acid: three acts, its moles and [Mg²⁺], the gas, the match, the water. */
const MG_TO_MOLAR = lausnActs(MG_TO_STRIP, 3);
const MG_TO_GAS = [
  ...MG_TO_MOLAR,
  ...mgFill([MG_MOLES, MG_MOLAR], ['0,00138', '0,28']),
  ...LAUSN_NEXT,
];
const MG_TO_MATCH = [...MG_TO_GAS, ...LAUSN_PICK];
const MG_TO_WATER = lausnActs(MG_TO_MATCH, 1);
/** The last three: the particles in the solution, the dilution and the kind of reaction. */
const MG_TO_PARTICLES = [...MG_TO_WATER, ...LAUSN_PICK];
const MG_TO_DILUTION = [...MG_TO_PARTICLES, ...LAUSN_PICK];
const MG_TO_KIND = [...MG_TO_DILUTION, ...lausnType(MG_STOCK, '83')];
/**
 * Jafnvægistilraunin (`3-ar/equilibrium-shifter`, 2026-12-24): the screen for the class lab
 * Tilraun 2, Jafnvægi í efnahvörfum, the five tilraunaglös. It is the lab run Gaslögmál's two
 * screens are, now a shared part, so its paths use the same helpers. The acts at the
 * bikarglas and at the glass kept aside are lab actions, held as paths; the eight graded
 * items and the four predictions are loops. A path goes on from a choice by its first
 * option, right or wrong: `Næsta` follows either. The first option is the right one of the
 * ions and of the last item, so those loops pick the second. The last item has two options
 * and so one try: a wrong pick prints the answer at once.
 */
const JAFN_OPEN: ScreenStep[] = [{ css: '[data-menu-card="jafnvaegisbekkur"]' }, { wait: 400 }];
const JAFN_KSCN = 'Massi KSCN';
const JAFN_IRON = 'Massi saltsins';
/** A prediction made and left: the first option, what happens, and on. */
const JAFN_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** A prediction as a loop. Whichever option is picked, the line opens on these words. */
const JAFN_PREDICTION: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  answer: [{ css: '[role="radio"]' }],
  verdict: { text: 'Spáin stóð' },
  next: { role: 'button', name: 'Áfram' },
  // The five numbered glasses stand in the prompt before the answer and under it after,
  // so the question's own sentence is what names the item.
  signature: { css: '[data-prediction-question]' },
  viewports: LAUSN_PHONES,
};
/** The two sums, then the solution made in two acts and the ions in it. */
const JAFN_TO_IRON = [...JAFN_OPEN, ...lausnType(JAFN_KSCN, '0,019')];
const JAFN_TO_SOLUTION = [...JAFN_TO_IRON, ...lausnType(JAFN_IRON, '8,08')];
const JAFN_TO_IONS = lausnActs(JAFN_TO_SOLUTION, 2);
/** The drops of iron and the five glasses, the red ion, and glasses 2 and 3 predicted. */
const JAFN_TO_MIX = [...JAFN_TO_IONS, ...LAUSN_PICK];
const JAFN_TO_RED = lausnActs(JAFN_TO_MIX, 2);
const JAFN_TO_GLASS2 = [...JAFN_TO_RED, ...LAUSN_PICK];
const JAFN_TO_GLASS3 = [...JAFN_TO_GLASS2, ...JAFN_PREDICT];
const JAFN_TO_Q = [...JAFN_TO_GLASS3, ...JAFN_PREDICT];
/** The glass kept aside, its precipitate, glass 4, glass 5 and the sign of ΔH. */
const JAFN_TO_KEPT = [...JAFN_TO_Q, ...LAUSN_PICK];
const JAFN_TO_PRECIPITATE = lausnActs(JAFN_TO_KEPT, 1);
const JAFN_TO_GLASS4 = [...JAFN_TO_PRECIPITATE, ...LAUSN_PICK];
const JAFN_TO_SILVER = [...JAFN_TO_GLASS4, ...JAFN_PREDICT];
const JAFN_TO_GLASS5 = [...JAFN_TO_SILVER, ...LAUSN_PICK];
const JAFN_TO_HEAT = [...JAFN_TO_GLASS5, ...JAFN_PREDICT];
const JAFN_TO_RESULT: ScreenStep[] = [
  ...JAFN_TO_HEAT,
  { css: '[data-lab-controls] [role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
/**
 * Vetnistilraunin (`1-ar/stilla-efnajofnur`, 2026-12-24): the screen for the class lab Verkleg
 * æfing 5, Framleiðsla vetnis. It is built from the parts Lausnatilraunin is, so its paths use
 * that screen's helpers. The acts at the two glasses and the match are lab actions, held as
 * paths; the eight graded items and the prediction are loops. Nothing is typed: a set of
 * metals is marked, two equations are set with the game's own coefficient buttons, and the
 * rest are choices. Marks and coefficients stay after `Reyna aftur`; a choice is made again.
 * The first option of each choice is a wrong one, but for the last item, where it is right.
 */
const VETNI_OPEN: ScreenStep[] = [{ css: '[data-level-card="vetni"]' }, { wait: 400 }];
/** The four metals asked about stand in the order kopar, sink, silfur, járn. */
const vetniMetal = (n: number): ScreenStep => ({
  css: `[data-lab-controls] [role="checkbox"]:nth-of-type(${n})`,
});
/** A coefficient's button. `H₂` also begins the name of water's: the first match is H₂'s. */
const vetniUp = (formula: string): ScreenStep => ({
  clickRole: ['button', `Hækka stuðul ${formula}`],
});
const VETNI_TO_EQUATION = [...VETNI_OPEN, vetniMetal(2), vetniMetal(4), ...LAUSN_NEXT];
const VETNI_TO_TUBE_A = [...VETNI_TO_EQUATION, vetniUp('HCl'), ...LAUSN_NEXT];
const VETNI_TO_REACTANTS = lausnActs(VETNI_TO_TUBE_A, 3);
const VETNI_TO_IONS = [...VETNI_TO_REACTANTS, ...LAUSN_PICK];
const VETNI_TO_METAL = [...VETNI_TO_IONS, ...LAUSN_PICK];
const VETNI_TO_COLLECT = [...VETNI_TO_METAL, ...LAUSN_PICK];
const VETNI_TO_UP = lausnActs(VETNI_TO_COLLECT, 1);
const VETNI_TO_MATCH = [...VETNI_TO_UP, ...LAUSN_PICK];
const VETNI_TO_BURNING = lausnActs(VETNI_TO_MATCH, 3);
const VETNI_TO_PREDICTION = [...VETNI_TO_BURNING, vetniUp('H₂'), vetniUp('H₂O'), ...LAUSN_NEXT];
const VETNI_TO_DIFFERENCE: ScreenStep[] = [
  ...VETNI_TO_PREDICTION,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** An item answered wrong whose marks or coefficients stay for the second try. */
const vetniKept = (wrong: ScreenStep, viewports: LoopViewport[]): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [wrong],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: 'Næsta' },
  },
  viewports,
});
/**
 * Frumefnatilraunin (`1-ar/lotukerfid`, 2026-12-24): the screen for the class lab Frumefnin
 * og lotukerfið. Nine glasses are named by their cell of the table, then come the
 * málmleysingjar, the flokkur blý shares, the two orders of five, one prediction and the
 * last question. The graded items and the prediction are loops; what a loop cannot hold
 * (an answer printed, the Mæliblað as it fills, the two tables, the result) is a path.
 */
const FRUM_OPEN: ScreenStep[] = [{ css: '[data-level-card="frumefni"]' }, { wait: 400 }];
/** A cell of the table, by the element's name as the cell's accessible name begins. */
const frumCell = (name: string): ScreenStep => ({ css: `button[aria-label^="${name} ("]` });
/** What the nine glasses hold, in the order of the worksheet. */
const FRUM_GLASSES = [
  'Kopar',
  'Brennisteinn',
  'Ál',
  'Blý',
  'Kolefni',
  'Járn',
  'Joð',
  'Magnesíum',
  'Sink',
];
/** The first `count` glasses, each named right on the first try. */
const frumGlasses = (count: number): ScreenStep[] => [
  ...FRUM_OPEN,
  ...FRUM_GLASSES.slice(0, count).flatMap((name) => [frumCell(name), ...LAUSN_NEXT]),
];
const frumMark = (name: string): ScreenStep => ({ clickRole: ['checkbox', name] });
/** One box for each of the five: `1` is the first box of the row (A, or 1). */
const frumBoxes = (boxes: Record<string, number>): ScreenStep[] =>
  Object.entries(boxes).map(([symbol, box]) => ({
    css: `[data-box-row="${symbol}"] [role="radio"]:nth-of-type(${box})`,
  }));
const FRUM_ALL_FIRST = frumBoxes({ Al: 1, Pb: 1, S: 1, C: 1, Cu: 1 });
const FRUM_TO_KIND = frumGlasses(9);
const FRUM_TO_GROUP = [
  ...FRUM_TO_KIND,
  frumMark('Brennisteinn'),
  frumMark('Joð'),
  frumMark('Kolefni'),
  ...LAUSN_NEXT,
];
const FRUM_TO_LUSTRE = [...FRUM_TO_GROUP, frumCell('Kolefni'), ...LAUSN_NEXT];
const FRUM_TO_HEFT = [
  ...FRUM_TO_LUSTRE,
  ...frumBoxes({ Cu: 1, Al: 1, Pb: 2, C: 4, S: 4 }),
  ...LAUSN_NEXT,
];
const FRUM_TO_PREDICTION = [
  ...FRUM_TO_HEFT,
  ...frumBoxes({ C: 1, S: 2, Al: 2, Cu: 3, Pb: 4 }),
  ...LAUSN_NEXT,
];
const FRUM_TO_SEEN: ScreenStep[] = [
  ...FRUM_TO_PREDICTION,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
];
const FRUM_TO_CONCLUSION: ScreenStep[] = [
  ...FRUM_TO_SEEN,
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
/** A cell picked wrong, then the right one on the second try. */
const frumCellLoop = (wrong: string, right: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [frumCell(wrong)],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    // The pick is cleared for the second try.
    steps: [WAIT_GUARD, frumCell(right), { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: 'Næsta' },
  },
  // The question, the table it is answered in and Athuga are on screen at once. The table is
  // named by its card: the grid inside it scrolls sideways on a phone, and where the screen has
  // brought the asked-about column into view the grid's own box starts left of the screen.
  together: [
    [
      { css: '[data-item-start]' },
      { css: '[data-table-card]' },
      { role: 'button', name: 'Athuga' },
    ],
  ],
});
/** An order of five with every element in the first box, which no order allows. */
const FRUM_ROW: LoopCheck = {
  ...vetniKept(FRUM_ALL_FIRST[0], ['android', 'iphone']),
  answer: FRUM_ALL_FIRST,
  // Five rows of four boxes: on the smallest phone Athuga is one short scroll under the
  // fifth row as the item opens, and on screen once that row has its box.
  scrollsToAction: 1,
};
/**
 * Ediksýrutilraunin (`3-ar/ph-titration`, 2026-12-24): the screen for the class lab Tilraun 4,
 * Títrun ediksýru með NaOH. It is the shared lab run, so its paths use Lausnatilraunin's
 * helpers and the sister lab's prediction steps. The acts at the balance, the búretta and the
 * pH meter are lab actions, held as paths; the eleven graded items and the prediction are
 * loops. An entry the screen cannot mark is asked for again and uses no try, so the loops type
 * values it marks wrong: a known slip each. The right option stands third, second and first
 * in the three choices, so the first is a wrong one but for the last item.
 */
const EDIK_OPEN: ScreenStep[] = [{ css: '[data-level-card="tilraun"]' }, { wait: 400 }];
const EDIK_GRAMS = 'Massi NaOH';
const EDIK_BASE = 'Styrkur NaOH';
const EDIK_USED = 'Notað NaOH';
const EDIK_ACID = '[CH₃COOH]';
const EDIK_VOLUME = 'Rúmmál NaOH';
const EDIK_APART = 'Frávik';
const EDIK_PH = 'pH við 10,6 mL';
/** The NaOH solution: the mass, two acts at the balance and the flask, its exact strength. */
const EDIK_TO_WEIGH = [...EDIK_OPEN, ...lausnType(EDIK_GRAMS, '1,00')];
const EDIK_TO_BASE = lausnActs(EDIK_TO_WEIGH, 2);
/** The titration with the litvísir: three acts, the volume used, the acid's strength. */
const EDIK_TO_BURETTE = [...EDIK_TO_BASE, ...lausnType(EDIK_BASE, '0,102')];
const EDIK_TO_USED = lausnActs(EDIK_TO_BURETTE, 3);
const EDIK_TO_ACID = [...EDIK_TO_USED, ...lausnType(EDIK_USED, '21,35')];
/** The pH meter: a new sample in two acts, what is in the glass, and the prediction. */
const EDIK_TO_METER = [...EDIK_TO_ACID, ...lausnType(EDIK_ACID, '0,0871')];
const EDIK_TO_START = lausnActs(EDIK_TO_METER, 2);
const EDIK_TO_PREDICTION = [...EDIK_TO_START, ...LAUSN_PICK];
/** The curve: two acts through the jump, then what is read off it and worked out from it. */
const EDIK_TO_JUMP = [...EDIK_TO_PREDICTION, ...JAFN_PREDICT];
const EDIK_TO_EQUIVALENCE = lausnActs(EDIK_TO_JUMP, 2);
const EDIK_TO_SECOND = [...EDIK_TO_EQUIVALENCE, ...lausnType(EDIK_VOLUME, '21,25')];
const EDIK_TO_APART = [...EDIK_TO_SECOND, ...lausnType(EDIK_ACID, '0,0867')];
const EDIK_TO_HALF = [...EDIK_TO_APART, ...lausnType(EDIK_APART, '0,5')];
const EDIK_TO_PKA = [...EDIK_TO_HALF, ...LAUSN_PICK];
const EDIK_TO_BASIC = [...EDIK_TO_PKA, ...lausnType(EDIK_PH, '4,74')];
/** A typed item with no sheet of data: what it is worked out from stands in `beside`. */
const edikTyped = (label: string, wrong: string, beside: string): LoopCheck => ({
  ...lausnTyped(label, wrong),
  together: [[{ css: beside }, { css: lausnField(label) }]],
});
/**
 * `Teiknaðu ferilinn` (`3-ar/ph-titration`, 2026-12-25): two titration curves sketched with six
 * points each and then shown, and eight choices on four places on the first. A press on a point
 * not yet placed puts it where it stands, at pH 0, so a sketch is six presses. No option is
 * shuffled: the right one stands 2nd, 3rd, 3rd, 1st, 1st, 2nd, 3rd and 1st.
 */
const FERILL_RADIO = '[data-ferill-item] [role="radio"]';
const FERILL_OPEN: ScreenStep[] = [{ css: '[data-level-card="ferill"]' }, { wait: 400 }];
const FERILL_REVEAL: ScreenStep[] = [
  { cssAll: '[data-point]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
];
const FERILL_SKETCH: ScreenStep[] = [
  ...FERILL_REVEAL,
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  { wait: 400 },
];
const ferillItem = (passed: number): ScreenStep[] => [
  ...FERILL_OPEN,
  ...FERILL_SKETCH,
  ...FERILL_SKETCH,
  ...Array.from({ length: passed }, () => [{ css: FERILL_RADIO }, ...LAUSN_NEXT]).flat(),
];
/** A sketch as a loop. Its result opens on the largest gap, so the box itself is the verdict. */
const FERILL_SKETCH_LOOP: LoopCheck = {
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Sjá hvað gerist' },
  answer: [{ cssAll: '[data-point]' }],
  verdict: { css: '[data-sketch-result]' },
  next: { role: 'button', name: 'Áfram' },
  // The set-up under the question leaves a phone when the curve appears.
  signature: { css: '[data-prediction-question]' },
  viewports: LAUSN_PHONES,
};
const ferillLoop = (wrong: number, viewports = LAUSN_PHONES, last = false): LoopCheck => ({
  prompt: { css: '[data-item-question]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: `${FERILL_RADIO}:nth-of-type(${wrong})` }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  advance: last
    ? { ...BLANDA_ADVANCE, next: { role: 'button', name: 'Sjá niðurstöður' } }
    : BLANDA_ADVANCE,
  viewports,
});
/**
 * Sýrufastinn's practice before Ka, `Sýrur, basar og pH`: two predictions and four teaching
 * pages among its seventeen items. A path passes an item with one answer and Næsta, which
 * a wrong first try offers beside Reyna aftur; a teaching page's button ignores a press
 * within 400 ms of the page.
 */
const GRUNNUR_OPEN: ScreenStep[] = [{ css: '[data-phase-card="grunnur"]' }, { wait: 400 }];
const GRUNNUR_RADIO = '[data-grunnur-item] [role="radio"]';
const GRUNNUR_BOX = '[data-grunnur-item] [role="checkbox"]';
const GRUNNUR_FIELD = '[data-grunnur-item] input';
const GRUNNUR_BEGIN: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Byrja'] }];
const GRUNNUR_ON: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Áfram'] }];
const GRUNNUR_CHOICE: ScreenStep[] = [{ css: GRUNNUR_RADIO }, ...LAUSN_NEXT];
const GRUNNUR_MARKS: ScreenStep[] = [{ css: GRUNNUR_BOX }, ...LAUSN_NEXT];
const GRUNNUR_TYPED: ScreenStep[] = [{ fill: [GRUNNUR_FIELD, '99'] }, ...LAUSN_NEXT];
/** A second try with what was picked or typed left as it stood: the answer is then shown. */
const GRUNNUR_AGAIN: ScreenStep[] = [
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
];
/** Part 1: the prediction on dilution, its page, four choices and the marks. */
const GRUNNUR_TO_PAGE1 = [...GRUNNUR_OPEN, ...JAFN_PREDICT];
const GRUNNUR_TO_PART1 = [...GRUNNUR_TO_PAGE1, ...GRUNNUR_BEGIN];
const GRUNNUR_TO_PAIRS = [
  ...GRUNNUR_TO_PART1,
  ...GRUNNUR_CHOICE,
  ...GRUNNUR_CHOICE,
  ...GRUNNUR_CHOICE,
  ...GRUNNUR_CHOICE,
];
/** Part 2: its page, a choice, [OH⁻] typed with a power of ten, a choice. */
const GRUNNUR_TO_PAGE2 = [...GRUNNUR_TO_PAIRS, ...GRUNNUR_MARKS];
const GRUNNUR_TO_PART2 = [...GRUNNUR_TO_PAGE2, ...GRUNNUR_ON];
const GRUNNUR_TO_POWER = [...GRUNNUR_TO_PART2, ...GRUNNUR_CHOICE];
/** Part 3: its page, a choice on the scale, three typed and a choice. */
const GRUNNUR_TO_PAGE3 = [...GRUNNUR_TO_POWER, ...GRUNNUR_TYPED, ...GRUNNUR_CHOICE];
const GRUNNUR_TO_PART3 = [...GRUNNUR_TO_PAGE3, ...GRUNNUR_ON];
const GRUNNUR_TO_PH = [...GRUNNUR_TO_PART3, ...GRUNNUR_CHOICE];
/** Part 4: the prediction on titration, its page, two typed, the marks and the last choice. */
const GRUNNUR_TO_TITRATION = [
  ...GRUNNUR_TO_PH,
  ...GRUNNUR_TYPED,
  ...GRUNNUR_TYPED,
  ...GRUNNUR_TYPED,
  ...GRUNNUR_CHOICE,
];
const GRUNNUR_TO_PAGE4 = [...GRUNNUR_TO_TITRATION, ...JAFN_PREDICT];
const GRUNNUR_TO_PART4 = [...GRUNNUR_TO_PAGE4, ...GRUNNUR_ON];
const GRUNNUR_TO_STRONG = [...GRUNNUR_TO_PART4, ...GRUNNUR_TYPED, ...GRUNNUR_TYPED];
const GRUNNUR_TO_LAST = [...GRUNNUR_TO_STRONG, ...GRUNNUR_MARKS];
const GRUNNUR_TO_RESULT: ScreenStep[] = [
  ...GRUNNUR_TO_LAST,
  { css: GRUNNUR_RADIO },
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Sjá niðurstöður'] },
  { wait: 300 },
];
/** A choice answered wrong: the first option is a wrong one in the three recorded here. */
const grunnurChoice = (last = false): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ css: GRUNNUR_RADIO }],
  verdict: { css: '.feedback-panel' },
  // A wrong first try: the second try is the way on that stays in the item.
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    // The pick stays, and Athuga ignores a press within 400 ms of Reyna aftur.
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: last ? 'Sjá niðurstöður' : 'Næsta' },
  },
  viewports: LAUSN_PHONES,
});
/** A typed item, answered with a number the practice names the slip of. */
const grunnurTyped = (wrong: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [{ fill: [GRUNNUR_FIELD, wrong] }],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Reyna aftur' },
  advance: {
    steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    next: { role: 'button', name: 'Næsta' },
  },
  typed: true,
  // The numbers the answer is worked out from stand in the question itself.
  together: [[{ css: '[data-item-start]' }, { css: GRUNNUR_FIELD }]],
  viewports: LAUSN_PHONES,
});
// Part 2's bench. The sample's concentration is drawn afresh each time, so 25 mL is only
// now and then its endpoint: a path cannot titrate to it, and what the first verdict says
// about the endpoint differs from run to run. Metýlappelsínugult is wrong for the first
// sample and Brómþýmólblátt right, whatever the draw.
const PH_PART2: ScreenStep[] = [{ clickRole: ['button', '2. Títrun með litvísi'] }, WAIT_GUARD];
const phIndicator = (name: string): ScreenStep[] => [
  { clickRole: ['button', name] },
  { clickRole: ['button', 'Setja litvísinn í flöskuna'] },
  WAIT_GUARD,
];
const phPour = (times: number): ScreenStep[] =>
  Array.from({ length: times }, (): ScreenStep => ({
    clickRole: ['button', 'Bæta við 5 mL títrants'],
  }));
const PH_ENDPOINT: ScreenStep[] = [
  ...phPour(5),
  { clickRole: ['button', 'Skrá endapunkt'] },
  WAIT_GUARD,
];
const PH_CONCENTRATION = '[data-lab-field] input';
const PH_PART3: ScreenStep[] = [
  { clickRole: ['button', '3. Styrkur og pH í títrun'] },
  { wait: 400 },
];
/** Part 3 counts nine problems. 999 is wrong on each, and `Næsta` goes on without a retry. */
const phPart3Past = (count: number): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    { fill: ['#ph-titration-l3-answer', '999'] },
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === 8 ? 'Sjá niðurstöður' : 'Næsta'] },
    WAIT_GUARD,
  ]).flat();
/** Part 3's result, which offers the two problems on polyprotic acids (Ítarefni). */
const PH_PART3_RESULT: ScreenStep[] = [...PH_PART3, ...phPart3Past(9)];
/** From that result into the first of them. A result's buttons wait 400 ms. */
const PH_PART3_EXTRAS: ScreenStep[] = [
  ...PH_PART3_RESULT,
  { clickRole: ['button', 'Opna ítarefni'] },
  SETTLE,
];

// Nafnakerfið: the menu cards, the way past the four rule pages, and whole runs.
const NK_PART_1: ScreenStep = { clickRole: ['button', '1. Grunnreglur'] };
const NK_PART_2: ScreenStep = { clickRole: ['button', '2. Frá formúlu til nafns'] };
const NK_PART_3: ScreenStep = { clickRole: ['button', '3. Byggja nöfn'] };
const NK_FORMULA: ScreenStep = { clickRole: ['button', 'Frá nafni til formúlu'] };
const NK_ATHUGA: ScreenStep = { clickRole: ['button', 'Athuga'] };
const NK_AFRAM: ScreenStep = { clickRole: ['button', 'Áfram'] };
/** Part 1: from its first rule page to the first element. */
const NK_REGLUR: ScreenStep[] = [NK_AFRAM, NK_AFRAM, NK_AFRAM, { clickRole: ['button', 'Byrja'] }];
/**
 * One item answered once and left. Athuga takes no press within 400 ms of Næsta, and Næsta none
 * within 400 ms of appearing; each step also settles for 200 ms, so these waits leave 550 ms and
 * 650 ms. A run of eighteen is replayed three times over, which is why they are no longer.
 */
const nkItem = (pick: ScreenStep[], last = false): ScreenStep[] => [
  ...pick,
  { wait: 150 },
  NK_ATHUGA,
  { wait: 250 },
  { clickRole: ['button', last ? 'Sjá niðurstöður' : 'Næsta'] },
];
const nkRun = (pick: ScreenStep[], count: number): ScreenStep[] =>
  Array.from({ length: count }, (_, i) => nkItem(pick, i === count - 1)).flat();
/** Part 1: the eight elements, each called a metal, and the wait that arms the next Athuga. */
const NK_FRUMEFNI: ScreenStep[] = [
  ...Array.from({ length: 8 }, () => nkItem([{ clickRole: ['radio', 'Málmur'] }])).flat(),
  { wait: 450 },
];
/** Part 2: the type of each of the twelve compounds, in the order they come. */
const NK_TEGUNDIR = [
  'Einfalt jónaefni',
  'Einfalt jónaefni',
  'Jónaefni (breytileg hleðsla)',
  'Jónaefni (breytileg hleðsla)',
  'Jónaefni (fjölatóma jón)',
  'Jónaefni (fjölatóma jón)',
  'Sameindaefni',
  'Sameindaefni',
  'Sameindaefni',
  'Jónaefni (fjölatóma jón)',
  'Jónaefni (breytileg hleðsla)',
  'Sameindaefni',
];
/** Part 2: the type right at once and the worked step read, to the name field. */
const nkToName = (i: number): ScreenStep[] => [
  { clickRole: ['radio', NK_TEGUNDIR[i]] },
  { wait: 150 },
  NK_ATHUGA,
  { wait: 250 },
  NK_AFRAM,
  { wait: 100 },
];
/** Part 2: compounds `from` up to `to`, each given a name that is wrong, and left. */
const nkCompounds = (from: number, to: number): ScreenStep[] =>
  Array.from({ length: to - from }, (_, k): ScreenStep[] => [
    ...nkToName(from + k),
    ...nkItem([{ fill: ['#nk-l2-name', 'x'] }], from + k === NK_TEGUNDIR.length - 1),
  ]).flat();
const NK_TRAY = '[aria-labelledby="nk-l3-tray"] button';
const NK_KATJON = '[aria-labelledby="nf-cation"] [role="radio"]';
const NK_ANJON = '[aria-labelledby="nf-anion"] [role="radio"]';

// Leysnijafnvægi. Parts 2 and 3 serve their items in a fixed order. 9 × 10⁻¹ is wrong on
// every one of part 2's ten; "Nei" is right on some of part 3's six yes-or-no items and wrong
// on others, and one try either way, so it is a way past them. Those six are what part 3
// counts: the sixth ends in the result, which offers the two orders of precipitation as
// Ítarefni (`Opna ítarefni`), so a path past six items stands in the first of the two.
const LEYSNI_WRONG: ScreenStep[] = [
  { fill: ['input[aria-label="Tala"]', '9'] },
  { fill: ['input[aria-label="Veldisvísir"]', '-1'] },
  { clickRole: ['button', 'Athuga'] },
];
const leysniPart2Past = (count: number, last = 'Næsta'): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    ...LEYSNI_WRONG,
    WAIT_GUARD,
    { clickRole: ['button', i === count - 1 ? last : 'Næsta'] },
  ]).flat();
/** `count` of part 3's six counted items passed. The sixth ends in the result. */
const leysniPart3Past = (count: number): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    { clickRole: ['radio', 'Nei, Q'] },
    WAIT_GUARD,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === 5 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]).flat();
/** Part 3's result after its six counted items. */
const LEYSNI_PART3_RESULT: ScreenStep[] = leysniPart3Past(6);
/** From that result into the first Ítarefni item, the order of two. */
const LEYSNI_PART3_EXTRAS: ScreenStep[] = [
  ...LEYSNI_PART3_RESULT,
  // The result's buttons ignore a press within 400 ms of opening.
  WAIT_GUARD,
  { clickRole: ['button', 'Opna ítarefni'] },
  SETTLE,
];
/** The order of two passed: both tapped in the order they stand, and on to the order of three. */
const LEYSNI_PART3_TWO_PAST: ScreenStep[] = [
  ...LEYSNI_PART3_EXTRAS,
  { clickRole: ['button', 'Ag₂CrO₄'] },
  { clickRole: ['button', 'AgCl'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Næsta'] },
];
// The last Ítarefni item: three carbonates, tapped in the order that is wrong.
const LEYSNI_THREE_WRONG: ScreenStep[] = [
  ...LEYSNI_PART3_TWO_PAST,
  { clickRole: ['button', 'CaCO₃'] },
  { clickRole: ['button', 'SrCO₃'] },
  { clickRole: ['button', 'FeCO₃'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
/**
 * `Hvenær myndast botnfall?` (2026-12-25), the opening search: a prediction, sixteen glasses,
 * four of them mixed one at a time and the rest at once, the sixteen sorted by one number
 * after another, the border closed in on, and a last prediction. Nothing is graded, so a loop
 * here is the press that finishes a page: what the page came to and `Áfram` must be on screen
 * after it. The glasses' names change as they are mixed, so they are taken by their place.
 */
const BOTNFALL_OPEN: ScreenStep[] = [{ css: '[data-phase-card="botnfall"]' }, { wait: 400 }];
const BOTNFALL_ONWARD: ScreenStep[] = [
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  { wait: 400 },
];
const botnfallGlass = (place: number): ScreenStep => ({
  css: `:nth-match([data-glass-grid] button, ${place})`,
});
const botnfallStep = (place: number): ScreenStep => ({
  css: `[data-search-steps] button:nth-child(${place})`,
});
const BOTNFALL_GRID: ScreenStep[] = [
  ...BOTNFALL_OPEN,
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  ...BOTNFALL_ONWARD,
];
const BOTNFALL_FOUR: ScreenStep[] = [
  ...BOTNFALL_GRID,
  ...[2, 3, 4, 7].map(botnfallGlass),
  WAIT_GUARD,
];
const BOTNFALL_ALL: ScreenStep[] = [
  ...BOTNFALL_FOUR,
  { clickRole: ['button', 'Blanda hin glösin'] },
];
const BOTNFALL_SORT: ScreenStep[] = [...BOTNFALL_ALL, ...BOTNFALL_ONWARD];
const BOTNFALL_PRODUCT: ScreenStep[] = [
  ...BOTNFALL_SORT,
  { clickRole: ['button', '[Ag⁺] · [Cl⁻]'] },
];
const BOTNFALL_SEARCH: ScreenStep[] = [...BOTNFALL_PRODUCT, ...BOTNFALL_ONWARD];
/** 1,6 × 10⁻⁵ M is the last value that stays clear; 2,0, beside it, closes the search. */
const BOTNFALL_NEARLY: ScreenStep[] = [...BOTNFALL_SEARCH, botnfallStep(4)];
const BOTNFALL_LAST: ScreenStep[] = [...BOTNFALL_NEARLY, botnfallStep(5), ...BOTNFALL_ONWARD];
const BOTNFALL_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone', 'se'],
};
const botnfallLoop = (action: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: action },
  answer: [],
  verdict: { css: '[data-found]' },
  next: { role: 'button', name: 'Áfram' },
  viewports: ['android', 'iphone'],
});
/** The sorting page and the search: their controls stay live beside what was found. */
const botnfallLiveLoop = (action: string): LoopCheck => ({
  ...botnfallLoop(action),
  focusStays: true,
});
/**
 * Jafnvægisfastinn's Kanna (`3-ar/jafnvaegisfasti`): a prediction, the search for the
 * combination that is the same in five flasks, a second prediction and the four mixtures.
 * The way on of the search comes with the constant and with nothing else.
 */
const FASTI_KANNA_OPEN: ScreenStep[] = [{ css: '[data-phase-card="kanna"]' }];
const FASTI_CONSTANT = '[N₂O₄] / [NO₂]²';
const FASTI_KANNA_SEARCH: ScreenStep[] = [...FASTI_KANNA_OPEN, ...VARMABEKKUR_PREDICT];
const FASTI_KANNA_FOUND: ScreenStep[] = [
  ...FASTI_KANNA_SEARCH,
  { clickRole: ['button', FASTI_CONSTANT] },
];
const FASTI_KANNA_LAST: ScreenStep[] = [
  ...FASTI_KANNA_FOUND,
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
];
const FASTI_KANNA_MIXTURES: ScreenStep[] = [...FASTI_KANNA_LAST, ...VARMABEKKUR_PREDICT];
const FASTI_KANNA_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone'],
};
/**
 * Gaslögmál's Kanna (`3-ar/gas-law-challenge`): the syringe predicted, a chamber read at the
 * student's own settings, the line of pressure against temperature, where it meets zero, the
 * expression that is always the same, and every setting free. The readings below are the
 * fewest that open each rule.
 */
const GAS_KANNA_OPEN: ScreenStep[] = [{ css: '[data-menu-card="kanna"]' }];
const GAS_KANNA_READ = 'Lesa af þrýstimælinum';
const gasKannaReading = (...settings: string[]): ScreenStep[] => [
  ...settings.map((name): ScreenStep => ({ clickRole: ['button', name] })),
  { clickRole: ['button', GAS_KANNA_READ] },
];
const EXPLORE_ONWARD: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Áfram'] }];
const GAS_KANNA_RULES: ScreenStep[] = [...GAS_KANNA_OPEN, ...VARMABEKKUR_PREDICT];
/** Both rules open, the one for the volume chosen. */
const GAS_KANNA_ONE_RULE: ScreenStep[] = [
  ...GAS_KANNA_RULES,
  ...gasKannaReading('40 L'),
  ...gasKannaReading('2 mól'),
  { css: '[data-rule="V"] [data-effect="helmingast"]' },
];
const GAS_KANNA_HEAT: ScreenStep[] = [
  ...GAS_KANNA_ONE_RULE,
  { css: '[data-rule="n"] [data-effect="tvofaldast"]' },
  ...EXPLORE_ONWARD,
];
/** Two of the three temperatures read, and the chamber set to the third. */
const GAS_KANNA_LAST_HEAT: ScreenStep[] = [
  ...GAS_KANNA_HEAT,
  ...gasKannaReading('−73'),
  ...gasKannaReading('227'),
  { clickRole: ['button', '327'] },
];
const GAS_KANNA_ZERO: ScreenStep[] = [
  ...GAS_KANNA_LAST_HEAT,
  ...gasKannaReading(),
  ...EXPLORE_ONWARD,
];
const GAS_KANNA_COMBINE: ScreenStep[] = [...GAS_KANNA_ZERO, ...VARMABEKKUR_PREDICT];
const GAS_KANNA_FREE: ScreenStep[] = [...GAS_KANNA_COMBINE, ...VARMABEKKUR_PREDICT];
const EXPLORE_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone', 'se', 'landscape'],
  landscapeScrollsToAction: 1,
};
/** The control that completes a page: focus stays on it, beside what was found. */
const exploreFind = (action: LoopCheck['action']): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action,
  answer: [],
  verdict: { css: '[data-found]' },
  next: { role: 'button', name: 'Áfram' },
  focusStays: true,
  viewports: ['android', 'iphone', 'se', 'landscape'],
});
/**
 * Gibbs-orka's opening (`3-ar/thermodynamics-predictor`): six processes sorted by
 * whether they happen, four particles moved until all six even splits stand in the table, a
 * hundred particles predicted, the ice in three rooms, the cold pack predicted, and the same
 * account times −T for five processes.
 */
const SJALFGENGI_OPEN: ScreenStep[] = [{ css: '[data-mode-start="sjalfgengi"]' }];
const SJALFGENGI_SORTED: ScreenStep[] = [
  ...SJALFGENGI_OPEN,
  WAIT_GUARD, // the action is a LabAction, which ignores its first 400 ms
  { clickRole: ['button', 'Sjá hvað gerist'] },
];
const SJALFGENGI_BOXES: ScreenStep[] = [
  ...SJALFGENGI_SORTED,
  { clickRole: ['button', 'Hvorugt á við um þau öll'] },
  ...EXPLORE_ONWARD,
];
const sjalfgengiMoves = (letters: string): ScreenStep[] =>
  [...letters].map((letter) => ({ css: `[data-particle="${letter}"]` }));
/** The shortest way through the six even splits: two on the left after every second move. */
const SJALFGENGI_SPLITS = 'CDBCCDABDCB';
const SJALFGENGI_LAST = 'D';
const SJALFGENGI_CROWD: ScreenStep[] = [
  ...SJALFGENGI_BOXES,
  ...sjalfgengiMoves(SJALFGENGI_SPLITS + SJALFGENGI_LAST),
  ...EXPLORE_ONWARD,
];
const SJALFGENGI_ICE: ScreenStep[] = [...SJALFGENGI_CROWD, ...VARMABEKKUR_PREDICT];
const SJALFGENGI_ROOMS: ScreenStep[] = [
  ...SJALFGENGI_ICE,
  // By place: the name 0 °C is also the end of −10 °C.
  { css: '[aria-label="Hiti í herberginu"] button:nth-child(2)' },
  { clickRole: ['button', '+10 °C'] },
];
const SJALFGENGI_PACK: ScreenStep[] = [
  ...SJALFGENGI_ROOMS,
  { clickRole: ['button', 'Þegar óreiðan vex samtals'] },
  ...EXPLORE_ONWARD,
];
const SJALFGENGI_ENERGY: ScreenStep[] = [...SJALFGENGI_PACK, ...VARMABEKKUR_PREDICT];
const SJALFGENGI_FIVE: ScreenStep[] = [
  ...SJALFGENGI_ENERGY,
  ...['Ís, +10 °C', 'Kælipoki', 'Ryð', 'Klofnun'].map((name): ScreenStep => ({
    clickRole: ['button', name],
  })),
];
/** The rule chosen among those a page offers, which stand under what they are read from. */
const sjalfgengiRule = (name: string): LoopCheck => ({
  ...exploreFind({ role: 'button', name }),
  prompt: { css: '[data-question]' },
  // The question's own words: its box also holds the line that answers a choice.
  signature: { css: '[data-question] [role="group"] > span' },
  midItem: true,
});
/**
 * Formerki ΔS in Gibbs-orka (`3-ar/thermodynamics-predictor`): the change read from the
 * equation and the sign of ΔS, checked together. The twelve equations and both rows of options
 * stand in a fixed order, so a path answers them right from this list.
 */
const FORMERKI_OPEN: ScreenStep[] = [{ css: '[data-mode-start="formerki"]' }];
const FORMERKI_BYRJA: ScreenStep[] = [
  ...FORMERKI_OPEN,
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
];
const formerkiPick = (change: string, sign: string): ScreenStep[] => [
  { clickRole: ['radio', change] },
  { clickRole: ['radio', sign] },
];
const FORMERKI_UP = formerkiPick('Mólum af gasi fjölgar', 'ΔS > 0');
const FORMERKI_DOWN = formerkiPick('Mólum af gasi fækkar', 'ΔS < 0');
const FORMERKI_SOLID_GOES = formerkiPick('Fast efni bráðnar eða leysist upp', 'ΔS > 0');
const FORMERKI_SOLID_FORMS = formerkiPick('Fast efni myndast', 'ΔS < 0');
const FORMERKI_EVEN = formerkiPick('Jafnmörg mól af gasi', 'Erfitt að spá');
const FORMERKI_RIGHT: ScreenStep[][] = [
  FORMERKI_UP,
  FORMERKI_SOLID_GOES,
  FORMERKI_DOWN,
  FORMERKI_EVEN,
  FORMERKI_SOLID_GOES,
  FORMERKI_SOLID_FORMS,
  FORMERKI_UP,
  FORMERKI_EVEN,
  FORMERKI_DOWN,
  FORMERKI_EVEN,
  FORMERKI_DOWN,
  FORMERKI_UP,
];
/** The first `count` equations answered right, and on to the next, or to the result. */
const formerkiPast = (count: number): ScreenStep[] => [
  ...FORMERKI_BYRJA,
  ...FORMERKI_RIGHT.slice(0, count).flatMap((picks, i): ScreenStep[] => [
    ...picks,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === FORMERKI_RIGHT.length - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
];
const formerkiLoop = (answer: ScreenStep[], more: Partial<LoopCheck> = {}): LoopCheck => ({
  prompt: { css: '[data-item-equation]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se', 'landscape'],
  landscapeScrollsToAction: 1,
  ...more,
});
/**
 * Atómsmiðjan and Smíðað eftir pöntun in Lotukerfið (`1-ar/lotukerfid`): an atom changed one
 * particle at a time. The plus and minus buttons are named by what they do, so a step reads
 * `Bæta við nifteind`. Smíðað eftir pöntun takes an order, and `ATOM_ORDERS` is the presses
 * that build each of the eight from the atom it starts with.
 */
const atomAdd = (particle: string, times = 1): ScreenStep[] =>
  Array.from({ length: times }, () => ({ clickRole: ['button', `Bæta við ${particle}`] }));
const atomTake = (particle: string, times = 1): ScreenStep[] =>
  Array.from({ length: times }, () => ({ clickRole: ['button', `Taka burt ${particle}`] }));
const ATOM_OPEN: ScreenStep[] = [{ css: '[data-level-card="atom"]' }, SETTLE];
const ATOM_PREDICT: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Sjá hvað gerist'] },
  ...EXPLORE_ONWARD,
  SETTLE,
];
const ATOM_SECOND: ScreenStep[] = [...ATOM_OPEN, ...ATOM_PREDICT];
const ATOM_THIRD: ScreenStep[] = [...ATOM_SECOND, ...ATOM_PREDICT];
const ATOM_WORKSHOP: ScreenStep[] = [...ATOM_THIRD, ...ATOM_PREDICT];
/** Three of the four found: samsæta, anjón and katjón. One more róteind makes nitur. */
const ATOM_THREE_FOUND: ScreenStep[] = [
  ...ATOM_WORKSHOP,
  ...atomAdd('nifteind'),
  ...atomAdd('rafeind'),
  ...atomTake('rafeind', 2),
];
const PONTUN_OPEN: ScreenStep[] = [{ css: '[data-level-card="pontun"]' }, SETTLE];
/**
 * Mynstrið in Lotukerfið: the row length and then the number of empty places are set with a row
 * of buttons named by their number, and three predictions on the table follow.
 */
const MYNSTUR_OPEN: ScreenStep[] = [{ css: '[data-level-card="mynstur"]' }, SETTLE];
const MYNSTUR_GAPS: ScreenStep[] = [
  ...MYNSTUR_OPEN,
  { clickRole: ['button', '7'] },
  ...EXPLORE_ONWARD,
  SETTLE,
];
const MYNSTUR_PREDICT: ScreenStep[] = [
  ...MYNSTUR_GAPS,
  { clickRole: ['button', '2'] },
  ...EXPLORE_ONWARD,
  SETTLE,
];
const MYNSTUR_ARGON: ScreenStep[] = [...MYNSTUR_PREDICT, ...ATOM_PREDICT];
const MYNSTUR_OUTER: ScreenStep[] = [...MYNSTUR_ARGON, ...ATOM_PREDICT];
/** The button is up to 200 px under the screen of a phone held sideways, two short scrolls. */
const MYNSTUR_PREDICTION: LoopCheck = {
  ...EXPLORE_PREDICTION,
  viewports: ['android', 'iphone', 'landscape'],
  landscapeScrollsToAction: 2,
};
/**
 * Einingagreining's opening Tveir kvarðar: a prediction, strips measured on a ruler with two
 * scales, and two predictions. The way on comes with the third strip read and the sum that is the
 * same for all of them.
 */
const KVARD_OPEN: ScreenStep[] = [{ css: '[data-level-card="kvardar"]' }, SETTLE];
const KVARD_RULER: ScreenStep[] = [...KVARD_OPEN, ...ATOM_PREDICT];
const kvardStrip = (name: string): ScreenStep => ({ css: `button:text-is("${name}")` });
/** Three strips read and a sum that is not the same for them. */
const KVARD_WRONG_SUM: ScreenStep[] = [
  ...KVARD_RULER,
  kvardStrip('B'),
  kvardStrip('C'),
  { clickRole: ['button', 'cm × tommur'] },
  SETTLE,
];
const KVARD_FACTOR: ScreenStep[] = [
  ...KVARD_WRONG_SUM,
  { clickRole: ['button', 'cm / tommur'] },
  ...EXPLORE_ONWARD,
  SETTLE,
];
const KVARD_WARM: ScreenStep[] = [...KVARD_FACTOR, ...ATOM_PREDICT];
/**
 * Þrjár blöðrur, the opening of Takmarkandi hvarfefni (`1-ar/takmarkandi`): three predictions with
 * a flask to set and a table to fill between them. More magnesium than in flask C makes no larger
 * balloon, so the page is held one press short of its way on, which more acid gives.
 */
const BLODRUR_OPEN: ScreenStep[] = [{ css: '[data-level-card="blodrur"]' }, SETTLE];
const BLODRUR_FLASK: ScreenStep[] = [...BLODRUR_OPEN, ...ATOM_PREDICT];
const BLODRUR_MORE_STRIPS: ScreenStep[] = [
  ...BLODRUR_FLASK,
  { css: 'button:text-is("8")' },
  { css: 'button:text-is("4")' },
  SETTLE,
];
const BLODRUR_MOLECULES: ScreenStep[] = [
  ...BLODRUR_MORE_STRIPS,
  { css: 'button:text-is("100")' },
  ...EXPLORE_ONWARD,
  SETTLE,
];
/** Asked to run three times, which there is not enough N₂ for. */
const BLODRUR_TOO_MANY: ScreenStep[] = [
  ...BLODRUR_MOLECULES,
  ...ATOM_PREDICT,
  { css: 'button:text-is("3")' },
  SETTLE,
];
const BLODRUR_GRAMS: ScreenStep[] = [
  ...BLODRUR_TOO_MANY,
  { css: 'button:text-is("2")' },
  ...EXPLORE_ONWARD,
  SETTLE,
];
/**
 * Kanna in Reynsluformúlur (`1-ar/reynsluformulur`): magnesium burnt in a crucible. A prediction,
 * the crucible heated until its mass stands still, two more predictions, and then the compounds.
 */
const DEIGLA_OPEN: ScreenStep[] = [{ css: '[data-phase-card="kanna"]' }, SETTLE];
const DEIGLA_WEIGHED: ScreenStep[] = [...DEIGLA_OPEN, ...ATOM_PREDICT];
/** `Hætta að hita` while the mass is still rising. */
const DEIGLA_TOO_SOON: ScreenStep[] = [
  ...DEIGLA_WEIGHED,
  WAIT_GUARD,
  { clickRole: ['button', 'Hætta að hita'] },
  SETTLE,
];
/** Heated three times more, so the last heating changed nothing. */
const DEIGLA_CONSTANT: ScreenStep[] = [
  ...DEIGLA_WEIGHED,
  WAIT_GUARD,
  ...Array.from({ length: 3 }, (): ScreenStep => ({ clickRole: ['button', 'Hita aftur'] })),
  SETTLE,
];
const DEIGLA_LONGER: ScreenStep[] = [
  ...DEIGLA_CONSTANT,
  { clickRole: ['button', 'Hætta að hita'] },
  ...EXPLORE_ONWARD,
  SETTLE,
];
const DEIGLA_ATOMS: ScreenStep[] = [...DEIGLA_LONGER, ...ATOM_PREDICT];
const DEIGLA_COMPOUNDS: ScreenStep[] = [...DEIGLA_ATOMS, ...ATOM_PREDICT];
/**
 * Stærri eða minni tala? in Einingagreining: the number that can be right, picked before anything
 * is worked out. The items and their options stand in a fixed order, so a path answers them right
 * from this list of places.
 */
const SIZE_BYRJA: ScreenStep[] = [
  { css: '[data-level-card="staerd"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  SETTLE,
];
const SIZE_RIGHT = [4, 1, 3, 4, 1, 2, 2, 2];
const sizePick = (place: number): ScreenStep => ({
  css: `[role="radiogroup"] > [role="radio"]:nth-child(${place})`,
});
/** The first `count` items answered right, and on to the next, or to the result. */
const sizePast = (count: number): ScreenStep[] => [
  ...SIZE_BYRJA,
  ...SIZE_RIGHT.slice(0, count).flatMap((place, i): ScreenStep[] => [
    sizePick(place),
    // Athuga takes no press within 400 ms of Næsta, and Næsta none within 400 ms of appearing.
    WAIT_GUARD,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === SIZE_RIGHT.length - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
  SETTLE,
];
const sizeLoop = (place: number): LoopCheck => ({
  prompt: { css: '[data-size-item]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [sizePick(place)],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se', 'landscape'],
  landscapeScrollsToAction: 1,
});
/**
 * Flæðiritið in Einingakeðjan (`1-ar/einingakedjan`): two predictions on what an equation says
 * about mass and four routes on a map of units. A station is named by its column and its row, and
 * each list below is the shortest way through one map.
 */
const LEID_OPEN: ScreenStep[] = [...ekOpen('leidakort'), SETTLE];
const leidStations = (...stations: string[]): ScreenStep[] =>
  stations.map((at) => ({ css: `[data-station="${at}"]` }));
const LEID_PETROL: ScreenStep[] = [...LEID_OPEN, ...ATOM_PREDICT];
const LEID_ALUMINIUM: ScreenStep[] = [
  ...LEID_PETROL,
  ...leidStations('0-1', '0-2', '1-2', '1-1'),
  ...EXPLORE_ONWARD,
  SETTLE,
];
/** Straight from grams to grams first, which no one ratio does, and then the way round. */
const LEID_COEFFICIENTS: ScreenStep[] = [
  ...LEID_ALUMINIUM,
  ...leidStations('1-1', '0-2', '1-2', '1-1'),
  ...EXPLORE_ONWARD,
  SETTLE,
];
const LEID_METHANE: ScreenStep[] = [...LEID_COEFFICIENTS, ...ATOM_PREDICT];
const LEID_WATER: ScreenStep[] = [
  ...LEID_METHANE,
  ...leidStations('0-2', '1-2', '1-1'),
  ...EXPLORE_ONWARD,
  SETTLE,
];
/** Getur svarið staðist?: four fixed verdicts, and the place of the right one for each item. */
const STENST_BYRJA: ScreenStep[] = [
  ...ekOpen('stenst'),
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  SETTLE,
];
const STENST_RIGHT = [1, 4, 3, 2, 4, 1, 3, 2];
const stenstPast = (count: number): ScreenStep[] => [
  ...STENST_BYRJA,
  ...STENST_RIGHT.slice(0, count).flatMap((place, i): ScreenStep[] => [
    sizePick(place),
    WAIT_GUARD,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === STENST_RIGHT.length - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
  SETTLE,
];
const stenstLoop = (place: number): LoopCheck => ({
  ...sizeLoop(place),
  prompt: { css: '[data-stenst-item]' },
});
/**
 * Jafna og mynd in Stilla efnajöfnur: the picture of molecules that fits an equation, or the
 * equation that fits a picture. The options are shuffled each round, so a path picks by what the
 * option says: an equation as it is written, or enough of a picture's label to tell it apart.
 */
const MYND_BYRJA: ScreenStep[] = [
  { css: '[data-level-card="mynd"]' },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  SETTLE,
];
const MYND_RIGHT = [
  '3 rammar, hver með 2 H.',
  '2 rammar, hver með 2 H og 1 O.',
  '1 rammi með 2 N; 3 rammar',
  'H₂ + Cl₂ → 2HCl',
  '1 rammi með 2 O. Hægra megin: 2 rammar',
  '2H₂O₂ → 2H₂O + O₂',
  '; 2 rammar, hver með 2 O. Hægra',
  'C₂H₄ + 3O₂ → 2CO₂ + 2H₂O',
];
const myndPick = (name: string): ScreenStep => ({ clickRole: ['radio', name] });
/** The first `count` items answered right, and on to the next, or to the result. */
const myndPast = (count: number): ScreenStep[] => [
  ...MYND_BYRJA,
  ...MYND_RIGHT.slice(0, count).flatMap((name, i): ScreenStep[] => [
    myndPick(name),
    WAIT_GUARD,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === MYND_RIGHT.length - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
  SETTLE,
];
const myndLoop = (name: string): LoopCheck => ({
  prompt: { css: '[data-mynd-item]' },
  action: { role: 'button', name: 'Athuga' },
  answer: [myndPick(name)],
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se', 'landscape'],
  landscapeScrollsToAction: 1,
});
/** Wrong twice, so that the answer is printed. */
const myndTwice = (past: number, name: string): ScreenStep[] => [
  ...myndPast(past),
  myndPick(name),
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  SETTLE,
];
/**
 * Jónapúsl in Nafnakerfið: a prediction, six compounds laid down ion by ion, and three predictions.
 * The page opens on one Na⁺ and one O²⁻, and the last press of all makes NaF. An ion's own button is
 * found by its whole text, since `F⁻` stands in the names of the two buttons that count it too.
 */
const puslCount = (more: 'Fleiri' | 'Færri', ion: string): ScreenStep => ({
  clickRole: ['button', `${more} ${ion}`],
});
const puslIon = (ion: string): ScreenStep => ({ css: `button:text-is("${ion}")` });
const PUSL_OPEN: ScreenStep[] = [{ css: '[data-level-card="pusl"]' }, SETTLE];
const PUSL_PAGE: ScreenStep[] = [...PUSL_OPEN, ...ATOM_PREDICT];
/** Five made, and one Na⁺ against two F⁻ on the table. */
const PUSL_FIVE: ScreenStep[] = [
  ...PUSL_PAGE,
  puslCount('Fleiri', 'Na⁺'),
  puslIon('Mg²⁺'),
  puslCount('Færri', 'Mg²⁺'),
  puslIon('Al³⁺'),
  puslCount('Fleiri', 'Al³⁺'),
  puslCount('Fleiri', 'O²⁻'),
  puslCount('Fleiri', 'O²⁻'),
  puslIon('F⁻'),
  puslCount('Færri', 'Al³⁺'),
  puslIon('Mg²⁺'),
  puslCount('Færri', 'F⁻'),
  puslIon('Na⁺'),
  SETTLE,
];
const PUSL_BRACKETS: ScreenStep[] = [
  ...PUSL_FIVE,
  puslCount('Færri', 'F⁻'),
  ...EXPLORE_ONWARD,
  SETTLE,
];
const PUSL_COPPER: ScreenStep[] = [...PUSL_BRACKETS, ...ATOM_PREDICT];
const PUSL_MOLECULE: ScreenStep[] = [...PUSL_COPPER, ...ATOM_PREDICT];
const ATOM_ORDERS: ScreenStep[][] = [
  atomAdd('nifteind', 2),
  atomTake('rafeind'),
  [...atomAdd('róteind'), ...atomAdd('nifteind'), ...atomAdd('rafeind')],
  atomAdd('rafeind'),
  atomAdd('nifteind', 2),
  [...atomAdd('róteind', 2), ...atomAdd('nifteind', 3), ...atomAdd('rafeind', 2)],
  [...atomTake('róteind', 2), ...atomTake('nifteind', 2)],
  [...atomAdd('róteind', 3), ...atomAdd('nifteind', 4)],
];
const pontunPast = (count: number): ScreenStep[] => [
  ...PONTUN_OPEN,
  ...ATOM_ORDERS.slice(0, count).flatMap((presses, i): ScreenStep[] => [
    ...presses,
    { clickRole: ['button', 'Athuga'] },
    WAIT_GUARD,
    { clickRole: ['button', i === ATOM_ORDERS.length - 1 ? 'Sjá niðurstöður' : 'Næsta'] },
  ]),
  SETTLE,
];
const pontunLoop = (answer: ScreenStep[], more: Partial<LoopCheck> = {}): LoopCheck => ({
  prompt: { css: '[data-order-text]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se', 'landscape'],
  ...more,
});
/**
 * Lögmál Hess, the game's own sections (2026-12-23). Part 1's options come in a new order
 * each run, so its first item, which has two options, takes whichever is first; later items
 * name the option they press.
 */
const HESS_HEAT_FIELD = 'input[inputmode="decimal"]';
/** Varmamælingar or Tengjaorka past its teaching page. */
const hessHeatOpen = (title: string): ScreenStep[] => [
  { clickRole: ['button', title] },
  SETTLE,
  { clickRole: ['button', 'Byrja'] },
  SETTLE,
];
const HESS_VARMI_OPEN = hessHeatOpen('Varmamælingar');
const HESS_TENGI_OPEN = hessHeatOpen('Tengjaorka');
const HESS_GROMM_OPEN = hessHeatOpen('Frá grömmum í kJ');
/** `count` of either section's problems left after one wrong answer. */
const hessHeatPast = (count: number): ScreenStep[] =>
  Array.from({ length: count }, (): ScreenStep[] => [
    { fill: [HESS_HEAT_FIELD, '99999'] },
    { clickRole: ['button', 'Athuga'] },
    // Næsta ignores a press within 400 ms of appearing.
    { wait: 500 },
    { clickRole: ['button', 'Næsta'] },
    WAIT_GUARD,
  ]).flat();
const HESS_LEVEL1_OPEN: ScreenStep[] = [
  { clickRole: ['button', '1. Formerki ΔH og reglurnar tvær'] },
  { clickRole: ['button', 'Byrja'] },
];
const HESS_LEVEL3_OPEN: ScreenStep[] = [
  { clickRole: ['button', '3. ΔH úr myndunarvermi'] },
  { clickRole: ['button', 'Byrja'] },
];
/** One part 1 item answered with its first option, and on to the next. */
const HESS_LEVEL1_ITEM: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  // Næsta ignores a press within 400 ms of appearing.
  { wait: 500 },
  { clickRole: ['button', 'Næsta'] },
  WAIT_GUARD,
];
/** Part 1's second item, the first with four options and the turn-and-multiply tool. */
const HESS_LEVEL1_SECOND: ScreenStep[] = [...HESS_LEVEL1_OPEN, ...HESS_LEVEL1_ITEM];
/** All six part 1 items answered, through to the result. */
const HESS_LEVEL1_PLAYED: ScreenStep[] = [
  ...Array.from({ length: 5 }, () => HESS_LEVEL1_ITEM).flat(),
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
/** `count` part 2 puzzles passed: one card alone is wrong, and Sleppa follows a wrong check. */
const hessSkipPuzzles = (count: number): ScreenStep[] =>
  Array.from({ length: count }, (): ScreenStep[] => [
    { css: 'button[data-equation-select]' },
    { clickRole: ['button', 'Athuga'] },
    // Sleppa ignores a press within 400 ms of the wrong check.
    WAIT_GUARD,
    { clickRole: ['button', 'Sleppa'] },
    SETTLE,
  ]).flat();
/**
 * Part 2's six counted puzzles passed, which leaves its result on screen: `0 af 6 rétt`, and
 * under the two buttons the way into the two Ítarefni puzzles.
 */
const HESS_PART2_RESULT: ScreenStep[] = [
  { clickRole: ['button', '2. Jöfnur lagðar saman'] },
  ...hessSkipPuzzles(6),
];
/** From that result into the first Born-Haber puzzle. A result's buttons wait 400 ms. */
const HESS_PART2_EXTRAS: ScreenStep[] = [
  ...HESS_PART2_RESULT,
  WAIT_GUARD,
  { clickRole: ['button', 'Opna ítarefni'] },
  SETTLE,
];
/** Part 2's first puzzle solved: the first card as it is, the second turned round. */
const HESS_PUZZLE1_SOLVED: ScreenStep[] = [
  { css: 'button[data-equation-select]' },
  { css: '[data-equation-card]:nth-child(2) button[aria-label="Snúa við jöfnu"]' },
  { css: '[data-equation-card]:nth-child(2) button[data-equation-select]' },
  { clickRole: ['button', 'Athuga'] },
];

// Gibbs-orka. A level shuffles its problems, so nothing here depends on the draw:
// no problem has a ΔG° near 99999, so the check is wrong whichever came first.
const VARMA_WRONG: ScreenStep[] = [
  { fill: ['#thermo-delta-g', '99999'] },
  { clickRole: ['radio', 'Jafnvægi'] },
  { clickRole: ['button', 'Athuga'] },
];
// The second try. A wrong verdict was cleared and is picked again; a right one (jafnvægi is
// right for the one problem that sits at its own umbreytingarhitastig) is locked with its
// pick kept, and then there is no radio to tap.
const VARMA_SECOND_WRONG: ScreenStep[] = [
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  { cssAll: '[role="radio"]:not([disabled])' },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
];
const varmaPast = (count: number, last = 'Næsta'): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    ...VARMA_WRONG,
    WAIT_GUARD,
    { clickRole: ['button', i === count - 1 ? last : 'Næsta'] },
  ]).flat();
// ΔG° og K: the first five problems ask for K in two fields, the last two for ΔG° in one.
const GIBBSK_OPEN: ScreenStep[] = [
  { clickRole: ['button', 'ΔG° og K'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
];
// No K in the set is near 9 × 10⁷, so the check is wrong on each of the five.
const GIBBSK_WRONG: ScreenStep[] = [
  { fill: ['input[aria-label="Tala"]', '9'] },
  { fill: ['input[aria-label="Veldisvísir"]', '7'] },
  { clickRole: ['button', 'Athuga'] },
];
const gibbskPast = (count: number, last = 'Næsta'): ScreenStep[] =>
  Array.from({ length: count }, (_, i): ScreenStep[] => [
    ...(i < 5
      ? GIBBSK_WRONG
      : [
          { fill: ['#thermo-gibbsk-answer', '999'] } as ScreenStep,
          { clickRole: ['button', 'Athuga'] } as ScreenStep,
        ]),
    WAIT_GUARD,
    { clickRole: ['button', i === count - 1 ? last : 'Næsta'] },
  ]).flat();

/** Oxun og afoxun's Kerspenna: a teaching page's button ignores a press within 400 ms. */
const KERSPENNA_ONWARD: ScreenStep[] = [{ wait: 450 }, { clickRole: ['button', 'Áfram'] }];
/** Past its three teaching pages, to the first question. */
const KERSPENNA_QUESTIONS: ScreenStep[] = [
  { clickRole: ['button', 'Kerspenna'] },
  ...KERSPENNA_ONWARD,
  ...KERSPENNA_ONWARD,
  { wait: 450 },
  { clickRole: ['button', 'Byrja'] },
];

/** Oxun og afoxun's part 3 at its first problem's second step, where the electrons are counted. */
const REDOX_TO_STEP_2: ScreenStep[] = [
  { clickRole: ['button', '3. Stilla redox-jöfnur'] },
  { clickRole: ['button', 'Byrja'] },
  { fill: ['#oxidized-input', 'Zn'] },
  { fill: ['#reduced-input', 'Cu'] },
  { clickRole: ['button', 'Athuga'] },
  // Næsta ignores a press within 400 ms of appearing.
  { wait: 500 },
  { clickRole: ['button', 'Næsta'] },
  { wait: 450 },
];

/**
 * Lewis-myndir, part 3 to its result. Five questions, the first option of each: whatever the
 * shuffle put first, the way on is Næsta, with or without a second try beside it.
 */
const LEWIS_L3_RESULT: ScreenStep[] = [
  { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
  { clickRole: ['button', 'Byrja'] },
  ...Array.from({ length: 4 }).flatMap((): ScreenStep[] => [
    { css: '[role="radio"]' },
    { clickRole: ['button', 'Athuga'] },
    { wait: 500 },
    { clickRole: ['button', 'Næsta'] },
    { wait: 450 },
  ]),
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
];

/** On to the Ítarefni on vokmyndir, which open on a page of their own. */
const LEWIS_L3_EXTRAS: ScreenStep[] = [
  ...LEWIS_L3_RESULT,
  // The result's buttons ignore a press within 400 ms of appearing.
  { wait: 450 },
  { clickRole: ['button', 'Opna ítarefni'] },
];

/**
 * Lífræn nafnagift, the game's own sections (2026-12-23). Each opens on teaching pages; a
 * page's button ignores a press within 400 ms of the page opening. The options of part 1 and
 * part 3 come in a new order each run, so a path that must be wrong names the option it
 * presses. Part 2 keeps the way a name is given from one molecule to the next, so a path
 * passes molecules by typing.
 */
const ORG_NAME_FIELD = 'input[placeholder="Sláðu inn nafnið..."]';
const orgCard = (id: string): ScreenStep => ({ css: `[data-level-card="${id}"]` });
const ORG_PAGE: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Áfram'] }];
const ORG_BEGIN: ScreenStep[] = [WAIT_GUARD, { clickRole: ['button', 'Byrja'] }, SETTLE];
/** Part 1's third page: a chain to try both controls on, and only then `Byrja`. */
const ORG_L1_CHAIN: ScreenStep[] = [orgCard('level1'), ...ORG_PAGE, ...ORG_PAGE];
const ORG_L1_OPEN: ScreenStep[] = [
  ...ORG_L1_CHAIN,
  { clickRole: ['button', 'Bæta við kolefni'] },
  { clickRole: ['button', 'Tengið milli C1 og C2'] },
  ...ORG_BEGIN,
];
const ORG_L2_OPEN: ScreenStep[] = [orgCard('level2'), ...ORG_BEGIN];
// Part 3 has two taught pages (four groups, then the ester) before its eleven questions.
const ORG_L3_OPEN: ScreenStep[] = [orgCard('level3'), ...ORG_PAGE, ...ORG_BEGIN];
const ORG_BUILD_OPEN: ScreenStep[] = [orgCard('build'), ...ORG_BEGIN];
/** One question answered with its first option, and on to the next. */
const ORG_CHOICE_ITEM: ScreenStep[] = [
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  // Næsta ignores a press within 400 ms of appearing.
  { wait: 500 },
  { clickRole: ['button', 'Næsta'] },
  WAIT_GUARD,
];
/** All ten part 1 questions answered, through to the result. */
const ORG_L1_PLAYED: ScreenStep[] = [
  ...Array.from({ length: 9 }, () => ORG_CHOICE_ITEM).flat(),
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
/** All eleven counted part 3 questions answered, through to the result. */
const ORG_L3_PLAYED: ScreenStep[] = [
  ...Array.from({ length: 10 }, () => ORG_CHOICE_ITEM).flat(),
  { css: '[role="radio"]' },
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
];
/** Reynsluformúlur's part 3 through its four counted problems, into its Ítarefni page. */
const REYNSLU_L3_EXTRAS: ScreenStep[] = [
  { clickRole: ['button', '3. Sameindaformúla og bruni'] },
  { wait: 450 },
  { clickRole: ['button', 'Byrja'] },
  { fill: ['#n-input', '1'] },
  { clickRole: ['button', 'Athuga'] },
  { wait: 450 },
  { clickRole: ['button', 'Næsta'] },
  { fill: ['#n-input', '1'] },
  { clickRole: ['button', 'Athuga'] },
  { wait: 450 },
  { clickRole: ['button', 'Næsta'] },
  { fill: ['#n-input', '1'] },
  { clickRole: ['button', 'Athuga'] },
  { wait: 450 },
  { clickRole: ['button', 'Næsta'] },
  { fill: ['#n-input', '1'] },
  { clickRole: ['button', 'Athuga'] },
  { wait: 450 },
  { clickRole: ['button', 'Sjá niðurstöður'] },
  // The result's buttons ignore a press within 400 ms of opening.
  { wait: 450 },
  { clickRole: ['button', 'Opna ítarefni'] },
];
/** From part 3's result into its Ítarefni: the first of its two pages. */
const ORG_L3_EXTRAS: ScreenStep[] = [
  ...ORG_L3_OPEN,
  ...ORG_L3_PLAYED,
  // The result's buttons ignore a press within 400 ms of opening.
  WAIT_GUARD,
  { clickRole: ['button', 'Opna ítarefni'] },
];
/** A name built from two parts: próp- and -en, wrong for the first molecule (etan). */
const ORG_L2_WRONG_PARTS: ScreenStep[] = [
  { css: '[data-drop-pool] [data-item-id="prefix-prop"]' },
  { css: '[data-zone-id="zone-prefix"]' },
  { css: '[data-drop-pool] [data-item-id="suffix-en"]' },
  { css: '[data-zone-id="zone-suffix"]' },
];
/** `count` part 2 molecules passed by typing a name: `metan` is none of the fifteen. */
const orgL2Past = (count: number): ScreenStep[] => [
  { clickRole: ['button', 'Skrifa nafnið í staðinn'] },
  ...Array.from({ length: count }, (): ScreenStep[] => [
    { fill: [ORG_NAME_FIELD, 'metan'] },
    { clickRole: ['button', 'Athuga'] },
    { wait: 500 },
    { clickRole: ['button', 'Næsta'] },
    WAIT_GUARD,
  ]).flat(),
];

/**
 * The parts of the games for EFNA3RL05 (`3-ar/lotubundnir-eiginleikar`, `3-ar/galvaniker`,
 * `3-ar/rafgreining`, `3-ar/kjarnahvorf`, `3-ar/helmingunartimi`, `3-ar/kjarnorka`), whose items all
 * run in the shared `ItemPractice`. A wrong first try offers Næsta beside Reyna aftur, so a path goes
 * past an item with whatever is quickest to enter: the first option, a 1 in every field, the things in
 * the order they stand, or the middle of each open line on the graph.
 */
const openPart = (section: string): ScreenStep[] => [
  { css: `[data-level-card="${section}"]` },
  { wait: 300 },
];
const startPart = (section: string): ScreenStep[] => [
  ...openPart(section),
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const ITEM_CHOICE: ScreenStep[] = [{ css: '[role="radio"]' }];
const itemField = (n: number) => `[data-lab-field]:nth-child(${n}) input`;
const itemNumbers = (...values: string[]): ScreenStep[] =>
  values.map((value, i): ScreenStep => ({ fill: [itemField(i + 1), value] }));
const ITEM_ORDER: ScreenStep[] = [{ cssAll: 'button[aria-pressed]' }];
const lotuPlot = (...zs: number[]): ScreenStep[] =>
  zs.map((z): ScreenStep => ({ css: `[data-point="${z}"]` }));
const pastItems = (...answers: ScreenStep[][]): ScreenStep[] =>
  answers.flatMap((answer) => [
    ...answer,
    { clickRole: ['button', 'Athuga'] } as ScreenStep,
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] } as ScreenStep,
    WAIT_GUARD,
  ]);
/** The same wrong answer twice, which prints the right one. */
const itemTwice = (answer: ScreenStep[]): ScreenStep[] => [
  ...answer,
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
];
const itemLoop = (answer: ScreenStep[], more: Partial<LoopCheck> = {}): LoopCheck => ({
  prompt: { css: '[data-item]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  viewports: ['android', 'iphone', 'se'],
  ...more,
});
const typedItem = (...values: string[]): LoopCheck =>
  itemLoop(itemNumbers(...values), {
    typed: true,
    together: [[{ css: '[data-item]' }, { css: itemField(values.length) }]],
  });
const PART_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone', 'se'],
};
const partPredicted = (section: string, times: number): ScreenStep[] => [
  ...openPart(section),
  ...Array.from({ length: times }, () => VARMABEKKUR_PREDICT).flat(),
];
/** Past the two graphs the student draws, to the four lines without names. */
const LOTU_TO_LETTERS: ScreenStep[] = [
  ...openPart('linurit'),
  ...pastItems(
    lotuPlot(6, 8, 10),
    ITEM_CHOICE,
    lotuPlot(6, 8, 10),
    ITEM_CHOICE,
    lotuPlot(11, 14, 18)
  ),
];
/** One step short of natríum's energy difference. */
const LOTU_NEARLY: ScreenStep[] = [...partPredicted('ljos', 2), { fill: ['#orkumunur', '336'] }];
const LOTU_TO_LAST_LIGHT: ScreenStep[] = [
  ...LOTU_NEARLY,
  { clickRole: ['button', 'Auka orkumuninn'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  WAIT_GUARD,
];

/**
 * Lífræn efnahvörf (`3-ar/lifraen-efnahvorf`): Kanna, eight numbered sections and the mixed
 * practice Hvað myndast?, which asks for each reaction's kind and then its product. In Sveigðar
 * örvar a press on a place that has a pair and then on an atom draws an arrow, and in Kjarnsækin
 * skiptihvörf a bond and an atom are marked on the line drawings. A wrong first try offers Næsta
 * beside Reyna aftur, so a path goes past an item on one half of its answer. Both sections draw
 * more under the item once it is checked, so its own words name it (`signature`).
 */
const sectionOpen = (section: string): ScreenStep[] => [
  { css: `[data-level-card="${section}"]` },
  { wait: 300 },
];
const hvorfAtom = (id: string): ScreenStep => ({ css: `[data-press-atom="${id}"]` });
const hvorfBond = (id: string): ScreenStep => ({ css: `[data-press-bond="${id}"]` });
/** Past `times` predictions on whatever stands first. */
const sectionPredicted = (section: string, times: number): ScreenStep[] => [
  ...sectionOpen(section),
  ...Array.from({ length: times }, () => [...VARMABEKKUR_PREDICT, WAIT_GUARD]).flat(),
];
const sectionPast = (...answers: ScreenStep[][]): ScreenStep[] =>
  answers.flatMap((answer) => [
    ...answer,
    { clickRole: ['button', 'Athuga'] } as ScreenStep,
    WAIT_GUARD,
    { clickRole: ['button', 'Næsta'] } as ScreenStep,
    WAIT_GUARD,
  ]);
/** The same wrong answer twice, which prints the right one. */
const sectionTwice = (answer: ScreenStep[]): ScreenStep[] => [
  ...answer,
  { clickRole: ['button', 'Athuga'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Reyna aftur'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Athuga'] },
  { wait: 500 },
];
const sectionLoop = (answer: ScreenStep[], more: Partial<LoopCheck> = {}): LoopCheck => ({
  prompt: { css: '[data-item]' },
  action: { role: 'button', name: 'Athuga' },
  answer,
  verdict: { css: '.feedback-panel' },
  next: { role: 'button', name: 'Næsta' },
  signature: { css: '[data-item] > p:nth-of-type(2)' },
  viewports: ['android', 'iphone', 'se'],
  ...more,
});
const SECTION_START: ScreenStep[] = [{ clickRole: ['button', 'Byrja'] }, WAIT_GUARD];
const HVORF_FIRST: ScreenStep[] = [{ css: '[role="radio"]' }];
const pressNames = (...names: string[]): ScreenStep[] =>
  names.map((name) => ({ clickRole: ['button', name] }));
/** Kanna's search: every substance but H⁺ has reacted with some other, and eten is picked. */
const HVORF_FIVE_REACTED: ScreenStep[] = [
  ...sectionPredicted('kanna', 2),
  ...pressNames('OH⁻', 'NH₃', 'NH₃', 'HBr', 'OH⁻', '(CH₃)₃C⁺', 'Eten'),
];
const HVORF_ALL_REACTED: ScreenStep[] = [...HVORF_FIVE_REACTED, ...pressNames('H⁺')];
const HVORF_RULE = 'Annað getur gefið rafeindapar og hitt er jákvætt hlaðið eða δ+';
/** One arrow to each of the first five tasks: the whole answer of the fourth and the fifth. */
const HVORF_TO_BUTENE: ScreenStep[] = [
  ...sectionOpen('orvar'),
  ...SECTION_START,
  ...sectionPast(
    [hvorfAtom('O'), hvorfAtom('H')],
    [hvorfAtom('N'), hvorfAtom('H')],
    [hvorfAtom('N'), hvorfAtom('C')],
    [hvorfBond('C-Br'), hvorfAtom('Br')],
    [hvorfAtom('O'), hvorfAtom('C')]
  ),
];
const hvorfReactant = (side: number) =>
  `[aria-label="Efnin sem hvarfast"] > div:nth-child(${side + 1})`;
/** Marks a bond of one reactant and an atom of the other. */
const hvorfMarks = (bondSide: number, bond: number, atom: number): ScreenStep[] => [
  { css: `${hvorfReactant(bondSide)} [data-press-bond="${bond}"]` },
  { css: `${hvorfReactant(1 - bondSide)} [data-press-atom="${atom}"]` },
];
const HVORF_TO_ESTER: ScreenStep[] = [
  ...sectionPredicted('skipti', 1),
  ...SECTION_START,
  ...sectionPast(hvorfMarks(0, 0, 0), hvorfMarks(0, 0, 0), hvorfMarks(0, 0, 0)),
];
const HVORF_ALL_RATES: ScreenStep[] = [
  ...sectionPredicted('leidir', 2),
  { clickRole: ['button', '1'] },
  { clickRole: ['button', '2'] },
];
const HVORF_PATHS_START: ScreenStep[] = [
  ...HVORF_ALL_RATES,
  { clickRole: ['button', '3'] },
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  WAIT_GUARD,
  ...SECTION_START,
];
const SECTION_PREDICTION: LoopCheck = {
  ...HESS_KANNA_PREDICTION,
  viewports: ['android', 'iphone'],
};
const SECTION_ONWARD: ScreenStep[] = [
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  WAIT_GUARD,
  { wait: 300 },
];
/** A search whose last press opens the way on. */
const foundLoop = (action: LoopCheck['action']): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action,
  answer: [],
  verdict: { css: '[data-found]' },
  next: { role: 'button', name: 'Áfram' },
  focusStays: true,
  viewports: ['android', 'iphone'],
});
/** A search whose last press opens the question it leads to. */
const askedLoop = (action: LoopCheck['action'], first: string): LoopCheck => ({
  ...foundLoop(action),
  verdict: { css: '[data-question] > p' },
  next: { role: 'radio', name: first },
});
/** The question a search leads to, with a wrong rule picked and the right one still to press. */
const ruleLoop = (rule: string): LoopCheck => ({
  ...foundLoop({ role: 'radio', name: rule }),
  prompt: { css: '[data-question] > p' },
  midItem: true,
});
/** Hvörf á bensenhring: all eight groups tried, then the question they lead to. */
const HVORF_ALL_GROUPS: ScreenStep[] = [
  ...sectionPredicted('bensen', 1),
  ...pressNames('CH₃', 'OH', 'Cl', 'Br', 'NO₂', 'COOH', 'CHO', 'COCH₃'),
];
const HVORF_RING_START: ScreenStep[] = [
  ...HVORF_ALL_GROUPS,
  { clickRole: ['radio', 'Fyrsta atómið hefur tvítengi við súrefni'] },
  ...SECTION_ONWARD,
  ...SECTION_START,
];
const hvorfRing = (group: string, carbon: number): ScreenStep[] => [
  { clickRole: ['button', group] },
  { css: `[data-ring] [data-atom="${carbon}"]` },
];
/** Álagningarhvörf: five of the six places tried, with the third alkene on screen. */
const hvorfAlkene = (carbon: number): ScreenStep => ({
  css: `[data-alkene] [data-atom="${carbon}"]`,
});
const HVORF_FIVE_LANDINGS: ScreenStep[] = [
  ...sectionPredicted('alagning', 1),
  hvorfAlkene(0),
  hvorfAlkene(1),
  ...pressNames('2-metýlprópen'),
  hvorfAlkene(0),
  hvorfAlkene(1),
  ...pressNames('2-metýlbút-2-en'),
  hvorfAlkene(1),
];
const HVORF_ALL_LANDINGS: ScreenStep[] = [...HVORF_FIVE_LANDINGS, hvorfAlkene(3)];
const HVORF_ADD_RULE = 'Það sem hefur fleiri vetni fyrir';
const HVORF_ADD_START: ScreenStep[] = [
  ...HVORF_ALL_LANDINGS,
  { clickRole: ['radio', HVORF_ADD_RULE] },
  ...SECTION_ONWARD,
  ...SECTION_START,
];
const hvorfAdd = (carbon: number, degree: string): ScreenStep[] => [
  hvorfAlkene(carbon),
  { clickRole: ['button', degree] },
];
/** Oxun og afoxun: the ladder climbed, then the three glasses. */
const HVORF_LADDER: ScreenStep[] = [
  ...sectionOpen('redox'),
  ...pressNames('etanól', 'etanal', 'etansýra'),
];
const HVORF_LADDER_RULE = 'Tengjum kolefnisins við súrefni fjölgar';
const HVORF_GLASSES: ScreenStep[] = [
  ...HVORF_LADDER,
  { clickRole: ['radio', HVORF_LADDER_RULE] },
  ...SECTION_ONWARD,
];
const HVORF_REDOX_START: ScreenStep[] = [
  ...HVORF_GLASSES,
  ...VARMABEKKUR_PREDICT,
  WAIT_GUARD,
  { wait: 300 },
  ...SECTION_START,
];
/** The options are shuffled, all but no reaction, which stands last. */
const HVORF_NO_REACTION: ScreenStep[] = [
  { css: '[role="radio"]:last-of-type' },
  { clickRole: ['button', 'Hvorugt'] },
];
/** Stakeindir og fjölliður: three CH₃Cl made, and two of each monomer's links added. */
const HVORF_THREE_MADE: ScreenStep[] = [
  ...sectionPredicted('stakeindir', 1),
  ...pressNames('CH₄', 'Cl₂', 'CH₄', 'Cl₂', 'CH₄', 'Cl₂'),
];
const HVORF_FIVE_LINKS: ScreenStep[] = [
  ...HVORF_THREE_MADE,
  ...pressNames('Stakeind'),
  ...SECTION_ONWARD,
  ...pressNames('Bæta við einliðu', 'Bæta við einliðu', 'klóreten'),
  ...pressNames('Bæta við einliðu', 'Bæta við einliðu', 'tetraflúoreten', 'Bæta við einliðu'),
];
const HVORF_RADICAL_START: ScreenStep[] = [
  ...HVORF_FIVE_LINKS,
  ...pressNames('Bæta við einliðu'),
  ...SECTION_ONWARD,
  ...SECTION_START,
];
const hvorfKind = (name: string): ScreenStep[] => [{ clickRole: ['radio', name] }];
/** Hvað myndast?: past the first two reactions, each its kind and then its product. */
const HVORF_TO_THIRD: ScreenStep[] = [
  ...sectionOpen('blandad'),
  ...sectionPast(hvorfKind('Oxun'), hvorfMarks(0, 0, 0), hvorfKind('Oxun'), hvorfRing('Cl', 3)),
];
/** Its first words are its own: which reaction it is, and from the second step on its kind. */
const HVORF_FIRST_WORDS = { signature: { css: '[data-item] > p:first-of-type' } };

/** For a section that asks its items in the same words: the position in the bar names the item. */
const countedLoop = (
  total: number,
  answer: ScreenStep[],
  more: Partial<LoopCheck> = {}
): LoopCheck =>
  sectionLoop(answer, { signature: { css: `[aria-label$=" af ${total}"]` }, ...more });
/**
 * The two mixed reviews (`1-ar/upprifjun-mol`, `2-ar/upprifjun-orka`). `mobile-games.spec.ts` does
 * not seed the draw, so a path answers whatever comes up: the first option, or a 9 in every field.
 */
const REVIEW_ANSWER: ScreenStep[] = [
  { css: 'main [role="radio"], main [data-item] input, main input' },
  { press: '9' },
  // An equation has up to four fields. On an option these presses change nothing.
  ...[1, 2, 3].flatMap((): ScreenStep[] => [{ press: 'Tab' }, { press: '9' }]),
];
const reviewSets = (...sets: readonly (readonly [id: string, total: number])[]): GameScreen[] => [
  { name: 'Valmynd', steps: [{ wait: 300 }] },
  ...sets.flatMap(([id, total]): GameScreen[] => [
    {
      name: id,
      steps: sectionOpen(id),
      loop: countedLoop(total, REVIEW_ANSWER),
    },
    {
      name: `${id}-svar`,
      steps: [...sectionOpen(id), ...REVIEW_ANSWER, { clickRole: ['button', 'Athuga'] }],
    },
  ]),
];
const reviewScreens = (mid: number, final: number) =>
  reviewSets(['aefingaprof', mid], ['lokaprof', final]);
/**
 * Hendni (`3-ar/hendni`): Kanna, where a molecule's mirror image is turned until it lies on the
 * molecule or never does, and three counted sections.
 */
const TRY_ALL: ScreenStep = { clickRole: ['button', 'Prófa allar 12 stöðurnar'] };
const hendniBall = (place: number): ScreenStep => ({ css: `[data-press-ball="${place}"]` });
/** CH₂Br₂ and CHBr₂F tried, which brings the question on the rule. */
const HENDNI_ASKED: ScreenStep[] = [
  ...sectionPredicted('kanna', 2),
  hendniBall(1),
  TRY_ALL,
  hendniBall(3),
  TRY_ALL,
  { wait: 500 },
];
const hendniCount = (count: string): ScreenStep[] => [{ clickRole: ['radio', count] }];
const hendniMark = (carbon: number): ScreenStep[] => [
  { css: `[data-marking] [data-atom="${carbon}"]` },
];
/** The items before the first ring, each left on a wrong first try. */
const HENDNI_TO_RING: ScreenStep[] = [
  ...sectionOpen('hopar'),
  ...SECTION_START,
  ...sectionPast(...['3', '4', '3', '4', '3', '4'].map(hendniCount)),
];
const HENDNI_TO_MENTHOL: ScreenStep[] = [
  ...sectionOpen('midjur'),
  ...SECTION_START,
  ...sectionPast(...[0, 1, 0, 0, 2, 2].map(hendniMark)),
];
const HENDNI_TO_GLUCOSE: ScreenStep[] = [
  ...HENDNI_TO_MENTHOL,
  ...sectionPast(hendniMark(1), hendniMark(1), hendniMark(0)),
];
const hendniIs = (name: string): ScreenStep[] => [{ clickRole: ['radio', name] }];
const HENDNI_PAIRS: ScreenStep[] = [...sectionPredicted('handhverfur', 1), ...SECTION_START];
const HENDNI_TO_GALACTOSE: ScreenStep[] = [
  ...HENDNI_PAIRS,
  ...sectionPast(...Array.from({ length: 7 }, () => hendniIs('Hvorugt'))),
];

/**
 * Sykrur (`3-ar/sykrur`): Kanna, where a chain of glucose closes on itself, four numbered sections
 * and the mixed practice Lestu sykruna. An answer in parts is a row of options for each part
 * (`data-row`), and a ring is built by pressing its carbons.
 */
const sykrurRow = (...picks: [string, number][]): ScreenStep[] =>
  picks.map(([row, place]) => ({
    css: `[data-row="${row}"] [role="radio"]:nth-child(${place})`,
  }));
/** Aldósi, hexósi, L: wrong for every chain in the section and in the practice. */
const SYKRUR_CLASS = sykrurRow(['kind', 1], ['size', 4], ['series', 2]);
/** The carbon of glucose or frúktósi with this number, as the drawing numbers its atoms. */
const sykrurCarbon = (number: number): ScreenStep => ({
  css: `[data-atom="${[1, 0, 4, 6, 8, 10][number - 1]}"]`,
});
/** Every OH of a ring turned up. */
const sykrurAllUp = (...carbons: number[]): ScreenStep[] =>
  carbons.map((carbon) => ({ css: `[data-building] [data-carbon="${carbon}"]` }));
const sykrurPick = (text: string): ScreenStep[] => [{ clickRole: ['radio', text] }];
const SYKRUR_THREE_RINGS: ScreenStep[] = [
  ...sectionPredicted('kanna', 1),
  sykrurCarbon(3),
  sykrurCarbon(5),
  sykrurCarbon(6),
  { wait: 500 },
];
const SYKRUR_LAST_PAGE: ScreenStep[] = [
  ...SYKRUR_THREE_RINGS,
  { clickRole: ['radio', 'Fimm og sex atóma, því að þar eru hornin næst 109,5°'] },
  ...SECTION_ONWARD,
];
const SYKRUR_CHAINS: ScreenStep[] = [...sectionOpen('kedja'), ...SECTION_START];
const SYKRUR_RINGS: ScreenStep[] = [...sectionOpen('hringur'), ...SECTION_START];
const SYKRUR_TO_BUILD: ScreenStep[] = [...SYKRUR_RINGS, ...sectionPast(sykrurPick('α-D-glúkósi'))];
const SYKRUR_TO_SOURCE: ScreenStep[] = [
  ...SYKRUR_TO_BUILD,
  ...sectionPast(sykrurAllUp(1, 2, 3, 4), sykrurAllUp(1, 2, 3, 4)),
];
const SYKRUR_TO_FRUCTOSE: ScreenStep[] = [
  ...SYKRUR_TO_SOURCE,
  ...sectionPast(
    sykrurPick('allósi'),
    sykrurAllUp(1, 2, 3),
    sykrurPick('α-D-ríbósi'),
    sykrurPick('mannósi')
  ),
];
const SYKRUR_PAIRS: ScreenStep[] = [...sectionOpen('tvisykrur'), ...SECTION_START];
const SYKRUR_BOND = sykrurRow(['form', 1], ['carbons', 1]);
const SYKRUR_TO_OPENING: ScreenStep[] = [
  ...SYKRUR_PAIRS,
  ...sectionPast(SYKRUR_BOND, SYKRUR_BOND, sykrurPick('Tveir glúkósar'), SYKRUR_BOND),
];
const SYKRUR_TO_TASTE: ScreenStep[] = [
  ...SYKRUR_TO_OPENING,
  ...sectionPast(sykrurPick('Báðir'), sykrurPick('Báðir'), sykrurPick('6')),
];
const SYKRUR_LONG_CHAINS: ScreenStep[] = [
  ...sectionPredicted('fjolsykrur', 1),
  ...pressNames('12', 'β-1,4'),
  { wait: 500 },
];
const SYKRUR_KINDS: ScreenStep[] = [
  ...SYKRUR_LONG_CHAINS,
  { clickRole: ['radio', 'Annar hver hringur snýr öfugt og beygjurnar jafnast út'] },
  ...SECTION_ONWARD,
];
const SYKRUR_POLYMERS: ScreenStep[] = [...SYKRUR_KINDS, ...SECTION_START];
const SYKRUR_TO_CENTRES: ScreenStep[] = [
  ...sectionOpen('aefing'),
  ...sectionPast([sykrurCarbon(5)], sykrurPick('Karboxýlsýra')),
];
const SYKRUR_TO_CLASS: ScreenStep[] = [
  ...SYKRUR_TO_CENTRES,
  ...sectionPast([{ css: '[data-marking] [data-carbon="1"]' }], SYKRUR_BOND),
];

/**
 * Fituefni (`3-ar/fituefni`): Kanna, where melting points are looked up until one rule fits them,
 * four numbered sections and the mixed practice Lestu fituefnið. An answer in parts is a row of
 * options for each part, as in Sykrur, and one of three drawings is named by what it is read out as.
 */
const fituefniDrawn = (words: string): ScreenStep[] => [
  { css: `[role="radio"]:has(svg[aria-label*="${words}"])` },
];
const fituefniTyped = (value: string): ScreenStep[] => [
  { fill: ['[data-lab-field] input', value] },
];
/** Saturated, 20 carbons, no omega: wrong for every acid that is read. */
const FITU_READING = sykrurRow(['kind', 1], ['carbons', 3], ['omega', 1]);
/** Three times stearic acid: wrong for both fats that are read. */
const FITU_PARTS = sykrurRow(['top', 2], ['middle', 2], ['bottom', 2]);
const FITU_BOND: ScreenStep[] = [{ css: 'button[data-bond="0-oxo"]' }];
/** Two lengths with no double bond, and one length with and without. */
const FITU_COMPARED: ScreenStep[] = [
  ...sectionPredicted('kanna', 1),
  ...pressNames('12', '18'),
  { css: '[role="group"][aria-label="Tvítengi"] button:nth-child(2)' },
  { wait: 500 },
];
const FITU_FRIDGE: ScreenStep[] = [
  ...FITU_COMPARED,
  { clickRole: ['radio', 'Löng keðja hækkar það og tvítengi lækka það'] },
  ...SECTION_ONWARD,
];
const FITU_ACIDS: ScreenStep[] = [...sectionOpen('fitusyrur'), ...SECTION_START];
const FITU_TO_ORDER: ScreenStep[] = [
  ...FITU_ACIDS,
  ...sectionPast(FITU_READING, FITU_READING, FITU_READING),
];
const FITU_TO_OMEGA: ScreenStep[] = [
  ...FITU_TO_ORDER,
  ...sectionPast([{ css: '[role="radio"]' }], FITU_READING),
];
const FITU_FATS: ScreenStep[] = [...sectionPredicted('thriglyserid', 1), ...SECTION_START];
const FITU_TO_HYDROGEN: ScreenStep[] = [...FITU_FATS, ...sectionPast(FITU_BOND, FITU_PARTS)];
const FITU_TO_TRANS: ScreenStep[] = [
  ...FITU_TO_HYDROGEN,
  ...sectionPast(sykrurPick('6'), sykrurPick('Þrjár olíusýrur')),
];
const FITU_CLASSES: ScreenStep[] = [...sectionPredicted('flokkar', 1), ...SECTION_START];
const FITU_TO_BASE: ScreenStep[] = [
  ...FITU_CLASSES,
  ...sectionPast(
    sykrurPick('Vax'),
    sykrurPick('Vax'),
    sykrurPick('Steri'),
    sykrurPick('Þríglýseríð')
  ),
];
const FITU_SOAP: ScreenStep[] = [...sectionOpen('sapa'), ...SECTION_START];
const FITU_TO_COCONUT: ScreenStep[] = [
  ...FITU_SOAP,
  ...sectionPast(fituefniTyped('0,3'), fituefniTyped('0,3'), fituefniTyped('30')),
];
const FITU_TO_DROP: ScreenStep[] = [
  ...FITU_TO_COCONUT,
  ...sectionPast(
    fituefniTyped('30'),
    sykrurPick('Hver sameind hefur fleiri estertengi'),
    sykrurPick('NaOH er hvati og eyðist ekki')
  ),
];
const FITU_TO_MAYONNAISE: ScreenStep[] = [
  ...sectionOpen('aefing'),
  ...sectionPast(
    FITU_READING,
    sykrurPick('Vax'),
    fituefniTyped('30'),
    sykrurPick('Með þremur olíusýrum'),
    FITU_PARTS
  ),
];
/** The amounts a number is worked out from, and its field. */
const FITU_GIVEN: Partial<LoopCheck> = {
  typed: true,
  together: [[{ css: '[data-given]' }, { css: '[data-lab-field] input' }]],
};

/**
 * Prótein (`3-ar/protein`): Kanna, where a model chain is folded until its yellow beads are out of
 * the water, four numbered sections and the mixed practice Frá amínósýru til próteins. Drawings are
 * named by what they are read out as.
 */
const proteinDrawn = (words: string): ScreenStep[] => [
  { css: `[role="radio"]:has([aria-label*="${words}"])` },
];
const proteinBend = (...beads: number[]): ScreenStep[] =>
  beads.map((bead) => ({ css: `[data-bead="${bead}"]` }));
/** The model chain folded as its own `Sýna eina leið` folds it. */
const PROT_FOLDED: ScreenStep[] = [
  ...sectionOpen('kanna'),
  ...proteinBend(1, 2, 4, 5),
  { wait: 500 },
];
const PROT_MEMBRANE: ScreenStep[] = [
  ...PROT_FOLDED,
  { clickRole: ['radio', 'Saman, þar sem vatnið nær síst til þeirra'] },
  ...SECTION_ONWARD,
];
const PROT_PATCH: ScreenStep[] = [...PROT_MEMBRANE, ...VARMABEKKUR_PREDICT, WAIT_GUARD];
const proteinPH = (pH: number): ScreenStep => ({ fill: ['input[type="range"]', String(pH)] });

const PROT_SIDE: ScreenStep[] = [{ css: '[data-part="acid"]' }];
const PROT_AMINO: ScreenStep[] = [...sectionOpen('aminosyrur'), ...SECTION_START];
const PROT_TO_GLYCINE: ScreenStep[] = [
  ...PROT_AMINO,
  ...sectionPast(PROT_SIDE, sykrurPick('Súr'), sykrurPick('Súr'), sykrurPick('Súr')),
];
const PROT_TO_CRYSTALS: ScreenStep[] = [
  ...PROT_TO_GLYCINE,
  ...sectionPast(proteinDrawn('CH₂OH'), sykrurPick('Basísk'), proteinDrawn('CH₃ neðst')),
];
/** Alanine and lysine both seen plus and minus. */
const PROT_CHARGES: ScreenStep[] = [
  ...sectionOpen('hledsla'),
  proteinPH(1),
  proteinPH(13),
  { clickRole: ['button', 'Lýsín'] },
  proteinPH(1),
  { wait: 500 },
];
const PROT_TEACH_PI: ScreenStep[] = [
  ...PROT_CHARGES,
  { clickRole: ['radio', 'Hún lækkar, úr plús í mínus'] },
  ...SECTION_ONWARD,
];
const PROT_FORMS: ScreenStep[] = [...PROT_TEACH_PI, ...SECTION_START];
const PROT_FORM = proteinDrawn('NH₃⁺ og COO⁻');
const PROT_TO_STRIP: ScreenStep[] = [
  ...PROT_FORMS,
  ...sectionPast(PROT_FORM, sykrurPick('0'), sykrurPick('0'), PROT_FORM, sykrurPick('Mínus')),
];
const PROT_PEPTIDES: ScreenStep[] = [...sectionPredicted('peptid', 1), ...SECTION_START];
const PROT_BOND: ScreenStep[] = [{ css: 'button[data-bond="oxo0"]' }];
/** Alanine, threonine, phenylalanine: wrong for the peptide that is read in part 3. */
const PROT_READING = sykrurRow(['fyrsta', 1], ['onnur', 2], ['thridja', 1]);
const PROT_TO_SER_ALA: ScreenStep[] = [...PROT_PEPTIDES, ...sectionPast(PROT_BOND, PROT_READING)];
const PROT_TO_MASS: ScreenStep[] = [
  ...PROT_TO_SER_ALA,
  ...sectionPast(proteinDrawn('Endinn til vinstri er COO⁻')),
];
const PROT_FOLDS: ScreenStep[] = [...sectionPredicted('umbrot', 1), ...SECTION_START];
const PROT_TO_INSIDE: ScreenStep[] = [
  ...PROT_FOLDS,
  ...sectionPast(sykrurPick('Vetnistengi'), sykrurPick('Fjórða'), sykrurPick('Vetnistengi')),
];
const PROT_TO_SICKLE: ScreenStep[] = [
  ...PROT_TO_INSIDE,
  ...sectionPast(
    proteinDrawn('NH₃⁺ og COO⁻. Hliðarkeðja: (CH₂)₄NH₃⁺'),
    sykrurPick('Vetnistengi'),
    sykrurPick('Fyrsta'),
    sykrurPick('Annars'),
    sykrurPick('H⁺ rýfur peptíðtengin'),
    sykrurPick('Vetnistengi')
  ),
];
const PROT_TO_THR_LYS_ALA: ScreenStep[] = [
  ...sectionOpen('aefing'),
  ...sectionPast(sykrurPick('Súr'), proteinDrawn('NH₃⁺ og COOH')),
];
/** Serine, valine, serine: wrong for the peptide that is read in the practice. */
const PROT_MIXED_READING = sykrurRow(['fyrsta', 3], ['onnur', 3], ['thridja', 3]);
const PROT_TO_RICE: ScreenStep[] = [
  ...PROT_TO_THR_LYS_ALA,
  ...sectionPast(
    PROT_MIXED_READING,
    sykrurPick('Saltbrú'),
    fituefniTyped('300'),
    sykrurPick('Að jákvæða raftroðinu'),
    sykrurPick('NH₃⁺ og COO⁻ á endunum')
  ),
];

/** Galvaníker: the two searches, and a line of kerritun set down piece by piece. */
const tapButtons = (...names: string[]): ScreenStep[] =>
  names.map((name): ScreenStep => ({ clickRole: ['button', name] }));
const GALV_TO_ZERO: ScreenStep[] = [
  ...partPredicted('kanna', 1),
  ...tapButtons('Sink', 'Kopar', 'Silfur'),
];
const GALV_TO_DILUTED: ScreenStep[] = [
  ...partPredicted('stodvast', 1),
  ...tapButtons('0,010', 'Silfur'),
];
const searched = (steps: ScreenStep[], last: string): ScreenStep[] => [
  ...steps,
  ...tapButtons(last),
  WAIT_GUARD,
  ...tapButtons('Áfram'),
  WAIT_GUARD,
];
/** Four substances is the shortest line that can be checked. This one has no lines between them. */
const GALV_LINE = tapButtons('Zn', 'Zn²⁺', 'Cu²⁺', 'Cu');
/** A search is over at the control that shows the last reading the rule needs. */
const searchLoop = (last: string): LoopCheck => ({
  prompt: { css: '[data-item-start]' },
  action: { role: 'button', name: last },
  answer: [],
  verdict: { css: '[data-found]' },
  next: { role: 'button', name: 'Áfram' },
  focusStays: true,
  viewports: ['android', 'iphone', 'se'],
});
/** For an item whose picture and options together are taller than a 375 by 548 phone. */
const ITEM_TALL: Partial<LoopCheck> = { viewports: ['android', 'iphone'] };
const galvPower = (mantissa: string, power: string): ScreenStep[] => [
  { fill: ['input[aria-label="Tala"]', mantissa] },
  { fill: ['input[aria-label="Veldisvísir"]', power] },
];
/** Rafgreining: one step short of the turn, and one short of two runs with the same mass. */
const RAFGR_TO_TURN: ScreenStep[] = [...openPart('kanna'), ...tapButtons('0,5', '1,0')];
const RAFGR_TO_MASS: ScreenStep[] = [...openPart('massi'), ...tapButtons('4 A', '40 mín')];
/** Kjarnahvörf: ten neutrons short of a stable lead nucleus, and one beta decay short of lead. */
const KJARNA_TO_BELT: ScreenStep[] = [
  ...openPart('kanna'),
  ...tapButtons('Kalsíum', 'Tin', '+10', '+10', 'Blý', '+10', '+10', '+10'),
];
const KJARNA_TO_LEAD: ScreenStep[] = [
  ...openPart('uranrodin'),
  ...tapButtons(
    ...Array.from({ length: 8 }, () => 'Alfasundrun'),
    ...Array.from({ length: 5 }, () => 'Betasundrun')
  ),
];
/** Helmingunartími: by place, since `B` as a name also matches `Til baka`. */
const HELM_PICK_B: ScreenStep = { css: 'button[aria-pressed]:nth-child(2)' };
/** One step short of the second sample's end, of the third halving and of crystal C. */
const HELM_TO_ORDER: ScreenStep[] = [
  ...openPart('kanna'),
  HELM_PICK_B,
  ...tapButtons(...Array.from({ length: 4 }, () => 'Bíða í 28 s'), 'Nýtt sýni'),
  ...tapButtons(...Array.from({ length: 3 }, () => 'Bíða í 28 s')),
];
const HELM_TO_HALF: ScreenStep[] = [
  ...searched(HELM_TO_ORDER, 'Bíða í 28 s'),
  { fill: ['#timi', '14'] },
  ...tapButtons('282'),
  { fill: ['#timi', '14'] },
  ...tapButtons('140'),
  { fill: ['#timi', '13'] },
];
const HELM_TO_CRYSTAL: ScreenStep[] = [
  ...openPart('klukkan'),
  { fill: ['#aldur', '7'] },
  { fill: ['#aldur', '14'] },
  { fill: ['#aldur', '20'] },
];
/** Kjarnorka: one neutron short of the third nucleus on the balance. */
const orkaPile = (protons: number, neutrons: number): string[] => [
  ...Array.from({ length: protons }, () => 'Róteindir, einni fleiri'),
  ...Array.from({ length: neutrons }, () => 'Nifteindir, einni fleiri'),
];
const ORKA_TO_PILE: ScreenStep[] = [
  ...openPart('kanna'),
  ...tapButtons(...orkaPile(2, 2), 'Li-7', ...orkaPile(3, 4), 'O-16', ...orkaPile(8, 7)),
];
/** The top of the curve and three of the four beside it, by their place on the slider. */
const ORKA_TO_TOP: ScreenStep[] = [
  ...openPart('ferillinn'),
  ...['7', '8', '9', '10'].flatMap((place): ScreenStep[] => [
    { fill: ['#kjarni', place] },
    ...tapButtons('Mæla'),
  ]),
  { fill: ['#kjarni', '11'] },
];
/** Nearly steady above the mark: up with one rod in, then two. */
const ORKA_TO_FATES: ScreenStep[] = [...openPart('kedja'), ...tapButtons('5')];
const ORKA_TO_STEADY: ScreenStep[] = [
  ...searched(ORKA_TO_FATES, '3'),
  ...tapButtons(
    '1',
    ...Array.from({ length: 4 }, () => 'Bíða eitt skref'),
    '2',
    ...Array.from({ length: 2 }, () => 'Bíða eitt skref')
  ),
];
const ITEM_BOX: ScreenStep[] = [{ css: '[role="checkbox"]' }];
const galvPowerItem = itemLoop(galvPower('9,9', '1'), {
  typed: true,
  together: [[{ css: '[data-item]' }, { css: 'input[aria-label="Veldisvísir"]' }]],
});

/**
 * The practices of the two autumn courses (2027-01-01), three in Nafnakerfið, two in Sýrufastinn
 * and one in Leysnijafnvægi. The last three open from cards marked as phases.
 */
const startPhase = (section: string): ScreenStep[] => [
  { css: `[data-phase-card="${section}"]` },
  WAIT_GUARD,
  { clickRole: ['button', 'Byrja'] },
  WAIT_GUARD,
];
const NAFN_NAME = '[data-text-field] input';
const nafnTyped = (name: string): ScreenStep[] => [{ fill: [NAFN_NAME, name] }];
const NAFN_BLANKS = (n: number): ScreenStep[] =>
  Array.from({ length: n }, (_, i) => ({
    fill: [`[data-blanks] input:nth-of-type(${i + 1})`, '9'] as [string, string],
  }));
const AUTUMN_NAMES: GameScreen[] = [
  {
    name: 'Jónaefni eða sameindaefni? — fyrsta efnið',
    steps: [...sectionOpen('flokkun')],
    loop: sectionLoop([{ css: '[role="radio"]:last-of-type' }]),
  },
  {
    name: 'Jónaefni eða sameindaefni? — ammóníumklóríð, svarið eftir aðra tilraun',
    steps: [
      ...sectionOpen('flokkun'),
      ...sectionPast(...Array.from({ length: 4 }, () => ITEM_CHOICE)),
      ...sectionTwice(ITEM_CHOICE),
    ],
  },
  { name: 'Ensk heiti — kennsla', steps: sectionOpen('enska') },
  {
    name: 'Ensk heiti — fyrsta heitið',
    steps: [...sectionOpen('enska'), ...SECTION_START],
    loop: sectionLoop(nafnTyped('magnesium'), {
      typed: true,
      together: [[{ css: '[data-item]' }, { css: NAFN_NAME }]],
    }),
  },
  {
    name: 'Ensk heiti — díniturtetroxíð, svarið eftir aðra tilraun',
    steps: [
      ...sectionOpen('enska'),
      ...SECTION_START,
      ...sectionPast(...Array.from({ length: 4 }, () => nafnTyped('x'))),
      ...sectionTwice(nafnTyped('nitrogen oxide')),
    ],
  },
  {
    name: 'Ensk heiti — formúla úr ensku heiti',
    steps: [
      ...sectionOpen('enska'),
      ...SECTION_START,
      ...sectionPast(...Array.from({ length: 6 }, () => nafnTyped('x'))),
    ],
    loop: sectionLoop([{ clickRole: ['radio', 'NH₄SO₄'] }]),
  },
  { name: 'Reynsluformúla — kennsla', steps: sectionOpen('reynsla') },
  {
    name: 'Reynsluformúla — fyrsta formúlan',
    steps: [...sectionOpen('reynsla'), ...SECTION_START],
    loop: sectionLoop(NAFN_BLANKS(2), {
      typed: true,
      together: [[{ css: '[data-item]' }, { css: '[data-blanks]' }]],
    }),
  },
  {
    name: 'Reynsluformúla — þrjú frumefni, svarið eftir aðra tilraun',
    steps: [
      ...sectionOpen('reynsla'),
      ...SECTION_START,
      ...sectionPast(NAFN_BLANKS(2), NAFN_BLANKS(2), NAFN_BLANKS(2)),
      ...sectionTwice(NAFN_BLANKS(3)),
    ],
  },
];
const AUTUMN_ACIDS: GameScreen[] = [
  {
    name: 'Raðaðu sýrum eftir Ka — kennsla',
    steps: [{ css: '[data-phase-card="rodun"]' }, { wait: 300 }],
  },
  {
    name: 'Raðaðu sýrum eftir Ka — röðin',
    steps: startPhase('rodun'),
    loop: itemLoop(ITEM_ORDER),
  },
  {
    name: 'Raðaðu sýrum eftir Ka — samoka basar',
    steps: [...startPhase('rodun'), ...pastItems(ITEM_ORDER, ITEM_CHOICE, ITEM_CHOICE)],
    loop: itemLoop([{ clickRole: ['radio', 'F⁻'] }], ITEM_TALL),
  },
  {
    name: 'Frá pH til upphafsstyrks — kennsla',
    steps: [{ css: '[data-phase-card="upphaf"]' }, { wait: 300 }],
  },
  {
    name: 'Frá pH til upphafsstyrks — styrkur H⁺',
    steps: startPhase('upphaf'),
    loop: galvPowerItem,
  },
  {
    name: 'Frá pH til upphafsstyrks — upphafsstyrkur',
    steps: [...startPhase('upphaf'), ...pastItems(galvPower('9,9', '1'))],
    loop: typedItem('7777'),
  },
  {
    name: 'Frá pH til upphafsstyrks — massi, svarið eftir aðra tilraun',
    steps: [
      ...startPhase('upphaf'),
      ...pastItems(
        galvPower('9,9', '1'),
        itemNumbers('7777'),
        [{ clickRole: ['radio', 'Saltsýrulausnin'] }],
        itemNumbers('7777')
      ),
      ...itemTwice(itemNumbers('7777')),
    ],
  },
];
const AUTUMN_SALTS: GameScreen[] = [
  {
    name: 'Leysni í g/L — kennsla',
    steps: [{ css: '[data-phase-card="gramm"]' }, { wait: 300 }],
  },
  {
    name: 'Leysni í g/L — úr mólarleysni',
    steps: startPhase('gramm'),
    loop: galvPowerItem,
  },
  {
    name: 'Leysni í g/L — úr Ksp, svarið eftir aðra tilraun',
    steps: [
      ...startPhase('gramm'),
      ...pastItems(galvPower('9,9', '1'), galvPower('9,9', '1'), galvPower('9,9', '1')),
      ...itemTwice(galvPower('9,9', '1')),
    ],
  },
  {
    name: 'Leysni í g/L — Ksp úr pH, svarið eftir aðra tilraun',
    steps: [
      ...startPhase('gramm'),
      ...pastItems(...Array.from({ length: 6 }, () => galvPower('9,9', '1'))),
      ...itemTwice(galvPower('9,9', '1')),
    ],
  },
];

/**
 * Whole redox equations (`2-ar/redox-reactions`, 2026-12-28): each equation is five items, one
 * step each. A half or a sum left as it opens is a wrong answer, so a path only has to choose the
 * agent and the two factors on its way past.
 */
const redoxOpen = (section: 'syra' | 'basi'): ScreenStep[] => [
  { css: `[data-level-card="${section}"]` },
  { wait: 300 },
];
const redoxTimes = (times: number, name: string): ScreenStep[] =>
  Array.from({ length: times }, (): ScreenStep => ({ clickRole: ['button', `Fjölga: ${name}`] }));
/** The half of the first page balanced but for one electron. */
const REDOX_NEARLY: ScreenStep[] = [
  ...redoxTimes(3, 'H₂O hægra megin'),
  ...redoxTimes(6, 'H⁺ vinstra megin'),
  ...redoxTimes(5, 'e⁻ vinstra megin'),
];
const redoxExample = (section: 'syra' | 'basi'): ScreenStep[] => [
  ...redoxOpen(section),
  ...(section === 'syra'
    ? [...REDOX_NEARLY, ...redoxTimes(1, 'e⁻ vinstra megin')]
    : redoxTimes(2, 'OH⁻ báðum megin')),
  WAIT_GUARD,
  { clickRole: ['button', 'Áfram'] },
  WAIT_GUARD,
];
const REDOX_AGENT: ScreenStep[] = [{ css: '[role="radio"]' }];
const REDOX_FACTORS: ScreenStep[] = [
  ...redoxTimes(1, 'oxun margfölduð með'),
  ...redoxTimes(1, 'afoxun margfölduð með'),
];
/** The section's practice, with that many items answered and left. */
const redoxItem = (section: 'syra' | 'basi', past: number): ScreenStep[] => {
  const five =
    section === 'syra' ? [REDOX_AGENT, [], [], REDOX_FACTORS, []] : [[], [], REDOX_FACTORS, [], []];
  return [
    ...redoxExample(section),
    { clickRole: ['button', 'Byrja'] },
    WAIT_GUARD,
    ...pastItems(...Array.from({ length: past }, (_, i) => five[i % 5])),
  ];
};
const REDOX_WRITTEN: Partial<LoopCheck> = {
  // The equation being written, and the substances it is written with.
  together: [[{ css: '[data-written]' }, { role: 'button', name: 'Athuga' }]],
};

export const GAME_SCREENS: Record<string, GameScreen[]> = {
  '1-ar/dimensional-analysis': [
    {
      name: 'Valmynd',
      steps: [{ wait: 200 }],
    },
    {
      name: 'Markverðir stafir — reglurnar',
      steps: [{ css: '[data-level-card="0"]' }, SETTLE],
    },
    {
      name: 'Markverðir stafir — talning, endurgjöf',
      steps: [
        { css: '[data-level-card="0"]' },
        { clickRole: ['button', 'Byrja'] },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — kynning',
      steps: [{ css: '[data-level-card="1"]' }, SETTLE],
    },
    {
      name: 'Hluti 1 — vogin (jafngildi)',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { css: 'button[aria-label="Bæta við 0,5 lítra"]' },
      ],
    },
    {
      name: 'Hluti 1 — vogin, vísbending',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — brotið (C2), villa',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { css: 'button[aria-label="Bæta við 1 lítra"]' },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        WAIT_GUARD,
        { clickRole: ['button', 'Næsta'] },
        { clickRole: ['button', '1000 mL'] },
        { clickRole: ['button', '500 mL'] },
      ],
    },
    {
      name: 'Hluti 2 — kynning',
      steps: [{ css: '[data-level-card="2"]' }, SETTLE],
    },
    {
      name: 'Hluti 2 — verkefni',
      steps: [{ css: '[data-level-card="2"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
    },
    {
      name: 'Hluti 2 — stuðull settur í keðju',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Byrja'] },
        { css: '.items-pool [data-item-id]' },
        { css: '[data-zone-id="conversion-chain"]' },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — endurgjöf (hnappalisti)',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Byrja'] },
        { click: 'Skipta yfir í hnappalista' },
        { css: 'main button[aria-pressed]' },
        { fill: ['#da-l2-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      // Wrong twice: the answer is printed with the chain that gives it.
      name: 'Hluti 2 — svarið sýnt eftir tvær tilraunir',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Byrja'] },
        { click: 'Skipta yfir í hnappalista' },
        { css: 'main button[aria-pressed]' },
        { fill: ['#da-l2-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        // Athuga ignores a press within 400 ms of Reyna aftur.
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ css: '[data-level-card="3"]' }, SETTLE],
    },
    {
      name: 'Hluti 3 — áskorun',
      steps: [{ css: '[data-level-card="3"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [{ css: '[data-level-card="3"]' }, { clickRole: ['button', 'Byrja'] }, ...DA_L3_WRONG],
    },
    {
      // The first challenge is drawn at random. A reverse item has one try, so
      // its answer is out after the first; any other is tried again, which each
      // conditional step (`cssAll` clicks what is there) allows for.
      name: 'Hluti 3 — svarið sýnt og lausnin',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['button', 'Byrja'] },
        ...DA_L3_WRONG,
        WAIT_GUARD,
        { cssAll: 'main button:text-is("Reyna aftur")' },
        // A wrong path was cleared: every path still open is picked in turn.
        { cssAll: 'main [role="radio"]:not([disabled])' },
        WAIT_GUARD,
        { cssAll: 'main button:text-is("Athuga"):not([disabled])' },
        SETTLE,
      ],
    },
    {
      name: 'Markverðir stafir — talning, leikur',
      steps: [{ css: '[data-level-card="0"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // c1 is 4,56: one figure is wrong.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // A wrong first try: Reyna aftur clears the choice, and a right second try counts.
      name: 'Markverðir stafir — talning, reyna aftur',
      steps: [{ css: '[data-level-card="0"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', '3'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            WAIT_GUARD,
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
      },
    },
    {
      // Past the six counting items, each answered wrong once and left with Næsta.
      name: 'Markverðir stafir — námundun, leikur',
      steps: [
        { css: '[data-level-card="0"]' },
        { clickRole: ['button', 'Byrja'] },
        ...Array.from({ length: 6 }, () => DA_L0_COUNT_PAST).flat(),
        SETTLE,
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // r1 is 1234 to two figures: 1200. Three figures is wrong.
        answer: [{ fill: ['input[aria-label="Svarið þitt"]', '1230'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'input[aria-label="Svarið þitt"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 1 — vogin (C1), leikur',
      steps: [{ css: '[data-level-card="1"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { css: 'button[aria-label="Bæta við 1 lítra"]' },
        answer: [],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 2 — verkefni, leikur',
      steps: [{ css: '[data-level-card="2"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Drag mode, the default: a factor tapped in the pool, then the chain.
        // The units then cancel on their own for 1,5 s, and the visualiser
        // changes height while they do; a student reads the result before
        // typing a value, so the loop does too.
        answer: [
          { css: '.items-pool [data-item-id]' },
          { css: '[data-zone-id="conversion-chain"]' },
          { wait: 1600 },
          { fill: ['#da-l2-answer', '999'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
        // The factors, the chain and the unit visualiser all sit above the
        // answer row: one scroll at 360x640 and 390x664, and two on the SE in
        // the wider font CI renders in.
        scrollsToAction: 2,
        typed: true,
        typedDataApart:
          'The factors the answer is computed from are the chain, and the answer field sits under ' +
          'the Einingagreining panel that shows them cancelling, more than a keyboard apart. What ' +
          'part 2 shows on a phone is design §7.2, open for Siggi.',
      },
    },
    {
      // A wrong value on any chain: Reyna aftur returns to the fields, and a
      // second try ends the item either way.
      name: 'Hluti 2 — reyna aftur',
      steps: [{ css: '[data-level-card="2"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { css: '.items-pool [data-item-id]' },
          { css: '[data-zone-id="conversion-chain"]' },
          { wait: 1600 },
          { fill: ['#da-l2-answer', '999'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['#da-l2-answer', '0,5'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            WAIT_GUARD,
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
        scrollsToAction: 1,
        typed: true,
        typedDataApart:
          'As the loop above: the chain and the answer field are more than a keyboard apart ' +
          '(design §7.2, open for Siggi).',
      },
    },
    {
      name: 'Hluti 3 — áskorun, leikur',
      steps: [{ css: '[data-level-card="3"]' }, { clickRole: ['button', 'Byrja'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: DA_L3_ANSWER,
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
        // The answer and the written explanation sit above Athuga: none in the
        // font of a cloud session, one in the wider font CI renders in.
        scrollsToAction: 1,
      },
    },
    {
      name: 'Hitastig — rangt svar',
      steps: [
        { css: '[data-level-card="temperature"]' },
        { fill: ['#temperature-answer', '0'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      // All six answered wrong once and left with Næsta: the result screen.
      name: 'Hitastig — niðurstöður',
      steps: [
        { css: '[data-level-card="temperature"]' },
        ...Array.from({ length: 5 }, (): ScreenStep[] => [
          { fill: ['#temperature-answer', '0'] },
          { wait: 250 },
          { clickRole: ['button', 'Athuga'] },
          { wait: 250 },
          { clickRole: ['button', 'Næsta'] },
        ]).flat(),
        { fill: ['#temperature-answer', '0'] },
        { wait: 250 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 250 },
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    {
      name: 'Hitastig — leikur',
      steps: [{ css: '[data-level-card="temperature"]' }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#temperature-answer', '0'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: '#temperature-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hitastig — reyna aftur',
      steps: [{ css: '[data-level-card="temperature"]' }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#temperature-answer', '0'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['#temperature-answer', '1'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            WAIT_GUARD,
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#temperature-answer' }]],
        viewports: ['android', 'iphone'],
        typed: true,
      },
    },
    {
      name: 'Hittni og nákvæmni — leikur',
      steps: [{ css: '[data-level-card="accuracy"]' }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Hvorki hittni né nákvæmni'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Hittni og nákvæmni — endurgjöf',
      steps: [
        { css: '[data-level-card="accuracy"]' },
        { clickRole: ['radio', 'Hvorki hittni né nákvæmni'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Mælitilraunin — spá um aflestur',
      steps: [{ css: '[data-level-card="maelibekkur"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Mælitilraunin — aflestur af mæliglasi',
      steps: [
        { css: '[data-level-card="maelibekkur"]' },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Read from above, so wrong whatever is typed.
        answer: [{ fill: ['[data-lab-controls] input', '64,5'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-cylinder] svg' }, { css: '[data-lab-controls] input' }]],
      },
    },
    {
      name: 'Mælitilraunin — mælitæki og óvissa',
      steps: [
        { css: '[data-level-card="maelibekkur"]' },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { fill: ['[data-lab-controls] input', '64,5'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Mælitilraunin — efni mælt og Mæliblað',
      steps: [
        { css: '[data-level-card="maelibekkur"]' },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { fill: ['[data-lab-controls] input', '64,5'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(1) input', '1'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(2) input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(1) input', '1'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(2) input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(1) input', '1'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(2) input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(1) input', '1'] },
        { fill: ['[data-lab-controls] > div > div:nth-child(2) input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        // Each lab action ignores a press within 400 ms of appearing.
        { wait: 450 },
        { css: '[data-lab-action]' },
        { wait: 450 },
        { css: '[data-lab-action]' },
        { wait: 450 },
        { css: '[data-lab-action]' },
        { wait: 300 },
      ],
      // Arrives by the last lab action, whose button is gone: focus is on the fields.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['[data-lab-controls] > div > div:nth-child(1) input', '1'] },
          { fill: ['[data-lab-controls] > div > div:nth-child(2) input', '1'] },
          { fill: ['[data-lab-controls] > div > div:nth-child(3) input', '1'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-balance] svg' }, { css: '[data-lab-controls] input' }]],
      },
    },
    { name: 'Tveir kvarðar — spá um mL og dL', steps: KVARD_OPEN, loop: EXPLORE_PREDICTION },
    { name: 'Tveir kvarðar — fyrsti borðinn mældur', steps: KVARD_RULER },
    {
      name: 'Tveir kvarðar — þrír borðar og reikningur sem helst ekki',
      steps: KVARD_WRONG_SUM,
      loop: exploreFind({ role: 'button', name: 'cm / tommur' }),
    },
    { name: 'Tveir kvarðar — spá um lengdina', steps: KVARD_FACTOR, loop: EXPLORE_PREDICTION },
    { name: 'Tveir kvarðar — spá um kelvin', steps: KVARD_WARM, loop: EXPLORE_PREDICTION },
    { name: 'Tveir kvarðar — valmynd, Lokið', steps: [...KVARD_WARM, ...ATOM_PREDICT] },
    {
      name: 'Stærri eða minni tala? — reglurnar',
      steps: [{ css: '[data-level-card="staerd"]' }, SETTLE],
    },
    { name: 'Stærri eða minni tala? — rétt svar', steps: SIZE_BYRJA, loop: sizeLoop(4) },
    { name: 'Stærri eða minni tala? — röng átt', steps: SIZE_BYRJA, loop: sizeLoop(1) },
    {
      name: 'Stærri eða minni tala? — vísbending opin',
      steps: [...SIZE_BYRJA, { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Stærri eða minni tala? — seinna rangt svar, svarið og útreikningurinn',
      steps: [
        ...SIZE_BYRJA,
        sizePick(3),
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    { name: 'Stærri eða minni tala? — stórar tölur', steps: sizePast(1), loop: sizeLoop(1) },
    { name: 'Stærri eða minni tala? — tommur', steps: sizePast(6), loop: sizeLoop(2) },
    { name: 'Stærri eða minni tala? — sama talan', steps: sizePast(7) },
    { name: 'Stærri eða minni tala? — niðurstöður', steps: sizePast(8) },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '1-ar/lotukerfid': [
    { name: 'Valmynd', steps: [{ wait: 300 }] },
    { name: 'Hluti 2 — kennsla', steps: [LOTU_PART_2, { wait: 300 }] },
    {
      name: 'Hluti 2 — spurning (lotukerfið eða valkostir)',
      steps: [LOTU_PART_2, LOTU_BYRJA, { wait: 300 }],
    },
    {
      name: 'Hluti 2 — vísbending',
      steps: [LOTU_PART_2, LOTU_BYRJA, { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    { name: 'Hluti 2 — valið', steps: [LOTU_PART_2, LOTU_BYRJA, ...LOTU_PICK_1, { wait: 300 }] },
    {
      name: 'Hluti 2 — niðurstaða',
      steps: [LOTU_PART_2, LOTU_BYRJA, ...LOTU_PICK_1, LOTU_ATHUGA, { wait: 800 }],
    },
    {
      // `Reyna aftur` is there after a wrong first try, which vetni or the
      // first option nearly always is; `cssAll` presses it where it is.
      name: 'Hluti 2 — reynt aftur',
      steps: [
        LOTU_PART_2,
        LOTU_BYRJA,
        ...LOTU_PICK_1,
        LOTU_ATHUGA,
        { wait: 450 },
        { cssAll: '[data-practice-actions] button:has-text("Reyna aftur")' },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — næsta spurning',
      steps: [
        LOTU_PART_2,
        LOTU_BYRJA,
        ...LOTU_PICK_1,
        LOTU_ATHUGA,
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — niðurstöður',
      steps: [LOTU_PART_2, LOTU_BYRJA, ...lotuRun(LOTU_PICK_1, 10), { wait: 300 }],
    },
    { name: 'Hluti 3 — kennsla', steps: [LOTU_PART_3, { wait: 300 }] },
    {
      name: 'Hluti 3 — spurning með vísbendingu',
      steps: [LOTU_PART_3, LOTU_BYRJA, { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [LOTU_PART_3, LOTU_BYRJA, ...LOTU_PICK_2, LOTU_ATHUGA, { wait: 800 }],
    },
    {
      name: 'Hluti 3 — niðurstöður',
      steps: [LOTU_PART_3, LOTU_BYRJA, ...lotuRun(LOTU_PICK_2, 10), { wait: 300 }],
    },
    { name: 'Hluti 1 — kennsla', steps: [LOTU_PART_1, { wait: 300 }] },
    { name: 'Hluti 1 — spurning', steps: [LOTU_PART_1, LOTU_BYRJA, { wait: 300 }] },
    {
      name: 'Hluti 1 — vísbending',
      steps: [LOTU_PART_1, LOTU_BYRJA, { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [LOTU_PART_1, LOTU_BYRJA, ...LOTU_PICK_3, LOTU_ATHUGA, { wait: 800 }],
    },
    {
      name: 'Hluti 1 — niðurstöður',
      steps: [LOTU_PART_1, LOTU_BYRJA, ...lotuRun(LOTU_PICK_3, 12), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir hluta 2',
      steps: [
        LOTU_PART_2,
        LOTU_BYRJA,
        ...lotuRun(LOTU_PICK_1, 10),
        { wait: 450 },
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    // The play loops (design §6.1). Math.random is seeded in
    // mobile-vertical.spec.ts, so each level opens on the same question every
    // run: part 2 asks where kolefni (C) is, and the loop picks vetni (H), a
    // wrong cell; part 3 asks for vetni, járn and natríum in order of mass,
    // and the loop picks the first option, a wrong order; part 1 asks for the
    // electrons in gallíum and the loop types 9.
    {
      name: 'Hluti 2 — leikur',
      steps: [LOTU_PART_2, LOTU_BYRJA, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: 'button[aria-label^="Vetni (H)"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The question, every period of the table and Athuga on one screen.
        together: [
          [
            { css: '[data-item-start]' },
            { role: 'group', name: 'Lotukerfið' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
      },
    },
    {
      // A wrong first try: Reyna aftur clears the pick and returns focus to
      // the table, and Athuga takes no press for 400 ms. Kolefni is then right.
      name: 'Hluti 2 — reyna aftur',
      steps: [LOTU_PART_2, LOTU_BYRJA, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: 'button[aria-label^="Vetni (H)"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { css: 'button[aria-label^="Kolefni (C)"]' },
            { wait: 450 },
            LOTU_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
      },
    },
    {
      name: 'Hluti 3 — leikur',
      // Past the first question, to the one that puts three elements in order: the tallest kind.
      steps: [
        LOTU_PART_3,
        LOTU_BYRJA,
        { wait: 300 },
        ...LOTU_PICK_2,
        { wait: 450 },
        LOTU_ATHUGA,
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Be < Ga < Mn'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', 'Be < Mn < Ga'] },
            { wait: 450 },
            LOTU_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se'],
        // On a phone the table sits between the question and the options, where it is read:
        // one downward scroll past it to the options and Athuga.
        scrollsToAction: 1,
      },
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [LOTU_PART_1, LOTU_BYRJA],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#lotukerfid-answer', '9'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['#lotukerfid-answer', '31'] },
            { wait: 450 },
            LOTU_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#lotukerfid-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    // Frumefnatilraunin (2026-12-24): the screen for the class lab Frumefnin og lotukerfið.
    {
      name: 'Frumefnatilraunin — glas 1',
      steps: [...FRUM_OPEN, SETTLE],
      // Natríum is none of the nine; kopar is what the glass holds.
      loop: frumCellLoop('Natríum', 'Kopar'),
    },
    {
      name: 'Frumefnatilraunin — glas 1, svarið eftir aðra tilraun',
      steps: [
        ...FRUM_OPEN,
        frumCell('Natríum'),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        frumCell('Sink'),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Frumefnatilraunin — glas 5, fjórar línur á mæliblaðinu',
      steps: [...frumGlasses(4), SETTLE],
    },
    {
      name: 'Frumefnatilraunin — málmleysingjarnir',
      steps: [...FRUM_TO_KIND, SETTLE],
      // Sink alone: a metal is marked and the three málmleysingjar are missing.
      loop: vetniKept(frumMark('Sink'), LAUSN_PHONES),
    },
    {
      name: 'Frumefnatilraunin — málmleysingjarnir, rétt svar og síðasti dálkurinn',
      steps: [
        ...FRUM_TO_KIND,
        frumMark('Brennisteinn'),
        frumMark('Joð'),
        frumMark('Kolefni'),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Frumefnatilraunin — sami flokkur og blý',
      steps: [...FRUM_TO_GROUP, SETTLE],
      // Kopar is in flokkur 11; kolefni shares flokkur 14 with blý.
      loop: frumCellLoop('Kopar', 'Kolefni'),
    },
    {
      name: 'Frumefnatilraunin — raðað eftir gljáa',
      steps: [...FRUM_TO_LUSTRE, SETTLE],
      loop: FRUM_ROW,
    },
    {
      name: 'Frumefnatilraunin — raðað eftir eðlismassa',
      steps: [...FRUM_TO_HEFT, SETTLE],
      loop: FRUM_ROW,
    },
    {
      name: 'Frumefnatilraunin — spáin',
      steps: [...FRUM_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        // The small table stands in the prompt before the answer and beside the
        // lotukerfi after it, so the question's own sentence is what names the item.
        signature: { css: '[data-prediction-question]' },
      },
    },
    {
      name: 'Frumefnatilraunin — spáin, töflurnar tvær hlið við hlið',
      steps: [...FRUM_TO_SEEN, SETTLE],
    },
    {
      name: 'Frumefnatilraunin — hvað sýnir samanburðurinn',
      steps: [...FRUM_TO_CONCLUSION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The first option is a wrong one, picked on both tries.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            WAIT_GUARD,
            { css: '[role="radio"]' },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Sjá niðurstöður' },
        },
        viewports: LAUSN_PHONES,
      },
    },
    {
      // The two tables are behind a button on a phone alone (`PhoneDisclosure`): `cssAll`
      // presses it where it is, and on a laptop they stand beside the question.
      name: 'Frumefnatilraunin — töflurnar tvær við síðustu spurninguna',
      steps: [
        ...FRUM_TO_CONCLUSION,
        { cssAll: 'button[aria-controls]:has-text("Töflurnar tvær")' },
        SETTLE,
      ],
    },
    {
      name: 'Frumefnatilraunin — niðurstöður',
      steps: [
        ...FRUM_TO_CONCLUSION,
        { css: '[role="radio"]:nth-of-type(2)' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    {
      name: 'Atómsmiðjan — fyrsta spáin, einni róteind bætt við',
      steps: ATOM_OPEN,
      // The page opens on the atom itself: the button is 80 px under the smallest phone's screen
      // and two short scrolls away on a phone held sideways.
      loop: {
        ...EXPLORE_PREDICTION,
        viewports: ['android', 'iphone', 'landscape'],
        landscapeScrollsToAction: 2,
      },
    },
    {
      name: 'Atómsmiðjan — önnur spáin, einni nifteind bætt við',
      steps: ATOM_SECOND,
      loop: EXPLORE_PREDICTION,
    },
    {
      name: 'Atómsmiðjan — þriðja spáin, einni rafeind bætt við',
      steps: ATOM_THIRD,
      loop: EXPLORE_PREDICTION,
    },
    { name: 'Atómsmiðjan — smiðjan', steps: ATOM_WORKSHOP },
    {
      name: 'Atómsmiðjan — samsæta kolefnis fundin',
      steps: [...ATOM_WORKSHOP, ...atomAdd('nifteind'), SETTLE],
    },
    {
      name: 'Atómsmiðjan — það síðasta á listanum fundið',
      steps: ATOM_THREE_FOUND,
      loop: exploreFind({ role: 'button', name: 'Bæta við róteind' }),
    },
    {
      name: 'Atómsmiðjan — stærsta atómið sem kemst í smiðjuna',
      steps: [
        ...ATOM_WORKSHOP,
        ...atomAdd('róteind', 14),
        ...atomAdd('nifteind', 22),
        ...atomAdd('rafeind', 14),
        SETTLE,
      ],
    },
    {
      name: 'Atómsmiðjan — valmynd, Lokið',
      steps: [...ATOM_THREE_FOUND, ...atomAdd('róteind'), ...EXPLORE_ONWARD, SETTLE],
    },
    {
      name: 'Smíðað eftir pöntun — fyrsta pöntunin',
      steps: PONTUN_OPEN,
      loop: pontunLoop(ATOM_ORDERS[0], { viewports: ['android', 'iphone', 'landscape'] }),
    },
    {
      name: 'Smíðað eftir pöntun — vísbending opin',
      steps: [...PONTUN_OPEN, { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Smíðað eftir pöntun — fyrra rangt svar',
      steps: [...PONTUN_OPEN, ...atomAdd('róteind'), { clickRole: ['button', 'Athuga'] }, SETTLE],
    },
    {
      name: 'Smíðað eftir pöntun — Reyna aftur',
      steps: [
        ...PONTUN_OPEN,
        ...atomAdd('róteind'),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        SETTLE,
      ],
    },
    {
      name: 'Smíðað eftir pöntun — svarið sýnt eftir seinna ranga svarið',
      steps: [
        ...PONTUN_OPEN,
        ...atomAdd('róteind'),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Smíðað eftir pöntun — sætistala og massatala gefnar',
      steps: pontunPast(5),
      loop: pontunLoop(ATOM_ORDERS[5]),
    },
    {
      name: 'Smíðað eftir pöntun — lýsing á jón',
      steps: pontunPast(6),
      loop: pontunLoop(ATOM_ORDERS[6]),
    },
    { name: 'Smíðað eftir pöntun — niðurstöður', steps: pontunPast(8) },
    {
      name: 'Mynstrið — sextán frumefni, sjö í röð',
      steps: MYNSTUR_OPEN,
      loop: exploreFind({ role: 'button', name: '7' }),
    },
    {
      name: 'Mynstrið — átta í röð',
      steps: [...MYNSTUR_OPEN, { clickRole: ['button', '8'] }, SETTLE],
    },
    {
      name: 'Mynstrið — þrjú til viðbótar, tvær eyður',
      steps: MYNSTUR_GAPS,
      loop: exploreFind({ role: 'button', name: '2' }),
    },
    {
      name: 'Mynstrið — spá um frumefnið undir kísli',
      steps: MYNSTUR_PREDICT,
      loop: MYNSTUR_PREDICTION,
    },
    { name: 'Mynstrið — spá um argon', steps: MYNSTUR_ARGON, loop: MYNSTUR_PREDICTION },
    {
      name: 'Mynstrið — spá um ysta hvolf kalíums',
      steps: MYNSTUR_OUTER,
      loop: MYNSTUR_PREDICTION,
    },
    { name: 'Mynstrið — valmynd, Lokið', steps: [...MYNSTUR_OUTER, ...ATOM_PREDICT] },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '1-ar/nafnakerfid': [
    { name: 'Valmynd', steps: [{ wait: 300 }] },
    { name: 'Hluti 1 — regla 1', steps: [NK_PART_1, { wait: 300 }] },
    {
      name: 'Hluti 1 — regla 4 (dæmi)',
      steps: [NK_PART_1, { clickRole: ['button', '4. Sameindaefni'] }, { wait: 400 }],
    },
    { name: 'Hluti 1 — frumefni', steps: [NK_PART_1, ...NK_REGLUR, { wait: 300 }] },
    {
      // Natríum called a non-metal. Two options, so no second try.
      name: 'Hluti 1 — frumefni, rangt svar',
      steps: [
        NK_PART_1,
        ...NK_REGLUR,
        { clickRole: ['radio', 'Málmleysingi'] },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    { name: 'Hluti 1 — spurning', steps: [NK_PART_1, ...NK_REGLUR, ...NK_FRUMEFNI, { wait: 300 }] },
    {
      name: 'Hluti 1 — spurning, röng tilraun',
      steps: [
        NK_PART_1,
        ...NK_REGLUR,
        ...NK_FRUMEFNI,
        { clickRole: ['radio', '-at (klórat)'] },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    {
      // The second wrong choice prints the answer and the common mistake.
      name: 'Hluti 1 — spurning, rangt tvisvar',
      steps: [
        NK_PART_1,
        ...NK_REGLUR,
        ...NK_FRUMEFNI,
        { clickRole: ['radio', '-at (klórat)'] },
        NK_ATHUGA,
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', '-ít (klórít)'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 1 — niðurstöður',
      steps: [NK_PART_1, ...NK_REGLUR, ...nkRun([{ css: '[role="radio"]' }], 18), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir hluta 1',
      steps: [
        NK_PART_1,
        ...NK_REGLUR,
        ...nkRun([{ css: '[role="radio"]' }], 18),
        { wait: 450 },
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    { name: 'Hluti 2 — skref 1', steps: [NK_PART_2, { wait: 300 }] },
    {
      // A wrong type: the step is asked again, with no way past it.
      name: 'Hluti 2 — skref 1, röng tegund',
      steps: [NK_PART_2, { clickRole: ['radio', 'Sameindaefni'] }, NK_ATHUGA, { wait: 400 }],
    },
    {
      name: 'Hluti 2 — skref 2',
      steps: [
        NK_PART_2,
        { clickRole: ['radio', 'Einfalt jónaefni'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — skref 3 með vísbendingu',
      steps: [NK_PART_2, ...nkToName(0), { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 2 — rangt nafn',
      steps: [
        NK_PART_2,
        ...nkToName(0),
        { fill: ['#nk-l2-name', 'Kalíumklóríð'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — rangt nafn tvisvar',
      steps: [
        NK_PART_2,
        ...nkToName(0),
        { fill: ['#nk-l2-name', 'Kalíumklóríð'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { fill: ['#nk-l2-name', 'Kalíumbrómat'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    {
      // CO₂, the seventh compound: the worked step with the Greek prefixes under it.
      name: 'Hluti 2 — skref 2, sameindaefni',
      steps: [
        NK_PART_2,
        ...nkCompounds(0, 6),
        { clickRole: ['radio', 'Sameindaefni'] },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    { name: 'Hluti 2 — niðurstöður', steps: [NK_PART_2, ...nkCompounds(0, 12), { wait: 300 }] },
    { name: 'Hluti 3 — spurning', steps: [NK_PART_3, { wait: 300 }] },
    {
      name: 'Hluti 3 — nafnareglur opnar',
      steps: [NK_PART_3, { clickRole: ['button', 'Nafnareglur'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — fjórir partar valdir',
      steps: [
        NK_PART_3,
        { css: NK_TRAY },
        { css: NK_TRAY },
        { css: NK_TRAY },
        { css: NK_TRAY },
        { wait: 300 },
      ],
    },
    {
      // One part is never a whole name.
      name: 'Hluti 3 — rangt svar',
      steps: [NK_PART_3, { css: NK_TRAY }, NK_ATHUGA, { wait: 400 }],
    },
    {
      name: 'Hluti 3 — rangt tvisvar',
      steps: [
        NK_PART_3,
        { css: NK_TRAY },
        NK_ATHUGA,
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { css: NK_TRAY },
        { wait: 450 },
        NK_ATHUGA,
        { wait: 400 },
      ],
    },
    { name: 'Hluti 3 — niðurstöður', steps: [NK_PART_3, ...nkRun([{ css: NK_TRAY }], 10)] },
    { name: 'Frá nafni til formúlu — spurning', steps: [NK_FORMULA, { wait: 300 }] },
    {
      name: 'Frá nafni til formúlu — svar',
      steps: [NK_FORMULA, { css: NK_KATJON }, { css: NK_ANJON }, NK_ATHUGA, { wait: 400 }],
    },
    {
      name: 'Frá nafni til formúlu — niðurstöður',
      steps: [NK_FORMULA, ...nkRun([{ css: NK_KATJON }, { css: NK_ANJON }], 8), { wait: 300 }],
    },
    // The play loops (design §6.1). Parts 1 and 2 come in a fixed order.
    // Math.random is seeded in mobile-vertical.spec.ts, so part 3 opens on NaCl
    // with liþíum, natríum, mangan and klóríð in the tray, and Frá nafni til
    // formúlu on liþíumoxíð.
    {
      // Natríum called a non-metal: with two options the verdict gives the
      // answer, and the only way on is Næsta.
      name: 'Hluti 1 — frumefni, leikur',
      steps: [NK_PART_1, ...NK_REGLUR],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Málmleysingi'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // A wrong ending for klór: Reyna aftur clears the choice, and -íð is then right.
      name: 'Hluti 1 — spurning, leikur',
      steps: [NK_PART_1, ...NK_REGLUR, ...NK_FRUMEFNI],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', '-at (klórat)'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', '-íð (klóríð)'] },
            { wait: 450 },
            NK_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // KBr called a molecular compound. The step is asked again; the right
      // type then opens the worked step, which is the swap.
      name: 'Hluti 2 — skref 1, leikur',
      steps: [NK_PART_2],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Sameindaefni'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ clickRole: ['radio', 'Einfalt jónaefni'] }, { wait: 450 }],
          next: { role: 'button', name: 'Athuga' },
        },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 2 — skref 3, leikur',
      steps: [NK_PART_2, ...nkToName(0)],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#nk-l2-name', 'Kalíumklóríð'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['#nk-l2-name', 'Kalíumbrómíð'] },
            { wait: 450 },
            NK_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#nk-l2-name' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      // Liþíum alone is not the name. The parts stay for Reyna aftur; taken
      // back, natríum and klóríð then build it.
      name: 'Hluti 3 — leikur',
      steps: [NK_PART_3],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: NK_TRAY }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['button', 'Hreinsa'] },
            { css: `${NK_TRAY}:text-is("natríum")` },
            { css: `${NK_TRAY}:text-is("klóríð")` },
            { wait: 450 },
            NK_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [
          [
            { css: '[data-item-start]' },
            { role: 'group', name: 'Tiltækir partar:' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
        // On its side the name being built, the tray and Athuga are taller than the 340 px
        // screen by about 30 px, so there the loop is held to "stays usable" only.
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      // Li⁺ with PO₄³⁻: the anion is not the one the name gives. What was set
      // stays for Reyna aftur; O²⁻ and a second Li⁺ then make Li₂O.
      name: 'Frá nafni til formúlu — leikur',
      steps: [NK_FORMULA],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: NK_KATJON }, { css: NK_ANJON }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { css: `${NK_ANJON}:text-is("O²⁻")` },
            { css: 'button[aria-label="Fleiri Li⁺"]' },
            { wait: 450 },
            NK_ATHUGA,
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    { name: 'Jónapúsl — spá um kalsíumklóríð', steps: PUSL_OPEN, loop: EXPLORE_PREDICTION },
    { name: 'Jónapúsl — eitt gat opið', steps: PUSL_PAGE },
    {
      name: 'Jónapúsl — fimm efni af sex',
      steps: PUSL_FIVE,
      loop: exploreFind({ role: 'button', name: 'Færri F⁻' }),
    },
    { name: 'Jónapúsl — spá um sviga', steps: PUSL_BRACKETS, loop: EXPLORE_PREDICTION },
    { name: 'Jónapúsl — spá um rómverska tölu', steps: PUSL_COPPER, loop: EXPLORE_PREDICTION },
    { name: 'Jónapúsl — spá um sameindir', steps: PUSL_MOLECULE, loop: EXPLORE_PREDICTION },
    { name: 'Jónapúsl — valmynd, Lokið', steps: [...PUSL_MOLECULE, ...ATOM_PREDICT] },
    ...AUTUMN_NAMES,
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '1-ar/molmassi': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 200,
        },
      ],
    },
    // Kanna (2026-12-22): counting by weighing, from screws to atoms. The second
    // prediction (two balances before, two after) and the third (the table of
    // moles and atoms) are the tallest on a phone, so each is a loop of its own.
    {
      name: 'Kanna — skrúfur, spá',
      steps: [...MOL_KANNA_OPEN, SETTLE],
      loop: MOL_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — rær, spá',
      steps: [...molKannaPast(1), SETTLE],
      loop: MOL_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — kolefni og magnesíum, spá',
      steps: [...molKannaPast(2), SETTLE],
      loop: MOL_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — kopar og ál, það sem gerist',
      steps: [
        ...molKannaPast(3),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — Mólvogin, ekkert vigtað',
      steps: [...molKannaPast(4), SETTLE],
    },
    {
      name: 'Kanna — Mólvogin, ekki eitt mól',
      steps: [...molKannaPast(4), ...molvogWeigh('10'), SETTLE],
    },
    {
      name: 'Kanna — Mólvogin, tvö efni á mæliblaði',
      steps: [...MOLVOG_TWO_MOLES, SETTLE],
    },
    {
      name: 'Kanna — lokið',
      steps: [...MOLVOG_TWO_MOLES, WAIT_GUARD, { clickRole: ['button', 'Áfram'] }, SETTLE],
    },
    {
      name: 'Hluti 1 — kennsla',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Áfram'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — dæmi',
      steps: [...MOL_OPEN[1], SETTLE],
      loop: molLoop(1, ['android', 'iphone', 'se', 'landscape']),
    },
    {
      // A wrong first try is told the mistake its number makes and keeps the
      // molar mass back; the second prints it with the worked sum, read in full.
      name: 'Hluti 1 — reyna aftur',
      steps: [...MOL_OPEN[1], SETTLE],
      loop: molRetryLoop(1, ['android', 'iphone']),
    },
    {
      name: 'Hluti 1 — dæmi með vísbendingu',
      steps: [...MOL_OPEN[1], { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Hluti 1 — ógilt svar',
      steps: [
        ...MOL_OPEN[1],
        { fill: [MOL_FIELD[1], 'abc'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [...MOL_OPEN[1], ...molWrong(1), SETTLE],
    },
    {
      name: 'Hluti 1 — svarið sýnt og útreikningur',
      steps: [...MOL_OPEN[1], ...molWrongTwice(1), SETTLE],
    },
    {
      name: 'Hluti 1 — lotukerfið, frumefni valið',
      steps: [
        ...MOL_OPEN[1],
        { clickRole: ['button', 'Lotukerfið'] },
        { css: '[role=dialog] .aspect-square button' },
      ],
    },
    {
      name: 'Hluti 1 — lotukerfið, listi',
      steps: [...MOL_OPEN[1], { clickRole: ['button', 'Lotukerfið'] }, { click: 'Listi' }],
    },
    {
      // The search dims what it does not find; the masses are the rounded ones.
      name: 'Hluti 1 — lotukerfið, leit',
      steps: [
        ...MOL_OPEN[1],
        { clickRole: ['button', 'Lotukerfið'] },
        { fill: ['input[aria-label="Leita að frumefni"]', 'kol'] },
        { clickRole: ['button', 'Námundaður massi'] },
      ],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [...molToResult(1, 10), SETTLE],
    },
    {
      name: 'Hluti 2 — kennsla',
      steps: [{ css: '[data-level-card="2"]' }, SETTLE],
    },
    {
      // The first problem of a run is always grams to moles.
      name: 'Hluti 2 — dæmi',
      steps: [...MOL_OPEN[2], SETTLE],
      loop: molLoop(2, ['android', 'iphone', 'se', 'landscape']),
    },
    {
      name: 'Hluti 2 — reyna aftur',
      steps: [...MOL_OPEN[2], SETTLE],
      loop: molRetryLoop(2, ['android', 'iphone']),
    },
    {
      // The third is always a count of particles: the digits and a power of ten
      // in two fields, and a line under them on which is which.
      name: 'Hluti 2 — fjöldi einda',
      steps: [...MOL_OPEN[2], ...molPast(2, 2), SETTLE],
      loop: { ...molLoop(2, ['android', 'iphone', 'se']), answer: MOL_COUNT_WRONG(2) },
    },
    {
      name: 'Hluti 2 — fjöldi einda, ógilt svar',
      steps: [
        ...MOL_OPEN[2],
        ...molPast(2, 2),
        { fill: [MOL_FIELD[2], 'abc'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — lotukerfið',
      steps: [...MOL_OPEN[2], { clickRole: ['button', 'Lotukerfið'] }],
    },
    {
      name: 'Hluti 2 — ógilt svar',
      steps: [
        ...MOL_OPEN[2],
        { fill: [MOL_FIELD[2], '3,5 × 10'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [...MOL_OPEN[2], ...molWrong(2), SETTLE],
    },
    {
      name: 'Hluti 2 — svarið sýnt og útreikningur',
      steps: [...MOL_OPEN[2], ...molWrongTwice(2), SETTLE],
    },
    {
      name: 'Hluti 2 — niðurstaða',
      steps: [...molToResult(2, 10), SETTLE],
    },
    {
      name: 'Hluti 3 — dæmi',
      steps: [...MOL_OPEN[3], SETTLE],
      loop: {
        ...molLoop(3, ['android', 'iphone', 'se', 'landscape']),
        answer: MOL_COUNT_WRONG(3),
      },
    },
    {
      name: 'Hluti 3 — reyna aftur',
      steps: [...MOL_OPEN[3], SETTLE],
      loop: { ...molRetryLoop(3, ['android', 'iphone']), answer: MOL_COUNT_WRONG(3) },
    },
    {
      name: 'Hluti 3 — ógilt svar',
      steps: [
        ...MOL_OPEN[3],
        { fill: [MOL_FIELD[3], 'abc'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [...MOL_OPEN[3], ...molWrong(3), SETTLE],
    },
    {
      name: 'Hluti 3 — svarið sýnt og útreikningur',
      steps: [...MOL_OPEN[3], ...molWrongTwice(3), SETTLE],
    },
    {
      name: 'Hluti 3 — lotukerfið',
      steps: [...MOL_OPEN[3], { clickRole: ['button', 'Lotukerfið'] }],
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [...molToResult(3, 8), SETTLE],
    },
    // Hvar eru flest atóm? (2026-12-30): four samples and a number. The last problem has the
    // most given lines and the longest working.
    {
      name: 'Hvar eru flest atóm? — skilja',
      steps: [{ css: '[data-level-card="flest"]' }, SETTLE],
    },
    {
      name: 'Hvar eru flest atóm? — æfa',
      steps: [...MOL_FLEST_OPEN, SETTLE],
      loop: MOL_FLEST_LOOP,
    },
    {
      name: 'Hvar eru flest atóm? — grömm gefin',
      steps: [...MOL_FLEST_OPEN, ...molFlestPast(3), SETTLE],
      loop: MOL_FLEST_LOOP,
    },
    {
      name: 'Hvar eru flest atóm? — síðasta dæmið, svarið eftir aðra tilraun',
      steps: [
        ...MOL_FLEST_OPEN,
        ...molFlestPast(7),
        ...MOL_FLEST_WRONG,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      // The level's card shows its count once its result screen has opened.
      name: 'Valmynd eftir hluta 3 (0 af 8 rétt)',
      steps: [
        ...molToResult(3, 8),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        SETTLE,
      ],
    },
    ...BLAD_PATHS,
  ],
  '1-ar/reynsluformulur': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    {
      name: 'Kanna — tafla',
      steps: DEIGLA_COMPOUNDS,
      loop: {
        prompt: { css: 'main h2' },
        // The last compound in the list; the table and its sentence open under it.
        action: { role: 'button', name: 'Magnesíumfosfat' },
        answer: [],
        verdict: { text: 'Hér fer það saman' },
        // The list stays on screen with the table and the sentence, for the next
        // compound. On the SE only the table and the sentence fit (design §5).
        next: { role: 'button', name: 'Vetnisperoxíð' },
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Kanna — Magnesíumfosfat valið',
      steps: [...DEIGLA_COMPOUNDS, { clickRole: ['button', 'Magnesíumfosfat'] }],
    },
    {
      name: 'Valmynd eftir Kanna (Lokið)',
      steps: [
        ...DEIGLA_COMPOUNDS,
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Til baka'] },
      ],
    },
    {
      name: 'Hluti 1 — fyrsta súla',
      steps: [
        { clickRole: ['button', '1. Frá massa að formúlu'] },
        // Áfram ignores a press within 400 ms of appearing or of opening a
        // column, as every Næsta does; a student reads the column first.
        { wait: 300 },
      ],
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        // The line about the column just added, which focus moves to. The
        // lines before it stay, so the newest is named: a double tap that
        // opened two columns would leave another line as the newest.
        verdict: { css: 'li[aria-current="step"]:has-text("Deildu massanum með mólmassa")' },
        next: { role: 'button', name: 'Áfram' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — þriðja súla (1,5-gildran)',
      steps: [
        { clickRole: ['button', '1. Frá massa að formúlu'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
      // The last column: Byrja takes the place of Áfram, so a double tap here
      // is the one that could skip the answer column.
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        verdict: {
          css: 'li[aria-current="step"]:has-text("Margfaldaðu allar tölurnar með sömu tölu")',
        },
        next: { role: 'button', name: 'Byrja' },
      },
    },
    {
      name: 'Hluti 1 — fjórar súlur (tafla skrunar)',
      steps: [
        { clickRole: ['button', '1. Frá massa að formúlu'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
      ],
    },
    {
      // A column that must be right before the next opens: a wrong one has
      // Reyna aftur and no Næsta. Answered right, it opens the next column
      // with no button between, so Athuga is the swap (`advance`).
      name: 'Hluti 2 — prósentusamsetning, massi',
      steps: [{ clickRole: ['button', '2. Reikna reynsluformúlu'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Massi í 1 móli fyrir N"]', '0'] },
          { fill: ['input[aria-label="Massi í 1 móli fyrir H"]', '0'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['input[aria-label="Massi í 1 móli fyrir N"]', '14,007'] },
            { fill: ['input[aria-label="Massi í 1 móli fyrir H"]', '3,024'] },
          ],
          next: { role: 'button', name: 'Athuga' },
        },
        together: [
          [{ css: '[data-item-start]' }, { css: 'input[aria-label="Massi í 1 móli fyrir H"]' }],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      // The last column ends the compound as every practice item ends: a
      // wrong first try has Reyna aftur and Næsta.
      name: 'Hluti 2 — prósentusamsetning, massaprósenta',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { fill: ['input[aria-label="Massi í 1 móli fyrir N"]', '14,007'] },
        { fill: ['input[aria-label="Massi í 1 móli fyrir H"]', '3,024'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Massaprósenta fyrir N"]', '0'] },
          { fill: ['input[aria-label="Massaprósenta fyrir H"]', '0'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [
          [{ css: '[data-item-start]' }, { css: 'input[aria-label="Massaprósenta fyrir H"]' }],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — prósentusamsetning, prósentur réttar',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { fill: ['input[aria-label="Massi í 1 móli fyrir N"]', '14,007'] },
        { fill: ['input[aria-label="Massi í 1 móli fyrir H"]', '3,024'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Massaprósenta fyrir N"]', '82,24'] },
        { fill: ['input[aria-label="Massaprósenta fyrir H"]', '17,76'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — Mól',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Mól fyrir H"]', '0'] },
          { fill: ['input[aria-label="Mól fyrir O"]', '0'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['input[aria-label="Mól fyrir H"]', '5,883'] },
            { fill: ['input[aria-label="Mól fyrir O"]', '5,880'] },
          ],
          next: { role: 'button', name: 'Athuga' },
        },
        together: [[{ css: '[data-item-start]' }, { css: 'input[aria-label="Mól fyrir O"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — Mól, röng svör',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '0'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '0'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — Mól, tvisvar rangt (rétt gildi sýnd)',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '0'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '0'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — Hlutfall, röng svör',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '5,883'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '5,880'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Hlutfall fyrir H"]', '0'] },
        { fill: ['input[aria-label="Hlutfall fyrir O"]', '0'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — Lágstafur',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '5,883'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '5,880'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Hlutfall fyrir H"]', '1'] },
        { fill: ['input[aria-label="Hlutfall fyrir O"]', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Lágstafur fyrir H"]', '2'] },
          { fill: ['input[aria-label="Lágstafur fyrir O"]', '1'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [
          [{ css: '[data-item-start]' }, { css: 'input[aria-label="Lágstafur fyrir O"]' }],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — Lágstafur réttur, reynsluformúla sýnd',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '5,883'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '5,880'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Hlutfall fyrir H"]', '1'] },
        { fill: ['input[aria-label="Hlutfall fyrir O"]', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Lágstafur fyrir H"]', '1'] },
        { fill: ['input[aria-label="Lágstafur fyrir O"]', '1'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      // The longest feedback in part 2: the right values, the hint and the formula.
      name: 'Hluti 2 — Lágstafur tvisvar rangur (svarið sýnt)',
      steps: [
        { clickRole: ['button', '2. Reikna reynsluformúlu'] },
        { clickRole: ['button', 'Beint í reynsluformúluna'] },
        { fill: ['input[aria-label="Mól fyrir H"]', '5,883'] },
        { fill: ['input[aria-label="Mól fyrir O"]', '5,880'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Hlutfall fyrir H"]', '1'] },
        { fill: ['input[aria-label="Hlutfall fyrir O"]', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Lágstafur fyrir H"]', '2'] },
        { fill: ['input[aria-label="Lágstafur fyrir O"]', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ clickRole: ['button', '3. Sameindaformúla og bruni'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — spurning',
      steps: [
        { clickRole: ['button', '3. Sameindaformúla og bruni'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#n-input', '3'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: '#n-input' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — ítarefni: brunagreining',
      steps: [...REYNSLU_L3_EXTRAS, SETTLE],
    },
    {
      name: 'Hluti 3 — ítarefni: spurning um brunagreiningu',
      steps: [...REYNSLU_L3_EXTRAS, { wait: 450 }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Fjöldi C"]', '1'] },
          { fill: ['input[aria-label="Fjöldi H"]', '1'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'input[aria-label="Fjöldi H"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — rangt svar',
      steps: [
        { clickRole: ['button', '3. Sameindaformúla og bruni'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#n-input', '3'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      // The longest feedback in part 3: what the student's n would build, and the working.
      name: 'Hluti 3 — tvisvar rangt (svarið sýnt)',
      steps: [
        { clickRole: ['button', '3. Sameindaformúla og bruni'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#n-input', '3'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [
        { clickRole: ['button', '3. Sameindaformúla og bruni'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#n-input', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Valmynd eftir hluta 3 (N af M rétt)',
      steps: [
        { clickRole: ['button', '3. Sameindaformúla og bruni'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#n-input', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#n-input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 450 },
        { clickRole: ['button', 'Til baka í valmynd'] },
      ],
    },
    { name: 'Kanna — spá um vogina', steps: DEIGLA_OPEN, loop: EXPLORE_PREDICTION },
    { name: 'Kanna — deiglan, hætt of snemma', steps: DEIGLA_TOO_SOON },
    {
      name: 'Kanna — deiglan, massinn stendur í stað',
      steps: DEIGLA_CONSTANT,
      // The two buttons give way to what was found, so focus goes there with it.
      loop: { ...exploreFind({ role: 'button', name: 'Hætta að hita' }), focusStays: false },
    },
    { name: 'Kanna — spá um lengri bút', steps: DEIGLA_LONGER, loop: EXPLORE_PREDICTION },
    { name: 'Kanna — spá um atómin', steps: DEIGLA_ATOMS, loop: EXPLORE_PREDICTION },
    ...BLAD_PATHS,
  ],
  '1-ar/utfellingarhvorf': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // Nærmynd, the particle view (2026-11-15): its first scene, the meðjónir struck
    // through, the lead used up, and the slider. Since 2026-12-23 it opens on one
    // prediction, what the liquid over the precipitate holds, asked every time and never
    // counted; the scenes follow its Áfram.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — upphaf',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 300 }],
    },
    {
      name: 'Nærmynd — meðjónirnar',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '3. Meðjónirnar'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — allt blýið fallið út',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '4. Allt blýið fallið út'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '5. Kannaðu sjálf/ur'] },
        { wait: 600 },
      ],
    },
    // Kanna (2026-12-23): five glasses predicted before they are poured. The
    // second, whose outcome is the table of the four pairs, is the tallest on a
    // phone; the first and second are held to the SE as well.
    {
      name: 'Kanna — fyrsta glasið, spá',
      steps: [...utfKannaPast(0), SETTLE],
      loop: { ...UTF_KANNA_PREDICTION, viewports: ['android', 'iphone', 'se'] },
    },
    {
      name: 'Kanna — hvaða jónir, spá',
      steps: [...utfKannaPast(1), SETTLE],
      loop: { ...UTF_KANNA_PREDICTION, viewports: ['android', 'iphone', 'se'] },
    },
    {
      name: 'Kanna — annar félagi, spá',
      steps: [...utfKannaPast(2), SETTLE],
      loop: UTF_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — ekkert gerist, það sem gerist',
      steps: [
        ...utfKannaPast(3),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — blý og joðíð, spá',
      steps: [...utfKannaPast(4), SETTLE],
      loop: UTF_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — áður en hellt er',
      steps: UTF_KANNA_BENCH,
      // The first look at the bench reads the list of pairs down to the pour
      // button; after a pour the list, the beakers and the result share the
      // screen, so the next pair is one tap away. On the SE only the beakers and
      // the result fit (design §5).
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: 'Helltu saman' },
        answer: [],
        verdict: { css: '#kanna-outcome' },
        next: { role: 'button', name: 'NaCl + KNO₃' },
        scrollsToAction: 1,
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Kanna — botnfall myndast',
      steps: [...UTF_KANNA_BENCH, { clickRole: ['button', 'Helltu saman'] }],
    },
    {
      name: 'Kanna — ekkert botnfall',
      steps: [
        ...UTF_KANNA_BENCH,
        { clickRole: ['button', 'NaCl + KNO₃'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Helltu saman'] },
      ],
    },
    {
      name: 'Valmynd — Kanna lokið',
      steps: [
        ...UTF_KANNA_BENCH,
        { clickRole: ['button', 'Helltu saman'] },
        { clickRole: ['button', 'NaCl + KNO₃'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Helltu saman'] },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Til baka'] },
      ],
    },
    {
      // Reglublaðið: the first rule, written right. The word alone is the
      // whole rule here, since the family has no exception.
      name: 'Hluti 1 — reglublaðið, fyrsta reglan',
      steps: [{ clickRole: ['button', '1. Leysnireglur og jónajöfnur'] }, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: UTF_RULES[0],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      // The tallest rule, klóríð og joðíð, written wrong: Ba²⁺ is no exception
      // and Ag⁺ and Pb²⁺ are left out, which is the longest verdict. The rule
      // is not closed, so the row keeps Athuga and the next press is the same
      // check again. On the SE this group opens with Athuga 30 px under the
      // fold, so the SE is held on the last rule instead.
      name: 'Hluti 1 — regla sem stenst ekki',
      steps: [...utfSkiljaPast(2), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: utfRuleParts('leysast upp í vatni', 'Ba²⁺'),
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Athuga' },
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      // A change to the rule takes the verdict away.
      name: 'Hluti 1 — reglunni breytt eftir ranga tilraun',
      steps: [
        ...utfSkiljaPast(2),
        ...utfRuleParts('leysast upp í vatni', 'Ba²⁺'),
        { clickRole: ['button', 'Athuga'] },
        { clickRole: ['checkbox', 'Ba²⁺'] },
      ],
    },
    {
      // The last rule, the only one that reads torleyst; its Næsta opens the
      // table page.
      name: 'Hluti 1 — síðasta reglan',
      steps: [...utfSkiljaPast(4), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: UTF_RULES[4],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // A page to read: the student's five rules beside the book's seven.
      name: 'Hluti 1 — reglublaðið og tafla kennslubókarinnar',
      steps: UTF_SKILJA_TABLE,
    },
    {
      name: 'Hluti 1 — þrjár jöfnur, fyrsta skref',
      steps: UTF_SKILJA_LADDER,
      // The first look reads the ladder's first rung down to the button.
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        verdict: { text: 'Uppleyst jónaefni er ekki heilt í vatninu' },
        next: { role: 'button', name: 'Áfram' },
        scrollsToAction: 1,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — þrjár jöfnur, síðasta skref',
      steps: [...UTF_SKILJA_LADDER, { clickRole: ['button', 'Áfram'] }, { wait: 500 }],
    },
    {
      name: 'Hluti 1 — þrjú skref og leysnireglurnar opnar',
      steps: [
        ...UTF_SKILJA_LADDER,
        { clickRole: ['button', 'Áfram'] },
        { wait: 500 },
        { clickRole: ['button', 'Áfram'] },
        { css: 'summary' },
      ],
    },
    {
      // Which compound comes up is shuffled, so the answer is one that is
      // wrong for every compound: no nitrate is insoluble.
      name: 'Hluti 2 — spurning',
      steps: [{ clickRole: ['button', '2. Auðleyst eða torleyst?'] }],
      // "Athuga" is pinned to the foot of a portrait phone (design §4, P8).
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { clickRole: ['radio', 'Torleyst'] },
          { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        landscapeScrollsToAction: 2,
      },
    },
    {
      // A wrong first try: Reyna aftur clears what was wrong, and Athuga takes
      // no press for 400 ms. The second wrong try prints the answer.
      name: 'Hluti 2 — reyna aftur',
      steps: [{ clickRole: ['button', '2. Auðleyst eða torleyst?'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { clickRole: ['radio', 'Torleyst'] },
          { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', 'Torleyst'] },
            { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
      },
    },
    {
      name: 'Hluti 2 — svarið sýnt eftir tvær tilraunir',
      steps: [
        { clickRole: ['button', '2. Auðleyst eða torleyst?'] },
        { clickRole: ['radio', 'Torleyst'] },
        { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', 'Torleyst'] },
        { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      // Ten compounds, each answered wrong once and left: the result screen.
      name: 'Hluti 2 — niðurstöður',
      steps: [
        { clickRole: ['button', '2. Auðleyst eða torleyst?'] },
        ...Array.from({ length: 10 }, (_, i): ScreenStep[] => [
          { clickRole: ['radio', 'Torleyst'] },
          { clickRole: ['radio', 'Öll nítröt (NO₃⁻) eru auðleyst.'] },
          { wait: 450 },
          { clickRole: ['button', 'Athuga'] },
          { wait: 450 },
          { clickRole: ['button', i === 9 ? 'Sjá niðurstöður' : 'Næsta'] },
        ]).flat(),
      ],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ clickRole: ['button', '3. Nettójónajafnan'] }],
    },
    {
      // The run opens on AgNO₃ + NaCl, in a fixed order. A step that must be
      // right before the next opens: a wrong answer has Reyna aftur and no
      // Næsta. Answered right, it opens the next step with no button between,
      // so Athuga is the swap (`advance`).
      name: 'Hluti 3 — myndast botnfall?',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        // The options take no press within 400 ms of appearing, so a double
        // tap cannot answer the next step unread.
        { wait: 500 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Nei, ekkert botnfall myndast'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['radio', 'Já, botnfall myndast'] }, { wait: 450 }],
          next: { role: 'button', name: 'Athuga' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — hvort efnið fellur út?',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'NaNO₃'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['radio', 'AgCl'] }, { wait: 450 }],
          next: { role: 'button', name: 'Athuga' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // The equation ends the scenario as every practice item ends: a wrong
      // first try has Reyna aftur and Næsta. One ion alone is a wrong equation.
      name: 'Hluti 3 — byggja nettójónajöfnu',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['radio', 'AgCl'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['button', 'Fjölga Ag⁺'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      // What was built stays for the second try, so Athuga is live where
      // Reyna aftur stood: it takes no press for 400 ms.
      name: 'Hluti 3 — jafnan, reyna aftur',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['radio', 'AgCl'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['button', 'Fjölga Ag⁺'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { wait: 450 },
            { clickRole: ['button', 'Fjölga Cl⁻'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
      },
    },
    {
      name: 'Hluti 3 — rétt jafna',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['radio', 'AgCl'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Fjölga Ag⁺'] },
        { clickRole: ['button', 'Fjölga Cl⁻'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — jafnan sýnd eftir tvær tilraunir',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['radio', 'AgCl'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Fjölga Ag⁺'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      // The fifth scenario, NaCl + KNO₃, forms nothing. The four before it are
      // left at the equation, one ion built and a first wrong try. Answered
      // wrong, its first step ends it: the answer comes with the verdict.
      name: 'Hluti 3 — ekkert botnfall, rangt spáð',
      steps: [
        { clickRole: ['button', '3. Nettójónajafnan'] },
        { clickRole: ['button', 'Byrja'] },
        ...(
          [
            ['AgCl', 'Ag⁺'],
            ['PbI₂', 'Pb²⁺'],
            ['BaSO₄', 'Ba²⁺'],
            ['CaCO₃', 'Ca²⁺'],
          ] as const
        ).flatMap(([precipitate, ion]): ScreenStep[] => [
          { wait: 500 },
          { clickRole: ['radio', 'Já, botnfall myndast'] },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['radio', precipitate] },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', `Fjölga ${ion}`] },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', 'Næsta'] },
        ]),
        { wait: 500 },
        { clickRole: ['radio', 'Já, botnfall myndast'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    // Hvað er í glösunum? (2026-12-23), the practice after part 3: three puzzles
    // of glasses without labels, named from what the labelled solutions do to a
    // sample. A name is picked in the `<select>` at the end of its row.
    {
      // Named in the listed order every glass is wrong: the verdict says how
      // many are right and never which, with Reyna aftur beside Næsta.
      name: 'Glösin — fyrsta verkefnið, rangt merkt',
      steps: GLOSIN_OPEN,
      loop: glosinLoop(0),
    },
    {
      // Reyna aftur returns to the bench with the names and the tests kept.
      // Named right, the table shows every test and the verdict lists the solids.
      name: 'Glösin — reyna aftur',
      steps: GLOSIN_OPEN,
      loop: {
        ...glosinLoop(0),
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [...glosinName(GLOSIN_HELD[0]), ...GLOSIN_CHECK],
          next: { role: 'button', name: 'Næsta' },
        },
      },
    },
    {
      name: 'Glösin — reitur valinn',
      steps: [...GLOSIN_OPEN, { clickRole: ['button', 'Glas B, AgNO₃: óprófað'] }],
    },
    {
      // Glass B holds NaCl on the first deal: silver nitrate clouds the sample.
      name: 'Glösin — botnfall í sýninu',
      steps: [...GLOSIN_OPEN, ...glosinPour('B', 'AgNO₃')],
    },
    {
      // Glass A holds NaNO₃: nothing forms.
      name: 'Glösin — sýnið áfram tært',
      steps: [...GLOSIN_OPEN, ...glosinPour('B', 'AgNO₃'), ...glosinPour('A', 'AgNO₃')],
    },
    {
      // One solution named for two glasses is asked about again and uses no try.
      name: 'Glösin — sama lausn í tveimur glösum',
      steps: [...GLOSIN_OPEN, ...glosinName(['NaCl', 'NaCl', 'NaNO₃']), ...GLOSIN_CHECK],
    },
    {
      // Named right after three pours: the tests not poured open dashed.
      name: 'Glösin — rétt merkt eftir þrjár prófanir',
      steps: [
        ...GLOSIN_OPEN,
        ...glosinPour('A', 'AgNO₃'),
        ...glosinPour('B', 'AgNO₃'),
        ...glosinPour('B', 'CaCl₂'),
        ...glosinName(GLOSIN_HELD[0]),
        ...GLOSIN_CHECK,
      ],
    },
    {
      // Wrong twice: each row ends in what the glass held, the wrong name under it.
      name: 'Glösin — svarið sýnt eftir tvær tilraunir',
      steps: [
        ...GLOSIN_OPEN,
        ...glosinName(GLOSIN_LISTED[0]),
        ...GLOSIN_CHECK,
        { clickRole: ['button', 'Reyna aftur'] },
        ...GLOSIN_CHECK,
      ],
    },
    {
      // Four glasses and three labelled solutions: the widest table.
      name: 'Glösin — annað verkefnið, fjögur glös',
      steps: [...glosinPast(1), SETTLE],
      loop: glosinLoop(1),
    },
    {
      name: 'Glösin — annað verkefnið, svarið sýnt',
      steps: [
        ...glosinPast(1),
        ...glosinPour('B', 'KI'),
        ...glosinName(GLOSIN_LISTED[1]),
        ...GLOSIN_CHECK,
        { clickRole: ['button', 'Reyna aftur'] },
        ...GLOSIN_CHECK,
      ],
    },
    {
      // The last puzzle: its Næsta reads "Sjá niðurstöður".
      name: 'Glösin — þriðja verkefnið',
      steps: [...glosinPast(2), SETTLE],
      loop: glosinLoop(2),
    },
    {
      name: 'Glösin — þriðja verkefnið, rétt merkt',
      steps: [...glosinPast(2), ...glosinName(GLOSIN_HELD[2]), ...GLOSIN_CHECK],
    },
    {
      name: 'Glösin — niðurstöður',
      steps: glosinPast(3),
    },
    {
      name: 'Valmynd — glösin (N af M rétt)',
      steps: [...glosinPast(3), { clickRole: ['button', 'Til baka í valmynd'] }],
    },
    {
      name: 'Hvers konar hvarf? — kynning',
      steps: [{ clickRole: ['button', 'Hvers konar hvarf?'] }],
    },
    {
      // The first equation is a precipitation, so Brunaefnahvarf is wrong.
      name: 'Hvers konar hvarf? — leikur',
      steps: [{ clickRole: ['button', 'Hvers konar hvarf?'] }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Brunaefnahvarf'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hvers konar hvarf? — reyna aftur',
      steps: [{ clickRole: ['button', 'Hvers konar hvarf?'] }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Brunaefnahvarf'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', 'Útfellingarhvarf'] },
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
      },
    },
    {
      name: 'Hvers konar hvarf? — rétt svar sýnt eftir tvær tilraunir',
      steps: [
        { clickRole: ['button', 'Hvers konar hvarf?'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Brunaefnahvarf'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', 'Brunaefnahvarf'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    ...BLAD_PATHS,
  ],
  '1-ar/stilla-efnajofnur': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — kynning',
      steps: [
        {
          clickRole: ['button', '1. Atómin talin'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — æfing',
      steps: [
        {
          clickRole: ['button', '1. Atómin talin'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          wait: 300,
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: 'button[aria-label^="Hækka"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'table' }]],
        // On the SE the action row is pinned (design §4). On a phone on its
        // side Athuga is one short scroll below the atom table (a §5 landscape
        // residual); the "stays usable" check still runs there.
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 1 — vísbending',
      steps: [
        {
          clickRole: ['button', '1. Atómin talin'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '1. Atómin talin'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 2 — æfing',
      steps: [
        {
          clickRole: ['button', '2. Fleiri frumefni í jöfnu'],
        },
        {
          wait: 300,
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: 'button[aria-label^="Hækka"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'table' }]],
        // On the SE the action row is pinned (design §4). On a phone on its
        // side Athuga is one short scroll below the atom table (a §5 landscape
        // residual); the "stays usable" check still runs there.
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 2 — vísbending',
      steps: [
        {
          clickRole: ['button', '2. Fleiri frumefni í jöfnu'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '2. Fleiri frumefni í jöfnu'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 3 — æfing',
      steps: [
        {
          clickRole: ['button', '3. Brunajöfnur og lengri jöfnur'],
        },
        {
          wait: 300,
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: 'button[aria-label^="Hækka"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'table' }]],
        // On the SE the action row is pinned (design §4). On a phone on its
        // side Athuga is one short scroll below the atom table (a §5 landscape
        // residual); the "stays usable" check still runs there.
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 3 — vísbending',
      steps: [
        {
          clickRole: ['button', '3. Brunajöfnur og lengri jöfnur'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '3. Brunajöfnur og lengri jöfnur'],
        },
        {
          css: 'button[aria-label^="Hækka"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 3 — næsta efnajafna',
      steps: [
        {
          clickRole: ['button', '3. Brunajöfnur og lengri jöfnur'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          // Næsta ignores a press within 400 ms of appearing (the double-tap guard).
          wait: 500,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Frá lýsingu til jöfnu — röng efni',
      steps: [
        { clickRole: ['button', 'Frá lýsingu til jöfnu'] },
        { cssAll: '[role="group"][aria-label="Hvarfefni (vinstra megin)"] button' },
        { css: '[role="group"][aria-label="Myndefni (hægra megin)"] button' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Frá lýsingu til jöfnu — velja efni',
      steps: [{ clickRole: ['button', 'Frá lýsingu til jöfnu'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Every reactant chip: each right one's wrong-state twin is among them, so the pick
        // is always wrong. The first chip alone is sometimes right, since the chips shuffle.
        answer: [
          { cssAll: '[role="group"][aria-label="Hvarfefni (vinstra megin)"] button' },
          { css: '[role="group"][aria-label="Myndefni (hægra megin)"] button' },
        ],
        verdict: { css: '.feedback-panel p' },
        next: { role: 'button', name: 'Reyna aftur' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Kanna — spá',
      steps: [{ css: '[data-level-card="kanna"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Kanna — fyrsta jafnan stillt með sameindum',
      steps: [
        { css: '[data-level-card="kanna"]' },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Tegundir efnahvarfa — kynning',
      steps: [{ css: '[data-level-card="kinds"]' }, { wait: 300 }],
    },
    {
      name: 'Tegundir efnahvarfa — hvers konar efnahvarf',
      steps: [
        { css: '[data-level-card="kinds"]' },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The first item is a decomposition, so this pick is wrong.
        answer: [{ clickRole: ['radio', 'Samrunaefnahvarf'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
      },
    },
    {
      name: 'Tegundir efnahvarfa — reyna aftur',
      steps: [
        { css: '[data-level-card="kinds"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Samrunaefnahvarf'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 300 },
      ],
    },
    // Vetnistilraunin (2026-12-24): the screen for the class lab Verkleg æfing 5. The acts at
    // the glasses and the match are paths; the eight graded items and the prediction are loops.
    {
      name: 'Vetnistilraunin — hvaða málmar losa vetni',
      steps: [...VETNI_OPEN, SETTLE],
      // Kopar alone: it stands after vetni in the row, and two that release it are missing.
      loop: {
        ...vetniKept(vetniMetal(1), LAUSN_PHONES),
        // The row the answer is read from stands over the four metals.
        together: [[{ css: '[data-lab-apparatus]' }, { css: '[data-lab-controls]' }]],
      },
    },
    {
      name: 'Vetnistilraunin — magnesíum og saltsýra, jafnan stillt',
      steps: [...VETNI_TO_EQUATION, SETTLE],
      // Two magnesíum where one is needed. On the SE the item opens at its prompt and
      // Athuga is one short scroll below the count of atoms, so that phone is not listed.
      loop: {
        ...vetniKept(vetniUp('Mg'), ['android', 'iphone']),
        // The equation and the count of its atoms are read together.
        together: [[{ css: '[data-equation]' }, { css: '[data-lab-controls] table' }]],
      },
    },
    {
      name: 'Vetnistilraunin — jafnan, svarið eftir aðra tilraun',
      steps: [
        ...VETNI_TO_EQUATION,
        vetniUp('Mg'),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Vetnistilraunin — glas A, tómt',
      steps: [...VETNI_TO_TUBE_A, SETTLE],
    },
    {
      name: 'Vetnistilraunin — saltsýran í glasi A',
      steps: [...lausnActs(VETNI_TO_TUBE_A, 1), SETTLE],
    },
    {
      name: 'Vetnistilraunin — magnesíumstrimillinn í sýrunni',
      steps: [...lausnActs(VETNI_TO_TUBE_A, 2), SETTLE],
    },
    {
      name: 'Vetnistilraunin — hvarfefni og myndefni',
      steps: [...VETNI_TO_REACTANTS, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Vetnistilraunin — jónirnar í saltinu',
      steps: [...VETNI_TO_IONS, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Vetnistilraunin — hvað varð um málminn',
      steps: [...VETNI_TO_METAL, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Vetnistilraunin — glas B yfir vatninu',
      steps: [...VETNI_TO_COLLECT, SETTLE],
    },
    {
      name: 'Vetnistilraunin — hvers vegna vetnið stígur upp',
      steps: [...VETNI_TO_UP, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Vetnistilraunin — eldspýtan, óreynd',
      steps: [...VETNI_TO_MATCH, SETTLE],
    },
    {
      name: 'Vetnistilraunin — kveikt á eldspýtunni',
      steps: [...lausnActs(VETNI_TO_MATCH, 1), SETTLE],
    },
    {
      name: 'Vetnistilraunin — loginn við glas B',
      steps: [...lausnActs(VETNI_TO_MATCH, 2), SETTLE],
    },
    {
      name: 'Vetnistilraunin — bruni vetnis, jafnan stillt',
      steps: [...VETNI_TO_BURNING, SETTLE],
      // Two vetni and one water: the vetni no longer adds up.
      loop: {
        ...vetniKept(vetniUp('H₂'), LAUSN_PHONES),
        together: [[{ css: '[data-equation]' }, { css: '[data-lab-controls] table' }]],
      },
    },
    {
      // Balanced with every coefficient doubled: the verdict asks for the smallest numbers.
      name: 'Vetnistilraunin — bruninn, stillt en ekki með minnstu tölum',
      steps: [
        ...VETNI_TO_BURNING,
        vetniUp('H₂'),
        vetniUp('H₂'),
        vetniUp('H₂'),
        vetniUp('O₂'),
        vetniUp('H₂O'),
        vetniUp('H₂O'),
        vetniUp('H₂O'),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Vetnistilraunin — spá um glösin tvö',
      steps: [...VETNI_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        // The drawing of the two glasses, in the prompt, gives way to the one of what
        // happened, so the question's own sentence is what names the item.
        signature: { css: '[data-prediction-question]' },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Vetnistilraunin — spáin sýnd',
      steps: [
        ...VETNI_TO_PREDICTION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Vetnistilraunin — munurinn á glösunum',
      steps: [...VETNI_TO_DIFFERENCE, SETTLE],
      // The last item, and its first option is the right one, so the loop picks the second.
      loop: lausnChoice(true, 2),
    },
    {
      name: 'Vetnistilraunin — niðurstaða',
      steps: [
        ...VETNI_TO_DIFFERENCE,
        { css: '[data-lab-controls] [role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    {
      name: 'Jafna og mynd — reglurnar',
      steps: [{ css: '[data-level-card="mynd"]' }, SETTLE],
    },
    { name: 'Jafna og mynd — rétt svar', steps: MYND_BYRJA, loop: myndLoop(MYND_RIGHT[0]) },
    {
      name: 'Jafna og mynd — stök atóm valin',
      steps: MYND_BYRJA,
      loop: myndLoop('6 rammar, hver með 1 H'),
    },
    {
      name: 'Jafna og mynd — vísbending opin',
      steps: [...myndPast(2), { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Jafna og mynd — ammóníak, einni sameind of mikið',
      steps: myndPast(2),
      loop: myndLoop('4 rammar, hver með 2 H'),
    },
    {
      name: 'Jafna og mynd — ammóníak, seinna rangt svar og myndin',
      steps: myndTwice(2, '4 rammar, hver með 2 H'),
    },
    {
      name: 'Jafna og mynd — jafna af mynd',
      steps: myndPast(3),
      loop: myndLoop('H₂ + Cl₂ → H₂Cl₂'),
    },
    {
      name: 'Jafna og mynd — vetnisperoxíð, seinna rangt svar og jafnan',
      steps: myndTwice(5, 'H₄O₄ → H₄O₂ + O₂'),
    },
    {
      name: 'Jafna og mynd — metan',
      steps: myndPast(6),
      loop: myndLoop('3 rammar, hver með 2 O'),
    },
    {
      name: 'Jafna og mynd — eten',
      steps: myndPast(7),
      loop: {
        ...myndLoop('C₂H₄ + 6O → 2CO₂ + 2H₂O'),
        next: { role: 'button', name: 'Sjá niðurstöður' },
      },
    },
    { name: 'Jafna og mynd — niðurstöður', steps: myndPast(8) },
    ...BLAD_PATHS,
  ],
  '1-ar/takmarkandi': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // Parts 1 to 3 (2026-12-23). The items come in a shuffled order, so a loop holds whatever
    // the deal put first, and a later item is held too.
    {
      name: 'Hluti 1 — kynning',
      steps: [{ css: '[data-level-card="1"]' }, SETTLE],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [...TAK_OPEN[1], SETTLE],
      loop: takChoiceLoop('#takmarkandi-l1-equation', ['android', 'iphone', 'se', 'landscape']),
    },
    {
      name: 'Hluti 1 — fjórða spurning',
      steps: [...TAK_OPEN[1], ...takPast(1, 3), SETTLE],
      loop: takChoiceLoop('#takmarkandi-l1-equation', ['android', 'iphone', 'se']),
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [...TAK_OPEN[1], ...TAK_PICK, SETTLE],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [...takToResult(1), SETTLE],
    },
    {
      // "Hve oft getur hvarfið gerst?"
      name: 'Hluti 2 — fjöldi skipta',
      steps: [...TAK_OPEN[2], SETTLE],
      // On the SE the first item opens with Athuga about 20 px under the screen: the bar
      // stands above it, and a later item is brought to its own top.
      loop: takTypedLoop(2, '#takmarkandi-l2-counts', ['android', 'iphone']),
    },
    {
      // "Hve margar eindir af myndefninu myndast?"
      name: 'Hluti 2 — fjöldi myndefnis',
      steps: [...TAK_OPEN[2], ...takPast(2, 1), SETTLE],
      loop: takTypedLoop(2, '#takmarkandi-l2-counts', ['android', 'iphone', 'se']),
    },
    {
      name: 'Hluti 2 — reynt aftur',
      steps: [...TAK_OPEN[2], SETTLE],
      loop: takRetryLoop(2, '#takmarkandi-l2-counts', ['android', 'iphone']),
    },
    {
      // Not a count: asked for again under the field, and no try is spent.
      name: 'Hluti 2 — núll slegið inn',
      steps: [
        ...TAK_OPEN[2],
        { fill: [TAK_FIELD[2], '0'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — svarið og útreikningurinn',
      steps: [...TAK_OPEN[2], ...takWrongTwice(2), SETTLE],
    },
    {
      name: 'Hluti 2 — niðurstaða',
      steps: [...takToResult(2), SETTLE],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ css: '[data-level-card="3"]' }, SETTLE],
    },
    // Byrjun, breyting, lok (2026-12-30), the practice after part 2: the third problem has four
    // columns, so it is the narrow one.
    {
      name: 'Byrjun, breyting, lok — skilja',
      steps: [{ css: '[data-level-card="moltafla"]' }, SETTLE],
    },
    {
      name: 'Byrjun, breyting, lok — hvort er takmarkandi',
      steps: [...takTableThird(0), SETTLE],
      loop: takTableLoop([{ css: '[role="radio"]' }], '[role="radio"]', false),
    },
    {
      name: 'Byrjun, breyting, lok — breytingin',
      steps: [...takTableThird(1), SETTLE],
      loop: takTableLoop(takRowWrong(4), '[data-mole-table] input', true),
    },
    {
      name: 'Byrjun, breyting, lok — grömmin',
      steps: [...takTableThird(3), SETTLE],
      loop: takTableLoop(TAK_GRAMS_WRONG, '[data-lab-field] input', true),
    },
    {
      name: 'Byrjun, breyting, lok — breytingin, svarið eftir aðra tilraun',
      steps: [
        ...takTableThird(1),
        ...takRowWrong(4),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — takmarkandi, svarið',
      steps: [...TAK_OPEN[3], ...TAK_PICK, SETTLE],
    },
    {
      name: 'Hluti 3 — takmarkandi',
      steps: [...TAK_OPEN[3], SETTLE],
      loop: takChoiceLoop('#takmarkandi-l3-masses', ['android', 'iphone', 'se']),
    },
    {
      name: 'Hluti 3 — fræðilegar heimtur',
      steps: [...TAK_L3_TO_YIELD, SETTLE],
      loop: takTypedLoop(3, '#takmarkandi-l3-masses', ['android', 'iphone', 'se']),
    },
    {
      name: 'Hluti 3 — prósentuheimtur',
      steps: [...TAK_L3_TO_PERCENT, SETTLE],
      loop: takTypedLoop(3, '#takmarkandi-l3-given', ['android', 'iphone', 'se']),
    },
    {
      // The second wrong try on the last step brings the answer and the whole calculation.
      name: 'Hluti 3 — prósentuheimtur, reynt aftur',
      steps: [...TAK_L3_TO_PERCENT, SETTLE],
      loop: takRetryLoop(3, '#takmarkandi-l3-given', ['android', 'iphone']),
    },
    {
      // Not a number: asked for again under the field, and no try is spent.
      name: 'Hluti 3 — bókstafir slegnir inn',
      steps: [
        ...TAK_L3_TO_YIELD,
        { fill: [TAK_FIELD[3], 'abc'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — fræðilegar heimtur, svarið',
      steps: [...TAK_L3_TO_YIELD, ...takWrongTwice(3), SETTLE],
    },
    {
      name: 'Hluti 3 — útreikningurinn',
      steps: [...TAK_L3_TO_PERCENT, ...takWrongTwice(3), SETTLE],
    },
    {
      name: 'Hluti 3 — annað dæmi',
      steps: [...TAK_OPEN[3], ...TAK_L3_PROBLEM, ...TAK_ON, SETTLE],
      loop: takChoiceLoop('#takmarkandi-l3-masses', ['android', 'iphone']),
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [
        ...TAK_OPEN[3],
        ...Array.from({ length: 4 }, (): ScreenStep[] => [...TAK_L3_PROBLEM, ...TAK_ON]).flat(),
        ...TAK_L3_PROBLEM,
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Ál og kopar (2026-12-22): the bench for the class lab Verkleg æfing: Takmarkandi þáttur.
    // The four lab actions are held as paths; the nine graded items and the prediction are
    // loops.
    {
      name: 'Ál og kopar — hópur valinn',
      steps: [{ css: '[data-level-card="alOgKopar"]' }, SETTLE],
    },
    {
      name: 'Ál og kopar — efnajafnan stillt',
      steps: [...AL_OPEN, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Two ál and one of each of the others: not balanced.
        answer: [AL_RAISE_AL],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The atoms on each side are counted while the coefficients are set.
        together: [[{ css: '[data-data-table]' }, { css: '[data-equation-builder]' }]],
      },
    },
    {
      name: 'Ál og kopar — tækin, ekkert vigtað',
      steps: [...alActs(0), SETTLE],
    },
    {
      name: 'Ál og kopar — kopar(II)klóríðið vigtað',
      steps: [...alActs(1), SETTLE],
    },
    {
      name: 'Ál og kopar — saltið leyst upp',
      steps: [...alActs(2), SETTLE],
    },
    {
      name: 'Ál og kopar — álið vigtað',
      steps: [...alActs(3), SETTLE],
    },
    {
      name: 'Ál og kopar — hvað sest á álið',
      steps: [...alActs(4), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Álklóríð, the first option: it stays dissolved.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The glass is looked at while the solid is named.
        together: [[{ css: '[data-beaker]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Ál og kopar — mólmassar',
      steps: [...AL_TO_MOLAR, SETTLE],
      loop: alTypedLoop(AL_MOLAR),
    },
    {
      name: 'Ál og kopar — mól í byrjun',
      steps: [...AL_TO_START, SETTLE],
      loop: alTypedLoop(AL_START),
    },
    {
      name: 'Ál og kopar — takmarkandi hvarfefnið',
      steps: [...AL_TO_LIMITING, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Ál, the first option: in Hópur 1 the salt limits.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-data-table]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Ál og kopar — spá um glasið í næstu kennslustund',
      steps: [...AL_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Ál og kopar — mól sem eyðast',
      steps: [...AL_TO_USED, SETTLE],
      loop: alTypedLoop(AL_USED),
    },
    {
      name: 'Ál og kopar — mól sem myndast',
      steps: [...AL_TO_FORMED, SETTLE],
      loop: alTypedLoop(AL_FORMED),
    },
    {
      name: 'Ál og kopar — mól í lokin',
      steps: [...AL_TO_LEFT, SETTLE],
      loop: alTypedLoop(AL_LEFT),
    },
    {
      name: 'Ál og kopar — massi í lokin',
      steps: [...AL_TO_END, SETTLE],
      // The last item of the bench.
      loop: alTypedLoop(AL_END, true),
    },
    {
      name: 'Ál og kopar — niðurstaða',
      steps: [
        ...AL_TO_END,
        // Not 1: beside 1,32 g that reads as rounded too far, and is asked for again.
        ...alFill('99', ...AL_END),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Last in the list, though it belongs with the other Ál og kopar states: Firefox replays
    // every fourth state by its place here, so a state added higher up would change which of the
    // older ones it replays.
    {
      name: 'Ál og kopar — hópur 3, námundað áður en dregið var frá',
      // 0,0147 − 0,014: asked for again under the field, and no verdict.
      steps: [
        ...AL3_TO_LEFT,
        ...alFill('0,0007', 'CuCl₂ í lokin'),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    { name: 'Þrjár blöðrur — spá um blöðrurnar', steps: BLODRUR_OPEN, loop: EXPLORE_PREDICTION },
    {
      name: 'Þrjár blöðrur — meira magnesíum breytir engu',
      steps: BLODRUR_MORE_STRIPS,
      loop: exploreFind({ css: 'button:text-is("100")' }),
    },
    {
      name: 'Þrjár blöðrur — spá um sameindir',
      steps: BLODRUR_MOLECULES,
      loop: EXPLORE_PREDICTION,
    },
    {
      name: 'Þrjár blöðrur — taflan, of oft',
      steps: BLODRUR_TOO_MANY,
      loop: exploreFind({ css: 'button:text-is("2")' }),
    },
    { name: 'Þrjár blöðrur — spá um grömm', steps: BLODRUR_GRAMS, loop: EXPLORE_PREDICTION },
    { name: 'Þrjár blöðrur — valmynd, Lokið', steps: [...BLODRUR_GRAMS, ...ATOM_PREDICT] },
    ...BLAD_PATHS,
  ],
  '1-ar/lausnir': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // Nærmynd, the particle view (2026-11-15), opened from its own menu card: one
    // beaker, the exaggerated acetic acid pair, and the three side by side. Since
    // 2026-12-23 it opens on one prediction, what table salt is in water, asked every
    // time and never counted; the scenes follow its Áfram.
    ...naermyndPrediction(IMF_NAERMYND_OPEN, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd',
      steps: [...naermyndScenes(IMF_NAERMYND_OPEN), { wait: 300 }],
    },
    {
      name: 'Nærmynd — ediksýra',
      steps: [
        ...naermyndScenes(IMF_NAERMYND_OPEN),
        { wait: 300 },
        { clickRole: ['button', '3. Ediksýra'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — allar þrjár',
      steps: [
        ...naermyndScenes(IMF_NAERMYND_OPEN),
        { wait: 300 },
        { clickRole: ['button', '4. Allar þrjár saman'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Rafkleyfi — kennsla',
      steps: [{ css: '[data-level-card="0"]' }, { wait: 300 }],
    },
    {
      // Which solute comes up is shuffled, so the choice is right for some and
      // wrong for others; either way the verdict and Næsta follow.
      name: 'Rafkleyfi — flokkun',
      steps: [{ css: '[data-level-card="0"]' }, { clickRole: ['button', 'Byrja'] }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Veikur rafkleyfi'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Rafkleyfi — endurgjöf',
      steps: [
        { css: '[data-level-card="0"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Sterkur rafkleyfi'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — kennsla',
      steps: [{ css: '[data-level-card="1"]' }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — spá',
      steps: [
        { css: '[data-level-card="1"]' },
        // Byrja ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ clickRole: ['radio', 'Eykst'] }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 1 — spáin stóðst',
      steps: [
        { css: '[data-level-card="1"]' },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Minnkar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      // Verkefni 1: 50 eindir, and the slider at 250 mL makes the 2,00 M asked for.
      name: 'Hluti 1 — bikarglas',
      steps: [
        { css: '[data-level-card="1"]' },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Minnkar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing.
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[type="range"]', '250'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [
          [
            { css: 'svg[aria-label^="Bikarglas"]' },
            { css: '[data-concentration-indicator]' },
            { css: 'input[type="range"]' },
          ],
        ],
        viewports: ['android', 'iphone', 'se'],
        scrollsToAction: 1,
      },
    },
    {
      // A beaker that misses: which way it is off, and Athuga stays.
      name: 'Hluti 1 — bikarglas, of sterkt',
      steps: [
        { css: '[data-level-card="1"]' },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Minnkar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — bikarglas og vísbending',
      steps: [
        { css: '[data-level-card="1"]' },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Minnkar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      // Verkefni 2: the volume is fixed and the particles are stepped. +10 makes
      // 30 eindir in 200 mL, the 1,50 M asked for.
      name: 'Hluti 1 — verkefni 2 (eindir)',
      steps: [
        { css: '[data-level-card="1"]' },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Minnkar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { fill: ['input[type="range"]', '250'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing.
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { clickRole: ['radio', 'Eykst'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['button', '+10'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [
          [
            { css: 'svg[aria-label^="Bikarglas"]' },
            { css: '[data-concentration-indicator]' },
            { role: 'button', name: '+10' },
          ],
        ],
        viewports: ['android', 'iphone', 'se'],
        scrollsToAction: 1,
      },
    },
    {
      // The solubility curves as a page of their own, in front of part 2
      // (Siggi, 2026-12-24). A line stands where the button will.
      name: 'Kanna leysni — síðan opnuð',
      steps: [{ css: '[data-level-card="kannaleysni"]' }, { wait: 300 }],
    },
    {
      name: 'Kanna leysni — sleðinn færður',
      steps: [
        { css: '[data-level-card="kannaleysni"]' },
        { fill: ['input[type="range"]', '80'] },
        { wait: 300 },
      ],
    },
    {
      // Both groups tried: what they have in common, and Byrja.
      name: 'Kanna leysni — lofttegundirnar',
      steps: [
        { css: '[data-level-card="kannaleysni"]' },
        { fill: ['input[type="range"]', '80'] },
        { clickRole: ['button', 'Lofttegundir'] },
        { wait: 300 },
      ],
    },
    {
      // Byrja ignores a press within 400 ms of appearing.
      name: 'Kanna leysni — Byrja opnar hluta 2',
      steps: [
        { css: '[data-level-card="kannaleysni"]' },
        { fill: ['input[type="range"]', '80'] },
        { clickRole: ['button', 'Lofttegundir'] },
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    {
      // The scenarios keep their order and only the options are dealt anew, so an
      // option is named by its text: this one is wrong.
      name: 'Hluti 2 — atburðarás',
      steps: [{ css: '[data-level-card="2"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '#lausnir-l2-question' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Styrkurinn verður núll'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
        // The before/after picture sits between the setup and the question.
        scrollsToAction: 1,
      },
    },
    {
      // A wrong first try: Reyna aftur clears the choice, and a right second try counts.
      name: 'Hluti 2 — reyna aftur',
      steps: [{ css: '[data-level-card="2"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '#lausnir-l2-question' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Styrkurinn verður núll'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', 'Styrkurinn helmingast'] },
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
            { wait: 450 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone'],
        scrollsToAction: 1,
      },
    },
    {
      name: 'Hluti 2 — atburðarás og vísbending',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      // Right: the "after" picture, the key idea and the summary of what changed.
      name: 'Hluti 2 — rétt svar',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['radio', 'Styrkurinn helmingast'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — svarið sýnt eftir tvær tilraunir',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['radio', 'Styrkurinn verður núll'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', 'Styrkurinn tvöfaldast'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The fourth scenario is the first with the temperature picture.
      name: 'Hluti 2 — hitastig, rétt svar',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['radio', 'Styrkurinn helmingast'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing, and so does the
        // Athuga that follows it.
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 250 },
        { clickRole: ['radio', 'Styrkurinn eykst'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 250 },
        { clickRole: ['radio', '2,0 M, mitt á milli'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 250 },
        { clickRole: ['radio', 'Leysnin eykst lítillega'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — Kanna leysni',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Kanna leysni'] },
        { wait: 400 },
      ],
    },
    {
      // The first hint is the formula. The next two would do the problem's
      // work, so their buttons say what opens and that the answer will not
      // count (`HintButton costs`, Siggi 2026-12-24).
      name: 'Hluti 3 — dæmi og vísbendingar',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Sýna útreikninginn (svarið telst þá ekki með)'] },
        { clickRole: ['button', 'Sýna svarið (svarið telst þá ekki með)'] },
        { wait: 300 },
      ],
    },
    {
      // The button that warns is two lines tall: the loop is measured with it
      // beside Athuga.
      name: 'Hluti 3 — dæmi, hnappurinn sem varar við',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#lausnir-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: '#lausnir-l3-answer' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      // The problems are generated; no answer reaches 999, the most the field takes.
      name: 'Hluti 3 — dæmi',
      steps: [{ css: '[data-level-card="3"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#lausnir-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: '#lausnir-l3-answer' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      // A wrong first try names the slip and keeps the answer back; the second
      // wrong try prints it with the worked solution, read in full (§5).
      name: 'Hluti 3 — reyna aftur',
      steps: [{ css: '[data-level-card="3"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#lausnir-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The field keeps what was typed.
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 450 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#lausnir-l3-answer' }]],
        viewports: ['android', 'iphone'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        { css: '[data-level-card="3"]' },
        { fill: ['#lausnir-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — svarið sýnt eftir tvær tilraunir',
      steps: [
        { css: '[data-level-card="3"]' },
        { fill: ['#lausnir-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The ninth problem is the first in another unit (massaprósenta or
      // mólhlutfall), answered wrong twice so its worked solution shows.
      name: 'Hluti 3 — önnur styrkeining, svarið sýnt',
      steps: [
        { css: '[data-level-card="3"]' },
        ...Array.from({ length: 8 }, (): ScreenStep[] => [
          { fill: ['#lausnir-l3-answer', '999'] },
          { clickRole: ['button', 'Athuga'] },
          // Næsta ignores a press within 400 ms of appearing, and so does the
          // Athuga that follows it.
          { wait: 450 },
          { clickRole: ['button', 'Næsta'] },
          { wait: 150 },
        ]).flat(),
        { fill: ['#lausnir-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Lausnatilraunin (2026-12-23): the bench for the class lab Blöndun lausna, vinnuseðill A.
    // The worksheet is picked on the opening page, a page to read. The acts at the two
    // mæliflöskur are paths; the eight graded items and the prediction are loops.
    {
      name: 'Lausnatilraunin — vinnuseðill valinn',
      steps: [{ css: '[data-level-card="lausnabekkur"]' }, SETTLE, { css: '[data-sheet="a"]' }],
    },
    {
      name: 'Lausnatilraunin — mólmassi',
      steps: [...LAUSN_OPEN, SETTLE],
      // The crystal water left out: wrong, and the hint names the slip.
      loop: lausnTyped(LAUSN_MOLAR, '134,45'),
    },
    {
      // Too few decimals to mark: asked for again under the field, and no try is used.
      name: 'Lausnatilraunin — mólmassi, of gróft námundað',
      steps: [
        ...LAUSN_OPEN,
        { fill: [lausnField(LAUSN_MOLAR), '170'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Lausnatilraunin — mólmassi, svarið eftir aðra tilraun',
      steps: [
        ...LAUSN_OPEN,
        { fill: [lausnField(LAUSN_MOLAR), '134,45'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Lausnatilraunin — massi saltsins',
      steps: [...LAUSN_TO_GRAMS, SETTLE],
      // The right digits with the comma one place off.
      loop: lausnTyped(LAUSN_GRAMS, '17,0'),
    },
    {
      name: 'Lausnatilraunin — lausn 1, ekkert vigtað',
      steps: [...LAUSN_TO_FLASK, SETTLE],
    },
    {
      name: 'Lausnatilraunin — lausn 1, saltið á voginni',
      steps: [...lausnActs(LAUSN_TO_FLASK, 1), SETTLE],
    },
    {
      name: 'Lausnatilraunin — lausn 1, saltið leyst upp',
      steps: [...lausnActs(LAUSN_TO_FLASK, 2), SETTLE],
    },
    {
      name: 'Lausnatilraunin — strikið',
      steps: [...LAUSN_TO_MARK, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Lausnatilraunin — hvers vegna fyllt er að strikinu',
      steps: [...LAUSN_TO_WATER, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Lausnatilraunin — spá um mólfjöldann',
      steps: [...LAUSN_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Lausnatilraunin — spáin sýnd',
      steps: [
        ...LAUSN_TO_PREDICTION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Lausnatilraunin — rúmmálið úr lausn 1',
      steps: [...LAUSN_TO_VOLUME, SETTLE],
      // The two mólstyrkir set against the wrong volumes: more than all of lausn 2.
      loop: lausnTyped(LAUSN_VOLUME, '2500'),
    },
    {
      name: 'Lausnatilraunin — tækið sem mælir rúmmálið',
      steps: [...LAUSN_TO_TOOL, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Lausnatilraunin — lausn 2, ekkert tekið',
      steps: [...LAUSN_TO_DILUTION, SETTLE],
    },
    {
      name: 'Lausnatilraunin — lausn 2, pípettan full',
      steps: [...lausnActs(LAUSN_TO_DILUTION, 1), SETTLE],
    },
    {
      name: 'Lausnatilraunin — lausn 2, komið í flöskuna',
      steps: [...lausnActs(LAUSN_TO_DILUTION, 2), SETTLE],
    },
    {
      name: 'Lausnatilraunin — mólstyrkur jónarinnar',
      steps: [...LAUSN_TO_ION, SETTLE],
      // The salt's own mólstyrkur, with the two jónir of each formúlueining left out.
      loop: lausnTyped(LAUSN_ION, '0,01'),
    },
    {
      name: 'Lausnatilraunin — farið yfir strikið',
      steps: [...LAUSN_TO_PAST, SETTLE],
      // The last item of the bench.
      loop: lausnChoice(true),
    },
    {
      name: 'Lausnatilraunin — niðurstaða',
      steps: [
        ...LAUSN_TO_PAST,
        { css: '[data-lab-controls] [role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // The problem in ppm or ppb, Ítarefni since 2026-12-25: it comes after the
    // ten counted ones, from the result.
    {
      name: 'Hluti 3 — niðurstaða með ítarefni í boði',
      steps: LAUSN_L3_RESULT,
    },
    {
      name: 'Hluti 3 — ítarefni, ppm eða ppb',
      steps: LAUSN_L3_EXTRA,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#lausnir-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The one problem's `Sjá niðurstöður` leads back to the level's result.
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 450 }],
          next: { role: 'button', name: 'Sjá niðurstöður' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#lausnir-l3-answer' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — ítarefni, svarið sýnt',
      steps: [
        ...LAUSN_L3_EXTRA,
        { fill: ['#lausnir-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Jónir í lausn (2026-12-30): ions counted in an equation, then numbers. The last item has
    // the longest question and the longest working.
    {
      name: 'Jónir í lausn — skilja',
      steps: [{ css: '[data-level-card="jonir"]' }, SETTLE],
    },
    {
      name: 'Jónir í lausn — jónir taldar',
      steps: [...LAUSNIR_JONIR_OPEN, SETTLE],
      loop: jonirLoop(0, '[data-blanks]'),
    },
    {
      name: 'Jónir í lausn — styrkur jónar',
      steps: [...LAUSNIR_JONIR_OPEN, ...jonirPast(2), SETTLE],
      loop: jonirLoop(2, MOL_FLEST_FIELD),
    },
    {
      name: 'Jónir í lausn — jónir í dropa',
      steps: [...LAUSNIR_JONIR_OPEN, ...jonirPast(4), SETTLE],
      loop: jonirLoop(4, '[data-blanks]'),
    },
    {
      name: 'Jónir í lausn — síðasta dæmið, svarið eftir aðra tilraun',
      steps: [
        ...LAUSNIR_JONIR_OPEN,
        ...jonirPast(7),
        ...JONIR_NUMBER,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    ...BLAD_PATHS,
  ],
  '1-ar/upprifjun-mol': reviewScreens(9, 12),
  '2-ar/upprifjun-orka': reviewScreens(12, 12),
  '1-ar/upprifjun-efni': reviewSets(['timaverkefni1', 6], ['timaverkefni2', 9], ['lokaprof', 14]),
  '3-ar/upprifjun-jafnvaegi': reviewScreens(10, 14),
  '3-ar/upprifjun-rafefni': reviewSets(['eiginleikar', 8], ['rafefnafraedi', 11], ['kjarnar', 10]),
  '3-ar/upprifjun-lifraen': reviewSets(['lifraen', 12], ['lifefni', 12]),
  '1-ar/einingakedjan': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Kanna — fimm spjöld og snúið spjald',
      steps: [
        ...ekOpen('kanna'),
        ...ekChain(`~${EK_MG}`, EK_ATOMS, EK_MGO, EK_EQUATION, ': 1000 g jafngildir'),
        {
          wait: 400,
        },
      ],
    },
    // The three things the page asks for: a card turned over, two cards in a
    // row, and the molar mass of MgO set straight on grams of Mg. `Áfram` stands
    // where the line "Prófaðu þetta þrennt" stood once all three are done.
    {
      name: 'Kanna — þrennt prófað',
      steps: [
        ...ekOpen('kanna'),
        ...ekChain(`~${EK_MG}`, EK_ATOMS),
        { clickRole: ['button', 'Hreinsa keðjuna'] },
        ...ekChain(EK_MGO),
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Kanna lokið — hluti 1 tekur við',
      steps: [
        ...ekOpen('kanna'),
        ...ekChain(`~${EK_MG}`, EK_ATOMS),
        { clickRole: ['button', 'Hreinsa keðjuna'] },
        ...ekChain(EK_MGO),
        WAIT_GUARD,
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — hlutfall snúið við',
      steps: [
        ...ekOpen('skilja'),
        {
          clickRole: ['button', 'Snúa hlutfallinu við'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 lokið — Flæðiritið tekur við',
      steps: [
        ...ekOpen('skilja'),
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 2 — keðja í smíðum með vísbendingu',
      steps: [
        ...ekOpen('aefa'),
        ...ekChain(EK_MG),
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — spá valin',
      steps: [
        ...ekOpen('aefa'),
        ...ekChain(EK_MG),
        {
          clickRole: ['button', 'Athuga'],
        },
        WAIT_GUARD,
        {
          css: '[role="radiogroup"] [role="radio"]',
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — keðjan gengur ekki upp',
      steps: EK_BROKEN,
    },
    {
      name: 'Hluti 2 — röng viðgerð',
      steps: [...EK_BROKEN, ...ekRepair('Fjarlægja hlutfallið')],
    },
    {
      name: 'Hluti 2 — rétt viðgerð og aftur að keðjunni',
      steps: [
        ...EK_BROKEN,
        ...ekRepair('Snúa hlutfallinu við'),
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — keðjan gengur upp',
      steps: [...ekOpen('aefa'), ...EK_A1, ...EK_PREDICT, ...EK_SHOW_ALL],
    },
    {
      name: 'Hluti 2 — næsta dæmi',
      steps: [...ekOpen('aefa'), ...EK_A1, ...EK_PREDICT, ...EK_SHOW_ALL, ...EK_NEXT],
    },
    // The whole set: nothing is counted, so it ends "Lokið".
    {
      name: 'Hluti 2 — niðurstöður',
      steps: [
        ...ekOpen('aefa'),
        ...ekPredicted(`~${EK_MG}`, EK_ATOMS),
        ...ekPredicted(': 0,789 g C₂H₅OH', '~: 46,07 g C₂H₅OH'),
        ...ekPredicted('~: 58,44 g NaCl', 'formúlueiningar NaCl'),
        ...ekChain(': 1,00 g H₂O', '~: 18,02 g H₂O'),
        ...EK_PREDICT,
        ...EK_SHOW_ALL,
        {
          clickRole: ['button', 'Sjá niðurstöður'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 3 — þriggja skrefa lausn með efnajöfnu',
      steps: [...ekOpen('beita'), ...EK_B1, ...EK_RUN],
    },
    {
      name: 'Hluti 3 — næsta dæmi',
      steps: [...ekOpen('beita'), ...EK_B1, ...EK_RUN, ...EK_NEXT],
    },
    {
      name: 'Keðjur með mólstyrk — mólstyrkur er líka hlutfall',
      steps: [
        ...ekOpen('lausnir'),
        {
          clickRole: ['button', 'Snúa hlutfallinu við'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Keðjur með mólstyrk — fyrsta dæmið',
      steps: [
        ...ekOpen('lausnir'),
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          wait: 300,
        },
      ],
    },
    // The two problems written for the set (2026-12-22): salt weighed out of a
    // solution, and the lead iodide that falls when two solutions meet.
    {
      name: 'Keðjur með mólstyrk — salt í lausn',
      steps: [...ekOpen('lausnir'), { clickRole: ['button', 'Byrja'] }, ...EK_SOLUTIONS[0]],
    },
    {
      name: 'Keðjur með mólstyrk — botnfall úr tveimur lausnum',
      steps: [
        ...ekOpen('lausnir'),
        { clickRole: ['button', 'Byrja'] },
        ...EK_SOLUTIONS[0],
        ...EK_SOLUTIONS[1],
        ...EK_SOLUTIONS[2],
      ],
    },
    {
      name: 'Keðjur með mólstyrk — síðasta dæmið',
      steps: [...ekOpen('lausnir'), { clickRole: ['button', 'Byrja'] }, ...EK_SOLUTIONS.flat()],
    },
    // No card on the menu leads here: year 3 opens the set by its address.
    {
      name: 'Keðjur í títrun — opnað með slóð',
      steps: [
        ...EK_TITRATION,
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Keðjur í títrun — seinna dæmið',
      steps: [
        ...EK_TITRATION,
        ...ekSolved(EK_ML_TO_L, '0,250 mól NaOH', '~1 mól NaOH jafngildir 1 mól HCl'),
      ],
    },
    // Play loops (design §6.1): one per section.
    {
      name: 'Kanna — spjald sett í keðjuna',
      steps: ekOpen('kanna'),
      // The pool sits under the intro, the three suggestions and the chain:
      // read first, one or two scrolls down (design §5, explore).
      loop: {
        prompt: { css: 'main h2' },
        action: { css: ekCard(EK_MG) },
        answer: [],
        verdict: { text: 'Þú ert núna með' },
        next: { role: 'button', name: 'Hreinsa keðjuna' },
        scrollsToAction: 2,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — mólmassa snúið',
      steps: ekOpen('skilja'),
      // A teaching page (design §5): the first lesson's ratio is one short
      // scroll down, and the next lesson one more below its sentence.
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: 'Snúa hlutfallinu við' },
        answer: [],
        verdict: { text: 'Þegar hlutfallið snýr svona' },
        next: { css: 'main .space-y-5 > [role=group]:nth-child(2) button' },
        scrollsToAction: 1,
        teachingFeedback: true,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — Athuga og spáin',
      steps: [
        ...ekOpen('aefa'),
        {
          wait: 300,
        },
      ],
      // `Athuga` brings the prediction: its question is the verdict of this
      // loop and a pick is what follows it. The run to `Næsta` is the advance.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: EK_A1,
        verdict: { text: 'Hvaða eining stendur eftir' },
        next: { css: '[role="radiogroup"] [role="radio"]' },
        advance: {
          steps: [{ clickRole: ['button', 'Sjá hvað gerist'] }, ...EK_SHOW_ALL],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — viðgerðin',
      steps: EK_BROKEN,
      // The repair is a step that must be right before the board comes back:
      // a wrong one is told why and asked again, so `next` is `Reyna aftur`.
      loop: {
        prompt: { text: 'Hvað þarf að laga?' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Fjarlægja hlutfallið'] }],
        verdict: { css: '[data-outcome] .feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        midItem: true,
        // Not the SE: the verdict that says why the chain failed stays on
        // screen with the repairs, and under both the row ends 20 px below a
        // 548 px screen (measured 2026-12-22, 375×548, CI's font).
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — Athuga og útreikningurinn',
      steps: [
        ...ekOpen('beita'),
        {
          wait: 300,
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: EK_B1,
        verdict: { css: 'main ol' },
        next: { role: 'button', name: 'Sýna öll skrefin strax' },
        advance: { steps: [{ wait: 1200 }], next: { role: 'button', name: 'Næsta' } },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    { name: 'Flæðiritið — spá um koldíoxíðið', steps: LEID_OPEN, loop: EXPLORE_PREDICTION },
    {
      name: 'Flæðiritið — bensín, leiðin fundin',
      steps: [...LEID_PETROL, ...leidStations('0-1', '0-2', '1-2')],
      loop: exploreFind({ css: '[data-station="1-1"]' }),
    },
    {
      name: 'Flæðiritið — ekkert hlutfall frá g í g',
      steps: [...LEID_ALUMINIUM, ...leidStations('1-1'), SETTLE],
    },
    {
      name: 'Flæðiritið — ál, leiðin fundin',
      steps: [...LEID_ALUMINIUM, ...leidStations('0-2', '1-2')],
      loop: exploreFind({ css: '[data-station="1-1"]' }),
    },
    {
      name: 'Flæðiritið — spá um stuðlana',
      steps: LEID_COEFFICIENTS,
      loop: EXPLORE_PREDICTION,
    },
    {
      name: 'Flæðiritið — vatn, leiðin fundin',
      steps: [...LEID_WATER, ...leidStations('0-2', '1-2', '1-1')],
      loop: exploreFind({ css: '[data-station="1-0"]' }),
    },
    {
      name: 'Flæðiritið lokið — hluti 2 tekur við',
      steps: [
        ...LEID_WATER,
        ...leidStations('0-2', '1-2', '1-1', '1-0'),
        ...EXPLORE_ONWARD,
        SETTLE,
      ],
    },
    { name: 'Getur svarið staðist? — þrjár spurningar', steps: [...ekOpen('stenst'), SETTLE] },
    { name: 'Getur svarið staðist? — rétt svar', steps: STENST_BYRJA, loop: stenstLoop(1) },
    { name: 'Getur svarið staðist? — rangt svar', steps: STENST_BYRJA, loop: stenstLoop(4) },
    {
      name: 'Getur svarið staðist? — vísbending opin',
      steps: [...STENST_BYRJA, { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Getur svarið staðist? — seinna rangt svar og svarið',
      steps: [
        ...STENST_BYRJA,
        sizePick(3),
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    { name: 'Getur svarið staðist? — efni sem hvarf', steps: stenstPast(3), loop: stenstLoop(2) },
    { name: 'Getur svarið staðist? — ein sameind', steps: stenstPast(6), loop: stenstLoop(3) },
    { name: 'Getur svarið staðist? — niðurstaða', steps: stenstPast(8) },
    ...BLAD_PATHS,
  ],
  '2-ar/hess-law': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // Kanna (2026-12-22): five predictions on system, surroundings and the sign of heat.
    // The third (two cups, drawn before and after) and the fourth (the ledger) are the
    // tallest on a phone, so each is held as a loop of its own.
    {
      name: 'Kanna — handhitari, spá',
      steps: [...HESS_KANNA_OPEN, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — tvö glös, spá',
      steps: [...hessKannaPast(2), SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — bókhald varmans, spá',
      steps: [...hessKannaPast(3), SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — málmvír, það sem gerist',
      steps: [
        ...hessKannaPast(4),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna lokið',
      steps: [...hessKannaPast(5), SETTLE],
    },
    {
      name: 'Valmynd — Kanna lokið',
      steps: [...hessKannaPast(5), { clickRole: ['button', 'Til baka í valmynd'] }, SETTLE],
    },
    // The game's own sections on the one interface (2026-12-23): each opens under its bar and
    // ends on the shared result. A typed answer stays in its field for the second try, a
    // choice is cleared, and an item with two options has no second try.
    // Varmamælingar (2026-11-15): its teaching page, the first problem, the answer left in
    // joules (a slip the first verdict names), and the answer after the second.
    {
      name: 'Varmamælingar — skilja',
      steps: [{ clickRole: ['button', 'Varmamælingar'] }, SETTLE],
    },
    {
      name: 'Varmamælingar — æfa',
      steps: HESS_VARMI_OPEN,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: [HESS_HEAT_FIELD, '50715'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The given quantities are what the answer is worked out from.
        together: [[{ css: '[data-item-start] ~ ul' }, { css: HESS_HEAT_FIELD }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Varmamælingar — endurgjöf',
      steps: [
        ...HESS_VARMI_OPEN,
        { fill: [HESS_HEAT_FIELD, '50715'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Varmamælingar — svarið eftir aðra tilraun',
      steps: [
        ...HESS_VARMI_OPEN,
        { fill: [HESS_HEAT_FIELD, '50715'] },
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Innri orka (2027-01-01): its page, a choice and a typed number.
    { name: 'Innri orka — kennslusíða', steps: [{ css: '[data-level-card="innriorka"]' }] },
    {
      name: 'Innri orka — val',
      steps: [...lewisPractice('innriorka'), SETTLE],
      // A wrong pair first, so the second try is the way on.
      loop: { ...EDALGOS_LOOP, next: { role: 'button', name: 'Reyna aftur' } },
    },
    {
      name: 'Innri orka — tala',
      steps: [
        ...lewisPractice('innriorka'),
        ...Array.from({ length: 2 }, () => [EDALGOS_FIRST, ...NEXT_ITEM]).flat(),
        SETTLE,
      ],
    },
    // Frá grömmum í kJ (2026-12-30): its page, the first problem answered in the slip that skips
    // the moles, and the one with the most given lines and the longest working.
    {
      name: 'Frá grömmum í kJ — skilja',
      steps: [{ clickRole: ['button', 'Frá grömmum í kJ'] }, SETTLE],
    },
    {
      name: 'Frá grömmum í kJ — æfa',
      steps: HESS_GROMM_OPEN,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: [HESS_HEAT_FIELD, '-5936'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start] ~ ul' }, { css: HESS_HEAT_FIELD }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Frá grömmum í kJ — jöfnunni snúið við, svarið eftir aðra tilraun',
      steps: [
        ...HESS_GROMM_OPEN,
        ...hessHeatPast(4),
        { fill: [HESS_HEAT_FIELD, '-162'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Tengjaorka, a card of its own since 2026-12-28: the first problem answered with the sign
    // turned round, and the last, whose five bond energies are the longest list of the section.
    {
      name: 'Tengjaorka — skilja',
      steps: [{ clickRole: ['button', 'Tengjaorka'] }, SETTLE],
    },
    {
      name: 'Tengjaorka — æfa',
      steps: HESS_TENGI_OPEN,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: [HESS_HEAT_FIELD, '114'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start] ~ ul' }, { css: HESS_HEAT_FIELD }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Tengjaorka — bruni etýlens, síðasta dæmið',
      steps: [...HESS_TENGI_OPEN, ...hessHeatPast(5), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: [HESS_HEAT_FIELD, '1055'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        together: [[{ css: '[data-item-start] ~ ul' }, { css: HESS_HEAT_FIELD }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Tengjaorka — svarið eftir aðra tilraun',
      steps: [
        ...HESS_TENGI_OPEN,
        ...hessHeatPast(5),
        { fill: [HESS_HEAT_FIELD, '1055'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — kynning',
      steps: [{ clickRole: ['button', '1. Formerki ΔH og reglurnar tvær'] }],
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [
        ...HESS_LEVEL1_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Items 2 to 4 hand the student the two rules as a tool: the equation turned round and
    // doubled, with its ΔH following. On items 2 and 3 one press printed the answer, so
    // there the tool opens with the last verdict (Siggi, 2026-12-24): here after a right
    // answer, with the verdict and Næsta under it.
    {
      name: 'Hluti 1 — snúa við og margfalda',
      steps: [
        ...HESS_LEVEL1_SECOND,
        { clickRole: ['radio', '+286 kJ'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
        { clickRole: ['button', 'Snúa við'] },
        { clickRole: ['button', 'Margfalda með 2'] },
        SETTLE,
      ],
    },
    // The longest verdict of the level: the answer, its reason and the common mistake.
    {
      name: 'Hluti 1 — svarið eftir aðra tilraun',
      steps: [
        ...HESS_LEVEL1_SECOND,
        { clickRole: ['radio', '−286 kJ'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['radio', '−572 kJ'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — ástandsfall',
      steps: [...HESS_LEVEL1_OPEN, { clickRole: ['button', 'NH₃'] }],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [...HESS_LEVEL1_OPEN, ...HESS_LEVEL1_PLAYED, SETTLE],
    },
    {
      name: 'Valmynd — framvinda',
      steps: [
        ...HESS_LEVEL1_OPEN,
        ...HESS_LEVEL1_PLAYED,
        // The result's buttons ignore a press within 400 ms of opening.
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        SETTLE,
      ],
    },
    // Part 2 is forward only: a later puzzle is reached by a wrong check and the grey Sleppa.
    // Its result counts the six taught puzzles and offers the two Ítarefni ones (2026-12-23).
    {
      name: 'Hluti 2 — niðurstaða með ítarefni',
      steps: [...HESS_PART2_RESULT, SETTLE],
    },
    // Born-Haber (2026-11-15): the first Ítarefni puzzle has five cards, each naming its step.
    {
      name: 'Hluti 2 — Born-Haber',
      steps: [...HESS_PART2_EXTRAS, { css: 'button[data-equation-select]' }, SETTLE],
    },
    // The longest summed equation the level prints (2026-12-22): all five Born-Haber
    // cards as they come, so a species stands on the wrong side and three cancel.
    {
      name: 'Hluti 2 — Born-Haber, samanlögð jafna',
      steps: [
        ...HESS_PART2_EXTRAS,
        { cssAll: 'button[data-equation-select]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Both Ítarefni puzzles passed: the same result as before them, and the offer again.
    {
      name: 'Hluti 2 — niðurstaða eftir ítarefni',
      steps: [...HESS_PART2_EXTRAS, ...hessSkipPuzzles(2), SETTLE],
    },
    {
      name: 'Hluti 2 — orkuferill',
      steps: [
        { clickRole: ['button', '2. Jöfnur lagðar saman'] },
        { css: 'button[data-equation-select]' },
        { clickRole: ['button', 'Snúa við jöfnu'] },
        { clickRole: ['button', 'Vísbending'] },
      ],
    },
    // Puzzles 1 and 2 show the sum as it forms (Siggi, 2026-12-24): both cards chosen and
    // the second turned, which is the target, before any check.
    {
      name: 'Hluti 2 — samanlögð jafna fylgir spjöldunum',
      steps: [
        { clickRole: ['button', '2. Jöfnur lagðar saman'] },
        ...HESS_PUZZLE1_SOLVED.slice(0, 3),
        SETTLE,
      ],
    },
    // The third puzzle says that the sum now waits for the check, and shows none before it.
    {
      name: 'Hluti 2 — þriðja þraut',
      steps: [
        { clickRole: ['button', '2. Jöfnur lagðar saman'] },
        ...hessSkipPuzzles(2),
        { css: 'button[data-equation-select]' },
        SETTLE,
      ],
    },
    // A wrong check: the verdict names the first difference, and Sleppa joins the row.
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [
        { clickRole: ['button', '2. Jöfnur lagðar saman'] },
        { css: 'button[data-equation-select]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Solved: the cards close, the target line is drawn and the row is Næsta alone.
    {
      name: 'Hluti 2 — leyst',
      steps: [{ clickRole: ['button', '2. Jöfnur lagðar saman'] }, ...HESS_PUZZLE1_SOLVED, SETTLE],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ clickRole: ['button', '3. ΔH úr myndunarvermi'] }],
    },
    {
      name: 'Hluti 3 — tafla og vísbending',
      steps: [
        ...HESS_LEVEL3_OPEN,
        { clickRole: ['button', 'Sýna töflu yfir myndunarvermi'] },
        { clickRole: ['button', 'Vísbending'] },
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        ...HESS_LEVEL3_OPEN,
        { fill: ['#hess-l3-answer', '5'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // The wrong sign twice: the answer, the slip, what was typed and the working.
    {
      name: 'Hluti 3 — svarið eftir aðra tilraun',
      steps: [
        ...HESS_LEVEL3_OPEN,
        { fill: ['#hess-l3-answer', '890,6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [...HESS_LEVEL1_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The first item has two options, so no second try: the way on is Næsta.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
        // The drawing and the equation stand above the question; a pick brings Athuga up.
        scrollsToAction: 1,
      },
    },
    {
      name: 'Hluti 1 — önnur tilraun',
      steps: [...HESS_LEVEL1_SECOND],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', '−286 kJ'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            WAIT_GUARD,
            { clickRole: ['radio', '−572 kJ'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se'],
        scrollsToAction: 1,
      },
    },
    {
      name: 'Hluti 2 — leikur',
      steps: [
        { clickRole: ['button', '2. Jöfnur lagðar saman'] },
        { css: 'button[data-equation-select]' },
      ],
      loop: {
        prompt: { text: 'Markmiðsjafna' },
        action: { role: 'button', name: 'Athuga' },
        // One card alone is never the target: a wrong check, which closes nothing.
        answer: [],
        verdict: { css: '.feedback-panel' },
        // The game's own way past a puzzle, offered after a wrong check.
        next: { role: 'button', name: 'Sleppa' },
        // The steps choose a card. In the first two puzzles that brings the cards and
        // the summed equation on screen together (2026-12-24), so the puzzle's title
        // is above the screen by then and the pinned target is what arrival holds.
        midItem: true,
        // The target and the running ΔH on screen together: the target pinned
        // at the top, the running ΔH in the pinned action bar (portrait only).
        // In the first two puzzles the summed equation follows the cards (2026-12-24)
        // and stands between the two, under the cards.
        together: [
          [
            { text: 'Markmiðsjafna' },
            { css: '[data-summed-equation]' },
            { css: '[data-pinned-bottom] > [aria-hidden="true"]' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
      },
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [...HESS_LEVEL3_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The wrong sign: the first verdict names it.
        answer: [{ fill: ['#hess-l3-answer', '890,6'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ text: 'Samtals hvarfefni' }, { css: '#hess-l3-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        scrollsToAction: 1,
        typed: true,
      },
    },
    {
      name: 'Varmatilraunin — vigtað og mælt',
      steps: [...VARMABEKKUR_OPEN, ...VARMABEKKUR_MEASURE, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The mass with the beaker still in it: wrong, and the longest hint.
        answer: [{ fill: [varmabekkurField(1), '212,05'] }, { fill: [varmabekkurField(2), '1'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-balance] svg' }, { css: varmabekkurField(2) }]],
      },
    },
    {
      name: 'Varmatilraunin — spá um hitastig',
      steps: [...VARMABEKKUR_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Varmatilraunin — lokahiti og ΔT',
      steps: [...VARMABEKKUR_TO_READINGS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The last reading, not the highest.
        answer: [{ fill: [varmabekkurField(1), '28,8'] }, { fill: [varmabekkurField(2), '7,3'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-readings]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Varmatilraunin — varmi í lausn og gleri',
      steps: [...VARMABEKKUR_TO_HEAT, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: [varmabekkurField(1), '3424'] },
          { fill: [varmabekkurField(2), '1'] },
          { fill: [varmabekkurField(3), '1'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Varmatilraunin — ΔH á hvert mól',
      steps: [...VARMABEKKUR_TO_ENTHALPY, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The size is right and the sign is missing.
        answer: [
          { fill: [varmabekkurField(1), '0,1025'] },
          { fill: [varmabekkurField(2), '40,7'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(2) }]],
      },
    },
    {
      name: 'Varmatilraunin — spá um opið bikarglas',
      steps: [...VARMABEKKUR_TO_OPEN_BEAKER, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Varmatilraunin — munur í prósentum',
      steps: [...VARMABEKKUR_TO_DIFFERENCE, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The ratio, not the percentage.
        answer: [{ fill: [varmabekkurField(1), '0,081'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Varmatilraunin — seinna saltið, Mæliblað og Úrvinnsla',
      steps: [
        ...VARMABEKKUR_TO_DIFFERENCE,
        ...varmabekkurAnswer(1),
        ...VARMABEKKUR_MEASURE,
        SETTLE,
      ],
    },
    {
      name: 'Tvær leiðir — hvarf 1 á Mæliblaðinu, ekkert mælt',
      steps: [...TVAER_LEIDIR_OPEN, SETTLE],
    },
    {
      name: 'Tvær leiðir — hvarf 2 vigtað',
      steps: [...TVAER_LEIDIR_OPEN, ...TVAER_LEIDIR_MEASURE, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The NaOH solution without the acid: wrong, and the longest hint.
        answer: [{ fill: [varmabekkurField(1), '103,70'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-balance] svg' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — spá um blöndun',
      steps: [...TVAER_LEIDIR_TO_MIXING, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Tvær leiðir — lokahiti og ΔT í hvarfi 2',
      steps: [...TVAER_LEIDIR_TO_READINGS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The last reading, not the highest.
        answer: [{ fill: [varmabekkurField(1), '27,9'] }, { fill: [varmabekkurField(2), '6,5'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-readings]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — varmi og ΔH í hvarfi 2',
      steps: [...TVAER_LEIDIR_TO_HEAT, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The solution alone, and the size of ΔH without its sign.
        answer: [{ fill: [varmabekkurField(1), '4845'] }, { fill: [varmabekkurField(2), '53,7'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — ΔH₃ samkvæmt lögmáli Hess',
      steps: [...TVAER_LEIDIR_TO_SUM, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The two values subtracted.
        answer: [{ fill: [varmabekkurField(1), '13,0'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        // The picture of the two routes prints the two values the answer is made of.
        together: [[{ css: '[data-route-diagram]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — hvarf 3 vigtað',
      steps: [...TVAER_LEIDIR_TO_DIRECT, ...TVAER_LEIDIR_MEASURE, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The diluted acid without the NaOH.
        answer: [{ fill: [varmabekkurField(1), '161,50'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-balance] svg' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — spá um hitabreytinguna',
      steps: [...TVAER_LEIDIR_TO_WARMING, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Tvær leiðir — lokahiti og ΔT í hvarfi 3',
      steps: [...TVAER_LEIDIR_TO_DIRECT_READINGS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The last reading, not the highest.
        answer: [{ fill: [varmabekkurField(1), '32,8'] }, { fill: [varmabekkurField(2), '11,2'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-readings]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — varmi og ΔH í hvarfi 3',
      steps: [...TVAER_LEIDIR_TO_DIRECT_HEAT, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Divided by the moles of acid, which is in excess.
        answer: [{ fill: [varmabekkurField(1), '9439'] }, { fill: [varmabekkurField(2), '-78,7'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(1) }]],
      },
    },
    {
      name: 'Tvær leiðir — munur á leiðunum í prósentum',
      steps: [...TVAER_LEIDIR_TO_COMPARE, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The ratio, not the percentage.
        answer: [{ fill: [varmabekkurField(1), '-0,024'] }],
        verdict: { css: '.feedback-panel' },
        // The last item of the bench.
        next: { role: 'button', name: 'Sjá niðurstöður' },
        typed: true,
        together: [[{ css: '[data-given]' }, { css: varmabekkurField(1) }]],
      },
    },
    // Added later, so they stand last: Firefox replays every fourth state of a game, counted
    // from the top, and a state put in among the others would hand it a different set.
    // An address opens one item alone, for a teacher who wants it on the board (Siggi,
    // 2026-12-24): no menu and no teaching page before it. Item 4 needs both rules, so its
    // tool is live before the check.
    {
      name: 'Hluti 1 — fjórða dæmið opnað með slóð',
      steps: [
        { query: '?stig=1&nr=4' },
        { wait: 300 },
        { clickRole: ['button', 'Snúa við'] },
        { clickRole: ['button', 'Margfalda með 2'] },
        SETTLE,
      ],
    },
    // The seventh puzzle, the first Born-Haber one, opened by its address: until 2026-12-24
    // it was reached by a wrong check and Sleppa six times.
    {
      name: 'Hluti 2 — sjöunda þrautin opnuð með slóð',
      steps: [{ query: '?stig=2&nr=7' }, { wait: 300 }],
    },
    // A puzzle opened alone is not the level's run: it ends Lokið and nothing is counted.
    {
      name: 'Hluti 2 — þraut opnuð með slóð, lokið',
      steps: [
        { query: '?stig=2&nr=1' },
        { wait: 300 },
        ...HESS_PUZZLE1_SOLVED,
        // Sjá niðurstöður ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/kinetics': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // Arrheniusarjafnan, a practice of its own since 2026-12-30: its teaching page, the first
    // question, and the first verdict for an answer left in J/mól.
    {
      name: 'Arrhenius — skilja',
      steps: [{ clickRole: ['button', 'Arrheniusarjafnan'] }, { wait: 300 }],
    },
    {
      name: 'Arrhenius — æfa',
      steps: [
        { clickRole: ['button', 'Arrheniusarjafnan'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[inputmode="decimal"]', '113000'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: 'input[inputmode="decimal"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Arrhenius — endurgjöf',
      steps: [
        { clickRole: ['button', 'Arrheniusarjafnan'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { fill: ['input[inputmode="decimal"]', '113000'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Heildað hraðalögmál (2026-11-15): its teaching page, the first question,
    // the first verdict for 80 % taken as what is left, and the answer after a second wrong try.
    {
      name: 'Heildun — skilja',
      steps: [{ clickRole: ['button', 'Heildað hraðalögmál'] }, { wait: 300 }],
    },
    {
      name: 'Heildun — æfa',
      steps: [
        { clickRole: ['button', 'Heildað hraðalögmál'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[inputmode="decimal"]', '24,3'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        // The answer stays for the second try. Athuga is not pressed at once: a press within
        // 400 ms of Reyna aftur is the second tap of a double tap.
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: 'input[inputmode="decimal"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Heildun — endurgjöf',
      steps: [
        { clickRole: ['button', 'Heildað hraðalögmál'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { fill: ['input[inputmode="decimal"]', '24,3'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Heildun — svarið eftir aðra tilraun',
      steps: [
        { clickRole: ['button', 'Heildað hraðalögmál'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { fill: ['input[inputmode="decimal"]', '24,3'] },
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Nærmynd, the particle view (2026-11-15): the two flasks at the start, at two
    // half-lives where they part, and the slider. Since 2026-12-23 it opens on one
    // prediction, how much is left after a second half-life, asked every time and never
    // counted; the scenes follow its Áfram.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — upphaf',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 300 }],
    },
    {
      name: 'Nærmynd — tveir helmingunartímar',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '3. Tveir helmingunartímar'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '5. Kannaðu sjálf/ur'] },
        { wait: 600 },
      ],
    },
    // Every level opens on a teaching page that ends in Byrja (2026-12-22).
    {
      name: 'Hluti 1 — kynning',
      steps: [
        {
          clickRole: ['button', '1. Áhrif á hvarfhraða'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [
        {
          clickRole: ['button', '1. Áhrif á hvarfhraða'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '1. Áhrif á hvarfhraða'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — kynning',
      steps: [
        {
          clickRole: ['button', '2. Hraðalögmál'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 2 — spurning',
      steps: [
        {
          clickRole: ['button', '2. Hraðalögmál'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '2. Hraðalögmál'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: 'button.w-12.h-12',
        },
        {
          css: 'div.space-y-4 > div:nth-child(2) button.w-12',
        },
        { clickRole: ['button', 'M⁻¹s⁻¹'] },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    // The orders stay as chosen for the second try, so checking again is a second wrong try:
    // the marks then carry the right values and the rate law is printed.
    {
      name: 'Hluti 2 — svarið eftir aðra tilraun',
      steps: [
        {
          clickRole: ['button', '2. Hraðalögmál'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: 'button.w-12.h-12',
        },
        {
          css: 'div.space-y-4 > div:nth-child(2) button.w-12',
        },
        { clickRole: ['button', 'M⁻¹s⁻¹'] },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          // The row after a check ignores a press within 400 ms of appearing.
          wait: 500,
        },
        {
          clickRole: ['button', 'Reyna aftur'],
        },
        {
          wait: 450,
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [
        {
          clickRole: ['button', '3. Hvarfgangur'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 3 — spurning',
      steps: [
        {
          clickRole: ['button', '3. Hvarfgangur'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '3. Hvarfgangur'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    // The shared result screen, reached by playing part 1's six items through.
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [
        { clickRole: ['button', '1. Áhrif á hvarfhraða'] },
        { clickRole: ['button', 'Byrja'] },
        ...Array.from({ length: 5 }, (): ScreenStep[] => [
          { css: '[role="radio"]' },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', 'Næsta'] },
          // Athuga ignores a press within 400 ms of Næsta, which stood where it stands.
          { wait: 450 },
        ]).flat(),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [
        {
          clickRole: ['button', '1. Áhrif á hvarfhraða'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]:nth-child(2)' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 2 — leikur',
      steps: [
        {
          clickRole: ['button', '2. Hraðalögmál'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { css: 'button.w-12.h-12' },
          { css: 'div.space-y-4 > div:nth-child(2) button.w-12' },
          { clickRole: ['button', 'M⁻¹s⁻¹'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data and the order buttons worked from it, on one screen.
        together: [[{ css: 'table' }, { text: 'Stig í [B]:' }]],
        // On the SE Athuga is about 90 px below the screen: the SE is the stretch target (§5).
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [
        {
          clickRole: ['button', '3. Hvarfgangur'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]:nth-child(2)' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The mechanism, the question, the options and Athuga, after one reading scroll past
        // the title and overall reaction (§3, multiple choice with a stimulus).
        together: [[{ text: 'Hvarfgangur:' }, { role: 'button', name: 'Athuga' }]],
        scrollsToAction: 1,
        // On the SE a second scroll is needed: the stretch target (§5).
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    // Hraðatilraunin (2026-12-23): the bench for the class lab Tilraun 2, Hraði efnahvarfa.
    // A pour is a lab action, held as paths; the seven graded items and the two predictions
    // are loops.
    {
      name: 'Hraðatilraunin — lína 1, ekkert mælt',
      steps: [...HRADA_OPEN, SETTLE],
    },
    {
      name: 'Hraðatilraunin — klukkan gengur í línu 1',
      steps: [...HRADA_OPEN, WAIT_GUARD, { css: '[data-lab-action]' }, { wait: 700 }],
    },
    {
      name: 'Hraðatilraunin — 1/t í línu 1',
      steps: [...HRADA_OPEN, ...hradaPour(138), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // One significant figure: wrong, and the longest hint.
        answer: [{ fill: [HRADA_FIELD, '0,007'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        // The time is on the clock and said again in the line above the field.
        together: [[{ css: '[data-run-status]' }, { css: HRADA_FIELD }]],
      },
    },
    {
      // No number in it: asked for again under the field, and no try is used.
      name: 'Hraðatilraunin — 1/t, svar sem er ekki tala',
      steps: [
        ...HRADA_OPEN,
        ...hradaPour(138),
        { fill: [HRADA_FIELD, '1/138'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hraðatilraunin — spá um tvöfaldan styrk S₂O₃²⁻',
      steps: [...HRADA_TO_FIRST_PREDICTION, SETTLE],
      loop: HRADA_PREDICTION,
    },
    {
      name: 'Hraðatilraunin — lína 3, ekkert mælt',
      steps: [...HRADA_TO_THIO, SETTLE],
    },
    {
      name: 'Hraðatilraunin — stig með tilliti til S₂O₃²⁻',
      steps: [...HRADA_TO_THIO, ...hradaPour(34), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Núllta stigs: wrong for S₂O₃²⁻.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The three lines are read while the order is chosen.
        together: [[{ css: '[data-line-table]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Hraðatilraunin — hvaða línur sýna áhrif H⁺',
      steps: [...HRADA_TO_ROWS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Lines 1, 2 and 3: the series for the other reactant.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-line-table]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Hraðatilraunin — spá um tvöfaldan styrk sýrunnar',
      steps: [...HRADA_TO_SECOND_PREDICTION, SETTLE],
      loop: HRADA_PREDICTION,
    },
    {
      name: 'Hraðatilraunin — stig með tilliti til H⁺',
      steps: [...HRADA_TO_ACID, ...hradaPour(66), SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Fyrsta stigs, the second option: here the first is the right one.
        answer: [{ css: '[role="radio"]:nth-of-type(2)' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-line-table]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Hraðatilraunin — hraðalögmálið',
      steps: [...HRADA_TO_LAW, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // First order in both: the law the coefficients would suggest.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-statements]' }, { css: '[role="radiogroup"]' }]],
      },
    },
    {
      name: 'Hraðatilraunin — hraðafastinn í línu 2',
      steps: [...HRADA_TO_CONSTANT, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Divided by both concentrations: wrong, and the longest hint.
        answer: [{ fill: [HRADA_FIELD, '0,282'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        together: [[{ css: '[data-line-table]' }, { css: HRADA_FIELD }]],
      },
    },
    {
      name: 'Hraðatilraunin — meðaltal k',
      steps: [...HRADA_TO_MEAN, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Two decimals where the Mæliblað has three.
        answer: [{ fill: [HRADA_FIELD, '0,15'] }],
        verdict: { css: '.feedback-panel' },
        // The last item of the bench.
        next: { role: 'button', name: 'Sjá niðurstöður' },
        typed: true,
        together: [[{ css: '[data-line-table]' }, { css: HRADA_FIELD }]],
      },
    },
    {
      name: 'Hraðatilraunin — niðurstaða',
      steps: [
        ...HRADA_TO_MEAN,
        { fill: [HRADA_FIELD, '1'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Question 4, whose catalyst demo waits for the answer. Last, for Firefox's sample.
    {
      name: 'Hluti 1 — spurning 4, hvatamyndin bíður',
      steps: [
        { clickRole: ['button', '1. Áhrif á hvarfhraða'] },
        { clickRole: ['button', 'Byrja'] },
        ...Array.from({ length: 3 }, (): ScreenStep[] => [
          { css: '[role="radio"]' },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', 'Næsta'] },
          { wait: 450 },
        ]).flat(),
      ],
    },
    // Orkurit með mörgum skrefum (2026-12-30): a curve with its question. Last, for Firefox's
    // sample. The curves chosen among are the last item.
    { name: 'Orkurit — skilja', steps: ORKURIT_OPEN },
    {
      name: 'Orkurit — æfa',
      steps: [...ORKURIT_OPEN, { clickRole: ['button', 'Byrja'] }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-orkurit]' }, { css: '[role="radiogroup"]' }]],
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      name: 'Orkurit — staðir á ferlinum',
      steps: [...orkuritItem(3), { css: '[role="checkbox"]' }, ...ORKURIT_CHECK],
    },
    {
      name: 'Orkurit — ΔH',
      steps: [...orkuritItem(6), { fill: ['[data-lab-field] input', '40'] }, ...ORKURIT_CHECK],
    },
    { name: 'Orkurit — ferlar til að velja úr', steps: orkuritItem(8) },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/lewis-structures': [
    {
      name: 'Valmynd',
      steps: [{ wait: 200 }],
    },
    {
      name: 'Hluti 1 — kennslusíða',
      steps: [{ clickRole: ['button', '1. Gildisrafeindir'] }],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [{ clickRole: ['button', '1. Gildisrafeindir'] }, { clickRole: ['button', 'Byrja'] }],
    },
    {
      name: 'Hluti 1 — vísbendingar opnaðar',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending 1/4'] },
        { clickRole: ['button', 'Vísbending 2/4'] },
      ],
    },
    {
      name: 'Hluti 1 — rangt svar, endurgjöf',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[type=number]', '99'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 1 — annað rangt svar, svarið prentað',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[type=number]', '99'] },
        { clickRole: ['button', 'Athuga'] },
        // Reyna aftur ignores a press within 400 ms of appearing, and Athuga one within
        // 400 ms of Reyna aftur, since the typed answer stays.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 1 — rétt svar, endurgjöf',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[type=number]', '4'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 1 — sameind með gildisrafeindum (H₂O)',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[type=number]', '4'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        // Athuga ignores a press within 400 ms of Næsta.
        { wait: 450 },
        { fill: ['input[type=number]', '7'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
      ],
    },
    {
      name: 'Hluti 2 — dæmi á undan (PCl₃)',
      steps: [{ clickRole: ['button', '2. Teikna Lewis-myndir'] }],
    },
    {
      name: 'Hluti 2 — leiðsögn, rangt svar',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { fill: ['input[type=number]', '5'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — leiðsögn, dreifing rafeinda',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { fill: ['input[type=number]', '26'] },
        { clickRole: ['button', 'Athuga'] },
        // Every button that appears where another stood ignores a press for 400 ms.
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { fill: ['input[type=number]', '3'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 700 },
        { clickRole: ['button', 'Áfram'] },
      ],
    },
    {
      name: 'Hluti 2 — leiðsögn, lokaskref',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { fill: ['input[type=number]', '26'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { fill: ['input[type=number]', '3'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 700 },
        { clickRole: ['button', 'Áfram'] },
        // PCl₃: three pairs on each Cl, nine on the counter the three share, and the last
        // pair on P.
        ...Array.from({ length: 9 }, (): ScreenStep => ({
          clickRole: ['button', 'Bæta ótengdu pari við Cl (ytri)'],
        })),
        { clickRole: ['button', 'Bæta ótengdu pari við P (miðatóm)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
        { clickRole: ['button', 'Áfram'] },
      ],
    },
    {
      name: 'Hluti 2 — teikniborð',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
      ],
    },
    {
      name: 'Hluti 2 — rangt teiknað, endurgjöf',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { css: 'svg g[role=button]' },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — of margar rafeindir',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { css: 'svg g[role=button]:nth-of-type(2)' },
      ],
    },
    {
      name: 'Hluti 2 — vísbendingar opnaðar',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
      ],
    },
    {
      name: 'Hluti 2 — lausnin opnuð',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        // Two wrong drawings bring up the way to the solution. A change to the drawing
        // takes the verdict away, so each check is of a new drawing.
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { clickRole: ['button', 'Athuga'] },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { clickRole: ['button', 'Athuga'] },
        { clickRole: ['button', 'Sýna lausn'] },
      ],
    },
    {
      name: 'Hluti 2 — rétt teiknað, Lewis-mynd',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
        { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 2 — rétt teiknað, þrívíddarlögun',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
        { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
        { clickRole: ['button', 'Athuga'] },
        { clickRole: ['button', 'Lögun í þrívídd'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 3 — dæmi á undan (CO₂)',
      steps: [{ clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] }],
    },
    {
      name: 'Hluti 3 — spurning, vísbending og rangt svar',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['radio', 'Gildisrafeindir + ótengdar − tengdar'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — annað rangt svar, svarið prentað',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir + ótengdar − tengdar'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        // Reyna aftur clears the choice, and Athuga ignores a press within 400 ms of it.
        { wait: 450 },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — formleg hleðsla atóms, niðurstaða',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + ½ × tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', '+1'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — samanburður Lewis-mynda (CO)',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + ½ × tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', '0'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', '+1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
      ],
    },
    {
      name: 'Hluti 3 — samanburður, niðurstaða',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + ½ × tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', '0'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', '+1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        // Two structures to choose between: one try, and the wrong one is told why.
        { clickRole: ['radio', 'C=O með tvítengi'] },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      name: 'Hluti 3 — niðurstöður',
      steps: LEWIS_L3_RESULT,
    },
    {
      name: 'Hluti 3 — ítarefnið, síða um vokmyndir (SO₂)',
      steps: LEWIS_L3_EXTRAS,
    },
    {
      name: 'Hluti 3 — ítarefnið, vokmyndir (NO₂⁻)',
      steps: [...LEWIS_L3_EXTRAS, { clickRole: ['button', 'Byrja'] }],
    },
    {
      name: 'Hluti 3 — ítarefnið, vokmyndirnar teiknaðar (NO₂⁻)',
      steps: [
        ...LEWIS_L3_EXTRAS,
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', '2 vokmyndir'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [{ clickRole: ['button', '1. Gildisrafeindir'] }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[type=number]', '99'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ text: 'Hversu margar gildisrafeindir' }, { css: 'input[type=number]' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — teikning',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // A right drawing of H₂O: the only way to a Næsta. Both bonds single,
        // two pairs on O.
        answer: [
          { css: 'svg g[role=button]:nth-of-type(1)' },
          { css: 'svg g[role=button]:nth-of-type(2)' },
          { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
          { clickRole: ['button', 'Bæta ótengdu pari við O (miðatóm)'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The board and its action on screen together: Athuga pinned to the
        // bottom of a portrait phone, beside the board on its side.
        together: [[{ css: 'svg[aria-label^="Teikniborð"]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        landscapeScrollsToAction: 1,
      },
    },
    {
      name: 'Hluti 2 — leiðsögn, leikur',
      steps: [{ clickRole: ['button', '2. Teikna Lewis-myndir'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[type=number]', '5'] }],
        verdict: { css: '.feedback-panel' },
        // A worked example is followed to its end, so a wrong step is tried again.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            // Past the 400 ms guard on what `next` brought up.
            { wait: 450 },
            { fill: ['input[type=number]', '26'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Áfram' },
        },
        together: [[{ text: 'Útreikningur' }, { css: 'input[type=number]' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Gildisrafeindir + ótengdar − tengdar'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Reyna aftur clears the choice, and Athuga ignores a press within 400 ms of it.
          steps: [
            { wait: 450 },
            { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + tengdar)'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    // Kanna (2026-12-23): three predictions on the book's bond lengths and bond energies and
    // on the bonds of the carbonate ion, before part 3 names resonance. Nothing is counted.
    {
      name: 'Kanna — tengilengd, spá',
      steps: [...LEWIS_KANNA_OPEN, { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — tengjaorka, spá',
      steps: [...lewisKannaPast(1), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — karbónatjónin, spá',
      steps: [...lewisKannaPast(2), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — tengilengd, það sem gerist',
      steps: [
        ...LEWIS_KANNA_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — karbónatjónin, það sem gerist',
      steps: [
        ...lewisKannaPast(2),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — lokið',
      steps: [...lewisKannaPast(3), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir Kanna (Lokið)',
      steps: [
        ...lewisKannaPast(3),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    // Besta myndin (2026-12-23): which of three Lewis formulas, every atom with its octet,
    // is preferred. The formal charges are drawn only with the last verdict.
    {
      name: 'Besta myndin — dæmi á undan (CO₂)',
      steps: [{ css: '[data-level-card="besta"]' }, { wait: 300 }],
    },
    { name: 'Tegundir tengja — kennslusíða', steps: [{ css: '[data-level-card="tegundir"]' }] },
    {
      name: 'Tegundir tengja — flokkun',
      steps: [...lewisPractice('tegundir'), SETTLE],
      loop: { ...EDALGOS_LOOP, answer: TEGUNDIR_SORT },
    },
    {
      name: 'Tegundir tengja — val',
      steps: [...lewisPractice('tegundir'), ...TEGUNDIR_SORT, ...NEXT_ITEM, SETTLE],
      loop: EDALGOS_LOOP,
    },
    { name: 'Grindarorka — kennslusíða', steps: [{ css: '[data-level-card="grindarorka"]' }] },
    {
      name: 'Grindarorka — val',
      steps: [...lewisPractice('grindarorka'), SETTLE],
      loop: EDALGOS_LOOP,
    },
    {
      name: 'Grindarorka — röð',
      steps: [
        ...lewisPractice('grindarorka'),
        ...Array.from({ length: 5 }, () => [EDALGOS_FIRST, ...NEXT_ITEM]).flat(),
        SETTLE,
      ],
    },
    {
      name: 'Besta myndin — þíósýanatjónin',
      steps: [...LEWIS_BESTA_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [lewisBestaPick('C=S=N')],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Reyna aftur clears the choice, so the second wrong formula is picked anew.
          steps: [
            WAIT_GUARD,
            lewisBestaPick('C=N=S'),
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[role="radiogroup"]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Besta myndin — rangt svar, fyrsta tilraun',
      steps: [
        ...LEWIS_BESTA_OPEN,
        lewisBestaPick('C=S=N'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Besta myndin — hleðslurnar eftir aðra tilraun',
      steps: [
        ...LEWIS_BESTA_OPEN,
        lewisBestaPick('C=S=N'),
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        lewisBestaPick('C=N=S'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Besta myndin — rétt í fyrstu tilraun',
      steps: [
        ...LEWIS_BESTA_OPEN,
        lewisBestaPick('N=C=S'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // The shared result screen: four species, the first formula of each, passed with Næsta.
    {
      name: 'Besta myndin — niðurstaða',
      steps: [
        ...LEWIS_BESTA_OPEN,
        ...Array.from({ length: 4 }, (_, i): ScreenStep[] => [
          { css: '[role="radio"]' },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', i === 3 ? 'Sjá niðurstöður' : 'Næsta'] },
          WAIT_GUARD,
        ]).flat(),
        { wait: 300 },
      ],
    },
    // Added later, so they stand last: Firefox replays every fourth state of a game, counted
    // from the top, and a state put in among the others would hand it a different set.
    {
      // After two wrong drawings: `Sýna lausn`, and under it that the molecule will then
      // not count.
      name: 'Hluti 2 — lausnin í boði',
      steps: [
        { clickRole: ['button', '2. Teikna Lewis-myndir'] },
        { clickRole: ['button', 'Sleppa dæminu'] },
        { css: 'svg g[role=button]:nth-of-type(1)' },
        { clickRole: ['button', 'Athuga'] },
        { css: 'svg g[role=button]:nth-of-type(2)' },
        { clickRole: ['button', 'Athuga'] },
      ],
    },
    {
      // The fourth hint is the worked solution: its button says, under the tier's name, that
      // the answer will then not count (Siggi, 2026-12-24).
      name: 'Hluti 1 — síðasta vísbendingin segir hvað hún kostar',
      steps: [
        { clickRole: ['button', '1. Gildisrafeindir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending 1/4'] },
        { clickRole: ['button', 'Vísbending 2/4'] },
        { clickRole: ['button', 'Vísbending 3/4'] },
      ],
    },
    {
      // Question 2's hint writes the formula out with the numbers in. Its button says
      // `Sýna útreikninginn` and that the answer will then not count.
      name: 'Hluti 3 — vísbending sem kostar svarið (spurning 2)',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + ½ × tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
      ],
    },
    {
      name: 'Hluti 3 — útreikningurinn sýndur (spurning 2)',
      steps: [
        { clickRole: ['button', '3. Formleg hleðsla og vokmyndir'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Gildisrafeindir − (ótengdar + ½ × tengdar)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['button', 'Sýna útreikninginn'] },
      ],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/vsepr-geometry': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // The Year 3 list opens this second-year game with `?ar=3` (2026-12-29): the menu then carries
    // one more line, which names the sections EFNA3LÍ05 uses.
    {
      name: 'Valmynd — opnuð af lista 3. árs',
      steps: [{ query: '?ar=3' }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — könnun',
      steps: [{ clickRole: ['button', '1. VSEPR-kenning'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — valin lögun',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { css: '[role="radio"]:has-text("Áttflötungur")' },
        { wait: 500 },
      ],
    },
    {
      // Water's regions have spread and its lone pairs have pressed the bonds together.
      name: 'Hluti 1 — svæðin hrinda hvert öðru frá sér',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { css: '[role="radio"]:has-text("H₂O")' },
        { clickRole: ['button', 'Spila'] },
        { wait: 5200 },
      ],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — spurning með vísbendingu',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      // The first question is CO₂'s shape; the options are shuffled, so each is named.
      name: 'Hluti 1 — rangt svar, endurgjöf',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — annað rangt svar, svarið prentað',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        // Reyna aftur ignores a press within 400 ms of appearing, and Athuga one within
        // 400 ms of Reyna aftur.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['radio', 'Ferflötungur'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — rétt svar, endurgjöf',
      steps: [
        { clickRole: ['button', '1. VSEPR-kenning'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['radio', 'Línuleg'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [{ clickRole: ['button', '1. VSEPR-kenning'] }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Bogin'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Reyna aftur clears the choice, and Athuga ignores a press within 400 ms of it.
          steps: [
            { wait: 450 },
            { clickRole: ['radio', 'Ferflötungur'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — telja svæði rafeindaþéttleika',
      steps: [{ clickRole: ['button', '2. Spá fyrir um lögun'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 2 — vísbending',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — talning sem ekki verður lesin',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2.5'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — röng talning',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '5'] },
        { fill: ['#count-lone', '0'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — röng talning tvisvar, svarið prentað',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '5'] },
        { fill: ['#count-lone', '0'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        // Athuga ignores a press within 400 ms of Reyna aftur, since the numbers stay.
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — velja lögun',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — röng lögun',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        // The next step's Athuga stands where Næsta was and ignores a press within 400 ms.
        { wait: 450 },
        { clickRole: ['radio', 'Ferflötungur'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — lögun opinberuð',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 800 },
      ],
    },
    {
      // The first hint open, and beside Athuga the button of the second, which states the
      // angle: `Sýna svarið`, and that the answer will then not count.
      name: 'Hluti 2 — tengihorn, fyrri vísbendingin',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — rangt tengihorn',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#vsepr-angle', '50'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 2 — rétt tengihorn, hornið á teikningunni',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#vsepr-angle', '104,5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 2 — útskýring og dæmi um hana',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#vsepr-angle', '104,5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { fill: ['#vsepr-explanation', 'Ótengdu pörin tvö ýta tengjunum saman.'] },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
    },
    // The box may be left empty (Siggi, 2026-12-24): the line under the question says so, and
    // `Áfram` opens the example with no empty box beside it.
    {
      name: 'Hluti 2 — útskýringin má vera auð',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#vsepr-angle', '104,5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — útskýringu sleppt, dæmið sýnt',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#vsepr-angle', '104,5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — leikur, talning',
      steps: [{ clickRole: ['button', '2. Spá fyrir um lögun'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // H₂O has two lone pairs: one is wrong.
        answer: [{ fill: ['#count-bonding', '2'] }, { fill: ['#count-lone', '1'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the step.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Athuga ignores a press within 400 ms of Reyna aftur, since the numbers stay.
          steps: [
            { wait: 450 },
            { fill: ['#count-lone', '2'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: '#count-lone' }]],
      },
    },
    {
      name: 'Hluti 2 — leikur, lögun',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Ferflötungur'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The right shape draws the molecule above the step: the page shows it from its
          // top, and Næsta is under the verdict.
          steps: [
            { wait: 450 },
            { clickRole: ['radio', 'Bogin'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — leikur, tengihorn',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The tetrahedron's angle: wrong for water, whose lone pairs close it.
        answer: [{ fill: ['#vsepr-angle', '109,5'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The typed angle stays for the second try. Næsta after a right angle opens the
          // written explanation, which is the swap.
          steps: [
            { wait: 450 },
            { fill: ['#vsepr-angle', '104,5'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: '#vsepr-angle' }]],
      },
    },
    // Part 3 in EFNA2EH05 (2026-12-31): six questions on skautun, then the result, then the ten
    // on svigrúmablöndun and σ- and π-tengi as Ítarefni.
    {
      name: 'Hluti 3 — skautun útskýrð',
      steps: [{ clickRole: ['button', '3. Svigrúmablöndun og skautun'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — vatn, spurning um skautun',
      steps: [...VSEPR_PART3_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]:has(span:text-is("Óskautuð"))' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { wait: 450 },
            { css: '[role="radio"]:has(span:text-is("Skautuð"))' },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — niðurstöður',
      steps: [...VSEPR_PART3_RESULT, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — ítarefnið, síða um svigrúmablöndun og σ- og π-tengi',
      steps: [...VSEPR_PART3_EXTRAS, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — ítarefnið, spurning um svigrúmablöndun',
      steps: [
        ...VSEPR_PART3_EXTRAS,
        { wait: 450 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    // The same part as the Year 3 list opens it: sixteen questions, none marked.
    {
      name: 'Hluti 3 í EFNA3LÍ05 — svigrúmablöndun, σ- og π-tengi og skautun útskýrð',
      steps: [
        { query: '?ar=3' },
        { clickRole: ['button', '3. Svigrúmablöndun og skautun'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — sex svigrúm blandast',
      steps: [
        { query: '?ar=3' },
        { clickRole: ['button', '3. Svigrúmablöndun og skautun'] },
        { clickRole: ['button', '6'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — spurning',
      steps: [...VSEPR_PART3_YEAR3],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — spurning með vísbendingu',
      steps: [...VSEPR_PART3_YEAR3, { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    {
      // The first question is carbon's hybridization in CH₄. The options are shuffled and
      // three of them start alike, so each is found by its whole text.
      name: 'Hluti 3 í EFNA3LÍ05 — rangt svar, endurgjöf',
      steps: [
        ...VSEPR_PART3_YEAR3,
        { css: '[role="radio"]:has(span:text-is("sp²"))' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — annað rangt svar, svarið og svigrúmablöndunarrit',
      steps: [
        ...VSEPR_PART3_YEAR3,
        { css: '[role="radio"]:has(span:text-is("sp²"))' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { css: '[role="radio"]:has(span:text-is("sp"))' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — rétt svar og svigrúmablöndunarrit',
      steps: [
        ...VSEPR_PART3_YEAR3,
        { css: '[role="radio"]:has(span:text-is("sp³"))' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 í EFNA3LÍ05 — leikur',
      steps: [...VSEPR_PART3_YEAR3],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]:has(span:text-is("sp²"))' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The right answer brings the orbital diagram and the idea behind the question,
          // under the action row: Næsta stays with the verdict.
          steps: [
            { wait: 450 },
            { css: '[role="radio"]:has(span:text-is("sp³"))' },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    // The fifth question asks whether water is skautuð: its bond moments are drawn and added in
    // the molecule's shape with the last verdict.
    {
      name: 'Hluti 3 í EFNA3LÍ05 — vatn skautað, tvískautsvægi tengjanna lögð saman',
      steps: [
        ...VSEPR_PART3_YEAR3,
        ...Array.from({ length: 4 }, () => VSEPR_PART3_PASS).flat(),
        { css: '[role="radio"]:has(span:text-is("Skautuð"))' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Kanna (2026-12-23): three predictions before part 1, on the angle in methane, the
    // angle in water and which of koldíoxíð and vatn turns in a field. Nothing is counted.
    {
      name: 'Kanna — metan, spá',
      steps: [...VSEPR_KANNA_OPEN, { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — vatn, spá',
      steps: [...vseprKannaPast(1), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — rafsvið, spá',
      steps: [...vseprKannaPast(2), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — metan, það sem gerist',
      steps: [
        ...VSEPR_KANNA_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — vatn, það sem gerist',
      steps: [
        ...vseprKannaPast(1),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — rafsvið, það sem gerist',
      steps: [
        ...vseprKannaPast(2),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — lokið',
      steps: [...vseprKannaPast(3), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir Kanna (Lokið)',
      steps: [
        ...vseprKannaPast(3),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    // Skautuð eða óskautuð? (2026-12-23): eight molecules, where the bond moments are added in
    // the shape. The arrows and their sum are drawn only with the last verdict.
    {
      name: 'Skautuð eða óskautuð? — dæmi á undan (CO₂ og H₂O)',
      steps: [{ css: '[data-level-card="skautun"]' }, { wait: 300 }],
    },
    {
      name: 'Skautuð eða óskautuð? — vetnisflúoríð',
      steps: [...SKAUTUN_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [skautunPick(SKAUTUN_AT_H)],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Reyna aftur clears the choice, so the second wrong answer is picked anew.
          steps: [
            WAIT_GUARD,
            skautunPick(SKAUTUN_ONE_BOND),
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-skautun-view]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Skautuð eða óskautuð? — rangt svar, fyrsta tilraun',
      steps: [
        ...SKAUTUN_OPEN,
        skautunPick(SKAUTUN_AT_H),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Skautuð eða óskautuð? — örin eftir aðra tilraun',
      steps: [
        ...SKAUTUN_OPEN,
        skautunPick(SKAUTUN_AT_H),
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        skautunPick(SKAUTUN_ONE_BOND),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Skautuð eða óskautuð? — rétt í fyrstu tilraun',
      steps: [
        ...SKAUTUN_OPEN,
        skautunPick(SKAUTUN_AT_F),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Klórmetan, the sixth: a ferflötungur with two kinds of bond, the tallest drawing with
    // its arrows and their sum. A right answer is the last verdict, so the arrows come with it.
    {
      name: 'Skautuð eða óskautuð? — klórmetan, örvar og summa',
      steps: [...skautunPast(5)],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [skautunPick(SKAUTUN_AT_CL)],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-skautun-view]' }, { role: 'button', name: 'Athuga' }]],
      },
    },
    // The last and largest shape, wrong twice: the answer in words, the six arrows and Sjá
    // niðurstöður in place of Næsta.
    {
      name: 'Skautuð eða óskautuð? — brennisteinshexaflúoríð',
      steps: [...skautunPast(7)],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [skautunPick(SKAUTUN_AT_SIX_F)],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            WAIT_GUARD,
            { css: '[role="radio"]' },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Sjá niðurstöður' },
        },
      },
    },
    {
      name: 'Skautuð eða óskautuð? — óskautuð sameind, örvarnar enda þar sem þær byrja',
      steps: [
        ...skautunPast(2),
        skautunPick(SKAUTUN_CANCEL),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Skautuð eða óskautuð? — niðurstaða',
      steps: [...skautunPast(8), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir æfinguna (N af 8 rétt)',
      steps: [...skautunPast(8), { clickRole: ['button', 'Til baka í valmynd'] }, { wait: 300 }],
    },
    // Added later, so they stand last: Firefox replays every fourth state of a game, counted
    // from the top, and a state put in among the others would hand it a different set.
    {
      name: 'Hluti 2 — tengihorn, báðar vísbendingar',
      steps: [
        { clickRole: ['button', '2. Spá fyrir um lögun'] },
        { fill: ['#count-bonding', '2'] },
        { fill: ['#count-lone', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Bogin'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { clickRole: ['button', 'Vísbending'] },
        // The second hint states the angle: its button says so, and what that costs.
        { clickRole: ['button', 'Sýna svarið'] },
        { wait: 300 },
      ],
    },
    {
      name: 'σ- og π-tengi — spá um própen',
      steps: [...BONDS_CARD, { wait: 300 }],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'σ- og π-tengi — reglurnar tvær',
      steps: [...BONDS_RULES, { wait: 300 }],
    },
    {
      name: 'σ- og π-tengi — asetón merkt',
      steps: [...BONDS_OPEN],
      loop: bondsMarkLoop(0),
    },
    {
      name: 'σ- og π-tengi — asetón, vísbending og röng merking',
      steps: [
        ...BONDS_OPEN,
        { clickRole: ['button', 'Vísbending'] },
        ...bondsMark(0),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'σ- og π-tengi — asetón talið',
      steps: [...bondsToCount(0)],
      loop: bondsCountLoop(),
    },
    {
      name: 'σ- og π-tengi — asetón, vetnin teiknuð inn',
      steps: [
        ...bondsToCount(0),
        ...BONDS_COUNT,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
      ],
      loop: bondsCountLoop(),
    },
    {
      name: 'σ- og π-tengi — límónen merkt',
      steps: [...bondsToMark(4)],
      loop: bondsMarkLoop(4),
    },
    {
      name: 'σ- og π-tengi — límónen talið',
      steps: [...bondsToCount(4)],
      loop: bondsCountLoop(),
    },
    {
      name: 'σ- og π-tengi — parasetamól talið',
      steps: [...bondsToCount(5)],
      loop: bondsCountLoop('Sjá niðurstöður'),
    },
    {
      name: 'σ- og π-tengi — niðurstaða',
      steps: [...bondsToCount(5), ...BONDS_COUNT, ...bondsLeave('Sjá niðurstöður')],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/intermolecular-forces': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // Kanna (2026-12-23): five predictions on the boiling points of the hydrides, of etanól
    // beside dímetýleter, and on how strong a vetnistengi is. Nothing is counted. The second
    // and third carry a graph in the question and fit the two phones the loop must fit.
    {
      name: 'Kanna — flokkur 14, spá',
      steps: [...IMF_KANNA_OPEN, { wait: 300 }],
      loop: IMF_PICTURE_PREDICTION,
    },
    {
      name: 'Kanna — vatn, spá',
      steps: [...imfKannaPast(1), { wait: 300 }],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — ammóníak og vetnisflúoríð, spá',
      steps: [...imfKannaPast(2), { wait: 300 }],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — etanól og dímetýleter, spá',
      steps: [...imfKannaPast(3), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — styrkur vetnistengis, spá',
      steps: [...imfKannaPast(4), { wait: 300 }],
      loop: LEWIS_KANNA_PREDICTION,
    },
    ...[
      'flokkur 14',
      'vatn',
      'ammóníak og vetnisflúoríð',
      'etanól og dímetýleter',
      'styrkur vetnistengis',
    ].map((name, i): GameScreen => ({
      name: `Kanna — ${name}, það sem gerist`,
      steps: [
        ...imfKannaPast(i),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    })),
    {
      name: 'Kanna — lokið',
      steps: [...imfKannaPast(5), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir Kanna (Lokið)',
      steps: [
        ...imfKannaPast(5),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    // Nærmynd, the particle view (2026-11-15): water's vapour, the alcohol series and
    // boiling water. Since 2026-12-23 it opens on one prediction, what is in the bubbles of
    // boiling water, asked every time and never counted; the scenes follow its Áfram.
    {
      name: 'Nærmynd — spá um bólurnar',
      steps: [...IMF_NAERMYND_OPEN, { wait: 300 }],
      loop: IMF_NAERMYND_PREDICTION,
    },
    {
      name: 'Nærmynd — bólurnar, það sem gerist',
      steps: [
        ...IMF_NAERMYND_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Nærmynd — vatn',
      steps: [...IMF_NAERMYND_SCENES, { wait: 300 }],
    },
    {
      name: 'Nærmynd — alkóhólaröðin',
      steps: [
        ...IMF_NAERMYND_SCENES,
        { wait: 300 },
        { clickRole: ['button', '3. Alkóhólaröðin'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — vatn sýður',
      steps: [
        ...IMF_NAERMYND_SCENES,
        { wait: 300 },
        { clickRole: ['button', '4. Vatn sýður'] },
        { wait: 600 },
      ],
    },
    // Leysni (2026-12-22): six predictions, "líkt leysist í líku". Never counted.
    {
      name: 'Leysni — spá',
      steps: [{ css: '[data-level-card="leysni"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        answer: [{ clickRole: ['radio', 'Nei, leysist ekki'] }],
        verdict: { text: 'Spáin stóðst ekki' },
        next: { role: 'button', name: 'Áfram' },
        signature: { css: '[data-prediction-question]' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Leysni — spáin stóðst',
      steps: [
        { css: '[data-level-card="leysni"]' },
        { clickRole: ['radio', 'Já, leysist'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      // The second beaker: oil on water, a layer that does not mix.
      name: 'Leysni — olía í vatni',
      steps: [
        { css: '[data-level-card="leysni"]' },
        { clickRole: ['radio', 'Já, leysist'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        // Áfram ignores a press within 400 ms of appearing (the double-tap guard).
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['radio', 'Já, leysist'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Leysni — lokið',
      steps: [
        { css: '[data-level-card="leysni"]' },
        ...Array.from({ length: 6 }, (): ScreenStep[] => [
          { clickRole: ['radio', 'Já, leysist'] },
          { clickRole: ['button', 'Sjá hvað gerist'] },
          { wait: 450 },
          { clickRole: ['button', 'Áfram'] },
        ]).flat(),
        { wait: 300 },
      ],
    },
    // Part 1: which forces act in a molecule. Tick boxes, a second try, then the answer.
    {
      name: 'Hluti 1 — kynning',
      steps: [{ css: '[data-level-card="1"]' }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [{ css: '[data-level-card="1"]' }, { clickRole: ['button', 'Byrja'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — spurning með vísbendingu',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      // H₂O comes first, and London alone is wrong for it.
      name: 'Hluti 1 — rangt svar, endurgjöf',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['checkbox', 'London-kraftar'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The longest verdict: the answer, the explanation and the misconception note, with
      // the polarity badges and the dipole drawn.
      name: 'Hluti 1 — annað rangt svar, svarið prentað',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['checkbox', 'London-kraftar'] },
        { clickRole: ['button', 'Athuga'] },
        // Reyna aftur ignores a press within 400 ms of appearing, and Athuga one within
        // 400 ms of Reyna aftur. The tick stays.
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — rétt svar, endurgjöf',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['checkbox', 'London-kraftar'] },
        { clickRole: ['checkbox', 'Tvískauts-tvískauts kraftar'] },
        { clickRole: ['checkbox', 'Vetnistengi'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [{ css: '[data-level-card="1"]' }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { text: 'Hvaða millisameindakraftar eru til staðar' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['checkbox', 'London-kraftar'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The tick stays, and Athuga ignores a press within 400 ms of Reyna aftur.
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // Not the 548 px phone: the tallest molecules (CH₄, CCl₄, CHCl₃) with the question,
        // the three boxes and Athuga are more than it holds, and the page then shows the
        // question down to Athuga with the top of the drawing above the screen.
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    {
      // London alone on all ten: right for the three nonpolar molecules.
      name: 'Hluti 1 — niðurstaða',
      steps: [
        { css: '[data-level-card="1"]' },
        { clickRole: ['button', 'Byrja'] },
        ...Array.from({ length: 10 }, (_, i): ScreenStep[] => [
          // Athuga ignores a press within 400 ms of Næsta, and Næsta one within 400 ms of
          // appearing.
          { wait: 450 },
          { clickRole: ['checkbox', 'London-kraftar'] },
          { clickRole: ['button', 'Athuga'] },
          { wait: 450 },
          { clickRole: ['button', i < 9 ? 'Næsta' : 'Sjá niðurstöður'] },
        ]).flat(),
        { wait: 300 },
      ],
    },
    // Part 2: rank three compounds by a property. The pool is shuffled, so each compound is
    // tapped by name. The first problem is CH₄ < HCl < H₂O by boiling point.
    {
      name: 'Hluti 2 — röðun',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Vatn'] },
        { clickRole: ['button', 'Vetnisklóríð'] },
        { clickRole: ['button', 'Metan'] },
      ],
    },
    {
      name: 'Hluti 2 — vísbending',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — röng röðun, endurgjöf',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Vatn'] },
        { clickRole: ['button', 'Vetnisklóríð'] },
        { clickRole: ['button', 'Metan'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The answer, the explanation and the measured boiling points as bars.
      name: 'Hluti 2 — röng röðun tvisvar, svarið og suðumörkin',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Vatn'] },
        { clickRole: ['button', 'Vetnisklóríð'] },
        { clickRole: ['button', 'Metan'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        // The order stays, and Athuga ignores a press within 400 ms of Reyna aftur.
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — rétt röðun',
      steps: [
        { css: '[data-level-card="2"]' },
        { clickRole: ['button', 'Metan'] },
        { clickRole: ['button', 'Vetnisklóríð'] },
        { clickRole: ['button', 'Vatn'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — leikur',
      steps: [{ css: '[data-level-card="2"]' }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { clickRole: ['button', 'Vatn'] },
          { clickRole: ['button', 'Vetnisklóríð'] },
          { clickRole: ['button', 'Metan'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The first two problems ask in the same words, so the table of compounds tells them apart.
        signature: { css: 'table' },
        // Not the 548 px phone: four of the ten problems (a long formula, or four compounds)
        // leave Athuga under the screen there. Every problem fits 360 by 640.
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    // Part 3: one answer of four, shuffled, so each option is named. The first question is
    // ethanol against dimethyl ether.
    {
      name: 'Hluti 3 — spurning',
      steps: [{ css: '[data-level-card="3"]' }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — spurning með vísbendingu',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — rangt svar, endurgjöf',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['radio', 'Etanól er þyngra'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — annað rangt svar, svarið og dýpri skilningur',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['radio', 'Etanól er þyngra'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        // Reyna aftur clears the choice, and Athuga ignores a press within 400 ms of it.
        { wait: 450 },
        { clickRole: ['radio', 'Dímetýleter er ólínuleg sameind'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — rétt svar og dýpri skilningur',
      steps: [
        { css: '[data-level-card="3"]' },
        { clickRole: ['radio', 'Etanól hefur OH-hóp sem myndar vetnistengi'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [{ css: '[data-level-card="3"]' }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Etanól er þyngra'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { wait: 450 },
            { clickRole: ['radio', 'Dímetýleter er ólínuleg sameind'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        // Not the 548 px phone: the first and the fourth question, with their scenario and
        // four options, are taller than it, and the card then stays at its top.
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    // Fasabreytingar og fasarit (2026-11-15), a practice beside the levels: its teaching page
    // with the heating curve and the phase diagram, the first question, the slip for the
    // plateaus left out, and the answer with its working.
    {
      name: 'Fasar — kennsla',
      steps: [{ css: '[data-level-card="fasar"]' }, { wait: 300 }],
    },
    {
      name: 'Fasar — spurning',
      steps: [
        { css: '[data-level-card="fasar"]' },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Fasar — svar sem ekki verður lesið',
      steps: [
        { css: '[data-level-card="fasar"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', 'mikið'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Fasar — rangt svar, endurgjöf',
      steps: [
        { css: '[data-level-card="fasar"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', '65,7'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Fasar — annað rangt svar, svarið og útreikningurinn',
      steps: [
        { css: '[data-level-card="fasar"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', '65,7'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        // The number stays, and Athuga ignores a press within 400 ms of Reyna aftur.
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The second question is a choice of four, shuffled.
      name: 'Fasar — val, rangt svar',
      steps: [
        { css: '[data-level-card="fasar"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', '415'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { clickRole: ['radio', 'Hann eykur hreyfiorku sameindanna'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Fasar — leikur',
      steps: [{ css: '[data-level-card="fasar"]' }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[inputmode="decimal"]', '65,7'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: 'input[inputmode="decimal"]' }]],
      },
    },
    // Samþynningareiginleikar (2026-11-15): its teaching page, the first question, and the
    // slip for the vapour-pressure drop given as the pressure.
    {
      name: 'Samþynning — kennsla',
      steps: [{ css: '[data-level-card="lausnir"]' }, { wait: 300 }],
    },
    {
      name: 'Samþynning — spurning',
      steps: [
        { css: '[data-level-card="lausnir"]' },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Samþynning — rangt svar, endurgjöf',
      steps: [
        { css: '[data-level-card="lausnir"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', '0,036'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Samþynning — annað rangt svar, svarið og útreikningurinn',
      steps: [
        { css: '[data-level-card="lausnir"]' },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['input[inputmode="decimal"]', '0,036'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Samþynning — leikur',
      steps: [{ css: '[data-level-card="lausnir"]' }, { clickRole: ['button', 'Byrja'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[inputmode="decimal"]', '0,036'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: 'input[inputmode="decimal"]' }]],
      },
    },
    // Hvar verkar vetnistengið? (2026-12-23): eight pairs of molecules. The student marks the
    // two atoms a vetnistengi acts between, or that none forms. The bond is drawn only with
    // the last verdict.
    {
      name: 'Hvar verkar vetnistengið? — reglurnar á undan',
      steps: [{ css: '[data-level-card="vetnistengi"]' }, { wait: 300 }],
    },
    {
      name: 'Hvar verkar vetnistengið? — vatn og vatn',
      steps: [...VT_OPEN],
      loop: vtWrongTwice('a-o', 'a-h1'),
    },
    {
      name: 'Hvar verkar vetnistengið? — tvö atóm merkt',
      steps: [...VT_OPEN, vtAtom('a-h1'), vtAtom('b-o'), { wait: 300 }],
    },
    {
      name: 'Hvar verkar vetnistengið? — rangt svar, fyrsta tilraun',
      steps: [
        ...VT_OPEN,
        vtAtom('a-o'),
        vtAtom('a-h1'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hvar verkar vetnistengið? — tengið teiknað eftir aðra tilraun',
      steps: [
        ...VT_OPEN,
        vtAtom('a-o'),
        vtAtom('a-h1'),
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hvar verkar vetnistengið? — rétt í fyrstu tilraun, tengið teiknað',
      steps: [
        ...VT_OPEN,
        vtAtom('a-h1'),
        vtAtom('b-o'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Metan og vatn, the third: no hydrogen bond forms, and saying so is the right answer.
    {
      name: 'Hvar verkar vetnistengið? — metan og vatn, ekkert vetnistengi',
      steps: [...vtPast(2)],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [VT_NONE],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-pair-view]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    // Ammóníak og ammóníak, the fourth: the widest drawing, three rows of atoms.
    {
      name: 'Hvar verkar vetnistengið? — ammóníak og ammóníak',
      steps: [...vtPast(3)],
      loop: vtWrongTwice('a-h1', 'a-n'),
    },
    // Dímetýleter og vatn, the seventh: the molecules stand one over the other, and the
    // reason is the longest, since the bond can only lie one way.
    {
      name: 'Hvar verkar vetnistengið? — dímetýleter og vatn',
      steps: [...vtPast(6)],
      loop: vtWrongTwice('a-c1', 'a-o'),
    },
    {
      name: 'Hvar verkar vetnistengið? — ammóníak og vatn, síðasta parið',
      steps: [...vtPast(7)],
      loop: vtWrongTwice('a-h1', 'a-n', true),
    },
    {
      name: 'Hvar verkar vetnistengið? — niðurstaða',
      steps: [...vtPast(8), { wait: 300 }],
    },
    {
      name: 'Valmynd eftir æfinguna (N af 8 rétt)',
      steps: [...vtPast(8), { clickRole: ['button', 'Til baka í valmynd'] }, { wait: 300 }],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/organic-nomenclature': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // The Year 3 list opens this second-year game with `?ar=3` (2026-12-29): the menu then carries
    // one more line, which names the sections EFNA3LÍ05 uses.
    {
      name: 'Valmynd — opnuð af lista 3. árs',
      steps: [{ query: '?ar=3' }, { wait: 300 }],
    },
    // The game's own sections on the one interface (2026-12-23): each opens on its teaching
    // pages under the section's bar and ends on the shared result. A choice is cleared for
    // the second try; a name, built or typed, and a chain stay as they were left.
    {
      name: 'Hluti 1 — forskeyti',
      steps: [orgCard('level1'), SETTLE],
    },
    {
      name: 'Hluti 1 — viðskeyti',
      steps: [orgCard('level1'), ...ORG_PAGE, SETTLE],
    },
    // The chain to try things on: the line where the button will stand, then the button.
    {
      name: 'Hluti 1 — keðja til að prófa',
      steps: [...ORG_L1_CHAIN, SETTLE],
    },
    // The widest the chain gets: eight carbons, a double bond and a side group.
    {
      name: 'Hluti 1 — keðja, átta kolefni',
      steps: [
        ...ORG_L1_CHAIN,
        ...Array.from({ length: 4 }, (): ScreenStep => ({
          clickRole: ['button', 'Bæta við kolefni'],
        })),
        { clickRole: ['button', 'Tengið milli C1 og C2'] },
        { clickRole: ['button', 'Bæta við metýlhópi á C3'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [...ORG_L1_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [
        ...ORG_L1_OPEN,
        { clickRole: ['radio', '2 kolefni'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — svarið eftir aðra tilraun',
      steps: [
        ...ORG_L1_OPEN,
        { clickRole: ['radio', '2 kolefni'] },
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', '3 kolefni'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [...ORG_L1_OPEN, ...ORG_L1_PLAYED, SETTLE],
    },
    {
      name: 'Valmynd — framvinda',
      steps: [
        ...ORG_L1_OPEN,
        ...ORG_L1_PLAYED,
        // The result's buttons ignore a press within 400 ms of opening.
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — nafnareglur',
      steps: [orgCard('level2'), SETTLE],
    },
    {
      name: 'Hluti 2 — nafnasmiður',
      steps: [...ORG_L2_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // A wrong name, próp- + -en for etan: the verdict says which parts to look at again.
        answer: ORG_L2_WRONG_PARTS,
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        // The name stays as built. Athuga ignores a press within 400 ms of Reyna aftur.
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The molecule down to Athuga, which is not pinned, on screen together on arrival.
        together: [[{ css: '[data-item-start]' }, { role: 'button', name: 'Athuga' }]],
      },
    },
    // Not held at 375x548: that phone is too short for the molecule down to Athuga (509 to
    // 615 px), so a molecule opens there on the parts down to Athuga with the top of its card,
    // the question's heading, above the screen (37 to 67 px in the font the checks draw with).
    {
      name: 'Hluti 2 — nafnasmiður með hlutum í reitum',
      steps: [...ORG_L2_OPEN, ...ORG_L2_WRONG_PARTS, SETTLE],
    },
    {
      name: 'Hluti 2 — vísbending',
      steps: [...ORG_L2_OPEN, { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Hluti 2 — endurgjöf, nafnið sett saman',
      steps: [...ORG_L2_OPEN, ...ORG_L2_WRONG_PARTS, { clickRole: ['button', 'Athuga'] }, SETTLE],
    },
    // The name as built stays under both verdicts; the second one prints the name.
    {
      name: 'Hluti 2 — svarið eftir aðra tilraun',
      steps: [
        ...ORG_L2_OPEN,
        ...ORG_L2_WRONG_PARTS,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // The sixth molecule (bút-1-en) is the first whose name has a number: three places and
    // twelve parts, the fullest the name builder gets.
    {
      name: 'Hluti 2 — nafnasmiður með staðsetningartölu',
      steps: [
        ...ORG_L2_OPEN,
        ...orgL2Past(5),
        { clickRole: ['button', 'Setja nafnið saman úr hlutum'] },
        { css: '[data-drop-pool] [data-item-id="pos-2"]' },
        { css: '[data-zone-id="zone-position"]' },
        { css: '[data-drop-pool] [data-item-id="prefix-but"]' },
        { css: '[data-zone-id="zone-prefix"]' },
        { css: '[data-drop-pool] [data-item-id="suffix-en"]' },
        { css: '[data-zone-id="zone-suffix"]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — nafnið skrifað',
      steps: [...ORG_L2_OPEN, { clickRole: ['button', 'Skrifa nafnið í staðinn'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // A name of the right kind for the wrong molecule: the first verdict names the parts.
        answer: [{ fill: [ORG_NAME_FIELD, 'própen'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The formula being named sits close above the field.
        together: [[{ text: 'C₂H₆' }, { css: ORG_NAME_FIELD }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    // Text that is no name of this kind is asked for again and uses no try.
    {
      name: 'Hluti 2 — nafnið skrifað, ólæsilegt nafn',
      steps: [
        ...ORG_L2_OPEN,
        { clickRole: ['button', 'Skrifa nafnið í staðinn'] },
        { fill: [ORG_NAME_FIELD, 'x'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 2 — nafnið skrifað, endurgjöf',
      steps: [
        ...ORG_L2_OPEN,
        { clickRole: ['button', 'Skrifa nafnið í staðinn'] },
        { fill: [ORG_NAME_FIELD, 'própen'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // The thirteenth molecule (2-metýlprópan) is the first with a side group: its name is
    // typed, and the answer after two wrong tries is the level's longest verdict.
    {
      name: 'Hluti 2 — greinótt sameind',
      steps: [...ORG_L2_OPEN, ...orgL2Past(12), SETTLE],
    },
    {
      name: 'Hluti 2 — greinótt sameind, svarið eftir aðra tilraun',
      steps: [
        ...ORG_L2_OPEN,
        ...orgL2Past(12),
        { fill: [ORG_NAME_FIELD, 'bútan'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — virknihópar',
      steps: [orgCard('level3'), SETTLE],
    },
    {
      name: 'Hluti 3 — ester',
      steps: [orgCard('level3'), ...ORG_PAGE, SETTLE],
    },
    {
      name: 'Hluti 3 — spurning',
      steps: [...ORG_L3_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        ...ORG_L3_OPEN,
        { clickRole: ['radio', 'Ketón (C–CO–C)'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — svarið eftir aðra tilraun',
      steps: [
        ...ORG_L3_OPEN,
        { clickRole: ['radio', 'Ketón (C–CO–C)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', 'Aldehýð (–CHO)'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Part 3 counts its eleven taught questions. Eter, amín, amíð and cis and trans are
    // Ítarefni (Siggi, 2026-12-23): two pages and seven questions opened from the result.
    {
      name: 'Hluti 3 — niðurstaða og ítarefni í boði',
      steps: [...ORG_L3_OPEN, ...ORG_L3_PLAYED, SETTLE],
    },
    {
      name: 'Hluti 3 — ítarefni: eter, amín og amíð',
      steps: [...ORG_L3_EXTRAS, SETTLE],
    },
    {
      name: 'Hluti 3 — ítarefni: cis og trans',
      steps: [...ORG_L3_EXTRAS, ...ORG_PAGE, SETTLE],
    },
    {
      name: 'Hluti 3 — ítarefni: spurning',
      steps: [...ORG_L3_EXTRAS, ...ORG_PAGE, ...ORG_BEGIN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { role: 'button', name: 'Athuga' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    // Byggja sameindir, a card of its own since 2026-12-23: a name is given, the chain built.
    {
      name: 'Byggja sameindir — úr nafni í byggingu',
      steps: [orgCard('build'), SETTLE],
    },
    {
      name: 'Byggja sameindir — keðjan',
      steps: [...ORG_BUILD_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Four carbons, as the chain starts, for própan: wrong.
        answer: [],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        // The chain stays as built. Athuga ignores a press within 400 ms of Reyna aftur.
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '[data-chain]' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    // The widest the chain gets: eight carbons, a double and a triple bond.
    {
      name: 'Byggja sameindir — átta kolefni',
      steps: [
        ...ORG_BUILD_OPEN,
        ...Array.from({ length: 4 }, (): ScreenStep => ({
          clickRole: ['button', 'Bæta við kolefni'],
        })),
        { clickRole: ['button', 'Tengið milli C1 og C2'] },
        { clickRole: ['button', 'Tengið milli C7 og C8'] },
        { clickRole: ['button', 'Tengið milli C7 og C8'] },
        { clickRole: ['button', 'Vísbending'] },
        SETTLE,
      ],
    },
    {
      name: 'Byggja sameindir — endurgjöf',
      steps: [...ORG_BUILD_OPEN, { clickRole: ['button', 'Athuga'] }, SETTLE],
    },
    {
      name: 'Byggja sameindir — svarið eftir aðra tilraun',
      steps: [
        ...ORG_BUILD_OPEN,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Lengsta keðjan — spá um lengd keðjunnar',
      steps: [...KEDJA_OPEN, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Lengsta keðjan — spá um nafnið',
      steps: [...KEDJA_OPEN, ...KEDJA_PREDICT, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      // The chain must be right before the numbering opens, so a wrong chain has
      // Reyna aftur and no Næsta.
      name: 'Lengsta keðjan — keðjan merkt',
      steps: [...KEDJA_TO_ITEM, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: KEDJA_STRAIGHT_ROW,
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        together: [[{ css: '[data-skeleton]' }, { role: 'button', name: 'Athuga' }]],
      },
    },
    {
      name: 'Lengsta keðjan — röng keðja reynd aftur',
      steps: [
        ...KEDJA_TO_ITEM,
        ...KEDJA_STRAIGHT_ROW,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        SETTLE,
      ],
    },
    {
      name: 'Lengsta keðjan — númerað frá enda',
      steps: [...KEDJA_TO_NUMBERING, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The lower end of the chain, which puts the branch on carbon 3.
        answer: [kedjaCarbon('2-1')],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        together: [[{ css: '[data-skeleton]' }, { role: 'button', name: 'Athuga' }]],
      },
    },
    {
      name: 'Lengsta keðjan — nafnið sett saman',
      steps: [...KEDJA_TO_NAME, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: KEDJA_WRONG_NAME,
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The numbered drawing, every row of chips and Athuga on one screen.
        together: [
          [
            { css: '[data-skeleton]' },
            { role: 'button', name: 'heptan' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
      },
    },
    {
      name: 'Lengsta keðjan — rangt nafn reynt aftur',
      steps: [
        ...KEDJA_TO_NAME,
        ...KEDJA_WRONG_NAME,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        SETTLE,
      ],
    },
    {
      name: 'Lengsta keðjan — rétt nafn',
      steps: [
        ...KEDJA_TO_NAME,
        { clickRole: ['button', '2'] },
        { clickRole: ['button', 'metýl'] },
        { clickRole: ['button', 'bútan'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Ólíkir hliðarhópar and Hringir (2026-12-23): the same three steps as Lengsta keðjan on
    // drawn molecules in a fixed order. Each practice opens on one prediction.
    {
      name: 'Ólíkir hliðarhópar — spá um nafnið',
      steps: [{ css: '[data-level-card="groups"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Ólíkir hliðarhópar — keðjan merkt',
      steps: [...nafnOpen('groups'), SETTLE],
      // Three carbons in a row: a chain, and far from the longest.
      loop: nafnRefused([0, 1, 2].map(nafnCarbon)),
    },
    {
      name: 'Ólíkir hliðarhópar — röng keðja reynd aftur',
      steps: [
        ...nafnOpen('groups'),
        ...[0, 1, 2].map(nafnCarbon),
        NAFN_CHECK,
        WAIT_GUARD,
        NAFN_REYNA_AFTUR,
        SETTLE,
      ],
    },
    {
      name: 'Ólíkir hliðarhópar — númerað frá enda',
      steps: [...nafnOpen('groups'), ...nafnToNumbering(NAFN_GROUPS[0])],
      // The other end, which gives the side groups higher numbers.
      loop: nafnRefused([nafnCarbon(9)]),
    },
    {
      name: 'Ólíkir hliðarhópar — nafnið sett saman',
      steps: [...nafnOpen('groups'), ...nafnToName(NAFN_GROUPS[0])],
      loop: nafnNameLoop(['4', 'metýl', '3', 'etýl', 'hept', 'an']),
    },
    {
      name: 'Ólíkir hliðarhópar — rangt nafn reynt aftur',
      steps: [
        ...nafnOpen('groups'),
        ...nafnToName(NAFN_GROUPS[0]),
        ...NAFN_GROUPS_UNORDERED,
        NAFN_CHECK,
        WAIT_GUARD,
        NAFN_REYNA_AFTUR,
        SETTLE,
      ],
    },
    {
      // The parts stay as picked for the second try, so a second Athuga prints the name.
      name: 'Ólíkir hliðarhópar — nafnið gefið eftir tvær tilraunir',
      steps: [
        ...nafnOpen('groups'),
        ...nafnToName(NAFN_GROUPS[0]),
        ...NAFN_GROUPS_UNORDERED,
        NAFN_CHECK,
        WAIT_GUARD,
        NAFN_REYNA_AFTUR,
        WAIT_GUARD,
        NAFN_CHECK,
        SETTLE,
      ],
    },
    {
      name: 'Ólíkir hliðarhópar — rétt nafn',
      steps: [
        ...nafnOpen('groups'),
        ...nafnToName(NAFN_GROUPS[0]),
        ...NAFN_GROUPS[0].chips.map(nafnChip),
        NAFN_CHECK,
        SETTLE,
      ],
    },
    {
      name: 'Ólíkir hliðarhópar — tveir eins hliðarhópar',
      steps: [
        ...nafnOpen('groups'),
        ...NAFN_GROUPS.slice(0, 3).flatMap(nafnPast),
        ...nafnToName(NAFN_GROUPS[3]),
      ],
      // One number for the two methyl groups.
      loop: nafnNameLoop(['4', 'etýl', '2', 'dímetýl', 'hex', 'an']),
    },
    {
      name: 'Ólíkir hliðarhópar — niðurstaða',
      steps: [...nafnOpen('groups'), ...NAFN_GROUPS.flatMap(nafnPast), SETTLE],
    },
    {
      name: 'Hringir — spá um nafnið',
      steps: [{ css: '[data-level-card="rings"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Hringir — hringurinn merktur',
      steps: [...nafnOpen('rings'), SETTLE],
      // The ring and its side group marked together.
      loop: nafnRefused([0, 1, 2, 3, 4, 5].map(nafnCarbon)),
    },
    {
      // One side group alone on a ring: no numbering step, and no number in the name.
      name: 'Hringir — nafn án tölu',
      steps: [...nafnOpen('rings'), ...nafnToName(NAFN_RINGS[0])],
      loop: nafnNameLoop(['1', 'metýl', 'hringpent', 'an']),
    },
    {
      name: 'Hringir — hringurinn númeraður',
      steps: [...nafnOpen('rings'), ...nafnPast(NAFN_RINGS[0]), ...nafnToNumbering(NAFN_RINGS[1])],
      // Carbon 2 on the side away from the second methyl group.
      loop: nafnRefused([1, 2].map(nafnCarbon)),
    },
    {
      name: 'Hringir — tveir ólíkir hópar á hring',
      steps: [
        ...nafnOpen('rings'),
        ...NAFN_RINGS.slice(0, 2).flatMap(nafnPast),
        ...nafnToName(NAFN_RINGS[2]),
      ],
      loop: nafnNameLoop(['3', 'etýl', '1', 'metýl', 'hringhex', 'an']),
    },
    {
      name: 'Hringir — keðjan lengri en hringurinn',
      steps: [...nafnOpen('rings'), ...NAFN_RINGS.slice(0, 5).flatMap(nafnPast), SETTLE],
      // The ring of four marked, where the chain of six gives the name.
      loop: nafnRefused([4, 5, 6, 7].map(nafnCarbon)),
    },
    {
      name: 'Hringir — niðurstaða',
      steps: [...nafnOpen('rings'), ...NAFN_RINGS.flatMap(nafnPast), SETTLE],
    },
    // Tvítengi og þrítengi and Bensen (2026-12-23): the same steps, with the tengi's number as
    // a part of the name and the bensen ring as a parent or a side group.
    {
      name: 'Tvítengi og þrítengi — spá um nafnið',
      steps: [{ css: '[data-level-card="bonds"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Tvítengi og þrítengi — keðjan merkt',
      steps: [...nafnOpen('bonds'), SETTLE],
      // Five carbons in a row that leave the tvítengi outside the chain.
      loop: nafnRefused([4, 3, 2, 5, 6].map(nafnCarbon)),
    },
    {
      name: 'Tvítengi og þrítengi — númerað frá enda',
      steps: [...nafnOpen('bonds'), ...nafnToNumbering(NAFN_BONDS[0])],
      // The end away from the tvítengi.
      loop: nafnRefused([nafnCarbon(4)]),
    },
    {
      name: 'Tvítengi og þrítengi — nafnið sett saman',
      steps: [...nafnOpen('bonds'), ...nafnToName(NAFN_BONDS[0])],
      // No number for the tvítengi.
      loop: nafnNameLoop(['3', 'etýl', 'pent', 'engin tala', 'en']),
    },
    {
      name: 'Tvítengi og þrítengi — rangt nafn reynt aftur',
      steps: [
        ...nafnOpen('bonds'),
        ...nafnToName(NAFN_BONDS[0]),
        ...['3', 'etýl', 'pent', 'engin tala', 'en'].map(nafnChip),
        NAFN_CHECK,
        WAIT_GUARD,
        NAFN_REYNA_AFTUR,
        SETTLE,
      ],
    },
    {
      name: 'Tvítengi og þrítengi — rétt nafn',
      steps: [
        ...nafnOpen('bonds'),
        ...nafnToName(NAFN_BONDS[0]),
        ...NAFN_BONDS[0].chips.map(nafnChip),
        NAFN_CHECK,
        SETTLE,
      ],
    },
    {
      name: 'Tvítengi og þrítengi — tvö tvítengi',
      steps: [
        ...nafnOpen('bonds'),
        ...NAFN_BONDS.slice(0, 3).flatMap(nafnPast),
        ...nafnToName(NAFN_BONDS[3]),
      ],
      // One number where the name needs two.
      loop: nafnNameLoop(['3', 'metýl', 'hexa', '1', 'díen']),
    },
    {
      name: 'Tvítengi og þrítengi — tvítengi og þrítengi í sömu keðju',
      steps: [
        ...nafnOpen('bonds'),
        ...NAFN_BONDS.slice(0, 4).flatMap(nafnPast),
        ...nafnToName(NAFN_BONDS[4]),
      ],
      // The tvítengi's number one too high.
      loop: nafnNameLoop(['hex', '2', 'en', '3', 'ýn']),
    },
    {
      name: 'Tvítengi og þrítengi — hringur með tvítengi númeraður',
      steps: [
        ...nafnOpen('bonds'),
        ...NAFN_BONDS.slice(0, 5).flatMap(nafnPast),
        ...nafnToNumbering(NAFN_BONDS[5]),
      ],
      // Carbon 1 at the side group: the tvítengi is then not between carbons 1 and 2.
      loop: nafnRefused([1, 2].map(nafnCarbon)),
    },
    {
      name: 'Tvítengi og þrítengi — niðurstaða',
      steps: [...nafnOpen('bonds'), ...NAFN_BONDS.flatMap(nafnPast), SETTLE],
    },
    {
      name: 'Bensen — spá um nafnið',
      steps: [{ css: '[data-level-card="benzene"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Bensen — hringurinn merktur',
      steps: [...nafnOpen('benzene'), SETTLE],
      // The ring and its side group marked together.
      loop: nafnRefused([0, 1, 2, 3, 4, 5, 6, 7].map(nafnCarbon)),
    },
    {
      // One side group alone on the ring: no numbering step. The ring named as a hring of six.
      name: 'Bensen — nafn hringsins',
      steps: [...nafnOpen('benzene'), ...nafnToName(NAFN_BENZENE[0])],
      loop: nafnNameLoop(['engin tala', 'etýl', 'hringhex']),
    },
    {
      name: 'Bensen — hringurinn númeraður',
      steps: [
        ...nafnOpen('benzene'),
        ...nafnPast(NAFN_BENZENE[0]),
        ...nafnToNumbering(NAFN_BENZENE[1]),
      ],
      // Carbon 2 beside carbon 1, away from the second methyl group.
      loop: nafnRefused([2, 3].map(nafnCarbon)),
    },
    {
      name: 'Bensen — tveir ólíkir hópar á hringnum',
      steps: [
        ...nafnOpen('benzene'),
        ...NAFN_BENZENE.slice(0, 2).flatMap(nafnPast),
        ...nafnToName(NAFN_BENZENE[2]),
      ],
      loop: nafnNameLoop(['3', 'metýl', '1', 'etýl', 'bensen']),
    },
    {
      name: 'Bensen — keðjan lengri en hringurinn',
      steps: [...nafnOpen('benzene'), ...NAFN_BENZENE.slice(0, 4).flatMap(nafnPast), SETTLE],
      // The ring of six marked, where the chain of seven gives the name.
      loop: nafnRefused([4, 5, 6, 7, 8, 9].map(nafnCarbon)),
    },
    {
      name: 'Bensen — hringurinn sem hliðarhópur',
      steps: [
        ...nafnOpen('benzene'),
        ...NAFN_BENZENE.slice(0, 4).flatMap(nafnPast),
        ...nafnToName(NAFN_BENZENE[4]),
      ],
      // The ring named as a hring of six carbons with single bonds.
      loop: nafnNameLoop(['4', 'hringhexýl', 'hept', 'an']),
    },
    {
      name: 'Bensen — niðurstaða',
      steps: [...nafnOpen('benzene'), ...NAFN_BENZENE.flatMap(nafnPast), SETTLE],
    },
    // Alkóhól, aldehýð og ketón and Karboxýlsýrur og esterar (2026-12-24): the five families
    // of the class booklet, on the same three steps. Oxygen is drawn as a letter.
    {
      name: 'Alkóhól, aldehýð og ketón — spá um nafnið',
      steps: [{ css: '[data-level-card="alcohols"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Alkóhól, aldehýð og ketón — keðjan merkt',
      steps: [...nafnOpen('alcohols'), SETTLE],
      // Three carbons with the OH-hópur on them, where the longest such chain has four.
      loop: nafnRefused([0, 1, 2].map(nafnCarbon)),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — númerað frá enda',
      steps: [...nafnOpen('alcohols'), ...nafnToNumbering(NAFN_ALCOHOLS[0])],
      // The end that gives the OH-hópur the higher number.
      loop: nafnRefused([nafnCarbon(0)]),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — endingin',
      steps: [...nafnOpen('alcohols'), ...nafnToName(NAFN_ALCOHOLS[0])],
      // An aldehýð's ending on an alkóhól: the hint is the whole rule, the tallest there is.
      loop: nafnNameLoop(['bút', 'an', '2', 'al']),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — tveir OH-hópar',
      steps: [
        ...nafnOpen('alcohols'),
        ...NAFN_ALCOHOLS.slice(0, 2).flatMap(nafnPast),
        ...nafnToName(NAFN_ALCOHOLS[2]),
      ],
      // Both numbers with the ending for one group.
      loop: nafnNameLoop(['bút', 'an', '1,2', 'ól']),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — aldehýð fær enga tölu',
      steps: [
        ...nafnOpen('alcohols'),
        ...NAFN_ALCOHOLS.slice(0, 3).flatMap(nafnPast),
        ...nafnToName(NAFN_ALCOHOLS[3]),
      ],
      loop: nafnNameLoop(['2', 'metýl', 'bút', 'an', '1', 'al']),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — hringur með C=O númeraður',
      steps: [
        ...nafnOpen('alcohols'),
        ...NAFN_ALCOHOLS.slice(0, 4).flatMap(nafnPast),
        ...nafnToNumbering(NAFN_ALCOHOLS[4]),
      ],
      // Carbon 1 at the side group, where the carbon of C=O is number 1.
      loop: nafnRefused([1, 2].map(nafnCarbon)),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — OH-hópur sem hliðarhópur',
      steps: [
        ...nafnOpen('alcohols'),
        ...NAFN_ALCOHOLS.slice(0, 5).flatMap(nafnPast),
        ...nafnToName(NAFN_ALCOHOLS[5]),
      ],
      // The two numbers the wrong way round. The card's last molecule leads to its result.
      loop: nafnNameLoop(['2', 'hýdroxý', 'pent', 'an', '4', 'on'], 'Sjá niðurstöður'),
    },
    {
      name: 'Alkóhól, aldehýð og ketón — niðurstaða',
      steps: [...nafnOpen('alcohols'), ...NAFN_ALCOHOLS.flatMap(nafnPast), SETTLE],
    },
    {
      name: 'Karboxýlsýrur og esterar — spá um nafnið',
      steps: [{ css: '[data-level-card="acids"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Karboxýlsýrur og esterar — keðjan merkt',
      steps: [...nafnOpen('acids'), SETTLE],
      // The chain without the carbon of COOH.
      loop: nafnRefused([0, 1, 2].map(nafnCarbon)),
    },
    {
      // The carbon of COOH is number 1 without being asked, so the name follows the chain.
      name: 'Karboxýlsýrur og esterar — nafn sýrunnar',
      steps: [...nafnOpen('acids'), ...nafnToName(NAFN_ACIDS[0])],
      // A number written where the name takes none.
      loop: nafnNameLoop(['bút', 'an', '1', 'sýra']),
    },
    {
      name: 'Karboxýlsýrur og esterar — keðja yfir súrefnið',
      steps: [...nafnOpen('acids'), ...NAFN_ACIDS.slice(0, 2).flatMap(nafnPast), SETTLE],
      // Every carbon of the ester marked as one chain.
      loop: nafnRefused([0, 1, 4, 5].map(nafnCarbon)),
    },
    {
      name: 'Karboxýlsýrur og esterar — hópurinn fremst í nafni esters',
      steps: [
        ...nafnOpen('acids'),
        ...NAFN_ACIDS.slice(0, 2).flatMap(nafnPast),
        ...nafnToName(NAFN_ACIDS[2]),
      ],
      loop: nafnNameLoop(['própýl', 'et', 'an', 'engin tala', 'at']),
    },
    {
      name: 'Karboxýlsýrur og esterar — C=O sem hliðarhópur',
      steps: [
        ...nafnOpen('acids'),
        ...NAFN_ACIDS.slice(0, 5).flatMap(nafnPast),
        ...nafnToName(NAFN_ACIDS[5]),
      ],
      // The side group named as an OH-hópur. The card's last molecule leads to its result.
      loop: nafnNameLoop(['4', 'hýdroxý', 'pent', 'an', 'engin tala', 'sýra'], 'Sjá niðurstöður'),
    },
    {
      name: 'Karboxýlsýrur og esterar — niðurstaða',
      steps: [...nafnOpen('acids'), ...NAFN_ACIDS.flatMap(nafnPast), SETTLE],
    },
    // The four sections for the third-year elective EFNA3LÍ05 (2026-12-28).
    {
      name: 'Halógenar og greinóttir hliðarhópar — spá um nafnið',
      steps: [{ css: '[data-level-card="halogens"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Halógenar og greinóttir hliðarhópar — keðjan merkt',
      steps: [...nafnOpen('halogens'), SETTLE],
      loop: nafnRefused([0, 1, 3].map(nafnCarbon)),
    },
    {
      name: 'Halógenar og greinóttir hliðarhópar — halógen í nafni',
      steps: [
        ...nafnOpen('halogens'),
        ...nafnPast(NAFN_HALOGENS[0]),
        ...nafnToName(NAFN_HALOGENS[1]),
      ],
      // Metýl first, where bróm comes before it in the alphabet.
      loop: nafnNameLoop(['4', 'metýl', '2', 'bróm', 'pent', 'an']),
    },
    {
      name: 'Halógenar og greinóttir hliðarhópar — spá um greinóttan hóp',
      steps: [...nafnOpen('halogens'), ...NAFN_HALOGENS.slice(0, 3).flatMap(nafnPast), SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Halógenar og greinóttir hliðarhópar — tert-bútýl á hring',
      steps: [
        ...nafnOpen('halogens'),
        ...NAFN_HALOGENS.slice(0, 3).flatMap(nafnPast),
        ...KEDJA_PREDICT,
        ...nafnPast(NAFN_HALOGENS[3]),
        ...nafnToName(NAFN_HALOGENS[4]),
      ],
      // The two groups in the wrong order: tert is left out of the alphabetical order.
      loop: nafnNameLoop(['4', 'klór', '1', 'tert-bútýl', 'hringhex', 'an']),
    },
    {
      name: 'Halógenar og greinóttir hliðarhópar — niðurstaða',
      steps: [{ css: '[data-level-card="halogens"]' }, ...nafnAll(NAFN_HALOGENS, [0, 3]), SETTLE],
    },
    {
      name: 'Eterar, amín og amíð — spá um nafnið',
      steps: [{ css: '[data-level-card="amines"]' }, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Eterar, amín og amíð — nafn eters',
      steps: [...nafnOpen('amines'), ...nafnToName(NAFN_AMINES[0])],
      loop: nafnNameLoop(['1', 'metýl', 'próp', 'an']),
    },
    {
      name: 'Eterar, amín og amíð — spá um amín',
      steps: [...nafnOpen('amines'), ...NAFN_AMINES.slice(0, 2).flatMap(nafnPast), SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Eterar, amín og amíð — hópur á nitrinu',
      steps: [
        { css: '[data-level-card="amines"]' },
        ...nafnAll(NAFN_AMINES.slice(0, 3), [0, 2]),
        ...nafnToName(NAFN_AMINES[3]),
      ],
      // The metýl group given a number of the chain, where it stands on nitur.
      loop: nafnNameLoop(['1', 'metýl', 'próp', 'an', '1', 'amín']),
    },
    {
      name: 'Eterar, amín og amíð — amíð með tvo hópa',
      steps: [
        { css: '[data-level-card="amines"]' },
        ...nafnAll(NAFN_AMINES.slice(0, 5), [0, 2, 4]),
        ...nafnToName(NAFN_AMINES[5]),
      ],
      // The card's last molecule leads to its result.
      loop: nafnNameLoop(['N,2', 'dímetýl', 'bút', 'an', 'engin tala', 'amíð'], 'Sjá niðurstöður'),
    },
    {
      name: 'Eterar, amín og amíð — niðurstaða',
      steps: [{ css: '[data-level-card="amines"]' }, ...nafnAll(NAFN_AMINES, [0, 2, 4]), SETTLE],
    },
    {
      name: 'Cis, trans, E og Z — spá um tvítengi',
      steps: [...FORMS_OPEN, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Cis, trans, E og Z — hver eiga sér tvær hverfur',
      steps: formsTo(0),
      loop: formsLoop([{ css: '[role="checkbox"]:has-text("2-metýlbút-2-en")' }]),
    },
    {
      name: 'Cis, trans, E og Z — teikning eftir nafni',
      steps: formsTo(1),
      // Hex-3-en for pent-2-en: the shape is right and the chain is not.
      loop: formsLoop([{ css: '[role="radio"]:has([aria-label*="Vinstra megin er CH₂CH₃"])' }]),
    },
    {
      name: 'Cis, trans, E og Z — spá um hring',
      steps: [...FORMS_OPEN, ...formsPast(0), ...formsPast(1), SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Cis, trans, E og Z — hringir með tvær hverfur',
      steps: formsTo(2),
      loop: formsLoop([{ css: '[role="checkbox"]:has-text("metýlhringhexan")' }]),
    },
    {
      name: 'Cis, trans, E og Z — hringur séður frá hlið',
      steps: formsTo(3),
      loop: formsLoop([{ css: '[role="radio"]:has([aria-label*="kolefni 2."])' }]),
    },
    {
      name: 'Cis, trans, E og Z — forgangur og bókstafur',
      steps: formsTo(4),
      loop: formsLoop(FORMS_PICKS),
    },
    {
      name: 'Cis, trans, E og Z — jafnir hópar við fyrsta atóm',
      steps: formsTo(7),
      loop: formsLoop(FORMS_PICKS),
    },
    {
      name: 'Cis, trans, E og Z — niðurstaða',
      steps: [
        ...FORMS_OPEN,
        ...Array.from({ length: 8 }, (_, index) => formsPast(index)).flat(),
        SETTLE,
      ],
    },
    {
      name: 'Frá nafni til byggingar — lestu nafnið aftan frá',
      steps: [{ css: '[data-level-card="structure"]' }, SETTLE],
    },
    {
      name: 'Frá nafni til byggingar — keðja með hliðarhópum',
      steps: structureTo(0),
      loop: structureLoop(STRUCTURE_WRONG),
    },
    {
      name: 'Frá nafni til byggingar — hringur',
      steps: structureTo(1),
      loop: structureLoop([{ clickRole: ['button', 'Hringur'] }, ...structurePut('CH₃', 1)]),
    },
    {
      name: 'Frá nafni til byggingar — tvítengi',
      steps: structureTo(2),
      loop: structureLoop(structurePut('C=C', 1)),
    },
    {
      name: 'Frá nafni til byggingar — síðasta nafnið',
      steps: structureTo(7),
      loop: structureLoop(STRUCTURE_WRONG, 'Sjá niðurstöður'),
    },
    {
      name: 'Frá nafni til byggingar — niðurstaða',
      steps: [...structureTo(7), ...STRUCTURE_WRONG, ...FORMS_NEXT, SETTLE],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/redox-reactions': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // Every section opens under its own bar and ends on the shared result (2026-12-22). A typed
    // answer stays in its field for the second try; a two-option question has no second try.
    // Kerspenna (2026-11-15): the first of its three teaching pages, the first question, a
    // reversed subtraction's first verdict, and the answer after the second.
    {
      name: 'Kerspenna — skilja',
      steps: [{ clickRole: ['button', 'Kerspenna'] }, { wait: 300 }],
    },
    {
      name: 'Kerspenna — æfa',
      steps: [...KERSPENNA_QUESTIONS, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[inputmode="decimal"]', '-0,59'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The two half-cells with their E° are what the answer is worked out from.
        together: [[{ css: '[data-item-start] + ul' }, { css: 'input[inputmode="decimal"]' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Kerspenna — endurgjöf',
      steps: [
        ...KERSPENNA_QUESTIONS,
        { fill: ['input[inputmode="decimal"]', '-0,59'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kerspenna — svarið eftir aðra tilraun',
      steps: [
        ...KERSPENNA_QUESTIONS,
        { fill: ['input[inputmode="decimal"]', '-0,59'] },
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // Málmatilraunin (2026-12-23): the bench for the class lab Tilraun 3, Oxunar-afoxunarhvörf
    // og spennuröð málma. The salt is picked on the opening page, a page to read. The three
    // acts at the mæliflaska are paths; the eleven graded items and the two predictions are
    // loops.
    {
      name: 'Málmatilraunin — saltið valið',
      steps: [{ css: '[data-level-card="malmabekkur"]' }, SETTLE, { css: '[data-salt="bacl2"]' }],
    },
    {
      name: 'Málmatilraunin — mólmassi',
      steps: [...MALMA_OPEN, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The crystal water left out: wrong, and the hint names the slip.
        answer: [{ fill: [malmaField(MALMA_MOLAR), '208,23'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // Athuga ignores a press within 400 ms of Reyna aftur, since the answer stays.
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        typed: true,
        // The atomic masses the sum is made of sit above the field.
        together: [[{ css: '[data-facts]' }, { css: malmaField(MALMA_MOLAR) }]],
      },
    },
    {
      // Too few decimals to mark: asked for again under the field, and no try is used. It is
      // the mass, since every rounding of this salt's molar mass is near enough to be right.
      name: 'Málmatilraunin — massi saltsins, of gróft námundað',
      steps: [
        ...MALMA_TO_GRAMS,
        { fill: [malmaField(MALMA_GRAMS), '2,4'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Málmatilraunin — mólmassi, svarið eftir aðra tilraun',
      steps: [
        ...MALMA_OPEN,
        { fill: [malmaField(MALMA_MOLAR), '208,23'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Málmatilraunin — massi saltsins',
      steps: [...MALMA_TO_GRAMS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The right digits with the comma one place off.
        answer: [{ fill: [malmaField(MALMA_GRAMS), '24,4'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        typed: true,
        together: [[{ css: '[data-facts]' }, { css: malmaField(MALMA_GRAMS) }]],
      },
    },
    {
      name: 'Málmatilraunin — mæliflaskan, ekkert vigtað',
      steps: [...MALMA_TO_FLASK, SETTLE],
    },
    {
      name: 'Málmatilraunin — saltið vigtað',
      steps: [...malmaActs(1), SETTLE],
    },
    {
      name: 'Málmatilraunin — saltið leyst upp',
      steps: [...malmaActs(2), SETTLE],
    },
    {
      name: 'Málmatilraunin — fyllt að strikinu',
      steps: [...malmaActs(3), SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — spá um magnesíum í saltlausnunum',
      steps: [...MALMA_TO_SALTS, SETTLE],
      loop: MALMA_PREDICTION,
    },
    {
      name: 'Málmatilraunin — spáin um saltlausnirnar sýnd',
      steps: [
        ...MALMA_TO_SALTS,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Málmatilraunin — glösin tvö og virkniröðin',
      steps: [...MALMA_TO_ROW, SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — efnajafnan í glasi 2',
      steps: [...MALMA_TO_EQUATION, SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — hvað oxast í glasi 2',
      steps: [...MALMA_TO_OXIDISED, SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — oxunartölur',
      steps: [...MALMA_TO_NUMBERS, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // 1 in every field: wrong in all four.
        answer: malmaNumbers(['1', '1', '1', '1']),
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        typed: true,
        // The equation the numbers are read from, and the last of the four fields.
        together: [[{ css: '[data-equation-line]' }, { css: malmaField(MALMA_NUMBERS[3]) }]],
      },
    },
    {
      name: 'Málmatilraunin — spá um málmana í saltsýru',
      steps: [...MALMA_TO_ACID, SETTLE],
      loop: MALMA_PREDICTION,
    },
    {
      name: 'Málmatilraunin — glösin þrjú og virkniröðin',
      steps: [...MALMA_TO_ACID_ROW, SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — efnajafnan í saltsýrunni',
      steps: [...MALMA_TO_ACID_EQUATION, SETTLE],
      // The first option is the right one here.
      loop: malmaChoice(2),
    },
    {
      name: 'Málmatilraunin — hvað oxast í saltsýrunni',
      steps: [...MALMA_TO_ACID_OXIDISED, SETTLE],
      loop: malmaChoice(),
    },
    {
      name: 'Málmatilraunin — járn og kopar í saltlausnum',
      steps: [...MALMA_TO_TRANSFER, SETTLE],
      // The last item of the bench.
      loop: malmaChoice(1, true),
    },
    {
      name: 'Málmatilraunin — niðurstaða',
      steps: [
        ...MALMA_TO_TRANSFER,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Nærmynd, the particle view (2026-11-15): its first scene, the electrons moving, the
    // meðjón struck through, and the slider. Since 2026-12-23 it opens on one prediction,
    // the colour of the solution once the reaction has run out, asked every time and never
    // counted; the scenes follow its Áfram.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — upphaf',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 300 }],
    },
    {
      name: 'Nærmynd — rafeindir flytjast',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        // Áfram ignores a press within 400 ms of a step opening.
        { wait: 500 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — meðjónin',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '3. Meðjónin'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 300 },
        { clickRole: ['button', '5. Kannaðu sjálf/ur'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Hluti 1 — kennsla',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
      ],
    },
    {
      name: 'Hluti 1 — reglurnar',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
      ],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['input[type="number"]', '99'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: 'input[type="number"]' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Hluti 1 — vísbending',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
      ],
    },
    {
      name: 'Hluti 1 — endurgjöf (rangt svar)',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['input[type="number"]', '99'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — svarið eftir aðra tilraun',
      steps: [
        {
          clickRole: ['button', '1. Oxunartölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['input[type="number"]', '99'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Reyna aftur'],
        },
        {
          wait: 450,
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 300,
        },
      ],
    },
    // The shared result screen, reached by answering part 1's ten questions wrong once each.
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [
        { clickRole: ['button', '1. Oxunartölur'] },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Byrja'] },
        ...Array.from({ length: 10 }, (_, i): ScreenStep[] => [
          { fill: ['input[type="number"]', '99'] },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', i === 9 ? 'Sjá niðurstöður' : 'Næsta'] },
          { wait: 450 },
        ]).flat(),
      ],
    },
    {
      name: 'Hluti 2 — kennsla',
      steps: [
        {
          clickRole: ['button', '2. Greina redox-hvörf'],
        },
      ],
    },
    {
      name: 'Hluti 2 — leikur',
      steps: [
        {
          clickRole: ['button', '2. Greina redox-hvörf'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Two options and no second try, so either pick leads to Næsta.
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '2. Greina redox-hvörf'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 300,
        },
      ],
    },
    // Kerspenna's cell and its half-reactions in acid stood under part 2's questions until
    // 2026-12-26.
    {
      name: 'Kerspenna — hálfhvörf í súrri lausn',
      steps: [
        { clickRole: ['button', 'Kerspenna'] },
        ...KERSPENNA_ONWARD,
        ...KERSPENNA_ONWARD,
        { wait: 300 },
      ],
    },
    {
      name: 'Kerspenna — galvaníker spilað',
      steps: [
        { clickRole: ['button', 'Kerspenna'] },
        { clickRole: ['button', 'Zn og Ag'] },
        { clickRole: ['button', 'Spila'] },
        // The electrons are on their way along the wire.
        { wait: 2800 },
      ],
    },
    {
      name: 'Hluti 3 — kennsla',
      steps: [
        {
          clickRole: ['button', '3. Stilla redox-jöfnur'],
        },
      ],
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [
        {
          clickRole: ['button', '3. Stilla redox-jöfnur'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#oxidized-input', 'Xx'] }, { fill: ['#reduced-input', 'Yy'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The line typed from is the reaction itself, the equation in the problem box.
        together: [[{ css: '[data-item-start] .font-mono' }, { css: '#reduced-input' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — endurgjöf (rangt svar)',
      steps: [
        {
          clickRole: ['button', '3. Stilla redox-jöfnur'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['#oxidized-input', 'Xx'],
        },
        {
          fill: ['#reduced-input', 'Yy'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 3 — skref 2 (rafeindir)',
      steps: [
        { clickRole: ['button', '3. Stilla redox-jöfnur'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#oxidized-input', 'Zn'] },
        { fill: ['#reduced-input', 'Cu'] },
        { clickRole: ['button', 'Athuga'] },
        // Næsta ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#ox-electrons-input', '9'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // The half-reaction whose electrons are counted, and the field.
        together: [[{ css: '[data-item-start] + .font-mono' }, { css: '#ox-electrons-input' }]],
        viewports: ['android', 'iphone', 'se'],
        typed: true,
      },
    },
    // The first problem answered right through its four steps: the balanced equation comes
    // under the last verdict.
    {
      name: 'Hluti 3 — stillt jafna',
      steps: [
        { clickRole: ['button', '3. Stilla redox-jöfnur'] },
        { clickRole: ['button', 'Byrja'] },
        { fill: ['#oxidized-input', 'Zn'] },
        { fill: ['#reduced-input', 'Cu'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#ox-electrons-input', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#red-electrons-input', '2'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Næsta'] },
        { wait: 450 },
        { fill: ['#ox-multiplier-input', '1'] },
        { fill: ['#red-multiplier-input', '1'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    // Added last, so that Firefox's every fourth state stays the one it was.
    {
      name: 'Hluti 3 — skref 2, vísbending um aðferðina',
      steps: [...REDOX_TO_STEP_2, { clickRole: ['button', 'Vísbending'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — skref 2, báðar vísbendingar',
      steps: [
        ...REDOX_TO_STEP_2,
        { clickRole: ['button', 'Vísbending'] },
        // The step's answer stands where the first button stood, and drops a double tap's
        // second half.
        { wait: 450 },
        { css: 'button[data-hint-costs]' },
        { wait: 300 },
      ],
    },
    {
      // Step 1 offers its answer too since 2026-12-26: the longest of the four, over two fields.
      name: 'Hluti 3 — skref 1, svarið sýnt',
      steps: [
        { clickRole: ['button', '3. Stilla redox-jöfnur'] },
        { clickRole: ['button', 'Byrja'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 450 },
        { css: 'button[data-hint-costs]' },
        { wait: 300 },
      ],
    },
    {
      name: 'Kerspenna — staðalkerspenna og ΔG°',
      steps: [{ clickRole: ['button', 'Kerspenna'] }, ...KERSPENNA_ONWARD, { wait: 300 }],
    },
    // Whole equations in acid and in base (2026-12-28), last for the same reason.
    { name: 'Jöfnur í súrri lausn — hálfhvarf til að prófa', steps: [...redoxOpen('syra')] },
    {
      name: 'Jöfnur í súrri lausn — hálfhvarfið stemmir',
      steps: [...redoxOpen('syra'), ...REDOX_NEARLY],
      loop: {
        prompt: { css: '[data-written]' },
        // Pressing again is meant to change the equation; the page is still the same page.
        signature: { css: 'h2[data-item-start]' },
        action: { role: 'button', name: 'Fjölga: e⁻ vinstra megin' },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
      },
    },
    { name: 'Jöfnur í súrri lausn — sýnidæmi', steps: [...redoxExample('syra')] },
    {
      name: 'Jöfnur í súrri lausn — hvað er oxari',
      steps: [...redoxItem('syra', 0)],
      loop: itemLoop([{ clickRole: ['radio', 'Cu'] }], { prompt: { css: '[data-step]' } }),
    },
    {
      name: 'Jöfnur í súrri lausn — hálfhvarf stillt',
      steps: [...redoxItem('syra', 2)],
      loop: itemLoop(redoxTimes(1, 'H₂O hægra megin'), {
        prompt: { css: '[data-step]' },
        ...REDOX_WRITTEN,
      }),
    },
    {
      name: 'Jöfnur í súrri lausn — margfaldað',
      steps: [...redoxItem('syra', 3)],
      loop: itemLoop(REDOX_FACTORS, { prompt: { css: '[data-step]' } }),
    },
    {
      name: 'Jöfnur í súrri lausn — lagt saman',
      steps: [...redoxItem('syra', 4)],
      loop: itemLoop(redoxTimes(1, 'H₂O hægra megin'), {
        prompt: { css: '[data-step]' },
        ...REDOX_WRITTEN,
      }),
    },
    {
      name: 'Jöfnur í súrri lausn — svarið',
      steps: [...redoxItem('syra', 14), ...itemTwice([])],
    },
    {
      name: 'Jöfnur í basískri lausn — OH⁻ bætt við',
      steps: [...redoxOpen('basi'), ...redoxTimes(1, 'OH⁻ báðum megin')],
      loop: {
        prompt: { css: '[data-written]' },
        // Pressing again is meant to change the equation; the page is still the same page.
        signature: { css: 'h2[data-item-start]' },
        action: { role: 'button', name: 'Fjölga: OH⁻ báðum megin' },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
      },
    },
    { name: 'Jöfnur í basískri lausn — sýnidæmi', steps: [...redoxExample('basi')] },
    {
      name: 'Jöfnur í basískri lausn — fært í basa',
      steps: [...redoxItem('basi', 4)],
      loop: itemLoop(redoxTimes(1, 'H₂O vinstra megin'), {
        prompt: { css: '[data-step]' },
        ...REDOX_WRITTEN,
      }),
    },
    {
      name: 'Jöfnur í basískri lausn — lengsta hálfhvarfið',
      steps: [...redoxItem('basi', 11), ...itemTwice([])],
    },
    {
      name: 'Jöfnur í basískri lausn — svarið',
      steps: [...redoxItem('basi', 14), ...itemTwice([])],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '2-ar/rafeindabygging': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    // The Year 1 list of games opens this second-year game with `?ar=1` (2026-12-24): the menu
    // then carries one more line, which names the sections EFNA2AT02 uses.
    {
      name: 'Valmynd — opnuð af lista 1. árs',
      steps: [{ query: '?ar=1' }, { wait: 300 }],
    },
    // Every section opens under its own bar and ends on the shared result (2026-12-22). An
    // option is picked and then checked with Athuga; a wrong first try gets Reyna aftur.
    // Gildisrafeindir og jónir (2026-11-15): 15 is a distractor on the first question, and no
    // other option holds it.
    {
      name: 'Gildisrafeindir — skilja',
      steps: [{ clickRole: ['button', 'Gildisrafeindir og jónir'] }, { wait: 300 }],
    },
    {
      name: 'Gildisrafeindir — æfa',
      steps: [
        { clickRole: ['button', 'Gildisrafeindir og jónir'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', '15'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { wait: 450 },
            { clickRole: ['radio', '15'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 500 },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Gildisrafeindir — endurgjöf',
      steps: [
        { clickRole: ['button', 'Gildisrafeindir og jónir'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { clickRole: ['radio', '15'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Gildisrafeindir — svarið eftir aðra tilraun',
      steps: [
        { clickRole: ['button', 'Gildisrafeindir og jónir'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { clickRole: ['radio', '15'] },
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        // Athuga drops a press within 400 ms of Reyna aftur.
        { wait: 450 },
        { clickRole: ['radio', '15'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — kennsla',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
      ],
    },
    {
      name: 'Hluti 1 — kennsla 3/3',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
      ],
    },
    {
      name: 'Hluti 1 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="checkbox"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 1 — svarið eftir aðra tilraun',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="checkbox"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Reyna aftur'],
        },
        // The ticks stay for the second try, so Athuga is live again at once; it ignores a
        // press within 400 ms of Reyna aftur.
        {
          wait: 450,
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 1 — spurning 2',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="checkbox"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        // Næsta ignores a press within 400 ms of appearing (P3's double-tap guard); a
        // student never reaches it that fast.
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 1 — leikur',
      steps: [
        {
          clickRole: ['button', '1. Skammtatölur'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Áfram'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // One tick on the first question, n = 1, where two of the four are valid: wrong
        // whichever the shuffle put first.
        answer: [{ css: '[role="checkbox"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        // On the SE, and on a phone on its side before the static header scrolls
        // away, Athuga is one short scroll below the options (design §5: the
        // 5-option questions); §6.2.10 still holds landscape usable.
      },
    },
    {
      name: 'Hluti 2 — kennsla',
      steps: [
        {
          clickRole: ['button', '2. Rafeindaskipan'],
        },
      ],
    },
    {
      name: 'Hluti 2 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '2. Rafeindaskipan'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['input.config-input', '1s2'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 2 — ólesanlegt svar',
      steps: [
        {
          clickRole: ['button', '2. Rafeindaskipan'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['input.config-input', '[He] 2s1'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Hluti 2 — svarið og svigrúmsmynd eftir aðra tilraun',
      steps: [
        {
          clickRole: ['button', '2. Rafeindaskipan'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          fill: ['input.config-input', '1s2'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Reyna aftur'],
        },
        {
          wait: 450,
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 2 — leikur',
      steps: [
        {
          clickRole: ['button', '2. Rafeindaskipan'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Wrong for hydrogen: the verdict counts the electrons.
        answer: [{ fill: ['input.config-input', '1s2'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [{ wait: 450 }, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: 'input.config-input' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 3 — kennsla',
      steps: [
        {
          clickRole: ['button', '3. Lotukerfi og rafeindir'],
        },
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf',
      steps: [
        {
          clickRole: ['button', '3. Lotukerfi og rafeindir'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Hluti 3 — leikur',
      steps: [
        {
          clickRole: ['button', '3. Lotukerfi og rafeindir'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        // The first option may be the right one, so the way on is Næsta, which a right answer
        // and a wrong one both show.
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 3 — undantekning (Cr) endurgjöf',
      steps: [
        {
          clickRole: ['button', '3. Lotukerfi og rafeindir'],
        },
        {
          clickRole: ['button', 'Byrja'],
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 450,
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 450,
        },
        {
          css: '[role="radio"]',
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    // The shared result screen, by way of the practice: ten taps, each option picked being
    // the first one, right or wrong.
    {
      name: 'Gildisrafeindir — niðurstaða',
      steps: [
        { clickRole: ['button', 'Gildisrafeindir og jónir'] },
        { wait: 300 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        ...Array.from({ length: 10 }, (_, i): ScreenStep[] => [
          { css: '[role="radio"]' },
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', i === 9 ? 'Sjá niðurstöður' : 'Næsta'] },
          { wait: 450 },
        ]).flat(),
        { wait: 300 },
      ],
    },
    // Kanna (2026-12-23): six predictions on the book's ionisation energies, before part 1
    // names the quantum numbers. Each is answered with its first option; nothing is counted.
    {
      name: 'Kanna — kalíum, spá',
      steps: [...RAF_KANNA_OPEN, SETTLE],
      loop: HESS_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — kalsíum, spá',
      steps: [...rafKannaPast(1), SETTLE],
      loop: { ...HESS_KANNA_PREDICTION, viewports: RAF_KANNA_PHONES },
    },
    {
      name: 'Kanna — óþekkt frumefni, spá',
      steps: [...rafKannaPast(2), SETTLE],
      loop: RAF_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — liþíum, spá',
      steps: [...rafKannaPast(3), SETTLE],
      loop: RAF_KANNA_PREDICTION_SE,
    },
    {
      name: 'Kanna — bór, spá',
      steps: [...rafKannaPast(4), SETTLE],
      loop: RAF_KANNA_PREDICTION_SE,
    },
    {
      name: 'Kanna — súrefni, spá',
      steps: [...rafKannaPast(5), SETTLE],
      loop: RAF_KANNA_PREDICTION_SE,
    },
    {
      name: 'Kanna — kalíum, það sem gerist',
      steps: [
        ...RAF_KANNA_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — súrefni, það sem gerist',
      steps: [
        ...rafKannaPast(5),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — lokið',
      steps: [...rafKannaPast(6), SETTLE],
    },
    {
      name: 'Valmynd eftir Kanna (Lokið)',
      steps: [
        ...rafKannaPast(6),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        SETTLE,
      ],
    },
    // Svigrúmsmyndir (2026-12-23): Hund's rule done by hand, after part 2. A first wrong try
    // is told which rule the diagram breaks and keeps the diagram; the second shows the
    // atom's diagram in the same boxes.
    {
      name: 'Svigrúmsmyndir — reglurnar',
      steps: [{ css: '[data-level-card="svigrum"]' }, SETTLE],
    },
    {
      name: 'Svigrúmsmyndir — kolefni',
      steps: [...SVIGRUM_OPEN],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: SVIGRUM_CARBON_PAIRED,
        verdict: { css: '.feedback-panel' },
        // A wrong first try: the second try is the way on that stays in the item.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The diagram is kept, so checking it again is the second wrong try.
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [
          [
            { css: '[data-item-start]' },
            { css: '[data-orbital-diagram]' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
      },
    },
    {
      name: 'Svigrúmsmyndir — regla brotin, fyrsta tilraun',
      steps: [
        ...SVIGRUM_OPEN,
        ...SVIGRUM_CARBON_PAIRED,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Svigrúmsmyndir — rétta myndin eftir aðra tilraun',
      steps: [
        ...SVIGRUM_OPEN,
        ...SVIGRUM_CARBON_PAIRED,
        { clickRole: ['button', 'Athuga'] },
        // The row after a check ignores a press within 400 ms of appearing.
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        // Athuga drops a press within 400 ms of Reyna aftur.
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Svigrúmsmyndir — rétt í fyrstu tilraun',
      steps: [...SVIGRUM_OPEN, ...SVIGRUM_CARBON, { clickRole: ['button', 'Athuga'] }, SETTLE],
    },
    // The shared result screen: six atoms, each given one electron and passed with Næsta.
    {
      name: 'Svigrúmsmyndir — niðurstaða',
      steps: [
        ...SVIGRUM_OPEN,
        ...Array.from({ length: 6 }, (_, i): ScreenStep[] => [
          svigrumBox('1s'),
          { clickRole: ['button', 'Athuga'] },
          { wait: 500 },
          { clickRole: ['button', i === 5 ? 'Sjá niðurstöður' : 'Næsta'] },
          WAIT_GUARD,
        ]).flat(),
        SETTLE,
      ],
    },
    // Part 3 as a first-year meets it: the result that offers the Ítarefni, its page, and Cr.
    {
      name: 'Hluti 3 af lista 1. árs — niðurstaða með ítarefni í boði',
      steps: [...RAF_YEAR1_PART3_PLAYED, SETTLE],
    },
    {
      name: 'Hluti 3 af lista 1. árs — ítarefni, kennsla',
      steps: [...RAF_YEAR1_PART3_EXTRAS, SETTLE],
    },
    {
      name: 'Hluti 3 af lista 1. árs — ítarefni, króm',
      steps: [...RAF_YEAR1_PART3_EXTRAS, { clickRole: ['button', 'Byrja'] }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 3 af lista 1. árs — ítarefni, svar',
      steps: [
        ...RAF_YEAR1_PART3_EXTRAS,
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Blokkir lotukerfisins — gangan',
      steps: BLOKKIR_ALMOST_FOUND,
      loop: {
        prompt: { css: '[data-walk-card]' },
        action: { css: '[data-element-table] [data-z="70"]' },
        answer: [],
        verdict: { text: 'Svæðin heita blokkir.' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
        midItem: true,
        // The card names the square last picked, so what tells the page from the next one is
        // the key, which the rule page has none of.
        signature: { css: '[data-block-key="s"]' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Blokkir lotukerfisins — reglan',
      steps: BLOKKIR_RULE,
    },
    {
      name: 'Blokkir lotukerfisins — skrifa skipan',
      steps: BLOKKIR_PRACTICE,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // 5d for 4d: the right count in the wrong shell.
        answer: blokkirWrite('Kr', '5s2 5d2'),
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        typed: true,
        together: [[{ css: '[data-item-start]' }, { css: '#blokkir-input' }]],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Blokkir lotukerfisins — finna reit',
      steps: BLOKKIR_TO_FIND,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // Tellúr beside antímon.
        answer: [tableSquare(52)],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Blokkir lotukerfisins — svarið og leiðin í töflunni',
      steps: [
        ...BLOKKIR_TO_FIND,
        tableSquare(52),
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Blokkir lotukerfisins — undantekning',
      steps: [
        ...BLOKKIR_TO_EXCEPTIONS,
        ...blokkirWrite('Kr', '5s1 4d5'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    // Jónir og eðalgös (2026-12-30): one choice, then every ion that fits.
    {
      name: 'Jónir og eðalgös — skilja',
      steps: [{ css: '[data-level-card="edalgos"]' }, SETTLE],
    },
    {
      name: 'Jónir og eðalgös — jón valin',
      steps: [...EDALGOS_OPEN, SETTLE],
      loop: EDALGOS_LOOP,
    },
    {
      name: 'Jónir og eðalgös — allar sem passa',
      steps: [...EDALGOS_OPEN, ...edalgosPast(2), SETTLE],
      loop: EDALGOS_LOOP,
    },
    {
      name: 'Jónir og eðalgös — svarið eftir aðra tilraun',
      steps: [
        ...EDALGOS_OPEN,
        ...edalgosPast(3),
        EDALGOS_FIRST,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    // Leystu á blaði (2026-12-31), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/ph-titration': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // Nærmynd, the particle view (2026-11-14): its first scene, the scene with the NaOH
    // dissolving above the flask, the equivalence point and the slider.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — upphaf',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 600 }],
    },
    {
      name: 'Nærmynd — NaOH leysist upp',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — jafngildispunktur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '6. Jafngildispunktur'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '8. Kannaðu sjálf/ur'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Hluti 1 — kynning',
      steps: [{ clickRole: ['button', '1. Títrunarferlar og litvísar'] }, { wait: 400 }],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: PH_PART1,
      // The play loops (design §6.1), one per level. Part 1 is answered right, which is
      // its tallest verdict: the curve comes back with its description and the reason.
      // Not held in landscape, where that verdict is taller than the screen: design §5
      // accepts that residual, and the §6.2.10 landscape check still runs.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [PH_CURVE_RIGHT],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 1 — allar vísbendingar',
      steps: [
        ...PH_PART1,
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 1 — fyrsta niðurstaða',
      steps: [...PH_PART1, PH_CURVE_WRONG, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
    },
    {
      name: 'Hluti 1 — önnur tilraun',
      steps: [
        ...PH_PART1,
        PH_CURVE_WRONG,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        PH_CURVE_OTHER_WRONG,
      ],
    },
    {
      name: 'Hluti 1 — rétt svar birt',
      steps: [
        ...PH_PART1,
        PH_CURVE_WRONG,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        PH_CURVE_OTHER_WRONG,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 1 — rétt í annarri tilraun',
      steps: [
        ...PH_PART1,
        PH_CURVE_WRONG,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        PH_CURVE_RIGHT,
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      // The fifth question reads a feature off a curve drawn in the question itself.
      name: 'Hluti 1 — ferill í spurningunni',
      steps: [...PH_PART1, ...phPart1Past(4), { wait: 500 }],
    },
    {
      name: 'Hluti 1 — niðurstöður',
      steps: [...PH_PART1, ...phPart1Past(7, 'Sjá niðurstöður'), { wait: 500 }],
    },
    {
      name: 'Hluti 2 — velja litvísi',
      steps: [
        ...PH_PART2,
        { clickRole: ['button', 'Brómþýmólblátt'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — títrun',
      steps: [...PH_PART2, ...phIndicator('Brómþýmólblátt'), ...phPour(2), { wait: 400 }],
    },
    {
      name: 'Hluti 2 — reikna styrk',
      steps: [...PH_PART2, ...phIndicator('Brómþýmólblátt'), ...PH_ENDPOINT],
      // Part 2's commit is the concentration worked out from the endpoint: the steps
      // choose the litvísir, pour and record the endpoint, and the calculation's heading
      // (its [data-item-start]) is what the screen opens at. The endpoint reading the
      // answer is worked from sits within a keyboard's height of the field.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: [PH_CONCENTRATION, '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ text: 'Endapunktur:' }, { css: PH_CONCENTRATION }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — fyrsta niðurstaða',
      steps: [
        ...PH_PART2,
        ...phIndicator('Brómþýmólblátt'),
        ...PH_ENDPOINT,
        { fill: [PH_CONCENTRATION, '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      // A litvísir that changes colour far from the equivalence point: `Reyna aftur`
      // goes back to the list with a new portion of the same sample.
      name: 'Hluti 2 — aftur að litvísinum',
      steps: [
        ...PH_PART2,
        ...phIndicator('Metýlappelsínugult'),
        ...PH_ENDPOINT,
        { fill: [PH_CONCENTRATION, '999'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
      ],
    },
    {
      name: 'Hluti 2 — rétt svar birt',
      steps: [
        ...PH_PART2,
        ...phIndicator('Metýlappelsínugult'),
        ...PH_ENDPOINT,
        { fill: [PH_CONCENTRATION, '999'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        ...phIndicator('Metýlappelsínugult'),
        ...PH_ENDPOINT,
        { fill: [PH_CONCENTRATION, '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 3 — spurning og vísbending',
      steps: [...PH_PART3, { clickRole: ['button', 'Vísbending'] }, { wait: 400 }],
    },
    {
      name: 'Hluti 3 — uppflettitöflur',
      // The button is there on a phone only (`PhoneDisclosure`): at a laptop's width the
      // tables are open and this clicks nothing, where a click by role timed out in the
      // desktop comparison.
      steps: [
        ...PH_PART3,
        { cssAll: 'button[aria-controls]:has-text("Uppflettitöflur")' },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — svar',
      steps: PH_PART3,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#ph-titration-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data the answer is worked from sits within a keyboard's height of the field.
        together: [[{ css: '[data-given]' }, { css: '#ph-titration-l3-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      // 0,0769 M is the two volumes the wrong way round: the verdict names that slip.
      name: 'Hluti 3 — fyrsta niðurstaða',
      steps: [
        ...PH_PART3,
        { fill: ['#ph-titration-l3-answer', '0,0769'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 3 — rétt svar birt og útreikningur',
      steps: [
        ...PH_PART3,
        { fill: ['#ph-titration-l3-answer', '0,0769'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { fill: ['#ph-titration-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Hluti 3 — rétt í annarri tilraun',
      steps: [
        ...PH_PART3,
        { fill: ['#ph-titration-l3-answer', '0,0769'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { fill: ['#ph-titration-l3-answer', '0,130'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      // Nine problems count. The result offers the two on polyprotic acids, as Ítarefni.
      name: 'Hluti 3 — niðurstaða með ítarefni í boði',
      steps: [...PH_PART3_RESULT, SETTLE],
    },
    {
      name: 'Hluti 3 — ítarefni, tvívirk sýra',
      steps: PH_PART3_EXTRAS,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#ph-titration-l3-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-given]' }, { css: '#ph-titration-l3-answer' }]],
        typed: true,
      },
    },
    {
      // The second and last of them leads back to the same result.
      name: 'Hluti 3 — ítarefni, þrívirk sýra, svarið sýnt',
      steps: [
        ...PH_PART3_EXTRAS,
        { fill: ['#ph-titration-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Næsta'] },
        WAIT_GUARD,
        { fill: ['#ph-titration-l3-answer', '999'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { fill: ['#ph-titration-l3-answer', '998'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    // Ediksýrutilraunin, the class lab Tilraun 4: last on the menu, and last in this list.
    {
      name: 'Ediksýrutilraunin — massi NaOH',
      steps: [...EDIK_OPEN, SETTLE],
      // The mól typed where grams are asked for.
      loop: lausnTyped(EDIK_GRAMS, '0,025'),
    },
    {
      name: 'Ediksýrutilraunin — massinn, tala sem ekki verður lesin',
      steps: [
        ...EDIK_OPEN,
        { fill: [lausnField(EDIK_GRAMS), 'eitt gramm'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Ediksýrutilraunin — massinn, svarið eftir aðra tilraun',
      steps: [
        ...EDIK_OPEN,
        { fill: [lausnField(EDIK_GRAMS), '0,025'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Ediksýrutilraunin — vogin og mæliflaskan',
      steps: [...EDIK_TO_WEIGH, SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — NaOH vigtað',
      steps: [...lausnActs(EDIK_TO_WEIGH, 1), SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — nákvæmur styrkur NaOH',
      steps: [...EDIK_TO_BASE, SETTLE],
      // The mass on the balance typed as the strength.
      loop: lausnTyped(EDIK_BASE, '1,02'),
    },
    {
      name: 'Ediksýrutilraunin — styrkurinn, of gróft námundað',
      steps: [
        ...EDIK_TO_BASE,
        { fill: [lausnField(EDIK_BASE), '0,1'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Ediksýrutilraunin — búrettan tóm',
      steps: [...EDIK_TO_BURETTE, SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — búrettan fyllt',
      steps: [...lausnActs(EDIK_TO_BURETTE, 1), SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — sýnið í keiluflöskunni',
      steps: [...lausnActs(EDIK_TO_BURETTE, 2), SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — notað NaOH',
      steps: [...EDIK_TO_USED, SETTLE],
      // The last reading typed as the volume used. Both readings stand in the question.
      loop: edikTyped(EDIK_USED, '21,85', '[data-item-start]'),
    },
    {
      name: 'Ediksýrutilraunin — styrkur sýrunnar með litvísi',
      steps: [...EDIK_TO_ACID, SETTLE],
      // The mól divided by the volume of NaOH.
      loop: lausnTyped(EDIK_ACID, '0,119'),
    },
    {
      name: 'Ediksýrutilraunin — tómt bikarglas og pH-mælir',
      steps: [...EDIK_TO_METER, SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — nýtt sýni í bikarglasi',
      steps: [...lausnActs(EDIK_TO_METER, 1), SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — eindirnar í upphafi',
      steps: [...EDIK_TO_START, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Ediksýrutilraunin — spá um ferilinn',
      steps: [...EDIK_TO_PREDICTION, SETTLE],
      // The curve's axis labels are text in the drawing above the question, so the
      // question's own sentence is what names the item.
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Ediksýrutilraunin — spáin sýnd',
      steps: [
        ...EDIK_TO_PREDICTION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Ediksýrutilraunin — ferillinn að 16 mL',
      steps: [...EDIK_TO_JUMP, SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — stökkið mælt',
      steps: [...lausnActs(EDIK_TO_JUMP, 1), SETTLE],
    },
    {
      name: 'Ediksýrutilraunin — jafngildispunktur lesinn af ferlinum',
      steps: [...EDIK_TO_EQUIVALENCE, SETTLE],
      // A volume on the flat stretch. The group's readings stand with the field.
      loop: edikTyped(EDIK_VOLUME, '20,0', '[data-reading-strip]'),
    },
    {
      name: 'Ediksýrutilraunin — styrkur sýrunnar með pH-mæli',
      steps: [...EDIK_TO_SECOND, SETTLE],
      // The first titration's answer typed again.
      loop: lausnTyped(EDIK_ACID, '0,0871'),
    },
    {
      name: 'Ediksýrutilraunin — frávik milli aðferða',
      steps: [...EDIK_TO_APART, SETTLE],
      // The share typed as a fraction.
      loop: lausnTyped(EDIK_APART, '0,005'),
    },
    {
      name: 'Ediksýrutilraunin — hálfjafngildispunkturinn',
      steps: [...EDIK_TO_HALF, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Ediksýrutilraunin — pH lesið í hálfjafngildispunkti',
      steps: [...EDIK_TO_PKA, SETTLE],
      // The volume typed where the pH is asked for.
      loop: edikTyped(EDIK_PH, '10,6', '[data-reading-strip]'),
    },
    {
      name: 'Ediksýrutilraunin — basísk í jafngildispunkti',
      steps: [...EDIK_TO_BASIC, SETTLE],
      // The last item, and the first option is the right one here: the loop picks the second.
      loop: lausnChoice(true, 2),
    },
    {
      name: 'Ediksýrutilraunin — niðurstaða',
      steps: [
        ...EDIK_TO_BASIC,
        { css: '[data-lab-controls] [role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    {
      name: 'Teiknaðu ferilinn — skissa af ediksýru',
      steps: FERILL_OPEN,
      loop: FERILL_SKETCH_LOOP,
    },
    {
      name: 'Teiknaðu ferilinn — skissan og ferillinn',
      steps: [...FERILL_OPEN, ...FERILL_REVEAL, SETTLE],
    },
    {
      name: 'Teiknaðu ferilinn — skissa af saltsýru',
      steps: [...FERILL_OPEN, ...FERILL_SKETCH],
      loop: FERILL_SKETCH_LOOP,
    },
    {
      name: 'Teiknaðu ferilinn — ferlarnir tveir',
      steps: [...FERILL_OPEN, ...FERILL_SKETCH, ...FERILL_REVEAL, SETTLE],
    },
    {
      // Three glasses under a graph: Athuga is one flick away on the SE.
      name: 'Teiknaðu ferilinn — flaskan í byrjun',
      steps: ferillItem(0),
      loop: ferillLoop(1, ['android', 'iphone']),
    },
    { name: 'Teiknaðu ferilinn — pH í byrjun', steps: ferillItem(1), loop: ferillLoop(1) },
    { name: 'Teiknaðu ferilinn — flaskan hálfa leið', steps: ferillItem(2), loop: ferillLoop(1) },
    { name: 'Teiknaðu ferilinn — pH hálfa leið', steps: ferillItem(3), loop: ferillLoop(3) },
    {
      name: 'Teiknaðu ferilinn — pH hálfa leið, svarið',
      steps: [...ferillItem(3), { css: `${FERILL_RADIO}:nth-of-type(3)` }, ...BLANDA_AGAIN],
    },
    {
      name: 'Teiknaðu ferilinn — flaskan við jafngildispunkt',
      steps: ferillItem(4),
      loop: ferillLoop(2),
    },
    {
      name: 'Teiknaðu ferilinn — pH við jafngildispunkt',
      steps: ferillItem(5),
      loop: ferillLoop(1),
    },
    {
      name: 'Teiknaðu ferilinn — flaskan eftir jafngildispunkt',
      steps: ferillItem(6),
      loop: ferillLoop(1),
    },
    {
      name: 'Teiknaðu ferilinn — pH eftir jafngildispunkt',
      steps: ferillItem(7),
      loop: ferillLoop(2, LAUSN_PHONES, true),
    },
    {
      name: 'Teiknaðu ferilinn — niðurstaða',
      steps: [
        ...ferillItem(7),
        { css: FERILL_RADIO },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/gas-law-challenge': [
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — lögmál Boyles',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { fill: ['#gas-naermynd-control', '12'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Nærmynd — lögmál Charles og alkul',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { clickRole: ['button', '2. Lögmál Charles'] },
        { fill: ['#gas-naermynd-control', '600'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Nærmynd — lögmál Avogadros',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { clickRole: ['button', '4. Lögmál Avogadros'] },
        { fill: ['#gas-naermynd-control', '2'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Nærmynd — síðasta skref',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Áfram'] },
        { wait: 400 },
      ],
    },
    // Gasblöndur og efnahvörf (2026-11-15): Dalton's law and gas stoichiometry, the book's
    // m68752. The explanation with the mixture, the problem loop, and a worked solution.
    {
      name: 'Gasblöndur — skýring og blanda',
      steps: [
        { clickRole: ['button', '4. Gasblöndur og efnahvörf'] },
        { fill: ['#gas-blondur-2', '0.25'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Gasblöndur — dæmi',
      steps: [
        { clickRole: ['button', '4. Gasblöndur og efnahvörf'] },
        { wait: 400 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '#gas-blondur-problem' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#gas-blondur-answer', '1,14'] }],
        verdict: { css: '#gas-blondur-feedback' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        typedTogether: [[{ css: '[data-blondur-given]' }, { css: '#gas-blondur-answer' }]],
      },
    },
    {
      name: 'Gasblöndur — lausn',
      steps: [
        { clickRole: ['button', '4. Gasblöndur og efnahvörf'] },
        { wait: 400 },
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
        { fill: ['#gas-blondur-answer', '0,0953'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Hluti 1 — spurning',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
      ],
      // The play loops (design §6.1): one per level and one for Keppnishamur. Parts 2 and 3
      // skip the law step to reach the answer; the law step itself has no Næsta. A wrong
      // first try opens a short verdict under the field, with Reyna aftur and Næsta.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#gas-law-answer', '999999'] }],
        // The verdict is the panel; in Keppnishamur its group also holds the worked solution.
        verdict: { css: '#gas-law-verdict .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data the answer is worked from sits within a keyboard's height of the field.
        together: [[{ text: 'Gefnar upplýsingar' }, { css: '#gas-law-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 1 — vísbendingar og lausn',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Sýna lausn'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      // The third hint is the substitution and the fourth the answer. Each costs the
      // count, and its button says so before it opens: two lines beside "Athuga" where
      // "Vísbending" is one (Siggi, 2026-12-24).
      name: 'Hluti 1 — hnappur þriðju vísbendingar varar við',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 1 — útreikningurinn sýndur, hnappurinn býður svarið',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Sýna útreikninginn (svarið telst þá ekki með)'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 1 — allar vísbendingar opnar',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Sýna útreikninginn (svarið telst þá ekki með)'],
        },
        {
          clickRole: ['button', 'Sýna svarið (svarið telst þá ekki með)'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 1 — villuboð um ógilt svar',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', 'abc'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Endurgjöf — rangt svar',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    // The second wrong try prints the answer and its worked solution, and leaves Næsta.
    {
      name: 'Endurgjöf — lausn eftir aðra tilraun',
      steps: [
        { clickRole: ['button', '1. Kjörgaslögmálið'] },
        { wait: 400 },
        { fill: ['#gas-law-answer', '999999'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    // A practice round ends in the shared result screen, `N af M rétt` (mobile-pass
    // decision 1 (b)); part 3 is the shortest, at four questions.
    {
      name: 'Hluti 3 — æfingu lokið',
      steps: [
        { clickRole: ['button', '3. Fleiri lögmál'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Sjá niðurstöður'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Valmynd með árangri',
      steps: [
        { clickRole: ['button', '3. Fleiri lögmál'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
        {
          wait: 500,
        },
        {
          clickRole: ['button', 'Sjá niðurstöður'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Til baka í valmynd'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — skref 1: hvaða lögmál á við',
      steps: [
        { clickRole: ['button', '2. Boyle, Charles og Gay-Lussac'] },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — rangt lögmál valið',
      steps: [
        { clickRole: ['button', '2. Boyle, Charles og Gay-Lussac'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Kjörgaslögmálið'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — lögmálið sagt eftir aðra tilraun',
      steps: [
        { clickRole: ['button', '2. Boyle, Charles og Gay-Lussac'] },
        { wait: 400 },
        { clickRole: ['button', 'Kjörgaslögmálið'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 400 },
        { clickRole: ['button', 'Kjörgaslögmálið'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — lausnarskref með vísbendingum og lausn',
      steps: [
        { clickRole: ['button', '3. Fleiri lögmál'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Sýna lausn'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      name: 'Hluti 2 — lausnarskref',
      steps: [
        { clickRole: ['button', '2. Boyle, Charles og Gay-Lussac'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
      ],
      // The play loops (design §6.1): one per level and one for Keppnishamur. Parts 2 and 3
      // skip the law step to reach the answer; the law step itself has no Næsta. A wrong
      // first try opens a short verdict under the field, with Reyna aftur and Næsta.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#gas-law-answer', '999999'] }],
        // The verdict is the panel; in Keppnishamur its group also holds the worked solution.
        verdict: { css: '#gas-law-verdict .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data the answer is worked from sits within a keyboard's height of the field.
        together: [[{ text: 'Gefnar upplýsingar' }, { css: '#gas-law-answer' }]],
        // Not the SE (375x548): one question of the six is ten lines long and cannot share
        // that screen with Athuga, and the deck is shuffled, so the check would fail one run
        // in six. Part 3 below is the same screen and holds the SE: all four of its
        // questions fit.
        viewports: ['android', 'iphone', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — lausnarskref',
      steps: [
        { clickRole: ['button', '3. Fleiri lögmál'] },
        {
          wait: 400,
        },
        {
          clickRole: ['button', 'Sleppa'],
        },
        {
          wait: 400,
        },
      ],
      // The play loops (design §6.1): one per level and one for Keppnishamur. Parts 2 and 3
      // skip the law step to reach the answer; the law step itself has no Næsta. A wrong
      // first try opens a short verdict under the field, with Reyna aftur and Næsta.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#gas-law-answer', '999999'] }],
        // The verdict is the panel; in Keppnishamur its group also holds the worked solution.
        verdict: { css: '#gas-law-verdict .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data the answer is worked from sits within a keyboard's height of the field.
        together: [[{ text: 'Gefnar upplýsingar' }, { css: '#gas-law-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Keppnishamur — spurning',
      steps: [
        { clickRole: ['button', 'Byrja keppni: Kjörgaslögmálið'] },
        {
          wait: 400,
        },
      ],
      // The 90 s clock runs through the loop; the answer is typed well inside it.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#gas-law-answer', '999999'] }],
        // The verdict is the panel; in Keppnishamur its group also holds the worked solution.
        verdict: { css: '#gas-law-verdict .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The data the answer is worked from sits within a keyboard's height of the field.
        together: [[{ text: 'Gefnar upplýsingar' }, { css: '#gas-law-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        // Keppnishamur gives one try, so the verdict prints the answer with its worked
        // solution, which is read in full (design §5): Næsta stays at its foot, one flick
        // below at 360x640 and 390x664, two on the SE and on its side.
        teachingFeedback: true,
        teachingFeedbackScrolls: 2,
      },
    },
    {
      name: 'Keppnishamur — endurgjöf',
      steps: [
        { clickRole: ['button', 'Byrja keppni: Kjörgaslögmálið'] },
        {
          wait: 400,
        },
        {
          fill: ['#gas-law-answer', '999999'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 400,
        },
      ],
    },
    // Blöðrutilraunin (2026-12-24): the lab for the class lab Tilraun 3. The acts at the
    // bottle and the tape are paths; the eight graded items and the prediction are loops.
    // They stand last in the list: Firefox replays every fourth state by its place here, so
    // a state added higher up would change which of the older ones it replays.
    {
      name: 'Blöðrutilraunin — massi matarsódans',
      steps: [...BLODRU_OPEN, SETTLE],
      // The molar mass typed as the mass: wrong, and the hint names the slip.
      loop: lausnTyped(BLODRU_GRAMS, '84,01'),
    },
    {
      // Too few figures to mark: asked for again under the field, and no try is used.
      name: 'Blöðrutilraunin — massinn, of gróft námundað',
      steps: [
        ...BLODRU_OPEN,
        { fill: [lausnField(BLODRU_GRAMS), '4'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Blöðrutilraunin — massinn, svarið eftir aðra tilraun',
      steps: [
        ...BLODRU_OPEN,
        { fill: [lausnField(BLODRU_GRAMS), '84,01'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Blöðrutilraunin — tóm flaska',
      steps: [...BLODRU_TO_SETUP, SETTLE],
    },
    {
      name: 'Blöðrutilraunin — edikið í flöskunni',
      steps: [...lausnActs(BLODRU_TO_SETUP, 1), SETTLE],
    },
    {
      name: 'Blöðrutilraunin — matarsódinn vigtaður',
      steps: [...lausnActs(BLODRU_TO_SETUP, 2), SETTLE],
    },
    {
      name: 'Blöðrutilraunin — takmarkandi hvarfefni',
      steps: [...BLODRU_TO_LIMITING, SETTLE],
      // The first option is the right one here, so the loop picks the second.
      loop: lausnChoice(false, 2),
    },
    {
      name: 'Blöðrutilraunin — loftþrýstingur í atm',
      steps: [...BLODRU_TO_ATM, SETTLE],
      // The reading in hPa typed where atm is asked for.
      loop: lausnTyped(BLODRU_ATM, '1003'),
    },
    {
      name: 'Blöðrutilraunin — mest mögulegt rúmmál',
      steps: [...BLODRU_TO_MOST, SETTLE],
      // The temperature left in °C.
      loop: lausnTyped(BLODRU_VOLUME, '0,087'),
    },
    {
      name: 'Blöðrutilraunin — spá um blöðruna',
      steps: [...BLODRU_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Blöðrutilraunin — spáin sýnd',
      steps: [
        ...BLODRU_TO_PREDICTION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Blöðrutilraunin — blaðran full, ómæld',
      steps: [...BLODRU_TO_TAPE, SETTLE],
    },
    {
      name: 'Blöðrutilraunin — radíus og rúmmál blöðrunnar',
      steps: [...BLODRU_TO_BALLOON, SETTLE],
      // Two fields in one item: the ummál typed as the radius, and the volume in cm³.
      loop: {
        ...lausnTyped(BLODRU_RADIUS, '39,0'),
        answer: blodruBalloon('39,0', '1003'),
      },
    },
    {
      name: 'Blöðrutilraunin — mól CO₂',
      steps: [...BLODRU_TO_MOLES, SETTLE],
      // The bottle's air added to the balloon's volume, the slip the worksheet invites.
      loop: lausnTyped(BLODRU_MOLES, '0,0594'),
    },
    {
      name: 'Blöðrutilraunin — prósentuheimtur',
      steps: [...BLODRU_TO_YIELD, SETTLE],
      // The share typed as a fraction.
      loop: lausnTyped(BLODRU_YIELD, '0,82'),
    },
    {
      name: 'Blöðrutilraunin — mesta óvissan',
      steps: [...BLODRU_TO_UNCERTAINTY, SETTLE],
      // The last item of the bench.
      loop: lausnChoice(true),
    },
    {
      name: 'Blöðrutilraunin — niðurstaða',
      steps: [
        ...BLODRU_TO_UNCERTAINTY,
        { css: '[data-lab-controls] [role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    // Magnesíumtilraunin (2026-12-24): the screen for the class lab Tilraun 1. They stand
    // after Blöðrutilraunin's, last in the list, for the reason given there. Firefox replays
    // the fourth, eighth, twelfth, sixteenth and twentieth of them: the sign of ΔH, the
    // coefficients, the longest piece, the gas and the dilution.
    {
      name: 'Magnesíumtilraunin — borðinn óklipptur',
      steps: [...MG_OPEN, SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — búturinn í loganum',
      steps: [...lausnActs(MG_OPEN, 2), SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — jafna brunans',
      steps: [...MG_TO_BURN, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Magnesíumtilraunin — formerki ΔH',
      steps: [...MG_TO_HEAT, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Magnesíumtilraunin — spá um öskuna í vatni',
      steps: [...MG_TO_PREDICTION, SETTLE],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        // The first option is a wrong one, and the line then says so: either line fits.
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Magnesíumtilraunin — spáin sýnd',
      steps: [
        ...MG_TO_PREDICTION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Magnesíumtilraunin — hvað oxast',
      steps: [...MG_TO_OXIDISED, SETTLE],
      // The first option is the right one here, so the loop picks the second.
      loop: lausnChoice(false, 2),
    },
    {
      name: 'Magnesíumtilraunin — stuðlar jöfnunnar',
      steps: [...MG_TO_EQUATION, SETTLE],
      // Four fields in one item: every coefficient left at 1, which does not balance.
      loop: {
        ...lausnTyped(MG_COEFFICIENTS[0], '1'),
        answer: mgFill(MG_COEFFICIENTS, ['1', '1', '1', '1']),
      },
    },
    {
      // A coefficient that is no whole number: asked for again, and no try is used.
      name: 'Magnesíumtilraunin — stuðull sem er ekki heil tala',
      steps: [
        ...MG_TO_EQUATION,
        ...mgFill(MG_COEFFICIENTS, ['1', '1,5', '1', '1']),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Magnesíumtilraunin — tómt mæliglas',
      steps: [...MG_TO_ACID, SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — sýran mæld',
      steps: [...lausnActs(MG_TO_ACID, 1), SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — lengsti búturinn',
      steps: [...MG_TO_LONGEST, SETTLE],
      // Two fields in one item: one HCl taken for each Mg, so both come out doubled.
      loop: {
        ...lausnTyped(MG_MOST, '0,243'),
        answer: mgFill([MG_MOST, MG_LONGEST], ['0,243', '15,2']),
      },
    },
    {
      name: 'Magnesíumtilraunin — búturinn ómældur',
      steps: [...MG_TO_STRIP, SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — búturinn í sýrunni',
      steps: [...lausnActs(MG_TO_STRIP, 2), SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — mól og mólstyrkur',
      steps: [...MG_TO_MOLAR, SETTLE],
      // The grams typed as the moles, and the moles divided by mL.
      loop: {
        ...lausnTyped(MG_MOLES, '0,0336'),
        answer: mgFill([MG_MOLES, MG_MOLAR], ['0,0336', '6,7']),
      },
    },
    {
      name: 'Magnesíumtilraunin — gasið við logann',
      steps: [...MG_TO_GAS, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Magnesíumtilraunin — eldspýtan ókveikt',
      steps: [...MG_TO_MATCH, SETTLE],
    },
    {
      name: 'Magnesíumtilraunin — vatnið sem myndast',
      steps: [...MG_TO_WATER, SETTLE],
      // The first option is the right one here, so the loop picks the second.
      loop: lausnChoice(false, 2),
    },
    {
      name: 'Magnesíumtilraunin — eindirnar í lausninni',
      steps: [...MG_TO_PARTICLES, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Magnesíumtilraunin — þynning úr megnri sýru',
      steps: [...MG_TO_DILUTION, SETTLE],
      // The volumes multiplied where they are to be divided.
      loop: lausnTyped(MG_STOCK, '3000'),
    },
    {
      name: 'Magnesíumtilraunin — gerð hvarfsins',
      steps: [...MG_TO_KIND, SETTLE],
      // The last item of the screen.
      loop: lausnChoice(true),
    },
    {
      name: 'Magnesíumtilraunin — niðurstaða',
      steps: [
        ...MG_TO_KIND,
        { css: '[data-lab-controls] [role="radio"]' },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — sprautan, spáin sýnd',
      steps: GAS_KANNA_OPEN,
      loop: EXPLORE_PREDICTION,
    },
    { name: 'Kanna — rúmmál og mólfjöldi', steps: GAS_KANNA_RULES },
    {
      // Volume and amount changed together: the reading opens no rule.
      name: 'Kanna — bæði breyttust',
      steps: [...GAS_KANNA_RULES, ...gasKannaReading('40 L', '2 mól')],
    },
    {
      name: 'Kanna — ranga reglan, mælingarnar segja annað',
      steps: [
        ...GAS_KANNA_RULES,
        ...gasKannaReading('40 L'),
        { css: '[data-rule="V"] [data-effect="tvofaldast"]' },
      ],
    },
    {
      name: 'Kanna — seinni reglan valin',
      steps: GAS_KANNA_ONE_RULE,
      loop: {
        ...exploreFind({ css: '[data-rule="n"] [data-effect="tvofaldast"]' }),
        prompt: { css: '[data-rule="n"]' },
        // The rule's own box also holds the line that answers the choice.
        signature: { css: '[data-rule="n"] > p' },
        midItem: true,
      },
    },
    { name: 'Kanna — hitastigið', steps: GAS_KANNA_HEAT },
    {
      name: 'Kanna — síðasta hitastigið lesið',
      steps: GAS_KANNA_LAST_HEAT,
      loop: exploreFind({ role: 'button', name: GAS_KANNA_READ }),
    },
    {
      name: 'Kanna — línan að núlli, spáin sýnd',
      steps: GAS_KANNA_ZERO,
      loop: EXPLORE_PREDICTION,
    },
    {
      name: 'Kanna — stæðan, spáin sýnd',
      steps: GAS_KANNA_COMBINE,
      loop: EXPLORE_PREDICTION,
    },
    {
      name: 'Kanna — allt laust, öllu breytt',
      steps: [
        ...GAS_KANNA_FREE,
        ...['He', '10 L', '2 mól', '600 K'].map((name): ScreenStep => ({
          clickRole: ['button', name],
        })),
      ],
      loop: exploreFind({ role: 'button', name: GAS_KANNA_READ }),
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/jafnvaegisfasti': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — upphaf',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 600 }],
    },
    {
      name: 'Nærmynd — jafnvægi',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { fill: ['input[type="range"]', '10'] },
        { wait: 600 },
      ],
    },
    // Kanna's last page says how many mixtures are left until all four are tried, and only
    // then shows "Áfram".
    {
      name: 'Kanna — tvær blöndur af fjórum',
      steps: [
        ...FASTI_KANNA_MIXTURES,
        { wait: 300 },
        { clickRole: ['button', 'Bara myndefni'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — allar fjórar blöndur',
      steps: [
        ...FASTI_KANNA_MIXTURES,
        { wait: 300 },
        { clickRole: ['button', 'Bara myndefni'] },
        { clickRole: ['button', 'Mikið af myndefnum'] },
        { clickRole: ['button', 'Þynnri hvarfefni'] },
        { clickRole: ['button', 'Bara hvarfefni'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — beint eftir Kanna',
      steps: [
        ...FASTI_KANNA_MIXTURES,
        { wait: 300 },
        { clickRole: ['button', 'Bara myndefni'] },
        { clickRole: ['button', 'Mikið af myndefnum'] },
        { clickRole: ['button', 'Þynnri hvarfefni'] },
        { clickRole: ['button', 'Bara hvarfefni'] },
        // "Áfram" ignores a press within 400 ms of the fourth mixture.
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 1 — skref 5',
      steps: [
        { clickRole: ['button', '1. Stæðan fyrir K'] },
        // "Áfram" ignores a press within 400 ms of appearing (the double-tap
        // guard); a student reads the step first.
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 400 },
      ],
    },
    // part 2: every item has the practice loop. A wrong first try shows a reason with
    // "Reyna aftur" and "Næsta"; a second wrong one prints the answer.
    {
      name: 'Hluti 2 — Skrifa stæðuna, endurgjöf',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { css: 'main button[aria-pressed]' },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Skrifa stæðuna, svarið sýnt',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { css: 'main button[aria-pressed]' },
        { clickRole: ['button', 'Athuga'] },
        // "Reyna aftur" ignores a press within 400 ms of the check, and the Athuga
        // that comes back in its place one within 400 ms of "Reyna aftur".
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Spá fyrir um stefnu, endurgjöf',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Spá fyrir um stefnu'] },
        { clickRole: ['radio', 'Blandan er þegar í jafnvægi'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Spá fyrir um stefnu, rétt',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Spá fyrir um stefnu'] },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Kc yfir í Kp, endurgjöf',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Kc yfir í Kp'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Kc yfir í Kp, svarið sýnt',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Kc yfir í Kp'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    // Tengd jafnvægi: the equation's Athuga ignores a press within 400 ms of the
    // task opening, and the constant's one within 400 ms of the equation's.
    {
      name: 'Hluti 2 — Tengd jafnvægi, röng jafna',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Tengd jafnvægi, aðgerðirnar valdar',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Tengd jafnvægi, jafnan stemmir',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        { clickRole: ['button', 'Snúa við'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Tengd jafnvægi, fastinn rangur',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        { clickRole: ['button', 'Snúa við'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 2 — Tengd jafnvægi, fastinn sýndur',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { wait: 300 },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        { clickRole: ['button', 'Snúa við'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    // part 3: the direction, x and the five per cent question are each chosen or
    // typed and then checked with Athuga.
    {
      name: 'Hluti 3 — stefna valin',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — ICE-tafla, x',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — röng stefna',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Afturábak (til vinstri)'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — rangt x, endurgjöf',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — x sýnt, 5 % reglan',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Hluti 3 — 5 % reglan, niðurstaða',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { wait: 300 },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
        { clickRole: ['radio', 'Nei, það verður að leysa'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Kanna — blanda valin',
      steps: FASTI_KANNA_MIXTURES,
      loop: {
        prompt: { css: 'main h1' },
        // Picking a mixture brings its result on screen with the mixtures, and
        // focus to the settled mixture; the mixtures stay in view for the next.
        action: { role: 'button', name: 'Bara myndefni' },
        answer: [],
        verdict: { role: 'heading', name: 'Í jafnvægi' },
        next: { role: 'button', name: 'Mikið af myndefnum' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — næsta skref',
      steps: [{ clickRole: ['button', '1. Stæðan fyrir K'] }, { wait: 300 }],
      loop: {
        // The section's name, which every step keeps: the six steps are one
        // reading, so a double press must leave the second step standing.
        prompt: { css: 'main h1' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        verdict: { text: 'Fast efni og hreinn vökvi fara' },
        next: { role: 'button', name: 'Áfram' },
        // A teaching step: "Áfram" sits at its foot, a reading scroll down.
        scrollsToAction: 1,
        teachingFeedback: true,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — Skrifa stæðuna, dæmi 1',
      steps: [{ clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // One species of two: too few, so the first try is wrong.
        answer: [{ css: 'main button[aria-pressed]' }],
        verdict: { css: 'main .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — Spá fyrir um stefnu, dæmi 1',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { clickRole: ['button', 'Spá fyrir um stefnu'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Blandan er þegar í jafnvægi'] }],
        verdict: { css: 'main .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — Kc yfir í Kp, dæmi 1',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { clickRole: ['button', 'Kc yfir í Kp'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Tala"]', '9,9'] },
          { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        ],
        verdict: { css: 'main .feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'input[aria-label="Tala"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — Tengd jafnvægi, dæmi 1',
      steps: [
        { clickRole: ['button', '2. Kc, Kp og hvarfstuðullinn Q'] },
        { clickRole: ['button', 'Tengd jafnvægi'] },
        // Athuga ignores a press within 400 ms of the task opening.
        { wait: 450 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        // The target and the equation being built are on screen together
        // (pinned together on a portrait phone). An equation that is not the
        // target has "Reyna aftur" and no way on: the constant is for the
        // target, so the equation has to stand first.
        action: { role: 'button', name: 'Athuga' },
        answer: [],
        verdict: { css: 'main .feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            // Past the 400 ms guard on the Athuga that "Reyna aftur" brought back.
            { wait: 450 },
            { clickRole: ['button', 'Snúa við'] },
            { clickRole: ['button', 'Athuga'] },
            { fill: ['input[aria-label="Tala"]', '9,9'] },
            { fill: ['input[aria-label="Veldisvísir"]', '9'] },
            // And past the one on the constant's Athuga.
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { text: 'Jafnan eins og hún er núna' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — stefna',
      steps: [{ clickRole: ['button', '3. Reikna með ICE-töflu'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // The wrong direction: its verdict takes focus, so the reason is read
        // before x. (A right one on a phone goes straight to the field for x.)
        answer: [{ clickRole: ['radio', 'Afturábak (til vinstri)'] }],
        verdict: { css: 'main .feedback-panel' },
        // The step that follows is x, with its own Athuga.
        next: { role: 'button', name: 'Athuga' },
        advance: {
          steps: [
            { fill: ['input[aria-label="Tala"]', '9,9'] },
            { fill: ['input[aria-label="Veldisvísir"]', '9'] },
            { clickRole: ['button', 'Athuga'] },
            { wait: 450 },
            { clickRole: ['button', 'Reyna aftur'] },
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
            { clickRole: ['radio', 'Nei, það verður að leysa'] },
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        // On the SE (375x548) the problem is one short scroll above the
        // verdict, and on a phone on its side the verdict fills the step's
        // column, with the field for x and its button one scroll below
        // (design §5: both are stretch targets).
        viewports: ['android', 'iphone'],
      },
    },
    {
      name: 'Hluti 3 — x',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Tala"]', '9,9'] },
          { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        ],
        // By its text: the verdict on the direction is a panel too, until x is checked.
        verdict: { text: 'Hvorki talan né veldisvísirinn stemmir enn' },
        // A wrong x has "Reyna aftur" and no way on: the five per cent question
        // is about x, so it waits for it.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { wait: 450 },
            { clickRole: ['button', 'Athuga'] },
            { clickRole: ['radio', 'Nei, það verður að leysa'] },
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: 'main table' }, { css: 'input[aria-label="Tala"]' }]],
        // On the SE (375x548) the step opens from the table down to its
        // button, and the problem above it is one short scroll up (design §5:
        // the SE is the stretch target).
        viewports: ['android', 'iphone', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — 5 % reglan',
      steps: [
        { clickRole: ['button', '3. Reikna með ICE-töflu'] },
        { clickRole: ['radio', 'Áfram (til hægri)'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['input[aria-label="Tala"]', '9,9'] },
        { fill: ['input[aria-label="Veldisvísir"]', '9'] },
        { clickRole: ['button', 'Athuga'] },
        // "Reyna aftur" ignores a press within 400 ms of the check, and the
        // Athuga that comes back one within 400 ms of "Reyna aftur".
        { wait: 450 },
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 450 },
        { clickRole: ['button', 'Athuga'] },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Nei, það verður að leysa'] }],
        verdict: { text: 'Stærsta breytingin er' },
        next: { role: 'button', name: 'Næsta' },
        // On the SE (375x548) the step opens from the table down to its
        // button, and the problem above it is one short scroll up (design §5:
        // the SE is the stretch target).
        viewports: ['android', 'iphone', 'landscape'],
      },
    },
    // The new pages of Kanna (2026-12-25), last in the list so no other state moves.
    { name: 'Kanna — spá um flöskurnar tvær', steps: FASTI_KANNA_OPEN },
    { name: 'Kanna — leitin að fastanum', steps: FASTI_KANNA_SEARCH },
    {
      name: 'Kanna — stæða sem er ekki fastinn',
      steps: [...FASTI_KANNA_SEARCH, { clickRole: ['button', '[N₂O₄] / (2·[NO₂])'] }],
    },
    { name: 'Kanna — fastinn fundinn', steps: FASTI_KANNA_FOUND },
    { name: 'Kanna — spá um HI', steps: FASTI_KANNA_LAST },
    {
      name: 'Kanna — stæðurnar fjórar í flöskunum þremur',
      steps: [...FASTI_KANNA_LAST, ...VARMABEKKUR_PREDICT.slice(0, 2)],
    },
    {
      name: 'Kanna — flöskurnar tvær, spáin sýnd',
      steps: FASTI_KANNA_OPEN,
      loop: FASTI_KANNA_PREDICTION,
    },
    {
      name: 'Kanna — leitin, fastinn valinn',
      steps: FASTI_KANNA_SEARCH,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: FASTI_CONSTANT },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        // The combinations stay live beside what was found.
        focusStays: true,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Kanna — HI, spáin sýnd',
      steps: FASTI_KANNA_LAST,
      loop: { ...FASTI_KANNA_PREDICTION, viewports: ['android', 'iphone', 'se'] },
    },
    // part 1's page on the ICE table (2026-12-27), last for the same reason.
    {
      name: 'Hluti 1 — skref 6',
      steps: [
        { clickRole: ['button', '1. Stæðan fyrir K'] },
        { wait: 450 },
        ...Array.from({ length: 5 }, (): ScreenStep[] => [
          { clickRole: ['button', 'Áfram'] },
          { wait: 450 },
        ]).flat(),
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/equilibrium-shifter': [
    // On the shared design since 2026-12-22: a mode is a run of ten questions with the
    // section bar, the answer is one of three radios checked with Athuga, and the verdict is
    // the shared panel. The equilibrium is drawn at random, so no step may depend on which
    // answer is right: a step that must only act after a wrong answer is a `cssAll` whose
    // selector matches nothing after a right one (the row holds "Reyna aftur" and "Næsta"
    // after a wrong first try, "Næsta" alone otherwise).
    //
    // Not recorded, and why: Keppnishamur opens after five right answers, which no path can
    // promise; and a run's result screen is ten questions away, each with two 400 ms
    // double-tap guards, which is most of a test's 30 s. `challenge-round.test.tsx` and
    // `learning-count.test.tsx` play both to the end.
    {
      name: 'Valmynd',
      steps: [
        {
          wait: 300,
        },
      ],
    },
    {
      name: 'Æfingahamur — veldu álag',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Æfingahamur — álag valið, spá',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 400,
        },
      ],
      loop: {
        // The stress stays on screen through the answer; the question does not.
        prompt: { text: 'Álagið:' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The reaction, its ΔH, the stress, the answers and Athuga together.
        together: [
          [
            { css: '[data-item-start]' },
            { text: 'Álagið:' },
            { role: 'radio', name: 'Til vinstri' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
        viewports: ['android', 'iphone', 'se'],
        // A wrong first try has "Reyna aftur" and "Næsta" right under a short verdict. A
        // right one is followed by the explanation (Q against K, the numbers, the
        // reasoning), which is read in full in one column (design §5): Næsta stays at its
        // foot, 1 000 to 1 900 px below the verdict, so it is several scrolls away by
        // design. Four, since the smallest phone needs every pixel of three in this
        // machine's font and CI's is wider.
        teachingFeedback: true,
        teachingFeedbackScrolls: 4,
      },
    },
    {
      name: 'Æfingahamur — allar vísbendingar opnar',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        // The fourth names the direction, so its button says what it shows and that the
        // answer will then not count (Siggi, 2026-12-24).
        {
          clickRole: ['button', 'Sýna svarið (svarið telst þá ekki með)'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      // The state before that press: the warning stands in the button, two lines beside
      // "Athuga" where "Vísbending" is one.
      name: 'Æfingahamur — hnappur síðustu vísbendingar varar við',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          clickRole: ['button', 'Vísbending'],
        },
        {
          wait: 400,
        },
      ],
    },
    {
      // Usually a wrong first try (the reason, "Reyna aftur", "Næsta"); where no shift is
      // the answer, the right one with its explanation.
      name: 'Æfingahamur — Engin hliðrun valin, niðurstaða',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['radio', 'Engin hliðrun'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      // The answer is out whichever way the first try went: right at once, or wrong and
      // then a second try, right or wrong.
      name: 'Æfingahamur — endurgjöf (Q/K og tölur)',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['radio', 'Til vinstri'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 450,
        },
        // "Reyna aftur", where the first try was wrong.
        {
          cssAll: '[data-practice-actions] button:first-child:not(:only-child)',
        },
        {
          wait: 450,
        },
        // The answers are open again after it: the last one pressed stays picked.
        {
          cssAll: '[role="radio"]:not(:disabled)',
        },
        // "Athuga", which has "Vísbending" beside it; "Næsta" stands alone.
        {
          cssAll: '[data-practice-actions] button:first-child:not(:only-child)',
        },
        {
          wait: 800,
        },
      ],
    },
    {
      name: 'Æfingahamur — Prófa annað álag',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['radio', 'Engin hliðrun'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
        {
          clickRole: ['button', 'Prófa annað álag'],
        },
        {
          wait: 500,
        },
      ],
    },
    {
      name: 'Æfingahamur — næsta spurning',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          css: '.stress-btn',
        },
        {
          wait: 300,
        },
        {
          clickRole: ['radio', 'Til vinstri'],
        },
        {
          clickRole: ['button', 'Athuga'],
        },
        {
          wait: 600,
        },
        {
          clickRole: ['button', 'Næsta'],
        },
        {
          wait: 600,
        },
      ],
    },
    {
      name: 'Til baka í valmynd',
      steps: [
        {
          clickRole: ['button', 'Æfingahamur'],
        },
        {
          wait: 600,
        },
        {
          clickRole: ['button', 'Til baka'],
        },
        {
          wait: 600,
        },
      ],
    },
    // Jafnvægistilraunin (2026-12-24): the screen for the class lab Tilraun 2. Its states
    // stand last in the list, so every older state keeps its place and Firefox, which
    // replays every fourth by place, runs the older ones it ran before. Of these it takes
    // the second, sixth, tenth, fourteenth, eighteenth and twenty-second: the entry asked
    // for again, the ions, glass 2 predicted, the glass kept aside, glass 5 predicted and
    // the menu with the result on the card.
    {
      name: 'Jafnvægistilraunin — massi KSCN',
      steps: [...JAFN_OPEN, SETTLE],
      // The volume used in mL: the mass comes out a thousand times too large.
      loop: lausnTyped(JAFN_KSCN, '19,4'),
    },
    {
      // Letters where a number goes: asked for again, and no try is used.
      name: 'Jafnvægistilraunin — tala sem ekki er hægt að lesa',
      steps: [
        ...JAFN_OPEN,
        { fill: [lausnField(JAFN_KSCN), 'abc'] },
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Jafnvægistilraunin — massi járnsaltsins',
      steps: [...JAFN_TO_IRON, SETTLE],
      // The molar mass taken without the crystal water.
      loop: lausnTyped(JAFN_IRON, '4,84'),
    },
    {
      name: 'Jafnvægistilraunin — tómt bikarglas',
      steps: [...JAFN_TO_SOLUTION, SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — lausnin í bikarglasinu',
      steps: [...lausnActs(JAFN_TO_SOLUTION, 1), SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — jónirnar í lausninni',
      steps: [...JAFN_TO_IONS, SETTLE],
      // The first option is the right one here, so the loop picks the second.
      loop: lausnChoice(false, 2),
    },
    {
      name: 'Jafnvægistilraunin — fyrir dropana',
      steps: [...JAFN_TO_MIX, SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — lausnin orðin rauð',
      steps: [...lausnActs(JAFN_TO_MIX, 1), SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — rauði liturinn',
      steps: [...JAFN_TO_RED, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Jafnvægistilraunin — spá um glas 2',
      steps: [...JAFN_TO_GLASS2, SETTLE],
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Jafnvægistilraunin — glas 2 sýnt',
      steps: [
        ...JAFN_TO_GLASS2,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Jafnvægistilraunin — spá um glas 3',
      steps: [...JAFN_TO_GLASS3, SETTLE],
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Jafnvægistilraunin — Q og K',
      steps: [...JAFN_TO_Q, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Jafnvægistilraunin — glasið sem var tekið frá',
      steps: [...JAFN_TO_KEPT, SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — botnfallið',
      steps: [...JAFN_TO_PRECIPITATE, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Jafnvægistilraunin — spá um glas 4',
      steps: [...JAFN_TO_GLASS4, SETTLE],
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Jafnvægistilraunin — hliðrunin í glasi 4',
      steps: [...JAFN_TO_SILVER, SETTLE],
      loop: lausnChoice(),
    },
    {
      name: 'Jafnvægistilraunin — spá um glas 5',
      steps: [...JAFN_TO_GLASS5, SETTLE],
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Jafnvægistilraunin — glas 5 í vatnsbaðinu',
      steps: [
        ...JAFN_TO_GLASS5,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Jafnvægistilraunin — útvermið eða innvermið',
      steps: [...JAFN_TO_HEAT, SETTLE],
      // Two options, so one try: the second, a wrong one, prints the answer at once and the
      // way on is the result. It is the last item of the screen.
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[data-lab-controls] [role="radio"]:nth-of-type(2)' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Jafnvægistilraunin — niðurstaða',
      steps: [...JAFN_TO_RESULT, SETTLE],
    },
    {
      name: 'Jafnvægistilraunin — niðurstaðan á valmyndinni',
      steps: [
        ...JAFN_TO_RESULT,
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 600 },
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/syrufastinn': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // Nærmynd: the three dilutions, strong against weak, and the explore scene.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — þynning',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 600 }],
    },
    {
      name: 'Nærmynd — sterk og veik',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '3. Sterk sýra og veik'] },
        { wait: 600 },
      ],
    },
    {
      // By "Áfram", as a student goes: the last scene ends "Til baka í valmynd".
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 450 },
        { clickRole: ['button', 'Áfram'] },
        { wait: 600 },
      ],
    },
    // Kanna: three measurements, the guess, what the Ka column shows.
    {
      name: 'Kanna — þrjár mælingar',
      steps: [...SYRUFASTINN_MEASURED, { wait: 300 }],
    },
    {
      name: 'Kanna — spá',
      steps: [
        ...SYRUFASTINN_MEASURED,
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — spáin stóðst',
      steps: [...SYRUFASTINN_SEEN, { wait: 300 }],
    },
    {
      name: 'Kanna — spáin stóðst ekki',
      steps: [
        ...SYRUFASTINN_MEASURED,
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['radio', 'Ólík gildi, eftir styrk lausnarinnar'] },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — Ka-dálkurinn',
      steps: [...SYRUFASTINN_SEEN, WAIT_GUARD, { clickRole: ['button', 'Áfram'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — ICE-taflan',
      steps: [
        { clickRole: ['button', '1. Sýrufastajafnan'] },
        { clickRole: ['button', '2. ICE-taflan'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — 5 % reglan',
      steps: [
        { clickRole: ['button', '1. Sýrufastajafnan'] },
        { clickRole: ['button', '5. 5 % reglan'] },
        { wait: 300 },
      ],
    },
    {
      // The last step: its button says "Byrja", since practice follows.
      name: 'Hluti 1 — basar og sölt',
      steps: [
        { clickRole: ['button', '1. Sýrufastajafnan'] },
        { clickRole: ['button', '6. Basar og sölt'] },
        { wait: 300 },
      ],
    },
    // part 2: x first, which has to stand before its check and pH open.
    {
      name: 'Hluti 2 — skref 1 með vísbendingum',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Sýna útreikninginn (svarið telst þá ekki með)'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — skref 1, tómur reitur',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — skref 1, rangt x',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        { fill: ['#answer-x', '99'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // A second wrong x prints it, and the check on it and the pH field open.
      name: 'Hluti 2 — skref 1, x sýnt',
      steps: [...SYRUFASTINN_X_PRINTED, { wait: 300 }],
    },
    {
      name: 'Hluti 2 — skref 2 og 3, rétt x',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        // The first problem is fenól at 1,000 M: x = √(1,3 × 10⁻¹⁰ · 1) = 1,14 × 10⁻⁵.
        { fill: ['#answer-x', '1,14e-5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — skref 3, rangt pH',
      steps: [
        ...SYRUFASTINN_X_PRINTED,
        { fill: ['#answer-ph', '9,99'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — skref 3, pH sýnt',
      steps: [
        ...SYRUFASTINN_X_PRINTED,
        { fill: ['#answer-ph', '9,99'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — skref 3, rétt pH',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        { fill: ['#answer-x', '1,14e-5'] },
        { clickRole: ['button', 'Athuga'] },
        { fill: ['#answer-ph', '4,94'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    // part 3: one number a problem, a second try, then the answer.
    {
      name: 'Hluti 3 — dæmi 1, tómur reitur',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — dæmi 1, rangt svar',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        { fill: ['#apply-answer', '99'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — dæmi 1, svarið sýnt',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        { fill: ['#apply-answer', '99'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The second problem asks for Ka, so the two keys for a power of ten show.
      name: 'Hluti 3 — dæmi 2 (Ka), rangt svar',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        ...syrufastinnApplyWrong(1),
        { fill: ['#apply-answer', '99'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The first of the three where the five per cent rule fails.
      name: 'Hluti 3 — dæmi 8, nálgunin stenst ekki',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        ...syrufastinnApplyWrong(7),
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [
        { clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] },
        ...syrufastinnApplyWrong(9),
        { fill: ['#apply-answer', '99'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Kanna — mæling',
      steps: [{ clickRole: ['button', 'Kanna'] }],
      loop: {
        prompt: { css: 'main h2' },
        action: { role: 'button', name: '1,000 M' },
        answer: [],
        verdict: { css: 'tbody tr' },
        // The concentrations stay on screen with the new row, for the next one.
        next: { role: 'button', name: '0,500 M' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Kanna — spá um Ka-dálkinn',
      steps: [
        ...SYRUFASTINN_MEASURED,
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Sjá hvað gerist' },
        signature: { css: '[data-prediction-question]' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { text: 'Spáin stóð' },
        next: { role: 'button', name: 'Áfram' },
      },
    },
    {
      name: 'Hluti 1 — næsta skref',
      steps: [{ clickRole: ['button', '1. Sýrufastajafnan'] }, { wait: 300 }],
      loop: {
        // The section's name, which every step keeps: the six steps are one
        // reading, so a double press must leave the second step standing.
        prompt: { css: 'main h1' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        verdict: { text: 'ICE: byrjun, breyting, jafnvægi' },
        next: { role: 'button', name: 'Áfram' },
        // A teaching step: "Áfram" sits at its foot, one reading scroll down.
        scrollsToAction: 1,
        teachingFeedback: true,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — skref 1, x',
      steps: [{ clickRole: ['button', '2. pH veikrar sýru'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#answer-x', '99'] }],
        verdict: { css: '.feedback-panel' },
        // A wrong x has "Reyna aftur" and no way on: the check on x and the pH
        // are about x, so they wait for it.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            { fill: ['#answer-ph', '9,99'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ css: '[data-item-start]' }, { css: '#answer-x' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — skref 3, pH',
      steps: [
        { clickRole: ['button', '2. pH veikrar sýru'] },
        // The first problem is fenól at 1,000 M: x = 1,14 × 10⁻⁵. A right x
        // leaves the problem on screen with the check on x and the pH field.
        { fill: ['#answer-x', '1,14e-5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#answer-ph', '9,99'] }],
        // By its text: x's verdict is a panel too, until pH is checked.
        verdict: { text: 'x úr skrefi 1 er styrkur vetnisjóna' },
        next: { role: 'button', name: 'Næsta' },
        // pH is typed from x, which the check on x writes out above the field.
        typedTogether: [[{ text: 'Klofnunarhlutfallið er' }, { css: '#answer-ph' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — dæmi 1',
      steps: [{ clickRole: ['button', '3. Ka, Kb og klofnunarhlutfall'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#apply-answer', '99'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: '#apply-answer' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    // Sýrur, basar og pH: the practice before Ka. Last in the list, so that the sample
    // another browser replays of the screens above stays as it was.
    {
      name: 'Sýrur, basar og pH — spá um þynningu',
      steps: GRUNNUR_OPEN,
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Sýrur, basar og pH — þynningin sýnd',
      steps: [
        ...GRUNNUR_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Sýrur, basar og pH — 1 af 4, róteindir',
      steps: [...GRUNNUR_TO_PAGE1, { wait: 300 }],
    },
    {
      name: 'Sýrur, basar og pH — liður 1, val',
      steps: GRUNNUR_TO_PART1,
      loop: grunnurChoice(),
    },
    {
      name: 'Sýrur, basar og pH — liður 1, svarið sýnt',
      steps: [...GRUNNUR_TO_PART1, { css: GRUNNUR_RADIO }, ...GRUNNUR_AGAIN],
    },
    {
      name: 'Sýrur, basar og pH — liður 5, samoka pör merkt',
      steps: GRUNNUR_TO_PAIRS,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // One pair that belongs and one that does not: the longest of the three lines a
        // first wrong set of marks is told.
        answer: [
          { css: `${GRUNNUR_BOX}:nth-of-type(1)` },
          { css: `${GRUNNUR_BOX}:nth-of-type(2)` },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          // The marks stay for the second try. Næsta then opens part 2's page.
          steps: [WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 500 }],
          next: { role: 'button', name: 'Næsta' },
        },
        viewports: LAUSN_PHONES,
      },
    },
    {
      name: 'Sýrur, basar og pH — liður 5, svarið sýnt',
      steps: [
        ...GRUNNUR_TO_PAIRS,
        { css: `${GRUNNUR_BOX}:nth-of-type(1)` },
        { css: `${GRUNNUR_BOX}:nth-of-type(2)` },
        ...GRUNNUR_AGAIN,
      ],
    },
    {
      name: 'Sýrur, basar og pH — 2 af 4, Kw',
      steps: [...GRUNNUR_TO_PAGE2, { wait: 300 }],
    },
    {
      name: 'Sýrur, basar og pH — liður 7, [OH⁻] með tíuveldi',
      steps: GRUNNUR_TO_POWER,
      // Kw multiplied where it is divided: the slip the practice names.
      loop: grunnurTyped('2,000e-17'),
    },
    {
      name: 'Sýrur, basar og pH — liður 7, tómur reitur',
      steps: [...GRUNNUR_TO_POWER, { clickRole: ['button', 'Athuga'] }, { wait: 400 }],
    },
    {
      name: 'Sýrur, basar og pH — liður 7, svarið sýnt',
      steps: [...GRUNNUR_TO_POWER, { fill: [GRUNNUR_FIELD, '2,000e-17'] }, ...GRUNNUR_AGAIN],
    },
    {
      name: 'Sýrur, basar og pH — 3 af 4, pH-kvarðinn',
      steps: [...GRUNNUR_TO_PAGE3, { wait: 300 }],
    },
    {
      name: 'Sýrur, basar og pH — liður 9, á kvarðanum',
      steps: GRUNNUR_TO_PART3,
      loop: grunnurChoice(),
    },
    {
      name: 'Sýrur, basar og pH — liður 10, pH úr [H⁺]',
      steps: GRUNNUR_TO_PH,
      // The minus sign of the logarithm left out.
      loop: grunnurTyped('-3,52'),
    },
    {
      name: 'Sýrur, basar og pH — spá um títrun',
      steps: GRUNNUR_TO_TITRATION,
      loop: JAFN_PREDICTION,
    },
    {
      name: 'Sýrur, basar og pH — títrunin sýnd',
      steps: [
        ...GRUNNUR_TO_TITRATION,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        { wait: 400 },
      ],
    },
    {
      name: 'Sýrur, basar og pH — 4 af 4, sterkar sýrur',
      steps: [...GRUNNUR_TO_PAGE4, { wait: 300 }],
    },
    {
      name: 'Sýrur, basar og pH — liður 16, of margt merkt',
      steps: [
        ...GRUNNUR_TO_STRONG,
        { cssAll: GRUNNUR_BOX },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: 'Sýrur, basar og pH — liður 17, síðasti',
      steps: GRUNNUR_TO_LAST,
      loop: grunnurChoice(true),
    },
    {
      name: 'Sýrur, basar og pH — niðurstaða',
      steps: GRUNNUR_TO_RESULT,
    },
    {
      name: 'Sýrur, basar og pH — valmynd eftir umferð',
      steps: [
        ...GRUNNUR_TO_RESULT,
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 400 },
      ],
    },
    ...AUTUMN_ACIDS,
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/thermodynamics-predictor': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    {
      name: 'ΔG° og hitastig',
      steps: [{ clickRole: ['button', 'ΔG° og hitastig'] }, { wait: 300 }],
    },
    {
      // Past the umbreytingarhitastig the reaction is no longer spontaneous, and the
      // line that says what is left to try gives way to Byrja.
      name: 'ΔG° og hitastig — hátt hitastig, Byrja komið',
      steps: [
        { clickRole: ['button', 'ΔG° og hitastig'] },
        { fill: ['#thermo-discover-temp', '900'] },
        { wait: 300 },
      ],
    },
    {
      name: 'ΔG° og hitastig — Byrja opnar hluta 1',
      steps: [
        { clickRole: ['button', 'ΔG° og hitastig'] },
        { fill: ['#thermo-discover-temp', '900'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Byrja'] },
        { wait: 300 },
      ],
    },
    {
      name: 'ΔG° og K — skýring og sleði',
      steps: [
        { clickRole: ['button', '4. ΔG° og K'] },
        { fill: ['#thermo-gibbsk-dg', '-40'] },
        { wait: 300 },
      ],
    },
    {
      name: 'ΔG° og K — dæmi',
      steps: [...GIBBSK_OPEN, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Tala"]', '9'] },
          { fill: ['input[aria-label="Veldisvísir"]', '7'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
        typedTogether: [[{ css: '[data-gibbsk-given]' }, { css: 'input[aria-label="Tala"]' }]],
      },
    },
    {
      name: 'ΔG° og K — tómt svar',
      steps: [...GIBBSK_OPEN, WAIT_GUARD, { clickRole: ['button', 'Athuga'] }, { wait: 300 }],
    },
    {
      name: 'ΔG° og K — fyrra rangt svar',
      steps: [...GIBBSK_OPEN, ...GIBBSK_WRONG, { wait: 300 }],
    },
    {
      name: 'ΔG° og K — seinna rangt svar, svarið og lausnin',
      steps: [
        ...GIBBSK_OPEN,
        ...GIBBSK_WRONG,
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'ΔG° og K — skýringin lesin aftur í miðri umferð',
      steps: [
        ...GIBBSK_OPEN,
        ...gibbskPast(1),
        { clickRole: ['button', 'Skýring og sleði'] },
        { wait: 300 },
      ],
    },
    {
      // The sixth problem asks for ΔG° in one field.
      name: 'ΔG° og K — dæmi um ΔG°',
      steps: [...GIBBSK_OPEN, ...gibbskPast(5), { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#thermo-gibbsk-answer', '999'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typed: true,
        typedTogether: [[{ css: '[data-gibbsk-given]' }, { css: '#thermo-gibbsk-answer' }]],
      },
    },
    {
      name: 'ΔG° og K — niðurstaða',
      steps: [...GIBBSK_OPEN, ...gibbskPast(7, 'Sjá niðurstöður'), { wait: 300 }],
    },
    {
      name: 'Hluti 1 — dæmi',
      steps: [{ clickRole: ['button', '1. Reikna ΔG°'] }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#thermo-delta-g', '99999'] }, { clickRole: ['radio', 'Jafnvægi'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        // The line above the field holds ΔH°, T and ΔS° in the units the sum takes.
        typedTogether: [[{ css: '[data-thermo-setup]' }, { css: '#thermo-delta-g' }]],
        viewports: ['android', 'iphone', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 1 — svar slegið inn',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        { fill: ['#thermo-delta-g', '99999'] },
        { clickRole: ['radio', 'Jafnvægi'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — hitastigi breytt fyrir svar',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        { fill: ['input[aria-label="Hitastig í kelvinum"]', '650'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — ólæsilegt svar',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        { fill: ['#thermo-delta-g', 'abc'] },
        { clickRole: ['radio', 'Jafnvægi'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — fyrra rangt svar',
      steps: [{ clickRole: ['button', '1. Reikna ΔG°'] }, ...VARMA_WRONG, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — Reyna aftur',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        ...VARMA_WRONG,
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — seinna rangt svar, svarið og lausnin',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        ...VARMA_WRONG,
        ...VARMA_SECOND_WRONG,
        { wait: 300 },
      ],
    },
    {
      // With the answer out the slider moves again, and the bars and the graph follow it.
      name: 'Hluti 1 — sleðinn hreyfður eftir svar',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        ...VARMA_WRONG,
        ...VARMA_SECOND_WRONG,
        { fill: ['input[aria-label="Hitastig í kelvinum"]', '900'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — næsta dæmi',
      steps: [{ clickRole: ['button', '1. Reikna ΔG°'] }, ...varmaPast(1), { wait: 300 }],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        ...varmaPast(10, 'Sjá niðurstöður'),
        { wait: 300 },
      ],
    },
    {
      name: 'Valmynd með árangri',
      steps: [
        { clickRole: ['button', '1. Reikna ΔG°'] },
        ...varmaPast(10, 'Sjá niðurstöður'),
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — dæmi',
      steps: [{ clickRole: ['button', '2. Hvörf úr iðnaði og náttúru'] }, { wait: 300 }],
    },
    {
      // Part 3 adds a thought under each problem, below the answer: it is read by scrolling
      // and takes nothing from the screen the question and Athuga share.
      name: 'Hluti 3 — dæmi með umhugsunarefni',
      steps: [{ clickRole: ['button', '3. Hvað segir ΔG° okkur?'] }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#thermo-delta-g', '99999'] }, { clickRole: ['radio', 'Jafnvægi'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typedTogether: [[{ css: '[data-thermo-setup]' }, { css: '#thermo-delta-g' }]],
        viewports: ['android', 'iphone', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Keppnishamur — dæmi',
      steps: [{ css: '[data-mode-start="challenge-beginner"]' }, { wait: 300 }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#thermo-delta-g', '99999'] }, { clickRole: ['radio', 'Jafnvægi'] }],
        // One try: the answer, the reason and the two bars come with the verdict. On a
        // phone on its side that is taller than the screen, so it gets the weaker
        // landscape check and Næsta is a flick down.
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        typedTogether: [[{ css: '[data-thermo-setup]' }, { css: '#thermo-delta-g' }]],
        viewports: ['android', 'iphone'],
        typed: true,
      },
    },
    {
      name: 'Keppnishamur — rangt svar, svarið og lausnin',
      steps: [{ css: '[data-mode-start="challenge-beginner"]' }, ...VARMA_WRONG, { wait: 300 }],
    },
    {
      name: 'Keppnishamur — næsta dæmi',
      steps: [
        { css: '[data-mode-start="challenge-intermediate"]' },
        ...varmaPast(1),
        { wait: 300 },
      ],
    },
    { name: 'Gerist það af sjálfu sér? — ferlin sex', steps: SJALFGENGI_OPEN },
    {
      name: 'Gerist það af sjálfu sér? — röng regla um varmann',
      steps: [...SJALFGENGI_SORTED, { clickRole: ['button', 'Þau losa öll varma'] }],
    },
    {
      name: 'Gerist það af sjálfu sér? — hvorug reglan',
      steps: SJALFGENGI_SORTED,
      loop: sjalfgengiRule('Hvorugt á við um þau öll'),
    },
    { name: 'Gerist það af sjálfu sér? — eindirnar fjórar', steps: SJALFGENGI_BOXES },
    {
      name: 'Gerist það af sjálfu sér? — síðasta jafna uppsetningin',
      steps: [...SJALFGENGI_BOXES, ...sjalfgengiMoves(SJALFGENGI_SPLITS)],
      // Held sideways, the panel that explains the count is taller than the space beside the boxes.
      loop: {
        ...exploreFind({ css: `[data-particle="${SJALFGENGI_LAST}"]` }),
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Gerist það af sjálfu sér? — hundrað eindir, spáin sýnd',
      steps: SJALFGENGI_CROWD,
      // Held sideways, `Áfram` is 85 px under the verdict.
      loop: { ...EXPLORE_PREDICTION, viewports: ['android', 'iphone', 'se'] },
    },
    { name: 'Gerist það af sjálfu sér? — ísinn og herbergið', steps: SJALFGENGI_ICE },
    {
      name: 'Gerist það af sjálfu sér? — óreiða íssins ein sér',
      steps: [...SJALFGENGI_ROOMS, { clickRole: ['button', 'Þegar óreiða íssins vex'] }],
    },
    {
      name: 'Gerist það af sjálfu sér? — annað lögmálið',
      steps: SJALFGENGI_ROOMS,
      loop: sjalfgengiRule('Þegar óreiðan vex samtals'),
    },
    {
      name: 'Gerist það af sjálfu sér? — kælipokinn, spáin sýnd',
      steps: SJALFGENGI_PACK,
      loop: EXPLORE_PREDICTION,
    },
    { name: 'Gerist það af sjálfu sér? — ein tala um kerfið', steps: SJALFGENGI_ENERGY },
    {
      name: 'Gerist það af sjálfu sér? — formerkið á ΔG',
      steps: SJALFGENGI_FIVE,
      loop: sjalfgengiRule('Mínus'),
    },
    {
      name: 'Gerist það af sjálfu sér? — valmynd, Lokið',
      steps: [...SJALFGENGI_FIVE, { clickRole: ['button', 'Mínus'] }, ...EXPLORE_ONWARD, SETTLE],
    },
    { name: 'Formerki ΔS — skýring', steps: FORMERKI_OPEN },
    {
      name: 'Formerki ΔS — fyrsta jafnan, með myndinni',
      steps: FORMERKI_BYRJA,
      // The picture pushes Athuga under the smallest phone's screen: 90 px here, 16 on the fourth.
      loop: formerkiLoop(FORMERKI_DOWN, { viewports: ['android', 'iphone', 'landscape'] }),
    },
    {
      name: 'Formerki ΔS — vísbending opin',
      steps: [...FORMERKI_BYRJA, { clickRole: ['button', 'Vísbending'] }, SETTLE],
    },
    {
      name: 'Formerki ΔS — fyrra rangt svar, annar helmingurinn réttur',
      steps: [
        ...FORMERKI_BYRJA,
        ...formerkiPick('Mólum af gasi fjölgar', 'ΔS < 0'),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Formerki ΔS — Reyna aftur',
      steps: [
        ...FORMERKI_BYRJA,
        ...FORMERKI_DOWN,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        SETTLE,
      ],
    },
    {
      name: 'Formerki ΔS — seinna rangt svar, svarið og útreikningurinn',
      steps: [
        ...FORMERKI_BYRJA,
        ...FORMERKI_DOWN,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Formerki ΔS — jafnmörg mól af gasi',
      steps: formerkiPast(3),
      loop: formerkiLoop(FORMERKI_EVEN, { viewports: ['android', 'iphone', 'landscape'] }),
    },
    {
      name: 'Formerki ΔS — jafna án myndar',
      steps: formerkiPast(4),
      loop: formerkiLoop(FORMERKI_SOLID_GOES),
    },
    {
      name: 'Formerki ΔS — lengsta jafnan',
      steps: formerkiPast(10),
      loop: formerkiLoop(FORMERKI_UP),
    },
    { name: 'Formerki ΔS — niðurstaða', steps: [...formerkiPast(12), SETTLE] },
    {
      name: 'Formerki ΔS — valmynd með árangri',
      steps: [
        ...formerkiPast(12),
        WAIT_GUARD,
        { clickRole: ['button', 'Til baka í valmynd'] },
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/buffer-recipe-creator': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    // Nærmynd, a buffer beside water (2026-11-15): the two glasses, the buffer run out,
    // and the slider with NaOH chosen.
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — tvö glös',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 600 }],
    },
    {
      name: 'Nærmynd — stuðpúðinn er búinn',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '4. Stuðpúðinn er búinn'] },
        { wait: 600 },
      ],
    },
    {
      // By "Áfram", as a student goes: the last scene ends "Til baka í valmynd".
      name: 'Nærmynd — kannaðu sjálf/ur',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        ...Array.from({ length: 5 }, (): ScreenStep[] => [
          { clickRole: ['button', 'Áfram'] },
          { wait: 300 },
        ]).flat(),
        { clickRole: ['button', 'Natríumhýdroxíð, NaOH'] },
        { wait: 300 },
      ],
    },
    // Part 1 is a page to try things on: nothing is checked, and "Áfram" opens on target.
    {
      name: 'Hluti 1 — ekki stuðpúði',
      steps: [
        { clickRole: ['button', '1. Hugmyndin'] },
        { wait: 400 },
        // The first task opens with six of the acid and two of the base.
        { clickRole: ['button', 'Fjarlægja basasameind'] },
        { clickRole: ['button', 'Fjarlægja basasameind'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — markmiði náð og stuðpúðinn prófaður',
      steps: [
        { clickRole: ['button', '1. Hugmyndin'] },
        { wait: 400 },
        ...bufferBase(4),
        { clickRole: ['button', 'Sterk sýra: + 0,01 mól'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — niðurstaða',
      steps: [
        { clickRole: ['button', '1. Hugmyndin'] },
        { wait: 400 },
        // Base molecules to add or take away from what each task opens with.
        ...[4, 4, -2, -4, 3, 3].flatMap((change): ScreenStep[] => [
          ...bufferBase(change),
          WAIT_GUARD,
          { clickRole: ['button', 'Áfram'] },
        ]),
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — kynning',
      steps: [{ clickRole: ['button', '2. Henderson-Hasselbalch-jafnan'] }, { wait: 400 }],
    },
    {
      name: 'Hluti 2 — stefna, svarið gefið upp',
      steps: [
        ...BUFFER_PART2,
        { clickRole: ['radio', 'Lægra'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        { clickRole: ['radio', 'Jafnt'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — hlutfall, allar vísbendingar',
      steps: [
        ...BUFFER_PART2_RATIO,
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Vísbending'] },
        { wait: 300 },
      ],
    },
    {
      // The ratio upside down: the first verdict names the mistake.
      name: 'Hluti 2 — hlutfall, öfugt hlutfall',
      steps: [
        ...BUFFER_PART2_RATIO,
        { fill: ['#buffer-l2-ratio', '0,631'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — massi, mólin slegin inn',
      steps: [
        ...BUFFER_PART2_MASS,
        { fill: ['#buffer-l2-acid-mass', '0,0387'] },
        { fill: ['#buffer-l2-base-mass', '0,0613'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — massi, svarið gefið upp og útreikningur',
      steps: [
        ...BUFFER_PART2_MASS,
        { fill: ['#buffer-l2-acid-mass', '99'] },
        { fill: ['#buffer-l2-base-mass', '99'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — rétt svar og stuðpúðinn prófaður',
      steps: [
        ...BUFFER_PART2_MASS,
        { fill: ['#buffer-l2-acid-mass', '4,64'] },
        { fill: ['#buffer-l2-base-mass', '8,70'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — niðurstaða',
      steps: [
        ...BUFFER_PART2,
        ...(
          [
            ['Hærra', '1,585', '4,64', '8,70'],
            ['Hærra', '1,82', '2,13', '5,29'],
            ['Lægra', '0,355', '6,20', '2,78'],
            ['Hærra', '1,82', '1,63', '4,39'],
            ['Lægra', '0,631', '7,36', '5,49'],
          ] as const
        ).flatMap(([direction, ratio, acid, base], i): ScreenStep[] => [
          { clickRole: ['radio', direction] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l2-ratio', ratio] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l2-acid-mass', acid] },
          { fill: ['#buffer-l2-base-mass', base] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          WAIT_GUARD,
          { clickRole: ['button', i < 4 ? 'Næsta' : 'Sjá niðurstöður'] },
        ]),
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — kynning',
      steps: [{ clickRole: ['button', '3. Stuðpúði úr stofnlausnum'] }, { wait: 400 }],
    },
    {
      name: 'Hluti 3 — hlutfall, svarið gefið upp',
      steps: [
        ...BUFFER_PART3,
        { fill: ['#buffer-l3-ratio', '99'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — mól, víxluð',
      steps: [
        ...BUFFER_PART3_MOLES,
        { fill: ['#buffer-l3-acid-moles', '0,00613'] },
        { fill: ['#buffer-l3-base-moles', '0,00387'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — mól, svarið gefið upp og útreikningur',
      steps: [
        ...BUFFER_PART3_MOLES,
        { fill: ['#buffer-l3-acid-moles', '99'] },
        { fill: ['#buffer-l3-base-moles', '99'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — rúmmál í lítrum',
      steps: [
        ...BUFFER_PART3_VOLUMES,
        { fill: ['#buffer-l3-acid-volume', '0,00774'] },
        { fill: ['#buffer-l3-base-volume', '0,01226'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — rétt svar, uppskrift',
      steps: [
        ...BUFFER_PART3_VOLUMES,
        { fill: ['#buffer-l3-acid-volume', '7,74'] },
        { fill: ['#buffer-l3-base-volume', '12,26'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — niðurstaða',
      steps: [
        ...BUFFER_PART3,
        ...(
          [
            ['1,585', '0,00387', '0,00613', '7,74', '12,26'],
            ['1,82', '0,00887', '0,01613', '8,87', '16,13'],
            ['0,631', '0,01533', '0,00967', '15,33', '9,67'],
            ['1,738', '0,01461', '0,02539', '7,31', '12,69'],
            ['0,398', '0,07153', '0,02847', '143,05', '56,95'],
          ] as const
        ).flatMap(([ratio, acidMol, baseMol, acidMl, baseMl], i): ScreenStep[] => [
          { fill: ['#buffer-l3-ratio', ratio] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l3-acid-moles', acidMol] },
          { fill: ['#buffer-l3-base-moles', baseMol] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l3-acid-volume', acidMl] },
          { fill: ['#buffer-l3-base-volume', baseMl] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          WAIT_GUARD,
          { clickRole: ['button', i < 4 ? 'Næsta' : 'Sjá niðurstöður'] },
        ]),
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — blandan',
      steps: [{ clickRole: ['button', '1. Hugmyndin'] }, { wait: 400 }],
      loop: {
        // The task's own sentence: three tasks share a heading (the acetate pair).
        prompt: { css: '[data-item-start] + p' },
        action: { role: 'button', name: 'Bæta við basasameind' },
        answer: [],
        // Nothing is checked: the pH follows each tap, in the group the buttons are in.
        verdict: { css: '[data-ph]' },
        next: { role: 'button', name: 'Fjarlægja basasameind' },
        // On target, "Áfram" opens the next task from its top.
        advance: {
          steps: [...bufferBase(4), WAIT_GUARD],
          next: { role: 'button', name: 'Áfram' },
        },
        // The pH, the buttons that change it, how it lies and the way on, on one screen.
        together: [
          [
            { css: '[data-ph]' },
            { role: 'button', name: 'Bæta við basasameind' },
            { css: '[role="status"]' },
            { role: 'button', name: 'Áfram' },
          ],
        ],
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Hluti 2 — skref 1, stefna',
      steps: BUFFER_PART2,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ clickRole: ['radio', 'Lægra'] }],
        verdict: { css: '.feedback-panel' },
        // The ratio is worked from the direction, so a wrong one has no way on.
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { clickRole: ['radio', 'Hærra'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            { fill: ['#buffer-l2-ratio', '1,585'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            { fill: ['#buffer-l2-acid-mass', '99'] },
            { fill: ['#buffer-l2-base-mass', '99'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [
          [
            { text: 'Markmiðs-pH' },
            { css: '[role="radiogroup"]' },
            { role: 'button', name: 'Athuga' },
          ],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — skref 2, hlutfall',
      steps: BUFFER_PART2,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // From the puzzle's arrival: the direction right, then the ratio wrong.
        answer: [
          { clickRole: ['radio', 'Hærra'] },
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l2-ratio', '99'] },
          WAIT_GUARD,
        ],
        // By its text: the direction's verdict is a panel too, until the ratio is checked.
        verdict: { text: 'Hlutfallið er 10 í veldinu pH − pKa' },
        next: { role: 'button', name: 'Reyna aftur' },
        // The ratio is typed from the two numbers the direction's verdict repeats.
        typedTogether: [
          [{ text: 'Markmiðs-pH (7,40) er hærra en pKa (7,20)' }, { css: '#buffer-l2-ratio' }],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 2 — skref 3, massi',
      steps: BUFFER_PART2,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // From the puzzle's arrival: the direction and the ratio right, then the masses wrong.
        answer: [
          { clickRole: ['radio', 'Hærra'] },
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l2-ratio', '1,585'] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l2-acid-mass', '99'] },
          { fill: ['#buffer-l2-base-mass', '99'] },
          WAIT_GUARD,
        ],
        verdict: { text: 'Massi sýrunnar er of mikill' },
        next: { role: 'button', name: 'Næsta' },
        // The masses are typed from the ratio, which the step before left written above.
        typedTogether: [[{ text: 'Hlutfallið [Basi]/[Sýra] er' }, { css: '#buffer-l2-base-mass' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — skref 1, hlutfall',
      steps: BUFFER_PART3,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ fill: ['#buffer-l3-ratio', '99'] }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Reyna aftur' },
        advance: {
          steps: [
            { fill: ['#buffer-l3-ratio', '1,585'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            { fill: ['#buffer-l3-acid-moles', '0,00387'] },
            { fill: ['#buffer-l3-base-moles', '0,00613'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
            { fill: ['#buffer-l3-acid-volume', '99'] },
            { fill: ['#buffer-l3-base-volume', '99'] },
            WAIT_GUARD,
            { clickRole: ['button', 'Athuga'] },
          ],
          next: { role: 'button', name: 'Næsta' },
        },
        together: [[{ text: 'Markmiðs-pH' }, { css: '#buffer-l3-ratio' }]],
        // The method box writes both numbers out right above the field.
        typedTogether: [[{ text: 'Hér: hlutfall' }, { css: '#buffer-l3-ratio' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — skref 2, mól',
      steps: BUFFER_PART3,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // From the puzzle's arrival: the ratio right, then the moles wrong.
        answer: [
          { fill: ['#buffer-l3-ratio', '1,585'] },
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l3-acid-moles', '99'] },
          { fill: ['#buffer-l3-base-moles', '99'] },
          WAIT_GUARD,
        ],
        verdict: { text: 'Mól sýru eru of mörg' },
        next: { role: 'button', name: 'Reyna aftur' },
        // The moles are typed from the ratio, which the step before left written above.
        typedTogether: [
          [{ text: 'Hlutfallið [Basi]/[Sýra] er' }, { css: '#buffer-l3-base-moles' }],
        ],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — skref 3, rúmmál',
      steps: BUFFER_PART3,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        // From the puzzle's arrival: the ratio and the moles right, then the volumes wrong.
        answer: [
          { fill: ['#buffer-l3-ratio', '1,585'] },
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l3-acid-moles', '0,00387'] },
          { fill: ['#buffer-l3-base-moles', '0,00613'] },
          WAIT_GUARD,
          { clickRole: ['button', 'Athuga'] },
          { fill: ['#buffer-l3-acid-volume', '99'] },
          { fill: ['#buffer-l3-base-volume', '99'] },
          WAIT_GUARD,
        ],
        verdict: { text: 'Rúmmál sýrunnar er of mikið' },
        next: { role: 'button', name: 'Næsta' },
        // The volumes are typed from the moles, which the step before left written above.
        typedTogether: [[{ text: 'Mól sýru:' }, { css: '#buffer-l3-base-volume' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    // The two practices (2026-12-24), last in the list: Firefox replays every fourth state.
    {
      name: 'Er þetta stuðpúði? — hvað þarf stuðpúði',
      steps: blandaPage('sort'),
    },
    {
      name: 'Er þetta stuðpúði? — fyrsta glasið',
      steps: BLANDA_GLASSES,
      loop: BLANDA_GLASS_LOOP,
    },
    {
      name: 'Er þetta stuðpúði? — saltsýra, prófið og skýringin',
      steps: [
        ...blandaGlass(1),
        { css: BLANDA_RADIO },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      // The tallest of the eight explanations.
      name: 'Er þetta stuðpúði? — hálfhlutleyst ediksýra',
      steps: blandaGlass(5),
      loop: BLANDA_GLASS_LOOP,
    },
    {
      name: 'Er þetta stuðpúði? — niðurstaða',
      steps: [
        ...blandaGlass(7),
        { css: BLANDA_RADIO },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Stuðpúði eftir pöntun — hvað þolir stuðpúði',
      steps: blandaPage('order'),
    },
    {
      // The two forms the wrong way round: pH rises when an acid is added.
      name: 'Stuðpúði eftir pöntun — sýru bætt í stuðpúða',
      steps: BLANDA_ORDERS,
      loop: blandaTyped([{ fill: [BLANDA_FIELD, '4,92'] }], '[data-item-start]', BLANDA_FIELD),
    },
    {
      name: 'Stuðpúði eftir pöntun — ólæsilegt svar',
      steps: [
        ...BLANDA_ORDERS,
        { fill: [BLANDA_FIELD, 'fimm'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Stuðpúði eftir pöntun — þrír stuðpúðar',
      steps: BLANDA_TO_CAPACITY,
      loop: blandaChoice(2),
    },
    {
      name: 'Stuðpúði eftir pöntun — þrír stuðpúðar, svarið og taflan',
      steps: [...BLANDA_TO_CAPACITY, { css: `${BLANDA_RADIO}:nth-of-type(3)` }, ...BLANDA_AGAIN],
    },
    {
      name: 'Stuðpúði eftir pöntun — hvað þarf að ákveða',
      steps: BLANDA_TO_PAGE2,
    },
    {
      name: 'Stuðpúði eftir pöntun — parið',
      steps: BLANDA_TO_PAIR,
      loop: blandaChoice(1),
    },
    {
      // Upside down.
      name: 'Stuðpúði eftir pöntun — hlutfallið',
      steps: BLANDA_TO_RATIO,
      loop: blandaTyped([{ fill: [BLANDA_FIELD, '0,55'] }], '[data-order-card]', BLANDA_FIELD),
    },
    {
      // The right ratio and too little of both forms.
      name: 'Stuðpúði eftir pöntun — uppskriftin',
      steps: BLANDA_TO_RECIPE,
      loop: blandaTyped(
        [{ fill: [BLANDA_FIELD, '0,010'] }, { fill: [BLANDA_BASE_FIELD, '0,018'] }],
        '[data-order-card]',
        BLANDA_BASE_FIELD
      ),
    },
    {
      name: 'Stuðpúði eftir pöntun — seinni pöntun, uppskrift gefin upp',
      steps: [
        ...BLANDA_TO_RECIPE2,
        { fill: [BLANDA_FIELD, '0,10'] },
        { fill: [BLANDA_BASE_FIELD, '0,10'] },
        ...BLANDA_AGAIN,
      ],
    },
    {
      name: 'Stuðpúði eftir pöntun — niðurstaða',
      steps: [
        ...BLANDA_TO_RECIPE2,
        { fill: [BLANDA_FIELD, '0,10'] },
        { fill: [BLANDA_BASE_FIELD, '0,10'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/leysnijafnvaegi': [
    {
      name: 'Valmynd',
      steps: [{ wait: 300 }],
    },
    ...naermyndPrediction(NAERMYND_BY_NAME, HESS_KANNA_PREDICTION),
    {
      name: 'Nærmynd — mettuð lausn',
      steps: [...naermyndScenes(NAERMYND_BY_NAME), { wait: 600 }],
    },
    {
      name: 'Nærmynd — blöndun',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '3. Tveimur lausnum blandað saman'] },
        { wait: 600 },
      ],
    },
    {
      name: 'Nærmynd — Mohr-títrun, rautt',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', '4. Mohr-títrun'] },
        { fill: ['#mohr-ag', '-4.5'] },
        { wait: 600 },
      ],
    },
    {
      // By "Áfram", as a student goes: the last scene ends "Til baka í valmynd".
      name: 'Nærmynd — síðasta sena með Áfram',
      steps: [
        ...naermyndScenes(NAERMYND_BY_NAME),
        { wait: 600 },
        { clickRole: ['button', 'Áfram'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        { wait: 600 },
      ],
    },
    {
      // Nothing is moved yet: the foot says what is left to try, and has no button.
      name: 'Hve mikið leysist? — opnað',
      steps: [{ clickRole: ['button', 'Hve mikið leysist?'] }, { wait: 300 }],
    },
    {
      name: 'Hve mikið leysist? — sleðinn færður',
      steps: [
        { clickRole: ['button', 'Hve mikið leysist?'] },
        { fill: ['input[type=range]', '3'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hve mikið leysist? — AgI í mestu samjón',
      steps: [
        { clickRole: ['button', 'Hve mikið leysist?'] },
        { clickRole: ['button', 'AgI'] },
        { fill: ['input[type=range]', '4'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Valmynd — Kanna lokið',
      steps: [
        { clickRole: ['button', 'Hve mikið leysist?'] },
        { fill: ['input[type=range]', '3'] },
        WAIT_GUARD,
        // "Áfram" opens part 1; the menu is one step back, by the bar.
        { clickRole: ['button', 'Áfram'] },
        { clickRole: ['button', 'Til baka'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 1 — fyrsta skref',
      steps: [{ clickRole: ['button', '1. Frá Ksp til mólarleysni'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 1 — öll skref og samjónahrif',
      steps: [
        { clickRole: ['button', '1. Frá Ksp til mólarleysni'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — fyrsta dæmi',
      steps: [{ clickRole: ['button', '2. Reikna mólarleysni og Ksp'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 2 — tómt svar',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — fyrra rangt svar',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...LEYSNI_WRONG,
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — seinna rangt svar, svarið sýnt',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...LEYSNI_WRONG,
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The first problem is CuCO₃: s = 1,5 × 10⁻⁵ M.
      name: 'Hluti 2 — rétt svar',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        { fill: ['input[aria-label="Tala"]', '1,5'] },
        { fill: ['input[aria-label="Veldisvísir"]', '-5'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The fourth problem is CaF₂, the first 1:2 salt. √Ksp is 6,24 × 10⁻⁶: the
      // first verdict names that slip and keeps the answer.
      name: 'Hluti 2 — 1:2 salt, kvaðratrótin',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...leysniPart2Past(3),
        { fill: ['input[aria-label="Tala"]', '6,24'] },
        { fill: ['input[aria-label="Veldisvísir"]', '-6'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — 1:2 salt, svarið sýnt',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...leysniPart2Past(3),
        { fill: ['input[aria-label="Tala"]', '6,24'] },
        { fill: ['input[aria-label="Veldisvísir"]', '-6'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 2 — niðurstaða',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...leysniPart2Past(10, 'Sjá niðurstöður'),
        { wait: 300 },
      ],
    },
    {
      name: 'Valmynd — niðurstaða á spjaldi',
      steps: [
        { clickRole: ['button', '2. Reikna mólarleysni og Ksp'] },
        ...leysniPart2Past(10, 'Sjá niðurstöður'),
        { clickRole: ['button', 'Til baka í valmynd'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — myndast botnfall?',
      steps: [{ clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] }, { wait: 300 }],
    },
    {
      name: 'Hluti 3 — spá valin',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        { clickRole: ['radio', 'Já, Q'] },
        { wait: 300 },
      ],
    },
    {
      // A yes or no has one try: the answer and the working come with the verdict.
      name: 'Hluti 3 — endurgjöf eftir rétta spá',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        { clickRole: ['radio', 'Já, Q'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — endurgjöf eftir ranga spá',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        { clickRole: ['radio', 'Nei, Q'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The fourth item mixes unequal volumes.
      name: 'Hluti 3 — ójöfn rúmmál, endurgjöf',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...leysniPart3Past(3),
        { clickRole: ['radio', 'Nei, Q'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // Six problems count. The result offers the two orders of precipitation, as Ítarefni.
      name: 'Hluti 3 — niðurstaða með ítarefni í boði',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_PART3_RESULT,
        SETTLE,
      ],
    },
    {
      name: 'Hluti 3 — ítarefni, röð tveggja',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_PART3_EXTRAS,
      ],
    },
    {
      // The first Ítarefni item is the Mohr pair: an order of two is one of two, so one try.
      name: 'Hluti 3 — röð tveggja, endurgjöf',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_PART3_EXTRAS,
        { clickRole: ['button', 'Ag₂CrO₄'] },
        { clickRole: ['button', 'AgCl'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The last item orders three carbonates: a wrong first try gets the method.
      name: 'Hluti 3 — röð þriggja, fyrra svar',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_THREE_WRONG,
        { wait: 300 },
      ],
    },
    {
      name: 'Hluti 3 — röð þriggja, svarið sýnt',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_THREE_WRONG,
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      // The Ítarefni items lead back to the result of the six counted ones.
      name: 'Hluti 3 — niðurstaða eftir ítarefni',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_THREE_WRONG,
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        { wait: 300 },
      ],
    },
    {
      name: 'Hve mikið leysist? — salt valið',
      steps: [{ clickRole: ['button', 'Hve mikið leysist?'] }],
      loop: {
        prompt: { css: 'main h2' },
        // Picking a salt brings its card on screen with the list, and focus to
        // the card; the list stays in view for the next pick. The verdict is
        // the card's Ksp and molar solubility, whichever salt is picked: the
        // pick moves the list, so a second tap of a double tap can land on a
        // neighbouring salt, which is a second pick, not a skipped answer.
        action: { role: 'button', name: 'AgBr' },
        answer: [],
        verdict: { css: 'main dl' },
        next: { role: 'button', name: 'AgI' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 1 — næsta skref',
      steps: [{ clickRole: ['button', '1. Frá Ksp til mólarleysni'] }, { wait: 300 }],
      loop: {
        // The section's name, which every step keeps: the four rungs are one
        // reading, so a double press must leave the second rung standing.
        prompt: { css: 'main h1' },
        action: { role: 'button', name: 'Áfram' },
        answer: [],
        verdict: { text: 'Hver jón fer í veldi' },
        next: { role: 'button', name: 'Áfram' },
        // A teaching step: "Áfram" sits at the foot of the rungs, one reading
        // scroll down.
        scrollsToAction: 1,
        teachingFeedback: true,
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 2 — dæmi 1',
      steps: [{ clickRole: ['button', '2. Reikna mólarleysni og Ksp'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { fill: ['input[aria-label="Tala"]', '9'] },
          { fill: ['input[aria-label="Veldisvísir"]', '-1'] },
        ],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        together: [[{ css: '[data-item-start]' }, { css: 'input[aria-label="Tala"]' }]],
        viewports: ['android', 'iphone', 'se', 'landscape'],
        typed: true,
      },
    },
    {
      name: 'Hluti 3 — dæmi 1',
      steps: [{ clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] }],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [{ css: '[role="radio"]' }],
        verdict: { css: '.feedback-panel' },
        next: { role: 'button', name: 'Næsta' },
        viewports: ['android', 'iphone', 'se', 'landscape'],
      },
    },
    {
      name: 'Hluti 3 — röð þriggja',
      steps: [
        { clickRole: ['button', '3. Botnfall þegar lausnum er blandað'] },
        ...LEYSNI_PART3_TWO_PAST,
      ],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Athuga' },
        answer: [
          { clickRole: ['button', 'CaCO₃'] },
          { clickRole: ['button', 'SrCO₃'] },
          { clickRole: ['button', 'FeCO₃'] },
        ],
        verdict: { css: '.feedback-panel' },
        // The last Ítarefni item: the way on is back to the result.
        next: { role: 'button', name: 'Sjá niðurstöður' },
      },
    },
    {
      name: 'Hvenær myndast botnfall? — spá um botnfall',
      steps: BOTNFALL_OPEN,
      loop: BOTNFALL_PREDICTION,
    },
    {
      name: 'Hvenær myndast botnfall? — eftir spána',
      steps: [
        ...BOTNFALL_OPEN,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    { name: 'Hvenær myndast botnfall? — glösin sextán', steps: BOTNFALL_GRID },
    {
      name: 'Hvenær myndast botnfall? — fjögur glös blönduð',
      steps: BOTNFALL_FOUR,
      loop: botnfallLoop('Blanda hin glösin'),
    },
    {
      name: 'Hvenær myndast botnfall? — öll glösin blönduð',
      steps: [...BOTNFALL_ALL, SETTLE],
    },
    {
      name: 'Hvenær myndast botnfall? — raðað eftir summu',
      steps: [...BOTNFALL_SORT, { clickRole: ['button', '[Ag⁺] + [Cl⁻]'] }],
    },
    {
      name: 'Hvenær myndast botnfall? — raðað eftir margfeldi',
      steps: BOTNFALL_SORT,
      loop: botnfallLiveLoop('[Ag⁺] · [Cl⁻]'),
    },
    {
      name: 'Hvenær myndast botnfall? — margfeldið ræður',
      steps: [...BOTNFALL_PRODUCT, SETTLE],
    },
    {
      name: 'Hvenær myndast botnfall? — leit að mörkunum',
      steps: BOTNFALL_NEARLY,
      loop: botnfallLiveLoop('2,0'),
    },
    {
      name: 'Hvenær myndast botnfall? — mörkin fundin',
      steps: [...BOTNFALL_NEARLY, botnfallStep(5), SETTLE],
    },
    {
      name: 'Hvenær myndast botnfall? — spá um meira silfur',
      steps: BOTNFALL_LAST,
      loop: { ...BOTNFALL_PREDICTION, viewports: ['android', 'iphone'] },
    },
    {
      name: 'Hvenær myndast botnfall? — hundrað sinnum meira silfur',
      steps: [
        ...BOTNFALL_LAST,
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    ...AUTUMN_SALTS,
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/lotubundnir-eiginleikar': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — fyrri spá',
      steps: [...openPart('kanna')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — hvað gerist við kalíum',
      steps: [
        ...partPredicted('kanna', 1),
        { css: '[role="radio"]' },
        { clickRole: ['button', 'Sjá hvað gerist'] },
        SETTLE,
      ],
    },
    {
      name: 'Kanna — leit að tölu sem fylgir stærðinni',
      steps: [...partPredicted('kanna', 2)],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Róteindir − kjarnarafeindir' },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...partPredicted('kanna', 2),
        { clickRole: ['button', 'Róteindir − kjarnarafeindir'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        SETTLE,
      ],
    },
    {
      name: '1. Virk kjarnhleðsla — kennsla',
      steps: [...openPart('hledsla')],
    },
    {
      name: '1. Virk kjarnhleðsla — ein tala',
      steps: [...startPart('hledsla')],
      loop: typedItem('8'),
    },
    {
      name: '1. Virk kjarnhleðsla — hvort er minna',
      steps: [...startPart('hledsla'), ...pastItems(itemNumbers('1'))],
      loop: itemLoop([{ clickRole: ['radio', 'Be, því það hefur færri rafeindir'] }]),
    },
    {
      name: '1. Virk kjarnhleðsla — tvær tölur og svarið',
      steps: [
        ...startPart('hledsla'),
        ...pastItems(
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE
        ),
        ...itemTwice(itemNumbers('3', '1')),
      ],
    },
    {
      name: '2. Regla Slaters — kennsla',
      steps: [...openPart('slater')],
    },
    {
      name: '2. Regla Slaters — rafeindum raðað',
      steps: [...startPart('slater')],
      loop: typedItem('6', '2', '0'),
    },
    {
      name: '2. Regla Slaters — reiknað',
      steps: [...startPart('slater'), ...pastItems(itemNumbers('1', '1', '1'))],
      loop: typedItem('6,25'),
    },
    {
      name: '2. Regla Slaters — takmörk',
      steps: [
        ...startPart('slater'),
        ...pastItems(...[0, 1, 2, 3].flatMap(() => [itemNumbers('1', '1', '1'), itemNumbers('1')])),
        ...ITEM_CHOICE,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: '3. Línurit — punktar settir',
      steps: [...openPart('linurit')],
      loop: itemLoop(lotuPlot(6, 8, 10)),
    },
    {
      name: '3. Línurit — hvar lendir Na',
      steps: [...openPart('linurit'), ...pastItems(lotuPlot(6, 8, 10))],
      loop: itemLoop([{ clickRole: ['radio', 'Einu ofar en Ne'] }]),
    },
    {
      name: '3. Línurit — seinni lotan og svarið',
      steps: [
        ...openPart('linurit'),
        ...pastItems(lotuPlot(6, 8, 10), ITEM_CHOICE, lotuPlot(6, 8, 10), ITEM_CHOICE),
        ...itemTwice(lotuPlot(11, 14, 18)),
      ],
    },
    {
      name: '3. Línurit — ómerktar línur',
      steps: [...LOTU_TO_LETTERS],
      // Four lines have to be told apart, so the graph keeps its height on a small phone.
      loop: itemLoop([{ clickRole: ['radio', 'Lína A'] }], { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Línurit — útskýrt með eigin orðum',
      steps: [
        ...LOTU_TO_LETTERS,
        ...pastItems(ITEM_CHOICE, ITEM_CHOICE, ITEM_CHOICE),
        ...ITEM_CHOICE,
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sjá niðurstöður'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Sýna dæmi um svar'] },
        { clickRole: ['button', 'Sýna dæmi um svar'] },
      ],
    },
    {
      name: '4. Stærð — kennsla',
      steps: [...openPart('staerd')],
    },
    {
      name: '4. Stærð — lengd tengis',
      steps: [...startPart('staerd')],
      loop: typedItem('398'),
    },
    {
      name: '4. Stærð — atómum raðað',
      steps: [...startPart('staerd'), ...pastItems(itemNumbers('1'), itemNumbers('1'))],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: '4. Stærð — hvor kúlan er málmur',
      steps: [...startPart('staerd'), ...pastItems(itemNumbers('1'), itemNumbers('1'), ITEM_ORDER)],
      loop: itemLoop([{ clickRole: ['radio', 'B, því það stækkar'] }]),
    },
    {
      name: '5. Jónunarorka og rafeindasækni — kennsla',
      steps: [...openPart('orka')],
    },
    {
      name: '5. Jónunarorka og rafeindasækni — jafna',
      steps: [...startPart('orka')],
      loop: itemLoop([{ clickRole: ['radio', 'K(g) + e⁻ → K⁻(g)'] }]),
    },
    {
      name: '5. Jónunarorka og rafeindasækni — stökkið',
      steps: [...startPart('orka'), ...pastItems(ITEM_CHOICE, ITEM_ORDER)],
      loop: typedItem('4'),
    },
    {
      name: '5. Jónunarorka og rafeindasækni — sink og gallíum',
      steps: [...startPart('orka'), ...pastItems(ITEM_CHOICE, ITEM_ORDER, itemNumbers('1'))],
      loop: itemLoop([{ clickRole: ['radio', 'Kjarni Ga hefur færri róteindir'] }]),
    },
    {
      name: '6. Málmar og oxíð — kennsla',
      steps: [...openPart('oxid')],
    },
    {
      name: '6. Málmar og oxíð — frumefnum raðað',
      steps: [...startPart('oxid')],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: '6. Málmar og oxíð — hvaða oxíð gerir súrt',
      steps: [...startPart('oxid'), ...pastItems(ITEM_ORDER, ITEM_CHOICE, ITEM_CHOICE)],
      loop: itemLoop([{ clickRole: ['radio', 'CaO'] }]),
    },
    {
      name: '6. Málmar og oxíð — tvö glös og svarið',
      steps: [
        ...startPart('oxid'),
        ...pastItems(
          ITEM_ORDER,
          ITEM_CHOICE,
          ITEM_CHOICE,
          ITEM_CHOICE,
          ITEM_CHOICE,
          ITEM_CHOICE,
          ITEM_ORDER,
          ITEM_CHOICE
        ),
        ...ITEM_CHOICE,
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Óþekkt frumefni — fyrsta',
      steps: [...openPart('othekkt')],
      loop: itemLoop([tableSquare(35)]),
    },
    {
      name: 'Óþekkt frumefni — svarið',
      steps: [...openPart('othekkt'), ...itemTwice([tableSquare(35)])],
    },
    {
      name: 'Óþekkt frumefni — fleiri en eitt passar',
      steps: [
        ...openPart('othekkt'),
        ...pastItems(...Array.from({ length: 6 }, () => [tableSquare(35)])),
        tableSquare(55),
        { clickRole: ['button', 'Athuga'] },
        SETTLE,
      ],
    },
    {
      name: 'Ljós frá örvuðum rafeindum — rafeind fellur',
      steps: [...openPart('ljos')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Ljós frá örvuðum rafeindum — stærri orkumunur',
      steps: [...partPredicted('ljos', 1)],
      loop: PART_PREDICTION,
    },
    {
      name: 'Ljós frá örvuðum rafeindum — leit að natríum',
      steps: [...LOTU_NEARLY],
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: 'Auka orkumuninn' },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
        viewports: ['android', 'iphone', 'se'],
      },
    },
    {
      name: 'Ljós frá örvuðum rafeindum — ónefndur málmur',
      steps: [...LOTU_TO_LAST_LIGHT],
      loop: PART_PREDICTION,
    },
    {
      name: 'Ljós frá örvuðum rafeindum — lok',
      steps: [...LOTU_TO_LAST_LIGHT, ...VARMABEKKUR_PREDICT, SETTLE],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/lifraen-efnahvorf': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — fyrri spá',
      steps: [...sectionOpen('kanna')],
      loop: SECTION_PREDICTION,
    },
    {
      name: 'Kanna — seinni spá',
      steps: [...sectionPredicted('kanna', 1)],
      loop: SECTION_PREDICTION,
    },
    {
      name: 'Kanna — leit, tvö sem hvarfast ekki',
      steps: [...sectionPredicted('kanna', 2), ...pressNames('HBr', '(CH₃)₃C⁺')],
    },
    {
      name: 'Kanna — leit, síðasta efnið hvarfast',
      steps: HVORF_FIVE_REACTED,
      loop: askedLoop(
        { role: 'button', name: 'H⁺' },
        'Annað er neikvætt hlaðið og hitt jákvætt hlaðið'
      ),
    },
    {
      name: 'Kanna — hvað þarf til, svar sem stenst ekki',
      steps: [
        ...HVORF_ALL_REACTED,
        { clickRole: ['radio', 'Annað er neikvætt hlaðið og hitt jákvætt hlaðið'] },
      ],
      loop: ruleLoop(HVORF_RULE),
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...HVORF_ALL_REACTED,
        { clickRole: ['radio', HVORF_RULE] },
        WAIT_GUARD,
        { clickRole: ['button', 'Áfram'] },
        SETTLE,
      ],
    },
    {
      name: '1. Kjarnsækin og rafsækin efni — kennsla',
      steps: [...sectionOpen('hver')],
    },
    {
      name: '1. Kjarnsækin og rafsækin efni — OH⁻',
      steps: [...sectionOpen('hver'), ...SECTION_START],
      loop: sectionLoop([{ css: '[role="radio"]:nth-child(2)' }]),
    },
    {
      name: '1. Kjarnsækin og rafsækin efni — katjón',
      steps: [...sectionOpen('hver'), ...SECTION_START, ...sectionPast(HVORF_FIRST)],
      loop: sectionLoop(HVORF_FIRST, { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Kjarnsækin og rafsækin efni — vísbending og svar',
      steps: [
        ...sectionOpen('hver'),
        ...SECTION_START,
        ...sectionPast(HVORF_FIRST),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(HVORF_FIRST),
      ],
    },
    {
      name: '2. Sveigðar örvar — kennsla',
      steps: [...sectionOpen('orvar'), { clickRole: ['button', 'Ein'] }],
    },
    {
      name: '2. Sveigðar örvar — HCl gefur róteind',
      steps: [...sectionOpen('orvar'), ...SECTION_START],
      loop: sectionLoop([hvorfAtom('O'), hvorfAtom('H')]),
    },
    {
      name: '2. Sveigðar örvar — but-2-en og HBr',
      steps: HVORF_TO_BUTENE,
      loop: sectionLoop([hvorfBond('b-c'), hvorfAtom('H')], { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Sveigðar örvar — svarið',
      steps: [...HVORF_TO_BUTENE, ...sectionTwice([hvorfBond('b-c'), hvorfAtom('H')])],
    },
    {
      name: '3. Kjarnsækin skiptihvörf — spá',
      steps: [...sectionOpen('skipti')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '3. Kjarnsækin skiptihvörf — kennsla',
      steps: [...sectionPredicted('skipti', 1)],
    },
    {
      name: '3. Kjarnsækin skiptihvörf — 1-brómbútan',
      steps: [...sectionPredicted('skipti', 1), ...SECTION_START],
      loop: sectionLoop(hvorfMarks(0, 0, 0)),
    },
    {
      name: '3. Kjarnsækin skiptihvörf — ester',
      steps: HVORF_TO_ESTER,
      loop: sectionLoop(hvorfMarks(0, 0, 0), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Kjarnsækin skiptihvörf — svarið',
      steps: [...HVORF_TO_ESTER, ...sectionTwice(hvorfMarks(0, 0, 0))],
    },
    {
      name: '4. SN1 og SN2 — fyrri spá',
      steps: [...sectionOpen('leidir')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '4. SN1 og SN2 — seinni spá',
      steps: [...sectionPredicted('leidir', 1)],
      loop: SECTION_PREDICTION,
    },
    {
      name: '4. SN1 og SN2 — hraðinn við hvern CH₃-hóp',
      steps: HVORF_ALL_RATES,
      loop: {
        prompt: { css: '[data-item-start]' },
        action: { role: 'button', name: '3' },
        answer: [],
        verdict: { css: '[data-found]' },
        next: { role: 'button', name: 'Áfram' },
        focusStays: true,
        viewports: ['android', 'iphone'],
      },
    },
    {
      name: '4. SN1 og SN2 — kennsla',
      steps: HVORF_PATHS_START.slice(0, -2),
    },
    {
      name: '4. SN1 og SN2 — 1°, 2° eða 3°',
      steps: HVORF_PATHS_START,
      loop: sectionLoop(HVORF_FIRST, { signature: undefined }),
    },
    {
      name: '4. SN1 og SN2 — hvor leiðin og hvers vegna',
      steps: [...HVORF_PATHS_START, ...sectionPast(HVORF_FIRST, HVORF_FIRST)],
      loop: sectionLoop([{ clickRole: ['radio', 'SN2, því katjónin er stöðug'] }], {
        signature: undefined,
      }),
    },
    {
      name: '5. Hvörf á bensenhring — spá',
      steps: [...sectionOpen('bensen')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '5. Hvörf á bensenhring — hvert hver hópur sendir',
      steps: [...sectionPredicted('bensen', 1), ...pressNames('CH₃')],
    },
    {
      name: '5. Hvörf á bensenhring — regla sem stenst ekki',
      steps: [...HVORF_ALL_GROUPS, { clickRole: ['radio', 'Það er súrefni í þeim'] }],
      loop: ruleLoop('Fyrsta atómið hefur tvítengi við súrefni'),
    },
    {
      name: '5. Hvörf á bensenhring — kennsla',
      steps: HVORF_RING_START.slice(0, -2),
    },
    {
      name: '5. Hvörf á bensenhring — metýlbensen og Cl₂',
      steps: HVORF_RING_START,
      loop: sectionLoop(hvorfRing('Br', 3)),
    },
    {
      name: '5. Hvörf á bensenhring — svarið',
      steps: [...HVORF_RING_START, ...sectionTwice(hvorfRing('Cl', 3))],
    },
    {
      name: '5. Hvörf á bensenhring — tveir hópar',
      steps: [
        ...HVORF_RING_START,
        ...sectionPast(
          hvorfRing('Br', 3),
          hvorfRing('Br', 2),
          hvorfRing('Cl', 3),
          hvorfRing('Cl', 4),
          hvorfRing('Cl', 4),
          hvorfRing('Cl', 3)
        ),
      ],
      loop: sectionLoop(hvorfRing('Cl', 3), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '6. Álagningarhvörf — spá',
      steps: [...sectionOpen('alagning')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '6. Álagningarhvörf — hvert vetnið fer',
      steps: HVORF_FIVE_LANDINGS,
      loop: askedLoop({ css: '[data-alkene] [data-atom="3"]' }, 'Það sem er á enda keðjunnar'),
    },
    {
      name: '6. Álagningarhvörf — regla sem stenst ekki',
      steps: [...HVORF_ALL_LANDINGS, { clickRole: ['radio', 'Það sem yrði að stöðugri katjón'] }],
      loop: ruleLoop(HVORF_ADD_RULE),
    },
    {
      name: '6. Álagningarhvörf — kennsla',
      steps: HVORF_ADD_START.slice(0, -2),
    },
    {
      name: '6. Álagningarhvörf — bút-1-en og HCl',
      steps: HVORF_ADD_START,
      loop: sectionLoop(hvorfAdd(1, '2°'), HVORF_FIRST_WORDS),
    },
    {
      name: '6. Álagningarhvörf — hringur, svarið',
      steps: [
        ...HVORF_ADD_START,
        ...sectionPast(hvorfAdd(1, '2°'), hvorfAdd(1, '2°'), hvorfAdd(1, '2°')),
        ...hvorfAdd(2, '1°'),
        { clickRole: ['button', 'Vísbending'] },
        { clickRole: ['button', 'Athuga'] },
        WAIT_GUARD,
        { clickRole: ['button', 'Reyna aftur'] },
        WAIT_GUARD,
        { clickRole: ['button', '2°'] },
        { clickRole: ['button', 'Athuga'] },
        { wait: 500 },
      ],
    },
    {
      name: '7. Oxun og afoxun — tengi við O og H',
      steps: [...sectionOpen('redox'), ...pressNames('etanól', 'etanal')],
      loop: askedLoop({ role: 'button', name: 'etansýra' }, 'Súrefnisatómum í sameindinni fjölgar'),
    },
    {
      name: '7. Oxun og afoxun — regla sem stenst ekki',
      steps: [...HVORF_LADDER, { clickRole: ['radio', 'Sameindin missir vetni'] }],
      loop: ruleLoop(HVORF_LADDER_RULE),
    },
    {
      name: '7. Oxun og afoxun — glösin þrjú, spá',
      steps: HVORF_GLASSES,
      loop: SECTION_PREDICTION,
    },
    {
      name: '7. Oxun og afoxun — kennsla',
      steps: HVORF_REDOX_START.slice(0, -2),
    },
    {
      name: '7. Oxun og afoxun — própan-1-ól',
      steps: HVORF_REDOX_START,
      loop: sectionLoop(HVORF_NO_REACTION, HVORF_FIRST_WORDS),
    },
    {
      name: '7. Oxun og afoxun — hringur',
      steps: [
        ...HVORF_REDOX_START,
        ...sectionPast(HVORF_NO_REACTION, HVORF_NO_REACTION, HVORF_NO_REACTION, HVORF_NO_REACTION),
      ],
      loop: sectionLoop(HVORF_NO_REACTION, {
        ...HVORF_FIRST_WORDS,
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: '7. Oxun og afoxun — vísbending og svar',
      steps: [
        ...HVORF_REDOX_START,
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(HVORF_NO_REACTION),
      ],
    },
    {
      name: '8. Stakeindir og fjölliður — spá',
      steps: [...sectionOpen('stakeindir')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '8. Stakeindir og fjölliður — keðjan stöðvast of fljótt',
      steps: [...sectionPredicted('stakeindir', 1), ...pressNames('CH₄', 'Cl₂', 'Stakeind')],
    },
    {
      name: '8. Stakeindir og fjölliður — keðjan stöðvuð',
      steps: HVORF_THREE_MADE,
      // The press ends the chain and takes its own button away, so the focus goes to what it found.
      loop: { ...foundLoop({ role: 'button', name: 'Stakeind' }), focusStays: false },
    },
    {
      name: '8. Stakeindir og fjölliður — fjölliða lengist',
      steps: HVORF_FIVE_LINKS,
      loop: foundLoop({ role: 'button', name: 'Bæta við einliðu' }),
    },
    {
      name: '8. Stakeindir og fjölliður — kennsla',
      steps: HVORF_RADICAL_START.slice(0, -2),
    },
    {
      name: '8. Stakeindir og fjölliður — hver er stakeind',
      steps: HVORF_RADICAL_START,
      loop: sectionLoop([{ clickRole: ['radio', 'Cl₂'] }], { signature: undefined }),
    },
    {
      name: '8. Stakeindir og fjölliður — skref sem stöðvar keðju',
      steps: [
        ...HVORF_RADICAL_START,
        ...sectionPast(
          [{ clickRole: ['radio', 'Cl₂'] }],
          [{ clickRole: ['radio', 'Cl• + CH₄ → HCl + CH₃•'] }],
          [{ clickRole: ['radio', 'Lokaskref'] }]
        ),
      ],
      loop: sectionLoop([{ clickRole: ['radio', 'Br₂ → 2Br•'] }], {
        signature: undefined,
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: 'Hvað myndast? — hvers konar hvarf',
      steps: [...sectionOpen('blandad')],
      loop: sectionLoop(hvorfKind('Oxun'), HVORF_FIRST_WORDS),
    },
    {
      name: 'Hvað myndast? — myndefnið',
      steps: [...sectionOpen('blandad'), ...sectionPast(hvorfKind('Oxun'))],
      loop: sectionLoop(hvorfMarks(0, 0, 0), HVORF_FIRST_WORDS),
    },
    {
      name: 'Hvað myndast? — hvarf með hvata, svarið',
      steps: [...HVORF_TO_THIRD, ...sectionTwice(hvorfKind('Oxun'))],
    },
    {
      name: 'Hvað myndast? — álagning',
      steps: [...HVORF_TO_THIRD, ...sectionPast(hvorfKind('Oxun'))],
      loop: sectionLoop(hvorfAdd(1, '3°'), HVORF_FIRST_WORDS),
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/hendni': [
    { name: 'valmynd', steps: [] },
    { name: 'Kanna — fyrri spá', steps: [...sectionOpen('kanna')], loop: SECTION_PREDICTION },
    {
      name: 'Kanna — seinni spá',
      steps: [...sectionPredicted('kanna', 1)],
      loop: SECTION_PREDICTION,
    },
    {
      name: 'Kanna — leit, spegilmyndinni snúið',
      steps: [...sectionPredicted('kanna', 2), ...pressNames('Snúa', 'Velta')],
    },
    {
      name: 'Kanna — leit, reglan',
      steps: HENDNI_ASKED,
      // The question comes up under the molecule the student is trying, and is what the phone shows.
      loop: {
        ...foundLoop({ role: 'radio', name: 'Þegar kúlurnar fjórar eru allar ólíkar' }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...HENDNI_ASKED,
        { clickRole: ['radio', 'Þegar kúlurnar fjórar eru allar ólíkar'] },
        ...SECTION_ONWARD,
      ],
    },
    { name: '1. Fjórir ólíkir hópar — kennsla', steps: [...sectionOpen('hopar')] },
    {
      name: '1. Fjórir ólíkir hópar — 2-brómbútan',
      steps: [...sectionOpen('hopar'), ...SECTION_START],
      loop: countedLoop(8, hendniCount('3')),
    },
    {
      name: '1. Fjórir ólíkir hópar — hringur',
      steps: HENDNI_TO_RING,
      loop: countedLoop(8, hendniCount('4'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Fjórir ólíkir hópar — hringur með C=O, svarið',
      steps: [
        ...HENDNI_TO_RING,
        ...sectionPast(hendniCount('4')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(hendniCount('3')),
      ],
    },
    { name: '2. Hendnimiðjur — kennsla', steps: [...sectionOpen('midjur')] },
    {
      name: '2. Hendnimiðjur — 3-klórhexan',
      steps: [...sectionOpen('midjur'), ...SECTION_START],
      loop: countedLoop(10, hendniMark(1)),
    },
    {
      name: '2. Hendnimiðjur — engin',
      steps: [
        ...sectionOpen('midjur'),
        ...SECTION_START,
        ...sectionPast(hendniMark(0)),
        { clickRole: ['button', 'Engin hendnimiðja'] },
      ],
    },
    {
      name: '2. Hendnimiðjur — mentól',
      steps: HENDNI_TO_MENTHOL,
      loop: countedLoop(10, hendniMark(1), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Hendnimiðjur — glúkósi',
      steps: HENDNI_TO_GLUCOSE,
      loop: countedLoop(10, hendniMark(0), {
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: '2. Hendnimiðjur — glúkósi, svarið',
      steps: [
        ...HENDNI_TO_GLUCOSE,
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(hendniMark(0)),
      ],
    },
    {
      name: '3. Handhverfur — spá',
      steps: [...sectionOpen('handhverfur')],
      loop: SECTION_PREDICTION,
    },
    { name: '3. Handhverfur — kennsla', steps: [...sectionPredicted('handhverfur', 1)] },
    {
      name: '3. Handhverfur — kúlulíkön',
      steps: [...HENDNI_PAIRS, ...pressNames('Snúa', 'Velta')],
      loop: countedLoop(10, hendniIs('Handhverfur')),
    },
    {
      name: '3. Handhverfur — glúkósi og galaktósi',
      steps: HENDNI_TO_GALACTOSE,
      loop: countedLoop(10, hendniIs('Handhverfur'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Handhverfur — skautað ljós, svarið',
      steps: [
        ...HENDNI_TO_GALACTOSE,
        ...sectionPast(hendniIs('Handhverfur')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice([{ clickRole: ['radio', 'Mæla suðumark lausnanna'] }]),
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/sykrur': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — glúkósi í vatni',
      steps: [...sectionOpen('kanna')],
      loop: SECTION_PREDICTION,
    },
    {
      name: 'Kanna — leit, einn hringur',
      steps: [...sectionPredicted('kanna', 1), sykrurCarbon(1), sykrurCarbon(3)],
    },
    {
      name: 'Kanna — leit, reglan',
      steps: SYKRUR_THREE_RINGS,
      loop: {
        ...foundLoop({
          role: 'radio',
          name: 'Fimm og sex atóma, því að þar eru hornin næst 109,5°',
        }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    { name: 'Kanna — nýi OH-hópurinn', steps: SYKRUR_LAST_PAGE, loop: SECTION_PREDICTION },
    {
      name: 'Kanna — lok',
      steps: [...SYKRUR_LAST_PAGE, ...VARMABEKKUR_PREDICT, WAIT_GUARD],
    },
    { name: '1. Sykrur í keðju — kennsla', steps: [...sectionOpen('kedja')] },
    {
      name: '1. Sykrur í keðju — glýseraldehýð',
      steps: SYKRUR_CHAINS,
      loop: countedLoop(8, SYKRUR_CLASS),
    },
    {
      name: '1. Sykrur í keðju — frúktósi',
      steps: [...SYKRUR_CHAINS, ...sectionPast(SYKRUR_CLASS, SYKRUR_CLASS)],
      loop: countedLoop(8, SYKRUR_CLASS, { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Sykrur í keðju — frúktósi, svarið',
      steps: [
        ...SYKRUR_CHAINS,
        ...sectionPast(SYKRUR_CLASS, SYKRUR_CLASS),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(SYKRUR_CLASS),
      ],
    },
    { name: '2. Sykrur í hring — kennsla', steps: [...sectionOpen('hringur')] },
    {
      name: '2. Sykrur í hring — nafn á hring',
      steps: SYKRUR_RINGS,
      loop: countedLoop(8, sykrurPick('α-D-glúkósi')),
    },
    {
      name: '2. Sykrur í hring — mannósi byggður',
      steps: SYKRUR_TO_BUILD,
      loop: countedLoop(8, sykrurAllUp(1, 2, 3, 4)),
    },
    {
      name: '2. Sykrur í hring — keðjan sem lokaðist',
      steps: SYKRUR_TO_SOURCE,
      loop: countedLoop(8, sykrurPick('allósi'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Sykrur í hring — frúktósi, svarið',
      steps: [
        ...SYKRUR_TO_FRUCTOSE,
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurAllUp(2, 3, 4)),
      ],
    },
    { name: '3. Tvísykrur — kennsla', steps: [...sectionOpen('tvisykrur')] },
    {
      name: '3. Tvísykrur — laktósi',
      steps: SYKRUR_PAIRS,
      loop: countedLoop(8, SYKRUR_BOND),
    },
    {
      name: '3. Tvísykrur — laktósi klofinn',
      steps: [...SYKRUR_PAIRS, ...sectionPast(SYKRUR_BOND, SYKRUR_BOND)],
      loop: countedLoop(8, sykrurPick('Tveir glúkósar'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Tvísykrur — hvor getur opnast',
      steps: SYKRUR_TO_OPENING,
      loop: countedLoop(8, sykrurPick('Báðir'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Tvísykrur — sætleiki, svarið',
      steps: [
        ...SYKRUR_TO_TASTE,
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('Það breytist ekki')),
      ],
    },
    {
      name: '4. Fjölsykrur — spá',
      steps: [...sectionOpen('fjolsykrur')],
      loop: SECTION_PREDICTION,
    },
    {
      name: '4. Fjölsykrur — gormur',
      steps: [...sectionPredicted('fjolsykrur', 1), ...pressNames('12')],
    },
    {
      name: '4. Fjölsykrur — reglan',
      steps: SYKRUR_LONG_CHAINS,
      loop: {
        ...foundLoop({
          role: 'radio',
          name: 'Annar hver hringur snýr öfugt og beygjurnar jafnast út',
        }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    { name: '4. Fjölsykrur — kennsla', steps: SYKRUR_KINDS },
    {
      name: '4. Fjölsykrur — hvað heldur keðjunum saman',
      steps: [...SYKRUR_POLYMERS, ...sectionPast(sykrurPick('Sellulósi'))],
      loop: countedLoop(8, sykrurPick('Jónatengi'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '4. Fjölsykrur — grein, svarið',
      steps: [
        ...SYKRUR_POLYMERS,
        ...sectionPast(sykrurPick('Sellulósi'), sykrurPick('Jónatengi')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('β-1,4')),
      ],
    },
    {
      name: 'Lestu sykruna — hvar er ráðist á keðjuna',
      steps: [...sectionOpen('aefing')],
      loop: countedLoop(8, [sykrurCarbon(5)]),
    },
    {
      name: 'Lestu sykruna — hendnimiðjur í hring',
      steps: SYKRUR_TO_CENTRES,
      loop: countedLoop(8, [{ css: '[data-marking] [data-carbon="6"]' }]),
    },
    {
      name: 'Lestu sykruna — greinótt keðja',
      steps: [
        ...SYKRUR_TO_CLASS,
        ...sectionPast(SYKRUR_CLASS, sykrurPick('Báðir'), sykrurAllUp(1, 2, 3, 4)),
      ],
      loop: countedLoop(8, sykrurPick('Aðeins β-1,4'), {
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: ['android', 'iphone'],
      }),
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/fituefni': [
    { name: 'valmynd', steps: [] },
    { name: 'Kanna — hvor bráðnar', steps: [...sectionOpen('kanna')], loop: SECTION_PREDICTION },
    {
      name: 'Kanna — leit, tvær keðjur',
      steps: [...sectionPredicted('kanna', 1), ...pressNames('12', '18')],
    },
    {
      name: 'Kanna — leit, reglan',
      steps: FITU_COMPARED,
      loop: {
        ...foundLoop({ role: 'radio', name: 'Löng keðja hækkar það og tvítengi lækka það' }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    { name: 'Kanna — smjör og ólífuolía', steps: FITU_FRIDGE, loop: SECTION_PREDICTION },
    { name: 'Kanna — lok', steps: [...FITU_FRIDGE, ...VARMABEKKUR_PREDICT, WAIT_GUARD] },
    { name: '1. Fitusýrur — kennsla', steps: [...sectionOpen('fitusyrur')] },
    {
      name: '1. Fitusýrur — olíusýra',
      steps: FITU_ACIDS,
      loop: countedLoop(8, FITU_READING),
    },
    {
      name: '1. Fitusýrur — bræðslumörk í röð',
      steps: FITU_TO_ORDER,
      loop: countedLoop(8, sykrurPick('sterínsýra → olíusýra → línólsýra'), {
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: '1. Fitusýrur — ómega-6',
      steps: FITU_TO_OMEGA,
      loop: countedLoop(8, fituefniDrawn('með 16 kolefnum'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Fitusýrur — þrjár blöndur, svarið',
      steps: [
        ...FITU_TO_OMEGA,
        ...sectionPast(fituefniDrawn('með 16 kolefnum'), FITU_READING),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('A')),
      ],
    },
    {
      name: '2. Þríglýseríð — spá',
      steps: [...sectionOpen('thriglyserid')],
      loop: SECTION_PREDICTION,
    },
    { name: '2. Þríglýseríð — kennsla', steps: [...sectionPredicted('thriglyserid', 1)] },
    { name: '2. Þríglýseríð — estertengin', steps: FITU_FATS, loop: countedLoop(8, FITU_BOND) },
    {
      name: '2. Þríglýseríð — hvaða fitusýrur',
      steps: [...FITU_FATS, ...sectionPast(FITU_BOND)],
      loop: countedLoop(8, FITU_PARTS, { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Þríglýseríð — vetni',
      steps: FITU_TO_HYDROGEN,
      loop: countedLoop(8, sykrurPick('6'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Þríglýseríð — transfitusýra',
      steps: FITU_TO_TRANS,
      loop: countedLoop(8, fituefniDrawn('cis-tvítengi'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Þríglýseríð — bræðslumark trans, svarið',
      steps: [
        ...FITU_TO_TRANS,
        ...sectionPast(fituefniDrawn('cis-tvítengi')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('Yfir 69 °C')),
      ],
    },
    {
      name: '3. Flokkar fituefna — spá',
      steps: [...sectionOpen('flokkar')],
      loop: SECTION_PREDICTION,
    },
    { name: '3. Flokkar fituefna — kennsla', steps: [...sectionPredicted('flokkar', 1)] },
    {
      name: '3. Flokkar fituefna — fita',
      steps: FITU_CLASSES,
      loop: countedLoop(8, sykrurPick('Vax')),
    },
    {
      name: '3. Flokkar fituefna — hvað klofnar ekki',
      steps: FITU_TO_BASE,
      loop: countedLoop(8, sykrurPick('Smjör'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Flokkar fituefna — HDL og LDL, svarið',
      steps: [
        ...FITU_TO_BASE,
        ...sectionPast(
          sykrurPick('Smjör'),
          sykrurPick('Na⁺'),
          sykrurPick('Himnan leysist betur í vatni')
        ),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('B')),
      ],
    },
    { name: '4. Sápa — kennsla', steps: [...sectionOpen('sapa')] },
    {
      name: '4. Sápa — mól af fitu',
      steps: FITU_SOAP,
      loop: countedLoop(8, fituefniTyped('0,3'), FITU_GIVEN),
    },
    {
      // A number rounded too far is asked for again, under the field, and spends no try.
      name: '4. Sápa — of mikið námundað',
      steps: [
        ...FITU_SOAP,
        ...fituefniTyped('0,2'),
        { clickRole: ['button', 'Athuga'] },
        { wait: 300 },
      ],
    },
    {
      name: '4. Sápa — kókosolía',
      steps: FITU_TO_COCONUT,
      loop: countedLoop(8, fituefniTyped('30'), {
        ...FITU_GIVEN,
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: '4. Sápa — fitudropi',
      steps: FITU_TO_DROP,
      loop: countedLoop(8, fituefniDrawn('Hausar sápunnar'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '4. Sápa — hart vatn, svarið',
      steps: [
        ...FITU_TO_DROP,
        ...sectionPast(fituefniDrawn('Hausar sápunnar')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('Ca²⁺ gerir vatnið súrt')),
      ],
    },
    {
      name: 'Lestu fituefnið — gamma-línólensýra',
      steps: [...sectionOpen('aefing')],
      loop: countedLoop(8, FITU_READING),
    },
    {
      name: 'Lestu fituefnið — majónes',
      steps: FITU_TO_MAYONNAISE,
      loop: countedLoop(8, sykrurPick('Það gerir olíuna jafneðlisþunga og edikið'), {
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: 'Lestu fituefnið — KOH í stað NaOH',
      steps: [
        ...FITU_TO_MAYONNAISE,
        ...sectionPast(sykrurPick('Það gerir olíuna jafneðlisþunga og edikið'), sykrurPick('9')),
      ],
      loop: countedLoop(8, sykrurPick('10,0 g'), {
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: ['android', 'iphone'],
      }),
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/protein': [
    { name: 'valmynd', steps: [] },
    { name: 'Kanna — bein keðja', steps: [...sectionOpen('kanna')] },
    {
      // Ten turns at one bead, and the page offers to show a way.
      name: 'Kanna — eftir tíu beygjur',
      steps: [...sectionOpen('kanna'), ...proteinBend(...Array<number>(10).fill(6))],
    },
    {
      name: 'Kanna — keðjan lögst saman',
      steps: PROT_FOLDED,
      loop: {
        ...foundLoop({ role: 'radio', name: 'Saman, þar sem vatnið nær síst til þeirra' }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    { name: 'Kanna — í himnu', steps: PROT_MEMBRANE, loop: SECTION_PREDICTION },
    { name: 'Kanna — gulur blettur', steps: PROT_PATCH, loop: SECTION_PREDICTION },
    { name: 'Kanna — lok', steps: [...PROT_PATCH, ...VARMABEKKUR_PREDICT, WAIT_GUARD] },
    { name: '1. Amínósýrur — kennsla', steps: [...sectionOpen('aminosyrur')] },
    {
      name: '1. Amínósýrur — hliðarkeðjan',
      steps: PROT_AMINO,
      loop: countedLoop(8, PROT_SIDE),
    },
    {
      name: '1. Amínósýrur — ísóleusín',
      steps: [...PROT_AMINO, ...sectionPast(PROT_SIDE)],
      loop: countedLoop(8, sykrurPick('Súr'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Amínósýrur — ekki hendin',
      steps: PROT_TO_GLYCINE,
      loop: countedLoop(8, proteinDrawn('CH₂OH'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Amínósýrur — L-mynd',
      steps: [...PROT_TO_GLYCINE, ...sectionPast(proteinDrawn('CH₂OH'), sykrurPick('Basísk'))],
      loop: countedLoop(8, proteinDrawn('CH₃ neðst'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '1. Amínósýrur — glýsín og própansýra, svarið',
      steps: [
        ...PROT_TO_CRYSTALS,
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('Tengin á milli atóma í glýsíni eru sterkari')),
      ],
    },
    { name: '2. Hleðsla og pH — leit', steps: [...sectionOpen('hledsla')] },
    {
      name: '2. Hleðsla og pH — reglan',
      steps: PROT_CHARGES,
      loop: {
        ...foundLoop({ role: 'radio', name: 'Hún lækkar, úr plús í mínus' }),
        prompt: { css: '[data-question]' },
        midItem: true,
      },
    },
    { name: '2. Hleðsla og pH — kennsla', steps: PROT_TEACH_PI },
    {
      name: '2. Hleðsla og pH — alanín við pH 1',
      steps: PROT_FORMS,
      loop: countedLoop(8, PROT_FORM),
    },
    {
      name: '2. Hleðsla og pH — lýsín við pH 7',
      steps: [...PROT_FORMS, ...sectionPast(PROT_FORM)],
      loop: countedLoop(8, sykrurPick('0'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Hleðsla og pH — rafdráttur',
      steps: PROT_TO_STRIP,
      loop: countedLoop(8, sykrurPick('Alanín'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '2. Hleðsla og pH — kasein, svarið',
      steps: [
        ...PROT_TO_STRIP,
        ...sectionPast(sykrurPick('Alanín'), sykrurPick('pH 3')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('Peptíðtengin rofna')),
      ],
    },
    { name: '3. Peptíð — spá', steps: [...sectionOpen('peptid')], loop: SECTION_PREDICTION },
    { name: '3. Peptíð — kennsla', steps: [...sectionPredicted('peptid', 1)] },
    { name: '3. Peptíð — peptíðtengin', steps: PROT_PEPTIDES, loop: countedLoop(8, PROT_BOND) },
    {
      name: '3. Peptíð — lesa þrípeptíð',
      steps: [...PROT_PEPTIDES, ...sectionPast(PROT_BOND)],
      loop: countedLoop(8, PROT_READING, { viewports: ['android', 'iphone'] }),
    },
    {
      name: '3. Peptíð — Ser–Ala',
      steps: PROT_TO_SER_ALA,
      loop: countedLoop(8, proteinDrawn('Endinn til vinstri er COO⁻'), {
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: '3. Peptíð — mólmassi',
      steps: PROT_TO_MASS,
      loop: countedLoop(8, fituefniTyped('240'), FITU_GIVEN),
    },
    {
      name: '3. Peptíð — hleðsla peptíðs, svarið',
      steps: [
        ...PROT_TO_MASS,
        ...sectionPast(fituefniTyped('240'), sykrurPick('50'), sykrurPick('Þrjár')),
        { clickRole: ['button', 'Vísbending'] },
        ...sectionTwice(sykrurPick('0')),
      ],
    },
    {
      name: '4. Umbrot og afmyndun — spá',
      steps: [...sectionOpen('umbrot')],
      loop: SECTION_PREDICTION,
    },
    { name: '4. Umbrot og afmyndun — kennsla', steps: [...sectionPredicted('umbrot', 1)] },
    {
      name: '4. Umbrot og afmyndun — saltbrú',
      steps: PROT_FOLDS,
      loop: countedLoop(10, sykrurPick('Vetnistengi')),
    },
    {
      name: '4. Umbrot og afmyndun — β-plata',
      steps: [...PROT_FOLDS, ...sectionPast(sykrurPick('Vetnistengi'))],
      loop: countedLoop(10, sykrurPick('Fjórða'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '4. Umbrot og afmyndun — inni í próteini',
      steps: PROT_TO_INSIDE,
      loop: countedLoop(10, proteinDrawn('(CH₂)₄NH₃⁺'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: '4. Umbrot og afmyndun — sigðkornablóðleysi',
      steps: PROT_TO_SICKLE,
      loop: countedLoop(10, sykrurPick('Valín myndar brennisteinsbrú við næstu sameind'), {
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: ['android', 'iphone'],
      }),
    },
    {
      name: 'Frá amínósýru til próteins — fenýlalanín við pH 6',
      steps: [...sectionOpen('aefing'), ...sectionPast(sykrurPick('Súr'))],
      loop: countedLoop(8, proteinDrawn('NH₃⁺ og COOH'), { viewports: ['android', 'iphone'] }),
    },
    {
      name: 'Frá amínósýru til próteins — Thr–Lys–Ala',
      steps: PROT_TO_THR_LYS_ALA,
      loop: countedLoop(8, PROT_MIXED_READING),
    },
    {
      name: 'Frá amínósýru til próteins — hrísgrjón og baunir',
      steps: PROT_TO_RICE,
      loop: countedLoop(8, sykrurPick('Aðeins heildarmagn próteina skiptir máli'), {
        next: { role: 'button', name: 'Sjá niðurstöður' },
        viewports: ['android', 'iphone'],
      }),
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/galvaniker': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — tvær spennur leggjast saman',
      steps: [...openPart('kanna')],
      loop: { ...PART_PREDICTION, ...ITEM_TALL },
    },
    {
      name: 'Kanna — hvar er núllið',
      steps: [...GALV_TO_ZERO],
      loop: searchLoop('Vetni'),
    },
    {
      name: 'Kanna — massi raftroðanna',
      steps: [...searched(GALV_TO_ZERO, 'Vetni')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — lok',
      steps: [...searched(GALV_TO_ZERO, 'Vetni'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    {
      name: '1. Kerið — kennsla',
      steps: [...openPart('kerid')],
    },
    {
      name: '1. Kerið — hvort er anóða',
      steps: [...startPart('kerid')],
      loop: itemLoop([{ clickRole: ['radio', 'Tin, því það oxast frekar'] }], ITEM_TALL),
    },
    {
      name: '1. Kerið — saltbrúin',
      steps: [...startPart('kerid'), ...pastItems(ITEM_CHOICE, ITEM_CHOICE)],
      loop: itemLoop([{ clickRole: ['radio', 'Báðar jónirnar að kopar'] }]),
    },
    {
      name: '1. Kerið — mól af kopar',
      steps: [...startPart('kerid'), ...pastItems(...Array.from({ length: 6 }, () => ITEM_CHOICE))],
      loop: typedItem('2'),
    },
    {
      name: '2. Kerritun — kennsla',
      steps: [...openPart('kerritun')],
    },
    {
      name: '2. Kerritun — línan lesin',
      steps: [...startPart('kerritun')],
      loop: itemLoop([{ clickRole: ['radio', 'Ag⁺ + e⁻ → Ag'] }]),
    },
    {
      name: '2. Kerritun — línan skrifuð',
      steps: [...startPart('kerritun'), ...pastItems(ITEM_CHOICE)],
      loop: itemLoop(GALV_LINE),
    },
    {
      name: '2. Kerritun — vetnisraftroð og svarið',
      steps: [
        ...startPart('kerritun'),
        ...pastItems(ITEM_CHOICE, GALV_LINE, tapButtons('Sn', 'Sn²⁺', 'Ag⁺', 'Ag'), ITEM_CHOICE),
        ...itemTwice(tapButtons('Pt', 'eitt strik', 'H₂', 'H⁺', 'Cu²⁺')),
      ],
    },
    {
      name: '3. Oxarar og afoxarar — kennsla',
      steps: [...openPart('oxarar')],
    },
    {
      name: '3. Oxarar og afoxarar — oxurum raðað',
      steps: [...startPart('oxarar')],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: '3. Oxarar og afoxarar — málmar valdir',
      steps: [...startPart('oxarar'), ...pastItems(ITEM_ORDER, ITEM_ORDER)],
      loop: itemLoop([{ css: '[role="checkbox"]' }], ITEM_TALL),
    },
    {
      name: '3. Oxarar og afoxarar — E° hvarfs',
      steps: [
        ...startPart('oxarar'),
        ...pastItems(
          ITEM_ORDER,
          ITEM_ORDER,
          [{ css: '[role="checkbox"]' }],
          [{ css: '[role="checkbox"]' }]
        ),
      ],
      loop: typedItem('1,56'),
    },
    {
      name: '4. Kerspenna, ΔG° og K — kennsla',
      steps: [...openPart('kerspenna')],
    },
    {
      name: '4. Kerspenna, ΔG° og K — staðalkerspenna',
      steps: [...startPart('kerspenna')],
      loop: typedItem('0,54'),
    },
    {
      name: '4. Kerspenna, ΔG° og K — K með veldi af tíu',
      steps: [
        ...startPart('kerspenna'),
        ...pastItems(...Array.from({ length: 4 }, () => itemNumbers('1'))),
      ],
      loop: galvPowerItem,
    },
    {
      name: 'Hvenær stöðvast kerið? — spennan á leiðinni',
      steps: [...openPart('stodvast')],
      loop: { ...PART_PREDICTION, ...ITEM_TALL },
    },
    {
      name: 'Hvenær stöðvast kerið? — lausnin þynnt',
      steps: [...GALV_TO_DILUTED],
      loop: searchLoop('0,10'),
    },
    {
      name: 'Hvenær stöðvast kerið? — tómt ker',
      steps: [...searched(GALV_TO_DILUTED, '0,10')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Hvenær stöðvast kerið? — lok',
      steps: [...searched(GALV_TO_DILUTED, '0,10'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    {
      name: '5. Nernst-jafnan — kennsla',
      steps: [...openPart('nernst')],
    },
    {
      name: '5. Nernst-jafnan — yfir eða undir',
      steps: [...startPart('nernst')],
      loop: itemLoop([{ clickRole: ['radio', 'því Q er stærri en 1'] }]),
    },
    {
      name: '5. Nernst-jafnan — spennan reiknuð',
      steps: [...startPart('nernst'), ...pastItems(ITEM_CHOICE)],
      loop: typedItem('1,07'),
    },
    {
      name: '5. Nernst-jafnan — styrkur út frá spennu',
      steps: [
        ...startPart('nernst'),
        ...pastItems(
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          itemNumbers('1')
        ),
      ],
      loop: galvPowerItem,
    },
    {
      name: '6. Tæring — kennsla',
      steps: [...openPart('taering')],
    },
    {
      name: '6. Tæring — nagli í soðnu vatni',
      steps: [...startPart('taering')],
      loop: itemLoop([{ clickRole: ['radio', 'Járn oxast ekki í heitu vatni'] }]),
    },
    {
      name: '6. Tæring — fórnaranóða og svarið',
      steps: [
        ...startPart('taering'),
        ...pastItems(ITEM_CHOICE, itemNumbers('1'), ITEM_CHOICE),
        ...itemTwice([{ css: '[role="checkbox"]' }]),
      ],
    },
    { name: '7. Rafhlöður og efnarafalar — kennsla', steps: [...openPart('rafhlodur')] },
    {
      name: '7. Rafhlöður og efnarafalar — sinkið í rafhlöðunni',
      steps: [...startPart('rafhlodur')],
      loop: itemLoop([{ clickRole: ['radio', 'Anóða og plúspóll'] }], ITEM_TALL),
    },
    {
      name: '7. Rafhlöður og efnarafalar — fjöldi kera',
      steps: [...startPart('rafhlodur'), ...pastItems(ITEM_CHOICE, ITEM_CHOICE)],
      loop: typedItem('1'),
    },
    {
      name: 'Hvað er að kerinu? — engin saltbrú',
      steps: [...openPart('bilun')],
      loop: itemLoop([{ clickRole: ['radio', 'Annað raftroðið þarf að vera platína'] }], ITEM_TALL),
    },
    {
      name: 'Hvað er að kerinu? — laus vír',
      steps: [...openPart('bilun'), ...pastItems(ITEM_CHOICE, ITEM_CHOICE)],
      loop: itemLoop([{ clickRole: ['radio', 'Sinkið er uppurið'] }], ITEM_TALL),
    },
    {
      name: 'Hvað er að kerinu? — niðurstöður',
      steps: [
        ...openPart('bilun'),
        ...pastItems(...Array.from({ length: 6 }, () => ITEM_CHOICE)),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        WAIT_GUARD,
        ...tapButtons('Sjá niðurstöður'),
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/rafgreining': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — spennugjafi á móti keri',
      steps: [...RAFGR_TO_TURN],
      loop: searchLoop('1,1'),
    },
    {
      name: 'Kanna — bráðið salt',
      steps: [...searched(RAFGR_TO_TURN, '1,1')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — saltvatn',
      steps: [...searched(RAFGR_TO_TURN, '1,1'), ...VARMABEKKUR_PREDICT],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...searched(RAFGR_TO_TURN, '1,1'),
        ...VARMABEKKUR_PREDICT,
        ...VARMABEKKUR_PREDICT,
        SETTLE,
      ],
    },
    { name: '1. Rafkerið — kennsla', steps: [...openPart('rafkerid')] },
    {
      name: '1. Rafkerið — hvort er katóða',
      steps: [...startPart('rafkerid')],
      loop: itemLoop([{ clickRole: ['radio', 'Það vinstra, því þar verður oxun'] }], ITEM_TALL),
    },
    {
      name: '1. Rafkerið — hvert fara jónirnar',
      steps: [...startPart('rafkerid'), ...pastItems(ITEM_CHOICE, ITEM_CHOICE)],
      loop: itemLoop([{ clickRole: ['radio', 'Þær fara um vírinn'] }]),
    },
    {
      name: '1. Rafkerið — mól af klórgasi',
      steps: [
        ...startPart('rafkerid'),
        ...pastItems(...Array.from({ length: 5 }, () => ITEM_CHOICE)),
      ],
      loop: typedItem('4'),
    },
    { name: '2. Vatnslausnir — kennsla', steps: [...openPart('vatnslausnir')] },
    {
      name: '2. Vatnslausnir — hvað myndast við katóðuna',
      steps: [...startPart('vatnslausnir')],
      loop: itemLoop([{ clickRole: ['radio', 'Súrefnisgas'] }]),
    },
    {
      name: '2. Vatnslausnir — málmar valdir',
      steps: [
        ...startPart('vatnslausnir'),
        ...pastItems(...Array.from({ length: 4 }, () => ITEM_CHOICE)),
      ],
      loop: itemLoop([{ clickRole: ['checkbox', 'Magnesíum'] }], ITEM_TALL),
    },
    {
      name: '2. Vatnslausnir — málmjónum raðað',
      steps: [
        ...startPart('vatnslausnir'),
        ...pastItems(
          ...Array.from({ length: 4 }, () => ITEM_CHOICE),
          [{ css: '[role="checkbox"]' }],
          ITEM_CHOICE
        ),
      ],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: 'Hvað ræður massanum? — skeiðin silfruð',
      steps: [...RAFGR_TO_MASS],
      loop: searchLoop('1 A'),
    },
    {
      name: 'Hvað ræður massanum? — tvö ker í röð',
      steps: [...searched(RAFGR_TO_MASS, '1 A')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Hvað ræður massanum? — lok',
      steps: [...searched(RAFGR_TO_MASS, '1 A'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    { name: '3. Frá straumi til massa — kennsla', steps: [...openPart('straumur')] },
    {
      name: '3. Frá straumi til massa — hleðsla',
      steps: [...startPart('straumur')],
      loop: typedItem('30'),
    },
    {
      name: '3. Frá straumi til massa — hluti rafeindanna',
      steps: [
        ...startPart('straumur'),
        ...pastItems(...Array.from({ length: 7 }, () => itemNumbers('1'))),
      ],
      loop: typedItem('40'),
    },
    {
      name: '3. Frá straumi til massa — jónum raðað og svarið',
      steps: [
        ...startPart('straumur'),
        ...pastItems(...Array.from({ length: 8 }, () => itemNumbers('1'))),
        ...itemTwice(ITEM_ORDER),
      ],
    },
    { name: '4. Rafhúðun og ál — kennsla', steps: [...openPart('rafhudun')] },
    {
      name: '4. Rafhúðun og ál — skeiðin tengd',
      steps: [...startPart('rafhudun')],
      loop: itemLoop([{ clickRole: ['radio', 'Við plús, svo skeiðin oxist'] }], ITEM_TALL),
    },
    {
      name: '4. Rafhúðun og ál — orka í kílógramm af áli',
      steps: [
        ...startPart('rafhudun'),
        ...pastItems(...Array.from({ length: 5 }, () => ITEM_CHOICE), itemNumbers('4')),
      ],
      loop: typedItem('3'),
    },
    {
      name: '4. Rafhúðun og ál — niðurstöður',
      steps: [
        ...startPart('rafhudun'),
        ...pastItems(
          ...Array.from({ length: 5 }, () => ITEM_CHOICE),
          itemNumbers('4'),
          itemNumbers('3')
        ),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        WAIT_GUARD,
        ...tapButtons('Sjá niðurstöður'),
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/kjarnahvorf': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — fjögur frumefni',
      steps: [...KJARNA_TO_BELT],
      loop: searchLoop('+10'),
    },
    {
      name: 'Kanna — kolefni-14',
      steps: [...searched(KJARNA_TO_BELT, '+10')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — alfaeind úr úrani',
      steps: [...searched(KJARNA_TO_BELT, '+10'), ...VARMABEKKUR_PREDICT],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...searched(KJARNA_TO_BELT, '+10'),
        ...VARMABEKKUR_PREDICT,
        ...VARMABEKKUR_PREDICT,
        SETTLE,
      ],
    },
    { name: '1. Kjarnajöfnur — kennsla', steps: [...openPart('jofnur')] },
    {
      name: '1. Kjarnajöfnur — nifteindir í joði',
      steps: [...startPart('jofnur')],
      loop: typedItem('131'),
    },
    {
      name: '1. Kjarnajöfnur — alfasundrun radons',
      steps: [...startPart('jofnur'), ...pastItems(itemNumbers('1'))],
      loop: itemLoop(ITEM_CHOICE),
    },
    {
      name: '1. Kjarnajöfnur — kjarninn á undan',
      steps: [
        ...startPart('jofnur'),
        ...pastItems(itemNumbers('1'), ITEM_CHOICE, ITEM_CHOICE, ITEM_CHOICE),
      ],
      loop: typedItem('206', '80'),
    },
    {
      name: '1. Kjarnajöfnur — jafnan sem stemmir ekki',
      steps: [
        ...startPart('jofnur'),
        ...pastItems(
          itemNumbers('1'),
          ITEM_CHOICE,
          ITEM_CHOICE,
          ITEM_CHOICE,
          itemNumbers('1', '1'),
          ITEM_CHOICE,
          ITEM_CHOICE,
          [{ css: '[role="checkbox"]' }]
        ),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        SETTLE,
      ],
    },
    { name: '2. Stöðugir kjarnar — kennsla', steps: [...openPart('stodugleiki')] },
    {
      name: '2. Stöðugir kjarnar — nifteindir lesnar af korti',
      steps: [...startPart('stodugleiki'), ...pastItems(ITEM_CHOICE)],
      loop: typedItem('60'),
    },
    {
      name: '2. Stöðugir kjarnar — töfratölur',
      steps: [
        ...startPart('stodugleiki'),
        ...pastItems(ITEM_CHOICE, itemNumbers('1'), itemNumbers('1')),
      ],
      loop: itemLoop([{ css: '[role="checkbox"]' }]),
    },
    { name: '3. Tegundir sundrunar — kennsla', steps: [...openPart('tegundir')] },
    {
      name: '3. Tegundir sundrunar — natríum-24 á kortinu',
      steps: [...startPart('tegundir')],
      loop: itemLoop([{ clickRole: ['radio', 'Með jáeindaútgeislun'] }], ITEM_TALL),
    },
    {
      name: '3. Tegundir sundrunar — fjórar örvar',
      steps: [...startPart('tegundir'), ...pastItems(ITEM_CHOICE, ITEM_CHOICE, ITEM_CHOICE)],
      loop: itemLoop([{ clickRole: ['radio', 'Ör A'] }], ITEM_TALL),
    },
    {
      name: '3. Tegundir sundrunar — geislar milli platna',
      steps: [
        ...startPart('tegundir'),
        ...pastItems(...Array.from({ length: 4 }, () => ITEM_CHOICE), itemNumbers('1', '1'), [
          { css: '[role="checkbox"]' },
        ]),
      ],
      loop: itemLoop([{ clickRole: ['radio', 'Geisli B'] }], ITEM_TALL),
    },
    {
      name: '3. Tegundir sundrunar — geislunum raðað',
      steps: [
        ...startPart('tegundir'),
        ...pastItems(
          ...Array.from({ length: 4 }, () => ITEM_CHOICE),
          itemNumbers('1', '1'),
          [{ css: '[role="checkbox"]' }],
          ITEM_CHOICE
        ),
      ],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: 'Úranröðin — leiðin til blýs',
      steps: [...KJARNA_TO_LEAD],
      loop: searchLoop('Betasundrun'),
    },
    {
      name: 'Úranröðin — blý-208',
      steps: [...searched(KJARNA_TO_LEAD, 'Betasundrun')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Úranröðin — lok',
      steps: [...searched(KJARNA_TO_LEAD, 'Betasundrun'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    { name: '4. Geislasundrunarraðir — kennsla', steps: [...openPart('radir')] },
    {
      name: '4. Geislasundrunarraðir — þóríumröðin',
      steps: [...startPart('radir')],
      loop: typedItem('6', '8'),
    },
    {
      name: '4. Geislasundrunarraðir — hvers vegna betasundranir',
      steps: [
        ...startPart('radir'),
        ...pastItems(itemNumbers('1', '1'), ITEM_CHOICE, itemNumbers('1', '1'), ITEM_CHOICE),
      ],
      loop: itemLoop(ITEM_CHOICE),
    },
    { name: '5. Frumefnabreytingar — kennsla', steps: [...openPart('breytingar')] },
    {
      name: '5. Frumefnabreytingar — styttri mynd',
      steps: [...startPart('breytingar'), ...pastItems(ITEM_CHOICE, itemNumbers('1', '1'))],
      loop: itemLoop(ITEM_CHOICE),
    },
    {
      name: '5. Frumefnabreytingar — niðurstöður',
      steps: [
        ...startPart('breytingar'),
        ...pastItems(
          ITEM_CHOICE,
          itemNumbers('1', '1'),
          ITEM_CHOICE,
          itemNumbers('1', '1'),
          ITEM_CHOICE,
          [{ css: '[role="checkbox"]' }]
        ),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        WAIT_GUARD,
        ...tapButtons('Sjá niðurstöður'),
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/helmingunartimi': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — fyrsta sýnið',
      steps: [...openPart('kanna'), HELM_PICK_B, ...tapButtons('Bíða í 28 s'), SETTLE],
    },
    {
      name: 'Kanna — tvö sýni',
      steps: [...HELM_TO_ORDER],
      loop: searchLoop('Bíða í 28 s'),
    },
    {
      name: 'Kanna — ferillinn',
      steps: [...HELM_TO_HALF],
      loop: searchLoop('Bíða lengur'),
    },
    {
      name: 'Kanna — gamlir kjarnar',
      steps: [...searched(HELM_TO_HALF, 'Bíða lengur')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — lok',
      steps: [...searched(HELM_TO_HALF, 'Bíða lengur'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    { name: '1. Helmingað í huganum — kennsla', steps: [...openPart('heilir')] },
    {
      name: '1. Helmingað í huganum — joð-131',
      steps: [...startPart('heilir')],
      loop: typedItem('5'),
    },
    {
      name: '1. Helmingað í huganum — hve stór hluti hefur sundrast',
      steps: [...startPart('heilir'), ...pastItems(itemNumbers('1'))],
      loop: itemLoop(ITEM_CHOICE),
    },
    {
      name: '1. Helmingað í huganum — lesið af grafi',
      steps: [
        ...startPart('heilir'),
        ...pastItems(itemNumbers('1'), ITEM_CHOICE, itemNumbers('1'), itemNumbers('1')),
      ],
      loop: typedItem('5'),
    },
    { name: '2. Reiknað með sundrunarstuðli — kennsla', steps: [...openPart('studull')] },
    {
      name: '2. Reiknað með sundrunarstuðli — raðað eftir k',
      steps: [...startPart('studull'), ...pastItems(itemNumbers('1'))],
      loop: itemLoop(ITEM_ORDER),
    },
    {
      name: '2. Reiknað með sundrunarstuðli — bismút-212',
      steps: [
        ...startPart('studull'),
        ...pastItems(
          itemNumbers('1'),
          ITEM_ORDER,
          ...Array.from({ length: 4 }, () => itemNumbers('1'))
        ),
      ],
      loop: typedItem('5'),
    },
    {
      name: '2. Reiknað með sundrunarstuðli — hvar er villan',
      steps: [
        ...startPart('studull'),
        ...pastItems(
          itemNumbers('1'),
          ITEM_ORDER,
          ...Array.from({ length: 5 }, () => itemNumbers('1'))
        ),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        SETTLE,
      ],
    },
    { name: '3. Virkni og mælingar — kennsla', steps: [...openPart('virkni')] },
    {
      name: '3. Virkni og mælingar — geislunin í kring',
      steps: [
        ...startPart('virkni'),
        ...pastItems(itemNumbers('1'), ITEM_CHOICE, itemNumbers('1')),
      ],
      loop: typedItem('5'),
    },
    {
      name: '3. Virkni og mælingar — virkni úr fjölda atóma',
      steps: [
        ...startPart('virkni'),
        ...pastItems(itemNumbers('1'), ITEM_CHOICE, itemNumbers('1'), itemNumbers('1')),
      ],
      loop: galvPowerItem,
    },
    {
      name: '3. Virkni og mælingar — mynd af líffæri',
      steps: [
        ...startPart('virkni'),
        ...pastItems(
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          itemNumbers('1'),
          galvPower('9,9', '1')
        ),
      ],
      loop: itemLoop(ITEM_CHOICE, ITEM_TALL),
    },
    { name: '4. Aldur með kolefni-14 — kennsla', steps: [...openPart('kolefni')] },
    {
      name: '4. Aldur með kolefni-14 — viðarkol',
      steps: [...startPart('kolefni'), ...pastItems(ITEM_CHOICE, itemNumbers('1'))],
      loop: typedItem('5'),
    },
    {
      name: '4. Aldur með kolefni-14 — hvað er hægt að aldursgreina',
      steps: [
        ...startPart('kolefni'),
        ...pastItems(
          ITEM_CHOICE,
          ...Array.from({ length: 4 }, () => itemNumbers('1')),
          ITEM_CHOICE,
          ITEM_CHOICE
        ),
        { css: '[role="checkbox"]' },
        ...tapButtons('Athuga'),
        SETTLE,
      ],
    },
    {
      name: 'Klukkan í berginu — þrír kristallar',
      steps: [...HELM_TO_CRYSTAL],
      loop: searchLoop('Láta tímann líða'),
    },
    {
      name: 'Klukkan í berginu — blý frá upphafi',
      steps: [...searched(HELM_TO_CRYSTAL, 'Láta tímann líða')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Klukkan í berginu — lok',
      steps: [...searched(HELM_TO_CRYSTAL, 'Láta tímann líða'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    { name: '5. Aldur bergs — kennsla', steps: [...openPart('berg')] },
    {
      name: '5. Aldur bergs — aldur úr mössum',
      steps: [...startPart('berg'), ...pastItems(itemNumbers('1'), itemNumbers('1'))],
      loop: typedItem('9'),
    },
    {
      name: '5. Aldur bergs — kalíum og argon',
      steps: [
        ...startPart('berg'),
        ...pastItems(
          itemNumbers('1'),
          itemNumbers('1'),
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1')
        ),
      ],
      loop: itemLoop(ITEM_CHOICE, ITEM_TALL),
    },
    { name: '6. Geislaskammtur — kennsla', steps: [...openPart('skammtur')] },
    {
      name: '6. Geislaskammtur — gray',
      steps: [...startPart('skammtur'), ...pastItems(ITEM_CHOICE)],
      loop: typedItem('1'),
    },
    {
      name: '6. Geislaskammtur — alfageislar í lungum',
      steps: [
        ...startPart('skammtur'),
        ...pastItems(ITEM_CHOICE, itemNumbers('1'), ITEM_CHOICE, itemNumbers('1')),
      ],
      loop: itemLoop(
        [{ clickRole: ['radio', 'Súrefnið í lungunum hvarfast við alfaeindirnar'] }],
        ITEM_TALL
      ),
    },
    {
      name: '5. Aldur bergs — niðurstöður',
      steps: [
        ...startPart('berg'),
        ...pastItems(
          itemNumbers('1'),
          itemNumbers('1'),
          itemNumbers('1'),
          ITEM_CHOICE,
          itemNumbers('1'),
          ITEM_CHOICE
        ),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        WAIT_GUARD,
        ...tapButtons('Sjá niðurstöður'),
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
  '3-ar/kjarnorka': [
    { name: 'valmynd', steps: [] },
    {
      name: 'Kanna — þrír kjarnar á vog',
      steps: [...ORKA_TO_PILE],
      loop: searchLoop('Nifteindir, einni fleiri'),
    },
    {
      name: 'Kanna — massinn sem vantar',
      steps: [...searched(ORKA_TO_PILE, 'Nifteindir, einni fleiri')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — bruni metans',
      steps: [...searched(ORKA_TO_PILE, 'Nifteindir, einni fleiri'), ...VARMABEKKUR_PREDICT],
      loop: PART_PREDICTION,
    },
    {
      name: 'Kanna — lok',
      steps: [
        ...searched(ORKA_TO_PILE, 'Nifteindir, einni fleiri'),
        ...VARMABEKKUR_PREDICT,
        ...VARMABEKKUR_PREDICT,
        SETTLE,
      ],
    },
    { name: '1. Massarýrð og bindiorka — kennsla', steps: [...openPart('bindiorka')] },
    {
      name: '1. Massarýrð og bindiorka — lausar eindir',
      steps: [...startPart('bindiorka')],
      loop: typedItem('9'),
    },
    {
      name: '1. Massarýrð og bindiorka — hvað bindiorka er',
      steps: [...startPart('bindiorka'), ...pastItems(itemNumbers('1'), itemNumbers('1'))],
      loop: itemLoop(ITEM_CHOICE),
    },
    {
      name: '1. Massarýrð og bindiorka — nitur-14',
      steps: [
        ...startPart('bindiorka'),
        ...pastItems(itemNumbers('1'), itemNumbers('1'), ITEM_CHOICE),
      ],
      loop: typedItem('9'),
    },
    {
      name: '1. Massarýrð og bindiorka — súrefni-16',
      steps: [
        ...startPart('bindiorka'),
        ...pastItems(itemNumbers('1'), itemNumbers('1'), ITEM_CHOICE, itemNumbers('1')),
      ],
      loop: galvPowerItem,
    },
    {
      name: 'Bindiorkuferillinn — toppurinn',
      steps: [...ORKA_TO_TOP],
      loop: searchLoop('Mæla'),
    },
    {
      name: 'Bindiorkuferillinn — endarnir tveir',
      steps: [...searched(ORKA_TO_TOP, 'Mæla')],
      loop: PART_PREDICTION,
    },
    {
      name: 'Bindiorkuferillinn — lok',
      steps: [...searched(ORKA_TO_TOP, 'Mæla'), ...VARMABEKKUR_PREDICT, SETTLE],
    },
    { name: '2. Bindiorka á hverja kjarnaeind — kennsla', steps: [...openPart('kjarnaeind')] },
    {
      name: '2. Bindiorka á hverja kjarnaeind — fjórir kjarnar á ferlinum',
      steps: [...startPart('kjarnaeind'), ...pastItems(galvPower('1', '1'))],
      loop: itemLoop(ITEM_CHOICE, ITEM_TALL),
    },
    {
      name: '2. Bindiorka á hverja kjarnaeind — raðað',
      steps: [
        ...startPart('kjarnaeind'),
        ...pastItems(galvPower('1', '1'), ITEM_CHOICE, ITEM_CHOICE),
      ],
      loop: itemLoop(ITEM_ORDER),
    },
    { name: '3. Klofnun og samruni — kennsla', steps: [...openPart('klofnun')] },
    {
      name: '3. Klofnun og samruni — hvaða jafna',
      steps: [...startPart('klofnun')],
      loop: itemLoop(ITEM_CHOICE),
    },
    {
      name: '3. Klofnun og samruni — nifteindir sem losna',
      steps: [...startPart('klofnun'), ...pastItems(ITEM_CHOICE)],
      loop: typedItem('9'),
    },
    {
      name: '3. Klofnun og samruni — hvenær losnar orka',
      steps: [
        ...startPart('klofnun'),
        ...pastItems(ITEM_CHOICE, itemNumbers('1'), ITEM_CHOICE, ITEM_CHOICE),
      ],
      loop: itemLoop(ITEM_BOX),
    },
    { name: '4. Orka úr kjarnahvarfi — kennsla', steps: [...openPart('orkan')] },
    {
      name: '4. Orka úr kjarnahvarfi — massinn sem hverfur',
      steps: [...startPart('orkan')],
      loop: typedItem('9'),
    },
    {
      name: '4. Orka úr kjarnahvarfi — eitt gramm',
      steps: [...startPart('orkan'), ...pastItems(itemNumbers('1'), galvPower('1', '1'))],
      loop: galvPowerItem,
    },
    {
      name: '4. Orka úr kjarnahvarfi — hvort eldsneytið',
      steps: [
        ...startPart('orkan'),
        ...pastItems(
          itemNumbers('1'),
          galvPower('1', '1'),
          galvPower('1', '1'),
          itemNumbers('1'),
          itemNumbers('1')
        ),
      ],
      loop: itemLoop(ITEM_CHOICE, ITEM_TALL),
    },
    {
      name: 'Keðjuhvarfið — magnið',
      steps: [...ORKA_TO_FATES],
      loop: searchLoop('3'),
    },
    {
      name: 'Keðjuhvarfið — stangirnar',
      steps: [...ORKA_TO_STEADY],
      loop: searchLoop('Bíða eitt skref'),
    },
    {
      name: 'Keðjuhvarfið — lok',
      steps: [...searched(ORKA_TO_STEADY, 'Bíða eitt skref'), SETTLE],
    },
    { name: '5. Kjarnaofninn — kennsla', steps: [...openPart('ofn')] },
    {
      name: '5. Kjarnaofninn — hvar eru stangirnar',
      steps: [...startPart('ofn'), ...pastItems(ITEM_CHOICE)],
      loop: itemLoop(ITEM_CHOICE, ITEM_TALL),
    },
    {
      name: '5. Kjarnaofninn — sesíum-137',
      steps: [...startPart('ofn'), ...pastItems(...Array.from({ length: 5 }, () => ITEM_CHOICE))],
      loop: typedItem('9'),
    },
    {
      name: '5. Kjarnaofninn — niðurstöður',
      steps: [
        ...startPart('ofn'),
        ...pastItems(...Array.from({ length: 5 }, () => ITEM_CHOICE), itemNumbers('1')),
        ...ITEM_CHOICE,
        ...tapButtons('Athuga'),
        WAIT_GUARD,
        ...tapButtons('Sjá niðurstöður'),
        SETTLE,
      ],
    },
    // Leystu á blaði (2027-01-01), solved on paper: no verdict, so no play loop.
    ...BLAD_PATHS,
  ],
};
