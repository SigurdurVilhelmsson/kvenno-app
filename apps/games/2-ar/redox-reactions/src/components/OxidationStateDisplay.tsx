import { useState, useEffect, useMemo, useRef } from 'react';

import { ballCss, tokenCss } from '@shared/components';

import { signed } from '../utils/slips';

interface OxidationChange {
  element: string;
  before: number;
  after: number;
}

interface OxidationStateDisplayProps {
  /** Species involved in the redox reaction */
  changes: OxidationChange[];
  /** Whether to animate the electron transfer */
  animate?: boolean;
  /** Show electron count */
  showElectrons?: boolean;
  /** Callback when animation completes */
  onAnimationComplete?: () => void;
  /** Size variant */
  size?: 'small' | 'medium' | 'large';
  /**
   * Whether to say which species is oxidised and which reduced. Off, the diagram shows only the
   * oxidation numbers before and after — the route to the answer, without the answer — and runs
   * no electron animation, since the direction the electrons fly is the verdict too.
   */
  revealVerdict?: boolean;
}

/** Below zero blue and above zero orange to red, deeper the further from it. */
const STATE_COLOR: Record<number, string> = {
  [-3]: '#1e40af',
  [-2]: '#2563eb',
  [-1]: '#3b82f6',
  0: '#b8b1a9',
  1: '#ea7317',
  2: '#d9600f',
  3: '#dc3b2e',
  4: '#c22318',
  5: '#96190f',
};
const stateColor = (value: number) => STATE_COLOR[Math.max(-3, Math.min(5, Math.round(value)))];

/**
 * OxidationStateDisplay - Visual representation of oxidation state changes
 *
 * Shows:
 * - Color-coded oxidation states (blue for negative, red for positive)
 * - Animated electron transfer between species
 * - Clear indication of which species is oxidized/reduced
 */
