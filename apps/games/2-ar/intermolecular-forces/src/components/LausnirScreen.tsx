/**
 * Samþynningareiginleikar: vapour-pressure lowering, boiling-point elevation, freezing-point
 * depression and osmotic pressure (book ch. 11.4, m68783). A teaching page with an ungraded
 * Kanna comes first, then ten items from the book on the shared practice loop
 * (`PracticeSection`), ending `N af M rétt`. Every number key is worked out by
 * `engine/lausnir.ts`. A first wrong answer gets the slip behind it, where it can be told, or
 * the method; the key and the working come with the last verdict.
 */

import { useState } from 'react';

import { formatDecimal, molarMassOf } from '@shared/utils';

import { type Asked, PracticeSection, type PracticeScreenProps } from './PracticeSection';
import { LAUSNIR_ITEMS, type LausnirItem, type NumericItem, type PointItem } from '../data/lausnir';
import {
  R_ATM,
  SOLVENTS,
  boilingPoint,
  freezingPoint,
  molality,
  osmoticPressure,
  raoult,
} from '../engine/lausnir';

export const LAUSNIR_TITLE = 'Samþynningareiginleikar';

/** Three significant figures, with a decimal comma. */
export const sig3 = (x: number) => formatDecimal(Number(x.toPrecision(3)));

const isNumeric = (item: LausnirItem): item is NumericItem => item.kind !== 'val';

/** The molality of a boiling- or freezing-point item, given or from the masses. */
export function molalityOf(item: PointItem): number {
  if (item.m !== undefined) return item.m;
  if (!item.solute || item.solventGrams === undefined) throw new Error(`${item.id} has no amount`);
  return molality(item.solute.grams / molarMassOf(item.solute.formula), item.solventGrams);
}

const pointWith = (item: PointItem, i: number) =>
  item.kind === 'sudumark'
    ? boilingPoint(item.solvent, molalityOf(item), i)
    : freezingPoint(item.solvent, molalityOf(item), i);

/** The key of a numeric item, in its unit. */
export function numericAnswer(item: NumericItem): number {
  switch (item.kind) {
    case 'raoult':
      return raoult(
        item.solvent.grams / molarMassOf(item.solvent.formula),
        item.solute.grams / molarMassOf(item.solute.formula),
        item.pure
      );
    case 'sudumark':
    case 'frostmark':
      return pointWith(item, item.i);
    case 'osmosa':
      return osmoticPressure(item.M, item.celsius);
  }
}

/** The key of any item: a number, or the text of the right option. */
export function answerOf(item: LausnirItem): number | string {
  return isNumeric(item) ? numericAnswer(item) : item.options[0].text;
}

/**
 * Whether a typed number is right. A boiling or freezing point is graded on its change, within
 * 5 %, since 1 % of 80 °C would pass the pure solvent's own boiling point; the rest within 1 %,
 * or 0,5 % for a vapour pressure, so the pure solvent's is refused.
 */
export function isRight(item: NumericItem, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const key = numericAnswer(item);
  if (item.kind === 'sudumark' || item.kind === 'frostmark') {
    const start =
      item.kind === 'sudumark' ? SOLVENTS[item.solvent].boils : SOLVENTS[item.solvent].freezes;
    return Math.abs(value - key) <= Math.abs(key - start) * 0.05;
  }
  return Math.abs(value - key) <= Math.abs(key) * (item.kind === 'raoult' ? 0.005 : 0.01);
}

