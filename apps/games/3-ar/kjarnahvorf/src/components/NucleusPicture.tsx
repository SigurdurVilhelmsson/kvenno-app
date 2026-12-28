import { Nucleus, Unknown } from '@shared/components';

const NAME = { fontSize: 15, fontWeight: 700, textAnchor: 'middle', fill: '#1c1917' } as const;
const COUNT = { fontSize: 13, textAnchor: 'middle', fill: '#57534e' } as const;

/** Uranium-238 sends out an alpha particle, and what is left is not named until it is asked for. */
export function AlfaPicture({ revealed }: { revealed: boolean }) {
  return (
    <svg
      viewBox="0 0 400 150"
      className="mx-auto block h-auto w-full max-w-md"
      role="img"
      aria-label={`Kjarni úrans-238 með 92 róteindir sendir frá sér alfaeind með tveimur róteindum og tveimur nifteindum. Eftir er ${revealed ? 'þóríum-234 með 90 róteindir' : 'kjarni, það sem spurt er um'}.`}
    >
      <g aria-hidden="true">
        <Nucleus x={72} y={56} protons={22} neutrons={35} r={5.6} />
        <text x={72} y={124} {...NAME}>
          Úran-238
        </text>
        <text x={72} y={142} {...COUNT}>
          92 róteindir
        </text>
        <path d="M134 56 H160" stroke="#57534e" strokeWidth={2.5} />
        <path d="M158 50 L169 56 L158 62 Z" fill="#57534e" />
        <Nucleus x={234} y={56} protons={20} neutrons={33} r={5.6}>
          {!revealed && (
            <>
              <circle r={17} fill="#fff" stroke="#d9500f" strokeWidth={2} />
              <Unknown x={0} y={0} size={26} />
            </>
          )}
        </Nucleus>
        <text x={234} y={124} {...NAME}>
          {revealed ? 'Þóríum-234' : 'Kjarninn eftir'}
        </text>
        {revealed && (
          <text x={234} y={142} {...COUNT}>
            90 róteindir
          </text>
        )}
        <path d="M296 56 H314" stroke="#b45309" strokeWidth={2.5} />
        <path d="M312 50 L323 56 L312 62 Z" fill="#b45309" />
        <Nucleus x={346} y={56} protons={2} neutrons={2} r={7} />
        <text x={346} y={124} {...NAME}>
          Alfaeind
        </text>
        <text x={346} y={142} {...COUNT}>
          2 róteindir
        </text>
      </g>
    </svg>
  );
}

/** Rutherford's reaction: an alpha particle hits nitrogen, and oxygen and a proton come out. */
export function SkotPicture() {
  const before = [
    { x: 38, name: 'α', protons: 2, neutrons: 2 },
    { x: 128, name: 'Nitur-14', protons: 7, neutrons: 7 },
  ];
  const out = [
    { x: 268, name: 'Súrefni-17', protons: 8, neutrons: 9 },
    { x: 364, name: 'p', protons: 1, neutrons: 0 },
  ];
  return (
    <svg
      viewBox="0 0 400 104"
      className="mx-auto block h-auto w-full max-w-md"
      role="img"
      aria-label="Alfaeind lendir á kjarna niturs-14. Úr verða súrefni-17 og ein róteind."
    >
      <g aria-hidden="true">
        {[...before, ...out].map(({ x, name, protons, neutrons }) => (
          <g key={name}>
            <Nucleus x={x} y={42} protons={protons} neutrons={neutrons} r={6.6} />
            <text x={x} y={96} {...NAME}>
              {name}
            </text>
          </g>
        ))}
        <path d="M58 42 H78" stroke="#b45309" strokeWidth={2.5} />
        <path d="M76 36 L87 42 L76 48 Z" fill="#b45309" />
        <path d="M176 42 H206" stroke="#57534e" strokeWidth={2.5} />
        <path d="M204 36 L215 42 L204 48 Z" fill="#57534e" />
        <path d="M322 42 H342" stroke="#b91c1c" strokeWidth={2.5} />
        <path d="M340 36 L351 42 L340 48 Z" fill="#b91c1c" />
      </g>
    </svg>
  );
}
