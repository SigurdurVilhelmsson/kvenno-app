import { WATER, liquid, matte, surface } from './shade';

/** The liquid when a solid has formed in it: clouded grey, so that white grains show. */
const CLOUDED = '#93a3ad';
const GRAIN = '#f3f6f8';
const GRAINS = [
  [8, 11.5],
  [13, 11],
  [17, 13.5],
  [10.5, 15.2],
  [15, 16.8],
  [6.6, 16.8],
];

export type GlassMarkState = 'empty' | 'clear' | 'cloudy';

/**
 * A small glass that says what came of mixing two solutions, for a table or a key: empty when it
 * is still to be mixed, clear, or with a precipitate. The two kinds differ in shape as well as in
 * colour: a clouded glass is darker, with white grains in the liquid and a layer on the bottom, and
 * a clear one has neither, so they are told apart in greyscale too. The solid is always the same
 * white, so a mark never says which solid it is.
 */
export function GlassMark({
  state,
  className = '',
}: {
  state: GlassMarkState;
  className?: string;
}) {
  const color = state === 'cloudy' ? CLOUDED : WATER;
  return (
    <svg viewBox="0 0 24 26" className={className} aria-hidden="true" data-glass={state}>
      {state !== 'empty' && (
        <>
          <path
            d="M3.8 8 H20.2 V21 Q20.2 24.2 17 24.2 H7 Q3.8 24.2 3.8 21 Z"
            fill={liquid(color)}
          />
          <ellipse cx="12" cy="8" rx="8.2" ry="1.2" fill={surface(color)} />
        </>
      )}
      {state === 'cloudy' && (
        <>
          <path
            d="M3.8 20 Q12 18.6 20.2 20 V21 Q20.2 24.2 17 24.2 H7 Q3.8 24.2 3.8 21 Z"
            fill={matte(GRAIN)}
          />
          {GRAINS.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.15" fill={GRAIN} />
          ))}
        </>
      )}
      {state !== 'empty' && (
        <rect x="5.4" y="5" width="1.3" height="14" rx="0.65" fill="#ffffff" opacity="0.7" />
      )}
      <path
        d="M3.5 3 V21 Q3.5 24.5 7 24.5 H17 Q20.5 24.5 20.5 21 V3"
        fill="none"
        stroke={state === 'empty' ? '#c9c1b8' : '#5f7784'}
        strokeWidth="1.2"
        strokeDasharray={state === 'empty' ? '2 1.6' : undefined}
      />
    </svg>
  );
}
