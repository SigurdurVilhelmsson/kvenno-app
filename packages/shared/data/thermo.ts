/**
 * Standard enthalpies of formation, for deriving a reaction's ΔH°.
 *
 * **Source: the Icelandic textbook's own appendix** —
 * `efnafraedi-2e/02-mt-output/appendices/m68865`, *Staðalvarmafræðilegir
 * eiginleikar fyrir valin efni*, at 298 K. Pure substances are transcribed as the
 * games need them; add a row when a game needs one, and do not add a value the book
 * does not give. Species in water are transcribed whole (2026-10-23).
 *
 * **Read this before treating it like `appendix-d.ts`.** That file is Brown's
 * Appendix D, which Siggi ruled authoritative on 2026-09-19 where the two books
 * disagree. This one is the *other* book, for a quantity Brown's Appendix D does
 * not cover at all — so the ruling does not reach it, and nothing here has been
 * checked against Brown. That matters because the two books diverged badly on
 * Ksp (13 of 33 shared compounds by 3× or more), and nobody has measured whether
 * they diverge here.
 *
 * **One divergence is already visible in shipped data.** Deriving ΔH° from these
 * rows reproduces two of the three values `3-ar/equilibrium-shifter` shipped
 * almost exactly — the Haber process at −91,8 against a stored −92, and the
 * contact process at −197,78 against a stored −198 — but gives **+55,3 kJ/mol**
 * for N₂O₄ ⇌ 2NO₂ where the game stored **+58**. The gap is ΔHf°(N₂O₄): 11,1
 * here against roughly 9,2 in the value the stored number came from. The derived
 * figure is the one this platform shows, because it is the one a student can
 * look up in the book they own.
 *
 * **Two more games read it since 2026-10-03** (mobile-pass decision 9, ruled
 * (a)): `2-ar/hess-law` and `3-ar/thermodynamics-predictor`, which had each kept
 * a table of their own. The rows they needed were added from the same appendix.
 * The book has no row for ice or for glucose, so a reaction that needs one keeps
 * a stored value and says so.
 *
 * **Why derive rather than store a ΔH per reaction.** The same reason
 * `1-ar/reynsluformulur` stores formulas rather than percentages: a stored
 * ΔH can disagree with the equation it belongs to and nothing notices. Derived
 * from the formation enthalpies, it cannot.
 */

