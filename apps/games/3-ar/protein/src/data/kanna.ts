import type { PredictionOption } from '@shared/components';
import type { Rule } from '@shared/components/Sections';

import type { Beads } from '../engine/fold';

export const KANNA_TITLE = 'Keðja í vatni';

/** The model chain: `true` is a non-polar side chain, which water does not pull on. */
export const BEADS: Beads = [true, false, false, true, false, false, true, false];

/** So few sides of the non-polar beads face water once the chain has gathered them. */
export const GOAL = 3;
/** After so many turns the page offers to show one way. */
export const STUCK_AFTER = 10;
/** One way there from the straight chain. */
export const ONE_WAY: readonly number[] = [1, 2, 4, 5];

export const FOLD = {
  heading: 'Beygðu keðjuna',
  body: `Hver kúla er ein amínósýra í próteini. Vatn laðast að bláu kúlunum en ekki að þeim gulu. Ýttu á kúlu til að beygja keðjuna þar. Fækkaðu gulu hliðunum sem snúa að vatni niður í {${GOAL}}.`,
  model: 'Þetta er líkan. Raunveruleg keðja er miklu lengri og beygist í allar áttir.',
  question: 'Hvar eru gulu kúlurnar nú?',
  rules: [
    {
      id: 'yst',
      text: 'Yst, eins langt hver frá annarri og hægt er',
      reply: 'Skoðaðu bilið á milli gulu kúlnanna. Var það stærra í beinu keðjunni eða núna?',
    },
    {
      id: 'saman',
      text: 'Saman, þar sem vatnið nær síst til þeirra',
      reply: null,
    },
    {
      id: 'jafnt',
      text: 'Dreifðar jafnt innan um þær bláu',
      reply: 'Skoðaðu hvaða kúlur snertast núna sem voru langt hver frá annarri í byrjun.',
    },
  ] satisfies Rule[],
  found:
    'Óskautaðar hliðarkeðjur safnast saman inni í próteininu og skautaðar og hlaðnar snúa út í vatnið. Þetta kallast {vatnsfælin hrif} og ræður mestu um það hvernig prótein leggst saman.',
};

export const MEMBRANE = {
  setup:
    'Sum prótein eru í miðri frumuhimnu. Þar er ekkert vatn, aðeins óskautaðir halar fosfólípíða. Gulu kúlurnar eru óskautaðar og þær bláu skautaðar.',
  question: 'Hvernig snýr prótein kúlunum þar?',
  options: [
    { id: 'eins', label: 'Eins og í vatni: gular inn og bláar út' },
    { id: 'ofugt', label: 'Öfugt við það: gular út og bláar inn' },
    { id: 'sama', label: 'Það skiptir ekki máli' },
  ] satisfies PredictionOption[],
  outcome: 'ofugt',
  explanation:
    'Óskautuðu hliðarkeðjurnar snúa út að óskautuðum hölunum. Skautuðu hliðarkeðjurnar eru inni í miðju og þar geta verið göng fyrir vatn eða jónir. Umhverfið ræður því hvernig keðjan leggst saman.',
};

export const PATCH = {
  setup:
    'Þetta prótein er í vatni og allar kúlur á yfirborði þess eru bláar. Í einni gerð próteinsins hefur ein þeirra breyst í gula. Margar slíkar sameindir eru í sama vatninu.',
  question: 'Hvað gera sameindirnar með gula blettinn?',
  options: [
    { id: 'ekkert', label: 'Þær dreifast um vatnið eins og áður' },
    { id: 'saman', label: 'Þær festast saman á gulu blettunum' },
    { id: 'opnast', label: 'Þær rakna sundur í beinar keðjur' },
  ] satisfies PredictionOption[],
  outcome: 'saman',
  explanation:
    'Gulur blettur á yfirborðinu lendir á móti gulum bletti á næstu sameind, þar sem vatnið nær ekki til þeirra. Ein amínósýra af mörgum hundruðum getur þannig breytt því hvernig prótein hegðar sér.',
};

export const SUMMARY =
  'Í vatni safnast óskautaðar hliðarkeðjur saman inni í próteininu. Í himnu snúa þær út. Þess vegna skiptir öllu máli hvaða hliðarkeðjur eru í próteininu og í hvaða röð þær eru.';
