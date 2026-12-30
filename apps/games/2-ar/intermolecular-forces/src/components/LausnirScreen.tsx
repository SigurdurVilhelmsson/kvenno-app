/**
 * Samþynningareiginleikar: vapour-pressure lowering, boiling-point elevation, freezing-point
 * depression and osmotic pressure (book ch. 11.4, m68783). A teaching page with an ungraded
 * Kanna comes first, then ten items from the book on the shared practice loop
 * (`PracticeSection`), ending `N af M rétt`. Every number key is worked out by
 * `engine/lausnir.ts`. A first wrong answer gets the slip behind it, where it can be told, or
 * the method; the key and the working come with the last verdict.
 */

import { InfoBox, Segments } from '@shared/components';
import { useKept } from '@shared/hooks';
import { molarMassOf, printDecimal } from '@shared/utils';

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
import { atSig3, decimalsOf, round, sig3, sig3Decimals } from '../utils/worked';
import { type Asked, PracticeSection, type PracticeScreenProps } from './PracticeSection';

export const LAUSNIR_TITLE = 'Samþynningareiginleikar';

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
        return 'Þú notaðir massahlutfall. Lögmál Raoults notar mólhlutfall: breyttu grömmunum fyrst í mól.';
      return null;
    }
    case 'sudumark':
    case 'frostmark': {
      const solvent = SOLVENTS[item.solvent];
      const start = item.kind === 'sudumark' ? solvent.boils : solvent.freezes;
      const change = Math.abs(key - start);
      if (near(change) || near(-change))
        return item.kind === 'sudumark'
          ? `Þetta er hækkunin, ΔTb. Bættu henni við suðumark hreins leysis, ${printDecimal(solvent.boils)} °C.`
          : `Þetta er lækkunin, ΔTf. Dragðu hana frá frostmarki hreins leysis, ${printDecimal(solvent.freezes)} °C.`;
      if (item.i > 1 && near(pointWith(item, 1)))
        return `Hver formúlueining gefur ${item.i} jónir, svo i = ${item.i}. Án stuðulsins færðu breytinguna eins og hver formúlueining gæfi eina eind.`;
      return null;
    }
    case 'osmosa':
      return near(item.M * R_ATM * item.celsius)
        ? 'Hitastigið á að vera í kelvin: 37 °C = 310,15 K.'
        : null;
  }
}

/** The change of a boiling or freezing point, from the numbers its line prints. */
const printedChange = (item: PointItem): number => {
  const solvent = SOLVENTS[item.solvent];
  const K = item.kind === 'sudumark' ? solvent.Kb : solvent.Kf;
  return atSig3(item.i * K * printedMolality(item));
};
/** The molality as given, or as the masses give it to three figures. */
const printedMolality = (item: PointItem): number =>
  item.solute && item.solventGrams !== undefined
    ? atSig3(molality(printedMoles(item.solute), item.solventGrams))
    : molalityOf(item);
const printedMoles = ({ formula, grams }: { formula: string; grams: number }) =>
  atSig3(grams / molarMassOf(formula));
const mass2 = (formula: string) => printDecimal(molarMassOf(formula), 2);

/** The answer as it is printed, without its unit. */
export function printedAnswer(item: NumericItem): string {
  if (item.kind !== 'sudumark' && item.kind !== 'frostmark') return sig3(numericAnswer(item));
  const solvent = SOLVENTS[item.solvent];
  const start = item.kind === 'sudumark' ? solvent.boils : solvent.freezes;
  const change = printedChange(item);
  // As many decimals as the coarser of the two numbers has. Water's 0 °C is exact.
  const fine = sig3Decimals(change);
  const decimals = start === 0 ? fine : Math.min(fine, Math.max(1, decimalsOf(start)));
  return printDecimal(
    round(item.kind === 'sudumark' ? start + change : start - change, decimals),
    decimals
  );
}

