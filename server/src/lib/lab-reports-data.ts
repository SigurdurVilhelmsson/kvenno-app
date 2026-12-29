// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/lab-reports/
// Regenerate: pnpm lab-reports:build
//
// Edit the YAML, not this file. CI fails if this file drifts from it.

/** Who judges a criterion: the tool reads the report for it, or it is the teacher's alone. */
export type JudgedBy = 'tool' | 'teacher';

/** One statement that is met, partly met or missing in a report. It carries no points. */
export interface Criterion {
  /** `kafli/atridi`, or `kafli/atridi/lidur` for one of a lab's own entries under a rule. */
  id: string;
  chapter: string;
  text: string;
  /** A clarification that students may read too. */
  note?: string;
  judgedBy: JudgedBy;
  /** Judged for the student's sake only: no row of the marking sheet rests on it. */
  feedbackOnly: boolean;
  /** The rule of the standard that one of a lab's own entries belongs under. */
  rule?: { id: string; text: string; note?: string };
  /** The lab's list that the report is compared with, such as its tools and chemicals. */
  reference?: string[];
  source: 'standard' | 'lab';
}

export interface ReportChapter {
  id: string;
  title: string;
  items: Criterion[];
}

/** One of the three things a student hands in, and the chapters it holds. */
export interface HandIn {
  id: string;
  title: string;
  chapters: string[];
}

export interface MarkLevel {
  title: string;
  points: number;
  /** The share of the row's criteria this level needs. Left out: anything above none. */
  threshold?: number;
}

/** One row of the school's marking sheet. The teacher picks one of its levels. */
export interface MarkRow {
  id: string;
  title: string;
  /** The hand-in the row is set at, or null for a row only the teacher can set. */
  handIn: string | null;
  teacherOnly: boolean;
  /** The earlier hand-in whose unmet criteria this row is about. */
  comparedWith?: string;
  levels: MarkLevel[];
}

export interface Lab {
  id: string;
  year: number;
  course: string;
  /** The lab's number in its course, as on the worksheet. */
  number: number;
  title: string;
  /** The worksheet's name, which a report cites under Framkvæmd. */
  worksheet: string;
  chapters: ReportChapter[];
  /** For each row of the marking sheet, the ids of the criteria it rests on in this lab. */
  rows: { id: string; items: string[] }[];
  /** Reference for the teacher and the model. It never reaches a student. */
  teacherReference: string[];
}

export const HAND_INS: HandIn[] = [
  {
    id: 'drog-fraedikafla',
    title: 'Drög að fræðikafla',
    chapters: ['fraedikafli'],
  },
  {
    id: 'drog-nidurstodukafla',
    title: 'Drög að niðurstöðukafla',
    chapters: ['nidurstodur'],
  },
  {
    id: 'lokaskyrsla',
    title: 'Lokaskýrsla',
    chapters: [
      'uppsetning',
      'tilgangur',
      'fraedikafli',
      'taeki-og-efni',
      'framkvaemd',
      'nidurstodur',
      'lokaord',
      'heild',
    ],
  },
];

export const MARK_ROWS: MarkRow[] = [
  {
    id: 'skila-fraedikafla',
    title: 'Skila fræðikafla',
    handIn: 'drog-fraedikafla',
    teacherOnly: false,
    levels: [
      {
        title: 'Ekki',
        points: 0,
      },
      {
        title: 'Lítið',
        points: 5,
      },
      {
        title: 'Töluvert',
        points: 10,
        threshold: 0.5,
      },
      {
        title: 'Fullnægjandi',
        points: 15,
        threshold: 1,
      },
    ],
  },
  {
    id: 'skila-nidurstodukafla',
    title: 'Skila niðurstöðukafla',
    handIn: 'drog-nidurstodukafla',
    teacherOnly: false,
    levels: [
      {
        title: 'Ekki',
        points: 0,
      },
      {
        title: 'Lítið',
        points: 5,
      },
      {
        title: 'Töluvert',
        points: 10,
        threshold: 0.5,
      },
      {
        title: 'Fullnægjandi',
        points: 15,
        threshold: 1,
      },
    ],
  },
  {
    id: 'skila-lokaskyrslu',
    title: 'Skila lokaskýrslu',
    handIn: null,
    teacherOnly: true,
    levels: [
      {
        title: 'Ekki',
        points: 0,
      },
      {
        title: 'Turnitin',
        points: 10,
      },
    ],
  },
  {
    id: 'lagfaera-fraedikafla',
    title: 'Lagfæra fræðikafla ef þarf eftir endurgjöf',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    comparedWith: 'drog-fraedikafla',
    levels: [
      {
        title: 'Ekkert',
        points: 0,
      },
      {
        title: 'Lítið',
        points: 3,
      },
      {
        title: 'Töluvert',
        points: 7,
        threshold: 0.5,
      },
      {
        title: 'Fullnægjandi',
        points: 10,
        threshold: 1,
      },
    ],
  },
  {
    id: 'lagfaera-nidurstodukafla',
    title: 'Lagfæra niðurstöðukafla ef þarf eftir endurgjöf',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    comparedWith: 'drog-nidurstodukafla',
    levels: [
      {
        title: 'Ekkert',
        points: 0,
      },
      {
        title: 'Lítið',
        points: 3,
      },
      {
        title: 'Töluvert',
        points: 7,
        threshold: 0.5,
      },
      {
        title: 'Fullnægjandi',
        points: 10,
        threshold: 1,
      },
    ],
  },
  {
    id: 'uppsetning',
    title: 'Uppsetning með upplýsingum framkvæmd, heiti og samstarfsfélaga',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Ekkert',
        points: 0,
      },
      {
        title: 'Að hluta',
        points: 5,
      },
      {
        title: 'Fullnægjandi',
        points: 10,
        threshold: 1,
      },
    ],
  },
  {
    id: 'tilgangur',
    title: 'Tilgangur',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Vantar',
        points: 0,
      },
      {
        title: 'Eitthvað',
        points: 2,
      },
      {
        title: 'Fullnægjandi',
        points: 4,
        threshold: 1,
      },
    ],
  },
  {
    id: 'taeki-og-efni',
    title: 'Tæki og efni',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Vantar',
        points: 0,
      },
      {
        title: 'Til staðar',
        points: 2,
      },
    ],
  },
  {
    id: 'framkvaemd',
    title: 'Framkvæmd',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Vantar',
        points: 0,
      },
      {
        title: 'Ófullnægjandi',
        points: 3,
      },
      {
        title: 'Vitnað í vinnuseðil',
        points: 6,
        threshold: 1,
      },
    ],
  },
  {
    id: 'lokaord',
    title: 'Lokaorð',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Vantar',
        points: 0,
      },
      {
        title: 'Lítið',
        points: 3,
      },
      {
        title: 'Töluvert',
        points: 5,
        threshold: 0.5,
      },
      {
        title: 'Fullnægjandi',
        points: 8,
        threshold: 1,
      },
    ],
  },
  {
    id: 'undirskrift',
    title: 'Undirskrift höfundar',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Nei',
        points: 0,
      },
      {
        title: 'Já',
        points: 2,
        threshold: 1,
      },
    ],
  },
  {
    id: 'samraemi',
    title: 'Greinilega samræmi milli kafla í skýrslunni, hefur verið lesin yfir í heild',
    handIn: 'lokaskyrsla',
    teacherOnly: false,
    levels: [
      {
        title: 'Nei',
        points: 0,
      },
      {
        title: 'Eitthvað',
        points: 4,
      },
      {
        title: 'Vel',
        points: 8,
        threshold: 1,
      },
    ],
  },
];

