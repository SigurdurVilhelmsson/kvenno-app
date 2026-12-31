import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * Enforce the Icelandic terminology ruling on shipped game and app source.
 *
 * This test exists because a one-time patch demonstrably does not hold: a game
 * written in April 2026 re-committed a term error that had been fixed in
 * February, because nothing checked. `packages/shared/i18n/ordabok.md` governs
 * (see `docs/README.md` and `docs/FEBRUARY-DECISIONS-RECOVERED.md`), and this is
 * what makes it govern rather than merely exist.
 *
 * Scope and limits, stated plainly:
 *
 *  - It covers the terms Phase 2 of the games roadmap ruled on, plus later rulings, not the whole
 *    glossary. Adding a row here is cheap; do it when a term is next disputed and
 *    settled.
 *  - It scans source text, so it catches a banned term wherever it appears,
 *    in text no screen currently renders too. That is deliberate: a wrong term
 *    parked in unused data ships the moment someone wires it up. (The games'
 *    translation blocks, where most such text lived, went on 2026-12-24:
 *    `switcher-earns-its-place.test.ts`.)
 *  - It scans `.html` as well as `.tsx?`, since 2026-09-19. A game's index.html
 *    holds the browser-tab `<title>`, and the tsx-only scan never saw it — which
 *    is how `buffer-recipe-creator` shipped `Púfferuppskrift` in its tab through
 *    the entire August stuðpúði sweep. **Markdown is still not covered**, which
 *    is how CLAUDE.md's own Y3 chain line kept saying `Púfferar` until Sep 2026.
 *  - It cannot check grammatical agreement. Replacing a banned term is not just a
 *    string swap in Icelandic — `púffer` was treated as neuter in some strings and
 *    `stuðpúði` is masculine, so adjectives had to change with it. A future fix
 *    that only swaps the noun will pass this test and still read wrong.
 */

interface GovernedTerm {
  /** English headword, as it appears in ordabok.md. */
  english: string;
  /** The ruled Icelandic term. */
  correct: string;
  /**
   * Wrong forms, as regexes. Written to match any inflection, since Icelandic
   * inflects heavily and a bare-stem check would miss most real occurrences.
   */
  banned: RegExp[];
  /**
   * Folders (from the repo root) where the banned forms stand for something else and are left
   * alone. Each is named, with its reason, in `guidance`.
   */
  allowedIn?: string[];
  /** Shown when the test fails, so the fixer knows which forms are wanted. */
  guidance: string;
}