/** ΔHf° in kJ/mol at 298 K. The phase is part of the key: it changes the value. */
export const FORMATION_ENTHALPY: Record<string, number> = {
  // Elements in their standard state are zero by definition. `C(s)` is graphite.
  // `S(s)` is rhombic sulfur, which the book lists as S₈(s); per atom it is zero
  // all the same, and the games write it S(s).
  'Al(s)': 0,
  'Br₂(l)': 0,
  'C(s)': 0,
  'Ca(s)': 0,
  'Cl₂(g)': 0,
  'Cu(s)': 0,
  'Fe(s)': 0,
  'H₂(g)': 0,
  'I₂(s)': 0,
  'N₂(g)': 0,
  'Na(s)': 0,
  'O₂(g)': 0,
  'S(s)': 0,
  'Zn(s)': 0,

  // A lone atom is not its element's standard state either: these are what it takes to break
  // the bonds of N₂ and H₂, per mole of atoms. Read on 2026-12-26 from Appendix G of the
  // English original (OpenStax Chemistry 2e), the table `m68865` translates.
  'H(g)': 217.97,
  'N(g)': 472.704,

  // Diamond is not carbon's standard state, so it is not zero. The phase key
  // carries the allotrope, as the book's row does: `C(s) (demantur)`.
  'C(s, demantur)': 1.89,

  'Al₂O₃(s)': -1676,
  'Br₂(g)': 30.91,
  'C₂H₄(g)': 52.4,
  'C₂H₅OH(l)': -277.6,
  'C₂H₆(g)': -84.0,
  'CaCO₃(s)': -1220.0,
  'CaO(s)': -634.9,
  'CH₃OH(g)': -201.0,
  'CH₄(g)': -74.6,
  'CO(g)': -110.52,
  'CO₂(g)': -393.51,
  'Fe₂O₃(s)': -824.2,
  'H₂O(g)': -241.82,
  'H₂O(l)': -285.83,
  'H₂O₂(l)': -187.78,
  'H₂S(g)': -20.6,
  'HCl(g)': -92.307,
  'HI(g)': 26.48,
  'I₂(g)': 62.438,
  'N₂O₄(g)': 11.1,
  'NaCl(s)': -411.2,
  'NH₃(g)': -45.9,
  'NH₄Cl(s)': -314.43,
  'NH₄NO₃(s)': -365.56,
  'NO(g)': 90.25,
  'NO₂(g)': 33.2,
  'O₃(g)': 142.7,
  'PCl₃(g)': -287.0,
  'PCl₅(g)': -374.9,
  'SO₂(g)': -296.83,
  'SO₃(g)': -395.72,

  // The solid AgCl dissolves to Ag⁺ and Cl⁻ in `3-ar/equilibrium-shifter`.
  'AgCl(s)': -127.0,

  // Species in water: every (aq) row of the book's table, transcribed whole on
  // 2026-10-23 (Siggi's ruling, after decision 103), in the book's order. The book
  // tabulates them on the usual convention that ΔHf°(H⁺, aq) = 0, so only sums of
  // whole formulas mean anything.
  //
  // Left out, both mercury rows: the book prints two rows headed Hg²⁺(aq), the first
  // with no ΔHf° at all, so which value belongs to Hg²⁺ and which to Hg₂²⁺ cannot be
  // read off the page. No game uses mercury.
  'Al³⁺(aq)': -531,
  'Ba²⁺(aq)': -537.6,
  'Br⁻(aq)': -120.9,
  'Cd²⁺(aq)': -75.9,
  'Ca²⁺(aq)': -542.96,
  'CO₃²⁻(aq)': -677.1,
  'HCO₃⁻(aq)': -691.11,
  'Cs⁺(aq)': -248,
  'Cl⁻(aq)': -167.2,
  'CrO₄²⁻(aq)': -881.2,
  'Cr₂O₇²⁻(aq)': -1490.3,
  'Co²⁺(aq)': -67.4,
  'Co³⁺(aq)': 92,
  'Cu⁺(aq)': 51.9,
  'Cu²⁺(aq)': 64.77,
  'F⁻(aq)': -332.6,
  'H⁺(aq)': 0,
  'OH⁻(aq)': -230.0,
  'H₃O⁺(aq)': -285.8,
  'I⁻(aq)': -55.19,
  'Fe²⁺(aq)': -89.1,
  'Fe³⁺(aq)': -48.5,
  'Pb²⁺(aq)': -1.7,
  'Li⁺(aq)': -278.5,
  'Mg²⁺(aq)': -466.9,
  'Mn²⁺(aq)': -220.8,
  'MnO₄⁻(aq)': -541.4,
  'MnO₄²⁻(aq)': -653.0,
  'Ni²⁺(aq)': -64.0,
  'NO₃⁻(aq)': -205.0,
  'NH₄⁺(aq)': -132.5,
  'HNO₃(aq)': -207.4,
  'PO₄³⁻(aq)': -1277,
  'HPO₄²⁻(aq)': -1292.1,
  // The book prints this row as H₂PO₄²⁻, a misprint: phosphoric acid less one
  // proton carries one negative charge, which is how every game writes it.
  'H₂PO₄⁻(aq)': -1296.3,
  'K⁺(aq)': -252.4,
  'Rb⁺(aq)': -246,
  'Ag⁺(aq)': 105.6,
  'Na⁺(aq)': -240.1,
  'Sr²⁺(aq)': -545.8,
  'S²⁻(aq)': 41.8,
  'SO₄²⁻(aq)': -909.3,
  'S₂O₃²⁻(aq)': -648.5,
  'HS⁻(aq)': -17.7,
  'HSO₄⁻(aq)': -885.75,
  'Zn²⁺(aq)': -153.9,
};

/**
 * Standard molar entropies S°, in J/(mol·K) at 298 K, from the same appendix (`m68865`,
 * its last column). Transcribed 2026-11-14 for the species
 * `3-ar/thermodynamics-predictor` writes, so its ΔS° can be checked against the book as its
 * ΔH° is. Its opening page and its practice Formerki ΔS take ΔS° from here
 * (`reactionEntropy`), which brought ammonium nitrate and its two ions, then silver chloride,
 * the silver ion and benzene. Keyed as `FORMATION_ENTHALPY` is. Species in water are on the
 * same convention, S°(H⁺, aq) = 0, which is why an ion can be negative.
 *
 * **Left out: CaCO₃(s).** The book's row (ΔHf° −1220,0, ΔGf° −1081,4, S° 110,0) does not
 * agree with itself: for CaCO₃ → CaO + CO₂ its ΔG° is 83,7 kJ/mol where its ΔH° − TΔS° is
 * 149,3. Every other reaction the game poses agrees within 2,1 kJ/mol. So no S° is taken
 * from that row; the game keeps its own ΔS° there.
 */