export function OxidationStateDisplay({
  changes,
  animate = true,
  showElectrons = true,
  onAnimationComplete,
  size = 'medium',
  revealVerdict = true,
}: OxidationStateDisplayProps) {
  const [animationPhase, setAnimationPhase] = useState<'idle' | 'electrons' | 'complete'>('idle');
  const [electronPositions, setElectronPositions] = useState<number[]>([]);

  // Calculate electrons transferred for each species
  const electronChanges = useMemo(() => {
    return changes.map((c) => ({
      ...c,
      electronsDelta: c.before - c.after, // Negative = oxidized (lost e⁻), positive = reduced (gained e⁻)
      isOxidized: c.after > c.before,
      isReduced: c.after < c.before,
    }));
  }, [changes]);

  // Find oxidized and reduced species
  const oxidizedSpecies = electronChanges.find((c) => c.isOxidized);
  const reducedSpecies = electronChanges.find((c) => c.isReduced);
  const electronsMoved = oxidizedSpecies ? Math.abs(oxidizedSpecies.electronsDelta) : 0;
  // Electrons fly from the oxidised species to the reduced one, whichever side each is drawn on.
  const electronsFlyLeft =
    oxidizedSpecies !== undefined &&
    reducedSpecies !== undefined &&
    electronChanges.indexOf(oxidizedSpecies) > electronChanges.indexOf(reducedSpecies);

  // A callback prop is a new function on most parent renders; reading it through a ref keeps a
  // parent re-render (a hint tap) from restarting the animation.
  const onCompleteRef = useRef(onAnimationComplete);
  useEffect(() => {
    onCompleteRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  const running = animate && revealVerdict;

  // Start animation when component mounts. Keyed on values, not on the `changes` array: a parent
  // that builds that array inline hands over a new one on every render, which replayed the
  // animation and hid the explanation for two seconds each time.
  useEffect(() => {
    if (!running) {
      setAnimationPhase('complete');
      return;
    }

    setAnimationPhase('idle');
    const timer1 = setTimeout(() => {
      setAnimationPhase('electrons');
      // Generate electron positions for animation
      setElectronPositions(Array.from({ length: electronsMoved }, (_, i) => i));
    }, 500);

    const timer2 = setTimeout(() => {
      setAnimationPhase('complete');
      onCompleteRef.current?.();
    }, 2500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [running, electronsMoved]);

  // Size classes
  const sizeClasses = {
    small: { badge: 'w-8 h-8 text-sm', element: 'text-lg', container: 'gap-2' },
    medium: {
      // A phone on its side matches sm: by width but draws this in half the screen (Stig 2's
      // landscape columns): phone: keeps the portrait sizes there, so both species share a row.
      badge: 'w-10 h-10 text-base sm:w-12 sm:h-12 sm:text-lg phone:w-10 phone:h-10 phone:text-base',
      element: 'text-2xl',
      container: 'gap-x-3 gap-y-4 sm:gap-4 phone:gap-x-3 phone:gap-y-4',
    },
    large: { badge: 'w-16 h-16 text-xl', element: 'text-3xl', container: 'gap-6' },
  };

  const classes = sizeClasses[size];

  return (
    <div className="border border-warm-200 bg-white rounded-xl p-3 sm:p-6 phone:p-3 shadow-lg">
      <h3 className="text-warm-800 font-bold text-sm mb-4 phone:mb-2 flex items-center gap-2">
        <span className="text-lg">⚡</span>
        Rafeindaflutningur
      </h3>

      <div className={`flex flex-wrap items-center justify-center ${classes.container} relative`}>
        {electronChanges.map((change) => (
          <div key={change.element} className="flex flex-col items-center">
            {/* Element symbol */}
            <div className={`font-bold ${classes.element} text-warm-800 mb-2`}>
              {change.element}
            </div>

            {/* Oxidation state change */}
            <div className="flex items-center gap-1 sm:gap-2 phone:gap-1">
              {/* Before state */}
              <div
                className={`${classes.badge} ${change.before === 0 ? 'text-warm-900' : 'text-white'}
                  rounded-full flex flex-col items-center justify-center font-bold shadow-lg
                  ${revealVerdict && animationPhase === 'electrons' && change.isOxidized ? 'animate-pulse' : ''}`}
                style={{ background: tokenCss(stateColor(change.before)) }}
                aria-label={`Oxunartala ${change.element}: ${signed(change.before)}`}
              >
                <span>{signed(change.before)}</span>
              </div>

              {/* Arrow with direction label */}
              <div className="flex flex-col items-center">
                <div className="text-warm-600 text-xl">→</div>
                {revealVerdict && (change.isOxidized || change.isReduced) && (
                  <div className="text-[9px] max-sm:text-xs pointer-coarse:text-xs text-warm-600 whitespace-nowrap">
                    {change.isOxidized ? 'e⁻ →' : '← e⁻'}
                  </div>
                )}
              </div>

              {/* After state */}
              <div
                className={`${classes.badge} ${change.after === 0 ? 'text-warm-900' : 'text-white'}
                  rounded-full flex flex-col items-center justify-center font-bold shadow-lg
                  ${revealVerdict && animationPhase === 'complete' ? 'ring-2 ring-warm-300' : ''}`}
                style={{ background: tokenCss(stateColor(change.after)) }}
                aria-label={`Oxunartala ${change.element}: ${signed(change.after)}`}
              >
                <span>{signed(change.after)}</span>
              </div>
            </div>

            {/* Label: Oxidized/Reduced */}
            {revealVerdict && (
              <div
                className={`mt-2 text-xs font-bold px-2 py-1 rounded ${
                  change.isOxidized
                    ? 'bg-orange-50 text-orange-700'
                    : change.isReduced
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-warm-500/30 text-warm-600'
                }`}
              >
                {change.isOxidized ? '↑ OXAST' : change.isReduced ? '↓ AFOXAST' : 'Óbreytt'}
              </div>
            )}

            {/* Electron count */}
            {revealVerdict && showElectrons && (change.isOxidized || change.isReduced) && (
              <div className="mt-1 text-xs text-warm-600">
                {change.isOxidized
                  ? `Tapar ${Math.abs(change.electronsDelta)} e⁻`
                  : `Öðlast ${Math.abs(change.electronsDelta)} e⁻`}
              </div>
            )}
          </div>
        ))}

        {/* Electron transfer animation */}
        {revealVerdict && animationPhase === 'electrons' && oxidizedSpecies && reducedSpecies && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {electronPositions.map((_, i) => (
              <div
                key={i}
                className={`absolute w-3 h-3 rounded-full ${
                  electronsFlyLeft ? 'animate-electron-transfer-left' : 'animate-electron-transfer'
                }`}
                style={{
                  background: ballCss('#fbbf24'),
                  ...(electronsFlyLeft ? { right: '30%' } : { left: '30%' }),
                  top: '50%',
                  animationDelay: `${i * 150}ms`,
                }}
              >
                <span className="text-[8px] font-bold text-yellow-900">e⁻</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explanation */}
      {revealVerdict && animationPhase === 'complete' && (
        <div className="mt-4 bg-warm-100 rounded-lg p-3 text-sm">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {oxidizedSpecies && (
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 shrink-0 rounded-full bg-orange-500 mt-1.5" />
                <div>
                  <span className="text-orange-700 font-semibold">{oxidizedSpecies.element}</span>
                  <span className="text-warm-600"> oxast: </span>
                  <span className="text-warm-700">
                    {signed(oxidizedSpecies.before)} → {signed(oxidizedSpecies.after)}
                  </span>
                </div>
              </div>
            )}
            {reducedSpecies && (
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 shrink-0 rounded-full bg-blue-500 mt-1.5" />
                <div>
                  <span className="text-blue-700 font-semibold">{reducedSpecies.element}</span>
                  <span className="text-warm-600"> afoxast: </span>
                  <span className="text-warm-700">
                    {signed(reducedSpecies.before)} → {signed(reducedSpecies.after)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 phone:mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 phone:gap-y-1 sm:gap-6 text-xs">
        <div className="flex items-center gap-1">
          <div
            className="w-4 h-4 shrink-0 rounded-full"
            style={{ background: ballCss(stateColor(-2)) }}
          />
          <span className="text-warm-600">Neikvæð oxunartala</span>
        </div>
        <div className="flex items-center gap-1">
          <div
            className="w-4 h-4 shrink-0 rounded-full"
            style={{ background: ballCss(stateColor(0)) }}
          />
          <span className="text-warm-600">Núll</span>
        </div>
        <div className="flex items-center gap-1">
          <div
            className="w-4 h-4 shrink-0 rounded-full"
            style={{ background: ballCss(stateColor(2)) }}
          />
          <span className="text-warm-600">Jákvæð oxunartala</span>
        </div>
      </div>

      {/* CSS for electron animation */}
      <style>{`
        @keyframes electron-transfer {
          0% {
            transform: translateX(0) translateY(-50%);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateX(200px) translateY(-50%);
            opacity: 0;
          }
        }

        @keyframes electron-transfer-left {
          0% {
            transform: translateX(0) translateY(-50%);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateX(-200px) translateY(-50%);
            opacity: 0;
          }
        }

        .animate-electron-transfer {
          animation: electron-transfer 1.5s ease-in-out forwards;
        }

        .animate-electron-transfer-left {
          animation: electron-transfer-left 1.5s ease-in-out forwards;
        }
      `}</style>
    </div>
  );
}

export default OxidationStateDisplay;
