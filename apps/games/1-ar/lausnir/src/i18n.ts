import { createGameTranslations } from '@shared/hooks/useGameI18n';

/**
 * Solutions (Lausnir) Game Translations
 * Game about molarity, dilution, and solutions
 */
export const gameTranslations = createGameTranslations({
  is: {
    game: {
      title: 'Lausnir',
      subtitle: 'Lærðu um mólstyrk, þynningu og lausnir',
    },
    menu: {
      reset: 'Endurstilla',
    },
    levels: {
      level1: {
        name: 'Stig 1: Hugtök',
        description: 'Sjónræn meðhöndlun - ENGIR útreikningar',
        details:
          'Dragðu, smelltu og sjáðu hvernig styrkur breytist í rauntíma. Byggðu innsæi fyrir M = n/V.',
      },
      level2: {
        name: 'Stig 2: Rökstuðningur',
        description: 'Spáðu fyrir um breytingar - fjölval',
        details: '"Hvað gerist ef...?" spurningar. Notaðu hugtökin sem þú lærðir.',
      },
      level3: {
        name: 'Stig 3: Útreikningar',
        description: 'Reikna styrk með einingagreiningu',
        details:
          'Notaðu umreikningsstuðla og einingagreiningu til að leysa þynningar- og styrkreikningsdæmi.',
      },
    },
  },
  en: {
    game: {
      title: 'Solutions',
      subtitle: 'Learn about molarity, dilution, and solutions',
    },
    menu: {
      reset: 'Reset',
    },
    levels: {
      level1: {
        name: 'Level 1: Concepts',
        description: 'Visual manipulation - NO calculations',
        details:
          'Drag, click and see how concentration changes in real time. Build intuition for M = n/V.',
      },
      level2: {
        name: 'Level 2: Reasoning',
        description: 'Predict changes - multiple choice',
        details: '"What happens if...?" questions. Use the concepts you learned.',
      },
      level3: {
        name: 'Level 3: Calculations',
        description: 'Use formulas to calculate',
        details: 'M₁V₁ = M₂V₂, moles = mass/molar mass. Now you understand WHY they work!',
      },
    },
  },
  pl: {
    game: {
      title: 'Roztwory',
      subtitle: 'Poznaj stężenie molowe, rozcieńczanie i roztwory',
    },
    menu: {
      reset: 'Resetuj',
    },
    levels: {
      level1: {
        name: 'Poziom 1: Pojęcia',
        description: 'Manipulacja wizualna - BEZ obliczeń',
        details:
          'Przeciągaj, klikaj i obserwuj, jak stężenie zmienia się w czasie rzeczywistym. Zbuduj intuicję dla M = n/V.',
      },
      level2: {
        name: 'Poziom 2: Rozumowanie',
        description: 'Przewiduj zmiany - wielokrotny wybór',
        details: 'Pytania "Co się stanie, jeśli...?". Użyj pojęć, których się nauczyłeś.',
      },
      level3: {
        name: 'Poziom 3: Obliczenia',
        description: 'Użyj wzorów do obliczeń',
        details: 'M₁V₁ = M₂V₂, mole = masa/masa molowa. Teraz rozumiesz, DLACZEGO działają!',
      },
    },
  },
});
