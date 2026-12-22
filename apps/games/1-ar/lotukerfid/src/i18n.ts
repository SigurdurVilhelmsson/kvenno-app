import { createGameTranslations } from '@shared/hooks/useGameI18n';

/**
 * Lotukerfið (The Periodic Table) Game Translations
 * Covers element identification, classification, and atomic structure
 */
export const gameTranslations = createGameTranslations({
  is: {
    game: {
      title: 'Lotukerfið',
      subtitle: 'Kynntu þér lotukerfið, frumefni og atómbyggingu',
    },
    menu: {
      level1: {
        title: 'Stig 1: Þekkja frumefni',
        description: 'Finndu frumefni í lotukerfinu og þekktu tákn þeirra',
      },
      level2: {
        title: 'Stig 2: Flokkar og lotubundnir eiginleikar',
        description: 'Flokka frumefni og skilja mynstur lotukerfisins',
      },
      level3: {
        title: 'Stig 3: Atómbygging',
        description: 'Róteindir, nifteindir og rafeindir frumefna',
      },
      resetProgress: 'Endurstilla framvindu',
      resetConfirm: 'Ertu viss um að þú viljir endurstilla framvinduna?',
    },
  },
  en: {
    game: {
      title: 'The Periodic Table',
      subtitle: 'Explore the periodic table, elements, and atomic structure',
    },
    menu: {
      level1: {
        title: 'Level 1: Identify Elements',
        description: 'Find elements in the periodic table and recognize their symbols',
      },
      level2: {
        title: 'Level 2: Groups and Trends',
        description: 'Classify elements and understand periodic table patterns',
      },
      level3: {
        title: 'Level 3: Atomic Structure',
        description: 'Protons, neutrons, and electrons of elements',
      },
      resetProgress: 'Reset progress',
      resetConfirm: 'Are you sure you want to reset all progress?',
    },
  },
  pl: {
    game: {
      title: 'Układ okresowy',
      subtitle: 'Poznaj układ okresowy, pierwiastki i budowę atomu',
    },
    menu: {
      level1: {
        title: 'Poziom 1: Rozpoznaj pierwiastki',
        description: 'Znajdź pierwiastki w układzie okresowym i rozpoznaj ich symbole',
      },
      level2: {
        title: 'Poziom 2: Grupy i trendy',
        description: 'Klasyfikuj pierwiastki i rozumiej wzorce układu okresowego',
      },
      level3: {
        title: 'Poziom 3: Budowa atomu',
        description: 'Protony, neutrony i elektrony pierwiastków',
      },
      resetProgress: 'Resetuj postęp',
      resetConfirm: 'Czy na pewno chcesz zresetować cały postęp?',
    },
  },
});
