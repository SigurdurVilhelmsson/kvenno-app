import {
  Ball,
  Becomes,
  CardPicture,
  NEUTRON_COLOR,
  Nucleus,
  NucleusKey,
  NuclideText,
} from '@shared/components';

const W = 380;

/** A neutron splits a heavy nucleus, and two light ones become one. */
export function HvarfPicture() {
  return (
    <div className="mx-auto max-w-md space-y-3">
      <CardPicture
        width={W}
        height={112}
        label="Nifteind stefnir á úrankjarna. Hann klofnar í tvo meðalstóra kjarna og þrjár nifteindir."
        columns={[
          { at: 92, name: <NuclideText text="²³⁵₉₂U" /> },
          { at: 232, name: <NuclideText text="¹⁴¹₅₆Ba" /> },
          { at: 318, name: <NuclideText text="⁹²₃₆Kr" /> },
        ]}
      >
        <Ball x={16} y={56} r={6} color={NEUTRON_COLOR} />
        <path d="M26 56 H42" stroke="#7a7168" strokeWidth={2} strokeDasharray="4 3" />
        <Nucleus x={92} y={56} protons={18} neutrons={28} r={5.5} />
        <Becomes x={163} y={56} length={32} />
        <Nucleus x={232} y={56} protons={11} neutrons={17} r={5.5} />
        <Nucleus x={318} y={56} protons={7} neutrons={11} r={5.5} />
        {(
          [
            [278, 12],
            [278, 100],
            [364, 24],
          ] as const
        ).map(([x, y]) => (
          <Ball key={`${x}-${y}`} x={x} y={y} r={6} color={NEUTRON_COLOR} />
        ))}
      </CardPicture>
      <CardPicture
        width={W}
        height={64}
        label="Kjarnar vetnis-2 og vetnis-3 renna saman í helíumkjarna og eina nifteind."
        columns={[
          { at: 40, name: <NuclideText text="²₁H" /> },
          { at: 118, name: <NuclideText text="³₁H" /> },
          { at: 244, name: <NuclideText text="⁴₂He" /> },
        ]}
      >
        <Nucleus x={40} y={32} protons={1} neutrons={1} r={8} />
        <path d="M73 32 H87 M80 25 V39" stroke="#7a7168" strokeWidth={2.5} strokeLinecap="round" />
        <Nucleus x={118} y={32} protons={1} neutrons={2} r={8} />
        <Becomes x={180} y={32} length={32} />
        <Nucleus x={244} y={32} protons={2} neutrons={2} r={8} />
        <Ball x={318} y={32} r={8} color={NEUTRON_COLOR} />
      </CardPicture>
      <NucleusKey />
    </div>
  );
}
