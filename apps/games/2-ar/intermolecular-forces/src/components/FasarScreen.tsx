/**
 * Fasabreytingar og fasarit: phase changes, heating curves and phase diagrams (book ch. 10.3,
 * m68768, and 10.4, m68769). A teaching page with an ungraded heating curve comes first, then
 * ten items from the book on the shared practice loop (`PracticeSection`), ending `N af M
 * rétt`. Every number key is worked out by `engine/fasar.ts`. A first wrong answer gets the
 * slip behind it, where it can be told, or the method; the key and the working come with the
 * last verdict.
 */

import { useState } from 'react';

import { formatDecimal, molarMassOf } from '@shared/utils';

import { type Asked, PracticeSection, type PracticeScreenProps } from './PracticeSection';
import { FASAR_ITEMS, type FasarItem, type NumericItem } from '../data/fasar';
import {
  WATER,
  closeTo,
  heatSteps,
  heatingCurve,
  meltHeat,
  stateAfter,
  totalHeat,
  vaporisationEnthalpy,
  type Step,
} from '../engine/fasar';

export const FASAR_TITLE = 'Fasabreytingar og fasarit';

/** Three significant figures, with a decimal comma. */
export const sig3 = (x: number) => formatDecimal(Number(x.toPrecision(3)));

const isNumeric = (item: FasarItem): item is NumericItem => item.kind !== 'val';

/** The key of a numeric item, in its unit. */
export function numericAnswer(item: NumericItem): number {
  switch (item.kind) {
    case 'vatn': {
      const q = totalHeat(item.mass, item.t1, item.t2);
      return item.released ? -q : q;
    }
    case 'braedsla':
      return meltHeat(item.mass, molarMassOf(item.formula), item.fusion);
    case 'gufunarvermi':
      return vaporisationEnthalpy(item.t1, item.p1, item.t2, item.p2);
  }
}

/** The key of any item: a number, or the text of the right option. */
export function answerOf(item: FasarItem): number | string {
  return isNumeric(item) ? numericAnswer(item) : item.options[0].text;
}

/** The slip behind a wrong number, where it can be told. It never states the key. */
export function numberSlip(item: NumericItem, value: number): string | null {
  const key = numericAnswer(item);
  const near = (x: number) => closeTo(value, x);
  switch (item.kind) {
    case 'vatn': {
      const steps = heatSteps(item.mass, item.t1, item.t2);
      const sign = item.released ? -1 : 1;
      const warmOnly = sign * steps.filter((s) => s.kind === 'hitun').reduce((a, s) => a + s.q, 0);
      const changes = steps.filter((s) => s.kind === 'hamskipti');
      if (near(warmOnly))
        return 'Þú reiknaðir aðeins hitunina, q = m·c·ΔT. Hamskiptin taka líka varma: q = n·ΔH á hverri sléttu ferilsins.';
      // What was left out is named with its relation, never with its amount: a first wrong
      // verdict does not hand over a term of the answer.
      for (const c of changes) {
        if (!near(key - sign * c.q)) continue;
        const melting = c.from === WATER.melts;
        if (item.released)
          return melting
            ? 'Storknunin gleymdist: við 0 °C stendur hitastigið í stað og þar losnar q = n·ΔH(bræðslu).'
            : 'Þéttingin gleymdist: við 100 °C stendur hitastigið í stað og þar losnar q = n·ΔH(gufunar).';
        return melting
          ? 'Bræðslan gleymdist: við 0 °C stendur hitastigið í stað og þar er q = n·ΔH(bræðslu).'
          : 'Gufunin gleymdist: við 100 °C stendur hitastigið í stað og þar er q = n·ΔH(gufunar).';
      }
      if (item.released && near(-key))
        return 'Spurt er um varmann sem losnar, svo svarið er jákvæð tala.';
      return null;
    }
    case 'braedsla':
      return near(item.mass * item.fusion)
        ? 'ΔH(bræðslu) er á mól. Breyttu massanum fyrst í mól með mólmassanum.'
        : null;
    case 'gufunarvermi':
      if (near(key * 1000)) return 'Þetta er ΔH í J/mól. Deildu með 1000 fyrir kJ/mól.';
      if (near(key / Math.LN10))
        return 'Þú notaðir log, en jafnan notar náttúrlega lógaritmann ln.';
      return null;
  }
}