export const STANDARD_ENTROPY: Record<string, number> = {
  'AgCl(s)': 96.3,
  'Br₂(g)': 245.5,
  'Br₂(l)': 152.23,
  'C(s)': 5.74,
  'C(s, demantur)': 2.38,
  'C₆H₆(l)': 173.4,
  'CaO(s)': 38.1,
  'CH₄(g)': 186.3,
  'Cl₂(g)': 223.1,
  'CO(g)': 197.7,
  'CO₂(g)': 213.8,
  'Cu(s)': 33.15,
  'Fe(s)': 27.3,
  'Fe₂O₃(s)': 87.4,
  'H₂(g)': 130.7,
  'H₂O(g)': 188.8,
  'H₂O(l)': 70.0,
  'H₂O₂(l)': 109.6,
  'HCl(g)': 186.9,
  'N₂(g)': 191.6,
  'N₂O₄(g)': 304.4,
  'NaCl(s)': 72.1,
  'NH₃(g)': 192.8,
  'NH₄Cl(s)': 94.6,
  'NH₄NO₃(s)': 151.08,
  'NO(g)': 210.8,
  'NO₂(g)': 240.1,
  'O₂(g)': 205.2,
  'O₃(g)': 238.9,
  'PCl₃(g)': 311.78,
  'PCl₅(g)': 364.4,
  'SO₂(g)': 248.2,
  'SO₃(g)': 256.76,
  'Zn(s)': 41.6,
  'Ag⁺(aq)': 72.68,
  'Cl⁻(aq)': 56.5,
  'Cu²⁺(aq)': -99.6,
  'Na⁺(aq)': 59.0,
  'NH₄⁺(aq)': 113.4,
  'NO₃⁻(aq)': 146.4,
  'Zn²⁺(aq)': -112.1,
};

/** The gas constant in kJ/(mol·K), to match the kJ/mol of the table above. */
export const R_KJ = 0.0083145;

export const CELSIUS_OFFSET = 273.15;

export interface EnthalpyTerm {
  formula: string;
  phase: string;
  coefficient: number;
}

/** True when every species in the reaction has a row. */
export function hasFormationData(species: EnthalpyTerm[]): boolean {
  return species.every((s) => FORMATION_ENTHALPY[`${s.formula}(${s.phase})`] !== undefined);
}

/**
 * ΔH° for a reaction, in kJ/mol, as Σ n·ΔHf°(products) − Σ n·ΔHf°(reactants).
 *
 * Throws rather than guessing when a species is missing, so a reaction added
 * without its data fails loudly instead of quietly reporting the enthalpy of
 * the part of itself the table happens to cover.
 */
export function reactionEnthalpy(reactants: EnthalpyTerm[], products: EnthalpyTerm[]): number {
  const sum = (list: EnthalpyTerm[]) =>
    list.reduce((total, s) => {
      const key = `${s.formula}(${s.phase})`;
      const value = FORMATION_ENTHALPY[key];
      if (value === undefined) {
        throw new RangeError(
          `No standard formation enthalpy for ${key}. Add it from the book's ` +
            `appendix m68865, or leave the reaction without a derived ΔH.`
        );
      }
      return total + s.coefficient * value;
    }, 0);
  return sum(products) - sum(reactants);
}

/**
 * ΔS° for a reaction, in J/K, as Σ n·S°(products) − Σ n·S°(reactants). Throws on a species
 * without a row, as `reactionEnthalpy` does.
 */
export function reactionEntropy(reactants: EnthalpyTerm[], products: EnthalpyTerm[]): number {
  const sum = (list: EnthalpyTerm[]) =>
    list.reduce((total, s) => {
      const key = `${s.formula}(${s.phase})`;
      const value = STANDARD_ENTROPY[key];
      if (value === undefined) {
        throw new RangeError(
          `No standard entropy for ${key}. Add it from the book's appendix m68865.`
        );
      }
      return total + s.coefficient * value;
    }, 0);
  return sum(products) - sum(reactants);
}

/**
 * How the equilibrium constant moves with temperature — the van 't Hoff
 * relation, `ln(K₂/K₁) = −ΔH°/R · (1/T₂ − 1/T₁)`.
 *
 * **This is the one stress that changes K itself**, and it is why a Le Chatelier
 * game needs an enthalpy at all. Every other stress moves Q and leaves K alone;
 * heating moves the target.
 *
 * The derivation assumes ΔH° is constant over the interval, which is the
 * standard school treatment and is why the temperature steps the games offer
 * are modest ones rather than hundreds of degrees.
 */
export function shiftConstantWithTemperature(
  k1: number,
  deltaH: number,
  fromC: number,
  toC: number
): number {
  const t1 = fromC + CELSIUS_OFFSET;
  const t2 = toC + CELSIUS_OFFSET;
  if (t1 <= 0 || t2 <= 0) {
    throw new RangeError(`Temperatures must be above absolute zero: ${fromC} °C, ${toC} °C`);
  }
  if (k1 <= 0 || !Number.isFinite(k1)) {
    throw new RangeError(`K must be finite and positive, got ${k1}`);
  }
  return k1 * Math.exp((-deltaH / R_KJ) * (1 / t2 - 1 / t1));
}
