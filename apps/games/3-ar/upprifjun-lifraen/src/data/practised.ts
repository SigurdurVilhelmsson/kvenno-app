import type { Practised } from '@shared/components/Sections';

const section =
  (game: string, file: string) =>
  (screen: string, title: string): Practised => ({
    game,
    section: title,
    href: `${file}.html#${screen}`,
  });
/** A second-year game, opened as the elective's list opens it. */
const year2 =
  (game: string, file: string) =>
  (screen: string, title: string): Practised => ({
    game,
    section: title,
    href: `../../2-ar/games/${file}.html?ar=3#${screen}`,
  });

const names = year2('Lífræn nafnagift', 'organic-nomenclature');
const shapes = year2('VSEPR-rúmfræði', 'vsepr-geometry');
const reactions = section('Lífræn efnahvörf', 'lifraen-efnahvorf');
const chiral = section('Hendni', 'hendni');
const sugars = section('Sykrur', 'sykrur');
const lipids = section('Fituefni', 'fituefni');
const proteins = section('Prótein', 'protein');

/**
 * Where the course's games practise each topic, by the names on their menus. A test opens every
 * game's source and holds the file, the address and both names to it.
 */
export const PRACTISED = {
  groups: names('level3', '3. Fimm virknihópar'),
  names: names('alcohols', 'Alkóhól, aldehýð og ketón'),
  forms: names('forms', 'Cis, trans, E og Z'),
  bonds: shapes('bonds', 'σ- og π-tengi í stærri sameindum'),
  attack: reactions('hver', '1. Kjarnsækin og rafsækin efni'),
  swap: reactions('skipti', '3. Kjarnsækin skiptihvörf'),
  paths: reactions('leidir', '4. SN1 og SN2'),
  ring: reactions('bensen', '5. Hvörf á bensenhring'),
  addition: reactions('alagning', '6. Álagningarhvörf'),
  redox: reactions('redox', '7. Oxun og afoxun'),
  radicals: reactions('stakeindir', '8. Stakeindir og fjölliður'),
  centres: chiral('midjur', '2. Hendnimiðjur'),

  chain: sugars('kedja', '1. Sykrur í keðju'),
  rings: sugars('hringur', '2. Sykrur í hring'),
  doubles: sugars('tvisykrur', '3. Tvísykrur'),
  polymers: sugars('fjolsykrur', '4. Fjölsykrur'),
  acids: lipids('fitusyrur', '1. Fitusýrur'),
  fats: lipids('thriglyserid', '2. Þríglýseríð'),
  lipidKinds: lipids('flokkar', '3. Flokkar fituefna'),
  soap: lipids('sapa', '4. Sápa'),
  amino: proteins('aminosyrur', '1. Amínósýrur'),
  charge: proteins('hledsla', '2. Hleðsla og pH'),
  peptide: proteins('peptid', '3. Peptíð'),
  fold: proteins('umbrot', '4. Umbrot og afmyndun'),
} satisfies Record<string, Practised>;
