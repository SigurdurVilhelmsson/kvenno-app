// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/lab-reports/
// Regenerate: pnpm lab-reports:build
//
// Edit the YAML, not this file. CI fails if this file drifts from it.

/** Who judges a criterion: the tool reads the report for it, or it is the teacher's alone. */
export type JudgedBy = 'tool' | 'teacher';

/** One line of the checklist a student is handed with the worksheet. */
export interface ChecklistItem {
  id: string;
  text: string;
  note?: string;
  judgedBy: JudgedBy;
  /** The rule of the standard that one of a lab's own entries belongs under. */
  rule?: { id: string; text: string; note?: string };
  /** The worksheet's own list that the report is compared with, such as its tools and chemicals. */
  reference?: string[];
}

export interface ChecklistChapter {
  id: string;
  title: string;
  items: ChecklistItem[];
}

/** One of the three things a student hands in, and the chapters it holds. */
export interface HandIn {
  id: string;
  title: string;
  chapters: string[];
}

export interface Lab {
  id: string;
  year: number;
  course: string;
  /** The lab's number in its course, as on the worksheet. */
  number: number;
  title: string;
  worksheet: string;
  chapters: ChecklistChapter[];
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
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/orkubreyting-i-efnahvorfum-og-hvarfvarmi-dh',
            text: 'orkubreyting í efnahvörfum og hvarfvarmi (ΔH)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/innvermin-og-utvermin-efnahvorf-og-formerki-dh',
            text: 'innvermin og útvermin efnahvörf og formerki ΔH',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/molarleysnivarmi',
            text: 'mólarleysnivarmi',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/varmi-q-og-edlisvarmi',
            text: 'varmi (q) og eðlisvarmi',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/q-cs-m-dt',
            text: 'q = Cs · m · ΔT',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/q-heild-q-lausn-q-gler',
            text: 'q(heild) = q(lausn) + q(gler)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/dh-hvarf-dh-f-myndefna-dh-f-hvarfefna',
            text: 'ΔH(hvarf) = ΔH°f(myndefna) − ΔH°f(hvarfefna)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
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
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/tafla-vinnusedilsins-er-fyllt-ut-fyrir-naoh-og-nh4no3-massi',
            text: 'Tafla vinnuseðilsins er fyllt út fyrir NaOH og NH₄NO₃: massi bikars, massi vatns, massi salts, massi lausnar, upphafshiti, lokahiti og ΔT.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-naoh',
            text: 'q(lausn), q(gler) og q(heild) fyrir NaOH.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/q-lausn-q-gler-og-q-heild-fyrir-nh4no3',
            text: 'q(lausn), q(gler) og q(heild) fyrir NH₄NO₃.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/maeldur-molarleysnivarmi-naoh-i-kj-mol',
            text: 'Mældur mólarleysnivarmi NaOH í kJ/mól.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/maeldur-molarleysnivarmi-nh4no3-i-kj-mol',
            text: 'Mældur mólarleysnivarmi NH₄NO₃ í kJ/mól.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/munurinn-a-maeldu-og-vidurkenndu-gildi-i-prosentum-fyrir',
            text: 'Munurinn á mældu og viðurkenndu gildi í prósentum, fyrir bæði söltin.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/dh-fyrir-efnahvarfid-i-handhitapokanum-reiknad-ur-dh-f',
            text: 'ΔH fyrir efnahvarfið í handhitapokanum, reiknað úr ΔH°f.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/efnahvarfid-sem-gefur-varmann-i-handhitapokanum-er-sett-fram',
            text: 'Efnahvarfið sem gefur varmann í handhitapokanum er sett fram með stilltri efnajöfnu.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/innihaldsefni-handhitapokans-eru-talin-upp-og-mogulegt',
            text: 'Innihaldsefni handhitapokans eru talin upp og mögulegt hlutverk hvers þeirra skýrt.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/sagt-er-hvort-leysing-hvors-salts-er-innvermin-eda-utvermin',
            text: 'Sagt er hvort leysing hvors salts er innvermin eða útvermin, með vísun í mælda hitabreytingu.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skyrt-er-af-hverju-munurinn-a-maeldu-og-vidurkenndu-gildi',
            text: 'Skýrt er af hverju munurinn á mældu og viðurkenndu gildi gæti stafað.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/raett-er-um-handhitapokann-efnahvarfid-i-honum-og-dh-thess',
            text: 'Rætt er um handhitapokann, efnahvarfið í honum og ΔH þess.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
    ],
  },
  {
    id: 'hradi',
    year: 2,
    course: 'EFNA2EH05',
    number: 2,
    title: 'Hraði efnahvarfa',
    worksheet: 'Tilraun 2, Hraði efnahvarfa',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/hradi-efnahvarfa-og-hvernig-hann-er-maeldur',
            text: 'hraði efnahvarfa og hvernig hann er mældur',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/ahrif-molstyrks-a-hrada-efnahvarfs',
            text: 'áhrif mólstyrks á hraða efnahvarfs',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/hradajafna-hradafasti-k-og-stig-efnahvarfs',
            text: 'hraðajafna, hraðafasti (k) og stig efnahvarfs',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/hvernig-stigid-er-fundid-ut-fra-maelingum-thar-sem',
            text: 'hvernig stigið er fundið út frá mælingum þar sem mólstyrkur annars hvarfefnisins er fastur',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/molstyrkur-og-thynning-lausna',
            text: 'mólstyrkur og þynning lausna',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/s2o32-aq-h-aq-s-s-hso3-aq',
            text: 'S₂O₃²⁻(aq) + H⁺(aq) → S(s) + HSO₃⁻(aq)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/hradi-k-s2o32-h',
            text: 'hraði = k · [S₂O₃²⁻]ᵐ · [H⁺]ⁿ',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m-n-v',
            text: 'M = n / V',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m1-v1-m2-v2',
            text: 'M₁ · V₁ = M₂ · V₂',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
            reference: [
              'Na₂S₂O₃(s)',
              '2,0 M HCl-lausn',
              'afjónað vatn',
              'vog',
              'mæliflöskur',
              'pípettur',
              '100 mL bikarglös',
              'hitamælar',
              'skeiðklukka',
              'hvítt blað með krossi',
            ],
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/tafla-vinnusedilsins-er-fyllt-ut-fyrir-maelingarnar-fimm',
            text: 'Tafla vinnuseðilsins er fyllt út fyrir mælingarnar fimm: mólstyrkur S₂O₃²⁻ og H⁺, númer lausnanna og tíminn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/hitastig-lausnanna',
            text: 'Hitastig lausnanna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-na2s2o3-i-lausn-1-og-lausn-2-med-kristalvatninu-ef',
            text: 'Massi Na₂S₂O₃ í lausn 1 og lausn 2, með kristalvatninu ef efnið inniheldur það.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/rummal-af-lausn-2-sem-tharf-i-lausn-3',
            text: 'Rúmmál af lausn 2 sem þarf í lausn 3.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/rummal-af-lausn-4-sem-tharf-i-lausn-5-og-i-lausn-6',
            text: 'Rúmmál af lausn 4 sem þarf í lausn 5 og í lausn 6.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/1-t-fyrir-hverja-maelingu',
            text: '1/t fyrir hverja mælingu.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/k-fastinn-fyrir-hverja-maelingu-og-medaltal-hans',
            text: 'k-fastinn fyrir hverja mælingu og meðaltal hans.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/af-hvada-stigi-efnahvarfid-er-med-tilliti-til-s2o32-hvada',
            text: 'Af hvaða stigi efnahvarfið er með tilliti til S₂O₃²⁻, hvaða línur í töflunni sýna það og hvernig.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/af-hvada-stigi-efnahvarfid-er-med-tilliti-til-h-hvada-linur',
            text: 'Af hvaða stigi efnahvarfið er með tilliti til H⁺, hvaða línur í töflunni sýna það og hvernig.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hradajafna-hvarfsins-med-utreiknudum-k-fasta',
            text: 'Hraðajafna hvarfsins með útreiknuðum k-fasta.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/sagt-er-hvada-ahrif-molstyrkur-hvors-hvarfefnis-hefur-a',
            text: 'Sagt er hvaða áhrif mólstyrkur hvors hvarfefnis hefur á hraðann, með vísun í mældan tíma.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/raett-er-hvar-mesta-ovissan-er-i-maelingunum',
            text: 'Rætt er hvar mesta óvissan er í mælingunum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
    ],
  },
  {
    id: 'oxun-afoxun',
    year: 2,
    course: 'EFNA2EH05',
    number: 3,
    title: 'Oxunar-afoxunarhvörf og spennuröð málma',
    worksheet: 'Tilraun 3, Oxunar-afoxunarhvörf og spennuröð málma',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/oxunar-afoxunarhvarf',
            text: 'oxunar-afoxunarhvarf',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/oxun-og-afoxun-sem-flutningur-rafeinda',
            text: 'oxun og afoxun sem flutningur rafeinda',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/oxunartolur-og-hvernig-thaer-syna-hvad-oxast-og-hvad-afoxast',
            text: 'oxunartölur og hvernig þær sýna hvað oxast og hvað afoxast',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/spennurod-malma-og-hvernig-hun-segir-til-um-hvort-hvarf',
            text: 'spennuröð málma og hvernig hún segir til um hvort hvarf verður',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/molstyrkur-lausna',
            text: 'mólstyrkur lausna',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m-n-v',
            text: 'M = n / V',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m-n-mm',
            text: 'm = n · Mm',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
            reference: [
              '100 mL mæliflaska með tappa',
              '5 tilraunaglös í rekka',
              '2,0 M HCl-lausn',
              'BaCl₂(s)',
              'CuCl₂(s)',
              '3 bútar af magnesíum',
              'sinkbútur',
              'koparbútur',
              'afjónað vatn',
              'vog',
              'plastbakki',
            ],
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/magnesium-i-bacl2-lausn-og-i-cucl2-lausn-lyst-er-thvi-sem',
            text: 'Magnesíum í BaCl₂-lausn og í CuCl₂-lausn: lýst er því sem gerist í hvoru glasi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/magnesium-sink-og-kopar-i-saltsyru-lyst-er-thvi-sem-gerist-i',
            text: 'Magnesíum, sink og kopar í saltsýru: lýst er því sem gerist í hverju glasi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-bariumklorids-i-100-ml-af-0-1-m-lausn',
            text: 'Massi baríumklóríðs í 100 mL af 0,1 M lausn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-kopar-ii-klorids-i-100-ml-af-0-1-m-lausn',
            text: 'Massi kopar(II)klóríðs í 100 mL af 0,1 M lausn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/magnesium-i-saltlausnunum-skyrt-er-ut-fra-spennurod-malma',
            text: 'Magnesíum í saltlausnunum: skýrt er út frá spennuröð málma hvað gerist í hvoru glasi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/magnesium-i-saltlausnunum-stillt-efnajafna-med-astandi-allra',
            text: 'Magnesíum í saltlausnunum: stillt efnajafna með ástandi allra efna þar sem hvarf verður.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/magnesium-i-saltlausnunum-sagt-er-hvada-efni-oxast-og-hvada',
            text: 'Magnesíum í saltlausnunum: sagt er hvaða efni oxast og hvaða efni afoxast.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/magnesium-i-saltlausnunum-oxunartolur-hvarfefna-og-myndefna',
            text: 'Magnesíum í saltlausnunum: oxunartölur hvarfefna og myndefna, hverjar þeirra breytast og hvers vegna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/malmarnir-i-saltsyru-skyrt-er-ut-fra-spennurod-malma-hvad',
            text: 'Málmarnir í saltsýru: skýrt er út frá spennuröð málma hvað gerist í hverju glasi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/malmarnir-i-saltsyru-stilltar-efnajofnur-med-astandi-allra',
            text: 'Málmarnir í saltsýru: stilltar efnajöfnur með ástandi allra efna þar sem hvarf verður.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/malmarnir-i-saltsyru-sagt-er-hvada-efni-oxast-og-hvada-efni',
            text: 'Málmarnir í saltsýru: sagt er hvaða efni oxast og hvaða efni afoxast.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/malmarnir-i-saltsyru-synt-er-med-oxunartolum-i-einu-hvarfi',
            text: 'Málmarnir í saltsýru: sýnt er með oxunartölum í einu hvarfi að eigin vali hvað oxast og hvað afoxast.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/thad-sem-sast-i-glosunum-er-borid-saman-vid-thad-sem',
            text: 'Það sem sást í glösunum er borið saman við það sem spennuröð málma segir fyrir um.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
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
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/efnajafnvaegi-og-hvad-thad-thydir-ad-efnahvarf-se-i',
            text: 'efnajafnvægi og hvað það þýðir að efnahvarf sé í jafnvægi',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/regla-le-chateliers',
            text: 'regla Le Chateliers',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/ahrif-styrkbreytinga-a-jafnvaegisstodu',
            text: 'áhrif styrkbreytinga á jafnvægisstöðu',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/ahrif-hitabreytinga-a-jafnvaegisstodu-i-innvermnu-og',
            text: 'áhrif hitabreytinga á jafnvægisstöðu í innvermnu og útvermnu hvarfi',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/molstyrkur-lausna',
            text: 'mólstyrkur lausna',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/fe3-aq-scn-aq-fescn2-aq',
            text: 'Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m-n-v',
            text: 'M = n / V',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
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
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/litur-kscn-lausnarinnar-og-jarnnitratlausnarinnar-og',
            text: 'Litur KSCN-lausnarinnar og járnnítratlausnarinnar og jónirnar í hvorri þeirra.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/litabreytingin-i-hverju-tilraunaglasanna-2-til-5-midad-vid',
            text: 'Litabreytingin í hverju tilraunaglasanna 2 til 5, miðað við viðmiðunarglasið.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/thad-sem-sest-thegar-agno3-lausn-er-baett-i-kscn-lausnina',
            text: 'Það sem sést þegar AgNO₃-lausn er bætt í KSCN-lausnina.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-kscn-i-100-ml-af-0-002-m-lausn',
            text: 'Massi KSCN í 100 mL af 0,002 M lausn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-fe-no3-3-i-100-ml-af-0-2-m-lausn-med-kristalvatninu',
            text: 'Massi Fe(NO₃)₃ í 100 mL af 0,2 M lausn, með kristalvatninu.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-agno3-i-100-ml-af-0-1-m-lausn',
            text: 'Massi AgNO₃ í 100 mL af 0,1 M lausn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/efnahvarfid-sem-verdur-thegar-lausnunum-er-blandad-saman-og',
            text: 'Efnahvarfið sem verður þegar lausnunum er blandað saman, og skýring á því að liturinn breytist.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/glas-2-fast-kscn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
            text: 'Glas 2, fast KSCN: í hvaða átt hvarfið gengur og hvers vegna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/glas-3-fe-no3-3-lausn-i-hvada-att-hvarfid-gengur-og-hvers',
            text: 'Glas 3, Fe(NO₃)₃-lausn: í hvaða átt hvarfið gengur og hvers vegna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/efnajafna-sem-synir-hvad-gerist-thegar-agno3-lausn-er-baett',
            text: 'Efnajafna sem sýnir hvað gerist þegar AgNO₃-lausn er bætt í KSCN-lausnina.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/glas-4-agno3-lausn-i-hvada-att-hvarfid-gengur-og-hvers-vegna',
            text: 'Glas 4, AgNO₃-lausn: í hvaða átt hvarfið gengur og hvers vegna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/glas-5-heitt-vatn-i-hvada-att-hvarfid-gengur-og-hvort-thad',
            text: 'Glas 5, heitt vatn: í hvaða átt hvarfið gengur og hvort það er innvermið eða útvermið.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/thad-sem-sast-i-glosunum-er-borid-saman-vid-thad-sem-regla',
            text: 'Það sem sást í glösunum er borið saman við það sem regla Le Chateliers segir fyrir um.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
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
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/syrur-og-basar',
            text: 'sýrur og basar',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/tilsvarandi-syra-og-tilsvarandi-basi',
            text: 'tilsvarandi sýra og tilsvarandi basi',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/syrustig-ph-og-tengsl-thess-vid-h-og-oh',
            text: 'sýrustig (pH) og tengsl þess við [H⁺] og [OH⁻]',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/gaslikingin',
            text: 'gaslíkingin',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/takmarkandi-hvarfefni-og-nytni',
            text: 'takmarkandi hvarfefni og nýtni',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/pv-nrt',
            text: 'PV = nRT',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/ph-log-h',
            text: 'pH = −log[H⁺]',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/h-oh-1-0-10-14',
            text: '[H⁺] · [OH⁻] = 1,0 · 10⁻¹⁴',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/v-4pir3-3',
            text: 'V = 4πr³ / 3',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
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
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/ph-ediksins-fyrir-hvarfid-og-ph-lausnarinnar-eftir-thad',
            text: 'pH ediksins fyrir hvarfið og pH lausnarinnar eftir það.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/massi-matarsodans-sem-var-vigtadur',
            text: 'Massi matarsódans sem var vigtaður.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/thvermal-eda-ummal-blodrunnar-og-loftthrystingur-dagsins',
            text: 'Þvermál eða ummál blöðrunnar og loftþrýstingur dagsins.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-0-05-mol-af-nahco3',
            text: 'Massi 0,05 mól af NaHCO₃.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/rummal-blodrunnar',
            text: 'Rúmmál blöðrunnar.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/fjoldi-co2-sameinda-sem-myndast-reiknadur-med-gaslikingunni',
            text: 'Fjöldi CO₂-sameinda sem myndast, reiknaður með gaslíkingunni.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/mesta-mogulega-magn-af-co2-midad-vid-magn-hvarfefna',
            text: 'Mesta mögulega magn af CO₂ miðað við magn hvarfefna.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/nytni-hvarfsins',
            text: 'Nýtni hvarfsins.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/h-og-oh-fyrir-og-eftir-hvarfid-reiknad-ur-ph-maelingunum',
            text: '[H⁺] og [OH⁻] fyrir og eftir hvarfið, reiknað úr pH-mælingunum.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/skyrt-er-hvers-vegna-sleppa-ma-na-ur-efnajofnunni',
            text: 'Skýrt er hvers vegna sleppa má Na⁺ úr efnajöfnunni.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/stillt-efnajafna-an-na-thar-sem-merkt-er-hvad-er-syra-basi',
            text: 'Stillt efnajafna án Na⁺ þar sem merkt er hvað er sýra, basi, tilsvarandi sýra og tilsvarandi basi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/stillt-efnajafna-sem-synir-ad-tilsvarandi-syra-basans',
            text: 'Stillt efnajafna sem sýnir að tilsvarandi sýra basans klofnar í CO₂ og annað efni.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/skyrt-er-med-rokum-af-hverju-munurinn-a-ph-fyrir-og-eftir',
            text: 'Skýrt er með rökum af hverju munurinn á pH fyrir og eftir hvarfið stafar.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/raett-er-hvar-mesta-ovissan-er-i-maelingunum',
            text: 'Rætt er hvar mesta óvissan er í mælingunum.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/nytnin-er-raedd-og-hvad-gaeti-skyrt-ad-hun-er-ekki-100',
            text: 'Nýtnin er rædd og hvað gæti skýrt að hún er ekki 100 %.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
    ],
  },
  {
    id: 'titrun-ediksyru',
    year: 3,
    course: 'EFNA3JL05',
    number: 4,
    title: 'Títrun ediksýru með NaOH',
    worksheet: 'Tilraun 4, Títrun ediksýru með NaOH',
    chapters: [
      {
        id: 'uppsetning',
        title: 'Uppsetning og forsíða',
        items: [
          {
            id: 'uppsetning/kaflaskipting',
            text: 'Skýrslan skiptist í kaflana Tilgangur, Fræðilegur bakgrunnur, Tæki og efni, Framkvæmd, Niðurstöður og Umræða og ályktanir (lokaorð), í þessari röð.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/dagsetning',
            text: 'Dagsetning tilraunarinnar kemur fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/heiti',
            text: 'Heiti tilraunarinnar og númer hennar koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
          {
            id: 'uppsetning/hofundur',
            text: 'Nafn höfundar, bekkur og nöfn samstarfsfólks koma fram í upphafi skýrslu.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'tilgangur',
        title: 'Tilgangur',
        items: [
          {
            id: 'tilgangur/markmid',
            text: 'Markmið tilraunarinnar er sett fram í einni eða tveimur setningum.',
            judgedBy: 'tool',
          },
          {
            id: 'tilgangur/laerdomur',
            text: 'Fram kemur hvað hægt er að læra af tilrauninni.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'fraedikafli',
        title: 'Fræðilegur bakgrunnur',
        items: [
          {
            id: 'fraedikafli/samfelldur-texti',
            text: 'Kaflinn er samfelldur og hnitmiðaður texti, ekki listi yfir hugtök með stuttum skýringum.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/hugtok/titrun-og-jafngildispunktur',
            text: 'títrun og jafngildispunktur',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/hlutleysing-veikrar-syru-med-sterkum-basa',
            text: 'hlutleysing veikrar sýru með sterkum basa',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/titrunarferill',
            text: 'títrunarferill',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/hvernig-litvisir-og-maeling-a-ph-syna-jafngildispunktinn',
            text: 'hvernig litvísir og mæling á pH sýna jafngildispunktinn',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/buffersvaedi',
            text: 'buffersvæði',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/hugtok/syrufasti-ka-og-pka',
            text: 'sýrufasti (Ka) og pKa',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/hugtok',
              text: 'Lögmálin og reglurnar sem tilraunin byggist á eru útskýrð.',
            },
          },
          {
            id: 'fraedikafli/jofnur/ch3cooh-aq-naoh-aq-ch3coo-aq-na-aq-h2o-l',
            text: 'CH₃COOH(aq) + NaOH(aq) → CH₃COO⁻(aq) + Na⁺(aq) + H₂O(l)',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/m-n-v',
            text: 'M = n / V',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/ph-pka-log-basi-syra',
            text: 'pH = pKa + log([basi] / [sýra])',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur/pka-log-ka',
            text: 'pKa = −log Ka',
            judgedBy: 'tool',
            rule: {
              id: 'fraedikafli/jofnur',
              text: 'Viðeigandi efnajöfnur og reikniformúlur eru settar fram.',
            },
          },
          {
            id: 'fraedikafli/jofnur-i-linu',
            text: 'Hver jafna eða formúla er í sér línu og númeruð, til dæmis (1), (2), (3).',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/jofnur-skyrdar',
            text: 'Strax fyrir neðan hverja jöfnu eða formúlu er skýrt hvað táknin merkja og til hvers hún er notuð.',
            judgedBy: 'tool',
          },
          {
            id: 'fraedikafli/fraedin-ekki-tilraunin',
            text: 'Kaflinn lýsir fræðunum á bak við tilraunina en ekki tilrauninni sjálfri.',
            note: 'Efnajafna hvarfsins og almennar formúlur eiga heima hér. Mælingar, athuganir og útreikningar með tölum úr tilrauninni eiga heima í niðurstöðum.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'taeki-og-efni',
        title: 'Tæki og efni',
        items: [
          {
            id: 'taeki-og-efni/listi',
            text: 'Öll tæki og efni sem notuð voru eru talin upp.',
            judgedBy: 'tool',
            reference: [
              'NaOH(s)',
              'ediksýrulausn af óþekktum styrk',
              'fenólþalín (á vinnuseðlinum: fenólþalein)',
              'afjónað vatn',
              '50 mL búretta',
              '25 mL belgpípetta',
              'keiluflaska',
              '100 mL bikarglas',
              'plastbakki',
              'vog',
              '250 mL mæliflaska',
              'pH-mælir',
              'tölva með Excel',
            ],
          },
        ],
      },
      {
        id: 'framkvaemd',
        title: 'Framkvæmd',
        items: [
          {
            id: 'framkvaemd/vinnusedill',
            text: 'Vísað er í vinnuseðilinn með heiti hans.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/gangur',
            text: 'Stuttlega er lýst hvernig framkvæmdin gekk hjá hópnum.',
            judgedBy: 'tool',
          },
          {
            id: 'framkvaemd/fravik',
            text: 'Sagt er frá því ef vikið var frá leiðbeiningum vinnuseðilsins.',
            judgedBy: 'teacher',
          },
        ],
      },
      {
        id: 'nidurstodur',
        title: 'Niðurstöður',
        items: [
          {
            id: 'nidurstodur/maelingar/massi-naoh-sem-var-vigtadur',
            text: 'Massi NaOH sem var vigtaður.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/titrun-med-litvisi-upphafsrummal-og-lokarummal-a-burettunni',
            text: 'Títrun með litvísi: upphafsrúmmál og lokarúmmál á búrettunni.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/titrun-med-ph-maeli-upphafssyrustig-og-tafla-med-rummali',
            text: 'Títrun með pH-mæli: upphafssýrustig og tafla með rúmmáli NaOH og pH.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/maelingar/titrunarferill-med-heiti-a-badum-asum-thar-sem',
            text: 'Títrunarferill með heiti á báðum ásum þar sem jafngildispunktur, buffersvæði og pKa eru merkt.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/maelingar',
              text: 'Niðurstöður mælinga og athugana eru settar fram.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/massi-naoh-sem-tharf-i-250-ml-af-0-10-m-lausn',
            text: 'Massi NaOH sem þarf í 250 mL af 0,10 M lausn.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/nakvaemur-styrkur-naoh-lausnarinnar',
            text: 'Nákvæmur styrkur NaOH-lausnarinnar.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/styrkur-ediksyrunnar-samkvaemt-titrun-med-litvisi',
            text: 'Styrkur ediksýrunnar samkvæmt títrun með litvísi.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/styrkur-ediksyrunnar-samkvaemt-titrun-med-ph-maeli',
            text: 'Styrkur ediksýrunnar samkvæmt títrun með pH-mæli.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/fravik-milli-adferdanna-tveggja-i-prosentum',
            text: 'Frávik milli aðferðanna tveggja í prósentum.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/ka-ediksyru-reiknad-ur-pka-a-ferlinum',
            text: 'Ka ediksýru, reiknað úr pKa á ferlinum.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/utreikningar/fravik-maelda-pka-gildisins-fra-toflugildi-i-prosentum',
            text: 'Frávik mælda pKa-gildisins frá töflugildi í prósentum.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/utreikningar',
              text: 'Útreikningar eru sýndir þar sem við á.',
              note: 'Ef sami útreikningur er endurtekinn er nóg að sýna hann einu sinni og taka svo allar niðurstöður saman, til dæmis í töflu.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hvada-agnir-eru-i-lausninni-i-upphafi-fram-ad',
            text: 'Hvaða agnir eru í lausninni: í upphafi, fram að jafngildispunkti, við hann og eftir hann.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/af-hverju-jafngildispunkturinn-er-ekki-vid-ph-7',
            text: 'Af hverju jafngildispunkturinn er ekki við pH = 7.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hvers-vegna-ekki-tharf-litvisi-thegar-ph-er-maelt-med-maeli',
            text: 'Hvers vegna ekki þarf litvísi þegar pH er mælt með mæli.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hvar-a-ferlinum-syra-basi-og-af-hverju',
            text: 'Hvar á ferlinum [sýra] = [basi] og af hverju.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hvernig-pka-gildi-ediksyru-er-fundid-ut-fra-ferlinum',
            text: 'Hvernig pKa-gildi ediksýru er fundið út frá ferlinum.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
          {
            id: 'nidurstodur/spurningar/hugsanlegar-astaedur-fyrir-mun-a-nidurstodum-adferdanna',
            text: 'Hugsanlegar ástæður fyrir mun á niðurstöðum aðferðanna tveggja.',
            judgedBy: 'tool',
            rule: {
              id: 'nidurstodur/spurningar',
              text: 'Spurningum og verkefnum af vinnuseðli er svarað.',
            },
          },
        ],
      },
      {
        id: 'lokaord',
        title: 'Umræða og ályktanir (lokaorð)',
        items: [
          {
            id: 'lokaord/samantekt',
            text: 'Helstu niðurstöður eru dregnar saman.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/skekkjur',
            text: 'Rætt er um áreiðanleika niðurstaðna og mögulegar skekkjur.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/tenging-vid-fraedi',
            text: 'Niðurstöðurnar eru tengdar við fræðikaflann og sagt hvort þær passa við það sem búast mátti við.',
            judgedBy: 'tool',
          },
          {
            id: 'lokaord/adferdirnar-tvaer-eru-bornar-saman-og-sagt-hvor-er',
            text: 'Aðferðirnar tvær eru bornar saman og sagt hvor er nákvæmari og hvers vegna.',
            judgedBy: 'tool',
          },
        ],
      },
      {
        id: 'heild',
        title: 'Skýrslan í heild',
        items: [
          {
            id: 'heild/undirskrift',
            text: 'Höfundur undirritar skýrsluna í lok hennar.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/samraemi',
            text: 'Greinilegt samræmi er milli kafla skýrslunnar.',
            note: 'Til dæmis nota niðurstöðurnar jöfnur fræðikaflans og lokaorðin byggjast á niðurstöðunum.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/yfirlestur',
            text: 'Skýrslan hefur verið lesin yfir í heild og hvergi standa eftir hálfkláraðar setningar eða eyður.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/persona',
            text: 'Skýrslan er ekki skrifuð í 1. eða 2. persónu.',
            judgedBy: 'tool',
          },
          {
            id: 'heild/eigin-ord',
            text: 'Skýrslan er skrifuð með eigin orðum höfundar.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/heimildir',
            text: 'Þar sem heimildir eru notaðar, gervigreind meðtalin, er efnið endursagt og vísað til heimildanna.',
            judgedBy: 'teacher',
          },
          {
            id: 'heild/skilningur',
            text: 'Höfundur skilur allt sem stendur í skýrslunni og getur útskýrt það munnlega.',
            judgedBy: 'teacher',
          },
        ],
      },
    ],
  },
];