const stepLine = (s: Step, mass: number): string => {
  const name = { ís: 'ís', vatn: 'vatn', gufa: 'gufu' }[s.phase];
  if (s.kind === 'hitun') {
    const c = s.phase === 'ís' ? WATER.cIce : s.phase === 'vatn' ? WATER.cWater : WATER.cSteam;
    return `${s.until > s.from ? 'Hita' : 'Kæla'} ${name} úr ${formatDecimal(s.from)} °C í ${formatDecimal(s.until)} °C: ${formatDecimal(mass)} g × ${formatDecimal(c, 3)} J/(g·°C) × ${formatDecimal(s.until - s.from)} °C = ${sig3(s.q)} kJ.`;
  }
  const n = mass / WATER.M;
  const verb = {
    ís: 'Bræða ísinn',
    vatn: s.to === 'gufa' ? 'Sjóða vatnið' : 'Frysta vatnið',
    gufa: 'Þétta gufuna',
  }[s.phase];
  const dH = s.from === WATER.melts ? WATER.fusion : WATER.vaporisation;
  return `${verb} við ${formatDecimal(s.from)} °C: ${sig3(n)} mól × ${s.q < 0 ? '−' : ''}${formatDecimal(dH)} kJ/mól = ${sig3(s.q)} kJ.`;
};

/** The working shown after an answer. */
export function working(item: FasarItem): string[] {
  switch (item.kind) {
    case 'vatn': {
      const q = totalHeat(item.mass, item.t1, item.t2);
      return [
        `n = ${formatDecimal(item.mass)} g / ${formatDecimal(WATER.M, 2)} g/mól = ${sig3(item.mass / WATER.M)} mól.`,
        ...heatSteps(item.mass, item.t1, item.t2).map((s) => stepLine(s, item.mass)),
        item.released
          ? `Samtals ${sig3(q)} kJ: vatnið gefur frá sér ${sig3(-q)} kJ.`
          : `Samtals ${sig3(q)} kJ.`,
      ];
    }
    case 'braedsla': {
      const M = molarMassOf(item.formula);
      return [
        `M(TiCl₄) = ${formatDecimal(M, 2)} g/mól, svo n = ${formatDecimal(item.mass)} g / ${formatDecimal(M, 2)} g/mól = ${sig3(item.mass / M)} mól.`,
        `q = n · ΔH(bræðslu) = ${sig3(item.mass / M)} mól × ${formatDecimal(item.fusion)} kJ/mól = ${sig3(numericAnswer(item))} kJ.`,
      ];
    }
    case 'gufunarvermi':
      return [
        'Clausius-Clapeyron: ln(P₂/P₁) = (ΔH/R)·(1/T₁ − 1/T₂), með T í kelvin.',
        `T₁ = ${formatDecimal(item.t1 + 273.15)} K og T₂ = ${formatDecimal(item.t2 + 273.15)} K.`,
        `ΔH = 8,314 J/(mól·K) × ln(${formatDecimal(item.p2)}/${formatDecimal(item.p1)}) / (1/T₁ − 1/T₂) = ${sig3(numericAnswer(item))} kJ/mól.`,
      ];
    case 'val':
      return [...item.why];
  }
}

