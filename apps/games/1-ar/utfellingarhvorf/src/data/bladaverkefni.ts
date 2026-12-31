import { type PaperSlot, type PaperTask } from '@shared/components/PaperTasks';

import { makeSalt, react, renderEquation, solubility } from '../engine/precipitation';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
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

const equationTask = (given: {
  id: string;
  /** The two salts as the task names them, after `af`. */
  names: string;
  reaction: ReturnType<typeof react>;
  products: string;
}): PaperTask => {
  const { molecular, complete, net, spectators } = given.reaction;
  return {
    id: given.id,
    heading: 'Þrjár jöfnur fyrir eitt hvarf',
    task: [`Vatnslausnum af ${given.names} er blandað saman.`],
    parts: [
      'Skrifaðu stillta sameindajöfnu og merktu ástand efnanna.',
      'Skrifaðu heildarjónajöfnuna.',
      'Skrifaðu nettójónajöfnuna og nefndu meðjónirnar.',
    ],
    solution: [
      `a) ${written(renderEquation(molecular))}`,
      `b) ${written(renderEquation(complete))}`,
      `c) ${written(renderEquation(net))}`,
      `Meðjónirnar eru ${spectators.map(({ formula }) => formula).join(' og ')}. Þær eru eins báðum megin og falla því út.`,
    ],
    checks: [
      {
        id: 'formulur',
        text: `Formúlur myndefnanna stemma við hleðslurnar: ${given.products}.`,
      },
      { id: 'stillt', text: 'Sameindajafnan er stillt.' },
      { id: 'astand', text: 'Ástand er við öll efni: (s) við botnfallið og (aq) við hitt.' },
      { id: 'heilt', text: 'Botnfallið er ekki klofið í jónir, en öll auðleyst sölt eru það.' },
      {
        id: 'hledsla',
        text: 'Heildarhleðslan í nettójónajöfnunni er sú sama báðum megin.',
      },
    ],
  };
};

const JOFNUR: readonly PaperTask[] = [
  equationTask({
    id: 'jofnur',
    names: 'kopar(II)klóríði, CuCl₂, og natríumfosfati, Na₃PO₄,',
    reaction: react(makeSalt('Cu²⁺', 'Cl⁻'), makeSalt('Na⁺', 'PO₄³⁻')),
    products: 'Cu₃(PO₄)₂ og NaCl',
  }),
  equationTask({
    id: 'jofnur-2',
    names: 'járn(III)klóríði, FeCl₃, og natríumhýdroxíði, NaOH,',
    reaction: react(makeSalt('Fe³⁺', 'Cl⁻'), makeSalt('Na⁺', 'OH⁻')),
    products: 'Fe(OH)₃ og NaCl',
  }),
  equationTask({
    id: 'jofnur-3',
    names: 'kalsíumklóríði, CaCl₂, og kalíumfosfati, K₃PO₄,',
    reaction: react(makeSalt('Ca²⁺', 'Cl⁻'), makeSalt('K⁺', 'PO₄³⁻')),
    products: 'Ca₃(PO₄)₂ og KCl',
  }),
];

// ------------------------------------------------- 2. does a solid form, and why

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

const REGLUR_2: PaperTask = {
  id: 'reglur-2',
  heading: REGLUR.heading,
  task: REGLUR.task,
  parts: ['Sr(NO₃)₂ og Na₂SO₄', 'KNO₃ og NaCl', 'Na₂CO₃ og CaCl₂'],
  solution: [
    `a) Já, SrSO₄. ${rule('Sr²⁺', 'SO₄²⁻')}`,
    'b) Nei. Möguleg efni eru KCl og NaNO₃. Bæði eru auðleyst, því þau innihalda K⁺ eða Na⁺. Jónirnar eru áfram í lausninni og ekkert hvarf verður.',
    `c) Já, CaCO₃. ${rule('Ca²⁺', 'CO₃²⁻')}`,
  ],
  checks: [
    REGLUR.checks[0],
    { id: 'formulur', text: 'Formúlurnar eru réttar: SrSO₄ og CaCO₃.' },
    REGLUR.checks[2],
    { id: 'undantekning', text: 'Í a-lið nefndi ég að Sr²⁺ er undantekning.' },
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

export const PAPER_TASKS: readonly PaperSlot[] = [JOFNUR, [REGLUR, REGLUR_2], TEIKNING];
