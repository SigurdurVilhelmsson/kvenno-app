import { OptionList, Segments } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { type ControlProps, type Task, Words } from '@shared/components/Sections';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { useKeptMemo } from '@shared/hooks';
import { shuffleArray } from '@shared/utils';

import {
  AGENTS,
  KINDS,
  kindOf,
  REDOX_HINT,
  redoxOptions,
  redoxRight,
  redoxSlip,
  redoxWhy,
  type RedoxAnswer,
  type RedoxItem,
} from '../data/redox';

const NOTHING: RedoxAnswer = { kind: null, product: null };

/**
 * An oxidation or a reduction: which of the two it is, if any, and what it makes. The mixed
 * practice has asked which by then, so there it stands answered.
 */
export function redoxTask(item: RedoxItem, { askKind = true } = {}): Task<RedoxAnswer> {
  const mol = parseSmiles(item.smiles);
  const name = nameMolecule(mol).name;
  const right = redoxOptions(item).find((option) => option.right)!;
  const kind = KINDS.find(({ value }) => value === kindOf(item))!.text;
  return {
    id: item.id,
    question: `Efnið ${name} er sett með ${AGENTS[item.agent]}. Hvað verður um það?`,
    given: (
      <div className="mt-1">
        <LineView mol={mol} label={name} dots={false} />
      </div>
    ),
    hint: REDOX_HINT,
    empty: askKind ? NOTHING : { kind: kindOf(item), product: null },
    control: (props) => <Control key={item.id} item={item} askKind={askKind} {...props} />,
    ready: ({ kind: chosen, product }) => chosen !== null && product !== null,
    right: (entry) => redoxRight(item, entry),
    slip: (entry) => redoxSlip(item, entry),
    answer: !right.mol
      ? 'Ekkert hvarf.'
      : askKind
        ? `${right.name}, ${kind.toLowerCase()}.`
        : `${right.name}.`,
    why: redoxWhy(item),
  };
}

function Control({
  item,
  askKind,
  entry: { kind, product },
  change,
  answered,
}: { item: RedoxItem; askKind: boolean } & ControlProps<RedoxAnswer>) {
  // In a fresh order each time, with no reaction last.
  const options = useKeptMemo(
    'Control.options',
    () => {
      const drawn = redoxOptions(item);
      return [
        ...shuffleArray(drawn.filter(({ mol }) => mol !== null)),
        ...drawn.filter(({ mol }) => mol === null),
      ].map(({ id, mol, name }) => ({
        id,
        label: mol ? (
          <span className="flex flex-col items-center">
            <span className="block origin-center phone:-my-3 phone:scale-90">
              <LineView mol={mol} label="" dots={false} compact />
            </span>
            <span className="relative text-xs font-semibold" data-product-name>
              <Words text={name} />
            </span>
          </span>
        ) : (
          <span className="text-sm" data-product-name>
            {name}
          </span>
        ),
      }));
    },
    [item]
  );
  return (
    <div>
      <OptionList
        className="grid grid-cols-2 gap-2"
        centered
        label="Hvað myndast?"
        options={options}
        selected={product}
        onSelect={(id) => change({ product: id })}
        disabled={answered}
      />
      {askKind && (
        <div className="mt-3">
          {answered ? (
            <p className="text-center text-sm text-warm-700">
              Þú valdir{' '}
              <strong>{KINDS.find(({ value }) => value === kind)!.text.toLowerCase()}</strong>.
            </p>
          ) : (
            <Segments
              label="Þetta er"
              options={[...KINDS]}
              value={kind}
              onChoose={(next) => change({ kind: next })}
            />
          )}
        </div>
      )}
    </div>
  );
}
