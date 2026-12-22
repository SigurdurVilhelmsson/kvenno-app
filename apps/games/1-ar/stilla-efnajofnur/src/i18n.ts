import { createGameTranslations } from '@shared/hooks/useGameI18n';

/**
 * Stilla efnajöfnur (Balance Equations) Game Translations
 * Covers balancing chemical equations at three difficulty tiers.
 */
export const gameTranslations = createGameTranslations({
  is: {
    game: {
      title: 'Stilla efnajöfnur',
      subtitle: 'Lærðu að stilla efnajöfnur - undirstaða hlutfallaefnafræði',
    },
    menu: {
      level1: {
        title: 'Stig 1: Einfaldar jöfnur',
        description: 'Stilla einfaldar efnajöfnur með litlum stuðlum',
      },
      level2: {
        title: 'Stig 2: Miðlungs jöfnur',
        description:
          'Jöfnur með fleiri frumefnum og stærri stuðlum. Notaðu lægstu heilu tölurnar sem ganga upp.',
      },
      level3: {
        title: 'Stig 3: Erfiðar jöfnur',
        description:
          'Brunajöfnur, einföld skiptihvörf og flóknari jöfnur. Notaðu lægstu heilu tölurnar sem ganga upp.',
      },
      resetProgress: 'Endurstilla framvindu',
      resetConfirm: 'Ertu viss um að þú viljir endurstilla framvinduna?',
    },
  },
  en: {
    game: {
      title: 'Balance Equations',
      subtitle: 'Learn to balance chemical equations - the foundation of stoichiometry',
    },
    menu: {
      level1: {
        title: 'Level 1: Simple Equations',
        description: 'Balance simple chemical equations with small coefficients',
      },
      level2: {
        title: 'Level 2: Medium Equations',
        description: 'Equations with more elements and larger coefficients',
      },
      level3: {
        title: 'Level 3: Hard Equations',
        description: 'Combustion, displacement and complex equations',
      },
      resetProgress: 'Reset progress',
      resetConfirm: 'Are you sure you want to reset all progress?',
    },
  },
  pl: {
    game: {
      title: 'Równoważenie równań',
      subtitle: 'Naucz się równoważyć równania chemiczne - podstawa stechiometrii',
    },
    menu: {
      level1: {
        title: 'Poziom 1: Proste równania',
        description: 'Równoważ proste równania z małymi współczynnikami',
      },
      level2: {
        title: 'Poziom 2: Średnie równania',
        description: 'Równania z większą liczbą pierwiastków i współczynników',
      },
      level3: {
        title: 'Poziom 3: Trudne równania',
        description: 'Spalanie, wymiana i złożone równania',
      },
      resetProgress: 'Resetuj postęp',
      resetConfirm: 'Czy na pewno chcesz zresetować cały postęp?',
    },
  },
});
