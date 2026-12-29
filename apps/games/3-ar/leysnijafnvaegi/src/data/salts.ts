/**
 * The salts Leysnijafnvægi works with.
 *
 * **Each one carries a formula and a name, and nothing else.** The Ksp comes
 * from `@shared/data/appendix-d`, and the molar solubility, the Ksp expression
 * and every answer are computed from it. Nothing here can drift from the book,
 * because nothing here restates the book.
 *
 * **Two filters decide the pool, and both are enforced by tests.**
 *
 * 1. **No hydrolytic sulfide.** Table D.3's own footnote says the starred
 *    entries are for `MS(s) + H₂O(l) ⇌ M²⁺(aq) + HS⁻(aq) + OH⁻(aq)`, so their
 *    constant is a three-species product `[M²⁺][HS⁻][OH⁻]` and **not**
 *    `[M²⁺][S²⁻]`. Feeding CuS to `molarSolubility` would return √(6 × 10⁻³⁷),
 *    a number with no physical meaning, and it would look perfectly reasonable
 *    on screen. This is the single easiest way to ship a wrong answer in this
 *    topic, so the pool excludes them outright.
 * 2. **Prefer compounds the two books agree on.** Brown D.3 is authoritative
 *    (Siggi's ruling, 2026-09-19) and is what the engine computes with. But the
 *    Icelandic textbook's own `Leysnimargfeldi` appendix disagrees by 3× or
 *    more on 13 of the 33 compounds they share, so a student checking the book
 *    they can actually read would find the game contradicting it. Every salt
 *    below is on `AGREES_WITH_ICELANDIC_APPENDIX` except where the note says
 *    otherwise and says why.
 */

import { AGREES_WITH_ICELANDIC_APPENDIX, APPENDIX_D3_KSP } from '@shared/data/appendix-d';

import type { CompoundFormula, Salt } from '../engine/ksp';

interface SaltSource {
  formula: CompoundFormula;
  name: string;
  cation: string;
  anion: string;
  colour?: string;
  /**
   * What the salt is, and what to compare it with. Kanna lists the salts that have one. A salt
   * without one is met in part 2 only: Kanna prints the Ksp of every salt it lists, which is what
   * some of part 2's problems ask for.
   */
  context?: string;
  /** Set only where the compound is NOT in the agreeing set, with the reason. */
  divergenceNote?: string;
}

