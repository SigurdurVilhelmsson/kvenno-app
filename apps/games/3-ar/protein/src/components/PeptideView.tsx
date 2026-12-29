import { useMemo, type ReactNode } from 'react';

import type { Amino, ClassId, Form } from '../engine/amino';
import { AT_SEVEN, boxOf, draw, type Bond, type Drawing, type Part } from '../engine/drawing';

const LINE = 'stroke-warm-600';
const LETTER = 14;
const PAD = 4;

/** What stands behind a side chain once its class may be seen. */
export const CLASS_TINT: Record<ClassId, string> = {
  oskautud: '#fde68a',
  skautud: '#bae6fd',
  sur: '#fecaca',
  basisk: '#c7d2fe',
};

function BondLine({ from, to, double = false, cut: [near, far] }: Bond) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const unit = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const a = { x: from.x + unit.x * near, y: from.y + unit.y * near };
  const b = { x: to.x - unit.x * far, y: to.y - unit.y * far };
  return (double ? [-2.4, 2.4] : [0]).map((by) => (
    <line
      key={by}
      x1={a.x - unit.y * by}
      y1={a.y + unit.x * by}
      x2={b.x - unit.y * by}
      y2={b.y + unit.x * by}
      strokeWidth={2}
      strokeLinecap="round"
      className={LINE}
    />
  ));
}

/** The drawing alone, on the ground of whoever draws it. */
export function PeptideLines({ letters, bonds, rings }: Drawing) {
  return (
    <>
      {bonds.map((bond) => (
        <BondLine key={bond.id} {...bond} />
      ))}
      {rings.map(({ center, r }) => (
        <circle
          key={`${center.x}`}
          cx={center.x}
          cy={center.y}
          r={r}
          fill="none"
          strokeWidth={1.8}
          className={LINE}
        />
      ))}
      {letters.map(({ id, at, text, anchor }) => (
        <text
          key={id}
          x={at.x + (anchor === 'middle' ? 0 : LETTER * 0.39 * (anchor === 'start' ? -1 : 1))}
          y={at.y + LETTER * 0.36}
          textAnchor={anchor}
          fontSize={LETTER}
          fontWeight={700}
          className="fill-warm-900"
        >
          {text}
        </text>
      ))}
    </>
  );
}

/** Where a drawing's side chain and its other parts stand, one box for each. */
export const partBox = (drawing: Drawing, part: Part, of: number) =>
  boxOf(
    drawing.letters.filter((letter) => letter.part === part && letter.of === of),
    part === 'side' ? drawing.rings.filter((ring) => ring.of === of) : []
  );

export interface PeptideViewProps {
  peptide: readonly Amino[];
  /** What the drawing shows, for a screen reader. */
  label: string;
  /** The form it is in. Without it, the one at pH 7. */
  form?: Form;
  /** Drawn with the amine end on the right. */
  turned?: boolean;
  /** Colours the ground behind each side chain by its class. */
  tinted?: boolean;
  /** Drawn this much larger where there is room, for a drawing that is pressed. */
  scale?: number;
  /** Laid over the drawing, in its own coordinates turned into shares of its size. */
  children?: (drawing: Drawing, place: (box: Box) => Placed) => ReactNode;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
type Placed = Record<'left' | 'top' | 'width' | 'height', string>;

/**
 * An amino acid or a peptide as the course's book draws it. It is as large as it was drawn, and
 * smaller only where the page is narrower.
 */
export function PeptideView({
  peptide,
  label,
  form,
  turned = false,
  tinted = false,
  scale = 1,
  children,
}: PeptideViewProps) {
  const drawing = useMemo(() => draw(peptide, { form, turned }), [peptide, form, turned]);
  const box = useMemo(() => {
    const tight = boxOf(drawing.letters, drawing.rings);
    return {
      left: tight.left - PAD,
      top: tight.top - PAD,
      width: tight.width + 2 * PAD,
      height: tight.height + 2 * PAD,
    };
  }, [drawing]);
  const share = (value: number, of: number) => `${((value / of) * 100).toFixed(2)}%`;
  const place = (part: Box): Placed => ({
    left: share(part.left - box.left, box.width),
    top: share(part.top - box.top, box.height),
    width: share(part.width, box.width),
    height: share(part.height, box.height),
  });
  return (
    <div
      className="relative mx-auto max-w-full"
      style={{ width: box.width * scale, aspectRatio: `${box.width} / ${box.height}` }}
      {...(children ? { role: 'group', 'aria-label': label } : {})}
      data-peptide
    >
      <svg
        {...(children ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
        viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`}
        className="block h-full w-full"
      >
        {tinted &&
          peptide.map((amino, of) => {
            const side = partBox(drawing, 'side', of);
            return (
              <rect
                key={of}
                x={side.left}
                y={side.top}
                width={side.width}
                height={side.height}
                rx={8}
                fill={CLASS_TINT[amino.class]}
              />
            );
          })}
        <PeptideLines {...drawing} />
      </svg>
      {children?.(drawing, place)}
    </div>
  );
}

/** Each side chain as it is read out: its letters from the chain outwards. */
export const sideInWords = (amino: Amino, held = AT_SEVEN(amino).side): string => {
  const texts = SIDE_WORDS[amino.id];
  return texts ? texts(held) : amino.name;
};
const SIDE_WORDS: Record<string, (held: boolean) => string> = {
  gly: () => 'H',
  ala: () => 'CH₃',
  val: () => 'CH(CH₃)₂',
  ile: () => 'CH(CH₃)CH₂CH₃',
  phe: () => 'CH₂ og bensenhringur',
  tyr: () => 'CH₂ og bensenhringur með OH',
  ser: () => 'CH₂OH',
  thr: () => 'CH(OH)CH₃',
  cys: () => 'CH₂SH',
  asn: () => 'CH₂CONH₂',
  gln: () => 'CH₂CH₂CONH₂',
  asp: (held) => (held ? 'CH₂COOH' : 'CH₂COO⁻'),
  glu: (held) => (held ? 'CH₂CH₂COOH' : 'CH₂CH₂COO⁻'),
  arg: () => '(CH₂)₃NHC(NH₂)NH₂⁺',
  lys: (held) => (held ? '(CH₂)₄NH₃⁺' : '(CH₂)₄NH₂'),
};

/** An amino acid's drawing in words, without its name: the drawing is often what is asked about. */
export const aminoInWords = (amino: Amino, form: Form = AT_SEVEN(amino)): string =>
  `${form.amine ? 'NH₃⁺' : 'NH₂'} og ${form.acid ? 'COOH' : 'COO⁻'}. Hliðarkeðja: ${sideInWords(amino, form.side)}.`;

/** A peptide's drawing in words, in the order it is drawn. */
export function peptideInWords(peptide: readonly Amino[], turned = false): string {
  const sides = peptide.map((amino) => sideInWords(amino));
  const ends = ['NH₃⁺', 'COO⁻'];
  if (turned) {
    sides.reverse();
    ends.reverse();
  }
  return `Peptíð teiknað frá vinstri. Endinn til vinstri er ${ends[0]}. Hliðarkeðjur: ${sides.join(', ')}. Endinn til hægri er ${ends[1]}.`;
}
