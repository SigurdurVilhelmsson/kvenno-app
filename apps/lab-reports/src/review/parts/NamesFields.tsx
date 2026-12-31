import { useId } from 'react';

import { FOCUS } from '../styles';

/** What has been typed about who wrote the report and with whom. */
export interface TypedNames {
  author: string;
  partners: string;
  /** Said to have worked with nobody, so that an empty field is not a forgotten one. */
  alone: boolean;
}

function NameField({
  label,
  hint,
  value,
  disabled = false,
  onType,
}: {
  label: string;
  hint: string;
  value: string;
  disabled?: boolean;
  onType: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-semibold text-warm-900">
        {label}
      </label>
      <p id={`${id}-hint`} className="text-sm text-warm-600">
        {hint}
      </p>
      <input
        id={id}
        type="text"
        value={value}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        aria-describedby={`${id}-hint`}
        className={`mt-1 block min-h-11 w-full rounded-lg border-2 border-warm-300 px-3 py-2 text-base text-warm-900 hover:border-kvenno-orange disabled:border-warm-200 disabled:bg-warm-100 disabled:text-warm-600 ${FOCUS}`}
        onChange={(event) => onType(event.target.value)}
      />
    </div>
  );
}

/** The step where the names to hide are typed. */
export function NamesFields({
  typed,
  onChange,
}: {
  typed: TypedNames;
  onChange: (typed: TypedNames) => void;
}) {
  return (
    <fieldset className="space-y-4">
      <legend className="font-heading text-lg font-bold text-warm-900">4. Nöfn</legend>
      <p className="text-warm-700">
        Vefurinn felur þessi nöfn, í öllum föllum, áður en gervigreindin les skýrsluna. Hann setur
        þau aftur inn í svarið.
      </p>
      <NameField
        label="Höfundur"
        hint="Fullt nafn þess sem skrifaði skýrsluna."
        value={typed.author}
        onType={(author) => onChange({ ...typed, author })}
      />
      <div>
        <NameField
          label="Samstarfsfólk"
          hint="Full nöfn með kommu á milli."
          value={typed.partners}
          disabled={typed.alone}
          onType={(partners) => onChange({ ...typed, partners })}
        />
        <label className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 text-warm-800">
          <input
            type="checkbox"
            className={`h-4 w-4 accent-kvenno-orange ${FOCUS}`}
            checked={typed.alone}
            onChange={(event) => onChange({ ...typed, alone: event.target.checked })}
          />
          Ekkert samstarfsfólk
        </label>
      </div>
    </fieldset>
  );
}
