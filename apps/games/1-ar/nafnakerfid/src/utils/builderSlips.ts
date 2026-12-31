import { type Compound } from '../data/compounds';
import { ACID_ENDINGS, segmentName, type Morpheme, type MorphemeKind } from '../data/naming';

/** Whether an acid's name ends in `sýra` or `sýrlingur`. H₂S(aq), `vetnissúlfíð`, does not. */
export function hasAcidEnding(compound: Compound): boolean {
  return ACID_ENDINGS.some((ending) => compound.name.toLowerCase().endsWith(ending));
}

/**
 * What a wrong name built in part 3 is told at the first `Athuga`: the first
 * thing wrong with it, read from the parts chosen against the parts the name
 * is written from. It never prints the name, the Roman numeral, the ion or the
 * prefix that is right, so a second try is still the student's own
 * (`docs/game-ux-standard.md`, a first wrong verdict).
 *
 * The order is the order a name is checked in by eye: are these the right
 * parts in another order, then each kind of part the rules decide (a Roman
 * numeral, Greek prefixes, a polyatomic ion, a hydrate word), then the
 * elements themselves.
 */
export function builderSlip(compound: Compound, chosen: Pick<Morpheme, 'text' | 'kind'>[]): string {
  const target = segmentName(compound.name) ?? [];
  const of = (parts: Pick<Morpheme, 'text' | 'kind'>[], kind: MorphemeKind) =>
    parts.filter((p) => p.kind === kind).map((p) => p.text.toLowerCase());
  const same = (a: string[], b: string[]) =>
    a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

  const all = (parts: Pick<Morpheme, 'text' | 'kind'>[]) => parts.map((p) => p.text.toLowerCase());
  const hydrate = compound.category === 'hýdrat';
  const acid = compound.category === 'sýra';
  const molecular = compound.type === 'molecular';

  // The right parts, in another order.
  if (same(all(chosen), all(target))) {
    if (acid && !hasAcidEnding(compound))
      return 'Partarnir eru réttir en röðin ekki. Vetnið kemur fyrst.';
    if (acid) return 'Partarnir eru réttir en röðin ekki. Sýruendingin kemur síðast.';
    if (molecular)
      return 'Partarnir eru réttir en röðin ekki. Frumefnin standa í sömu röð og í formúlunni og hvert forskeyti beint fyrir framan frumefnið sem það telur.';
    const numeral = of(target, 'charge').length
      ? ' Rómverska talan stendur beint á eftir málminum.'
      : '';
    const water = hydrate ? ' Hýdratorðið kemur síðast.' : '';
    return `Partarnir eru réttir en röðin ekki. Jákvæða jónin kemur fyrst og sú neikvæða á eftir.${numeral}${water}`;
  }

  // A hydrate is its salt's name and then the word for the water.
  const water = [of(target, 'water'), of(chosen, 'water')];
  if (water[0].length && !water[1].length)
    return 'Þetta er hýdrat: á eftir nafni efnisins kemur sérstakt orð sem segir hve margar vatnssameindir fylgja.';
  if (!water[0].length && water[1].length)
    return 'Þetta efni er ekki hýdrat: í formúlunni er ekkert kristalvatn (·H₂O).';
  if (!same(water[0], water[1]))
    return 'Hýdratorðið passar ekki. Forskeytið í því segir hve margar vatnssameindir fylgja hverri formúlueiningu.';

  // The acid named without an ending: the general rule below would send the student wrong.
  if (acid && !hasAcidEnding(compound))
    return 'Þessi sýra er undantekning og fær enga sýruendingu. Nafnið er stofn vetnis og nafn anjónarinnar.';

  // An acid has a rule of its own, and none of the checks below describe it.
  if (acid)
    return 'Nafn sýru er stofn og sýruending. Tvígild sýra (vetni og eitt frumefni) er vetnis- + anjónin + sýra. Oxósýra tekur stofn anjónarinnar: -at verður -sýra og -ít verður -sýrlingur.';

  // The Roman numeral: only a metal with more than one charge has one.
  const numeral = [of(target, 'charge'), of(chosen, 'charge')];
  if (numeral[0].length && !numeral[1].length)
    return 'Þessi málmur getur haft fleiri en eina hleðslu. Þá þarf rómverska tölu í sviga beint á eftir nafni hans.';
  if (!numeral[0].length && numeral[1].length)
    return 'Rómversk tala á aðeins við þegar málmur getur haft fleiri en eina hleðslu. Það á ekki við hér.';
  if (!same(numeral[0], numeral[1]))
    return 'Rómverska talan er ekki rétt. Hún er hleðsla málmjónarinnar: hleðslur jónanna í formúlunni eiga að leggjast saman í núll.';

  // Greek prefixes count atoms in a molecular compound and nowhere else.
  const prefixes = [of(target, 'prefix'), of(chosen, 'prefix')];
  if (!prefixes[0].length && prefixes[1].length)
    return 'Grísk forskeyti eru ekki notuð um jónaefni. Fjöldi jónanna ræðst af hleðslum þeirra og kemur ekki fram í nafninu.';
  if (prefixes[0].length) {
    const first = chosen[0]?.text.toLowerCase();
    if (first === 'mónó' && target[0]?.text.toLowerCase() !== 'mónó')
      return 'Mónó- er sleppt fyrir framan fyrra frumefnið.';
    if (prefixes[1].length < prefixes[0].length)
      return 'Það vantar grískt forskeyti. Í sameindaefni segir forskeyti hve mörg atóm eru af frumefninu.';
    if (prefixes[1].length > prefixes[0].length)
      return 'Forskeytin eru of mörg. Forskeyti stendur aðeins þar sem það segir til um fjölda atóma.';
    if (!same(prefixes[0], prefixes[1]))
      return 'Forskeytin passa ekki við formúluna. Teldu atómin af hvoru frumefni aftur.';
  }

  // A polyatomic ion keeps its own name.
  const ions = [of(target, 'ion'), of(chosen, 'ion')];
  if (ions[0].length > ions[1].length)
    return 'Í formúlunni er hópur atóma sem myndar eina fjölatóma jón. Hún heldur sínu eigin nafni.';
  if (ions[0].length < ions[1].length)
    return molecular
      ? 'Í sameindaefni er engin fjölatóma jón: nafnið er forskeyti og frumefni.'
      : 'Hér er fjölatóma jón ofaukið. Jón úr einu frumefni endar á -íð.';
  if (!same(ions[0], ions[1]))
    return 'Fjölatóma jónin er ekki sú rétta. Skoðaðu hvaða atóm mynda hópinn í formúlunni.';

  // What is left is the elements.
  const roots = [of(target, 'root'), of(chosen, 'root')];
  const last = (list: string[]) => list[list.length - 1] ?? '';
  if (roots[1].length < roots[0].length && roots[1].some((root) => !roots[0].includes(root)))
    return 'Partur í nafninu passar ekki við formúluna og auk þess vantar part. Berðu táknin í formúlunni saman við partana.';
  if (roots[1].length < roots[0].length)
    return 'Það vantar part í nafnið. Hvert frumefni í formúlunni á sinn part í því.';
  if (roots[1].length > roots[0].length)
    return 'Í nafninu er parti ofaukið. Hvert frumefni í formúlunni kemur einu sinni fyrir.';
  if (last(roots[0]).endsWith('íð') && !last(roots[1]).endsWith('íð') && ions[0].length === 0)
    return 'Seinna frumefnið fær endinguna -íð.';
  if (!same(roots[0], roots[1]))
    return 'Eitt frumefnanna í nafninu passar ekki við formúluna. Berðu táknin í formúlunni saman við partana.';

  return 'Nafnið passar ekki við formúluna. Farðu yfir það part fyrir part: hvert frumefni eða jón í formúlunni á sinn part í nafninu.';
}
