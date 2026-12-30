import { useKept, useKeptMemo } from '../../hooks/useKept';
import { shuffleArray } from '../../utils';
import type { PracticeRun } from '../Practice';
import { missedPlaces } from '../Practice/runRecord';
import { CountedSection, type SectionProps } from './Section';
import { OneTask, type AnyTask } from './Task';

/** Where the course's games practise a topic. */
export interface Practised {
  /** The game's name and the section's, as its menu shows them. */
  game: string;
  section: string;
  /** The game's file and the section's address in it: `molmassi.html#level2`. */
  href: string;
}

/** One topic of a review: some items of one kind, of which a run asks one. */
export interface ReviewTopic {
  id: string;
  practised: Practised;
  variants: readonly AnyTask[];
}

/**
 * A mixed review: one item from each topic, in a new order each time, and nothing on the item
 * says which topic it is, since choosing the method is the practice. A new run takes the next
 * item of every topic. The result names the section that practises what was missed.
 */
export function ReviewSection({
  title,
  topics,
  ...section
}: SectionProps & { title: string; topics: readonly ReviewTopic[] }) {
  const [round, setRound] = useKept('Review.round', 0);
  const [first] = useKept('Review.first', () =>
    topics.map(({ variants }) => Math.floor(Math.random() * variants.length))
  );
  const order = useKeptMemo('Review.order', () => shuffleArray(topics.map((_, i) => i)), [round]);
  const at = (place: number) => {
    const topic = topics[order[place]];
    return { topic, task: topic.variants[(first[order[place]] + round) % topic.variants.length] };
  };
  return (
    <CountedSection
      {...section}
      title={title}
      total={topics.length}
      onAgain={({ fresh }) => {
        if (fresh) setRound((n) => n + 1);
      }}
      after={(run) => <ToPractise run={run} topicAt={(place) => at(place).topic} />}
    >
      {(run) => <OneTask run={run} task={at(run.index).task} />}
    </CountedSection>
  );
}

/** Links to the sections that practise the missed topics. */
function ToPractise({
  run,
  topicAt,
}: {
  run: PracticeRun;
  topicAt: (place: number) => ReviewTopic;
}) {
  const links = new Map(
    missedPlaces(run.record).map((place) => {
      const { practised } = topicAt(place);
      return [practised.href, practised];
    })
  );
  if (links.size === 0) return null;
  return (
    <div className="space-y-2 text-left" data-to-practise>
      <h2 className="font-bold text-warm-800">Hér er þetta æft</h2>
      <ul className="space-y-1">
        {[...links.values()].map(({ href, game, section }) => (
          <li key={href}>
            <a
              href={href}
              className="inline-block py-1 font-semibold text-kvenno-orange-700 underline underline-offset-2 pointer-coarse:py-3"
            >
              {game}: {section}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
