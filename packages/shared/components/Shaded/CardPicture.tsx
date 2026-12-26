import type { ReactNode } from 'react';

import { ballCss } from './shade';

/** One thing in the picture that has a name under it: a glass, a moment. */
export interface PictureColumn {
  /** Its middle, in the drawing's own coordinates. */
  at: number;
  name: ReactNode;
  /** A reading under the name. */
  value?: ReactNode;
  /** What stands here is what the student is asked about: its reading is a question mark. */
  asked?: boolean;
}

/** Words that stand in the drawing itself, such as what is poured in. */
export interface PictureNote {
  x: number;
  y: number;
  text: ReactNode;
}

/** One line of the key: a particle and what it is called. */
export interface PictureKey {
  color: string;
  /** The ball's outline, where the drawing gives it one. */
  edge?: string;
  name: ReactNode;
}

interface CardPictureProps {
  /** The drawing's size in its own units. */
  width: number;
  height: number;
  /** What it shows, for a screen reader, the open part included (`það sem spurt er um`). */
  label: string;
  columns?: PictureColumn[];
  /** The columns are moments: they stand on a line of time. */
  timeline?: boolean;
  notes?: PictureNote[];
  keys?: PictureKey[];
  /** Room for this many keys' lines from the start, so an answer that adds some moves nothing. */
  keyLines?: number;
  /** The SVG's content. */
  children: ReactNode;
}

/**
 * The frame of a picture on an introduction card (docs/drawing-style.md): the drawing, the names
 * and readings under it and the key to its particles. The words are the page's own text laid over
 * the drawing, so they are as easy to read on a phone, where the drawing is two thirds the size.
 */
export function CardPicture({
  width,
  height,
  label,
  columns = [],
  timeline = false,
  notes = [],
  keys = [],
  keyLines = keys.length > 0 ? 1 : 0,
  children,
}: CardPictureProps) {
  const share = (at: number, of: number) => `${(at / of) * 100}%`;
  const readings = columns.some((c) => c.value !== undefined);
  return (
    <figure data-card-picture>
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full"
          role="img"
          aria-label={label}
        >
          {children}
        </svg>
        {notes.map((note, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center text-sm font-semibold leading-tight text-warm-800 phone:text-xs"
            style={{ left: share(note.x, width), top: share(note.y, height) }}
          >
            {note.text}
          </span>
        ))}
      </div>
      {columns.length > 0 && (
        <figcaption
          aria-hidden="true"
          className={`relative mt-1 text-center text-sm text-warm-700 phone:text-xs ${
            timeline
              ? 'h-13 phone:h-11'
              : readings
                ? 'h-[2.2rem] phone:h-[1.9rem]'
                : 'h-[1.1rem] phone:h-[0.95rem]'
          }`}
        >
          {timeline && <span className="absolute inset-x-3 top-[5px] h-0.5 rounded bg-warm-300" />}
          {columns.map((column, i) => {
            const { asked = false } = column;
            return (
              <span
                key={i}
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
                style={{ left: share(column.at, width) }}
              >
                {timeline && (
                  <span
                    className={`mx-auto mb-0.5 block h-3 w-3 rounded-full ${
                      asked ? 'bg-kvenno-orange' : 'bg-warm-600'
                    }`}
                  />
                )}
                <span className="block leading-tight">{column.name}</span>
                {column.value !== undefined && (
                  <span
                    className={`block font-bold leading-tight ${
                      asked ? 'text-kvenno-orange-700' : 'text-warm-900'
                    }`}
                  >
                    {column.value}
                  </span>
                )}
              </span>
            );
          })}
        </figcaption>
      )}
      {keyLines > 0 && (
        <div
          className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-sm leading-5 text-warm-700 phone:mt-1 phone:gap-x-3 phone:text-xs phone:leading-4"
          style={{ minHeight: `calc(${keyLines} * 1lh)` }}
          data-picture-key
        >
          {keys.map((key, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  background: ballCss(key.color),
                  boxShadow: key.edge ? `0 0 0 1px ${key.edge}` : undefined,
                }}
              />
              {key.name}
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}

/** The arrow from one state to the next: what is done to the first gives the second. */
export function Becomes({ x, y, length = 44 }: { x: number; y: number; length?: number }) {
  const end = x + length / 2;
  return (
    <path
      d={`M${x - length / 2} ${y} H${end} M${end - 8} ${y - 6} L${end} ${y} L${end - 8} ${y + 6}`}
      fill="none"
      stroke="#7a7168"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
