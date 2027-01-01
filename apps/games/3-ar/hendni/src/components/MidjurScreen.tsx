import { InfoBox } from '@shared/components';
import { FischerView, fischerInWords, LineView } from '@shared/components/LineDrawing';
import { versionAt } from '@shared/components/Practice/useVersions';
import {
  anyTask,
  CountedSection,
  OneTask,
  TeachingPage,
  Words,
  type ControlProps,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';
import { centresOf } from '@shared/engine/chirality';
import { parseSmiles } from '@shared/engine/molecule';

import { OTHER_MOLECULES_NOTE } from '../data/hopar';
import {
  CENTRE_HINT,
  CENTRE_ROUNDS,
  centresInWords,
  FISCHER_NOTE,
  marksRight,
  marksSlip,
  MIDJUR_TITLE,
  moleculeOf,
  type CentreItem,
  type Marks,
} from '../data/midjur';

const NOTHING: Marks = { marked: [], none: false };

function centreTask(item: CentreItem): Task<Marks> {
  return {
    id: item.id,
    question: 'Merktu allar hendnimiðjur í sameindinni.',
    given:
      'drawing' in item ? <p className="mt-1 text-sm text-warm-700">{FISCHER_NOTE}</p> : undefined,
    hint: CENTRE_HINT,
    empty: NOTHING,
    control: (props) => <Drawing item={item} {...props} />,
    ready: ({ marked, none }) => none || marked.length > 0,
    right: (entry) => marksRight(item, entry),
    slip: (entry) => marksSlip(item, entry),
    answer: centresInWords(item),
    why: item.why,
  };
}

function Drawing({
  item,
  entry: { marked, none },
  change,
  answered,
  out,
}: { item: CentreItem } & ControlProps<Marks>) {
  const mol = moleculeOf(item);
  const drawn = {
    marked: new Set(out ? [] : marked),
    starred: new Set(out ? centresOf(mol) : []),
    onTap: answered
      ? undefined
      : (id: number) =>
          change({
            marked: marked.includes(id) ? marked.filter((other) => other !== id) : [...marked, id],
            none: false,
          }),
  };
  return (
    <>
      <figure data-marking>
        {'drawing' in item ? (
          <FischerView
            drawing={item.drawing}
            label={`${item.name}. ${fischerInWords(item.drawing)}`}
            {...drawn}
          />
        ) : (
          <LineView mol={mol} label={item.name} {...drawn} />
        )}
        <figcaption className="text-center text-xs text-warm-600">
          <Words text={item.name} />
        </figcaption>
      </figure>
      <button
        type="button"
        aria-pressed={none}
        disabled={answered}
        onClick={() => change({ marked: [], none: !none })}
        className={`mx-auto mt-2 block min-h-11 w-full max-w-sm rounded-lg border-2 px-3 text-sm font-semibold transition-colors ${
          none
            ? 'border-kvenno-orange bg-orange-50 text-warm-900'
            : 'border-warm-200 bg-white text-warm-700'
        } ${answered ? '' : 'hover:border-warm-400'}`}
      >
        Engin hendnimiðja
      </button>
    </>
  );
}

const ROUNDS = CENTRE_ROUNDS.map((items) => items.map((item) => anyTask(centreTask(item))));

/** Hendnimiðjur: every centre marked, in line drawings and then in Fischer drawings. */
export function MidjurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={MIDJUR_TITLE}
      total={ROUNDS[0].length}
      versions="hendni-midjur"
      after={() => <p className="mt-4 text-sm text-warm-700">{OTHER_MOLECULES_NOTE}</p>}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run, round) => <OneTask run={run} task={versionAt(ROUNDS, round)[run.index]} />}
    </CountedSection>
  );
}

const EXAMPLE = parseSmiles('CC(=O)C(C)CCC');

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Útilokaðu flest kolefnin strax"
      onStart={onStart}
      words={
        <>
          <p>
            Hendnimiðja er kolefni með fjóra ólíka hópa. Í stórri sameind eru mörg kolefni, en fæst
            þeirra koma til greina.
          </p>
          <InfoBox heading="Kolefni er ekki hendnimiðja ef">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>
                það er í tvítengi, þrítengi eða bensenhring, því að þá ber það færri en fjóra hópa
              </li>
              <li>það ber tvö eða þrjú vetni, því að þá eru tveir hópanna eins</li>
            </ul>
          </InfoBox>
          <p>Skoðaðu svo kolefnin sem eftir eru, eitt í einu, og berðu hópana saman.</p>
        </>
      }
      beside={
        <InfoBox heading="Dæmi: 3-metýlhexan-2-on">
          <LineView
            mol={EXAMPLE}
            label="3-metýlhexan-2-on, kolefni 3 er hendnimiðja"
            starred={new Set(centresOf(EXAMPLE))}
          />
          <p className="mt-2 text-sm text-warm-700">
            Kolefni 2 er í tvítengi. Öll hin nema kolefni 3 bera tvö eða þrjú vetni. Á kolefni 3 eru
            H, CH₃, COCH₃ og própýl.
          </p>
        </InfoBox>
      }
    />
  );
}