/** The method of a numeric item: said after a first wrong try whose slip cannot be told. */
export function methodOf(item: NumericItem): string {
  switch (item.kind) {
    case 'vatn':
      return 'Leggðu saman varmann á hverjum kafla ferilsins: q = m·c·ΔT þar sem hitastigið breytist og q = n·ΔH þar sem það stendur í stað.';
    case 'braedsla':
      return 'q = n · ΔH(bræðslu). Finndu fyrst mólfjöldann úr massanum.';
    case 'gufunarvermi':
      return 'Clausius-Clapeyron: ln(P₂/P₁) = (ΔH/R)·(1/T₁ − 1/T₂), með T í kelvin.';
  }
}

/** An item as the shared practice loop asks it. */
export function asked(item: FasarItem): Asked {
  const base = {
    id: item.id,
    setting: item.setting,
    question: item.question,
    source: item.source,
    working: working(item),
  };
  if (!isNumeric(item)) return { ...base, kind: 'val', options: item.options };
  const key = numericAnswer(item);
  return {
    ...base,
    kind: 'tala',
    unit: item.unit,
    answer: sig3(key),
    isRight: (value) => closeTo(value, key),
    slip: (value) => numberSlip(item, value),
    method: methodOf(item),
  };
}

const ITEMS = FASAR_ITEMS.map(asked);

const KANNA_MASS = 100;
const KANNA_FROM = -20;
const KANNA_TO = 120;

/** The heating curve of 100 g of ice, with a marker at the heat added so far. */
function Kanna() {
  const total = totalHeat(KANNA_MASS, KANNA_FROM, KANNA_TO);
  const [added, setAdded] = useState(0);
  const state = stateAfter(KANNA_MASS, KANNA_FROM, KANNA_TO, added);
  const points = heatingCurve(KANNA_MASS, KANNA_FROM, KANNA_TO);
  const W = 320;
  const H = 180;
  const x = (q: number) => 30 + (q / total) * (W - 40);
  const y = (t: number) => H - 20 - ((t - KANNA_FROM) / (KANNA_TO - KANNA_FROM)) * (H - 35);
  const plateau =
    state.ice > 0 && state.water > 0
      ? 'bráðnar'
      : state.water > 0 && state.steam > 0
        ? 'sýður'
        : null;
  return (
    <section
      aria-labelledby="fasar-kanna"
      className="space-y-3 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4 phone:p-3"
    >
      <h2 id="fasar-kanna" className="text-lg font-bold text-teal-800">
        Kannaðu: hitunarferill vatns
      </h2>
      <p className="text-sm text-teal-900">
        {KANNA_MASS} g af ís við {KANNA_FROM} °C eru hituð jafnt og þétt. Bættu við varma og fylgstu
        með hitastiginu.
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-md"
        role="img"
        aria-label={`Hitunarferill: hitastig á móti varma. Nú ${formatDecimal(state.t, 1)} °C eftir ${formatDecimal(added)} kJ.`}
      >
        <line x1={30} y1={H - 20} x2={W - 5} y2={H - 20} stroke="#78716c" />
        <line x1={30} y1={10} x2={30} y2={H - 20} stroke="#78716c" />
        {[0, 100].map((t) => (
          <g key={t}>
            <line x1={30} y1={y(t)} x2={W - 5} y2={y(t)} stroke="#d6d3d1" strokeDasharray="3 3" />
            <text x={26} y={y(t) + 4} textAnchor="end" fontSize={10} fill="#57534e">
              {t}
            </text>
          </g>
        ))}
        <text x={W - 5} y={H - 6} textAnchor="end" fontSize={10} fill="#57534e">
          varmi (kJ)
        </text>
        <text x={34} y={18} fontSize={10} fill="#57534e">
          °C
        </text>
        <polyline
          points={points.map((p) => `${x(p.q)},${y(p.t)}`).join(' ')}
          fill="none"
          stroke="#0f766e"
          strokeWidth={2.5}
        />
        <circle cx={x(added)} cy={y(state.t)} r={6} fill="#f36b22" stroke="white" strokeWidth={2} />
      </svg>
      <div>
        <label htmlFor="fasar-varmi" className="block text-sm font-semibold text-teal-900">
          Varmi bætt við: {formatDecimal(added)} kJ
        </label>
        <input
          id="fasar-varmi"
          type="range"
          min={0}
          max={Math.floor(total)}
          step={1}
          value={added}
          onChange={(e) => setAdded(Number(e.target.value))}
          aria-valuetext={`${formatDecimal(added)} kJ`}
          className="w-full"
        />
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Hitastig: <strong>{formatDecimal(state.t, 1)} °C</strong>. Ís {formatDecimal(state.ice, 0)}{' '}
        g, vatn {formatDecimal(state.water, 0)} g, gufa {formatDecimal(state.steam, 0)} g.
        {plateau && ` Vatnið ${plateau}: hitastigið stendur í stað meðan varminn fer í hamskiptin.`}
      </p>
      <p className="text-sm text-warm-700">
        Sléttan við 100 °C er nærri sjöfalt lengri en sú við 0 °C. Við suðu þarf að yfirvinna
        kraftana milli sameindanna að fullu, við bráðnun aðeins að hluta.
      </p>
    </section>
  );
}

