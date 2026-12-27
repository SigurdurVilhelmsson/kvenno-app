interface FormulaCardProps {
  /** Beside the Ítarefni problem: ppm and ppb too, which a counted problem never needs. */
  extra?: boolean;
}

/** One entry of the card: what it gives, the formula, and a line on it where it needs one. */
function Formula({ name, lines, note }: { name: string; lines: string[]; note?: string }) {
  return (
    <div>
      <h3 className="font-bold">{name}</h3>
      {lines.map((line) => (
        <p key={line} className="ml-2">
          {line}
        </p>
      ))}
      {note && <p className="ml-2 text-warm-600">{note}</p>}
    </div>
  );
}

/**
 * Stig 3's reference: the formulas a concentration problem is built from. A
 * plain block; the level puts it beside the question on a laptop and under it
 * everywhere else.
 */
export function FormulaCard({ extra = false }: FormulaCardProps) {
  return (
    <aside
      aria-label="Formúlukort"
      className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3"
    >
      <h2 className="mb-2 text-base font-bold text-warm-800">Formúlukort</h2>
      <div className="space-y-2 text-sm text-warm-800">
        <Formula name="Mólstyrkur" lines={['M = mól ÷ L']} />
        <Formula name="Mól úr massa" lines={['mól = massi ÷ mólmassi']} />
        <Formula
          name="Þynning"
          lines={['M₁ × V₁ = M₂ × V₂']}
          note="1 er fyrir þynninguna, 2 eftir hana."
        />
        {/* The book's ch03/m68704 and, for mole fraction, ch11/m68783. */}
        <Formula
          name="Massaprósenta"
          lines={['massi efnis ÷ massi lausnar × 100 %']}
          note="Massi lausnar = massi efnis + massi leysis"
        />
        {extra && (
          <>
            <Formula name="ppm" lines={['massi efnis ÷ massi lausnar × 10⁶']} />
            <Formula name="ppb" lines={['massi efnis ÷ massi lausnar × 10⁹']} />
          </>
        )}
        <Formula name="Mólhlutfall" lines={['mól efnis ÷ mól allra efna']} />
        <Formula
          name="Einingar"
          lines={['1 L = 1000 mL', extra ? '1 g = 1000 mg, 1 mg = 1000 µg' : '1 g = 1000 mg']}
        />
      </div>
    </aside>
  );
}
