import type { Practised } from '@shared/components/Sections';

const inGame =
  (game: string, file: string) =>
  (screen: string, title: string): Practised => ({
    game,
    section: title,
    href: `${file}.html#${screen}`,
  });

/**
 * Where the course's games practise each topic, by the names on their menus. A test opens every
 * game's source and holds the file, the address and both names to it.
 */
const gas = inGame('Gaslögmál', 'gas-law-challenge');
const constant = inGame('Jafnvægisfastinn', 'jafnvaegisfasti');
const shift = inGame('Hliðrun jafnvægis', 'equilibrium-shifter');
const acid = inGame('Sýrufastinn', 'syrufastinn');
const buffer = inGame('Stuðpúðasmíði', 'buffer-recipe-creator');
const titration = inGame('pH Títrun', 'ph-titration');
const solubility = inGame('Leysnijafnvægi', 'leysnijafnvaegi');
const gibbs = inGame('Gibbs-orka', 'thermodynamics-predictor');

export const PRACTISED = {
  gasLaw: gas('hluti1', '1. Kjörgaslögmálið'),
  partial: gas('blondur', '4. Gasblöndur og efnahvörf'),
  expression: constant('skilja', '1. Stæðan fyrir K'),
  quotient: constant('aefa', '2. Kc, Kp og hvarfstuðullinn Q'),
  ice: constant('beita', '3. Reikna með ICE-töflu'),
  shift: shift('aefing', 'Æfingahamur'),
  basics: acid('grunnur', 'Sýrur, basar og pH'),
  ranking: acid('rodun', 'Raðaðu sýrum eftir Ka'),
  weak: acid('aefa', '2. pH veikrar sýru'),
  start: acid('upphaf', 'Frá pH til upphafsstyrks'),

  pairs: buffer('sort', 'Er þetta stuðpúði?'),
  buffer: buffer('level2', '2. Henderson-Hasselbalch-jafnan'),
  titration: titration('level3', '3. Styrkur og pH í títrun'),
  curve: titration('ferill', 'Teiknaðu ferilinn'),
  solubility: solubility('gramm', 'Leysni í g/L og Ksp úr pH'),
  entropy: gibbs('formerki', 'Formerki ΔS'),
  gibbs: gibbs('learning-beginner', '1. Reikna ΔG°'),
  gibbsK: gibbs('gibbsK', '4. ΔG° og K'),
} satisfies Record<string, Practised>;
