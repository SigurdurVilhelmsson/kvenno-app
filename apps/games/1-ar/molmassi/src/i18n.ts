import { createGameTranslations } from '@shared/hooks/useGameI18n';

/**
 * Mólhugtakið (The Mole Concept) Game Translations
 * Covers molar mass calculation, mole conversions, and combined practice
 */
export const gameTranslations = createGameTranslations({
  is: {
    game: {
      title: 'Mólhugtakið',
      subtitle: 'Lærðu um mólmassa, mól-umbreytingar og tölu Avogadros',
    },
    menu: {
      level1: {
        title: 'Stig 1: Mólmassi',
        description: 'Reikna mólmassa úr efnaformúlu',
      },
      level2: {
        title: 'Stig 2: Mól-umbreytingar',
        description: 'Umbreyta milli gramma, móla og sameinda',
      },
      level3: {
        title: 'Stig 3: Samþætt æfing',
        description: 'Fjölþrepa verkefni sem sameina alla þætti',
      },
      resetProgress: 'Endurstilla framvindu',
      resetConfirm: 'Ertu viss um að þú viljir endurstilla framvinduna?',
    },
  },
  en: {
    game: {
      title: 'The Mole Concept',
      subtitle: "Learn about molar mass, mole conversions, and Avogadro's number",
    },
    menu: {
      level1: {
        title: 'Level 1: Molar Mass',
        description: 'Calculate molar mass from chemical formulas',
      },
      level2: {
        title: 'Level 2: Mole Conversions',
        description: 'Convert between grams, moles, and molecules',
      },
      level3: {
        title: 'Level 3: Combined Practice',
        description: 'Multi-step problems combining all concepts',
      },
      resetProgress: 'Reset progress',
      resetConfirm: 'Are you sure you want to reset all progress?',
    },
  },
  pl: {
    game: {
      title: 'Pojęcie mola',
      subtitle: 'Naucz się o masie molowej, przeliczeniach i liczbie Avogadra',
    },
    menu: {
      level1: {
        title: 'Poziom 1: Masa molowa',
        description: 'Oblicz masę molową ze wzoru chemicznego',
      },
      level2: {
        title: 'Poziom 2: Przeliczenia',
        description: 'Przeliczaj między gramami, molami i cząsteczkami',
      },
      level3: {
        title: 'Poziom 3: Ćwiczenia łączone',
        description: 'Wieloetapowe zadania łączące wszystkie pojęcia',
      },
      resetProgress: 'Resetuj postęp',
      resetConfirm: 'Czy na pewno chcesz zresetować cały postęp?',
    },
  },
});
