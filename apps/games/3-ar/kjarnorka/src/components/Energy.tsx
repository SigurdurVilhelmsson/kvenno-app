import { ENERGY } from './colors';

/** Energy on its way out: rays from a point. It is drawn flat, since it is no thing. */
export function Energy({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g stroke={ENERGY} strokeWidth={3} strokeLinecap="round">
      {Array.from({ length: 10 }, (_, i) => {
        const turn = (i * Math.PI) / 5;
        const end = i % 2 === 0 ? r : r * 0.72;
        const at = (far: number) =>
          `${Math.round((x + far * Math.cos(turn)) * 10) / 10} ${Math.round((y + far * Math.sin(turn)) * 10) / 10}`;
        return <path key={i} d={`M${at(r * 0.3)} L${at(end)}`} />;
      })}
    </g>
  );
}
