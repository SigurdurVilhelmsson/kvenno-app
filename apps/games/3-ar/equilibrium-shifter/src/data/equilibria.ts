/**
 * Complete Bank of 30 Equilibrium Systems
 * Organized by difficulty: Beginner (10), Intermediate (12), Advanced (8)
 */

import { Equilibrium, DifficultyLevel } from '../types';

export const equilibria: Equilibrium[] = [
  // ==================== BEGINNER LEVEL (10) ====================

  // Equilibrium 1: Dinitrogen Tetroxide
  {
    id: 1,
    equation: 'N₂O₄(g) ⇌ 2NO₂(g)',
    nameIs: 'Díniturtetroxíð',
    difficulty: 'beginner',
    reactants: [{ formula: 'N₂O₄', coefficient: 1, phase: 'g' }],
    products: [{ formula: 'NO₂', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: 55.3,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 1,
      products: 2,
    },
    descriptionIs:
      'N₂O₄ er litlaust gas en NO₂ brúnt, svo litur blöndunnar sýnir hvert jafnvægið hliðrast.',
    possibleStresses: [
      { type: 'add-reactant', target: 'N₂O₄' },
      { type: 'add-product', target: 'NO₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 2: Hydrogen Iodide Formation
  {
    id: 2,
    equation: 'H₂(g) + I₂(g) ⇌ 2HI(g)',
    nameIs: 'Myndun vetnisjoðíðs',
    difficulty: 'beginner',
    reactants: [
      { formula: 'H₂', coefficient: 1, phase: 'g' },
      { formula: 'I₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'HI', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -9.48,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 2,
      products: 2,
    },
    descriptionIs: 'Öll þrjú efnin eru gastegundir: vetni, joð og vetnisjoðíð.',
    possibleStresses: [
      { type: 'add-reactant', target: 'H₂' },
      { type: 'add-reactant', target: 'I₂' },
      { type: 'add-product', target: 'HI' },
      { type: 'remove-product', target: 'HI' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 3: Phosphorus Pentachloride
  {
    id: 3,
    equation: 'PCl₅(g) ⇌ PCl₃(g) + Cl₂(g)',
    nameIs: 'Fosfórpentaklóríð',
    difficulty: 'beginner',
    reactants: [{ formula: 'PCl₅', coefficient: 1, phase: 'g' }],
    products: [
      { formula: 'PCl₃', coefficient: 1, phase: 'g' },
      { formula: 'Cl₂', coefficient: 1, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: 87.9,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 1,
      products: 2,
    },
    descriptionIs: 'PCl₅ brotnar niður í PCl₃ og klórgas. Öll efnin eru gastegundir.',
    possibleStresses: [
      { type: 'add-reactant', target: 'PCl₅' },
      { type: 'add-product', target: 'Cl₂' },
      { type: 'remove-product', target: 'Cl₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 4: Methanol Synthesis
  {
    id: 4,
    equation: 'CO(g) + 2H₂(g) ⇌ CH₃OH(g)',
    nameIs: 'Metanólframleiðsla',
    difficulty: 'beginner',
    reactants: [
      { formula: 'CO', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 2, phase: 'g' },
    ],
    products: [{ formula: 'CH₃OH', coefficient: 1, phase: 'g' }],
    thermodynamics: {
      deltaH: -90.48,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 3,
      products: 1,
    },
    descriptionIs:
      'Metanól er framleitt svona í iðnaði. Það er notað sem eldsneyti og til að búa til önnur efni.',
    possibleStresses: [
      { type: 'add-reactant', target: 'CO' },
      { type: 'add-reactant', target: 'H₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 5: Calcium Carbonate Decomposition
  {
    id: 5,
    equation: 'CaCO₃(s) ⇌ CaO(s) + CO₂(g)',
    nameIs: 'Niðurbrot kalsíumkarbónats',
    difficulty: 'beginner',
    reactants: [{ formula: 'CaCO₃', coefficient: 1, phase: 's' }],
    products: [
      { formula: 'CaO', coefficient: 1, phase: 's' },
      { formula: 'CO₂', coefficient: 1, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: 191.59,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 1,
    },
    descriptionIs:
      'Kalksteinn (CaCO₃) brotnar niður í CaO og CO₂. Hvarfið er notað í sementsframleiðslu.',
    possibleStresses: [
      { type: 'remove-product', target: 'CO₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
    ],
  },

  // Equilibrium 6: Iron Thiocyanate Complex
  {
    id: 6,
    equation: 'Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)',
    nameIs: 'Járn-þíósýanatflókajón',
    difficulty: 'beginner',
    reactants: [
      { formula: 'Fe³⁺', coefficient: 1, phase: 'aq' },
      { formula: 'SCN⁻', coefficient: 1, phase: 'aq' },
    ],
    products: [{ formula: 'FeSCN²⁺', coefficient: 1, phase: 'aq' }],
    thermodynamics: {
      deltaH: -20,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs: 'FeSCN²⁺ er blóðrauð flókajón, sú sama og í Jafnvægistilrauninni.',
    possibleStresses: [
      { type: 'add-reactant', target: 'Fe³⁺' },
      { type: 'add-reactant', target: 'SCN⁻' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
    ],
  },

  // Equilibrium 7: Water Autoionization
  {
    id: 7,
    equation: 'H₂O(l) ⇌ H⁺(aq) + OH⁻(aq)',
    nameIs: 'Sjálfjónun vatns',
    difficulty: 'beginner',
    reactants: [{ formula: 'H₂O', coefficient: 1, phase: 'l' }],
    products: [
      { formula: 'H⁺', coefficient: 1, phase: 'aq' },
      { formula: 'OH⁻', coefficient: 1, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 55.83,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Í hreinu vatni klofnar örlítill hluti sameindanna í jónir. Á því byggist pH-kvarðinn.',
    possibleStresses: [
      { type: 'add-product', target: 'H⁺' },
      { type: 'add-product', target: 'OH⁻' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
    ],
  },

  // Equilibrium 8: Acetic Acid Dissociation
  {
    id: 8,
    equation: 'CH₃COOH(aq) ⇌ CH₃COO⁻(aq) + H⁺(aq)',
    nameIs: 'Klofnun ediksýru',
    difficulty: 'beginner',
    reactants: [{ formula: 'CH₃COOH', coefficient: 1, phase: 'aq' }],
    products: [
      { formula: 'CH₃COO⁻', coefficient: 1, phase: 'aq' },
      { formula: 'H⁺', coefficient: 1, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 5,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs: 'Ediksýra er veik sýra: aðeins lítill hluti hennar klofnar í jónir.',
    // No temperature stress (mobile-pass decision 102 (b)). The stored +5 is
    // unsourced, id 24 stores 0 for the same chemistry, and the literature
    // value is near 0, so heating has no direction to grade. Until an aqueous
    // ΔH source is ruled on, neither system offers one.
    possibleStresses: [
      { type: 'add-reactant', target: 'CH₃COOH' },
      { type: 'add-product', target: 'H⁺' },
    ],
  },

  // Equilibrium 9: Ammonia Base
  {
    id: 9,
    equation: 'NH₃(aq) + H₂O(l) ⇌ NH₄⁺(aq) + OH⁻(aq)',
    nameIs: 'Ammóníak sem basi',
    difficulty: 'beginner',
    reactants: [
      { formula: 'NH₃', coefficient: 1, phase: 'aq' },
      { formula: 'H₂O', coefficient: 1, phase: 'l' },
    ],
    products: [
      { formula: 'NH₄⁺', coefficient: 1, phase: 'aq' },
      { formula: 'OH⁻', coefficient: 1, phase: 'aq' },
    ],
    // Unsourced: the book's table of species in water has no NH₃(aq) row. The game
    // stored −3 (exothermic) until 2026-11-14, but standard tables give
    // −132,51 − 229,99 − (−80,29 − 285,83) = +3,6 kJ/mól, and Kb rises with
    // temperature, so both temperature stresses were graded backwards. Like
    // acetic acid (decision 102 (b)) it now offers none: the value is small, has
    // no source the platform uses, and so has no direction a student can be
    // marked on.
    thermodynamics: {
      deltaH: 3.6,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs: 'Ammóníak er veikur basi: aðeins lítill hluti þess tekur við róteind frá vatni.',
    possibleStresses: [
      { type: 'add-reactant', target: 'NH₃' },
      { type: 'add-product', target: 'OH⁻' },
    ],
  },

  // Equilibrium 10: Silver Chloride Precipitation
  {
    id: 10,
    equation: 'AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)',
    nameIs: 'Leysni silfurklóríðs',
    difficulty: 'beginner',
    reactants: [{ formula: 'AgCl', coefficient: 1, phase: 's' }],
    products: [
      { formula: 'Ag⁺', coefficient: 1, phase: 'aq' },
      { formula: 'Cl⁻', coefficient: 1, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 65.4,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Silfurklóríð er torleyst salt. Hér er hvítt botnfall þess í jafnvægi við jónirnar í mettaðri lausn.',
    possibleStresses: [
      { type: 'add-product', target: 'Ag⁺' },
      { type: 'add-product', target: 'Cl⁻' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
    ],
  },

  // ==================== INTERMEDIATE LEVEL (12) ====================

  // Equilibrium 11: Haber Process
  {
    id: 11,
    equation: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    nameIs: 'Haber-Bosch-ferlið',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'N₂', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 3, phase: 'g' },
    ],
    products: [{ formula: 'NH₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -91.8,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 4,
      products: 2,
    },
    descriptionIs: 'Ammóníak er framleitt svona í iðnaði og er einkum notað í áburð.',
    possibleStresses: [
      { type: 'add-reactant', target: 'N₂' },
      { type: 'add-reactant', target: 'H₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 12: Contact Process
  {
    id: 12,
    equation: '2SO₂(g) + O₂(g) ⇌ 2SO₃(g)',
    nameIs: 'Snertiferlið',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'SO₂', coefficient: 2, phase: 'g' },
      { formula: 'O₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'SO₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -197.78,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 3,
      products: 2,
    },
    descriptionIs: 'Milliskref þegar brennisteinssýra, H₂SO₄, er framleidd í iðnaði.',
    possibleStresses: [
      { type: 'add-reactant', target: 'SO₂' },
      { type: 'add-reactant', target: 'O₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 13: Ostwald Process
  {
    id: 13,
    equation: '4NH₃(g) + 5O₂(g) ⇌ 4NO(g) + 6H₂O(g)',
    nameIs: 'Ostwald-ferlið',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'NH₃', coefficient: 4, phase: 'g' },
      { formula: 'O₂', coefficient: 5, phase: 'g' },
    ],
    products: [
      { formula: 'NO', coefficient: 4, phase: 'g' },
      { formula: 'H₂O', coefficient: 6, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: -906.32,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 9,
      products: 10,
    },
    descriptionIs: 'Fyrsta skrefið þegar saltpéturssýra, HNO₃, er framleidd úr ammóníaki.',
    possibleStresses: [
      { type: 'add-reactant', target: 'NH₃' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 14: Water Gas Shift
  {
    id: 14,
    equation: 'CO(g) + H₂O(g) ⇌ CO₂(g) + H₂(g)',
    nameIs: 'Vatnsgashvarfið',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'CO', coefficient: 1, phase: 'g' },
      { formula: 'H₂O', coefficient: 1, phase: 'g' },
    ],
    products: [
      { formula: 'CO₂', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 1, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: -41.17,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 2,
      products: 2,
    },
    descriptionIs: 'Hvarfið er notað til að fá meira vetni úr blöndu af CO og vatnsgufu.',
    possibleStresses: [
      { type: 'add-reactant', target: 'CO' },
      { type: 'remove-product', target: 'H₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
    ],
  },

  // Equilibrium 15: Nitrogen Oxide Formation
  {
    id: 15,
    equation: '2NO(g) + O₂(g) ⇌ 2NO₂(g)',
    nameIs: 'Myndun niturdíoxíðs',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'NO', coefficient: 2, phase: 'g' },
      { formula: 'O₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'NO₂', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -114.1,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 3,
      products: 2,
    },
    descriptionIs:
      'NO úr bílvélum hvarfast við súrefni í lofti og myndar brúnt NO₂, sem er loftmengun.',
    possibleStresses: [
      { type: 'add-reactant', target: 'NO' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
    ],
  },

  // Equilibrium 16: Boudouard Reaction
  {
    id: 16,
    equation: 'C(s) + CO₂(g) ⇌ 2CO(g)',
    nameIs: 'Boudouard-hvarf',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'C', coefficient: 1, phase: 's' },
      { formula: 'CO₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'CO', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: 172.47,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 1,
      products: 2,
    },
    descriptionIs:
      'Hvarfið er mikilvægt í járnvinnslu. Kolmónoxíðið tekur súrefnið úr járngrýtinu.',
    possibleStresses: [
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'remove-product', target: 'CO' },
    ],
  },

  // Equilibrium 17: Steam Reforming
  {
    id: 17,
    equation: 'CH₄(g) + H₂O(g) ⇌ CO(g) + 3H₂(g)',
    nameIs: 'Hvarf metans og vatnsgufu',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'CH₄', coefficient: 1, phase: 'g' },
      { formula: 'H₂O', coefficient: 1, phase: 'g' },
    ],
    products: [
      { formula: 'CO', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 3, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: 205.9,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 2,
      products: 4,
    },
    descriptionIs: 'Algengasta aðferðin til að framleiða vetni. Metanið kemur úr jarðgasi.',
    possibleStresses: [
      { type: 'add-reactant', target: 'CH₄' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 18: Reverse Water Gas
  {
    id: 18,
    equation: 'H₂(g) + CO₂(g) ⇌ H₂O(g) + CO(g)',
    nameIs: 'Bakhvarf vatnsgashvarfsins',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'H₂', coefficient: 1, phase: 'g' },
      { formula: 'CO₂', coefficient: 1, phase: 'g' },
    ],
    products: [
      { formula: 'H₂O', coefficient: 1, phase: 'g' },
      { formula: 'CO', coefficient: 1, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: 41.17,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 2,
      products: 2,
    },
    descriptionIs: 'Þetta er vatnsgashvarfið skrifað í hina áttina.',
    possibleStresses: [
      { type: 'add-reactant', target: 'H₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'remove-product', target: 'CO' },
    ],
  },

  // Equilibrium 19: Nitrogen Fixation
  {
    id: 19,
    equation: 'N₂(g) + O₂(g) ⇌ 2NO(g)',
    nameIs: 'Niturbinding',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'N₂', coefficient: 1, phase: 'g' },
      { formula: 'O₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'NO', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: 180.5,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 2,
      products: 2,
    },
    descriptionIs: 'Eldingar gefa næga orku til að nitur og súrefni í lofti hvarfist saman.',
    possibleStresses: [
      { type: 'add-reactant', target: 'N₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
    ],
  },

  // Equilibrium 20: Hydrogen Sulfide Oxidation
  {
    id: 20,
    equation: '2H₂S(g) + 3O₂(g) ⇌ 2H₂O(g) + 2SO₂(g)',
    nameIs: 'Oxun brennisteinsvetnis',
    difficulty: 'intermediate',
    reactants: [
      { formula: 'H₂S', coefficient: 2, phase: 'g' },
      { formula: 'O₂', coefficient: 3, phase: 'g' },
    ],
    products: [
      { formula: 'H₂O', coefficient: 2, phase: 'g' },
      { formula: 'SO₂', coefficient: 2, phase: 'g' },
    ],
    thermodynamics: {
      deltaH: -1036.1,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 5,
      products: 4,
    },
    descriptionIs: 'Brennisteinsvetni lyktar eins og rotin egg. Hér brennur það í súrefni.',
    possibleStresses: [
      { type: 'add-reactant', target: 'H₂S' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'remove-reactant', target: 'O₂' },
    ],
  },

  // Equilibrium 21: Carbonic Acid
  {
    id: 21,
    equation: 'H₂CO₃(aq) ⇌ H⁺(aq) + HCO₃⁻(aq)',
    nameIs: 'Klofnun kolsýru',
    difficulty: 'intermediate',
    reactants: [{ formula: 'H₂CO₃', coefficient: 1, phase: 'aq' }],
    products: [
      { formula: 'H⁺', coefficient: 1, phase: 'aq' },
      { formula: 'HCO₃⁻', coefficient: 1, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 10,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Kolsýra er veik sýra í blóði og gosdrykkjum. Hér gefur hún frá sér fyrri róteindina.',
    possibleStresses: [
      { type: 'add-reactant', target: 'H₂CO₃' },
      { type: 'add-product', target: 'H⁺' },
      { type: 'increase-temp', target: null },
    ],
  },

  // Equilibrium 22: Copper Ammonia Complex
  {
    id: 22,
    equation: 'Cu(NH₃)₄²⁺(aq) ⇌ Cu²⁺(aq) + 4NH₃(aq)',
    nameIs: 'Kopar-ammóníakflókajón',
    difficulty: 'intermediate',
    reactants: [{ formula: 'Cu(NH₃)₄²⁺', coefficient: 1, phase: 'aq' }],
    products: [
      { formula: 'Cu²⁺', coefficient: 1, phase: 'aq' },
      { formula: 'NH₃', coefficient: 4, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 42,
      type: 'endothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Djúpblá kopar-ammóníakflókajón, dæmi um tenglaskipti: vatnssameindir taka sæti ammóníaks á koparjóninni.',
    possibleStresses: [
      { type: 'add-product', target: 'NH₃' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
    ],
  },

  // ==================== ADVANCED LEVEL (8) ====================

  // Equilibrium 23: Coupled Carbon Equilibria
  {
    id: 23,
    equation: '2C(s) + O₂(g) ⇌ 2CO(g)',
    nameIs: 'Bruni kolefnis í kolmónoxíð',
    difficulty: 'advanced',
    reactants: [
      { formula: 'C', coefficient: 2, phase: 's' },
      { formula: 'O₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'CO', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -221.04,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 1,
      products: 2,
    },
    descriptionIs: 'Kolefni brennur og myndar CO þegar lítið er af súrefni.',
    possibleStresses: [
      { type: 'add-reactant', target: 'O₂' },
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
    ],
  },

  // Equilibrium 24: Buffer System (Acetic Acid)
  {
    id: 24,
    equation: 'CH₃COOH(aq) + H₂O(l) ⇌ CH₃COO⁻(aq) + H₃O⁺(aq)',
    nameIs: 'Stuðpúðakerfi (ediksýra)',
    difficulty: 'advanced',
    reactants: [
      { formula: 'CH₃COOH', coefficient: 1, phase: 'aq' },
      { formula: 'H₂O', coefficient: 1, phase: 'l' },
    ],
    products: [
      { formula: 'CH₃COO⁻', coefficient: 1, phase: 'aq' },
      { formula: 'H₃O⁺', coefficient: 1, phase: 'aq' },
    ],
    thermodynamics: {
      deltaH: 0,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Veik sýra og samoka basi hennar í sömu lausn mynda stuðpúða, lausn sem heldur pH nær stöðugu.',
    possibleStresses: [
      { type: 'add-product', target: 'H₃O⁺' },
      { type: 'add-product', target: 'CH₃COO⁻' },
    ],
  },

  // Equilibrium 25: Temperature-Dependent K (Haber)
  {
    id: 25,
    equation: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    nameIs: 'Haber-Bosch-ferlið við ólíkan hita',
    difficulty: 'advanced',
    reactants: [
      { formula: 'N₂', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 3, phase: 'g' },
    ],
    products: [{ formula: 'NH₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -91.8,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 4,
      products: 2,
    },
    descriptionIs: 'Hitastigið skiptir máli bæði fyrir hraða hvarfsins og stærð K.',
    possibleStresses: [
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 26: Pressure-Dependent Industrial Process
  {
    id: 26,
    equation: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    nameIs: 'Haber-Bosch-ferlið við háan þrýsting',
    difficulty: 'advanced',
    reactants: [
      { formula: 'N₂', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 3, phase: 'g' },
    ],
    products: [{ formula: 'NH₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -91.8,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 4,
      products: 2,
    },
    descriptionIs: 'Í verksmiðjum er þrýstingurinn oft 150 til 250 atm.',
    possibleStresses: [
      { type: 'increase-pressure', target: null },
      { type: 'decrease-pressure', target: null },
      { type: 'increase-temp', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },

  // Equilibrium 27: Simultaneous Equilibria
  {
    id: 27,
    equation: 'H₃PO₄(aq) ⇌ H⁺(aq) + H₂PO₄⁻(aq)',
    nameIs: 'Fyrsta klofnunarþrep fosfórsýru',
    difficulty: 'advanced',
    reactants: [{ formula: 'H₃PO₄', coefficient: 1, phase: 'aq' }],
    products: [
      { formula: 'H⁺', coefficient: 1, phase: 'aq' },
      { formula: 'H₂PO₄⁻', coefficient: 1, phase: 'aq' },
    ],
    // Unsourced, like id 9: the book has no H₃PO₄(aq) row. The game stored +5
    // (endothermic) until 2026-11-14, but standard tables give
    // −1296,29 − (−1288,34) = −7,95 kJ/mól, and pKa₁ rises with temperature, so
    // heating was graded backwards. It offers no temperature stress now
    // (the treatment decision 102 (b) gave acetic acid), and gains removing H⁺,
    // so it still has two stresses.
    thermodynamics: {
      deltaH: -7.95,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Fosfórsýra getur gefið frá sér þrjár róteindir, eina í einu. Hér fer sú fyrsta.',
    possibleStresses: [
      { type: 'add-product', target: 'H⁺' },
      { type: 'remove-product', target: 'H⁺' },
    ],
  },

  // Equilibrium 28: Heterogeneous Catalysis
  {
    id: 28,
    equation: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    nameIs: 'Haber-Bosch-ferlið með hvata',
    difficulty: 'advanced',
    reactants: [
      { formula: 'N₂', coefficient: 1, phase: 'g' },
      { formula: 'H₂', coefficient: 3, phase: 'g' },
    ],
    products: [{ formula: 'NH₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -91.8,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 4,
      products: 2,
    },
    descriptionIs: 'Í verksmiðjum er hvarfið látið gerast á yfirborði hvata.',
    possibleStresses: [
      { type: 'add-catalyst', target: null },
      { type: 'increase-temp', target: null },
      { type: 'increase-pressure', target: null },
    ],
  },

  // Equilibrium 29: Le Chatelier in Biology
  {
    id: 29,
    equation: 'Hb(aq) + 4O₂(aq) ⇌ Hb(O₂)₄(aq)',
    nameIs: 'Súrefnisbinding blóðrauða',
    difficulty: 'advanced',
    reactants: [
      { formula: 'Hb', coefficient: 1, phase: 'aq' },
      { formula: 'O₂', coefficient: 4, phase: 'aq' },
    ],
    products: [{ formula: 'Hb(O₂)₄', coefficient: 1, phase: 'aq' }],
    thermodynamics: {
      deltaH: -50,
      type: 'exothermic',
    },
    // Oxygen in blood is dissolved, so it is O₂(aq) and there is no gas to
    // compress: until 2026-11-14 it was O₂(g) and offered a pressure stress that
    // worked through "4 mol of gas against 0". The partial pressure of oxygen in
    // the lungs reaches the blood as its concentration, which is what adding and
    // removing O₂ already ask about.
    gasMoles: {
      reactants: 0,
      products: 0,
    },
    descriptionIs:
      'Blóðrauði (Hb) flytur súrefni í blóðinu. Hver sameind getur bundið fjórar súrefnissameindir.',
    possibleStresses: [
      { type: 'add-reactant', target: 'O₂' },
      { type: 'remove-reactant', target: 'O₂' },
      { type: 'increase-temp', target: null },
    ],
  },

  // Equilibrium 30: Industrial Optimization Problem
  {
    id: 30,
    equation: '2SO₂(g) + O₂(g) ⇌ 2SO₃(g)',
    nameIs: 'Snertiferlið í iðnaði',
    difficulty: 'advanced',
    reactants: [
      { formula: 'SO₂', coefficient: 2, phase: 'g' },
      { formula: 'O₂', coefficient: 1, phase: 'g' },
    ],
    products: [{ formula: 'SO₃', coefficient: 2, phase: 'g' }],
    thermodynamics: {
      deltaH: -197.78,
      type: 'exothermic',
    },
    gasMoles: {
      reactants: 3,
      products: 2,
    },
    descriptionIs: 'Í verksmiðjum þarf hvarfið bæði að vera nógu hratt og skila nógu miklu SO₃.',
    possibleStresses: [
      { type: 'increase-temp', target: null },
      { type: 'decrease-temp', target: null },
      { type: 'increase-pressure', target: null },
      { type: 'add-catalyst', target: null },
    ],
  },
];

// Helper functions
export const getEquilibriumById = (id: number): Equilibrium | undefined => {
  return equilibria.find((eq) => eq.id === id);
};

export const getEquilibriaByDifficulty = (difficulty: DifficultyLevel): Equilibrium[] => {
  return equilibria.filter((eq) => eq.difficulty === difficulty);
};

export const getRandomEquilibrium = (difficulty?: DifficultyLevel): Equilibrium => {
  const pool = difficulty ? getEquilibriaByDifficulty(difficulty) : equilibria;
  return pool[Math.floor(Math.random() * pool.length)];
};