/** A water phase diagram, not to scale, as the book draws it. */
function PhaseDiagram() {
  return (
    <svg
      viewBox="0 0 320 200"
      className="w-full max-w-md"
      role="img"
      aria-label="Fasarit vatns, ekki í kvarða: ís til vinstri, vatn efst í miðju, gufa neðst til hægri. Ferlarnir þrír mætast í þrípunktinum og ferillinn milli vatns og gufu endar í markpunktinum."
    >
      <line x1={30} y1={180} x2={310} y2={180} stroke="#78716c" />
      <line x1={30} y1={10} x2={30} y2={180} stroke="#78716c" />
      <text x={310} y={195} textAnchor="end" fontSize={10} fill="#57534e">
        hitastig
      </text>
      <text x={34} y={20} fontSize={10} fill="#57534e">
        þrýstingur
      </text>
      <path d="M 35 178 Q 80 168 110 140" fill="none" stroke="#0f766e" strokeWidth={2} />
      <path d="M 110 140 Q 190 120 270 50" fill="none" stroke="#0f766e" strokeWidth={2} />
      <path d="M 110 140 L 100 15" fill="none" stroke="#0f766e" strokeWidth={2} />
      <circle cx={110} cy={140} r={4} fill="#f36b22" />
      <circle cx={270} cy={50} r={4} fill="#f36b22" />
      <text x={116} y={156} fontSize={10} fill="#9a3412">
        þrípunktur
      </text>
      <text x={262} y={42} textAnchor="end" fontSize={10} fill="#9a3412">
        markpunktur
      </text>
      <text x={55} y={80} fontSize={13} fontWeight="bold" fill="#1e3a8a">
        Ís
      </text>
      <text x={160} y={70} fontSize={13} fontWeight="bold" fill="#1e3a8a">
        Vatn
      </text>
      <text x={210} y={160} fontSize={13} fontWeight="bold" fill="#1e3a8a">
        Gufa
      </text>
    </svg>
  );
}

/**
 * The section's own pages and items, on the practice screen every `Æfing` of this game
 * shares: that screen holds the section bar, the loop and the result.
 */
