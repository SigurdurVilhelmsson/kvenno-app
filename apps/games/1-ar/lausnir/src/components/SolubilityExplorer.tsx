import { type ReactNode, useCallback, useState } from 'react';

import { useIsPhone } from '@shared/utils';

import { SOLUBILITY_DATA, TemperatureSolubilityCurve } from './TemperatureSolubility';

/**
 * The solubility curves to try things on: a temperature slider, a choice of
 * substances and what to take from them. Nothing here is graded.
 *
 * It is shown in two places and is the same in both: on the page `Kanna
 * leysni`, which has a card of its own on the menu (Siggi, 2026-12-24), and in
 * the dialog Stig 2's grey button opens over a question, where three of the
 * level's hints send the student to read a curve.
 */

/** The page's name: on its menu card, its bar, Stig 2's button and the dialog's heading. */
export const KANNA_LEYSNI_TITLE = 'Kanna leysni';

export interface SolubilityExplorerState {
  temperature: number;
  setTemperature: (temperature: number) => void;
  compounds: string[];
  toggleCompound: (formula: string) => void;
}

/**
 * The explorer's state, held by whoever shows it, so that Stig 2's dialog
 * opens where the student left it.
 */
export function useSolubilityExplorer(): SolubilityExplorerState {
  const [temperature, setTemperature] = useState(25);
  const [compounds, setCompounds] = useState<string[]>(['KNO₃', 'NaCl', 'CO₂']);
  const toggleCompound = useCallback(
    (formula: string) =>
      setCompounds((prev) =>
        prev.includes(formula) ? prev.filter((f) => f !== formula) : [...prev, formula]
      ),
    []
  );
  return { temperature, setTemperature, compounds, toggleCompound };
}

interface SolubilityExplorerProps {
  state: SolubilityExplorerState;
  /** Called when the student moves the temperature slider. */
  onTemperatureMoved?: () => void;
  /** The level of the heading over what to take from the curves: 3 under a dialog's own heading. */
  insightLevel?: 2 | 3;
  /**
   * The page's layout on a laptop: the chart and its slider on the left, the
   * choice of substances, what to take from them and `aside` on the right, so
   * all of it is on a 1366 by 768 screen at once. The dialog does not use it.
   */
  columns?: boolean;
  /** With `columns`: what stands under the right-hand column (the page's way on). */
  aside?: ReactNode;
}

export function SolubilityExplorer({
  state,
  onTemperatureMoved,
  insightLevel = 3,
  columns = false,
  aside,
}: SolubilityExplorerProps) {
  const InsightHeading = insightLevel === 2 ? 'h2' : 'h3';
  const { temperature, setTemperature, compounds, toggleCompound } = state;
  const phoneLayout = useIsPhone();

  const compoundPicker = (
    <div className="mb-4 phone:mb-0">
      <div className="mb-2 text-sm font-semibold text-warm-700">Veldu efni til að skoða:</div>
      <div className="flex flex-wrap gap-2">
        {SOLUBILITY_DATA.map((compound) => (
          <button
            key={compound.formula}
            type="button"
            aria-pressed={compounds.includes(compound.formula)}
            onClick={() => toggleCompound(compound.formula)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
              compounds.includes(compound.formula)
                ? 'text-white'
                : 'bg-warm-100 text-warm-700 hover:bg-warm-200'
            }`}
            style={{
              backgroundColor: compounds.includes(compound.formula) ? compound.color : undefined,
            }}
          >
            {compound.emoji} {compound.formula}
            {compound.type === 'gas' && ' (gas)'}
          </button>
        ))}
      </div>
    </div>
  );

  const intro = (
    <p className="mb-4 text-warm-600 phone:mb-2 phone:text-sm">
      Dragðu sleðann til að sjá hvernig hitastig hefur áhrif á leysni mismunandi efna. Taktu eftir
      muninum á föstum efnum og lofttegundum!
    </p>
  );

  const curve = (
    <TemperatureSolubilityCurve
      selectedCompounds={compounds}
      temperature={temperature}
      onTemperatureChange={(next) => {
        setTemperature(next);
        onTemperatureMoved?.();
      }}
      interactive={true}
      showCurve={true}
    />
  );

  const insight = (
    <div className={`rounded-xl bg-warm-50 p-4 phone:mt-3 phone:p-3 ${columns ? '' : 'mt-4'}`}>
      <InsightHeading className="mb-2 font-bold text-warm-800">Lykilatriði</InsightHeading>
      <ul className="space-y-1 text-sm text-warm-800">
        <li>
          • <strong>Föst efni:</strong> Flest leysast betur við hærra hitastig (KNO₃, sykur)
        </li>
        <li>
          • <strong>Undantekning:</strong> Sum efni eins og CaSO₄ leysast verr við hærra hitastig
        </li>
        <li>
          • <strong>Lofttegundir:</strong> Leysast VERR við hærra hitastig (O₂, CO₂)
        </li>
        <li>
          • <strong>NaCl:</strong> Næstum óháð hitastigi (sértilfelli)
        </li>
      </ul>
    </div>
  );

  if (columns) {
    return (
      <>
        {intro}
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-6">
          {curve}
          <div>
            {compoundPicker}
            {insight}
            {aside && <div className="mt-4">{aside}</div>}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {intro}

      {!phoneLayout && compoundPicker}

      {curve}

      {/* On a phone the chart, its slider and the readouts come first, and the
          compound choice follows them. */}
      {phoneLayout && <div className="mt-3">{compoundPicker}</div>}

      {insight}
    </>
  );
}
