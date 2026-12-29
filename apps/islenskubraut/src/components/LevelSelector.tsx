import { Level } from '../data/types';

interface LevelSelectorProps {
  selected: Level;
  onChange: (level: Level) => void;
  color: string;
  /** Id of the heading that names the group. */
  labelledBy: string;
}

export const LEVELS: { value: Level; label: string; description: string }[] = [
  { value: 'A1', label: 'A1', description: 'Byrjendastig' },
  { value: 'A2', label: 'A2', description: 'Grunnstig' },
  { value: 'B1', label: 'B1', description: 'Miðstig' },
];

export function LevelSelector({ selected, onChange, color, labelledBy }: LevelSelectorProps) {
  return (
    // On a phone the three share the row: narrower padding, so "Byrjendastig" fits in a wide
    // fallback font (DejaVu Sans) as well as in DM Sans, and min-w-0 so none can push the page
    // sideways.
    <div role="group" aria-labelledby={labelledBy} className="flex gap-3 phone:gap-2">
      {LEVELS.map((level) => {
        const isSelected = selected === level.value;
        return (
          <button
            key={level.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(level.value)}
            className={`
              flex-1 min-w-0 sm:flex-none px-5 py-3 phone:px-2 rounded-xl font-semibold text-center transition-all duration-200
              ${
                isSelected
                  ? 'text-white shadow-lg scale-105'
                  : 'bg-warm-100 text-warm-600 hover:bg-warm-200'
              }
            `}
            style={isSelected ? { backgroundColor: color } : undefined}
          >
            <div className="text-lg">{level.label}</div>
            <div className={`text-xs mt-0.5 ${isSelected ? 'text-white' : 'text-warm-600'}`}>
              {level.description}
            </div>
          </button>
        );
      })}
    </div>
  );
}
