import { type PaperSlot, type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the first with two or
 * three versions, which come in turn as the student practises again. The substances are this
 * game's own.
 * Never take a task or a number from a class test, which is confidential.
 */

export const OXUNARTOLUR: PaperTask = {
  id: 'oxunartolur',
  heading: 'Oxunartölur með útreikningi',
  task: ['Finndu oxunartölu frumefnisins sem er nefnt við hverja formúlu.'],
  parts: ['S í H₂SO₃', 'Mn í MnO₄⁻', 'N í NH₄⁺', 'Cl í Mg(ClO₃)₂'],
  solution: [
    'Ég kalla óþekktu oxunartöluna x. Summan á að vera jöfn hleðslunni, 0 fyrir efni án hleðslu. H er +1 og O er −2.',
    'a) {2 · (+1) + x + 3 · (−2) = 0}, svo {x = +4}.',
    'b) {x + 4 · (−2) = −1}, svo {x = +7}.',
    'c) {x + 4 · (+1) = +1}, svo {x = −3}.',
    'd) Mg er í flokki 2 og er +2. {2 + 2x + 6 · (−2) = 0}, svo {2x = +10} og {x = +5}.',
  ],
  checks: [
    { id: 'jafna', text: 'Ég skrifaði summuna fyrir hverja formúlu, ekki aðeins svarið.' },
    { id: 'hledsla', text: 'Summan er jöfn hleðslu jónarinnar í b- og c-lið.' },
    { id: 'svigi', text: 'Ég taldi tvö Cl og sex O í d-lið.' },
    { id: 'formerki', text: 'Formerki er við hverja oxunartölu.' },
  ],
};

const OXUNARTOLUR_2: PaperTask = {
  id: 'oxunartolur-2',
  heading: OXUNARTOLUR.heading,
  task: OXUNARTOLUR.task,
  parts: ['C í H₂C₂O₄', 'Cr í CrO₄²⁻', 'S í HS⁻', 'N í Ca(NO₂)₂'],
  solution: [
    OXUNARTOLUR.solution[0],
    'a) {2 · (+1) + 2x + 4 · (−2) = 0}, svo {2x = +6} og {x = +3}.',
    'b) {x + 4 · (−2) = −2}, svo {x = +6}.',
    'c) {(+1) + x = −1}, svo {x = −2}.',
    'd) Ca er í flokki 2 og er +2. {2 + 2x + 4 · (−2) = 0}, svo {2x = +6} og {x = +3}.',
  ],
  checks: [
    OXUNARTOLUR.checks[0],
    OXUNARTOLUR.checks[1],
    { id: 'svigi', text: 'Ég taldi tvö C í a-lið, og tvö N og fjögur O í d-lið.' },
    OXUNARTOLUR.checks[3],
  ],
};

const OXUNARTOLUR_3: PaperTask = {
  id: 'oxunartolur-3',
  heading: OXUNARTOLUR.heading,
  task: OXUNARTOLUR.task,
  parts: ['P í H₄P₂O₇', 'Cl í ClO₄⁻', 'P í PH₄⁺', 'S í Al₂(SO₃)₃'],
  solution: [
    OXUNARTOLUR.solution[0],
    'a) {4 · (+1) + 2x + 7 · (−2) = 0}, svo {2x = +10} og {x = +5}.',
    'b) {x + 4 · (−2) = −1}, svo {x = +7}.',
    'c) {x + 4 · (+1) = +1}, svo {x = −3}.',
    'd) Al er í flokki 13 og er +3. {2 · (+3) + 3x + 9 · (−2) = 0}, svo {3x = +12} og {x = +4}.',
  ],
  checks: [
    OXUNARTOLUR.checks[0],
    OXUNARTOLUR.checks[1],
    { id: 'svigi', text: 'Ég taldi tvö P í a-lið, og þrjú S og níu O í d-lið.' },
    OXUNARTOLUR.checks[3],
  ],
};

export const OXUN_AFOXUN: PaperTask = {
  id: 'oxun-afoxun',
  heading: 'Hvað oxast og hvað afoxast?',
  task: ['Ál er sett í lausn af kopar(II)klóríði: {2Al(s) + 3CuCl₂(aq) →} {2AlCl₃(aq) + 3Cu(s)}'],
  parts: [
    'Skrifaðu oxunartölur allra frumefna báðum megin.',
    'Hvað oxast og hvað afoxast? Rökstyddu með oxunartölunum.',
    'Hvert efnanna er oxari og hvert er afoxari?',
    'Hve margar rafeindir flytjast í allt, eins og jafnan er skrifuð?',
  ],
  solution: [
    'a) Hvarfefni: Al er 0, Cu er +2 og Cl er −1. Myndefni: Al er +3, Cl er −1 og Cu er 0.',
    'b) Al oxast. Oxunartalan hækkar úr 0 í +3 því hvert atóm missir þrjár rafeindir. Cu afoxast. Oxunartalan lækkar úr +2 í 0 því hver jón tekur við tveimur rafeindum. Cl breytist ekki.',
    'c) CuCl₂ er oxari því það tekur við rafeindum frá álinu. Al er afoxari því það gefur þær.',
    'd) Tvö Al missa {2 × 3 = 6} rafeindir og þrjár Cu²⁺ taka við {3 × 2 = 6}. Það flytjast 6 rafeindir.',
  ],
  checks: [
    { id: 'allar', text: 'Ég skrifaði oxunartölur fyrir Al, Cu og Cl báðum megin.' },
    { id: 'rok', text: 'Ég rökstuddi með því að oxunartalan hækkar eða lækkar.' },
    { id: 'ofugt', text: 'Efnið sem oxast er afoxarinn og efnið sem afoxast er í oxaranum.' },
    { id: 'jafnt', text: 'Rafeindirnar sem tapast eru jafn margar og þær sem tekið er við.' },
  ],
};

export const NAGLI: PaperTask = {
  id: 'nagli',
  heading: 'Járnnagli og silfurvír',
  task: [
    'Járnnagli er settur í bláa lausn af CuSO₄. Silfurvír er settur í aðra eins lausn. Hér er hluti af virkniröð málma: {Zn, Fe, Sn, Pb,} {[H], Cu, Ag}.',
  ],
  parts: [
    'Hvað gerist í hvoru glasi? Rökstyddu með virkniröðinni.',
    'Skrifaðu nettójónajöfnu fyrir það sem gerist.',
    'Hvað sérðu gerast á málminum og í lausninni?',
  ],
  solution: [
    'a) Fe er á undan Cu í virkniröðinni og gefur því Cu²⁺ rafeindir. Járnið hvarfast. Ag er á eftir Cu og getur ekki gefið Cu²⁺ rafeindir. Í glasinu með silfrinu gerist ekkert.',
    'b) {Fe(s) + Cu²⁺(aq) →} {Fe²⁺(aq) + Cu(s)}. Súlfatjónin er meðjón og er ekki í jöfnunni.',
    'c) Rauðbrúnn kopar sest á naglann. Blái liturinn dofnar því hann kemur frá Cu²⁺, og þeim jónum fækkar.',
  ],
  checks: [
    { id: 'baedi', text: 'Ég svaraði fyrir bæði glösin.' },
    { id: 'rod', text: 'Ég bar hvorn málm saman við Cu í virkniröðinni.' },
    { id: 'jafna', text: 'Atóm og hleðsla eru jöfn báðum megin og meðjónin er ekki með.' },
    { id: 'syn', text: 'Ég lýsti bæði naglanum og lausninni og skýrði litinn.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  [OXUNARTOLUR, OXUNARTOLUR_2, OXUNARTOLUR_3],
  OXUN_AFOXUN,
  NAGLI,
];