/** The slip behind a wrong number, where it can be told. It never states the key. */
export function numberSlip(item: NumericItem, value: number): string | null {
  const key = numericAnswer(item);
  const near = (x: number) =>
    Number.isFinite(x) && Math.abs(value - x) <= Math.abs(x) * 0.01 + 0.005;
  switch (item.kind) {
    case 'raoult': {
      if (near(item.pure - key))
        return 'Þetta er lækkun gufunarþrýstingsins. Spurt er um gufunarþrýsting lausnarinnar sjálfrar.';
      const massShare = item.solvent.grams / (item.solvent.grams + item.solute.grams);
      if (near(massShare * item.pure))
        return 'Þú notaðir massahlutfall. Lögmál Raoults notar mólbrot: breyttu grömmunum fyrst í mól.';
      return null;
    }
    case 'sudumark':
    case 'frostmark': {
      const solvent = SOLVENTS[item.solvent];
      const start = item.kind === 'sudumark' ? solvent.boils : solvent.freezes;
      const change = Math.abs(key - start);
      if (near(change) || near(-change))
        return item.kind === 'sudumark'
          ? `Þetta er hækkunin, ΔTb. Bættu henni við suðumark hreins leysis, ${formatDecimal(solvent.boils)} °C.`
          : `Þetta er lækkunin, ΔTf. Dragðu hana frá frostmarki hreins leysis, ${formatDecimal(solvent.freezes)} °C.`;
      if (item.i > 1 && near(pointWith(item, 1)))
        return `Hver formúlueining gefur ${item.i} jónir, svo i = ${item.i}. Án hans færðu breytinguna fyrir eina ögn.`;
      return null;
    }
    case 'osmosa':
      return near(item.M * R_ATM * item.celsius)
        ? 'Hitastigið á að vera í kelvin: 37 °C = 310,15 K.'
        : null;
  }
}

/** The working shown after an answer. */
export function working(item: LausnirItem): string[] {
  switch (item.kind) {
    case 'raoult': {
      const nSolvent = item.solvent.grams / molarMassOf(item.solvent.formula);
      const nSolute = item.solute.grams / molarMassOf(item.solute.formula);
      const X = nSolvent / (nSolvent + nSolute);
      return [
        `Mól leysis: ${sig3(nSolvent)} mól. Mól uppleysts efnis: ${sig3(nSolute)} mól.`,
        `Mólbrot leysisins: X = ${sig3(nSolvent)} / (${sig3(nSolvent)} + ${sig3(nSolute)}) = ${sig3(X)}.`,
        `Lögmál Raoults: P = X · P° = ${sig3(X)} × ${formatDecimal(item.pure)} = ${sig3(numericAnswer(item))} ${item.unit}.`,
      ];
    }
    case 'sudumark':
    case 'frostmark': {
      const solvent = SOLVENTS[item.solvent];
      const m = molalityOf(item);
      const lines: string[] = [];
      if (item.solute && item.solventGrams !== undefined) {
        const n = item.solute.grams / molarMassOf(item.solute.formula);
        lines.push(
          `n = ${formatDecimal(item.solute.grams)} g / ${formatDecimal(molarMassOf(item.solute.formula), 2)} g/mól = ${sig3(n)} mól, svo m = ${sig3(n)} mól / ${formatDecimal(item.solventGrams / 1000, 3)} kg = ${sig3(m)} m.`
        );
      }
      const K = item.kind === 'sudumark' ? solvent.Kb : solvent.Kf;
      const change = item.i * K * m;
      lines.push(
        item.kind === 'sudumark'
          ? `ΔTb = ${item.i > 1 ? `i · ` : ''}Kb · m = ${item.i > 1 ? `${item.i} × ` : ''}${formatDecimal(K)} °C/m × ${sig3(m)} m = ${sig3(change)} °C.`
          : `ΔTf = ${item.i > 1 ? `i · ` : ''}Kf · m = ${item.i > 1 ? `${item.i} × ` : ''}${formatDecimal(K)} °C/m × ${sig3(m)} m = ${sig3(change)} °C.`,
        item.kind === 'sudumark'
          ? `Suðumark: ${formatDecimal(solvent.boils)} °C + ${sig3(change)} °C = ${formatDecimal(numericAnswer(item), 2)} °C.`
          : `Frostmark: ${formatDecimal(solvent.freezes)} °C − ${sig3(change)} °C = ${sig3(numericAnswer(item))} °C.`
      );
      return lines;
    }
    case 'osmosa':
      return [
        `Π = M · R · T, með T í kelvin: ${formatDecimal(item.celsius)} °C = ${formatDecimal(item.celsius + 273.15)} K.`,
        `Π = ${formatDecimal(item.M)} mól/L × ${formatDecimal(R_ATM)} L·atm/(mól·K) × ${formatDecimal(item.celsius + 273.15)} K = ${sig3(numericAnswer(item))} atm.`,
      ];
    case 'val':
      return [...item.why];
  }
}

