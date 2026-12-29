import { PART_WORDS, PARTS } from '../data/amino';
import { peptideBonds } from '../data/peptid';
import type { Amino } from '../engine/amino';
import { chainBond, type ChainBond, type Part } from '../engine/drawing';
import { partBox, PeptideView } from './PeptideView';

const RING = {
  right: 'border-teal-700 bg-teal-700/20',
  on: 'border-kvenno-orange bg-kvenno-orange/20',
  off: 'border-dashed border-transparent hover:border-teal-700 enabled:border-warm-300',
};

/** An amino acid whose four parts can each be pressed. */
export function PressableParts({
  amino,
  picked,
  settled,
  onPick,
}: {
  amino: Amino;
  picked: Part | null;
  /** The answer, once it may be shown. */
  settled: Part | null;
  onPick?: (part: Part) => void;
}) {
  return (
    <PeptideView peptide={[amino]} label="Amínósýra teiknuð í fjórum hlutum" scale={1.4}>
      {(drawing, place) =>
        PARTS.map((part) => {
          const box = partBox(drawing, part, 0);
          const grown = {
            left: box.left - 1,
            top: box.top - 3,
            width: box.width + 2,
            height: box.height + 6,
          };
          const right = settled === part;
          const on = settled === null && picked === part;
          return (
            <button
              key={part}
              type="button"
              data-part={part}
              aria-label={PART_WORDS[part]}
              aria-pressed={on || right}
              disabled={!onPick}
              onClick={() => onPick?.(part)}
              className={`absolute rounded-lg border-2 ${right ? RING.right : on ? RING.on : RING.off}`}
              style={place(grown)}
            />
          );
        })
      }
    </PeptideView>
  );
}

const BOND_WORDS: Record<ChainBond, string> = {
  'n-a': 'á milli N og miðkolefnis',
  'a-c': 'á milli miðkolefnis og C í C=O',
  oxo: 'á milli C og O',
  peptid: 'á milli C í C=O og N í næstu amínósýru',
};

/** A peptide whose bonds along the chain can each be pressed. */
export function PeptideBonds({
  peptide,
  marked,
  settled,
  onTap,
}: {
  peptide: readonly Amino[];
  marked: readonly string[];
  /** The peptide bonds are shown. */
  settled: boolean;
  onTap?: (bond: string) => void;
}) {
  const answers = settled ? peptideBonds(peptide) : [];
  return (
    <PeptideView
      peptide={peptide}
      label="Þrípeptíð þar sem ýta má á hvert tengi í stofninum"
      scale={1.4}
    >
      {(drawing, place) => (
        <div className="absolute inset-0" data-marking>
          {drawing.bonds.map(({ id, from, to }) => {
            const bond = chainBond(id);
            if (!bond) return null;
            const right = answers.includes(id);
            const on = marked.includes(id);
            const x = (from.x + to.x) / 2;
            const y = (from.y + to.y) / 2;
            const flat = from.y === to.y;
            const size = flat ? { width: 26, height: 28 } : { width: 26, height: 22 };
            return (
              <button
                key={id}
                type="button"
                data-bond={id}
                aria-pressed={on || right}
                aria-label={`Amínósýra ${Number(id.replace(/\D/g, '')) + 1}, tengi ${BOND_WORDS[bond]}`}
                disabled={!onTap}
                onClick={() => onTap?.(id)}
                className={`absolute rounded-full border-2 ${right ? RING.right : on ? RING.on : RING.off}`}
                style={place({
                  left: x - size.width / 2,
                  top: y - size.height / 2,
                  ...size,
                })}
              />
            );
          })}
        </div>
      )}
    </PeptideView>
  );
}
