import { type PaperTask } from '@shared/components/PaperTasks';

import { makeSalt, react, renderEquation, solubility } from '../engine/precipitation';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

/** An equation that breaks at its arrow and at each plus. */
const written = (equation: string) =>
  equation
    .split(' → ')
    .map((side, i) =>
      side
        .split(' + ')
        .map((term, j) => `{${i > 0 && j === 0 ? '→ ' : ''}${j > 0 ? '+ ' : ''}${term}}`)
        .join(' ')
    )
    .join(' ');

// --------------------------------------------------------- 1. three equations

export const PHOSPHATE = react(makeSalt('Cu²⁺', 'Cl⁻'), makeSalt('Na⁺', 'PO₄³⁻'));

const JOFNUR: PaperTask = {
  id: 'jofnur',
  heading: 'Þrjár jöfnur fyrir eitt hvarf',
  task: ['Vatnslausnum af kopar(II)klóríði, CuCl₂, og natríumfosfati, Na₃PO₄, er blandað saman.'],
  parts: [
    'Skrifaðu stillta sameindajöfnu og merktu ástand efnanna.',
    'Skrifaðu heildarjónajöfnuna.',
    'Skrifaðu nettójónajöfnuna og nefndu meðjónirnar.',
  ],
  solution: [
    `a) ${written(renderEquation(PHOSPHATE.molecular))}`,
    `b) ${written(renderEquation(PHOSPHATE.complete))}`,
    `c) ${written(renderEquation(PHOSPHATE.net))}`,
    `Meðjónirnar eru ${PHOSPHATE.spectators.map(({ formula }) => formula).join(' og ')}. Þær eru eins báðum megin og falla því út.`,
  ],
  checks: [
    { id: 'formulur', text: 'Formúlur myndefnanna stemma við hleðslurnar: Cu₃(PO₄)₂ og NaCl.' },
    { id: 'stillt', text: 'Sameindajafnan er stillt.' },
    { id: 'astand', text: 'Ástand er við öll efni: (s) við botnfallið og (aq) við hitt.' },
    { id: 'heilt', text: 'Botnfallið er ekki klofið í jónir, en öll auðleyst sölt eru það.' },
    { id: 'hledsla', text: 'Heildarhleðslan í nettójónajöfnunni er sú sama báðum megin.' },
  ],
};

// ------------------------------------------------- 2. does a solid form, and why

export const MIXES = {
  a: react(makeSalt('K⁺', 'Br⁻'), makeSalt('Pb²⁺', 'NO₃⁻')),
  b: react(makeSalt('NH₄⁺', 'Cl⁻'), makeSalt('K⁺', 'SO₄²⁻')),
  c: react(makeSalt('Mg²⁺', 'Cl⁻'), makeSalt('K⁺', 'OH⁻')),
};
const rule = (cation: string, anion: string) => {
  const { rule: found } = solubility(makeSalt(cation, anion));
  return `${found.text} ${found.exceptionText}`;
};

const REGLUR: PaperTask = {
  id: 'reglur',
  heading: 'Myndast botnfall?',
  task: [
    'Vatnslausnum þessara efna er blandað saman. Segðu í hvert sinn hvort botnfall myndast og hvert það er. Rökstyddu með leysnireglu.',
  ],
  parts: ['KBr og Pb(NO₃)₂', 'NH₄Cl og K₂SO₄', 'MgCl₂ og KOH'],
  solution: [
    `a) Já, PbBr₂. ${rule('Pb²⁺', 'Br⁻')}`,
    'b) Nei. Möguleg efni eru (NH₄)₂SO₄ og KCl. Bæði eru auðleyst, því þau innihalda NH₄⁺ eða K⁺. Jónirnar eru áfram í lausninni og ekkert hvarf verður.',
    `c) Já, Mg(OH)₂. ${rule('Mg²⁺', 'OH⁻')}`,
  ],
  checks: [
    { id: 'baedi', text: 'Ég skrifaði bæði efnin sem gætu myndast í hverri blöndu.' },
    { id: 'formulur', text: 'Formúlurnar eru réttar: PbBr₂ og Mg(OH)₂.' },
    { id: 'regla', text: 'Ég skrifaði regluna, ekki bara já eða nei.' },
    { id: 'undantekning', text: 'Í a-lið nefndi ég að Pb²⁺ er undantekning.' },
  ],
};

// ------------------------------------------------------------ 3. draw the glass

const TEIKNING: PaperTask = {
  id: 'teikning',
  heading: 'Teiknaðu glasið',
  task: [
    'Í glasi A er lausn af AgNO₃ og í glasi B er lausn af NaCl. Hugsaðu þér að aðeins séu 3 formúlueiningar af salti í hvoru glasi. Öllu úr B er hellt í A.',
  ],
  parts: [
    'Teiknaðu glasið eftir blöndun. Sýndu og merktu allar jónirnar.',
    'Útskýrðu í einni eða tveimur setningum hvers vegna sumar jónir eru á botninum en aðrar ekki.',
  ],
  solution: [
    'a) Á botninum eru 3 Ag⁺ og 3 Cl⁻ þétt saman og skiptast á. Í lausninni eru 3 Na⁺ og 3 NO₃⁻, dreifðar og hver í sínu lagi.',
    'b) Ag⁺ og Cl⁻ mynda torleyst salt, AgCl, sem fellur út. NaNO₃ er auðleyst, svo Na⁺ og NO₃⁻ haldast í lausninni. Þær eru meðjónir.',
  ],
  checks: [
    { id: 'fjoldi', text: 'Á myndinni eru 3 af hverri jón, 12 jónir alls.' },
    { id: 'botnfall', text: 'Ag⁺ og Cl⁻ snertast á botninum.' },
    { id: 'dreifdar', text: 'Na⁺ og NO₃⁻ eru aðskildar í lausninni, ekki saman sem NaNO₃.' },
    { id: 'hledslur', text: 'Hleðslur eru merktar á allar jónirnar.' },
    { id: 'rok', text: 'Ég notaði orðin torleyst og auðleyst í útskýringunni.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [JOFNUR, REGLUR, TEIKNING];
