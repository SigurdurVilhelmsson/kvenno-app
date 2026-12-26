import { useState } from 'react';

import {
  canAddBranch,
  molecularFormula,
  nameChain,
  nextBondType,
  type BondType,
} from '../utils/naming';
import { CARBON_BALL, TEAL_BALL } from './balls';

/**
 * MoleculeBuilder
 *
 * Interactive component for building hydrocarbon molecules by:
 * 1. Adding/removing carbon atoms to chain
 * 2. Clicking bonds to cycle through single → double → triple
 * 3. Toggling methyl (-CH₃) branches on interior carbons
 * 4. Auto-generating IUPAC names based on structure
 */

interface Bond {
  position: number; // Position in chain (1-indexed, bond between C(position) and C(position+1))
  type: BondType;
}

interface MoleculeBuilderProps {
  onNameGenerated?: (name: string, formula: string) => void;
  compact?: boolean;
  maxCarbons?: number;
  initialCarbons?: number;
  /**
   * Called when the student changes the number of carbons, or a bond: the two things that
   * move the two parts of the name. The page that shows the builder counts them.
   */
  onTried?: (what: 'carbons' | 'bond') => void;
}

export function MoleculeBuilder({
  onNameGenerated,
  compact = false,
  maxCarbons = 10,
  initialCarbons = 4,
  onTried,
}: MoleculeBuilderProps) {
  const [carbonCount, setCarbonCount] = useState(initialCarbons);
  const [bonds, setBonds] = useState<Bond[]>(() => {
    // Initialize all single bonds
    return Array.from({ length: initialCarbons - 1 }, (_, i) => ({
      position: i + 1,
      type: 'single' as BondType,
    }));
  });
  const [branches, setBranches] = useState<number[]>([]);
  const [showFormula, setShowFormula] = useState(true);
  // Shown when a click on a bond could not change it because another bond is already double
  // or triple, so the click is not silently ignored.
  const [oneMultipleNote, setOneMultipleNote] = useState(false);

  const chain = { carbons: carbonCount, bonds, branches };

  // A branch goes on an interior carbon that still has a bond to spare: a carbon already in a
  // triple bond, or between two double bonds, cannot take a fifth.
  const canHaveBranch = (position: number): boolean => canAddBranch(chain, position);

  // Toggle a methyl branch at a given carbon position
  const toggleBranch = (position: number) => {
    if (!branches.includes(position) && !canHaveBranch(position)) return;

    setBranches((prev) => {
      if (prev.includes(position)) {
        return prev.filter((p) => p !== position);
      }
      return [...prev, position].sort((a, b) => a - b);
    });
  };

  // Update bonds when carbon count changes
  const updateCarbonCount = (newCount: number) => {
    if (newCount < 2 || newCount > maxCarbons) return;

    onTried?.('carbons');
    setCarbonCount(newCount);

    if (newCount > carbonCount) {
      // Adding carbons - add new single bonds
      const newBonds = [...bonds];
      for (let i = carbonCount; i < newCount; i++) {
        newBonds.push({ position: i, type: 'single' });
      }
      setBonds(newBonds);
    } else {
      // Removing carbons - remove bonds
      setBonds(bonds.filter((b) => b.position < newCount));
    }

    // Remove branches at positions that are no longer valid
    setBranches((prev) => prev.filter((p) => p >= 2 && p <= newCount - 1));
  };

  // Cycle bond type: single → double → triple → single, skipping a type that would give
  // either carbon a fifth bond (the builder used to draw C≡C≡C and print a negative H count)
  const cycleBond = (position: number) => {
    const nextType = nextBondType(chain, position);
    const current = bonds.find((b) => b.position === position)?.type ?? 'single';
    if (nextType !== current) onTried?.('bond');
    setOneMultipleNote(
      current === 'single' &&
        nextType === 'single' &&
        bonds.some((b) => b.position !== position && b.type !== 'single')
    );
    setBonds((prev) =>
      prev.map((bond) => (bond.position === position ? { ...bond, type: nextType } : bond))
    );
  };

  // Get compound type
  const getCompoundType = () => {
    const hasTriple = bonds.some((b) => b.type === 'triple');
    const hasDouble = bonds.some((b) => b.type === 'double');
    const hasBranches = branches.length > 0;

    if (hasTriple)
      return { type: 'alkyne', label: hasBranches ? 'Greinótt alkýn' : 'Alkýn', color: 'purple' };
    if (hasDouble)
      return { type: 'alkene', label: hasBranches ? 'Greinótt alken' : 'Alken', color: 'sky' };
    return { type: 'alkane', label: hasBranches ? 'Greinótt alkan' : 'Alkan', color: 'gray' };
  };

  const chainName = nameChain(chain);
  const name = chainName.name;
  const formula = molecularFormula(chain);
  const compound = getCompoundType();

  // Notify parent of name changes
  if (onNameGenerated) {
    onNameGenerated(name, formula);
  }

  // Chain dimensions live in CSS custom properties so the breakpoints can change them. Below
  // md the atoms shrink and the chain wraps onto rows (a phone cannot show eight 44 px atoms
  // side by side); from md up the sizes are the original desktop ones. `--hit` grows each bond
  // button to a 44 px touch target on coarse pointers, centred on the bond so nothing moves.
  const chainVars = compact
    ? '[--atom:32px] [--atom-font:12.8px] [--bond:40px] [--bar:4px] [--branch-bond:24px] [--branch-atom:26px] [--branch-font:8.32px] [--chain-pt:58px]'
    : '[--atom:30px] [--atom-font:12px] [--bond:44px] [--bar:5px] [--branch-bond:20px] [--branch-atom:34px] [--branch-font:12px] [--chain-pt:0px] md:[--atom:44px] md:[--atom-font:17.6px] md:[--bond:56px] md:[--bar:6px] md:[--branch-bond:36px] md:[--branch-font:10.88px] md:[--chain-pt:78px]';
  const bondBoxHeight = 'max(var(--hit), var(--atom))';

  return (
    <div
      className={`${compact ? 'p-3' : 'p-3 md:p-4'} bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl border border-teal-200`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-3">
        <h3 className={`font-bold text-teal-800 ${compact ? 'text-sm' : 'text-base'}`}>
          Sameindasmiður
        </h3>
        <label className="flex items-center gap-1.5 text-xs text-warm-600 cursor-pointer whitespace-nowrap pointer-coarse:min-h-11 pointer-coarse:gap-2">
          <input
            type="checkbox"
            checked={showFormula}
            onChange={(e) => setShowFormula(e.target.checked)}
            className="rounded border-warm-300 shrink-0 pointer-coarse:size-6"
          />
          Sýna formúlu
        </label>
      </div>

      {/* Carbon chain visualization */}
      <div
        className={`bg-white border border-warm-200 rounded-xl px-2 py-3 md:p-4 mb-4 overflow-x-auto [--hit:0px] pointer-coarse:[--hit:44px] ${chainVars}`}
      >
        <div
          className="flex flex-wrap md:flex-nowrap items-end justify-center gap-y-3 min-w-fit"
          style={{ paddingTop: 'var(--chain-pt)' }}
        >
          {Array.from({ length: carbonCount }).map((_, i) => {
            const carbonPosition = i + 1;
            const hasBranch = branches.includes(carbonPosition);
            const isEligible = canHaveBranch(carbonPosition);

            return (
              <div key={i} className="flex items-end">
                {/* Carbon atom column with branch above */}
                <div className="flex flex-col items-center">
                  {/* Branch area (above the carbon) */}
                  <div
                    className="flex flex-col items-center"
                    style={{
                      height: 'calc(var(--branch-bond) + var(--branch-atom) + 8px)',
                      justifyContent: 'flex-end',
                    }}
                  >
                    {hasBranch ? (
                      <>
                        {/* Branch CH₃ atom */}
                        <div className="relative">
                          <div
                            className="flex items-center justify-center rounded-full border border-teal-900 text-white font-bold select-none"
                            style={{
                              background: TEAL_BALL,
                              width: 'var(--branch-atom)',
                              height: 'var(--branch-atom)',
                              fontSize: 'var(--branch-font)',
                            }}
                          >
                            CH₃
                          </div>
                          {/* Remove branch button */}
                          <button
                            onClick={() => toggleBranch(carbonPosition)}
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-warm-500 hover:bg-warm-600 text-white text-[10px] flex items-center justify-center leading-none transition-colors pointer-coarse:-top-2 pointer-coarse:-right-2 pointer-coarse:size-6 pointer-coarse:text-sm pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']"
                            aria-label="Fjarlægja metýlhóp"
                          >
                            ×
                          </button>
                        </div>
                        {/* Vertical bond line */}
                        <div
                          className="bg-teal-600 rounded-full"
                          style={{
                            width: 3,
                            height: 'var(--branch-bond)',
                          }}
                        />
                      </>
                    ) : isEligible ? (
                      /* Add branch button: the visible circle stays 24 px; on touch the button
                         around it is a 44 px target, with negative margins so the layout and the
                         circle's position do not change. */
                      <button
                        onClick={() => toggleBranch(carbonPosition)}
                        className="group/branch flex items-center justify-center rounded-full mb-1 pointer-coarse:size-11 pointer-coarse:-mx-2 pointer-coarse:-mb-1.5"
                        style={{ marginTop: 'auto' }}
                        aria-label={`Bæta við metýlhópi á C${carbonPosition}`}
                        title="Metýlhópur"
                      >
                        <span className="w-6 h-6 rounded-full bg-teal-100 group-hover/branch:bg-teal-200 text-teal-800 text-sm font-bold flex items-center justify-center transition-colors">
                          +
                        </span>
                      </button>
                    ) : null}
                  </div>

                  {/* Carbon atom */}
                  <div
                    className="flex items-center justify-center rounded-full border border-warm-800 text-white font-bold select-none"
                    style={{
                      background: CARBON_BALL,
                      width: 'var(--atom)',
                      height: 'var(--atom)',
                      fontSize: 'var(--atom-font)',
                    }}
                  >
                    C{carbonPosition}
                  </div>
                </div>

                {/* Bond (if not last carbon) */}
                {i < carbonCount - 1 && (
                  <button
                    onClick={() => cycleBond(i + 1)}
                    className="relative flex flex-col justify-center items-center hover:scale-110 focus-visible:scale-110 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:outline-none rounded transition-transform cursor-pointer group"
                    style={{
                      width: 'var(--bond)',
                      height: bondBoxHeight,
                      marginBlock: `calc((var(--atom) - ${bondBoxHeight}) / 2)`,
                    }}
                    aria-label={`Tenging ${i + 1}–${i + 2}: ${bonds.find((b) => b.position === i + 1)?.type === 'single' ? 'einföld' : bonds.find((b) => b.position === i + 1)?.type === 'double' ? 'tvöföld' : 'þreföld'}. Smelltu til að breyta.`}
                  >
                    {/* Bond lines */}
                    {(() => {
                      const bond = bonds.find((b) => b.position === i + 1);
                      const bondType = bond?.type || 'single';

                      if (bondType === 'single') {
                        return (
                          <div
                            className="bg-warm-500 group-hover:bg-warm-600 rounded-full"
                            style={{ width: '100%', height: 'var(--bar)' }}
                          />
                        );
                      }

                      if (bondType === 'double') {
                        return (
                          <>
                            <div
                              className="bg-sky-600 group-hover:bg-sky-700 rounded-full"
                              style={{ width: '100%', height: 'var(--bar)', marginBottom: 4 }}
                            />
                            <div
                              className="bg-sky-600 group-hover:bg-sky-700 rounded-full"
                              style={{ width: '100%', height: 'var(--bar)' }}
                            />
                          </>
                        );
                      }

                      // Triple bond
                      return (
                        <>
                          <div
                            className="bg-purple-600 group-hover:bg-purple-700 rounded-full"
                            style={{
                              width: '100%',
                              height: 'calc(var(--bar) - 1px)',
                              marginBottom: 2,
                            }}
                          />
                          <div
                            className="bg-purple-600 group-hover:bg-purple-700 rounded-full"
                            style={{
                              width: '100%',
                              height: 'calc(var(--bar) - 1px)',
                              marginBottom: 2,
                            }}
                          />
                          <div
                            className="bg-purple-600 group-hover:bg-purple-700 rounded-full"
                            style={{ width: '100%', height: 'calc(var(--bar) - 1px)' }}
                          />
                        </>
                      );
                    })()}

                    {/* Bond type indicator */}
                    <div className="absolute -bottom-5 text-[10px] text-warm-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      {bonds.find((b) => b.position === i + 1)?.type === 'single'
                        ? 'ein'
                        : bonds.find((b) => b.position === i + 1)?.type === 'double'
                          ? 'tví'
                          : 'þrí'}
                    </div>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-warm-600">
          <span className="flex items-center gap-1">
            <span className="w-4 h-1 bg-warm-500 rounded" /> ein
          </span>
          <span className="flex items-center gap-1">
            <span className="flex flex-col gap-0.5">
              <span className="w-4 h-0.5 bg-sky-600 rounded" />
              <span className="w-4 h-0.5 bg-sky-600 rounded" />
            </span>
            tví
          </span>
          <span className="flex items-center gap-1">
            <span className="flex flex-col gap-0.5">
              <span className="w-4 h-0.5 bg-purple-600 rounded" />
              <span className="w-4 h-0.5 bg-purple-600 rounded" />
              <span className="w-4 h-0.5 bg-purple-600 rounded" />
            </span>
            þrí
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full" style={{ background: TEAL_BALL }} />
            metýlhópur
          </span>
        </div>
      </div>

      {/* Carbon count controls */}
      <div className="flex justify-center items-center gap-4 mb-4">
        <button
          onClick={() => updateCarbonCount(carbonCount - 1)}
          aria-label="Fjarlægja kolefni"
          disabled={carbonCount <= 2}
          className={`w-12 h-12 rounded-full font-bold text-xl transition-all ${
            carbonCount > 2
              ? 'bg-warm-200 hover:bg-warm-300 text-warm-800'
              : 'bg-warm-100 text-warm-400 cursor-not-allowed'
          }`}
        >
          -
        </button>

        <div className="text-center px-4">
          <div className="text-xl font-bold text-warm-800">{carbonCount}</div>
          <div className="text-xs text-warm-500">kolefni</div>
        </div>

        <button
          onClick={() => updateCarbonCount(carbonCount + 1)}
          aria-label="Bæta við kolefni"
          disabled={carbonCount >= maxCarbons}
          className={`w-12 h-12 rounded-full font-bold text-xl transition-all ${
            carbonCount < maxCarbons
              ? 'bg-warm-200 hover:bg-warm-300 text-warm-800'
              : 'bg-warm-100 text-warm-400 cursor-not-allowed'
          }`}
        >
          +
        </button>
      </div>

      {/* Result panel */}
      <div
        className={`bg-white rounded-xl p-4 border-2 ${
          compound.color === 'sky'
            ? 'border-sky-300'
            : compound.color === 'purple'
              ? 'border-purple-300'
              : 'border-warm-300'
        }`}
      >
        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 mb-2">
          <span
            className={`text-sm font-medium px-2 py-0.5 rounded ${
              compound.color === 'sky'
                ? 'bg-sky-100 text-sky-700'
                : compound.color === 'purple'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-warm-100 text-warm-700'
            }`}
          >
            {compound.label}
          </span>
          {showFormula && <span className="font-mono text-warm-600">{formula}</span>}
        </div>

        <div
          className={`text-center text-2xl font-bold ${
            compound.color === 'sky'
              ? 'text-sky-600'
              : compound.color === 'purple'
                ? 'text-purple-600'
                : 'text-warm-700'
          }`}
        >
          {name}
        </div>

        <div className="mt-2 text-center text-xs text-warm-500">
          {branches.length > 0 && (
            <span>
              {branches.length} {branches.length === 1 ? 'metýlhópur' : 'metýlhópar'}
              {' • '}
            </span>
          )}
          {chainName.principal
            ? `${chainName.principal.type === 'double' ? 'Tvítengi' : 'Þrítengi'} á stað ${chainName.principal.locant}${
                chainName.reversed ? ` (talið frá C${carbonCount})` : ''
              }`
            : 'Öll tengi eru einföld'}
        </div>
      </div>

      {/* Instructions */}
      <div className={`mt-3 text-center ${compact ? 'text-xs' : 'text-sm'} text-warm-600`}>
        <p>
          <strong>+/-</strong> bætir við/fjarlægir kolefni • <strong>Smelltu á tengingu</strong> til
          að breyta • <strong className="text-teal-700">+</strong> bætir við metýlhópi
        </p>
        <p role="status" className={oneMultipleNote ? 'mt-1 text-amber-700' : undefined}>
          {oneMultipleNote &&
            'Hér má sameindin hafa eitt tvítengi eða eitt þrítengi, ekki fleiri. Breyttu hinu fyrst í eintengi.'}
        </p>
      </div>
    </div>
  );
}

export default MoleculeBuilder;