export const LABS: Lab[] = [
  {
    id: 'orka',
    year: 2,
    course: 'EFNA2EH05',
    number: 1,
    title: 'Orka í efnahvörfum',
    worksheet: 'Tilraun 1, Orka í efnahvörfum (ΔH)',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            source: 'standard',
          },
          {
            id: 'uppsetning/dagsetning',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/heiti',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/hofundur',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            source: 'standard',
          },
          {
            id: 'tilgangur/laerdomur',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/hugtok/orkubreyting-i-efnahvorfum-og-hvarfvarmi-dh',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'orkubreyting í efnahvörfum og hvarfvarmi (ΔH)',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/innvermin-og-utvermin-efnahvorf-og-formerki-dh',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'innvermin og útvermin efnahvörf og formerki ΔH',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/molarleysnivarmi',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'mólarleysnivarmi',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/varmi-q-og-edlisvarmi',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'varmi (q) og eðlisvarmi',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/q-cs-m-dt',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'q = Cs · m · ΔT',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/q-heild-q-lausn-q-gler',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'q(heild) = q(lausn) + q(gler)',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/dh-hvarf-dh-f-myndefna-dh-f-hvarfefna',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'ΔH(hvarf) = ΔH°f(myndefna) − ΔH°f(hvarfefna)',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            source: 'standard',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            chapter: 'taeki-og-efni',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            reference: [
              '250 mL bikarglas',
              'mæliglas',
              'vog',
              'hitamælir',
              'afjónað vatn',
              'NaOH(s)',
              'NH₄NO₃(s)',
              'handhitapoki',
            ],
            source: 'standard',
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/gangur',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/fravik',
            chapter: 'framkvaemd',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/tafla-vinnusedilsins-er-fyllt-ut-fyrir-naoh-og-nh4no3-massi',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Tafla vinnuseðilsins er fyllt út fyrir NaOH og NH₄NO₃: massi bikars, massi vatns, massi salts, massi lausnar, upphafshiti, lokahiti og ΔT.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-naoh',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'q(lausn), q(gler) og q(heild) fyrir NaOH.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-nh4no3',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'q(lausn), q(gler) og q(heild) fyrir NH₄NO₃.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/maeldur-molarleysnivarmi-naoh-i-kj-mol',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Mældur mólarleysnivarmi NaOH í kJ/mól.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/maeldur-molarleysnivarmi-nh4no3-i-kj-mol',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Mældur mólarleysnivarmi NH₄NO₃ í kJ/mól.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/munurinn-a-maeldu-og-vidurkenndu-gildi-i-prosentum-fyrir',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Munurinn á mældu og viðurkenndu gildi í prósentum, fyrir bæði söltin.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/dh-fyrir-efnahvarfid-i-handhitapokanum-reiknad-ur-dh-f',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'ΔH fyrir efnahvarfið í handhitapokanum, reiknað úr ΔH°f.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/efnahvarfid-sem-gefur-varmann-i-handhitapokanum-er-sett-fram',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Efnahvarfið sem gefur varmann í handhitapokanum er sett fram með stilltri efnajöfnu.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/innihaldsefni-handhitapokans-eru-talin-upp-og-mogulegt',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Innihaldsefni handhitapokans eru talin upp og mögulegt hlutverk hvers þeirra skýrt.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Helstu niðurstöður eru dregnar saman.',
            source: 'standard',
          },
          {
            id: 'lokaord/skekkjur',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            source: 'standard',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Niðurstöðurnar eru tengdar við fræðilega hlutann og sagt hvort þær passa við það sem búast mátti við.',
            source: 'standard',
          },
          {
            id: 'lokaord/sagt-er-hvort-leysing-hvors-salts-er-innvermin-eda-utvermin',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Sagt er hvort leysing hvors salts er innvermin eða útvermin, með vísun í mælda hitabreytingu.',
            source: 'lab',
          },
          {
            id: 'lokaord/skyrt-er-af-hverju-munurinn-a-maeldu-og-vidurkenndu-gildi',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrt er af hverju munurinn á mældu og viðurkenndu gildi gæti stafað.',
            source: 'lab',
          },
          {
            id: 'lokaord/raett-er-um-handhitapokann-efnahvarfid-i-honum-og-dh-thess',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rætt er um handhitapokann, efnahvarfið í honum og ΔH þess.',
            source: 'lab',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            source: 'standard',
          },
          {
            id: 'heild/samraemi',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            source: 'standard',
          },
          {
            id: 'heild/yfirlestur',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            source: 'standard',
          },
          {
            id: 'heild/persona',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            source: 'standard',
          },
          {
            id: 'heild/eigin-ord',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            source: 'standard',
          },
          {
            id: 'heild/heimildir',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            source: 'standard',
          },
          {
            id: 'heild/skilningur',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            source: 'standard',
          },
        ],
      },
    ],
    rows: [
      {
        id: 'skila-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/orkubreyting-i-efnahvorfum-og-hvarfvarmi-dh',
          'fraedikafli/hugtok/innvermin-og-utvermin-efnahvorf-og-formerki-dh',
          'fraedikafli/hugtok/molarleysnivarmi',
          'fraedikafli/hugtok/varmi-q-og-edlisvarmi',
          'fraedikafli/jofnur/q-cs-m-dt',
          'fraedikafli/jofnur/q-heild-q-lausn-q-gler',
          'fraedikafli/jofnur/dh-hvarf-dh-f-myndefna-dh-f-hvarfefna',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'skila-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/tafla-vinnusedilsins-er-fyllt-ut-fyrir-naoh-og-nh4no3-massi',
          'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-naoh',
          'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-nh4no3',
          'nidurstodur/utreikningar/maeldur-molarleysnivarmi-naoh-i-kj-mol',
          'nidurstodur/utreikningar/maeldur-molarleysnivarmi-nh4no3-i-kj-mol',
          'nidurstodur/utreikningar/munurinn-a-maeldu-og-vidurkenndu-gildi-i-prosentum-fyrir',
          'nidurstodur/utreikningar/dh-fyrir-efnahvarfid-i-handhitapokanum-reiknad-ur-dh-f',
          'nidurstodur/spurningar/efnahvarfid-sem-gefur-varmann-i-handhitapokanum-er-sett-fram',
          'nidurstodur/spurningar/innihaldsefni-handhitapokans-eru-talin-upp-og-mogulegt',
        ],
      },
      {
        id: 'skila-lokaskyrslu',
        items: [],
      },
      {
        id: 'lagfaera-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/orkubreyting-i-efnahvorfum-og-hvarfvarmi-dh',
          'fraedikafli/hugtok/innvermin-og-utvermin-efnahvorf-og-formerki-dh',
          'fraedikafli/hugtok/molarleysnivarmi',
          'fraedikafli/hugtok/varmi-q-og-edlisvarmi',
          'fraedikafli/jofnur/q-cs-m-dt',
          'fraedikafli/jofnur/q-heild-q-lausn-q-gler',
          'fraedikafli/jofnur/dh-hvarf-dh-f-myndefna-dh-f-hvarfefna',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'lagfaera-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/tafla-vinnusedilsins-er-fyllt-ut-fyrir-naoh-og-nh4no3-massi',
          'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-naoh',
          'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-nh4no3',
          'nidurstodur/utreikningar/maeldur-molarleysnivarmi-naoh-i-kj-mol',
          'nidurstodur/utreikningar/maeldur-molarleysnivarmi-nh4no3-i-kj-mol',
          'nidurstodur/utreikningar/munurinn-a-maeldu-og-vidurkenndu-gildi-i-prosentum-fyrir',
          'nidurstodur/utreikningar/dh-fyrir-efnahvarfid-i-handhitapokanum-reiknad-ur-dh-f',
          'nidurstodur/spurningar/efnahvarfid-sem-gefur-varmann-i-handhitapokanum-er-sett-fram',
          'nidurstodur/spurningar/innihaldsefni-handhitapokans-eru-talin-upp-og-mogulegt',
        ],
      },
      {
        id: 'uppsetning',
        items: [
          'uppsetning/kaflaskipting',
          'uppsetning/dagsetning',
          'uppsetning/heiti',
          'uppsetning/hofundur',
        ],
      },
      {
        id: 'tilgangur',
        items: ['tilgangur/markmid', 'tilgangur/laerdomur'],
      },
      {
        id: 'taeki-og-efni',
        items: ['taeki-og-efni/listi'],
      },
      {
        id: 'framkvaemd',
        items: ['framkvaemd/vinnusedill'],
      },
      {
        id: 'lokaord',
        items: [
          'lokaord/samantekt',
          'lokaord/skekkjur',
          'lokaord/tenging-vid-fraedi',
          'lokaord/sagt-er-hvort-leysing-hvors-salts-er-innvermin-eda-utvermin',
          'lokaord/skyrt-er-af-hverju-munurinn-a-maeldu-og-vidurkenndu-gildi',
          'lokaord/raett-er-um-handhitapokann-efnahvarfid-i-honum-og-dh-thess',
        ],
      },
      {
        id: 'undirskrift',
        items: ['heild/undirskrift'],
      },
      {
        id: 'samraemi',
        items: ['heild/samraemi', 'heild/yfirlestur'],
      },
    ],
    teacherReference: [
      'Viðurkenndur mólarleysnivarmi er −44,27 kJ/mól fyrir NaOH og +25,69 kJ/mól fyrir NH₄NO₃.',
      'Leysing NaOH er útvermin, svo hitinn hækkar. Leysing NH₄NO₃ er innvermin, svo hitinn lækkar.',
      'Massi lausnar er massi vatnsins og saltsins saman. Algeng villa er að nota massa vatnsins eins í q(lausn).',
      'Í q(gler) stendur massi tóma bikarglassins og Cs glers, 0,84 J/(g·°C). Cs vatns er 4,18 J/(g·°C).',
      'Mólarleysnivarminn er −q(heild) deilt með mólfjölda saltsins. Mólmassi NaOH er 40,00 g/mól og NH₄NO₃ 80,04 g/mól.',
      'Í handhitapokanum oxast járn: 4Fe(s) + 3O₂(g) → 2Fe₂O₃(s). ΔH°f fyrir Fe₂O₃(s) er −822,16 kJ/mól í viðauka C hjá Brown, sem vinnuseðillinn vísar í, og −824,2 kJ/mól í íslensku bókinni. ΔH hvarfsins er því −1644,3 kJ eða −1648,4 kJ, og hvort tveggja er rétt.',
    ],
  },
  {
    id: 'jafnvaegi',
    year: 3,
    course: 'EFNA3JL05',
    number: 2,
    title: 'Jafnvægi í efnahvörfum',
    worksheet: 'Jafnvægi í efnahvörfum, sýnitilraun',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            source: 'standard',
          },
          {
            id: 'uppsetning/dagsetning',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/heiti',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/hofundur',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            source: 'standard',
          },
          {
            id: 'tilgangur/laerdomur',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/hugtok/efnajafnvaegi-og-hvad-thad-thydir-ad-efnahvarf-se-i',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'efnajafnvægi og hvað það þýðir að efnahvarf sé í jafnvægi',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/regla-le-chatelier',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'regla Le Chatelier',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/ahrif-styrkbreytinga-a-jafnvaegisstodu',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'áhrif styrkbreytinga á jafnvægisstöðu',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/ahrif-hitabreytinga-a-jafnvaegisstodu-i-innvermnu-og',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'áhrif hitabreytinga á jafnvægisstöðu í innvermnu og útvermnu hvarfi',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/molstyrkur-lausna',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'mólstyrkur lausna',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/fe3-aq-scn-aq-fescn2-aq',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/m-n-v',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'M = n / V',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            source: 'standard',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            chapter: 'taeki-og-efni',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            reference: [
              'KSCN(s)',
              '0,002 M KSCN-lausn',
              '0,2 M Fe(NO₃)₃-lausn',
              '0,1 M AgNO₃-lausn',
              '2 bikarglös',
              '6 tilraunaglös',
              'glasastandur',
              'dropateljarar',
            ],
            source: 'standard',
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/gangur',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/fravik',
            chapter: 'framkvaemd',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/litur-kscn-lausnarinnar-og-jarnnitratlausnarinnar-og',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Litur KSCN-lausnarinnar og járnnítratlausnarinnar og jónirnar í hvorri þeirra.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/maelingar/litabreytingin-i-hverju-tilraunaglasanna-2-til-5-midad-vid',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Litabreytingin í hverju tilraunaglasanna 2 til 5, miðað við viðmiðunarglasið.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/maelingar/thad-sem-sest-thegar-agno3-lausn-er-baett-i-kscn-lausnina',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Það sem sést þegar AgNO₃-lausn er bætt í KSCN-lausnina.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/massi-kscn-i-100-ml-af-0-002-m-lausn',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Massi KSCN í 100 mL af 0,002 M lausn.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/massi-fe-no3-3-i-100-ml-af-0-2-m-lausn-med-kristalvatninu',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Massi Fe(NO₃)₃ í 100 mL af 0,2 M lausn, með kristalvatninu.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/massi-agno3-i-100-ml-af-0-1-m-lausn',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Massi AgNO₃ í 100 mL af 0,1 M lausn.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/efnahvarfid-sem-verdur-thegar-lausnunum-er-blandad-saman-og',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Efnahvarfið sem verður þegar lausnunum er blandað saman, og skýring á því að liturinn breytist.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/glas-2-fast-kscn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Glas 2, fast KSCN: í hvaða átt hvarfið gengur og hvers vegna.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/glas-3-fe-no3-3-lausn-i-hvada-att-hvarfid-gengur-og-hvers',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Glas 3, Fe(NO₃)₃-lausn: í hvaða átt hvarfið gengur og hvers vegna.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/efnajafna-sem-synir-hvad-gerist-thegar-agno3-lausn-er-baett',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Efnajafna sem sýnir hvað gerist þegar AgNO₃-lausn er bætt í KSCN-lausnina.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/glas-4-agno3-lausn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Glas 4, AgNO₃-lausn: í hvaða átt hvarfið gengur og hvers vegna.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/glas-5-heitt-vatn-i-hvada-att-hvarfid-gengur-og-hvort-thad',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Glas 5, heitt vatn: í hvaða átt hvarfið gengur og hvort það er innvermið eða útvermið.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Helstu niðurstöður eru dregnar saman.',
            source: 'standard',
          },
          {
            id: 'lokaord/skekkjur',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            source: 'standard',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Niðurstöðurnar eru tengdar við fræðilega hlutann og sagt hvort þær passa við það sem búast mátti við.',
            source: 'standard',
          },
          {
            id: 'lokaord/thad-sem-sast-i-glosunum-er-borid-saman-vid-thad-sem-regla',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Það sem sást í glösunum er borið saman við það sem regla Le Chatelier segir fyrir um.',
            source: 'lab',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            source: 'standard',
          },
          {
            id: 'heild/samraemi',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            source: 'standard',
          },
          {
            id: 'heild/yfirlestur',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            source: 'standard',
          },
          {
            id: 'heild/persona',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            source: 'standard',
          },
          {
            id: 'heild/eigin-ord',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            source: 'standard',
          },
          {
            id: 'heild/heimildir',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            source: 'standard',
          },
          {
            id: 'heild/skilningur',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            source: 'standard',
          },
        ],
      },
    ],
    rows: [
      {
        id: 'skila-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/efnajafnvaegi-og-hvad-thad-thydir-ad-efnahvarf-se-i',
          'fraedikafli/hugtok/regla-le-chatelier',
          'fraedikafli/hugtok/ahrif-styrkbreytinga-a-jafnvaegisstodu',
          'fraedikafli/hugtok/ahrif-hitabreytinga-a-jafnvaegisstodu-i-innvermnu-og',
          'fraedikafli/hugtok/molstyrkur-lausna',
          'fraedikafli/jofnur/fe3-aq-scn-aq-fescn2-aq',
          'fraedikafli/jofnur/m-n-v',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'skila-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/litur-kscn-lausnarinnar-og-jarnnitratlausnarinnar-og',
          'nidurstodur/maelingar/litabreytingin-i-hverju-tilraunaglasanna-2-til-5-midad-vid',
          'nidurstodur/maelingar/thad-sem-sest-thegar-agno3-lausn-er-baett-i-kscn-lausnina',
          'nidurstodur/utreikningar/massi-kscn-i-100-ml-af-0-002-m-lausn',
          'nidurstodur/utreikningar/massi-fe-no3-3-i-100-ml-af-0-2-m-lausn-med-kristalvatninu',
          'nidurstodur/utreikningar/massi-agno3-i-100-ml-af-0-1-m-lausn',
          'nidurstodur/spurningar/efnahvarfid-sem-verdur-thegar-lausnunum-er-blandad-saman-og',
          'nidurstodur/spurningar/glas-2-fast-kscn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
          'nidurstodur/spurningar/glas-3-fe-no3-3-lausn-i-hvada-att-hvarfid-gengur-og-hvers',
          'nidurstodur/spurningar/efnajafna-sem-synir-hvad-gerist-thegar-agno3-lausn-er-baett',
          'nidurstodur/spurningar/glas-4-agno3-lausn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
          'nidurstodur/spurningar/glas-5-heitt-vatn-i-hvada-att-hvarfid-gengur-og-hvort-thad',
        ],
      },
      {
        id: 'skila-lokaskyrslu',
        items: [],
      },
      {
        id: 'lagfaera-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/efnajafnvaegi-og-hvad-thad-thydir-ad-efnahvarf-se-i',
          'fraedikafli/hugtok/regla-le-chatelier',
          'fraedikafli/hugtok/ahrif-styrkbreytinga-a-jafnvaegisstodu',
          'fraedikafli/hugtok/ahrif-hitabreytinga-a-jafnvaegisstodu-i-innvermnu-og',
          'fraedikafli/hugtok/molstyrkur-lausna',
          'fraedikafli/jofnur/fe3-aq-scn-aq-fescn2-aq',
          'fraedikafli/jofnur/m-n-v',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'lagfaera-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/litur-kscn-lausnarinnar-og-jarnnitratlausnarinnar-og',
          'nidurstodur/maelingar/litabreytingin-i-hverju-tilraunaglasanna-2-til-5-midad-vid',
          'nidurstodur/maelingar/thad-sem-sest-thegar-agno3-lausn-er-baett-i-kscn-lausnina',
          'nidurstodur/utreikningar/massi-kscn-i-100-ml-af-0-002-m-lausn',
          'nidurstodur/utreikningar/massi-fe-no3-3-i-100-ml-af-0-2-m-lausn-med-kristalvatninu',
          'nidurstodur/utreikningar/massi-agno3-i-100-ml-af-0-1-m-lausn',
          'nidurstodur/spurningar/efnahvarfid-sem-verdur-thegar-lausnunum-er-blandad-saman-og',
          'nidurstodur/spurningar/glas-2-fast-kscn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
          'nidurstodur/spurningar/glas-3-fe-no3-3-lausn-i-hvada-att-hvarfid-gengur-og-hvers',
          'nidurstodur/spurningar/efnajafna-sem-synir-hvad-gerist-thegar-agno3-lausn-er-baett',
          'nidurstodur/spurningar/glas-4-agno3-lausn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
          'nidurstodur/spurningar/glas-5-heitt-vatn-i-hvada-att-hvarfid-gengur-og-hvort-thad',
        ],
      },
      {
        id: 'uppsetning',
        items: [
          'uppsetning/kaflaskipting',
          'uppsetning/dagsetning',
          'uppsetning/heiti',
          'uppsetning/hofundur',
        ],
      },
      {
        id: 'tilgangur',
        items: ['tilgangur/markmid', 'tilgangur/laerdomur'],
      },
      {
        id: 'taeki-og-efni',
        items: ['taeki-og-efni/listi'],
      },
      {
        id: 'framkvaemd',
        items: ['framkvaemd/vinnusedill'],
      },
      {
        id: 'lokaord',
        items: [
          'lokaord/samantekt',
          'lokaord/skekkjur',
          'lokaord/tenging-vid-fraedi',
          'lokaord/thad-sem-sast-i-glosunum-er-borid-saman-vid-thad-sem-regla',
        ],
      },
      {
        id: 'undirskrift',
        items: ['heild/undirskrift'],
      },
      {
        id: 'samraemi',
        items: ['heild/samraemi', 'heild/yfirlestur'],
      },
    ],
    teacherReference: [
      'Lausnirnar, 100 mL af hverri: 0,0194 g KSCN (97,18 g/mól), 8,08 g Fe(NO₃)₃·9H₂O (404,0 g/mól) og 1,70 g AgNO₃ (169,87 g/mól).',
      'Massi járnnítrats sem er reiknaður án kristalvatns, 4,84 g, er ekki réttur.',
      'KSCN-lausnin er litlaus, með K⁺ og SCN⁻. Járnnítratlausnin er gul eða ljósgul, með Fe³⁺ og NO₃⁻. FeSCN²⁺ er dökkrautt.',
      'Glas 2: lausnin dökknar, því meira SCN⁻ færir jafnvægið til hægri. Glas 3: lausnin dökknar, því meira Fe³⁺ færir jafnvægið til hægri.',
      'AgNO₃ í KSCN-lausn: hvítt botnfall, Ag⁺(aq) + SCN⁻(aq) → AgSCN(s). Glas 4: lausnin lýsist, því Ag⁺ tekur SCN⁻ úr lausninni og jafnvægið færist til vinstri.',
      'Glas 5: lausnin lýsist yfirleitt við hitun og þá er hvarfið útvermið. Ályktun nemanda á að fylgja því sem hann sá.',
      'Athuganirnar eru eigindlegar, svo stutt umræða um skekkjur nægir.',
    ],
  },
  {
    id: 'hlutleysing-syru',
    year: 3,
    course: 'EFNA3JL05',
    number: 3,
    title: 'Hlutleysing sýru með gasmyndun',
    worksheet: 'Tilraun 3, Hlutleysing sýru með gasmyndun',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            source: 'standard',
          },
          {
            id: 'uppsetning/dagsetning',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/heiti',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            source: 'standard',
          },
          {
            id: 'uppsetning/hofundur',
            chapter: 'uppsetning',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            source: 'standard',
          },
          {
            id: 'tilgangur/laerdomur',
            chapter: 'tilgangur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/hugtok/syrur-og-basar',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'sýrur og basar',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/tilsvarandi-syra-og-tilsvarandi-basi',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'tilsvarandi sýra og tilsvarandi basi',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/syrustig-ph-og-tengsl-thess-vid-h-og-oh',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'sýrustig (pH) og tengsl þess við [H⁺] og [OH⁻]',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/gaslikingin',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'gaslíkingin',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/hugtok/takmarkandi-hvarfefni-og-nytni',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'takmarkandi hvarfefni og nýtni',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/pv-nrt',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'PV = nRT',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/ph-log-h',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'pH = −log[H⁺]',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/h-oh-1-0-10-14',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: '[H⁺] · [OH⁻] = 1,0 · 10⁻¹⁴',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur/v-4pir3-3',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'V = 4πr³ / 3',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            source: 'standard',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            source: 'standard',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            chapter: 'fraedikafli',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            chapter: 'taeki-og-efni',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            reference: [
              '500 mL gosflaska',
              'borðedik (4 % ediksýra)',
              'blaðra',
              'matarsódi (NaHCO₃)',
              'teskeið',
              'vog',
              'pH-pappír',
              'mæliglas',
            ],
            source: 'standard',
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/gangur',
            chapter: 'framkvaemd',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            source: 'standard',
          },
          {
            id: 'framkvaemd/fravik',
            chapter: 'framkvaemd',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            source: 'standard',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/ph-ediksins-fyrir-hvarfid-og-ph-lausnarinnar-eftir-thad',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'pH ediksins fyrir hvarfið og pH lausnarinnar eftir það.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/maelingar/massi-matarsodans-sem-var-vigtadur',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Massi matarsódans sem var vigtaður.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/maelingar/thvermal-eda-ummal-blodrunnar-og-loftthrystingur-dagsins',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Þvermál eða ummál blöðrunnar og loftþrýstingur dagsins.',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/massi-0-05-mol-af-nahco3',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Massi 0,05 mól af NaHCO₃.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/rummal-blodrunnar',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rúmmál blöðrunnar.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/fjoldi-co2-sameinda-sem-myndast-reiknadur-med-gaslikingunni',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Fjöldi CO₂-sameinda sem myndast, reiknaður með gaslíkingunni.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/mesta-mogulega-magn-af-co2-midad-vid-magn-hvarfefna',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Mesta mögulega magn af CO₂ miðað við magn hvarfefna.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/nytni-hvarfsins',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Nýtni hvarfsins.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/utreikningar/h-og-oh-fyrir-og-eftir-hvarfid-reiknad-ur-ph-maelingunum',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: '[H⁺] og [OH⁻] fyrir og eftir hvarfið, reiknað úr pH-mælingunum.',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/skyrt-er-hvers-vegna-sleppa-ma-na-ur-efnajofnunni',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrt er hvers vegna sleppa má Na⁺ úr efnajöfnunni.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/stillt-efnajafna-an-na-thar-sem-merkt-er-hvad-er-syra-basi',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Stillt efnajafna án Na⁺ þar sem merkt er hvað er sýra, basi, tilsvarandi sýra og tilsvarandi basi.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/stillt-efnajafna-sem-synir-ad-tilsvarandi-syra-basans',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Stillt efnajafna sem sýnir að tilsvarandi sýra basans klofnar í CO₂ og annað efni.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
          {
            id: 'nidurstodur/spurningar/skyrt-er-med-rokum-af-hverju-munurinn-a-ph-fyrir-og-eftir',
            chapter: 'nidurstodur',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrt er með rökum af hverju munurinn á pH fyrir og eftir hvarfið stafar.',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
            source: 'lab',
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Helstu niðurstöður eru dregnar saman.',
            source: 'standard',
          },
          {
            id: 'lokaord/skekkjur',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            source: 'standard',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Niðurstöðurnar eru tengdar við fræðilega hlutann og sagt hvort þær passa við það sem búast mátti við.',
            source: 'standard',
          },
          {
            id: 'lokaord/raett-er-hvar-mesta-ovissan-er-i-maelingunum',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Rætt er hvar mesta óvissan er í mælingunum.',
            source: 'lab',
          },
          {
            id: 'lokaord/nytnin-er-raedd-og-hvad-gaeti-skyrt-ad-hun-er-ekki-100',
            chapter: 'lokaord',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Nýtnin er rædd og hvað gæti skýrt að hún er ekki 100 %.',
            source: 'lab',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            source: 'standard',
          },
          {
            id: 'heild/samraemi',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            source: 'standard',
          },
          {
            id: 'heild/yfirlestur',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: false,
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            source: 'standard',
          },
          {
            id: 'heild/persona',
            chapter: 'heild',
            judgedBy: 'tool',
            feedbackOnly: true,
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            source: 'standard',
          },
          {
            id: 'heild/eigin-ord',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            source: 'standard',
          },
          {
            id: 'heild/heimildir',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            source: 'standard',
          },
          {
            id: 'heild/skilningur',
            chapter: 'heild',
            judgedBy: 'teacher',
            feedbackOnly: false,
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            source: 'standard',
          },
        ],
      },
    ],
    rows: [
      {
        id: 'skila-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/syrur-og-basar',
          'fraedikafli/hugtok/tilsvarandi-syra-og-tilsvarandi-basi',
          'fraedikafli/hugtok/syrustig-ph-og-tengsl-thess-vid-h-og-oh',
          'fraedikafli/hugtok/gaslikingin',
          'fraedikafli/hugtok/takmarkandi-hvarfefni-og-nytni',
          'fraedikafli/jofnur/pv-nrt',
          'fraedikafli/jofnur/ph-log-h',
          'fraedikafli/jofnur/h-oh-1-0-10-14',
          'fraedikafli/jofnur/v-4pir3-3',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'skila-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/ph-ediksins-fyrir-hvarfid-og-ph-lausnarinnar-eftir-thad',
          'nidurstodur/maelingar/massi-matarsodans-sem-var-vigtadur',
          'nidurstodur/maelingar/thvermal-eda-ummal-blodrunnar-og-loftthrystingur-dagsins',
          'nidurstodur/utreikningar/massi-0-05-mol-af-nahco3',
          'nidurstodur/utreikningar/rummal-blodrunnar',
          'nidurstodur/utreikningar/fjoldi-co2-sameinda-sem-myndast-reiknadur-med-gaslikingunni',
          'nidurstodur/utreikningar/mesta-mogulega-magn-af-co2-midad-vid-magn-hvarfefna',
          'nidurstodur/utreikningar/nytni-hvarfsins',
          'nidurstodur/utreikningar/h-og-oh-fyrir-og-eftir-hvarfid-reiknad-ur-ph-maelingunum',
          'nidurstodur/spurningar/skyrt-er-hvers-vegna-sleppa-ma-na-ur-efnajofnunni',
          'nidurstodur/spurningar/stillt-efnajafna-an-na-thar-sem-merkt-er-hvad-er-syra-basi',
          'nidurstodur/spurningar/stillt-efnajafna-sem-synir-ad-tilsvarandi-syra-basans',
          'nidurstodur/spurningar/skyrt-er-med-rokum-af-hverju-munurinn-a-ph-fyrir-og-eftir',
        ],
      },
      {
        id: 'skila-lokaskyrslu',
        items: [],
      },
      {
        id: 'lagfaera-fraedikafla',
        items: [
          'fraedikafli/samfelldur-texti',
          'fraedikafli/hugtok/syrur-og-basar',
          'fraedikafli/hugtok/tilsvarandi-syra-og-tilsvarandi-basi',
          'fraedikafli/hugtok/syrustig-ph-og-tengsl-thess-vid-h-og-oh',
          'fraedikafli/hugtok/gaslikingin',
          'fraedikafli/hugtok/takmarkandi-hvarfefni-og-nytni',
          'fraedikafli/jofnur/pv-nrt',
          'fraedikafli/jofnur/ph-log-h',
          'fraedikafli/jofnur/h-oh-1-0-10-14',
          'fraedikafli/jofnur/v-4pir3-3',
          'fraedikafli/jofnur-i-linu',
          'fraedikafli/jofnur-skyrdar',
          'fraedikafli/fraedin-ekki-tilraunin',
        ],
      },
      {
        id: 'lagfaera-nidurstodukafla',
        items: [
          'nidurstodur/maelingar/ph-ediksins-fyrir-hvarfid-og-ph-lausnarinnar-eftir-thad',
          'nidurstodur/maelingar/massi-matarsodans-sem-var-vigtadur',
          'nidurstodur/maelingar/thvermal-eda-ummal-blodrunnar-og-loftthrystingur-dagsins',
          'nidurstodur/utreikningar/massi-0-05-mol-af-nahco3',
          'nidurstodur/utreikningar/rummal-blodrunnar',
          'nidurstodur/utreikningar/fjoldi-co2-sameinda-sem-myndast-reiknadur-med-gaslikingunni',
          'nidurstodur/utreikningar/mesta-mogulega-magn-af-co2-midad-vid-magn-hvarfefna',
          'nidurstodur/utreikningar/nytni-hvarfsins',
          'nidurstodur/utreikningar/h-og-oh-fyrir-og-eftir-hvarfid-reiknad-ur-ph-maelingunum',
          'nidurstodur/spurningar/skyrt-er-hvers-vegna-sleppa-ma-na-ur-efnajofnunni',
          'nidurstodur/spurningar/stillt-efnajafna-an-na-thar-sem-merkt-er-hvad-er-syra-basi',
          'nidurstodur/spurningar/stillt-efnajafna-sem-synir-ad-tilsvarandi-syra-basans',
          'nidurstodur/spurningar/skyrt-er-med-rokum-af-hverju-munurinn-a-ph-fyrir-og-eftir',
        ],
      },
      {
        id: 'uppsetning',
        items: [
          'uppsetning/kaflaskipting',
          'uppsetning/dagsetning',
          'uppsetning/heiti',
          'uppsetning/hofundur',
        ],
      },
      {
        id: 'tilgangur',
        items: ['tilgangur/markmid', 'tilgangur/laerdomur'],
      },
      {
        id: 'taeki-og-efni',
        items: ['taeki-og-efni/listi'],
      },
      {
        id: 'framkvaemd',
        items: ['framkvaemd/vinnusedill'],
      },
      {
        id: 'lokaord',
        items: [
          'lokaord/samantekt',
          'lokaord/skekkjur',
          'lokaord/tenging-vid-fraedi',
          'lokaord/raett-er-hvar-mesta-ovissan-er-i-maelingunum',
          'lokaord/nytnin-er-raedd-og-hvad-gaeti-skyrt-ad-hun-er-ekki-100',
        ],
      },
      {
        id: 'undirskrift',
        items: ['heild/undirskrift'],
      },
      {
        id: 'samraemi',
        items: ['heild/samraemi', 'heild/yfirlestur'],
      },
    ],
    teacherReference: [
      '0,05 mól af NaHCO₃ eru 4,20 g (84,01 g/mól).',
      'Rúmmál CO₂ er rúmmál blöðrunnar einnar. Loftið í flöskunni, um 450 mL, var þar fyrir hvarfið og bætist ekki við (úrskurður 23.12.2026).',
      'Eldri vinnuseðill segir að bæta 450 mL við. Skýrsla sem gerir það fylgir vinnuseðlinum og útreikningurinn telst ekki rangur, en nemandanum er bent á að þá mælist nýtnin of há, jafnvel yfir 100 %.',
      '0,05 mól af CO₂ eru um 1,2 L við 20 °C og 1 atm.',
      'CH₃COOH(aq) + HCO₃⁻(aq) → CH₃COO⁻(aq) + H₂CO₃(aq) og síðan H₂CO₃(aq) → H₂O(l) + CO₂(g).',
      'CH₃COOH er sýran, HCO₃⁻ basinn, CH₃COO⁻ tilsvarandi basi og H₂CO₃ tilsvarandi sýra.',
      'Na⁺ tekur ekki þátt í hvarfinu.',
      '100 mL af 4 % ediki eru um 0,067 mól af CH₃COOH, svo matarsódinn er takmarkandi hvarfefni.',
      'Óvissa: mælingin á blöðrunni, pH-pappírinn, loftþrýstingurinn, CO₂ sem leysist í lausninni eða sleppur, og hitastigið.',
    ],
  },
];
