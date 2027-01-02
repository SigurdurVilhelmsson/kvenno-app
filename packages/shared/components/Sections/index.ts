/**
 * What a game made of a Kanna, counted sections and a mixed practice is put together from.
 * Written for Lífræn efnahvörf and moved here when the elective's other games came to need the
 * same. Not in the components' barrel, so that a game that does not use it does not carry it.
 */
export {
  CountedSection,
  TeachingPage,
  usePerItem,
  verdictLines,
  type SectionProps,
} from './Section';
export { anyTask, OneTask, type AnyTask, type ControlProps, type Task } from './Task';
export { choiceTask } from './choiceTask';
export { numberTask, type NumberItem } from './numberTask';
export { textTask, type TextItem } from './textTask';
export {
  blanksTask,
  commonFactor,
  equationTask,
  equationText,
  type Blank,
  type BlanksItem,
} from './blanksTask';
export { ReviewSection, type Practised, type ReviewTopic } from './Review';
export type { ChoiceItem } from './choice';
export {
  KannaCard,
  MenuPart,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
  type SectionsProgress,
} from './menu';
export { RuleQuestion, type Rule } from './RuleQuestion';
export { Words } from './Words';
export { threeFigures, twoFigures, workedTarget } from './worked';
