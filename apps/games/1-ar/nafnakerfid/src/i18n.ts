import { createGameTranslations } from '@shared/hooks/useGameI18n';

/**
 * Chemical Nomenclature (Nafnakerfid) Game Translations
 * Game about learning to name chemical compounds
 */
export const gameTranslations = createGameTranslations({
  is: {
    game: {
      title: 'Nafnakerfið',
      subtitle: 'Læra að nefna efnasambönd',
    },
    menu: {
      reset: 'Endurstilla',
    },
    levels: {
      level1: {
        name: 'Stig 1',
        title: 'Grunnreglur',
        description: 'Læra reglurnar um nafngiftir efnasambanda',
      },
      level2: {
        name: 'Stig 2',
        title: 'Æfing með leiðsögn',
        description: 'Æfðu þig í að nefna efnasambönd skref fyrir skref',
      },
      level3: {
        name: 'Stig 3',
        title: 'Byggja nöfn',
        description: 'Byggðu efnanöfn úr pörtum',
      },
    },
    level1: {
      ui: {
        rulesLabel: 'Reglur:',
        examplesLabel: 'Dæmi:',
        remember: 'Mundu:',
        metalsGroups: 'Málmar:',
        nonmetalsGroups: 'Málmleysingjar:',
        cheatSheet: 'Minnisblað:',
        refIonic: 'Jónaefni:',
        refVariable: 'Breytileg:',
        refPolyatomic: 'Fjölatóma:',
        refMolecular: 'Sameindaefni:',
      },
    },
    level2: {
      ui: {
        greekPrefixes: 'Grísk forskeyti:',
        typeHere: 'Skrifaðu nafnið hér...',
        quickRef: 'Flýtileiðbeiningar:',
      },
    },
    level3: {
      ui: {
        yourName: 'Þitt nafn:',
        selectParts: 'Veldu parta hér að neðan...',
        availableParts: 'Tiltækir partar:',
        clear: 'Hreinsa',
        namingRules: 'Nafnareglur',
      },
    },
  },
  en: {
    game: {
      title: 'Chemical Nomenclature',
      subtitle: 'Learn to name chemical compounds',
    },
    menu: {
      reset: 'Reset',
    },
    levels: {
      level1: {
        name: 'Level 1',
        title: 'Basic Rules',
        description: 'Learn the rules for naming chemical compounds',
      },
      level2: {
        name: 'Level 2',
        title: 'Guided Practice',
        description: 'Practice naming chemical compounds step by step',
      },
      level3: {
        name: 'Level 3',
        title: 'Build Names',
        description: 'Build chemical names from parts',
      },
    },
    level1: {
      ui: {
        rulesLabel: 'Rules:',
        examplesLabel: 'Examples:',
        remember: 'Remember:',
        metalsGroups: 'Metals:',
        nonmetalsGroups: 'Nonmetals:',
        cheatSheet: 'Cheat sheet:',
        refIonic: 'Ionic:',
        refVariable: 'Variable:',
        refPolyatomic: 'Polyatomic:',
        refMolecular: 'Molecular:',
      },
    },
    level2: {
      ui: {
        greekPrefixes: 'Greek prefixes:',
        typeHere: 'Type the name here...',
        quickRef: 'Quick reference:',
      },
    },
    level3: {
      ui: {
        yourName: 'Your name:',
        selectParts: 'Select parts below...',
        availableParts: 'Available parts:',
        clear: 'Clear',
        namingRules: 'Naming rules',
      },
    },
  },
  pl: {
    game: {
      title: 'Nomenklatura chemiczna',
      subtitle: 'Naucz się nazywać związki chemiczne',
    },
    menu: {
      reset: 'Resetuj',
    },
    levels: {
      level1: {
        name: 'Poziom 1',
        title: 'Podstawowe zasady',
        description: 'Poznaj zasady nazywania związków chemicznych',
      },
      level2: {
        name: 'Poziom 2',
        title: 'Ćwiczenia z przewodnikiem',
        description: 'Ćwicz nazywanie związków chemicznych krok po kroku',
      },
      level3: {
        name: 'Poziom 3',
        title: 'Budowanie nazw',
        description: 'Buduj nazwy chemiczne z części',
      },
    },
    level1: {
      ui: {
        rulesLabel: 'Zasady:',
        examplesLabel: 'Przykłady:',
        remember: 'Pamiętaj:',
        metalsGroups: 'Metale:',
        nonmetalsGroups: 'Niemetale:',
        cheatSheet: 'Ściągawka:',
        refIonic: 'Jonowe:',
        refVariable: 'Zmienne:',
        refPolyatomic: 'Wieloatomowe:',
        refMolecular: 'Molekularne:',
      },
    },
    level2: {
      ui: {
        greekPrefixes: 'Przedrostki greckie:',
        typeHere: 'Wpisz nazwę tutaj...',
        quickRef: 'Krótki przewodnik:',
      },
    },
    level3: {
      ui: {
        yourName: 'Twoja nazwa:',
        selectParts: 'Wybierz części poniżej...',
        availableParts: 'Dostępne części:',
        clear: 'Wyczyść',
        namingRules: 'Zasady nazewnictwa',
      },
    },
  },
});