const SOURCES: SaltSource[] = [
  {
    formula: 'AgCl',
    name: 'Silfurklóríð',
    cation: 'Ag⁺',
    anion: 'Cl⁻',
    colour: 'hvítt',
    context:
      'Botnfallið úr klóríðprófinu í Útfellingarhvörfum. Þar var svarið „torleyst“. Hér er talan á bak við það orð.',
  },
  {
    formula: 'AgBr',
    name: 'Silfurbrómíð',
    cation: 'Ag⁺',
    anion: 'Br⁻',
    colour: 'fölgult',
    context: 'Ljósnæma efnið í ljósmyndafilmum. Það er torleystara en AgCl og Ksp er líka lægra.',
  },
  {
    formula: 'AgI',
    name: 'Silfurjoðíð',
    cation: 'Ag⁺',
    anion: 'I⁻',
    colour: 'gult',
    context: 'Notað til að sá í ský svo að rigni. Það er torleystast af AgCl, AgBr og AgI.',
    divergenceNote:
      'Íslenska kennslubókin segir 1,5 × 10⁻¹⁶ þar sem Brown segir 8,3 × 10⁻¹⁷ — tæplega tvöfaldur munur. Haldið hér vegna þess að silfurhalíðin þrjú saman sýna leysniröðina og munurinn er minni en stærðarþrep.',
  },
  {
    formula: 'CaF₂',
    name: 'Kalsíumflúoríð',
    cation: 'Ca²⁺',
    anion: 'F⁻',
    colour: 'hvítt',
    context:
      'Steintegundin flúorít. Tvær flúoríðjónir eru á móti hverri kalsíumjón, svo hlutfallið er 1:2.',
  },
  {
    formula: 'PbCl₂',
    name: 'Blý(II)klóríð',
    cation: 'Pb²⁺',
    anion: 'Cl⁻',
    colour: 'hvítt',
    context: 'Það leysist mun betur en flest önnur blýsölt og Ksp er hátt eftir því.',
  },
  {
    formula: 'PbF₂',
    name: 'Blý(II)flúoríð',
    cation: 'Pb²⁺',
    anion: 'F⁻',
    colour: 'hvítt',
    context: 'Hlutfallið er 1:2 eins og í CaF₂, svo það saltið sem hefur hærra Ksp leysist betur.',
  },
  {
    formula: 'Ag₂CrO₄',
    name: 'Silfurkrómat',
    cation: 'Ag⁺',
    anion: 'CrO₄²⁻',
    colour: 'múrsteinsrautt',
    context:
      'Hlutfallið er 2:1. Berðu það saman við AgCl: Ksp er lægra, en samt leysist meira af því.',
    divergenceNote:
      'Bækurnar tvær eru 7,5-falt á milli hér (Brown 1,2 × 10⁻¹², íslenska bókin 9,0 × 10⁻¹²). Haldið vegna þess að 2:1 hlutfall er nauðsynlegt til kennslu og ekkert samþykkt efni hefur það.',
  },
  {
    formula: 'Ag₂CO₃',
    name: 'Silfurkarbónat',
    cation: 'Ag⁺',
    anion: 'CO₃²⁻',
    colour: 'fölgult',
    context:
      'Hlutfallið er 2:1 eins og í Ag₂CrO₄, svo það saltið sem hefur hærra Ksp leysist betur.',
  },
  {
    formula: 'Ag₂SO₄',
    name: 'Silfursúlfat',
    cation: 'Ag⁺',
    anion: 'SO₄²⁻',
    colour: 'hvítt',
  },
  {
    formula: 'CaCO₃',
    name: 'Kalsíumkarbónat',
    cation: 'Ca²⁺',
    anion: 'CO₃²⁻',
    colour: 'hvítt',
    // The Icelandic word for seashells is deliberately not used here, and
    // deliberately not written in this comment either: the hvolf ruling bans
    // that word and all its inflections, and governed-terms.test.ts scans
    // comments too. Naming it to explain why it is avoided is exactly how
    // this comment failed the test the first time — the second time today,
    // after the same thing happened in lausnir's electrolyte data.
    context: 'Kalkið í katlinum, kalksteinn, marmari og dropasteinar.',
    divergenceNote:
      'Íslenska bókin segir 8,7 × 10⁻⁹ gegn 4,5 × 10⁻⁹ hjá Brown — innan við tvöfaldur munur. Haldið því þetta er efnið sem nemandinn þekkir best úr daglegu lífi.',
  },
  {
    formula: 'SrCO₃',
    name: 'Strontíumkarbónat',
    cation: 'Sr²⁺',
    anion: 'CO₃²⁻',
    colour: 'hvítt',
  },
  {
    formula: 'CuCO₃',
    name: 'Kopar(II)karbónat',
    cation: 'Cu²⁺',
    anion: 'CO₃²⁻',
  },
  {
    formula: 'FeCO₃',
    name: 'Járn(II)karbónat',
    cation: 'Fe²⁺',
    anion: 'CO₃²⁻',
    colour: 'hvítt',
    context: 'Steintegundin síderít, sem járn er unnið úr.',
  },
  {
    formula: 'BaSO₄',
    name: 'Baríumsúlfat',
    cation: 'Ba²⁺',
    anion: 'SO₄²⁻',
    colour: 'hvítt',
    context:
      'Sjúklingur drekkur það fyrir röntgenmyndatöku þótt baríumjónir séu eitraðar. Það er óhætt af því að svo lítið leysist upp.',
    divergenceNote:
      '**Stærsta ósamræmið í safninu: 209-faldur munur.** Brown segir 1,1 × 10⁻¹⁰, íslenska bókin 2,3 × 10⁻⁸, sem munar 14-földu í mólarleysni. Haldið vegna þess að röntgendæmið er það sannfærandasta sem til er um hvað Ksp þýðir í raun — en ef nemandi flettir því upp í íslensku bókinni fær hann annað svar og það er þess virði að segja honum það.',
  },
  {
    formula: 'Mn(OH)₂',
    name: 'Mangan(II)hýdroxíð',
    cation: 'Mn²⁺',
    anion: 'OH⁻',
    colour: 'fölbleikt',
  },
  {
    formula: 'NiCO₃',
    name: 'Nikkel(II)karbónat',
    cation: 'Ni²⁺',
    anion: 'CO₃²⁻',
    colour: 'ljósgrænt',
  },
];

/** The shipped pool, with every constant read from Appendix D.3 at module load. */
export const SALTS: Salt[] = SOURCES.map((s) => {
  const row = APPENDIX_D3_KSP[s.formula];
  if ('hydrolytic' in row && row.hydrolytic) {
    throw new RangeError(
      `${s.formula} is one of Table D.3's starred sulfides. Its constant is ` +
        `[M²⁺][HS⁻][OH⁻], not [M²⁺][S²⁻], so every molar solubility computed from ` +
        `it would be meaningless. Remove it from the pool.`
    );
  }
  return {
    formula: s.formula,
    name: s.name,
    ksp: row.ksp,
    x: row.cation,
    y: row.anion,
    cation: s.cation,
    anion: s.anion,
    colour: s.colour,
  };
});

/** The salts Kanna lists, each with its Ksp: those with something to say about them. */
export const KANNA_SALTS = SALTS.filter(
  (salt) => SOURCES.find((source) => source.formula === salt.formula)?.context !== undefined
);

/** The prose that goes with each salt, kept beside the pool but out of the maths. */
export const SALT_NOTES = new Map(
  SOURCES.map((s) => [s.formula, { context: s.context, divergenceNote: s.divergenceNote }])
);

export const AGREEING = new Set<string>(AGREES_WITH_ICELANDIC_APPENDIX);

/** Salts whose two books disagree — each one carries a written reason. */
export const DIVERGENT = SALTS.filter((s) => !AGREEING.has(s.formula));

export function saltBy(formula: string): Salt {
  const found = SALTS.find((s) => s.formula === formula);
  if (!found) throw new RangeError(`No salt ${formula} in the pool`);
  return found;
}