export function FasarScreen(screen: PracticeScreenProps) {
  return (
    <PracticeSection
      {...screen}
      title={FASAR_TITLE}
      items={ITEMS}
      summary="Á hitunarferli fer varminn ýmist í að hita efnið eða breyta fasa þess, og fasaritið segir hvaða fasi er stöðugur við hvert hitastig og þrýsting."
    >
      <section
        aria-labelledby="fasar-hamskipti"
        className="space-y-2 rounded-xl bg-blue-50 p-4 phone:p-3"
      >
        <h2 id="fasar-hamskipti" className="text-lg font-bold text-blue-800">
          Sex fasabreytingar
        </h2>
        <p className="text-sm text-blue-900">
          <strong>Bráðnun</strong> (fast → vökvi), <strong>uppgufun</strong> (vökvi → gas) og{' '}
          <strong>þurrgufun</strong> (fast → gas) taka til sín varma: kraftarnir milli sameindanna
          eru yfirunnir. Gagnstæðu ferlin, <strong>storknun</strong>, <strong>þétting</strong> og{' '}
          <strong>hélun</strong>, gefa sama varma frá sér.
        </p>
        <p className="text-sm text-blue-900">
          Varminn á mól heitir <strong>bræðsluvermi</strong>, ΔH(bræðslu), og{' '}
          <strong>gufunarvermi</strong>, ΔH(gufunar). Fyrir vatn eru þau{' '}
          {formatDecimal(WATER.fusion)} kJ/mól við 0 °C og {formatDecimal(WATER.vaporisation)}{' '}
          kJ/mól við 100 °C. Því sterkari sem kraftarnir milli sameindanna eru, því stærri eru þau.
        </p>
      </section>

      <section
        aria-labelledby="fasar-ferill"
        className="space-y-2 rounded-xl bg-cyan-50 p-4 phone:p-3"
      >
        <h2 id="fasar-ferill" className="text-lg font-bold text-cyan-800">
          Hitunarferill
        </h2>
        <p className="text-sm text-cyan-900">
          Hitunarferill sýnir hitastig efnis á móti varmanum sem það tekur til sín. Þar sem einn
          fasi hitnar hækkar hitastigið og
        </p>
        <p className="text-center font-mono text-cyan-900">q = m · c · ΔT</p>
        <p className="text-sm text-cyan-900">
          með eðlisvarma íss {formatDecimal(WATER.cIce)}, vatns {formatDecimal(WATER.cWater, 3)} og
          gufu {formatDecimal(WATER.cSteam)} J/(g·°C). Á sléttunum stendur hitastigið í stað meðan
          fasinn breytist, og þar er
        </p>
        <p className="text-center font-mono text-cyan-900">q = n · ΔH</p>
        <p className="text-sm text-cyan-900">
          Heildarvarminn er summa allra hlutanna. Kólni efnið eru allir hlutarnir neikvæðir.
        </p>
      </section>

      <Kanna />

      <section
        aria-labelledby="fasar-fasarit"
        className="space-y-2 rounded-xl bg-amber-50 p-4 phone:p-3"
      >
        <h2 id="fasar-fasarit" className="text-lg font-bold text-amber-800">
          Fasarit
        </h2>
        <PhaseDiagram />
        <p className="text-sm text-amber-900">
          <strong>Fasarit</strong> sýnir í hvaða ham efni er við gefið hitastig og þrýsting. Á
          ferlunum eru tveir fasar í jafnvægi: ferillinn milli vatns og gufu gefur suðumarkið við
          hvern þrýsting. Í <strong>þrípunktinum</strong> eru allir þrír fasarnir í jafnvægi, og
          undir þrýstingi hans getur efnið ekki verið vökvi.
        </p>
        <p className="text-sm text-amber-900">
          Ferillinn milli vökva og gass endar í <strong>markpunktinum</strong>, fyrir vatn 374 °C og
          218 atm. Yfir honum er efnið ofurkritískur vökvi og enginn þrýstingur gerir það að vökva.
          Ferillinn milli íss og vatns hallar örlítið til vinstri, svo bræðslumark íss lækkar með
          þrýstingi; hjá flestum efnum hallar hann til hægri.
        </p>
      </section>

      <p className="text-xs text-warm-600">
        Heimild: Efnafræði 2e, kafli 10, „Fasabreytingar“ og „Fasarit“. Tölurnar í æfingunum eru úr
        sýnidæmum og æfingum bókarinnar.
      </p>
    </PracticeSection>
  );
}
