import { useEffect, useMemo, useRef } from 'react';

import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import {
  ELEMENTS,
  CATEGORY_COLORS,
  APPROX_MASSES,
  type Element,
  type ElementCategory,
} from '../data/elements';

interface PeriodicTableProps {
  onClose: () => void;
  /** Show approximate masses instead of exact */
  showApproximate?: boolean;
  /** The elements of the compound being asked about, ringed in the table. */
  highlightElements?: string[];
  /** That compound's formula, for the line that says what the ring means. */
  highlightLabel?: string;
  /** Show element info on click */
  onElementClick?: (element: Element) => void;
}

/** An atomic mass as the table prints it, to three decimals or rounded. */
function massText(element: Element, rounded: boolean): string {
  const approx = APPROX_MASSES[element.symbol] ?? Math.round(element.atomicMass);
  return rounded ? formatDecimal(approx) : formatDecimal(element.atomicMass, 3);
}

/** The ring round an element of the compound: dark, since orange is the student's own choice. */
const HIGHLIGHT = 'ring-2 ring-warm-900 ring-offset-1';

/** Two buttons of which one is chosen, as every switch between two views is drawn. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex overflow-hidden rounded-lg border-2 border-warm-300"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`px-3 py-2 pointer-coarse:min-h-11 text-sm font-semibold transition-colors ${
            value === option.value
              ? 'bg-kvenno-orange-600 text-white'
              : 'bg-white text-warm-700 hover:bg-warm-100'
          }`}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}

// Element cell component
function ElementCell({
  element,
  showApproximate,
  isHighlighted,
  isSelected,
  isFaded,
  onClick,
}: {
  element: Element;
  showApproximate: boolean;
  isHighlighted: boolean;
  isSelected: boolean;
  /** A search is on and this element is not in it. */
  isFaded: boolean;
  onClick?: () => void;
}) {
  const colors = CATEGORY_COLORS[element.category];
  const mass = massText(element, showApproximate);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        w-full h-full min-h-[56px] p-0 md:p-1 rounded-md border-2 transition-all
        flex flex-col items-center justify-center text-center
        hover:scale-110 hover:z-10 hover:shadow-lg
        ${colors.bg} ${colors.text} ${colors.border}
        ${isHighlighted && !isSelected ? HIGHLIGHT : ''}
        ${isSelected ? 'ring-4 ring-kvenno-orange ring-offset-2 scale-110 z-10' : ''}
        ${isFaded ? 'opacity-25' : ''}
      `}
    >
      <span className="text-[12px] md:text-[10px] leading-none md:leading-normal text-warm-500">
        {element.atomicNumber}
      </span>
      <span className="text-base md:text-lg font-bold leading-tight">{element.symbol}</span>
      <span className="text-[12px] md:text-[10px] font-mono leading-tight">
        {showApproximate ? `≈${mass}` : mass}
      </span>
    </button>
  );
}

// Empty cell placeholder
function EmptyCell() {
  return <div className="w-full h-full min-h-[56px]" />;
}

export function PeriodicTable({
  onClose,
  showApproximate = false,
  highlightElements = [],
  highlightLabel,
  onElementClick,
}: PeriodicTableProps) {
  const [search, setSearch] = useKept('PeriodicTable.search', '');
  const [selectedElement, setSelectedElement] = useKept<Element | null>(
    'PeriodicTable.selectedElement',
    null
  );
  const [viewMode, setViewMode] = useKept<'grid' | 'list'>('PeriodicTable.viewMode', 'grid');
  const [showApprox, setShowApprox] = useKept('PeriodicTable.showApprox', showApproximate);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Trap focus within the modal and close on Escape.
  useEffect(() => {
    closeButtonRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // Build periodic table grid (18 groups x 7 periods for main table)
  const periodicGrid = useMemo(() => {
    const grid: (Element | null)[][] = [];

    // Create 7 periods (rows)
    for (let period = 1; period <= 7; period++) {
      const row: (Element | null)[] = [];
      // Create 18 groups (columns)
      for (let group = 1; group <= 18; group++) {
        const element = ELEMENTS.find((e) => e.period === period && e.group === group);
        row.push(element || null);
      }
      grid.push(row);
    }

    return grid;
  }, []);

  // What the search finds: the only ones in the list, and the ones that stay clear in the table.
  const filteredElements = useMemo(() => {
    if (!search.trim()) return ELEMENTS;
    const searchLower = search.trim().toLowerCase();
    return ELEMENTS.filter(
      (el) =>
        el.symbol.toLowerCase().includes(searchLower) ||
        el.name.toLowerCase().includes(searchLower) ||
        el.atomicNumber.toString() === searchLower
    );
  }, [search]);

  const found = new Set(filteredElements.map((el) => el.symbol));

  const highlightSet = new Set(highlightElements);

  const handleElementClick = (element: Element) => {
    setSelectedElement(element);
    onElementClick?.(element);
  };

  // Category legend
  const categories: { key: ElementCategory; label: string }[] = [
    { key: 'alkali-metal', label: 'Alkalímálmar' },
    { key: 'alkaline-earth', label: 'Jarðalkalímálmar' },
    { key: 'transition-metal', label: 'Hliðarmálmar' },
    { key: 'post-transition-metal', label: 'Tregir málmar' },
    { key: 'metalloid', label: 'Hálfmálmar' },
    { key: 'nonmetal', label: 'Aðrir málmleysingjar' },
    { key: 'halogen', label: 'Halógen' },
    { key: 'noble-gas', label: 'Eðalgös' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="periodic-table-title"
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Below md the whole card scrolls, with the header and the element detail
          pinned, so a phone in either orientation keeps the table in view; at md
          the fixed header and footer around a scrolling table return. */}
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[95dvh] overflow-y-auto overscroll-contain md:overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-20 md:static md:z-auto bg-kvenno-orange-600 text-white p-3 md:p-4 flex justify-between items-center shrink-0">
          <div>
            <h2 id="periodic-table-title" className="text-xl md:text-2xl font-bold">
              Lotukerfið
            </h2>
            <p className="text-xs md:text-sm">Ýttu á frumefni til að sjá nánari upplýsingar.</p>
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="shrink-0 text-white hover:text-warm-200 text-2xl font-bold w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Loka lotukerfinu"
          >
            ×
          </button>
        </div>

        {/* Controls */}
        <div className="p-3 md:p-4 border-b border-warm-200 bg-warm-50 shrink-0">
          <div className="flex flex-wrap gap-2 md:gap-4 items-center">
            <input
              type="text"
              placeholder="Leita: nafn, tákn eða sætistala"
              aria-label="Leita að frumefni"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-[150px] px-3 py-2 pointer-coarse:min-h-11 border-2 border-warm-300 rounded-lg focus:border-kvenno-orange focus:outline-none text-sm"
            />

            <Choice
              label="Hvernig frumefnin eru sýnd"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'grid', text: 'Tafla' },
                { value: 'list', text: 'Listi' },
              ]}
            />
            <Choice
              label="Atómmassi"
              value={showApprox ? 'rounded' : 'exact'}
              onChange={(value) => setShowApprox(value === 'rounded')}
              options={[
                { value: 'rounded', text: 'Námundaður massi' },
                { value: 'exact', text: 'Nákvæmur massi' },
              ]}
            />
          </div>
          {highlightLabel && (
            <p className="mt-2 text-sm text-warm-700">
              <span
                className={`mr-2.5 ml-1 inline-block h-4 w-4 rounded-[3px] bg-warm-100 align-[-3px] ${HIGHLIGHT}`}
                aria-hidden="true"
              />
              Dökkur rammi er um frumefnin í {highlightLabel}.
            </p>
          )}
          <p role="status" className="text-sm text-warm-700">
            {filteredElements.length === 0 &&
              'Ekkert frumefni í þessu lotukerfi passar við leitina.'}
          </p>
        </div>

        {/* Content */}
        <div className="flex-none md:flex-1 md:overflow-auto p-2 md:p-4">
          {viewMode === 'grid' ? (
            <div>
              {/* Periodic Table Grid. Eighteen columns cannot fit a phone at a
                  size anyone can tap or read, so below md the grid keeps
                  56px cells and scrolls sideways inside its own box. Its side
                  padding keeps a selected cell's enlarged ring from being
                  clipped by that box. */}
              <p className="md:hidden text-xs text-warm-500 mb-1">
                Strjúktu til hliðar til að sjá allt lotukerfið.
              </p>
              <div className="overflow-x-auto px-2.5 md:overflow-visible md:px-0">
                <div
                  className="grid gap-0.5 min-w-[66rem] md:min-w-0"
                  style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
                >
                  {/* Group numbers header */}
                  {Array.from({ length: 18 }, (_, i) => (
                    <div
                      key={`group-${i + 1}`}
                      className="text-center text-xs text-warm-500 font-semibold py-1"
                    >
                      <span className="sr-only">Flokkur </span>
                      {i + 1}
                    </div>
                  ))}

                  {/* Periodic table rows */}
                  {periodicGrid.map((row, periodIdx) =>
                    row.map((element, groupIdx) => (
                      <div key={`${periodIdx}-${groupIdx}`} className="aspect-square">
                        {element ? (
                          <ElementCell
                            element={element}
                            showApproximate={showApprox}
                            isHighlighted={highlightSet.has(element.symbol)}
                            isSelected={selectedElement?.symbol === element.symbol}
                            isFaded={!found.has(element.symbol)}
                            onClick={() => handleElementClick(element)}
                          />
                        ) : (
                          <EmptyCell />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Category Legend */}
              <div className="mt-4 pt-4 border-t border-warm-200">
                <h3 className="text-sm font-bold text-warm-700 mb-2">
                  Litirnir sýna gerð frumefnisins
                </h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const colors = CATEGORY_COLORS[cat.key];
                    return (
                      <div
                        key={cat.key}
                        className={`px-2 py-1 rounded text-xs font-medium ${colors.bg} ${colors.text} ${colors.border} border`}
                      >
                        {cat.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* List View */
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredElements.map((element) => (
                <button
                  type="button"
                  key={element.symbol}
                  onClick={() => handleElementClick(element)}
                  className={`
                    p-3 rounded-lg border-2 transition-all text-left
                    hover:shadow-md hover:scale-[1.02]
                    ${CATEGORY_COLORS[element.category].bg}
                    ${CATEGORY_COLORS[element.category].border}
                    ${selectedElement?.symbol === element.symbol ? 'ring-4 ring-kvenno-orange' : highlightSet.has(element.symbol) ? HIGHLIGHT : ''}
                  `}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-warm-800">{element.symbol}</span>
                    <span className="text-xs text-warm-600">sætistala {element.atomicNumber}</span>
                  </div>
                  <div className="text-sm text-warm-700">{element.name}</div>
                  <div className="text-sm font-mono text-warm-600 mt-1">
                    {showApprox && '≈ '}
                    {massText(element, showApprox)} g/mól
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Element Detail Panel */}
        {selectedElement && (
          <div className="sticky bottom-0 z-20 md:static md:z-auto border-t border-warm-200 bg-warm-50 p-3 md:p-4 shrink-0">
            {/* Below md the facts drop to a full-width row under the name (the
                wrapper is display: contents there), since beside the symbol
                they would be two 75px columns on a 320px phone. */}
            <div className="flex flex-wrap md:flex-nowrap items-start gap-3 md:gap-4">
              <div
                className={`
                w-14 h-14 md:w-20 md:h-20 shrink-0 rounded-xl flex flex-col items-center justify-center
                ${CATEGORY_COLORS[selectedElement.category].bg}
                ${CATEGORY_COLORS[selectedElement.category].border}
                border-2
              `}
              >
                <span className="text-xs text-warm-500">{selectedElement.atomicNumber}</span>
                <span className="text-2xl md:text-3xl font-bold">{selectedElement.symbol}</span>
              </div>
              <div className="contents md:block md:flex-1 md:min-w-0">
                <h3 className="flex-1 min-w-0 self-center text-lg md:text-xl font-bold text-warm-800">
                  {selectedElement.name}
                </h3>
                <div className="order-last basis-full grid grid-cols-2 sm:grid-cols-4 gap-1.5 md:gap-2 md:mt-2 text-sm">
                  <div className="bg-white rounded-lg p-1.5 md:p-2 border border-warm-200">
                    <div className="text-warm-500 text-xs">Sætistala</div>
                    <div className="font-bold">{selectedElement.atomicNumber}</div>
                  </div>
                  <div className="bg-white rounded-lg p-1.5 md:p-2 border border-warm-200">
                    <div className="text-warm-500 text-xs">Atómmassi, nákvæmur</div>
                    <div className="font-bold font-mono">
                      {massText(selectedElement, false)} g/mól
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-1.5 md:p-2 border border-warm-200">
                    <div className="text-warm-500 text-xs">Atómmassi, námundaður</div>
                    <div className="font-bold font-mono">
                      ≈ {massText(selectedElement, true)} g/mól
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-1.5 md:p-2 border border-warm-200">
                    <div className="text-warm-500 text-xs">Staðsetning</div>
                    <div className="font-bold">
                      Lota {selectedElement.period}, flokkur {selectedElement.group}
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedElement(null)}
                aria-label="Loka nánari upplýsingum"
                className="shrink-0 pointer-coarse:min-w-11 pointer-coarse:min-h-11 text-warm-500 hover:text-warm-600 text-xl"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="bg-warm-100 p-3 text-center text-sm text-warm-600 shrink-0">
          <p>
            Talan undir tákninu er atómmassinn: massi eins atóms í amu og eins móls í g. Hér eru{' '}
            {ELEMENTS.length} frumefni af 118.
          </p>
        </div>
      </div>
    </div>
  );
}