const GOVERNED_TERMS: GovernedTerm[] = [
  {
    english: 'hydrofluoric acid',
    correct: 'flússýra',
    banned: [/fl[úu]orsýr/i],
    guidance:
      "Siggi's ruling, 2026-09-19. HF is flússýra, not flúorsýra. NOTE this ruling went AGAINST platform frequency: flúorsýr- had three sites to Flússýra's one, and ph-titration shipped both inside one game (titrations.ts said Flússýra while its own level2-puzzles.ts and level3-challenges.ts said flúorsýru). Feminine, declining like any -sýra, and the swap is flúor- -> flús- with no agreement change. The ban requires sýr immediately after, so the element flúor and the anion flúoríð are untouched.",
  },
  {
    english: 'nitric acid',
    correct: 'saltpéturssýra',
    banned: [/saltpétursýr/i, /salpétur/i, /saltpetur(?!ssyrlingur)/i, /salpetur/i],
    guidance:
      "Siggi's ruling, 2026-09-19. The genitive of saltpétur is saltpéturs, so the compound takes a double s: saltpéturssýra. The platform shipped three spellings — saltpéturssýra (correct), saltpétursýru (one s), and salpeturssýru (missing both the t and the accent). The four banned forms cover single-s, missing-t, missing-accent and missing-both; none of them matches the correct spelling. The lookahead exempts one thing: the accent-stripped IDENTIFIER saltpeturssyrlingur in 3-ar/syrufastinn's acid data, added 2026-09-19. Every id in that file transliterates its Icelandic name without accents (maurasyra, ediksyra, flussyra), so the ASCII stem there is the convention rather than a misspelling — the same kind of carve-out the sýrufasti row makes for maurasýrustuðpúði. Accentless PROSE is still banned: saltpeturssyra and saltpeturssýru both still fail.",
  },
  {
    english: 'sulfuric acid',
    correct: 'brennisteinssýra',
    banned: [/brennisteinsýr/i],
    guidance:
      "Siggi's ruling, 2026-09-19, agreeing with platform frequency (4 to 1). The genitive of brennisteinn is brennisteins, so the compound takes a double s. The single-s brennisteinsýru in 2-ar/hess-law was the odd one out.",
  },
  {
    english: 'benzoic acid',
    correct: 'bensósýra',
    banned: [/ben[sz]oesýr/i, /benzósýr/i],
    guidance:
      "Siggi's ruling, 2026-09-19. Icelandic dropped z in the 1974 spelling reform, so Benzoesýra is wrong on two counts — the z and the -oe-. Both banned forms are covered: benzoesýr/bensoesýr (the -oe- stem, either consonant) and benzósýr (right vowel, wrong consonant). Compounds take the genitive stem bensósýru-, as in bensósýrustuðpúði.",
  },
  {
    english: 'phosphoric acid',
    correct: 'fosfórsýra',
    banned: [/fosforsýr/i, /fosforpent/i, /fosfordek/i],
    guidance:
      "This is the B5 Fosfór ruling (2026-08-26) finally given a test row. It was applied by hand across nafnakerfid's data and components, and an accentless fosforsýru in 3-ar/equilibrium-shifter survived for three weeks precisely because nothing checked — the same failure mode this whole file exists to prevent. The o is long: fosfór. Banned forms cover the acid plus the two compound names B5 originally corrected (Fosforpentaklóríð, Fosfordekoxíð).",
  },
  {
    english: 'acid dissociation constant',
    correct: 'sýrufasti',
    banned: [/sýrustuð(?!púð)/i],
    guidance:
      'sýrufasti is masculine: nom sýrufasti, acc/dat sýrufasta, gen sýrufasta, def. sýrufastinn. The -fasti pattern is the platform-wide one (jafnvægisfasti, hraðafasti, klofningsfasti vatns) — a -stuðull form belongs to a coefficient, not a constant. The ban stops at "stuð" on purpose: stuðull is stuð+ull in the nominative and stuðl- only in the oblique cases, so a stem of "stuðl" would miss the commonest form. Two exclusions are deliberate: activity coefficient;virknistuðull is a real -stuðull term and carries no sýru- prefix, and the lookahead lets through maurasýrustuðpúði / sítrónusýrustuðpúði in buffer-recipe-creator, where the match is only the seam between the genitive of an acid name and stuðpúði.',
  },
  {
    english: 'base dissociation constant',
    correct: 'basafasti',
    banned: [/basastuð(?!púð)/i, /basaklofningsfast/i],
    guidance:
      "Siggi's ruling, 2026-09-03, completing the pair with sýrufasti. Masculine, same declension. Do not build it from klofningsfasti — that name is already taken by klofningsfasti vatns (Kw), and reusing it for Kb would name two different constants the same thing.",
  },
  {
    english: 'percent dissociation',
    correct: 'klofnunarhlutfall',
    banned: [/klofnunarprósent/i, /sundrunarhlutfall/i, /sundrunarprósent/i, /jónunarprósent/i],
    guidance:
      "Siggi's ruling, 2026-09-03. Neuter: nom/acc klofnunarhlutfall, dat klofnunarhlutfalli, gen klofnunarhlutfalls, def. klofnunarhlutfallið. NOTE the near neighbours in ordabok.md that make the wrong form tempting — mass percentage;massaprósenta, volume percentage;rúmmálsprósenta, percent yield;prósentuheimtur all use -prósenta. This one does not, deliberately: it is built on dissociation;klofnun, which the glossary already carries. Do not 'correct' it to klofnunarprósenta. jonunarprósenta is banned for a different reason: it is the name the February old-repo game ka-kb-jafnvaegi gave its Level 3 (docs/FEBRUARY-DECISIONS-RECOVERED.md:280), so it arrives with that game if it is ever ported — the same trap as enþalpía from calorimetry.",
  },
  {
    english: 'atomic number',
    correct: 'sætistala',
    banned: [/atómnúmer/i, /raðtal[ae]/i],
    guidance:
      'sætistala is feminine (nom sætistala, def. sætistalan, acc. def. sætistöluna, dat. sætistölu) where atómnúmer was neuter — determiners and adjectives change with it.',
  },
  {
    english: 'enthalpy',
    correct: 'vermi',
    // `entalpí` added 2026-09-23: 3-ar/thermodynamics-predictor said Entalpía,
    // the t-spelling of the old enþalpía, which the þ-only ban never matched.
    // (Polish `Entalpia`, with no accent on the i, passed in hess-law's pl block until that
    // block went on 2026-12-24.)
    banned: [/skammtavarm/i, /enþalpí/i, /entalpí/i],
    guidance:
      'This row used to say vermi is masculine, like skammtavarmi. The book never treats it that way: its agreement is neuter — gufunarvermið, gufunarverminu, hátt brunavermi, staðlað mólmyndunarvermi, genitive -vermis — apart from stöðluð myndunarvermi, which it sometimes agrees as a feminine (stöðluð myndunarvermi vísar). So write it as a neuter (vermi / vermi / vermi / vermis, plural dative -vermum, genitive -verma) and check the agreement when you swap it in.',
  },
  {
    english: 'enthalpy of formation',
    correct: 'myndunarvermi',
    banned: [/myndunarv[aö]rm/i],
    guidance:
      "2026-09-23, not a new ruling: ordabok.md carries enthalpy of formation;myndunarvermi and the corpus has it 48 times against 2 for the -varmi compound, both of those in one end-of-chapter exercise (ch05/m68727). 3-ar/equilibrium-shifter's NumbersPanel still said myndunarvarma and myndunarvörmum after the vermi sweep, because the enthalpy row bans only skammtavarm- and never matched a compound built on varmi. Neuter, like vermi: acc. myndunarvermi, dat. pl. myndunarvermum, gen. pl. myndunarverma.",
  },
  {
    english: 'exothermic / endothermic',
    correct: 'útvermið / innvermið',
    banned: [/exóþerm/i, /endóþerm/i],
    guidance:
      "2026-09-23, not a new ruling: ordabok.md carries exothermic;útvermið and endothermic;innvermið, and 2-ar/hess-law had already swept its own copies. 1-ar/lausnir kept 'endóþerm viðbrögð' in its facts list, which is now 'innvermið ferli' (the book's own phrase, 13 hits). The English words exothermic and endothermic are NOT banned: they are correct in English strings and comments.",
  },
  {
    english: 'spontaneous / spontaneity',
    correct: 'sjálfgengur / sjálfgengi',
    banned: [/sjálfspyrjand/i, /sjálfviljug/i, /sjálfvilja\b/i],
    guidance:
      'Adjective: sjálfgengur (m) / sjálfgeng (f, and n.pl) / sjálfgengt (n). Noun for spontaneity: sjálfgengi (neuter) — sjálfviljugheit was being treated as feminine, so its adjectives change too.',
  },
  {
    english: 'anode / cathode',
    correct: 'anóða / katóða',
    banned: [/kaþóð/i, /\banoð/i, /katoð/i],
    guidance:
      'Two separate errors. kaþóða is the þ-for-t spelling; anoða and katoða are the ' +
      'accentless forms, which the original ruling did not ban and which therefore ' +
      'survived in an aria-label until 2026-08-27. Both vowels carry an acute: anóða, ' +
      'katóða, and compounds keep it (fórnaranóða).',
  },
  {
    english: 'galvanic cell',
    correct: 'galvaníker',
    banned: [/galvanísk/i, /galvaníklef/i, /galvaníhla/i],
    guidance:
      "Siggi's ruling, 2026-11-15: the book's galvaníker, replacing his 2026-08-27 " +
      'galvaníhlað. The compound absorbs the adjective, so any galvanísk- form is ' +
      'wrong: not "Galvanískur klefi" but Galvaníker. Neuter like galvaníhlað — ' +
      'nom/acc galvaníker, dat galvaníkeri, gen galvaníkers — so nothing around it moves.',
  },
  {
    english: 'electrochemical cell',
    correct: 'rafefnahlað',
    banned: [/klef/i],
    guidance:
      "Siggi's ruling, 2026-08-29, completing the pair with galvaníhlað (now galvaníker). The one " +
      'shipped use was Rafefnaklefi in the SVG <title> of ElectrochemicalCell.tsx — ' +
      'the same diagram whose aria-label says Galvaníhlað, four lines away, so the ' +
      'component named one picture two ways. Neuter like galvaníhlað: nom/acc ' +
      'rafefnahlað, dat rafefnahlaði, gen rafefnahlaðs. Bare klefi is banned outright ' +
      'because no chemistry term on this platform uses it any more — if a legitimate ' +
      'non-chemistry use ever appears, get a ruling rather than loosening this.',
  },
  {
    english: 'stoichiometry',
    correct: 'hlutfallaefnafræði',
    banned: [/stökjómetr/i, /stökefnafræð/i, /stækifræð/i],
    guidance:
      "Siggi's ruling, 2026-08-27, where ordabok.md had been silent and the platform " +
      'shipped all three words. hlutfallaefnafræði is feminine and, like efnafræði, ' +
      'does not decline in the singular — so it substitutes cleanly in every case.',
  },
  {
    english: 'balanced equation',
    correct: 'stilla / stillt efnajafna',
    banned: [
      /jafnaðu\b/i,
      /ójafnað/i,
      /jafnaðri efnajöfn/i,
      /þú jafnaðir/i,
      /jafnað (helmingshvarf|hvarf)\b/i,
      /jafna (jöfnur|efnajöfnu|efnajöfnur|hleðslu|hleðslurnar|frumeindir|súrefni|vetni|rafeindir|rafeindirnar)/i,
      // Added 2026-09-23. The list above names shapes, not the verb, so two
      // inflected uses shipped straight past it in 1-ar/stilla-efnajofnur:
      // 'jöfnum við efnajöfnur' and 'Jafna einfaldar efnajöfnur', where an
      // adjective sits between the verb and its object. Letter lookarounds, not
      // \b, because \b is ASCII-only and never fires beside ö or ð.
      /(?<!\p{L})jöfnum við(?!\p{L})/iu,
      /(?<!\p{L})jafna\s+(?!(?:og|eða|sem)\s)\p{L}+\s+efnajöfn/iu,
      /(?<!\p{L})(jafnar|jafnaði|jöfnuðu|jafnið|jafnaðir)\s+(\p{L}+\s+)?(efna)?jöfn/iu,
    ],
    guidance:
      'The verb is stilla, not jafna: að stilla efnajöfnu, Stilltu jöfnuna, stillt efnajafna, óstillt efnajafna. Siggi ruled on this (authority 3) — ordabok.md had no entry, and the platform shipped both words. Note the noun jafna (an equation) and jafnvægi (equilibrium) are unrelated and correct; so is jafnast út (to cancel out) and þrýstijafnaður (pressurised).',
  },
  {
    english: 'carbon dioxide',
    correct: 'koldíoxíð',
    banned: [/koltvísýring/i],
    guidance:
      "Siggi's ruling, 2026-08-26 — ordabok.md was silent and the platform shipped both words. koldíoxíð is neuter where koltvísýringur was masculine, so the cases change with it: acc. koldíoxíð (not -ing), dat. koldíoxíði (not -ingi), gen. koldíoxíðs / def. koldíoxíðsins (not -ings / -ingsins). Unrelated and left alone: kolsýringur, which is CO, not CO₂.",
  },
  {
    english: 'atomic radius',
    correct: 'atómradíus',
    banned: [/atómgeisl/i],
    guidance:
      "Siggi's ruling, 2026-08-27, agreeing with ordabok.md (atomic radius;atómradíus) and the textbook corpus (23 hits for atómradíus, zero for atómgeisl-). Both are masculine, so agreement is unaffected. atómgeisli was an old-repo coinage that arrived with the periodic-trends harvest.",
  },
  {
    english: 'solubility',
    correct: 'leysni',
    banned: [/leysiget/i, /leysanleik/i],
    guidance:
      "Siggi's ruling, 2026-08-27, agreeing with ordabok.md (solubility;leysni) and the textbook corpus (260 hits for leysni, zero for leysigeta). leysni and leysigeta are both feminine and leysni does not decline in the singular oblique cases, so nothing around it moves. The adjective for soluble is a different word and has the row below.",
  },
  {
    english: 'soluble / insoluble',
    correct: 'auðleystur / torleystur',
    banned: [/leysanleg/i],
    guidance:
      "Siggi's ruling, 2026-12-24: 'Auðleyst is the official translation of soluble, and torleyst is the official translation of insoluble.' It keeps ordabok.md (soluble;auðleystur, insoluble;torleystur) against the textbook's solubility table, which is headed with the other adjective, and against the games, which said that one at 49 sites in 1-ar/utfellingarhvorf, 1-ar/lausnir and 3-ar/leysnijafnvaegi until the same day. Both words decline as participles and agree with what they describe: auðleystur (m), auðleyst (f and n), plural auðleystir / auðleystar / auðleyst, so sölt eru auðleyst, hýdroxíð eru torleyst, AgCl er torleyst, á auðleystu hliðinni; comparative auðleystari, superlative auðleystastur. The ban is the old stem alone, so it also catches the negated word and any compound of it. NOT a string swap everywhere: torleyst says a salt dissolves with difficulty, not that it does not dissolve, so 3-ar/leysnijafnvaegi's sentence that the Year 1 word 'is not quite true' was reworded (Það leysist samt, bara mjög lítið). The noun leysni and the verb leysast upp are untouched.",
  },
  {
    english: 'shell',
    correct: 'hvolf',
    banned: [
      /rafeindaskel/i,
      /undirskel/i,
      /\bd-skel/i,
      /\bskel(in|ina|inni|jar|jum|ja)?\b/i,
      // Electrons are á a shell (Siggi, 2026-12-29). A subshell or an orbital is í one.
      /rafeind\p{L}*\s+í\s+((ysta|sama|hvaða)\s+)?(gildis)?hvolf/iu,
    ],
    guidance:
      "Siggi's ruling, 2026-08-27, agreeing with ordabok.md (shell;hvolf) and the textbook corpus (133 hits for hvolfi and 33 for gildishvolf, against 7 for skelja). hvolf is NEUTER where skel was feminine, so every adjective and determiner moves with it: fulla ystu skel becomes fullt ysta hvolf, í ystu skel becomes í ysta hvolfi, fullrar ystu skeljar becomes fulls ysta hvolfs, allar skeljar fylltar becomes öll hvolf fyllt. Declension: hvolf / hvolf / hvolfi / hvolfs, plural hvolf / hvolf / hvolfum / hvolfa. Unrelated and left alone: skeljabrot (seashell fragments) in nafnakerfid. Siggi's ruling, 2026-12-29 (site text review, Q4 and Q8 to Q10): electrons are á a shell, 'á ysta hvolfi', in every game: rafeindirnar á ysta hvolfinu, Rafeindir á hvolfum: 2, 8, 1, rafeindapör á gildishvolfi. The Year 2 games said í until then, as the textbook does. A subshell or an orbital belongs to a shell and keeps í: 4s er í fjórða hvolfi, s- og p-svigrúmin í hvolfinu.",
  },
  {
    english: 'buffer',
    correct: 'stuðpúði',
    // Deliberately /púff/ and not /púffer/: the original ban matched only the
    // -er spelling, and 16 occurrences of `púffur-` survived underneath it in
    // ph-titration and buffer-recipe-creator until 2026-08-30. Same failure as
    // the accentless anoða/katoða. `stuðpúði` contains `púð`, not `púff`, so
    // the correct forms cannot trip this.
    // `p[uú]ff`, widened 2026-09-23: the accented-only ban let the accentless
    // `blóðpufferkerfi` through in 3-ar/equilibrium-shifter, the same miss as
    // anoða against anóða. English `puff` appears nowhere in scanned source.
    banned: [/p[uú]ff/i, /bufferkerfi/i],
    guidance:
      'stuðpúði is masculine; compounds take the genitive stem stuðpúða- (stuðpúðalausn, stuðpúðageta, stuðpúðasvæði), plural stuðpúðar. púffer was neuter in some strings, so adjectives change with it. EXTENDED 2026-09-20 with /bufferkerfi/i: the August sweep banned only the naturalised púffer, so 3-ar/equilibrium-shifter kept the bare English loanword in two student-facing Icelandic strings — its nameIs and its descriptionIs for the acetic-acid system — straight through it. Now Stuðpúðakerfi, the compound the book itself uses (7 corpus hits). The ban names that exact compound rather than bare buffer, because English buffer is correct English and appears legitimately in dozens of comments, in English description fields, and throughout the ph-titration test names.',
  },
  {
    // ordabok.md has no ammonium-buffer entry, so the headword is buffer's, as the lone-pair
    // row borrows its head noun's; the qualified term is the second half of `correct`.
    english: 'buffer / ammonium buffer',
    correct: 'stuðpúði / ammóníumstuðpúði',
    banned: [/amm[oó]n[ií]ustuð/i],
    guidance:
      "Siggi's ruling, 2026-10-23 (mobile-pass decision 117, option a). 3-ar/buffer-recipe-creator wrote the ammonium buffer without the -m of ammóníum at nine sites, the only game to name it. Every ammóníum- word in the textbook keeps the -m (57 hits, and no ammóníu- stem at all), as the game's own ammóníumklóríð and Ammóníumjón already did. Masculine, declining like stuðpúði: ammóníumstuðpúði / ammóníumstuðpúða / ammóníumstuðpúða / ammóníumstuðpúða, plural ammóníumstuðpúðar. The ban needs stuð straight after the u, so the correct form, where an m comes between, cannot match it.",
  },
  {
    english: 'electrolyte',
    correct: 'rafkleyfi',
    banned: [/sterkt rafkleyfi/i, /veikt rafkleyfi/i, /órafkleyfi/i],
    guidance:
      "rafkleyfi is MASCULINE — the school's textbook says sterkur rafkleyfi and sterkir/veikir rafkleyfar, never sterkt. The old repo's jonir-i-lausn/src/data/substances.ts:30,42 rendered 'Sterkt rafkleyfi' and 'Veikt rafkleyfi' on every Level-1 answer button, and ORPHANED_GAMES_ASSESSMENT.md:328 measured the disagreement (9 corpus hits for sterkur, 2 for veikur, 0 for the neuter). Non-electrolyte is an ADJECTIVE plus a noun, órafkleyft efni, which is what ordabok.md:389 carries — the noun 'Órafkleyfi' in that same file is not a word the textbook uses at all. Nothing wrong ships today; this row exists because the wrong forms sit in the file Útfellingarhvörf was harvested from, so they arrive with any further port — the same trap as enþalpía from calorimetry.",
  },
  {
    english: 'spectator ion',
    correct: 'meðjón',
    banned: [/áhorf[ae]ndajón/i, /áhorfsjón/i],
    guidance:
      "Siggi's ruling, 2026-11-14: meðjón, replacing áhorfendajón, which this row had taken from the textbook on 2026-09-20 (corpus 6 to 0). Feminine, like jón: meðjón / meðjónina / meðjónum / meðjóna, pl. meðjónir, def. meðjónirnar. Both earlier forms are banned, and so is áhorfsjón, which the 2-ar lab-reports rubric (hlutleysing_syru) used.",
  },
  {
    english: 'hydrogen sulfide',
    correct: 'dívetnissúlfíð',
    banned: [/Brennisteinsvetn|brennisteinsvetni(?!')/, /vetnissúlfíðsýr/i],
    guidance:
      "Siggi's rulings, 2026-12-31: H₂S is dívetnissúlfíð, as dívetnisfosfat counts its hydrogens, and H₂S(aq) in Nafnakerfið is vetnissúlfíð, not the book's vetnissúlfíðsýra. Neuter: -súlfíð / -súlfíði / -súlfíðs. The id 'brennisteinsvetni' in Jafnvægisfastinn's data passes, which no student sees.",
  },
  {
    english: 'hydrosulfuric acid',
    correct: 'vetnissúlfíð',
    banned: [/(?<![dD]í)vetnissúlfíð(?!jón)/i],
    allowedIn: ['apps/games/1-ar/nafnakerfid/'],
    guidance:
      "Siggi's ruling, 2026-12-31: vetnissúlfíð names H₂S(aq), among the acids of 1-ar/nafnakerfid, and nothing else. Everywhere else the compound is meant and it is dívetnissúlfíð.",
  },
  {
    english: 'condensed electron configuration',
    correct: 'þéttað form rafeindaskipanar',
    banned: [/eðalgasstytting/i, /(?:stytt|stytta|styttri|styttu) (?:rafeinda)?skipan/i],
    guidance:
      "Siggi's ruling, 2026-12-31: [Ne] 3s² 3p³ is þéttað form, the class's own word on its tests and worksheets. Neuter: þéttað form / þéttaða formið / á þéttuðu formi.",
  },
  {
    english: 'peak of an energy profile',
    correct: 'toppur',
    banned: [
      /(?<!\p{L})tind(?:ur|urinn|i|inn|inum|s|sins|ar|arnir|a|ana|anna|um|unum)?(?!\p{L})/iu,
    ],
    guidance:
      "Siggi's ruling, 2026-12-31: a step's highest point on an orkurit is toppur, and between two of them is a dalur. Masculine: toppur / topp / toppi / topps, plural toppar / toppa / toppum / toppa.",
  },
  {
    english: 'octet',
    correct: 'áttuhvolf',
    banned: [
      /(?<!\p{L})áttund(?:in|ina|inni|ar|arinnar)?(?!\p{L})/iu,
      /(?:full\p{L}*|hafa|hefur|n[áæ]\p{L}*) áttu(?!\p{L})/iu,
    ],
    guidance:
      "Siggi's ruling, 2026-12-31: áttuhvolf, in Lewis structures and in electron configurations. Neuter, where the earlier word was feminine: áttuhvolf / áttuhvolfi / áttuhvolfs, def. áttuhvolfið. The rule itself keeps the name áttureglan, and the ordinal áttundi is unrelated.",
  },
  {
    english: 'iodide',
    correct: 'joðíð',
    banned: [/jó[ðd]íð/i],
    guidance:
      "The corpus is 54 to 0 and the shipped platform was already clean — nafnakerfid, kinetics and equilibrium-shifter all say joðíð. The old repo's jonir-i-lausn says jódíð four times (reactions.ts:47,51,55 and solubility.ts:46), and it lands on the very reaction the textbook uses as its worked example, PbI₂. This row is here so a later harvest from that file cannot bring it in. **Widened 2026-09-20, the same day it was written:** the first form of this ban was /jódíð/i, which matches only the d-spelling. Starting the Ksp work turned up a THIRD variant in the old repo's solubility-equilibrium — Blýjóðíð and Silfurjóðíð, with the correct ð but an accented ó — and the narrow ban sailed straight past it. Both wrong forms carry the accented ó and the correct joðíð does not, so the character class keys on exactly that. Same class of miss as the accentless anoða, and as stuð against stuðl: write the ban against every variant you have actually seen, not against the one in front of you.",
  },
  {
    english: 'product',
    correct: 'myndefni',
    banned: [/\bafurð/i],
    guidance:
      '2026-09-20, and this one was already governed — ordabok.md has said product;myndefni all along, and the corpus agrees 324 to 92 (8 to 1 even counting only the bare forms). The platform shipped afurð at 68 sites across five games and myndefni at 3, so nothing enforced it. Read the corpus split before reversing this: the book keeps afurð for by-products and for produce in the everyday sense — brunaafurðir, aukaafurð, ferskar afurðir — and uses myndefni for the thing on the right of an arrow. **Feminine to NEUTER, so this is not a string swap.** The sweep changed three agreements that a noun-only substitution would have left wrong: hversu mikil afurð -> hversu mikið myndefni (1-ar/takmarkandi), Kerfið eyðir henni -> Kerfið eyðir því (3-ar/equilibrium-shifter, where the pronoun stands for the noun), and ΔH°f fyrir afurðina -> fyrir myndefnið. Declension: myndefni / myndefni / myndefni / myndefnis, plural myndefni / myndefni / myndefnum / myndefna. The ban starts at a word boundary ON PURPOSE, so the legitimate compounds lokaafurð and aukaafurð still pass — the book uses both.',
  },
  {
    english: 'reaction quotient',
    correct: 'hvarfstuðull',
    banned: [/hvarfkvót/i],
    guidance:
      "2026-09-20. ordabok.md already carried reaction Quotient;hvarfstuðull and 3-ar/equilibrium-shifter's QKComparison.tsx said hvarfkvóti, so the glossary and the code disagreed. The corpus settles it 48 to 5 — and note WHERE the 5 are: the book uses hvarfstuðull throughout its teaching sections (ch13/m68798 and m68801, including the glossary definition of jafnvægisfasti) and slips into hvarfkvóti only in its Le Chatelier section, so the book disagrees with itself exactly the way it does over nettójónajafna. Running prose in the section that defines the term wins. This does NOT conflict with the sýrufasti row's argument that a -stuðull names a coefficient rather than a constant: Q is precisely the quantity that is not constant, so the -fasti/-stuðull split is what makes the pair legible — jafnvægisfasti for K, hvarfstuðull for Q. Masculine: hvarfstuðull / hvarfstuðul / hvarfstuðli / hvarfstuðuls, definite hvarfstuðullinn.",
  },
  {
    english: 'ideal gas law',
    correct: 'kjörgaslögmálið',
    banned: [/lofttegundalögmál/i],
    guidance:
      "2026-09-22, and not a new ruling — ordabok.md has carried ideal gas law;kjörgaslögmálið (and ideal gas;kjörgas) all along, and 3-ar/jafnvaegisfasti already wrote kjörgas-. 3-ar/gas-law-challenge said 'Tilvalin lofttegundalögmál' at four sites, including the Stig 1 heading of the level devoted to that law, so two adjacent Y3 nodes named one law two ways. Neuter and definite: nom/acc kjörgaslögmálið, dat kjörgaslögmálinu, gen kjörgaslögmálsins. The ban is on the lofttegund- compound rather than on 'tilvalin', which is an ordinary adjective.",
  },
  {
    english: 'reverse reaction',
    correct: 'bakhvarf',
    banned: [/\bandhverf/i],
    guidance:
      "2026-09-20. ordabok.md was silent and the corpus settles it: framhvarf/bakhvarf is the pair the book uses in its own GLOSSARY DEFINITIONS (ch13/m68797 defines jafnvaegi and afturkraeft efnahvarf with it) and in the teaching prose of six chapters, 20 hits against 15. andhverft hvarf appears 4 times, all inside end-of-chapter problems in one module. The pair also reads as a pair: fram- against bak-. This was a live one-game-two-words defect rather than a precaution — 3-ar/equilibrium-shifter said bakhvarf in App.tsx and QKComparison.tsx and 'Andhverfa af X' in NumbersPanel.tsx, so one game named the same thing two ways. **Read the regex before narrowing it.** A first draft matched andhverf- only when a reaction or an 'af' followed, and it missed two of the four shipped occurrences — equilibrium-shifter's 'Andhverfa vatnsgas' and 'Andhverfa Water Gas Shift hvarfsins', where an ordinary noun follows. So the ban is the whole word. Until 2026-12-25 it had one carve-out, for a following form of hlutfall, because 3-ar/gas-law-challenge wrote Boyle's inverse proportion that way. The book never does: an inverse proportion is öfugt hlutfall there, öfugu hlutfalli 24 times to 0, so the game took the book's words and the carve-out went with them. handhverfa (enantiomer, ch19) is excluded by the leading word boundary. Neuter, like efnahvarf: bakhvarf / bakhvarf / bakhvarfi / bakhvarfs. Do not confuse it with the reciprocal: umhverfa is the reciprocal of a NUMBER, which is what the reversed reaction's K is, and the book uses that word in exactly that sentence.",
  },
  {
    english: 'mole',
    correct: 'mól',
    // Only on a line that is written in Icelandic: English (`kJ/mol` in a
    // comment, an `explanation` beside its `explanationIs`) and Polish blocks
    // keep the SI spelling, and both run through the same files. A line counts
    // as Icelandic when it carries an Icelandic letter and no Polish-only one.
    // `ó` is shared with Polish, which is why the Polish exclusion is needed.
    // A comment line is skipped too: an English comment that quotes an
    // Icelandic label (`// the "með hvata" slider stops 5 kJ/mol below …`)
    // carries an Icelandic letter and is still English.
    banned: [
      /^(?!\s*(?:\/\/|\/?\*|\{\/\*))(?=.*[ðþæáéíóúýöÐÞÆÁÉÍÓÚÝÖ])(?!.*[ąęłśźżćńĄĘŁŚŹŻĆŃ]).*(?:k?J|g|L|atm)\/\(?mol(?![\p{L}_])/u,
      /^(?!\s*(?:\/\/|\/?\*|\{\/\*))(?=.*[ðþæáéíóúýöÐÞÆÁÉÍÓÚÝÖ])(?!.*[ąęłśźżćńĄĘŁŚŹŻĆŃ]).*(?<![\p{L}_.\-$])mol(?:\/L|·)/u,
      /^(?!\s*(?:\/\/|\/?\*|\{\/\*))(?=.*[ðþæáéíóúýöÐÞÆÁÉÍÓÚÝÖ])(?!.*[ąęłśźżćńĄĘŁŚŹŻĆŃ]).*(?:\d|\})\s*mol(?![\p{L}_])/u,
    ],
    guidance:
      "2026-09-23. ordabok.md gives mole;mól, and the textbook writes the unit the same way every time: kJ/mól 127 to 0, g/mól 79 to 0, mól/L 44 to 0, L/mól 9 to 0, a number followed by mól 203 to 0. (Count the *-segments.is.md files only: ch05 carries (b)/(c)/(d) variant copies of three modules, which inflate kJ/mól to 150.) 1-ar/molmassi and 3-ar/equilibrium-shifter had already moved to it in September, so two neighbouring games disagreed about the unit on the same screen of the curriculum. Swept the same day across the rest of Y1, Y2 and Y3, about 220 sites, including the unit data a game prints (einingakedjan's ratio cards, gas-law-challenge's unit labels). What stays mol: English and Polish text, and code comments. mól is neuter and does not change in the unit position. KNOWN GAP: a line with no Icelandic letter is never read, so an Icelandic field whose text happens to carry none — ph-titration's solutionStepsIs line 'n(CH₃COOH) = n(NaOH) = 0,0042 mol', hess-law's c2explanation — passes this row. The September sweep found those by reading the Is fields, not through this test.",
  },
  {
    english: 'tetrahedral',
    correct: 'ferflötungur',
    banned: [/fjórflötung/i],
    guidance:
      "2026-09-23. ordabok.md gives the noun and the adjective under one headword — tetrahedral;ferflötungur and tetrahedral;ferflötungslaga — so rule 1 settles it — and the book's own end-of-module glossary agrees: its headword in ch07/m68742, the module that teaches VSEPR, is ferflötungur (and ferflötungshol in ch10/m68773), and that module's running paragraphs write fer- 19 times to 8. The corpus is split overall (84 fjór- to 57 fer-), and the same module's one inline [[term:]] marker is fjórflötunga, so the book disagrees with itself the way it does over nettójónajafna; the glossary settling it is the prósentuheimtur precedent. Siggi's to confirm, not blocking. The platform had split the same way: 2-ar/lewis-structures said ferflötungslaga while 2-ar/vsepr-geometry and 2-ar/intermolecular-forces said Fjórflötungur, so a student met both words in adjacent nodes. Both are masculine and decline alike, so the sweep was a prefix swap in every case: ferflötungur / ferflötung / ferflötungi / ferflötungs, and ferflötungs- in compounds (ferflötungslögun, ferflötungshorn).",
  },
  {
    english: 'lone pair',
    correct: 'ótengt rafeindapar',
    banned: [
      /(?<!\p{L})(einstæ[ðt]|st[aö]k|óbundi[nð])\p{L}*\s+(rafeinda)?p[aö]r/iu,
      /(?<!\p{L})einmana\s+(rafeinda)?p[aö]r/iu,
    ],
    guidance:
      "Siggi's ruling, 2026-12-29, in the site text review: 'lone pair = ótengt rafeindapar / bonding pair = tengt rafeindapar', the textbook's ruling set of 2026-12-14. It replaces the row of 2026-09-23, which took stakt rafeindapar from the book's running text (the edited book still writes stök and óbundin rafeindapör; both are banned here, with the older einstæð- and einmana). About 295 places were swept in Lewis-myndir, VSEPR-rúmfræði, Millisameindakraftar, Lífræn nafnagift and Lífræn efnahvörf. The adjective moves in every case: ótengt par, ótengd pör, ótengdu pari, ótengdum pörum, ótengdra para, ótengda parið. The electrons follow the pair: tengdar rafeindir and ótengdar rafeindir, never bundnar and óbundnar (2-ar/lewis-structures holds that in its own icelandic-text test, since bundin also means held by the nucleus).",
  },
  {
    english: 'bonding pair',
    correct: 'tengt rafeindapar',
    banned: [/(?<!\p{L})tengip[aö]r/iu, /(?<!\p{L})bindandi\s+(rafeinda)?p[aö]r/iu],
    guidance:
      "Siggi's ruling, 2026-12-29, with lone pair: 'bonding pair = tengt rafeindapar'. The edited textbook writes tengipör and deilt rafeindapar; the games said tengd pör already. Neuter: tengt rafeindapar, tengd rafeindapör, tengdu rafeindapari, tengdum rafeindapörum, tengdra rafeindapara. A pair that two atoms share may still be described as deilt (shared); the name of the kind is tengt.",
  },
  {
    english: 'Lewis structure',
    correct: 'Lewis-mynd',
    banned: [/Lewis[- ]formúl/i, /Lewis[- ]bygging/i],
    guidance:
      "Siggi's ruling, 2026-12-29 (site text review, T3): 'Lewis-mynd', the textbook's word (290 hits for Lewis-mynd in the edited book against 13 for the old one). The Year 2 game is therefore Lewis-myndir on the hub card, in its tab title and on every Námsleiðin line (its address is unchanged), its second part is Teikna Lewis-myndir and its practice Besta myndin. Feminine: Lewis-mynd, Lewis-mynd, Lewis-mynd, Lewis-myndar; definite Lewis-myndin, Lewis-myndina, Lewis-myndinni; plural Lewis-myndir, Lewis-myndir, Lewis-myndum, Lewis-mynda. Inside the game a bare mynd stands for it (Myndin er tilbúin). Unrelated and correct: Lewis-tákn, the dots around one atom's symbol, and formúla for a chemical formula such as CO₂.",
  },
  {
    english: 'bond dipole moment',
    correct: 'tvískautsvægi efnatengis',
    banned: [/tengisvæg/i],
    guidance:
      "Siggi's ruling, 2026-12-29 (T8): 'tvískautsvægi efnatengis (or tvískautsvægi for short, when the context is clear)', correcting ordabok.md, which said the one-word compound the edited textbook also uses. 2-ar/vsepr-geometry said that compound about 60 times. Write it in full wherever the molecule's own tvískautsvægi is on the same screen: tvískautsvægi tengisins (one bond), tvískautsvægi tengjanna (several), tvískautsvægi tengjanna tveggja, þriggja, fjögurra. Only tengi declines; tvískautsvægi is neuter and the same in the nominative, accusative and dative, singular and plural. Short tvískautsvægi where the bond is already named in the sentence.",
  },
  {
    english: 'electron-pair geometry',
    correct: 'rúmfræði rafeindapara',
    banned: [/rafeindalögun/i],
    guidance:
      "Siggi's ruling, 2026-12-29 (T9): 'rúmfræði rafeindapara, sameindabygging', the textbook's pair. 2-ar/vsepr-geometry said rafeindalögun 22 times. The edited book never gives it an article (75 hits, none definite), so write it indefinite: Rúmfræði rafeindapara er ferflötungur. Feminine, and like efnafræði it does not decline in the singular; rafeindapara stays in the genitive.",
  },
  {
    english: 'molecular structure',
    correct: 'sameindabygging',
    banned: [/sameinda[r]?lögun/i],
    guidance:
      "Siggi's ruling, 2026-12-29 (T9), with electron-pair geometry: the shape the atoms make is sameindabygging, as the textbook says. 2-ar/vsepr-geometry said sameindarlögun 29 times. Feminine: sameindabygging, sameindabyggingu, sameindabyggingu, sameindabyggingar; definite sameindabyggingin, sameindabygginguna, sameindabyggingunni; plural sameindabyggingar. The bare word lögun (shape) is ordinary Icelandic and stays. A bent molecule is bogin (ordabok: bent;boginn, ruled the same day), agreeing with sameindabygging or sameind: the option reads Bogin.",
  },
  {
    english: 'electron pair',
    correct: 'rafeindapar',
    banned: [/rafeindarap[aö]r/i],
    guidance:
      "ordabok.md gives electron pair;rafeindapar, and the corpus has no rafeindarapar at all. The extra -ra- is a misspelling that shipped twice — in 2-ar/lewis-structures and in 2-ar/rafeindabygging's electron-configs data — and each game fixed and guarded only its own copy. This row is the platform guard. Neuter: rafeindapar / rafeindapari / rafeindapars, plural rafeindapör / rafeindapörum / rafeindapara.",
  },
  {
    english: 'conjugate acid / conjugate base',
    correct: 'samoka sýra / samoka basi',
    banned: [/(?<!\p{L})samok(?!a(?!\p{L}))/iu],
    guidance:
      "ordabok.md gives conjugate acid;samoka sýra and conjugate base;samoka basi, and samoka does not decline: samoka basinn, samoka basa, samoka sýru. The corpus has samoka 89 times against 3 declined forms (samoku twice, samoki once, never samoki basinn), and samoka basinn 3 times. 3-ar/ph-titration and 3-ar/buffer-recipe-creator both shipped 'samoki basinn' / 'samoki basi', declining it like a weak adjective, and each guarded only itself. The ban is any samok- that is not exactly the word samoka.",
  },
  {
    english: 'proton',
    correct: 'róteind',
    banned: [/prótón/i],
    guidance:
      "ordabok.md gives proton;róteind and the corpus has róteind 241 times against prótón once (inside sjálfsprótónugreiningar). Two games each fixed their own copies — 1-ar/lotukerfid, and 3-ar/ph-titration's Fjölprótón-/Tvíprótón-/Þríprótónsýra — but 3-ar/buffer-recipe-creator still said Þriprótónsýra and ph-titration's Level 1 still said prótónform. The polyprotic words are ordabok's polyprotic acid;fjölvirk sýra, and the book's tvívirk sýra and þrívirk sýra. For a protonated indicator write that it has taken a proton, tekið við róteind, the book's phrasing; do not coin róteindaform.",
  },
  {
    english: 'mechanism',
    correct: 'hvarfgangur',
    banned: [/hvarfgangshátt/i],
    guidance:
      'ordabok.md gives mechanism;hvarfgangur and the corpus has hvarfgang- 67 times against 0 for the -háttur compound. 2-ar/kinetics swept its own screens in the September pass, but the games-hub card for that game still said hvarfgangshátt, so a student read the wrong word on the way in. Masculine: hvarfgangur / hvarfgang / hvarfgangi / hvarfgangs, plural hvarfgangar.',
  },
  {
    english: 'electron configuration',
    correct: 'rafeindaskipan',
    banned: [/rafeindauppsetn/i],
    guidance:
      'ordabok.md gives electron configuration;rafeindaskipan and the corpus has it 165 times against 2. 2-ar/rafeindabygging says rafeindaskipan throughout; its games-hub card said rafeindauppsetning. Feminine, and it does not decline in the singular: rafeindaskipan in every case, plural rafeindaskipanir.',
  },
  {
    english: 'transition metal',
    correct: 'hliðarmálmur',
    banned: [/skiptimálm/i, /þróunarmálm/i],
    guidance:
      "ordabok.md gives transition metal;hliðarmálmur and the corpus has hliðarmálm- 169 times against 0. 1-ar/lotukerfid's legend and Stig 2 said Skiptimálmur, and 1-ar/nafnakerfid once said Þróunarmálmur; both were fixed and guarded inside their own games in September. This row makes it platform-wide, so the next periodic table cannot bring either back.",
  },
  {
    english: 'nonmetal',
    correct: 'málmleysingi',
    banned: [/(?<!\p{L})ómálm/iu, /málmleysingur/i],
    guidance:
      "ordabok.md gives nonmetal;málmleysingi and the corpus has it 261 times against 0 for ómálmur. 1-ar/lotukerfid's legend said Ómálmar while its own Stig 2 graded málmleysingi, so an answer and the table under it named one kind of element two ways. Masculine weak: málmleysingi / málmleysingja, plural málmleysingjar — not the strong málmleysingur. The lookbehind keeps the ban off words that merely contain the letters.",
  },
  {
    english: 'noble gas',
    correct: 'eðalgas',
    banned: [/eðallofttegund/i],
    guidance:
      "2026-09-23, rule 1: ordabok.md gives noble gas;eðalgas, and the book's own glossary headword for group 18 is eðalgas too (ch02/m68695). The book disagrees with itself — its running paragraphs say eðallofttegund 38 times to 19 and the same module's inline [[term:]] marker is eðallofttegundir — and the glossary settling that is the prósentuheimtur precedent. Siggi's to confirm, not blocking. docs/FEBRUARY-DECISIONS-RECOVERED.md already listed eðallofttegundir as a place the platform had diverged from the glossary. It was live in two games and split one of them: 1-ar/lotukerfid said Eðalgös in Stig 1 and eðallofttegundir in Stig 2, and 1-ar/molmassi's legend said Eðallofttegundir, while rafeindabygging, lewis-structures and nafnakerfid said eðalgas. NOT a string swap: lofttegund is feminine and gas is NEUTER, so the plural is eðalgös (def. eðalgösin), dat. eðalgösum, and the agreement moves — eðalgösin eru óvirk, not óvirkar. Compounds take eðalgas-, as 2-ar/rafeindabygging already writes them: eðalgasstytting, eðalgasgrunnur.",
  },
  // Year-2 bonding and geometry vocabulary (decision 20, docs/REVIEW-QUEUE.md
  // C6, 2026-10-01). Each was fixed inside 2-ar/lewis-structures or
  // 2-ar/vsepr-geometry and is held platform-wide here.
  {
    english: 'orbital hybridization',
    correct: 'svigrúmablöndun',
    banned: [/blendni/i],
    guidance:
      '2026-10-01, rule 1: ordabok.md gives orbital hybridization;svigrúmablöndun, and the book agrees 151 to 0 — it never writes blendni. 2-ar/vsepr-geometry said blendni throughout Stig 3, in its hybridization table and in every sp/sp²/sp³ answer. Feminine: svigrúmablöndun / svigrúmablöndun / svigrúmablöndun / svigrúmablöndunar, def. svigrúmablöndunin, acc. def. svigrúmablöndunina. A named type is sp³-svigrúmablöndun, hyphenated. The hybridized orbitals themselves are blönduð svigrúm, as the book writes them. The ban cannot touch vokblendingur, which has no -ni.',
  },
  {
    english: 'electron domain',
    correct: 'svæði rafeindaþéttleika',
    banned: [/rafeindasvi[ðd]/i],
    guidance:
      "2026-10-01, from the textbook: ordabok.md is silent, and the book's VSEPR module (ch07/m68742) writes svæði rafeindaþéttleika 29 times to 2 for rafeindasvið. 2-ar/vsepr-geometry said rafeindasvið and rafeindasvæði interchangeably. Neuter, and only svæði declines — rafeindaþéttleika is a fixed genitive: svæði / svæði / svæði / svæðis, plural svæði / svæði / svæðum / svæða. So með takes the dative plural: með fjórum svæðum rafeindaþéttleika. Where the context is already clear the book shortens it to svæði, never to svið.",
  },
  {
    english: 'see-saw',
    correct: 'vegasalt',
    banned: [/sjáldrus/i],
    guidance:
      "2026-10-01, rule 1: ordabok.md gives see-saw;vegasalt. The book's running prose says róla or rólulaga instead, and the glossary settling that is the prósentuheimtur precedent. 2-ar/vsepr-geometry said Sjáldruslögun, which is neither. Neuter: vegasalt / vegasalt / vegasalti / vegasalts, so a molecule verður að vegasalti.",
  },
  {
    english: 'T-shaped',
    correct: 'T-laga',
    banned: [/T-lögu[nð]/i],
    guidance:
      "2026-11-15, Siggi's ruling that the book wins where it and the games disagree (year-2 audit, decision 5). The book's VSEPR module (kafli 7) labels the shape T-laga, 8 hits to 1 (whole book), and ordabok.md now carries T-shaped;T-laga. 2-ar/vsepr-geometry said T-lögun. T-laga is an adjective that does not decline: sameindin er T-laga.",
  },
  {
    english: 'ethyne',
    correct: 'etýn',
    banned: [/(?<!\p{L})etín/iu],
    guidance:
      '2026-11-15, the book wins (year-2 audit, decision 5): it writes etýn 4 times to etín twice, and 2-ar/organic-nomenclature spells the triple-bond ending -ýn. 2-ar/vsepr-geometry said Etín. The leading boundary keeps teknetín and metín, which are other words.',
  },
  {
    english: 'square planar',
    correct: 'ferningslaga flatt',
    banned: [/ferningsslétt/i],
    guidance:
      '2026-10-01, rule 1: ordabok.md gives square planar;ferningslaga flatt. 2-ar/vsepr-geometry said Ferningsslétt. ferningslaga does not decline; flatt agrees with the noun it describes (flöt lögun, flatt form).',
  },
  {
    english: 'trigonal planar',
    correct: 'þríhyrningslaga flatt',
    banned: [/þríhyrnd[a-záðéíóúýþæö]* slétt/i],
    guidance:
      '2026-10-01, rule 1: ordabok.md gives trigonal planar;þríhyrningslaga flatt. 2-ar/vsepr-geometry said Þríhyrnd slétt. þríhyrningslaga does not decline; the adjective after it agrees: þríhyrningslaga flöt lögun. Note the bipyramid keeps þríhyrndur — see the trigonal pyramidal row.',
  },
  {
    english: 'trigonal pyramidal',
    correct: 'þríhyrningslaga pýramídi',
    banned: [/þríhyrnd[a-záðéíóúýþæö]* pýramíd/i],
    guidance:
      '2026-10-01, rule 1: ordabok.md gives trigonal pyramidal;þríhyrningslaga pýramídi. 2-ar/vsepr-geometry said Þríhyrnd pýramída. Masculine weak: pýramídi / pýramída / pýramída / pýramída, so NH₃ verður að þríhyrningslaga pýramída. NOT the same word as trigonal bipyramidal, which ordabok.md does not carry and the book writes þríhyrndur tvípýramídi — the ban needs a space straight before pýramíd, so tvípýramídi passes.',
  },
  {
    english: 'formal charge',
    correct: 'formleg hleðsla',
    banned: [/formhleðsl/i],
    guidance:
      '2026-10-01, from the textbook, whose ch07/m68740 is titled Formlegar hleðslur og vokmyndir: formleg hleðsla 67 to 0. 2-ar/lewis-structures said formhleðsla throughout Stig 3. An adjective plus a noun, both feminine: formleg hleðsla / formlega hleðslu / formlegri hleðslu / formlegrar hleðslu, plural formlegar hleðslur.',
  },
  {
    english: 'resonance structure',
    correct: 'vokmynd',
    banned: [/samsvörunarformúl/i],
    guidance:
      '2026-10-01: ordabok.md gives resonance;vok, and the book builds on it — vokmynd and vokblendingur 41 times against 3. 2-ar/lewis-structures said samsvörunarformúlur. Feminine: vokmynd / vokmynd / vokmynd / vokmyndar, plural vokmyndir. The real structure they average to is the vokblendingur (masculine).',
  },
  // Decisions 63, 81 and 83 (docs/plans/2026-09-23-mobile-pass-decisions.md), 2026-10-01.
  // Each corrected ordabok.md to the textbook's word, so these are rule 2 over rule 1.
  {
    english: 'principal quantum number',
    correct: 'aðalskammtatala',
    banned: [/höfuðskammtatal/i],
    guidance:
      'Decision 63, 2026-10-01: the book says aðalskammtatala 17 times and höfuðskammtatala never, so ordabok.md was corrected from höfuðskammtatala. Nothing on the platform shipped the old glossary word; the row keeps it from arriving. Feminine weak, like tala: aðalskammtatala / -tölu / -tölu / -tölu, def. aðalskammtatalan.',
  },
  {
    english: 'angular momentum quantum number',
    correct: 'aukaskammtatala',
    banned: [/hliðarskammtatal/i],
    guidance:
      "Decision 63, 2026-10-01, ruled with aðalskammtatala as a pair. The book's defining sentence (ch06/m68733) is 'Aukaskammtatalan (hverfiþungaskammtatalan), l'; its counts are thin either way — aukaskammtatala 3, hverfiþungaskammtatala 4, hliðarskammtatala 1, the last only in a list of alternative names. ordabok.md said hliðarskammtatala, under the misspelt headword 'angular moment', and both are corrected. 2-ar/rafeindabygging said it at two sites. Declines like aðalskammtatala.",
  },
  {
    english: 'rate law',
    correct: 'hraðalögmál',
    banned: [/hraðajöfn/i, /hraðajafn/i],
    guidance:
      "Decision 81, 2026-10-01: the book says hraðalögmál 164 times against 9 for hraðajafna, and ordabok.md's own differential and integrated rate laws were already diffrað and heildað hraðalögmál. ordabok.md's rate law;hraðajafna is corrected. 2-ar/kinetics said both: a Stig 1 chip Hraðajafna and Byggja hraðajöfnur on the menu, beside hraðalögmál everywhere else. NOT a string swap: jafna is feminine and lögmál NEUTER — nom/acc hraðalögmál, dat hraðalögmáli, def. dat hraðalögmálinu, plural the same as the singular in nom/acc.",
  },
  {
    english: 'rate-determining step',
    correct: 'hraðatakmarkandi',
    banned: [/hraðaákvarð/i],
    guidance:
      "Decision 81, 2026-10-01: ordabok.md gives rate-determining step;hraðatakmarkandi skref, and the book's defining sentence uses hraðatakmarkandi þrep, though its prose leans 12 to 4 the other way — the glossary and the definition settle it, as with prósentuheimtur. 2-ar/kinetics said hraðaákvarðandi at 17 sites. A present participle, indeclinable, so this one is a pure string swap.",
  },
  {
    english: 'order of reaction',
    correct: 'stig efnahvarfs',
    banned: [
      /r[öo]ð\p{L}* hv[öo]rfunar/iu,
      /ra[ðd]ar hv[öo]rfunar/iu,
      /heildarr[öoa][ðd]/iu,
      /hv[öo]rfunarr[öoa][ðd]/iu,
    ],
    guidance:
      "Decision 81's third part, applied 2026-10-03 with decision 1 (b) in 2-ar/kinetics, which it waited on so that stig would not mean level, points and order on one screen. ordabok.md gives order of reaction;stig efnahvarfs, overall order;heildarstig efnahvarfs, and fyrsta/annars/núllta stigs efnahvarf; the book's ch12 writes the same (Veldisvísarnir m og n eru stig efnahvarfsins; stig með tilliti til NO = 2; heildarstig = 3). kinetics said röð hvörfunar, Heildarröð and Hvörfunarröð at 15 sites, and nothing else on the platform used them. NOT a string swap: röð is feminine and stig NEUTER, plural the same as the singular in nom/acc — hver er röðin becomes hvert er stigið. Bare röð (a sequence, as in Röð grunnskrefa for a mechanism) is untouched.",
  },
  {
    english: 'conversion factor',
    correct: 'umreiknistuðull',
    banned: [/umreikningsstuð/i, /umbreytingarstuð/i],
    guidance:
      "Siggi, 2026-12-29 (site text review): umreiknistuðull, the official physics glossary's word. It replaces decision 12 of 2026-10-03, which took the textbook's umreikningsstuðull (33 to 1 there); ordabok.md now carries conversion factor;umreiknistuðull. Masculine with the same declension, so nothing around it moves: -stuðull, -stuðul, -stuðli, -stuðuls, plural -stuðlar, -stuðla, -stuðlum. Swept in 1-ar/dimensional-analysis, 1-ar/molmassi and the games-hub card.",
  },
  {
    english: 'cancel out',
    correct: 'styttast út',
    banned: [/\bstrik(ast|ist|un)\b/i],
    guidance:
      "Decision 12, ruled (a) 2026-10-03: the book writes stytta/styttast út (13 hits) and never strika út. 1-ar/dimensional-analysis said both, strikast út at about 20 sites; molmassi, hess-law and utfellingarhvorf said it too. strika út may only name an on-screen strike-through, which the ban does not match (Einingagreining's Strika út button, the one example, was removed by decision 29 (a) on 2026-10-23). NOT always a string swap: the middle voice agrees in number, so einingin styttist út but einingarnar styttast út, and the subjunctive is styttist for both. The noun strikun has no book equivalent, so Strikun eininga became the sentence Einingar styttast út rather than a coined styttun.",
  },
  {
    english: 'redox reaction',
    correct: 'redox-hvarf',
    banned: [/redox ?hv/i],
    guidance:
      "Decision 83, 2026-10-01: redox-hvarf is ruled acceptable beside ordabok.md's oxunar-afoxunarhvarf (69 corpus hits against 13 for redox-hv), and added to the glossary as redox reaction;redox-hvarf. Written with a hyphen: the book also has the solid redoxhvarf 9 times, and 2-ar/redox-reactions wrote it solid in its Stig 2 and Stig 3 intros beside redox-hvörf everywhere else. Neuter, like efnahvarf: redox-hvarf / -hvarf / -hvarfi / -hvarfs, plural redox-hvörf.",
  },
  {
    english: 'London force / London dispersion force',
    correct: 'London-kraftur / London-dreifikraftur',
    banned: [/London (dreifi)?kr[aö]ft/],
    guidance:
      'Decision 74, 2026-10-01. The book always hyphenates the eponym into the compound: London-kraftar 6, London-krafta 2, London-dreifikraftar 3, London-dreifikröftum 3, and never the open form. 2-ar/intermolecular-forces wrote it open at about 15 sites. Masculine, declining as kraftur: London-kraftur / -kraft / -krafti / -krafts, plural London-kraftar / -krafta / -kröftum / -krafta. The bare chip label London (for the force type, beside Tvískaut and H-tengi) is not matched.',
  },
  {
    english: 'nitrogen',
    correct: 'nitur',
    banned: [/köfnunarefn/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 15, option b). ordabok.md was silent and the platform shipped both: lotukerfid, molmassi and nafnakerfid said Köfnunarefni while lewis-structures, vsepr-geometry, hess-law and rafeindabygging said Nitur. The book uses both for the element and prefers the nitur- stem in compounds (nituratóm 80, nituroxíð 22, niturbinding 7, against no köfnunarefnisbinding). Neuter: nitur / nitur / nitri / niturs, definite nitrið. Compounds take the bare stem: nituratóm, nituroxíð, niturdíoxíð, niturbinding, nituráburður. N₂O₄ stays díniturtetroxíð, as Y1 teaches it.",
  },
  {
    english: 'carbon monoxide',
    correct: 'kolmónoxíð',
    banned: [/kolsýring/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 16, option b): the systematic name, as Nafnakerfið teaches oxides, and the pair of koldíoxíð. The corpus is split 23 to 24 and ordabok.md was silent. hess-law said both words, Kolmónoxíð in a puzzle title and Kolsýringur in its formation-enthalpy table. Masculine to NEUTER, so the cases change: kolmónoxíð / kolmónoxíð / kolmónoxíði / kolmónoxíðs (með kolmónoxíði, brennsla kolmónoxíðs). Unrelated and not banned: kolsýra, carbonic acid.",
  },
  {
    english: 'oxidizing agent / reducing agent',
    correct: 'oxari / afoxari',
    banned: [/(?<!\p{L})(af)?oxunarefn/iu],
    guidance:
      "2026-11-15, by Siggi's ruling that the book wins where it and a game disagree. The book's defining module (ch04/m68710) marks oxari and afoxari as its terms, and its prose uses them about 90 to 26 against oxunarefni/afoxunarefni; ordabok.md was silent. 2-ar/redox-reactions said the -efni forms in Stig 2. NEUTER to MASCULINE, so the cases change: oxari / oxara / oxara / oxara, def. oxarinn, pl. oxarar (Hvað er oxarinn?). The ban starts at a letter boundary, so andoxunarefni (an antioxidant) still passes.",
  },
  {
    english: 'bond energy',
    correct: 'tengjaorka',
    banned: [/tengis?ork/i],
    guidance:
      "Siggi's ruling, 2026-11-15, keeping ordabok.md's bond energy;tengjaorka although the book writes tengisorka (about 45 hits). Feminine weak: tengjaorka, tengjaorku, def. tengjaorkan. First used in 2-ar/hess-law's Varmamælingar og tengjaorka.",
  },
  {
    english: 'atom',
    correct: 'atóm',
    banned: [/frumeind(?!a(?:svigrúm|líkan|tákn))/i],
    guidance:
      "Siggi's ruling, 2026-12-25, correcting ordabok.md, which said frumeind: the book says atóm 3957 times to 393, and so do the other games. 1-ar/reynsluformulur and one tool in 2-ar/redox-reactions said frumeind. Feminine to NEUTER, so the words around it move: flestar frumeindir -> flest atóm, jafnmargar -> jafnmörg, tvær vetnisfrumeindir -> tvö vetnisatóm, hálfa frumeind -> hálft atóm, ein á móti einni -> eitt á móti einu. Declension: atóm / atóm / atómi / atóms, plural atóm / atóm / atómum / atóma, def. atómið, atómin. The lookahead exempts the glossary's compounds frumeindasvigrúm, frumeindalíkan and frumeindatákn, which he was not asked about.",
  },
  {
    english: 'polyatomic ion / monoatomic ion',
    correct: 'fjölatóma jón / einatóma jón',
    banned: [/fjölfrumeinda/i, /einfrumeinda/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 39, option a), correcting ordabok.md to the book. The glossary said fjölfrumeinda jón and einfrumeinda jón; the book's running prose, including the naming module ch02/m68698, says fjölatóma jón (23 to 2) and einatóma jón (18 to 0), and the platform already said both. jón is feminine: fjölatóma jón, -jónina, -jóninni, -jónarinnar; plural fjölatóma jónir.",
  },
  {
    english: 'vapor pressure',
    correct: 'gufunarþrýstingur',
    banned: [/gufuþrýsting/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 18): vapour pressure is gufunarþrýstingur, as ordabok.md has always said, though the corpus leans 126 to 5 the other way. 2-ar/intermolecular-forces (four sites, one of them in capitals) and 3-ar/jafnvaegisfasti said gufuþrýstingur. Both masculine, so a pure string swap: gufunarþrýstingur / -þrýsting / -þrýstingi / -þrýstings.",
  },
  {
    english: 'contact process',
    correct: 'snertiferlið',
    banned: [/snertiaðferð/i, /contact aðferð/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 17, option a). The platform had four names in three games: Snertiferlið (Contact Process) in 2-ar/hess-law, Snertiaðferð in 3-ar/equilibrium-shifter and Contact aðferðin in 3-ar/thermodynamics-predictor. ordabok.md was silent and the corpus has neither. Neuter and definite, like kjörgaslögmálið: snertiferlið / snertiferlinu / snertiferlisins. The English name in equilibrium-shifter's English data is English and is not matched.",
  },
  {
    english: 'water-gas shift reaction',
    correct: 'vatnsgashvarf',
    banned: [/vatnsgas hvarf/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 19), confirming the compound that 3-ar/jafnvaegisfasti and 3-ar/equilibrium-shifter were harmonised to: a genitive compound cannot be split. The corpus has neither form. Neuter, like efnahvarf: vatnsgashvarf / -hvarf / -hvarfi / -hvarfs, definite vatnsgashvarfið.",
  },
  {
    english: 'post-transition metal',
    correct: 'tregur málmur',
    banned: [/\bP-málm/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 21). The periodic-table legends in 1-ar/lotukerfid and 1-ar/molmassi said P-málmar, a coinage; ordabok.md was silent. Masculine, an adjective and a noun that both decline: tregur málmur / tregan málm / tregum málmi / tregs málms, plural tregir málmar / trega málma / tregum málmum / tregra málma. lotukerfid's cell abbreviation is Tm.",
  },
  {
    english: 'lanthanide / actinide',
    correct: 'lantaníð / aktiníð',
    banned: [/lanþaníð/i, /aktíníð/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 21): lantaníðar and aktiníðar in the plural, correcting ordabok.md's lanþaníð to t; actinides;aktiníðar already agreed. 1-ar/lotukerfid's unused labels said Lantaníð and Aktíníð, the second with an accent the glossary does not have. Spelling only.",
  },
  {
    english: 'scientific notation',
    correct: 'staðalform',
    banned: [/veldisrithátt/i, /vísindatölustaf/i],
    guidance:
      "Siggi's ruling, 2026-10-02 (decision 33): the book's defined term (Appendix B, 17 hits, and its own significant-figures exercise). 1-ar/dimensional-analysis had coined veldisritháttur in Stig 0 and vísindatölustafir in Level 3, neither in the corpus. Neuter: staðalform / staðalform / staðalformi / staðalforms, so á staðalformi, ritað á staðalformi. The same word means standard state in ch05 and ch16; in a game about numbers that does not arise.",
  },
  {
    english: 'ionic compound',
    correct: 'jónaefni',
    banned: [/jónefn/i, /jónabindingarefn/i],
    guidance:
      'ordabok.md gives ionic compound;jónaefni and the textbook writes jónaefni 140 times against 0 for jónefni. 1-ar/nafnakerfid said jónefni at about 65 sites, including the type labels a student picks from in Level 2, until 2026-11-15 (year-1 audit). Neuter, like efni: jónaefni / jónaefni / jónaefni / jónaefnis, plural dative jónaefnum.',
  },
  {
    english: 'ionic bond',
    correct: 'jónatengi',
    banned: [/jónabinding/i],
    guidance:
      'ordabok.md gives ionic bond;jónatengi; the textbook has jónatengi 21 times and the binding compound never. 1-ar/nafnakerfid said Jónabindingar until 2026-11-15. Neuter, like tengi: the plural is also jónatengi.',
  },
  {
    english: 'covalent bond',
    correct: 'samgilt tengi',
    banned: [/samgild[a-z]* binding/i],
    guidance:
      'ordabok.md gives covalent bond;samgilt tengi; the textbook writes samgilt/samgild tengi 125 times and samgild binding never. 1-ar/nafnakerfid said samgild binding until 2026-11-15. Tengi is neuter, so the adjective moves with it: samgilt tengi, plural samgild tengi, dative samgildum tengjum.',
  },
  {
    english: 'dilution',
    correct: 'þynning',
    banned: [/útþynn/i],
    guidance:
      'ordabok.md gives dilution;þynning, and the textbook (ch. 3, m68703) writes þynning 18 times and the út- compound never. 1-ar/lausnir said both, útþynning 18 times beside þynning 8, until 2026-11-15 (year-1 audit). Feminine either way, so it is a string swap: þynning / þynningu / þynningu / þynningar.',
  },
  {
    english: "Avogadro's number",
    correct: 'tala Avogadros',
    banned: [/Avogadro-?t[aöo]l/i],
    guidance:
      'The textbook writes tala Avogadros (tölu Avogadros 10 times, tala Avogadros 5) and never the Avogadro-tala compound; ordabok.md had no entry until 2026-11-15 (year-1 audit). 1-ar/molmassi, 1-ar/einingakedjan and the games-hub card said Avogadro-tala. Feminine: tala Avogadros / tölu Avogadros / tölu Avogadros / tölu Avogadros. The law keeps the same genitive: lögmál Avogadros.',
  },
  {
    english: 'solute',
    correct: 'leyst efni',
    banned: [/(?<!\p{L})uppleyst(?:u|a)? efni/iu, /(?<!\p{L})uppleyst\p{L}* (?:agn|ögn|eind)/iu],
    guidance:
      'Siggi, 2026-12-29 (site text review): the solute is leyst efni, the textbook’s ruled word, and its particles are leystar eindir. The plain participle stays: efnið er uppleyst í vatni, (aq) þýðir uppleyst í vatni, óuppleyst. Neuter: leyst efni, leysta efnið, leysta efninu, leysta efnisins. 20 places swept in seven games.',
  },
  {
    english: 'mole fraction',
    correct: 'mólhlutfall',
    banned: [/mólbrot/i],
    guidance:
      'Siggi, 2026-12-29: mólhlutfall, the textbook’s ruled word, correcting ordabok.md, which said mólbrot. Neuter: mólhlutfall, mólhlutfalli, mólhlutfalls, def. mólhlutfallið. The ratio of two coefficients in an equation is then hlutfall stuðlanna, so the word means one thing. 3-ar/gas-law-challenge and 2-ar/intermolecular-forces said mólbrot at ten places; 1-ar/lausnir already said mólhlutfall.',
  },
  {
    english: 'osmosis',
    correct: 'himnuflæði / flæðiþrýstingur',
    banned: [/osmós/i],
    guidance:
      'Siggi, 2026-12-29: himnuflæði ("official chemistry glossary"), correcting ordabok.md’s osmósa; the pressure is flæðiþrýstingur, the textbook’s word beside it. Neuter himnuflæði; masculine flæðiþrýstingur, acc. flæðiþrýsting. 2-ar/intermolecular-forces said osmósa and osmósuþrýstingur in its section on solutions.',
  },
  {
    english: 'Born-Haber cycle',
    correct: 'Born-Haber-hringur',
    banned: [/Born-Haber-hringferl/i],
    guidance:
      'Siggi, 2026-12-29: Born-Haber-hringur, the textbook’s ruled word. Masculine: hringurinn, hringinn, hringnum. 2-ar/hess-law said Born-Haber-hringferlið in its two puzzles.',
  },
  {
    english: 'binary acid',
    correct: 'tvígild sýra',
    banned: [/tvíundarsýr/i],
    guidance:
      'Siggi, 2026-12-29: tvígild sýra, the textbook’s ruled word. Both words decline: tvígild sýra, tvígilda sýru, tvígildar sýrur. 1-ar/nafnakerfid said tvíundarsýra at seven places.',
  },
  {
    english: 'colour-change interval',
    correct: 'litskiptabil',
    banned: [/litabreytingasvið/i],
    guidance:
      'Siggi, 2026-12-29: an indicator changes colour over its litskiptabil. Neuter: litskiptabil, litskiptabili, def. litskiptabilið, litskiptabilinu. 3-ar/ph-titration said litabreytingasvið.',
  },
  {
    english: 'phenolphthalein',
    correct: 'fenólþalín',
    banned: [/fenólft/i],
    guidance:
      'Siggi, 2026-12-29: fenólþalín ("official medical glossary, only official reference"), against the textbook’s fenólftalín. Neuter. The class worksheet’s own spelling, with þ and -ein, is quoted once in 3-ar/ph-titration and is not this ban’s business.',
  },
  {
    english: 'electrode',
    correct: 'raftroð',
    banned: [/rafskaut/i],
    guidance:
      'Siggi, 2026-12-29: raftroð everywhere, as ordabok.md has said (electrode;raftroð); a standard electrode potential is staðalraftroðsspenna. Neuter: raftroð, raftroðið, raftroðinu, plural raftroðin, raftroðum, raftroðanna. 2-ar/redox-reactions and 1-ar/lausnir said rafskaut at 13 places.',
  },
  {
    english: 'logarithm',
    correct: 'logri',
    banned: [/l[oó]garitm/i, /náttúruleg\p{L}* logr/iu],
    guidance:
      'Siggi, 2026-12-29: logri. Masculine weak: logri, logra, def. logrinn, logrann. ln is náttúrlegur logri and log is tugalogri, as the textbook writes them (náttúrleg- 7 to 1). 2-ar/kinetics said lógaritmi.',
  },
  {
    english: 'amount of substance',
    correct: 'efnismagn',
    banned: [/(?<!\p{L})efnamagn/iu],
    guidance:
      'Siggi, 2026-12-29: efnismagn, not efnamagn. Neuter. The ban starts at a word boundary, so hvarfefnamagn passes. Nærmynd’s panel heading said Efnamagn in three games.',
  },
  {
    english: 'ammonia',
    correct: 'ammóníak',
    banned: [/ammoníak/i],
    guidance:
      'Siggi, 2026-12-29: ammóníak with both acutes, as every ammóníum- word has. 1-ar/stilla-efnajofnur and 3-ar/thermodynamics-predictor missed the first.',
  },
  {
    english: 'stock solution',
    correct: 'stofnlausn',
    banned: [/birgðalausn/i],
    guidance:
      'Siggi, 2026-12-29: stofnlausn. Feminine. Nothing wrong ships; the row holds the ruling.',
  },
  {
    english: 'dihydrogen phosphate',
    correct: 'dívetnisfosfat / vetnisfosfat',
    banned: [/d[ií]hýdrógen/i, /hýdrógenfosfat/i],
    guidance:
      'Siggi, 2026-12-29: "Dívetnisfosfat. Always use the móno, dí, trí etc, with Icelandic element names." H₂PO₄⁻ is dívetnisfosfat and HPO₄²⁻ vetnisfosfat. Neuter.',
  },
  {
    english: 'gain electrons',
    correct: 'taka við rafeindum',
    banned: [/öðl\p{L}* rafeind/iu],
    guidance:
      'Siggi, 2026-12-29: an atom tekur við rafeindum and lætur frá sér rafeindir; it does not öðlast them. The verb governs the dative: tekur við einni rafeind, tveimur rafeindum.',
  },
  {
    english: 'supercritical fluid',
    correct: 'yfirmarksvökvi',
    banned: [/ofurkr[ií]t/i],
    guidance:
      'Siggi, 2026-12-29: yfirmarksvökvi, beside ordabok.md’s yfirmarkmassi. Masculine weak. Nothing wrong ships.',
  },
  {
    english: 'beaker',
    correct: 'bikarglas',
    banned: [
      /(?<!\p{L})bik(?:arinn|arnum|arsins|urum|urunum|ararnir|arana)(?!\p{L})/iu,
      /Massi bikars/,
      /m\(bikar\)/,
    ],
    guidance:
      'Siggi, 2026-12-29: bikarglas, as ordabok.md and the textbook (193 to 0) have it. Neuter: bikarglas, bikarglasi, bikarglasinu, plural bikarglös, bikarglösum. The ban names the inflected forms and the two bench labels, because bikar alone is an id in several games.',
  },
  {
    english: 'laboratory balance',
    correct: 'vog',
    banned: [/(?<!\p{L})vigt(?:in|ina|inni|arinnar)(?!\p{L})/iu, /Tæki: vigt/],
    guidance:
      'Siggi, 2026-12-29: the instrument is vog (67 uses to 4). Feminine: vog, vogin, vogina, voginni. Things are still sold eftir vigt, and the verb vigta stays.',
  },
  {
    english: 'dilute solution',
    correct: 'þunn lausn',
    banned: [
      /(?<!\p{L})(?:sterkari|daufari|þéttari|jafnsterk\p{L}*) (?:\p{L}+-)?(?:\p{L}*lausn)/iu,
    ],
    guidance:
      'Siggi, 2026-12-29 (the review’s question 19): a solution is þynnri or með hærri styrk, never daufari, sterkari or þéttari; two of equal concentration are með sama styrk. Sterkari is still said of acids, bases, forces and bonds.',
  },
  {
    english: 'particle',
    correct: 'eind',
    banned: [
      /(?<![\p{L}-])(?:gas|efnis)?(?:agnir|agnirnar|agna|agnanna|ögnum|ögnunum|ögnin|ögnina|ögninni)(?!\p{L})(?!:\s*\{)(?<!['"]agnir(?=['"]))/iu,
    ],
    allowedIn: ['apps/games/3-ar/fituefni/'],
    guidance:
      'Siggi, 2026-12-29 (the review’s questions 17, 51, 53, 56 and 65): a particle, and a dot drawn for one, is eind, as ordabok.md says (particle;eind); the textbook writes efniseind. Feminine like ögn, so nothing around it moves: eind, eindin, eindina, eindinni, eindar, plural eindir, eindirnar, einda, eindanna, eindum, eindunum; compounds efniseindir, gaseindir. The bare singular ögn is not banned, since it also means a little (mæld horn eru ögn minni). 3-ar/fituefni is left out: a lipoprotein is an ögn there, which he kept (D7). An id spelled agnir (a quoted word alone, an object key, a part of an element id) passes.',
  },
  {
    english: 'skeletal structure',
    correct: 'grindarmynd',
    banned: [/beinagrindarmynd/i, /línuteikn/i],
    guidance:
      'Siggi, 2026-12-29: the drawing of an organic molecule as lines is grindarmynd. 2-ar/organic-nomenclature, 2-ar/vsepr-geometry and 3-ar/hendni said beinagrindarmynd and línuteikning. Feminine: grindarmynd, grindarmyndin, grindarmyndina, grindarmyndinni, plural grindarmyndir.',
  },
  {
    english: 'combustion analysis',
    correct: 'brunagreining',
    banned: [/brunaefnagreining/i],
    guidance:
      'Siggi, 2026-12-29: brunagreining. Feminine: brunagreining, brunagreiningu, brunagreiningar. No screen said the old word; it stood in three comments of 1-ar/reynsluformulur.',
  },
  {
    english: 'alkane / alkene / alkyne',
    correct: 'alkani / alkeni / alkýni',
    banned: [/(?<!\p{L})(?:halógen)?alk(?:an|en|ýn)(?:s|ið|inu|sins)?(?![\p{L}-])/iu],
    guidance:
      'Siggi, 2026-12-29 (the review’s questions 24 to 27): the family words are alkani, alkeni and alkýni, masculine and weak, as the edited textbook writes them: alkani, um alkana, frá alkana, til alkana; plural alkanar, alkana, alkönum, alkana. So Efnið er alkeni, Úr alkena verður alkani, Greinóttur alkani. The plural forms were right already and stay. A compound’s own name keeps the booklet’s form (própan, bút-2-en, pent-2-ýn).',
  },
  {
    english: 'positively charged',
    correct: 'jákvætt hlaðinn / neikvætt hlaðinn',
    banned: [/(?:plús|mínus)hlað/i, /(?:plús|mínus)hleðsl/i],
    guidance:
      'Siggi, 2026-12-29: jákvætt hlaðinn and neikvætt hlaðinn, not plúshlaðinn and mínushlaðinn; the charge is jákvæð or neikvæð hleðsla. Both words decline with what they describe: jákvætt hlaðið kolefni, neikvætt hlaðin jón, að jákvætt hlaðna endanum, jákvæða hleðslan.',
  },
  {
    english: 'numbering',
    correct: 'númerun',
    banned: [/númering/i],
    guidance:
      'Siggi, 2026-12-29 (the review’s questions 32 to 35): the numbering of a carbon chain is númerun. Feminine: númerun, númerunin, númerunina, númeruninni. 2-ar/organic-nomenclature said númering at 16 places.',
  },
  {
    english: 'worksheet',
    correct: 'vinnuseðill',
    banned: [/verkseð/i],
    guidance:
      'Siggi, 2026-12-29: the paper a lab is done on is vinnuseðill in every game; ten said verkseðill. Masculine: vinnuseðill, vinnuseðil, vinnuseðli, vinnuseðils, def. vinnuseðillinn, vinnuseðilinn, vinnuseðlinum, vinnuseðilsins.',
  },
  {
    english: 'lithium',
    correct: 'liþíum / teknetíum / gallíum',
    banned: [/(?<!\p{L})litíum/iu, /teknetín/i, /gallín/i],
    guidance:
      'Siggi, 2026-12-29 (the review’s question 72): elements carry the names of the official list (visindavefur.is/svar.php?id=89909), which packages/shared/data/periodic-table.ts holds. Three other spellings stood in the games’ text: litíum, teknetín and gallín. Neuter and endingless like natríum: liþíum, liþíums, and in the dative liþíum or liþíumi.',
  },
];

/** Directories whose rendered strings a student can actually meet. */
const SCANNED_ROOTS = [
  'apps/games',
  'apps/landing/src',
  'apps/islenskubraut/src',
  'packages/shared/components',
];

// packages/shared/i18n/__tests__ -> four levels up is the repo root.
const repoRoot = join(__dirname, '..', '..', '..', '..');

function sourceFiles(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') return [];
      return sourceFiles(full);
    }
    // `.html` is scanned as well as `.tsx?`, added 2026-09-19. Each game's
    // index.html carries the browser-tab <title>, and the tsx-only scan had
    // never seen it — which is how `Púfferuppskrift` survived the August
    // stuðpúði sweep in the one string every student's tab shows. Same blind
    // spot as Markdown, which is still not covered.
    return /\.(tsx?|html)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const files = SCANNED_ROOTS.flatMap((root) => sourceFiles(join(repoRoot, root)));

describe('governed Icelandic terminology', () => {
  it('finds source files to scan, so it cannot silently cover nothing', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it.each(GOVERNED_TERMS.map((t) => [t.english, t] as const))(
    '%s is written as the glossary rules',
    (_english, term) => {
      const offences: string[] = [];

      for (const file of files) {
        const relative = file
          .slice(repoRoot.length + 1)
          .split('\\')
          .join('/');
        if (term.allowedIn?.some((folder) => relative.startsWith(folder))) continue;
        const lines = readFileSync(file, 'utf8').split('\n');
        lines.forEach((line, i) => {
          for (const pattern of term.banned) {
            const match = pattern.exec(line);
            if (match) {
              offences.push(
                `${file.slice(repoRoot.length + 1)}:${i + 1} — "${match[0]}" in: ${line.trim().slice(0, 100)}`
              );
              break;
            }
          }
        });
      }

      expect(
        offences,
        `Banned term for "${term.english}". Use ${term.correct}.\n${term.guidance}\n\n` +
          `packages/shared/i18n/ordabok.md governs; see docs/FEBRUARY-DECISIONS-RECOVERED.md.\n\n` +
          offences.join('\n')
      ).toEqual([]);
    }
  );
});

describe('the one lookahead carve-out', () => {
  // A negative lookahead is one of the two ways this file exempts anything (the other is a row's
  // `allowedIn`, probed in `the folders a row leaves out` below), and an
  // exemption that is wider than intended silently stops enforcing a ruling.
  // So each one is probed directly: the thing it exempts, and the things it
  // must still catch.
  const nitric = GOVERNED_TERMS.find((t) => t.english === 'nitric acid')!;
  const hits = (word: string) => nitric.banned.some((b) => b.test(word));

  it('lets the accent-stripped identifier through', () => {
    // 3-ar/syrufastinn's ids transliterate without accents by convention.
    expect(hits('saltpeturssyrlingur')).toBe(false);
    expect(hits('saltpéturssýrlingur')).toBe(false); // the ruled word itself
    expect(hits('saltpéturssýra')).toBe(false);
  });

  it('still catches every misspelling it was written for', () => {
    expect(hits('saltpétursýru')).toBe(true); // one s
    expect(hits('salpeturssýru')).toBe(true); // no t, no accent
    expect(hits('saltpeturssýru')).toBe(true); // no accent
    expect(hits('saltpeturssyra')).toBe(true); // accentless prose, not an id
  });
});

describe('the folders a row leaves out', () => {
  // A folder exemption silently stops enforcing a ruling there, so the whole list is held here: a
  // new one is a decision, and it is written into the row's guidance.
  it('is two rows, each with one folder', () => {
    const exempt = GOVERNED_TERMS.filter((t) => t.allowedIn).map((t) => [t.english, t.allowedIn]);
    expect(exempt).toEqual([
      ['hydrosulfuric acid', ['apps/games/1-ar/nafnakerfid/']],
      ['particle', ['apps/games/3-ar/fituefni/']],
    ]);
  });

  it('names its folder in the guidance', () => {
    for (const term of GOVERNED_TERMS.filter((t) => t.allowedIn)) {
      for (const folder of term.allowedIn!) {
        expect(term.guidance, term.english).toContain(folder.split('/').slice(2, 4).join('/'));
      }
    }
  });
});

describe('the letter-lookaround bans', () => {
  // These rows cannot use \b, which is ASCII-only in JavaScript and never fires
  // beside æ, ö or ð, so they key on \p{L} instead. A lookaround that is wider
  // than intended stops enforcing silently, so each is probed from both sides.
  const row = (english: string) => GOVERNED_TERMS.find((t) => t.english === english)!;
  const hits = (english: string, text: string) => row(english).banned.some((b) => b.test(text));

  it('lone pair: catches the earlier words for it before a pair, and nothing else', () => {
    for (const wrong of [
      'einstæð pör',
      'einstætt par',
      'Einstæðu pari',
      'einstæðum rafeindapörum',
      'EINSTÆÐ PÖR',
      'stakt par',
      'stök rafeindapör',
      'stöku pari',
      'stakra para',
      'óbundin rafeindapör',
      'óbundið rafeindapar',
      'einmana rafeindapar',
    ]) {
      expect(hits('lone pair', wrong), wrong).toBe(true);
    }
    for (const right of [
      'ótengt par',
      'ótengd rafeindapör',
      'ótengdu pari',
      'ótengdra para',
      'einstæð móðir',
      'einstakt tækifæri',
      'vetnisatóm sem er bundið við N og rafeindapar',
    ]) {
      expect(hits('lone pair', right), right).toBe(false);
    }
  });

  it('shell: electrons are á a shell, and a subshell stays í one', () => {
    for (const wrong of [
      'rafeindir í ysta hvolfi',
      'Rafeindirnar í gildishvolfinu',
      'rafeindapara í gildishvolfi',
    ]) {
      expect(hits('shell', wrong), wrong).toBe(true);
    }
    for (const right of [
      'rafeindir á ysta hvolfi',
      'Undirhvolfið 3d er ekki í ysta hvolfinu',
      'vantar aðeins eina rafeind í fullt ysta hvolf',
      's- og p-svigrúmin í hvolfinu',
    ]) {
      expect(hits('shell', right), right).toBe(false);
    }
  });

  it('conjugate: samoka does not decline, and the word itself passes', () => {
    for (const wrong of ['samoki basinn', 'Samokur basi', 'samokinn']) {
      expect(hits('conjugate acid / conjugate base', wrong), wrong).toBe(true);
    }
    for (const right of ['samoka basinn', 'Samoka par:', 'samoka sýru', 'samoka basa.']) {
      expect(hits('conjugate acid / conjugate base', right), right).toBe(false);
    }
  });

  it('balance: the verb in any person, but never the noun jafna or jafnast út', () => {
    for (const wrong of [
      'Nú jöfnum við efnajöfnur',
      'Jafna einfaldar efnajöfnur',
      'hann jafnar efnajöfnuna',
      'þau jöfnuðu jöfnuna',
    ]) {
      expect(hits('balanced equation', wrong), wrong).toBe(true);
    }
    for (const right of [
      'Stilltu jöfnuna',
      'Athuga jöfnuna',
      'stuðlarnir í jöfnunni',
      'tvískautsvægin jafnast út',
      'draga í jafnar áttir',
      'Henderson-Hasselbalch jöfnuna',
      // The noun, then a conjunction: an equation and the equations beside it.
      'þessi jafna og efnajöfnurnar á undan',
    ]) {
      expect(hits('balanced equation', right), right).toBe(false);
    }
  });

  it('particle: the plural and definite forms of ögn, not the word for a little, not an id', () => {
    for (const wrong of [
      'Hraðari agnir rekast oftar',
      'Agnirnar eru jafnmargar',
      'fjöldi agna',
      'hraði agnanna',
      '32 af 32 ögnum',
      'ögnin sem var að breytast',
      'Gasagnir hreyfast stöðugt',
      'Hvaða efnisagnir eru í henni?',
      "summary: 'Agnir í hvoru glasi'",
    ]) {
      expect(hits('particle', wrong), wrong).toBe(true);
    }
    for (const right of [
      'Hraðari eindir rekast oftar',
      'mæld horn eru ögn minni',
      'Rafeind hegðar sér eins og agnarsmár segull',
      "id: 'agnir',",
      '  agnir: {',
      '<h2 id="lausnir-agnir" className={HEADING}>',
      "id: 'val-agnir',",
      'sögnum og gögnum',
    ]) {
      expect(hits('particle', right), right).toBe(false);
    }
  });

  it('alkane: the family word in the singular, not a plural and not a compound’s name', () => {
    for (const wrong of [
      'Efnið er alkan.',
      'Alken + HX',
      'Alken og alkýn eru ómettuð',
      'kolefnisgrind alkans',
      'Halógenalkan',
    ]) {
      expect(hits('alkane / alkene / alkyne', wrong), wrong).toBe(true);
    }
    for (const right of [
      'Efnið er alkani.',
      'Úr alkena verður alkani.',
      'Alkanar, alkenar og alkýnar',
      'fyrir alkana, alkena og alkýna',
      'Halógenalkani',
      'alkane, alkene and alkyne',
    ]) {
      expect(hits('alkane / alkene / alkyne', right), right).toBe(false);
    }
  });

  it('lithium: the official spellings', () => {
    for (const wrong of ['Litíum', 'litíumklóríð', 'teknetín-99m', 'Vetni úr gallíni']) {
      expect(hits('lithium', wrong), wrong).toBe(true);
    }
    for (const right of ['Liþíum', 'liþíumklóríð', 'teknetíum-99m', 'gallíum', 'kalíum']) {
      expect(hits('lithium', right), right).toBe(false);
    }
  });

  it('solute: uppleyst before efni or a particle, never the plain participle', () => {
    for (const wrong of [
      'uppleyst efni',
      'Uppleysta efnið',
      'fjölda uppleystra agna',
      'uppleystum eindum',
    ]) {
      expect(hits('solute', wrong), wrong).toBe(true);
    }
    for (const right of [
      'leyst efni',
      'óuppleyst efni',
      'uppleyst í vatni',
      'allt helst uppleyst',
      'fjölda leystra einda',
    ]) {
      expect(hits('solute', right), right).toBe(false);
    }
  });

  it('amount of substance: efnamagn at a word start only', () => {
    expect(hits('amount of substance', 'Efnamagn í bikarglasinu')).toBe(true);
    for (const right of ['Efnismagn í bikarglasinu', 'hvarfefnamagn']) {
      expect(hits('amount of substance', right), right).toBe(false);
    }
  });

  it('beaker: the inflected bikar and the two bench labels, never bikarglas or an id', () => {
    for (const wrong of ['í bikarnum', 'Í bikurunum eru', 'Massi bikars (g)', 'm(bikar)']) {
      expect(hits('beaker', wrong), wrong).toBe(true);
    }
    for (const right of [
      'í bikarglasinu',
      "key: 'bikar'",
      'bikar: BEAKER',
      'bikarbónat',
      'Massi bikarglass (g)',
    ]) {
      expect(hits('beaker', right), right).toBe(false);
    }
  });

  it('laboratory balance: the instrument, never the idiom or the verb', () => {
    for (const wrong of ['á vigtinni', 'Tæki: vigt, mæliflöskur']) {
      expect(hits('laboratory balance', wrong), wrong).toBe(true);
    }
    for (const right of ['seldar eftir vigt', 'Vigta', 'á voginni', 'vigtagreining']) {
      expect(hits('laboratory balance', right), right).toBe(false);
    }
  });

  it('dilute solution: sterkari and its kin before a solution, never of an acid or a colour', () => {
    for (const wrong of [
      'Sterkari saltlausn',
      'býr til sterkari lausn',
      'af jafnsterkri NaCl-lausn',
      'daufari lausn',
    ]) {
      expect(hits('dilute solution', wrong), wrong).toBe(true);
    }
    for (const right of [
      'sterkari sýra',
      'þynnri lausn',
      'lausn með hærri styrk',
      'Liturinn er sterkari',
    ]) {
      expect(hits('dilute solution', right), right).toBe(false);
    }
  });

  it('nonmetal: ómálm- at a word start, not inside another word', () => {
    for (const wrong of ['Ómálmar', 'ómálmur', 'málmleysingur']) {
      expect(hits('nonmetal', wrong), wrong).toBe(true);
    }
    for (const right of ['málmleysingi', 'Málmleysingjar', 'hálfmálmur', 'hliðarmálmur']) {
      expect(hits('nonmetal', right), right).toBe(false);
    }
  });

  it('mole: Icelandic lines only, and not a comment that quotes one', () => {
    for (const wrong of [
      "context: 'Stuðpúðageta: getur hlutleyst ±0,02 mol HCl eða NaOH',",
      'ΔG° við {temperature} K (kJ/mol):',
      "'mol·L / L → mol (L styttist út)',",
    ]) {
      expect(hits('mole', wrong), wrong).toBe(true);
    }
    for (const right of [
      "contextEn: 'Buffer capacity: can neutralize ±0.02 mol HCl or NaOH',",
      "contextPl: 'Pojemność buforowa: może zobojętnić ±0,02 mol HCl lub NaOH',",
      '  // The "með hvata" slider stops 5 kJ/mol below the uncatalysed Ea',
      '   * Demant → Grafít has ΔG° = −2,9 kJ/mol at 298 K',
      "context: 'Stuðpúðageta: getur hlutleyst ±0,02 mól HCl eða NaOH',",
      '{reactants.map((mol, i) => (',
    ]) {
      expect(hits('mole', right), right).toBe(false);
    }
  });

  it('buffer: the accentless spelling as well as the accented one', () => {
    expect(hits('buffer', 'blóðpufferkerfi')).toBe(true);
    expect(hits('buffer', 'Púffer')).toBe(true);
    expect(hits('buffer', 'stuðpúði')).toBe(false);
  });

  it('ammonium buffer: the compound without the -m, in any case, and never with it', () => {
    for (const wrong of ['Ammóníustuðpúði', 'ammóníustuðpúða', 'ammoniustuðpúðar']) {
      expect(hits('buffer / ammonium buffer', wrong), wrong).toBe(true);
    }
    for (const right of ['Ammóníumstuðpúði', 'ammóníumstuðpúða', 'ammóníumklóríð', 'stuðpúði']) {
      expect(hits('buffer / ammonium buffer', right), right).toBe(false);
    }
  });

  it("atom: frumeind in any case and at the end of a compound, never the glossary's compounds", () => {
    for (const wrong of ['frumeind', 'Frumeindir', 'fjöldi frumeinda', 'vetnisfrumeindir']) {
      expect(hits('atom', wrong), wrong).toBe(true);
    }
    for (const right of ['atóm', 'vetnisatóm', 'frumeindasvigrúm', 'frumefni']) {
      expect(hits('atom', right), right).toBe(false);
    }
  });

  it("bond energy: the book's tengisorka and tengiorka, never tengjaorka", () => {
    for (const wrong of ['tengisorka', 'Tengisorku', 'tengiorka']) {
      expect(hits('bond energy', wrong), wrong).toBe(true);
    }
    for (const right of ['tengjaorka', 'tengjaorku', 'tengigráða']) {
      expect(hits('bond energy', right), right).toBe(false);
    }
  });

  it("oxidizing agent: the -efni forms in any case, never andoxunarefni or the book's words", () => {
    for (const wrong of ['Oxunarefni', 'oxunarefnið', 'Afoxunarefni', 'afoxunarefnis']) {
      expect(hits('oxidizing agent / reducing agent', wrong), wrong).toBe(true);
    }
    for (const right of ['andoxunarefni', 'oxarinn', 'afoxari', 'oxunartala']) {
      expect(hits('oxidizing agent / reducing agent', right), right).toBe(false);
    }
  });
});

describe('the ruling this test enforces', () => {
  const ordabok = readFileSync(join(repoRoot, 'packages/shared/i18n/ordabok.md'), 'utf8');

  it.each(GOVERNED_TERMS.map((t) => [t.english, t] as const))(
    'ordabok.md still rules on %s',
    (english, term) => {
      // If a headword is renamed or dropped from the glossary, this test's
      // authority disappears with it — fail here rather than keep enforcing a
      // ruling that no longer exists.
      const headword = english.split(' / ')[0];
      expect(ordabok, `no "${headword};" entry in ordabok.md`).toMatch(
        new RegExp(`^${headword};`, 'm')
      );
      const primary = term.correct.split(' / ')[0];
      expect(ordabok, `ordabok.md no longer gives ${primary}`).toContain(primary);
    }
  );
});