/** The method of a numeric item: said after a first wrong try whose slip cannot be told. */
export function methodOf(item: NumericItem): string {
  switch (item.kind) {
    case 'raoult':
      return 'Lögmál Raoults: P = X(leysis) · P°. Finndu fyrst mólbrot leysisins úr mólfjöldunum.';
    case 'sudumark':
      return 'ΔTb = i · Kb · m. Bættu hækkuninni við suðumark hreins leysis.';
    case 'frostmark':
      return 'ΔTf = i · Kf · m. Dragðu lækkunina frá frostmarki hreins leysis.';
    case 'osmosa':
      return 'Π = M · R · T, með T í kelvin.';
  }
}

/** An item as the shared practice loop asks it. */
export function asked(item: LausnirItem): Asked {
  const base = {
    id: item.id,
    setting: item.setting,
    question: item.question,
    source: item.source,
    working: working(item),
  };
  if (!isNumeric(item)) return { ...base, kind: 'val', options: item.options };
  return {
    ...base,
    kind: 'tala',
    unit: item.unit,
    answer: sig3(numericAnswer(item)),
    isRight: (value) => isRight(item, value),
    slip: (value) => numberSlip(item, value),
    method: methodOf(item),
  };
}

const ITEMS = LAUSNIR_ITEMS.map(asked);

const KANNA_SOLUTES = [
  { id: 'sukrosi', name: 'Súkrósi', i: 1 },
  { id: 'nacl', name: 'NaCl', i: 2 },
  { id: 'cacl2', name: 'CaCl₂', i: 3 },
] as const;

