/**
 * Radii, in picometres. The balls are drawn to scale from these.
 *
 * `COVALENT`: single-bond covalent radii, P. Pyykkö and M. Atsumi, Chemistry – A European
 * Journal 15 (2009) 186–197, by way of Wikipedia's „Atomic radii of the elements (data page)“
 * (2026-12-28). For the halogens they are the values the school's book prints (Efnafræði 2e,
 * kafli 6, m68735: F 64, Cl 99, Br 114, I 133). For Al and S they are not (the book has 118 and
 * 104, this table 126 and 103), so a screen never prints a number from here for those two.
 */
export const COVALENT: Readonly<Record<string, number>> = {
  Li: 133,
  Be: 102,
  B: 85,
  C: 75,
  N: 71,
  O: 63,
  F: 64,
  Na: 155,
  Mg: 139,
  Al: 126,
  Si: 116,
  P: 111,
  S: 103,
  Cl: 99,
  Ar: 96,
  K: 196,
  Ca: 171,
};
