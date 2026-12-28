import { Segments } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { parseSmiles } from '@shared/engine/molecule';

import {
  groupFormula,
  NEW_GROUPS,
  productsOf,
  REAGENTS,
  RING_HINT,
  ringName,
  ringRight,
  ringSlip,
  ringWhy,
  type RingAnswer,
  type RingItem,
} from '../data/bensen';
import { groupsOn, landsOn, ringOfSix } from '../engine/ring';
import type { Task } from './Task';
import { Words } from './Words';

const NOTHING: RingAnswer = { group: null, places: [] };

/** A new group on a benzene ring: which one it is, and every place where it mainly lands. */
export function ringTask(item: RingItem): Task<RingAnswer> {
  const mol = parseSmiles(item.smiles);
  const { with: reagent, catalyst } = REAGENTS[item.adds];
  const taken = groupsOn(mol).map(({ at }) => at);
  const free = ringOfSix(mol).filter((_, at) => !taken.includes(at));
  const right = landsOn(mol);
  const there = groupsOn(mol).map(({ atom }) => groupFormula(mol, atom));
  return {
    id: item.id,
    question: `Hvað bætist á hringinn þegar ${reagent} er sett með ${catalyst}, og hvar?`,
    given: (
      <p className="mt-1 text-sm text-warm-700">
        Á hringnum {there.length > 1 ? 'eru' : 'er'} {there.join(' og ')}. Merktu alla staði þar sem
        nýi hópurinn lendir helst.
      </p>
    ),
    hint: RING_HINT,
    empty: NOTHING,
    control: ({ entry: { group, places }, change, answered, out }) => (
      <div>
        {!answered && (
          <Segments
            label="Nýi hópurinn"
            stacked
            columns={4}
            options={NEW_GROUPS.map((each) => ({ value: each, text: each }))}
            value={group}
            onChoose={(next) => change({ group: next })}
          />
        )}
        {out ? (
          <RingProducts item={item} />
        ) : (
          <figure className="mt-2" data-ring>
            <LineView
              mol={mol}
              label={ringName(item)}
              choose={answered ? [] : free}
              chosen={places}
              onTap={(at) =>
                change({
                  places: places.includes(at)
                    ? places.filter((other) => other !== at)
                    : [...places, at],
                })
              }
            />
            <figcaption className="text-center text-xs text-warm-600">
              <Words text={ringName(item)} />
              {answered && group ? ` og nýi hópurinn ${group}` : ''}
            </figcaption>
          </figure>
        )}
      </div>
    ),
    ready: ({ group, places }) => group !== null && places.length > 0,
    right: (entry) => ringRight(item, entry),
    slip: (entry) => ringSlip(item, entry),
    answer: `${item.adds} á ${right.length === 1 ? 'einum stað' : `${['', '', 'tveimur', 'þremur'][right.length]} stöðum`}.`,
    why: ringWhy(item),
  };
}

/** What it makes, a drawing for each place that gives a molecule of its own. */
export function RingProducts({ item }: { item: RingItem }) {
  const products = productsOf(item);
  return (
    <div data-product>
      <p className="text-center text-xs font-semibold text-warm-600">
        {products.length > 1 ? 'Aðalmyndefnin eru tvö' : 'Aðalmyndefnið'}
      </p>
      <div className="flex flex-wrap items-end justify-center gap-x-4">
        {products.map(({ mol, name, place }) => (
          <figure key={name}>
            <LineView mol={mol} label={name} dots={false} compact />
            <figcaption className="text-center text-xs font-semibold text-warm-800">
              <Words text={name} />
              {place && <span className="block font-normal text-warm-600">{place}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