/** The working shown after an answer. */
export function working(item: LausnirItem): string[] {
  switch (item.kind) {
    case 'raoult': {
      const [nSolvent, nSolute] = [printedMoles(item.solvent), printedMoles(item.solute)];
      const X = nSolvent / (nSolvent + nSolute);
      const moles = ({ name, formula, grams }: typeof item.solvent) =>
        `n(${name}) = ${printDecimal(grams)} g / ${mass2(formula)} g/mól = ${sig3(grams / molarMassOf(formula))} mól.`;
      return [
        moles(item.solvent),
        moles(item.solute),
        `Mólhlutfall leysisins: X(leysis) = ${sig3(nSolvent)} / (${sig3(nSolvent)} + ${sig3(nSolute)}) = ${sig3(X)}.`,
        `Lögmál Raoults: P = X(leysis) · P° = ${sig3(X)} × ${printDecimal(item.pure)} ${item.unit} = ${printedAnswer(item)} ${item.unit}.`,
      ];
    }
    case 'sudumark':
    case 'frostmark': {
      const solvent = SOLVENTS[item.solvent];
      const m = printedMolality(item);
      const change = printedChange(item);
      const lines: string[] = [];
      if (item.solute && item.solventGrams !== undefined) {
        const { grams, formula } = item.solute;
        const n = printedMoles(item.solute);
        lines.push(
          `n = ${printDecimal(grams)} g / ${mass2(formula)} g/mól = ${sig3(n)} mól.`,
          `m = ${sig3(n)} mól / ${printDecimal(item.solventGrams / 1000)} kg = ${sig3(m)} m.`
        );
      }
      const boiling = item.kind === 'sudumark';
      const symbols = `${item.i > 1 ? 'i · ' : ''}${boiling ? 'Kb' : 'Kf'} · m`;
      lines.push(
        `${boiling ? 'ΔTb' : 'ΔTf'} = ${symbols} = ${item.i > 1 ? `${item.i} × ` : ''}${printDecimal(boiling ? solvent.Kb : solvent.Kf)} °C/m × ${printDecimal(m)} m = ${sig3(change)} °C.`,
        boiling
          ? `Suðumark: ${printDecimal(solvent.boils)} °C + ${sig3(change)} °C = ${printedAnswer(item)} °C.`
          : `Frostmark: ${printDecimal(solvent.freezes)} °C − ${sig3(change)} °C = ${printedAnswer(item)} °C.`
      );
      return lines;
    }
    case 'osmosa':
      return [
        `T = ${printDecimal(item.celsius)} + 273,15 = ${printDecimal(item.celsius + 273.15, 2)} K.`,
        `Π = M · R · T = ${printDecimal(item.M, 2)} mól/L × ${printDecimal(R_ATM)} L·atm/(mól·K) × ${printDecimal(item.celsius + 273.15, 2)} K = ${printedAnswer(item)} atm.`,
      ];
    case 'val':
      return [...item.why];
  }
}

/** The constants and molar masses an item needs, printed under its question. */
export function givenFor(item: LausnirItem): string | undefined {
  switch (item.kind) {
    case 'raoult':
      return `Mólmassi: ${item.solvent.name} ${mass2(item.solvent.formula)} g/mól og ${item.solute.name} ${mass2(item.solute.formula)} g/mól.`;
    case 'sudumark':
    case 'frostmark': {
      const solvent = SOLVENTS[item.solvent];
      const own =
        item.kind === 'sudumark'
          ? `Suðumark hreins leysis er ${printDecimal(solvent.boils)} °C og Kb = ${printDecimal(solvent.Kb)} °C/m.`
          : `Frostmark hreins leysis er ${printDecimal(solvent.freezes)} °C og Kf = ${printDecimal(solvent.Kf)} °C/m.`;
      return item.solute
        ? `${own} Mólmassi ${item.solute.shown} er ${mass2(item.solute.formula)} g/mól.`
        : own;
    }
    case 'osmosa':
      return `R = ${printDecimal(R_ATM)} L·atm/(mól·K).`;
    case 'val':
      return undefined;
  }
}

/** The method of a numeric item: said after a first wrong try whose slip cannot be told. */
export function methodOf(item: NumericItem): string {
  switch (item.kind) {
    case 'raoult':
      return 'Lögmál Raoults: P = X(leysis) · P°. Finndu fyrst mólhlutfall leysisins úr mólfjöldunum.';
    case 'sudumark':
      return 'Hækkunin er ΔTb = i · Kb · m. Bættu henni við suðumark hreins leysis.';
    case 'frostmark':
      return 'Lækkunin er ΔTf = i · Kf · m. Dragðu hana frá frostmarki hreins leysis.';
    case 'osmosa':
      return 'Π = M · R · T, með T í kelvin.';
  }
}

