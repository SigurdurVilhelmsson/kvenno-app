interface FormulaCardProps {
  /** Beside the Ítarefni problem: ppm and ppb too, which a counted problem never needs. */
  extra?: boolean;
}

/**
 * Stig 3's reference: the conversion factors a concentration problem is built
 * from. A plain block; the level puts it beside the question on a laptop and
 * under it everywhere else.
 */
export function FormulaCard({ extra = false }: FormulaCardProps) {
  return (
    <aside
      aria-label="Formúlukort"
      className="rounded-xl border-2 border-warm-200 bg-white p-4 phone:p-3"
    >
      <h2 className="mb-2 text-base font-bold text-warm-800">
        Einingagreining — umreikningsstuðlar
      </h2>
      <div className="space-y-2 text-sm">
        <div>
          <strong>Mólstyrkur:</strong>
          <div className="ml-2 font-mono">M = mól / L (styrkur = magn / rúmmál)</div>
        </div>
        <div>
          <strong>Mól úr massa:</strong>
          <div className="ml-2 font-mono">g × (1 mól / mólmassi g) → mól</div>
        </div>
        <div>
          <strong>Þynning (varðveisla móla):</strong>
          <div className="ml-2 font-mono">mól fyrir = mól eftir</div>
          <div className="ml-2 font-mono">(M₁ × V₁) = (M₂ × V₂)</div>
        </div>
        <hr className="my-2" />
        {/* The book's ch03/m68704 and, for mole fraction, ch11/m68783. */}
        <div>
          <strong>Aðrar styrkeiningar:</strong>
          <div className="ml-2 font-mono">massaprósenta = (g efnis / g lausnar) × 100 %</div>
          {extra && (
            <>
              <div className="ml-2 font-mono">ppm = (g efnis / g lausnar) × 10⁶</div>
              <div className="ml-2 font-mono">ppb = (g efnis / g lausnar) × 10⁹</div>
            </>
          )}
          <div className="ml-2 font-mono">mólhlutfall = mól efnis / mól allra efna</div>
          <div className="ml-2 text-warm-600">Massi lausnar = massi efnis + massi leysis</div>
        </div>
        <hr className="my-2" />
        <div>
          <strong>Umreikningsstuðlar:</strong>
          <div className="ml-2 font-mono">1 L = 1000 mL &nbsp;|&nbsp; 1 g = 1000 mg</div>
          <div className="ml-2 font-mono">1 mg = 1000 µg</div>
        </div>
      </div>
    </aside>
  );
}
