import { type ReactNode, useCallback } from 'react';

import { Segments } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsPhone } from '@shared/utils';

import { SOLUBILITY_DATA, type SolubilityData } from '../data/solubility';
import { SolubilityCurves } from './SolubilityCurves';

/**
 * The solubility curves to try things on: a temperature slider and a choice of
 * substances, solids or gases. Nothing here is graded.
 *
 * It is shown in two places: on the page `Kanna leysni`, which has a card of
 * its own on the menu (Siggi, 2026-12-24), and in the dialog part 2's grey
 * button opens over a question, where the level's hints send the student to
 * read a curve. What to take from the curves is the page's (`KannaLeysni.tsx`)
 * and not the dialog's, where it would answer the question behind it.
 *
 * Solids and gases have an axis each. On one axis every gas lay flat on it: a
 * gas dissolves a hundred times less than table salt does.
 */

/** The page's name: on its menu card, its bar, part 2's button and the dialog's heading. */
export const KANNA_LEYSNI_TITLE = 'Kanna leysni';

type Kind = SolubilityData['type'];

export interface SolubilityExplorerState {
  temperature: number;
  setTemperature: (temperature: number) => void;
  kind: Kind;
  setKind: (kind: Kind) => void;
  compounds: string[];
  toggleCompound: (formula: string) => void;
}

/**
 * The explorer's state, held by whoever shows it, so that part 2's dialog
 * opens where the student left it.
 */
export function useSolubilityExplorer(): SolubilityExplorerState {
  const [temperature, setTemperature] = useKept('useSolubilityExplorer.temperature', 25);
  const [kind, setKind] = useKept<Kind>('useSolubilityExplorer.kind', 'solid');
  const [compounds, setCompounds] = useKept<string[]>('useSolubilityExplorer.compounds', [
    'KNO₃',
    'NaCl',
    'CO₂',
  ]);
  const toggleCompound = useCallback(
    (formula: string) =>
      setCompounds((prev) =>
        prev.includes(formula) ? prev.filter((f) => f !== formula) : [...prev, formula]
      ),
    [setCompounds]
  );
  return { temperature, setTemperature, kind, setKind, compounds, toggleCompound };
}

interface SolubilityExplorerProps {
  state: SolubilityExplorerState;
  /** Called when the student moves the temperature slider. */
  onTemperatureMoved?: () => void;
  /**
   * The page's layout on a laptop: the chart and its slider on the left, the
   * choice of substances and `aside` on the right, so all of it is on a 1366
   * by 768 screen at once. The dialog does not use it.
   */
  columns?: boolean;
  /** What follows the choice of substances: the page's takeaways and its way on. */
  aside?: ReactNode;
}

export function SolubilityExplorer({
  state,
  onTemperatureMoved,
  columns = false,
  aside,
}: SolubilityExplorerProps) {
  const { temperature, setTemperature, kind, setKind, compounds, toggleCompound } = state;
  const phoneLayout = useIsPhone();
  const group = SOLUBILITY_DATA.filter((d) => d.type === kind);

  const picker = (
    <div className="space-y-2">
      <Segments
        label="Hvað viltu skoða?"
        stacked
        columns={2}
        options={[
          { value: 'solid', text: 'Föst efni' },
          { value: 'gas', text: 'Lofttegundir' },
        ]}
        value={kind}
        onChoose={setKind}
      />
      <div role="group" aria-label="Efni á grafinu" className="flex flex-wrap gap-2">
        {group.map((d) => {
          const on = compounds.includes(d.formula);
          return (
            <button
              key={d.formula}
              type="button"
              aria-pressed={on}
              onClick={() => toggleCompound(d.formula)}
              className={`flex items-center gap-2 rounded-full border-2 px-3 py-1 text-left text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
                on ? 'bg-white text-warm-900' : 'border-warm-200 bg-warm-100 text-warm-600'
              }`}
              style={on ? { borderColor: d.color } : undefined}
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full border-2 ${on ? '' : 'border-warm-400'}`}
                style={on ? { borderColor: d.color, backgroundColor: d.color } : undefined}
              />
              {d.compound}, {d.formula}
            </button>
          );
        })}
      </div>
    </div>
  );

  const intro = (
    <p className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
      Dragðu sleðann og sjáðu hvernig leysnin breytist með hitastigi. Berðu síðan saman föst efni og
      lofttegundir.
    </p>
  );

  const curves = (
    <SolubilityCurves
      chosen={group.filter((d) => compounds.includes(d.formula))}
      temperature={temperature}
      onTemperatureChange={(next) => {
        setTemperature(next);
        onTemperatureMoved?.();
      }}
    />
  );

  if (columns) {
    return (
      <>
        {intro}
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-6">
          {curves}
          <div>
            {picker}
            {aside && <div className="mt-4">{aside}</div>}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {intro}
      {!phoneLayout && <div className="mb-3">{picker}</div>}
      {curves}
      {/* On a phone the chart, its slider and the readouts come first, and the
          choice of substances follows them. */}
      {phoneLayout && <div className="mt-3">{picker}</div>}
      {aside && <div className="mt-3">{aside}</div>}
    </>
  );
}
