import { type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The
 * substances are this game's own. Never take a task or a
 * number from a class test, which is confidential.
 */

export const KRAFTAR: PaperTask = {
  id: 'kraftar',
  heading: 'Raðaðu eftir suðumarki',
  task: [
    'Bútan, {CH₃CH₂CH₂CH₃}, própanon, {CH₃COCH₃}, og própan-1-ól, {CH₃CH₂CH₂OH}, hafa næstum sama mólmassa, 58 til 60 g/mól.',
  ],
  parts: [
    'Hvaða millisameindakraftar verka á milli sameinda í hverju efni?',
    'Raðaðu efnunum eftir hækkandi suðumarki.',
    'Rökstyddu röðina.',
  ],
  solution: [
    'a) Bútan er óskautað og hefur aðeins London-krafta. Própanon er skautað því C=O er skautað tengi. Það hefur London-krafta og tvískautskrafta. Própan-1-ól hefur London-krafta, tvískautskrafta og vetnistengi því H er bundið við O.',
    'b) {bútan < própanon < própan-1-ól}',
    'c) Sameindirnar eru álíka stórar, svo London-kraftarnir eru álíka sterkir. Munurinn liggur í hinum kröftunum. Vetnistengi eru sterkari en venjulegir tvískautskraftar. Því sterkari sem kraftarnir eru, því meiri orku þarf til að skilja sameindirnar að og því hærra er suðumarkið.',
  ],
  checks: [
    { id: 'london', text: 'Ég skrifaði London-krafta við öll efnin þrjú.' },
    {
      id: 'vetnistengi',
      text: 'Ég skrifaði vetnistengi aðeins þar sem H er bundið við O, N eða F.',
    },
    { id: 'massi', text: 'Ég nefndi að sameindirnar eru álíka stórar.' },
    { id: 'orka', text: 'Ég tengdi styrk kraftanna við orkuna sem þarf til að efnið sjóði.' },
  ],
};

export const VETNISTENGI: PaperTask = {
  id: 'vetnistengi',
  heading: 'Teiknaðu vetnistengi',
  task: ['Metanól, CH₃OH, blandast vel við vatn.'],
  parts: [
    'Teiknaðu eina sameind af hvoru efni og vetnistengi á milli þeirra. Merktu δ+ og δ− á atómin sem tengið er á milli.',
    'Útskýrðu hvers vegna metan, CH₄, myndar ekki vetnistengi við vatn.',
  ],
  solution: [
    'a) Myndin sýnir eina leið. H í OH-hópi metanóls er δ+ og O í vatni er δ−. Tengið er punktalína á milli þeirra. Það má líka teikna tengið frá H í vatni að O í metanóli.',
    'b) Til að vetnistengi myndist þarf H að vera bundið við mjög rafneikvætt atóm, O, N eða F. Í CH₄ er allt vetnið bundið við C. Rafneikvæðni C og H er svipuð, svo H verður nær óhlaðið og dregst lítið að O í vatni.',
  ],
  checks: [
    {
      id: 'punktalina',
      text: 'Vetnistengið er punktalína en tengin innan sameindanna heilar línur.',
    },
    { id: 'atomin', text: 'Tengið er frá H sem er bundið við O og að O í hinni sameindinni.' },
    { id: 'delta', text: 'H er merkt δ+ og O er merkt δ−.' },
    { id: 'metan', text: 'Ég útskýrði metan með því að H er bundið við C.' },
  ],
};

/** At room temperature. */
export const HALOGEN_ROWS: string[][] = [
  ['F₂', 'Gas'],
  ['Cl₂', 'Gas'],
  ['Br₂', 'Vökvi'],
  ['I₂', 'Fast efni'],
];

export const HALOGENAR: PaperTask = {
  id: 'halogenar',
  heading: 'Gas, vökvi og fast efni',
  task: ['Taflan sýnir ham halógenanna við stofuhita.'],
  parts: [
    'Hvaða kraftar verka á milli sameinda í þessum efnum? Hvers vegna?',
    'Útskýrðu hvers vegna F₂ er gas en I₂ fast efni.',
    'HF sýður við miklu hærri hita en F₂ þó að HF sé léttari sameind. Útskýrðu hvers vegna.',
  ],
  solution: [
    'a) Aðeins London-kraftar. Atómin í hverri sameind eru eins, svo tengið er óskautað og sameindin líka.',
    'b) I₂ hefur miklu fleiri rafeindir en F₂ og rafeindaskýið er stærra. Það aflagast auðveldlega og þá verða London-kraftarnir sterkari. Við stofuhita nægja þeir til að halda I₂-sameindunum á sínum stað í föstu efni en F₂-sameindunum ekki einu sinni saman í vökva.',
    'c) Í HF er H bundið við F, svo vetnistengi myndast á milli sameindanna. Þau eru miklu sterkari en London-kraftarnir á milli F₂-sameinda. Það þarf því meiri orku til að skilja HF-sameindir að.',
  ],
  checks: [
    { id: 'oskautud', text: 'Ég útskýrði hvers vegna sameindirnar eru óskautaðar.' },
    { id: 'rafeindir', text: 'Ég nefndi fjölda rafeinda eða stærð rafeindaskýsins.' },
    { id: 'milli', text: 'Ég skrifaði um krafta á milli sameinda, ekki um tengin inni í þeim.' },
    { id: 'hf', text: 'Ég nefndi vetnistengi í HF og bar það saman við London-krafta í F₂.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [KRAFTAR, VETNISTENGI, HALOGENAR];