/** Water with a solute in it: the particle molality moves the boiling and freezing points. */
function Kanna() {
  const [solute, setSolute] = useState<(typeof KANNA_SOLUTES)[number]['id']>('sukrosi');
  const [m, setM] = useState(1);
  const i = KANNA_SOLUTES.find((s) => s.id === solute)!.i;
  const bp = boilingPoint('vatn', m, i);
  const fp = freezingPoint('vatn', m, i);
  return (
    <section
      aria-labelledby="lausnir-kanna"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="lausnir-kanna" className="text-lg font-bold text-teal-800">
        Kannaðu: efni leyst í vatni
      </h2>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-teal-900">Uppleyst efni</legend>
        <div className="flex flex-wrap gap-2">
          {KANNA_SOLUTES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSolute(s.id)}
              aria-pressed={s.id === solute}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm pointer-coarse:min-h-11 ${
                s.id === solute
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-100'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="lausnir-m" className="block text-sm font-semibold text-teal-900">
          Mólalstyrkur: {formatDecimal(m, 1)} m
        </label>
        <input
          id="lausnir-m"
          type="range"
          min={0}
          max={2}
          step={0.1}
          value={m}
          onChange={(e) => setM(Number(e.target.value))}
          aria-valuetext={`${formatDecimal(m, 1)} m`}
          className="w-full"
        />
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Agnir í hverju kg af vatni: {i} × {formatDecimal(m, 1)} = {formatDecimal(i * m, 1)} mól.
        Suðumark <strong>{formatDecimal(bp, 2)} °C</strong>, frostmark{' '}
        <strong>{formatDecimal(fp, 2)} °C</strong>.
      </p>
      <p className="text-sm text-warm-700">
        Berðu saman súkrósa og NaCl við sama mólalstyrk: NaCl gefur tvær agnir á hverja
        formúlueiningu og breytir báðum mörkunum tvöfalt meira. Frostmarkið færist meira en
        suðumarkið, því Kf vatns er stærri en Kb.
      </p>
    </section>
  );
}

/**
 * The section's own pages and items, on the practice screen every `Æfing` of this game
 * shares: that screen holds the section bar, the loop and the result.
 */
export function LausnirScreen(screen: PracticeScreenProps) {
  return (
    <PracticeSection
      {...screen}
      title={LAUSNIR_TITLE}
      items={ITEMS}
      summary="Gufunarþrýstingur, suðumark, frostmark og osmósuþrýstingur lausnar fara öll eftir fjölda uppleystra agna, ekki gerð þeirra."
    >
      <section
        aria-labelledby="lausnir-agnir"
        className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
      >
        <h2 id="lausnir-agnir" className="text-lg font-bold text-blue-800">
          Fjöldi agna ræður
        </h2>
        <p className="text-sm text-blue-900">
          <strong>Samþynningareiginleikar</strong> lausnar ráðast aðeins af fjölda uppleystra agna í
          tilteknu magni leysis, ekki af gerð þeirra. Þeir eru lækkun gufunarþrýstings, hækkun
          suðumarks, lækkun frostmarks og osmósuþrýstingur.
        </p>
        <p className="text-sm text-blue-900">
          Styrkurinn er oftast <strong>mólalstyrkur</strong>, m: mól uppleysts efnis í hverju
          kílógrammi leysis. Rafkleyfi gefur fleiri agnir en formúlueiningarnar:{' '}
          <strong>van &apos;t Hoff-stuðullinn</strong>, i, er 1 fyrir súkrósa, 2 fyrir NaCl og 3
          fyrir CaCl₂ við fullkomna sundrun.
        </p>
      </section>

      <section
        aria-labelledby="lausnir-raoult"
        className="space-y-2 rounded-xl bg-cyan-50 p-4 phone:p-3"
      >
        <h2 id="lausnir-raoult" className="text-lg font-bold text-cyan-800">
          Gufunarþrýstingur og lögmál Raoults
        </h2>
        <p className="text-sm text-cyan-900">
          Órokgjarnar agnir við yfirborðið hindra leysisameindirnar í að gufa upp, svo
          gufunarþrýstingurinn lækkar. Lögmál Raoults segir, með X mólbrot leysisins og P°
          gufunarþrýsting hreins leysis,
        </p>
        <p className="text-center font-mono text-cyan-900">P = X(leysis) · P°</p>
        <p className="text-sm text-cyan-900">
          Lægri gufunarþrýstingur þýðir að lausnin þarf hærra hitastig til að sjóða, og hún frýs við
          lægra hitastig:
        </p>
        <p className="text-center font-mono text-cyan-900">ΔTb = i · Kb · m</p>
        <p className="text-center font-mono text-cyan-900">ΔTf = i · Kf · m</p>
        <p className="text-sm text-cyan-900">
          Kb og Kf eru fastar leysisins. Fyrir vatn eru þeir {formatDecimal(SOLVENTS.vatn.Kb)} og{' '}
          {formatDecimal(SOLVENTS.vatn.Kf)} °C/m.
        </p>
      </section>

      <Kanna />

      <section
        aria-labelledby="lausnir-osmosa"
        className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
      >
        <h2 id="lausnir-osmosa" className="text-lg font-bold text-amber-800">
          Osmósa
        </h2>
        <p className="text-sm text-amber-900">
          Í <strong>osmósu</strong> flæðir leysir gegnum hálfgegndræpa himnu úr þynnri lausn yfir í
          þéttari. <strong>Osmósuþrýstingur</strong> er þrýstingurinn sem þarf til að stöðva flæðið:
        </p>
        <p className="text-center font-mono text-amber-900">Π = i · M · R · T</p>
        <p className="text-sm text-amber-900">
          með M mólstyrk, R = {formatDecimal(R_ATM)} L·atm/(mól·K) og T í kelvin. Blóðkorn í þéttari
          lausn en sinni eigin missa vatn og skreppa saman; í þynnri lausn bólgna þau.
        </p>
      </section>

      <p className="text-xs text-warm-600">
        Heimild: Efnafræði 2e, kafli 11, „Samþynningareiginleikar“. Tölurnar í æfingunum eru úr
        sýnidæmum og æfingum bókarinnar.
      </p>
    </PracticeSection>
  );
}
