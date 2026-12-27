/**
 * How formal charge is counted, in words: on the page Stig 3 opens on and in the reference card
 * under its questions. It stood as FC = V − (L + ½B), four letters from English that no other
 * screen uses (the clarity review, 2026-12-26). The line breaks after the equals sign only.
 */
export function ChargeFormula() {
  return (
    <div className="space-y-2">
      <p className="rounded-lg bg-warm-50 p-3 text-center font-bold text-warm-800 phone:p-2 phone:text-sm">
        <span className="inline-block">Formleg hleðsla =</span>{' '}
        <span className="inline-block">gildisrafeindir − (óbundnar + ½ × bundnar)</span>
      </p>
      <p className="text-sm text-warm-600">
        Óbundnar rafeindir eru í stökum pörum atómsins. Bundnar rafeindir eru í tengjum þess, og
        helmingur þeirra telst með hvoru atómi.
      </p>
    </div>
  );
}