/** An item as the shared practice loop asks it. */
export function asked(item: LausnirItem): Asked {
  const base = {
    id: item.id,
    setting: item.setting,
    given: givenFor(item),
    question: item.question,
    source: item.source,
    working: working(item),
  };
  if (!isNumeric(item)) return { ...base, kind: 'val', options: item.options };
  return {
    ...base,
    kind: 'tala',
    unit: item.unit,
    answer: printedAnswer(item),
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
  const [solute, setSolute] = useKept<(typeof KANNA_SOLUTES)[number]['id']>(
    'Kanna.solute',
    'sukrosi'
  );
  const [m, setM] = useKept('Kanna.m', 1);
  const i = KANNA_SOLUTES.find((s) => s.id === solute)!.i;
  const bp = boilingPoint('vatn', m, i);
  const fp = freezingPoint('vatn', m, i);
  return (
    <section
      aria-labelledby="lausnir-kanna"
      className="space-y-3 rounded-xl border-2 border-warm-200 p-4 phone:p-3"
    >
      <h2 id="lausnir-kanna" className={HEADING}>
        Prófaðu: efni leyst í vatni
      </h2>
      <Segments
        label="Leyst efni"
        options={KANNA_SOLUTES.map(({ id, name }) => ({ value: id, text: name }))}
        value={solute}
        onChoose={setSolute}
        stacked
      />
      <div>
        <label htmlFor="lausnir-m" className="block text-sm font-semibold text-warm-700">
          Mólalstyrkur: {printDecimal(m, 1)} m
        </label>
        <input
          id="lausnir-m"
          type="range"
          min={0}
          max={2}
          step={0.1}
          value={m}
          onChange={(e) => setM(Number(e.target.value))}
          aria-valuetext={`${printDecimal(m, 1)} m`}
          className="w-full accent-kvenno-orange-600 pointer-coarse:h-11"
        />
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Eindir í hverju kg af vatni: {i} × {printDecimal(m, 1)} = {printDecimal(i * m, 1)} mól.
        Suðumark <strong>{printDecimal(bp, 2)} °C</strong>, frostmark{' '}
        <strong>{printDecimal(fp, 2)} °C</strong>.
      </p>
      <p className="text-sm text-warm-700">
        Berðu saman súkrósa og NaCl við sama mólalstyrk. NaCl gefur tvær eindir á hverja
        formúlueiningu og breytir suðumarki og frostmarki tvöfalt meira. Frostmarkið færist meira en
        suðumarkið, því að Kf vatns er stærri en Kb.
      </p>
    </section>
  );
}

const HEADING = 'text-lg font-bold text-warm-800';
const FORMULA =
  'rounded-lg border border-warm-200 bg-warm-50 px-2 py-1.5 text-center font-mono text-warm-900';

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
      summary="Gufunarþrýstingur, suðumark, frostmark og flæðiþrýstingur lausnar fara öll eftir fjölda leystra einda, ekki gerð þeirra."
    >
      <section aria-labelledby="lausnir-agnir" className="space-y-2 text-sm text-warm-700">
        <h2 id="lausnir-agnir" className={HEADING}>
          Fjöldi einda ræður
        </h2>
        <p>
          <strong>Samþynningareiginleikar</strong> lausnar ráðast aðeins af fjölda leystra einda í
          tilteknu magni leysis, ekki af gerð þeirra. Þeir eru fjórir: lækkun gufunarþrýstings,
          hækkun suðumarks, lækkun frostmarks og flæðiþrýstingur.
        </p>
        <p>
          Styrkurinn er oftast gefinn sem <strong>mólalstyrkur</strong>, m, sem er fjöldi móla af
          leystu efni í hverju kílógrammi leysis. Eining hans er mól/kg og hún er líka skrifuð m:
          0,5 m lausn hefur 0,5 mól í hverju kg af leysi.
        </p>
        <p>
          <strong>Rafkleyfi</strong> er efni sem klofnar í jónir þegar það leysist upp og gefur því
          fleiri eindir en eina. <strong>van &apos;t Hoff-stuðullinn</strong>, i, segir hve margar
          eindir hver eining efnisins gefur: 1 fyrir súkrósa, sem klofnar ekki, 2 fyrir NaCl (Na⁺ og
          Cl⁻) og 3 fyrir CaCl₂ (Ca²⁺ og tvær Cl⁻) ef efnið klofnar að fullu.
        </p>
        <InfoBox kind="watch">
          Táknin eru lík. Hér er m mólalstyrkur (mól í hverju kg af leysi) en ekki massi og M er
          mólstyrkur (mól í hverjum lítra lausnar).
        </InfoBox>
      </section>

      <section aria-labelledby="lausnir-raoult" className="space-y-2 text-sm text-warm-700">
        <h2 id="lausnir-raoult" className={HEADING}>
          Gufunarþrýstingur og lögmál Raoults
        </h2>
        <p>
          <strong>Órokgjarnt</strong> efni gufar ekki upp úr lausninni. Þegar það er leyst upp eru
          færri leysisameindir við yfirborðið. Þá gufa færri upp og gufunarþrýstingurinn lækkar.
          Lögmál Raoults segir hve mikið:
        </p>
        <p className={FORMULA}>P = X(leysis) · P°</p>
        <p>
          P er gufunarþrýstingur lausnarinnar, P° gufunarþrýstingur hreins leysis og X(leysis)
          mólhlutfall leysisins, það er fjöldi móla af leysi deilt með heildarfjölda móla. Lausn sem
          fylgir lögmálinu nákvæmlega kallast <strong>kjörlausn</strong>.
        </p>
      </section>

      <section aria-labelledby="lausnir-mork" className="space-y-2 text-sm text-warm-700">
        <h2 id="lausnir-mork" className={HEADING}>
          Suðumark hækkar og frostmark lækkar
        </h2>
        <p>
          Þegar gufunarþrýstingurinn er lægri þarf lausnin hærra hitastig til að sjóða og hún frýs
          við lægra hitastig en hreinn leysir:
        </p>
        <p className={FORMULA}>ΔTb = i · Kb · m</p>
        <p className={FORMULA}>ΔTf = i · Kf · m</p>
        <p>
          ΔTb er hækkun suðumarksins og ΔTf lækkun frostmarksins. Kb er suðumarkshækkunarfasti
          leysisins og Kf frostmarkslækkunarfasti hans. Fyrir vatn er Kb ={' '}
          {printDecimal(SOLVENTS.vatn.Kb)} °C/m og Kf = {printDecimal(SOLVENTS.vatn.Kf)} °C/m.
        </p>
      </section>

      <Kanna />

      <section aria-labelledby="lausnir-osmosa" className="space-y-2 text-sm text-warm-700">
        <h2 id="lausnir-osmosa" className={HEADING}>
          Himnuflæði
        </h2>
        <p>
          Hálfgegndræp himna hleypir leysinum í gegnum sig en ekki leystu eindunum.{' '}
          <strong>Himnuflæði</strong> kallast það þegar leysir streymir gegnum slíka himnu úr þynnri
          lausn yfir í lausn með hærri styrk. <strong>Flæðiþrýstingur</strong>, Π, er þrýstingurinn
          sem þarf til að stöðva flæðið:
        </p>
        <p className={FORMULA}>Π = i · M · R · T</p>
        <p>
          M er mólstyrkur lausnarinnar, R = {printDecimal(R_ATM)} L·atm/(mól·K) og T hitastigið í
          kelvin. Rauð blóðkorn í lausn með hærri styrk en er innan í þeim missa vatn og skreppa
          saman. Í þynnri lausn bólgna þau.
        </p>
      </section>

      <p className="text-xs text-warm-600">
        Heimild: Efnafræði 2e, kafli 11, „Samþynningareiginleikar“. Tölurnar í æfingunum eru úr
        sýnidæmum og æfingum bókarinnar.
      </p>
    </PracticeSection>
  );
}
