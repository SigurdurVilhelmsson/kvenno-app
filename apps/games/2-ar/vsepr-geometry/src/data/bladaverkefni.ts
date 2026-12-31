import { type PaperTask } from '@shared/components/PaperTasks';

import type { SkautunItem } from './skautun';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The
 * molecules are this game's own. Never take a task or a
 * number from a class test, which is confidential.
 */

export const LOGUN: PaperTask = {
  id: 'logun',
  heading: 'Þrjár sameindir, eitt grunnform',
  task: ['Skoðaðu sameindirnar SiH₄, NCl₃ og OF₂. Fyrra frumefnið er í miðjunni í öllum þremur.'],
  parts: [
    'Teiknaðu Lewis-mynd af hverri sameind.',
    'Finndu rúmfræði rafeindapara, sameindabyggingu og tengjahorn hverrar þeirra.',
    'Hvers vegna er sameindabyggingin ekki sú sama þó að rúmfræði rafeindaparanna sé það?',
  ],
  solution: [
    'a) Gildisrafeindir SiH₄ eru {4 + 4 × 1 = 8}, NCl₃ {5 + 3 × 7 = 26} og OF₂ {6 + 2 × 7 = 20}. Á Si er ekkert ótengt rafeindapar, á N er eitt og á O eru tvö. Á hverju F og Cl eru þrjú.',
    'b) Í öllum þremur eru fjögur svæði rafeindaþéttleika í kringum miðatómið. Rúmfræði rafeindaparanna er því ferflötungur í þeim öllum.',
    'SiH₄: Fjögur tengi og ekkert ótengt par. Sameindabyggingin er líka ferflötungur og hornið 109,5°.',
    'NCl₃: Þrjú tengi og eitt ótengt par. Sameindabyggingin er þríhyrningslaga pýramídi og hornið aðeins minna en 109,5°.',
    'OF₂: Tvö tengi og tvö ótengd pör. Sameindabyggingin er bogin og hornið minna en 109,5°.',
    'c) Rúmfræði rafeindapara tekur með öll fjögur svæðin. Sameindabyggingin lýsir aðeins hvar atómin eru. Ótengdu pörin taka pláss og ýta á tengin en sjást ekki í heiti sameindabyggingarinnar.',
  ],
  checks: [
    { id: 'lewis', text: 'Ég teiknaði Lewis-myndirnar áður en ég fann bygginguna.' },
    { id: 'svaedi', text: 'Ég taldi bæði tengi og ótengd rafeindapör á miðatóminu.' },
    { id: 'tvo-heiti', text: 'Ég gaf bæði heitin, fyrir rafeindapörin og fyrir atómin.' },
    { id: 'skyring', text: 'Ég nefndi ótengdu pörin í skýringunni í c-lið.' },
  ],
};

export const BF3: SkautunItem = {
  id: 'bf3',
  formula: 'BF₃',
  name: 'Bórtríflúoríð',
  shape: 'trigonal-planar',
  central: 'B',
  outer: ['F', 'F', 'F'],
  lonePairs: 0,
  ends: ['B', 'F'],
};
export const PF3: SkautunItem = {
  id: 'pf3',
  formula: 'PF₃',
  name: 'Fosfórtríflúoríð',
  shape: 'trigonal-pyramidal',
  central: 'P',
  outer: ['F', 'F', 'F'],
  lonePairs: 1,
  ends: ['P', 'F'],
};

export const SKAUTUN: PaperTask = {
  id: 'skautun',
  heading: 'Sömu tengi, ólík skautun',
  task: ['Bæði BF₃ og PF₃ hafa þrjú skautuð tengi við F. Samt er aðeins önnur sameindin skautuð.'],
  parts: [
    'Teiknaðu báðar sameindirnar í réttri lögun og sýndu tvískautsvægi hvers tengis með ör.',
    'Hvor sameindin er skautuð? Útskýrðu með lögun hennar.',
  ],
  solution: [
    'a) F er rafneikvæðara en bæði B og P, svo örvarnar vísa allar að F.',
    'B hefur þrjú tengi og ekkert ótengt par. BF₃ er þríhyrningslaga flatt. P hefur þrjú tengi og eitt ótengt par. PF₃ er þríhyrningslaga pýramídi.',
    'b) PF₃ er skautuð. Tengin þrjú halla öll frá ótengda parinu, svo örvarnar leggjast saman og F-hlið sameindarinnar verður neikvæðari.',
    'BF₃ er óskautuð. Örvarnar eru jafn langar, í sama fleti og með 120° á milli. Þær vega hver aðra upp og summan er 0.',
  ],
  checks: [
    { id: 'logun', text: 'BF₃ er flöt á myndinni en PF₃ er pýramídi með ótengt par á P.' },
    { id: 'orvar', text: 'Örvarnar vísa að rafneikvæðara atóminu, F.' },
    { id: 'summa', text: 'Ég sagði hvort örvarnar leggjast saman eða vega hver aðra upp.' },
    { id: 'baedar', text: 'Ég útskýrði báðar sameindirnar, ekki aðeins þá skautuðu.' },
  ],
};

export const HORN_ROWS: string[][] = [
  ['CH₄', '109,5°'],
  ['NH₃', '107°'],
  ['H₂O', '104,5°'],
];

export const HORN: PaperTask = {
  id: 'horn',
  heading: 'Hvers vegna minnkar hornið?',
  task: ['Taflan sýnir tengjahorn þriggja sameinda.'],
  parts: [
    'Hve mörg tengi og hve mörg ótengd rafeindapör eru á miðatómi hverrar sameindar?',
    'Útskýrðu hvers vegna hornið minnkar frá CH₄ til H₂O.',
  ],
  solution: [
    'a) C í CH₄ hefur fjögur tengi og ekkert ótengt par. N í NH₃ hefur þrjú tengi og eitt ótengt par. O í H₂O hefur tvö tengi og tvö ótengd pör.',
    'b) Fjögur svæði rafeindaþéttleika eru í kringum hvert miðatóm. Þau hrinda hvert öðru og fara eins langt í sundur og hægt er. Þegar svæðin eru öll eins, eins og í CH₄, er hornið 109,5°.',
    'Ótengt rafeindapar tengist aðeins einum kjarna. Það er nær miðatóminu, tekur meira pláss en tengt par og hrindir því meira frá sér. Tengin þrýstast þá saman. Í NH₃ gerir eitt ótengt par þetta en í H₂O tvö, svo hornið er minnst þar.',
  ],
  checks: [
    { id: 'talning', text: 'Ég taldi tengi og ótengd pör í öllum þremur sameindunum.' },
    { id: 'svaedi', text: 'Ég nefndi að svæðin eru fjögur í öllum þremur.' },
    { id: 'hrinding', text: 'Ég skrifaði að ótengt par hrindir meira frá sér en tengt par.' },
    { id: 'fjoldi', text: 'Ég tengdi fjölda ótengdra para við stærð hornsins.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [LOGUN, SKAUTUN, HORN];
