/**
 * Fasabreytingar og fasarit: phase changes, heating curves and phase diagrams (book ch. 10.3,
 * m68768, and 10.4, m68769). A teaching page with an ungraded heating curve comes first, then
 * ten items from the book on the shared practice loop (`PracticeSection`), ending `N af M
 * rétt`. Every number key is worked out by `engine/fasar.ts`. A first wrong answer gets the
 * slip behind it, where it can be told, or the method; the key and the working come with the
 * last verdict.
 */

import { InfoBox } from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatScientific, molarMassOf, printDecimal } from '@shared/utils';

import { FASAR_ITEMS, type FasarItem, type NumericItem } from '../data/fasar';
import {
  R,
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
import { round, sig3 } from '../utils/worked';
import { type Asked, PracticeSection, type PracticeScreenProps } from './PracticeSection';

export const FASAR_TITLE = 'Fasabreytingar og fasarit';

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
        return 'Þú reiknaðir aðeins hitabreytinguna, q = m · c · ΔT. Fasabreytingunum fylgir líka varmi: q = n · ΔH á hverri sléttu ferilsins.';
      // What was left out is named with its relation, never with its amount: a first wrong
      // verdict does not hand over a term of the answer.
      for (const c of changes) {
        if (!near(key - sign * c.q)) continue;
        const melting = c.from === WATER.melts;
        if (item.released)
          return melting
            ? 'Storknunin gleymdist: við 0 °C stendur hitastigið í stað og þar losnar q = n · ΔH(bræðslu).'
            : 'Þéttingin gleymdist: við 100 °C stendur hitastigið í stað og þar losnar q = n · ΔH(gufunar).';
        return melting
          ? 'Bræðslan gleymdist: við 0 °C stendur hitastigið í stað og þar er q = n · ΔH(bræðslu).'
          : 'Gufunin gleymdist: við 100 °C stendur hitastigið í stað og þar er q = n · ΔH(gufunar).';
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
      if (near(key * 1000)) return 'Þetta er ΔH í J/mól. Deildu með 1000 til að fá kJ/mól.';
      if (near(key / Math.LN10)) return 'Þú notaðir log, en jafnan notar náttúrlega logrann ln.';
      return null;
  }
}

/** Heats are printed to a hundredth of a kJ, amounts to a thousandth of a mole. */
const kJ = (q: number) => printDecimal(round(q, 2), 2);
const molesOf = (mass: number) => round(mass / WATER.M, 3);
const changeOf = (s: Step) => (s.from === WATER.melts ? WATER.fusion : WATER.vaporisation);
/** What a step comes to from the numbers its line prints. */
const printedHeat = (s: Step, mass: number): number =>
  round(s.kind === 'hitun' ? s.q : Math.sign(s.q) * molesOf(mass) * changeOf(s), 2);
/** A negative number inside a product stands in brackets. */
const inBrackets = (x: number, printed: string) => (x < 0 ? `(${printed})` : printed);

const stepLine = (s: Step, mass: number): string => {
  const name = { ís: 'ís', vatn: 'vatn', gufa: 'gufu' }[s.phase];
  const q = kJ(printedHeat(s, mass));
  if (s.kind === 'hitun') {
    const c = { ís: WATER.cIce, vatn: WATER.cWater, gufa: WATER.cSteam }[s.phase];
    const change = s.until - s.from;
    return `${change > 0 ? 'Hita' : 'Kæla'} ${name} úr ${printDecimal(s.from)} °C í ${printDecimal(s.until)} °C: ${printDecimal(mass)} g × ${printDecimal(c)} J/(g·°C) × ${inBrackets(change, `${printDecimal(change)} °C`)} = ${q} kJ.`;
  }
  const verb = {
    ís: 'Bræða ísinn',
    vatn: s.to === 'gufa' ? 'Sjóða vatnið' : 'Frysta vatnið',
    gufa: 'Þétta gufuna',
  }[s.phase];
  const dH = Math.sign(s.q) * changeOf(s);
  return `${verb} við ${printDecimal(s.from)} °C: ${printDecimal(molesOf(mass), 3)} mól × ${inBrackets(dH, `${printDecimal(dH)} kJ/mól`)} = ${q} kJ.`;
};

/** The answer as it is printed, without its unit. Heats of water to a tenth of a kJ. */
export const printedAnswer = (item: NumericItem): string =>
  item.kind === 'vatn' ? printDecimal(numericAnswer(item), 1) : sig3(numericAnswer(item));

/** The working shown after an answer. */
export function working(item: FasarItem): string[] {
  switch (item.kind) {
    case 'vatn': {
      const steps = heatSteps(item.mass, item.t1, item.t2);
      const parts = steps.map((s) => printedHeat(s, item.mass));
      const total = printDecimal(
        parts.reduce((sum, q) => sum + q, 0),
        1
      );
      const sum = parts.map((q, i) => (i === 0 ? kJ(q) : inBrackets(q, kJ(q)))).join(' + ');
      return [
        `n = ${printDecimal(item.mass)} g / ${printDecimal(WATER.M, 3)} g/mól = ${printDecimal(molesOf(item.mass), 3)} mól.`,
        ...steps.map((s) => stepLine(s, item.mass)),
        `Samtals: ${sum} = ${total} kJ.${
          item.released ? ` Vatnið gefur frá sér ${printedAnswer(item)} kJ.` : ''
        }`,
      ];
    }
    case 'braedsla': {
      const M = molarMassOf(item.formula);
      const n = round(item.mass / M, 3);
      return [
        `n = ${printDecimal(item.mass)} g / ${printDecimal(M, 2)} g/mól = ${printDecimal(n, 3)} mól.`,
        `q = n · ΔH(bræðslu) = ${printDecimal(n, 3)} mól × ${printDecimal(item.fusion)} kJ/mól = ${printedAnswer(item)} kJ.`,
      ];
    }
    case 'gufunarvermi': {
      const [T1, T2] = [round(item.t1 + 273.15, 2), round(item.t2 + 273.15, 2)];
      return [
        'Clausius-Clapeyron: ln(P₂/P₁) = (ΔH/R) · (1/T₁ − 1/T₂), með T í kelvin.',
        `T₁ = ${printDecimal(item.t1)} + 273,15 = ${printDecimal(T1, 2)} K og T₂ = ${printDecimal(item.t2)} + 273,15 = ${printDecimal(T2, 2)} K.`,
        `ln(P₂/P₁) = ln(${printDecimal(item.p2)}/${printDecimal(item.p1)}) = ${printDecimal(Math.log(item.p2 / item.p1), 3)}.`,
        `1/T₁ − 1/T₂ = 1/${printDecimal(T1, 2)} − 1/${printDecimal(T2, 2)} = ${formatScientific(1 / T1 - 1 / T2, 4)} K⁻¹.`,
        `ΔH = ${printDecimal(R)} J/(mól·K) × ${printDecimal(Math.log(item.p2 / item.p1), 3)} / (${formatScientific(1 / T1 - 1 / T2, 4)} K⁻¹) = ${printedAnswer(item)} kJ/mól.`,
      ];
    }
    case 'val':
      return [...item.why];
  }
}

/** The constants an item needs, printed under its question. */
export function givenFor(item: FasarItem): string | undefined {
  switch (item.kind) {
    case 'vatn':
      return `Fyrir vatn er c(ís) = ${printDecimal(WATER.cIce)}, c(vatn) = ${printDecimal(WATER.cWater)} og c(gufa) = ${printDecimal(WATER.cSteam)} J/(g·°C), ΔH(bræðslu) = ${printDecimal(WATER.fusion)} og ΔH(gufunar) = ${printDecimal(WATER.vaporisation)} kJ/mól. Mólmassinn er ${printDecimal(WATER.M, 3)} g/mól.`;
    case 'braedsla':
      return `Mólmassi TiCl₄ er ${printDecimal(molarMassOf(item.formula), 2)} g/mól.`;
    case 'gufunarvermi':
      return `R = ${printDecimal(R)} J/(mól·K).`;
    case 'val':
      return undefined;
  }
}

/** The method of a numeric item: said after a first wrong try whose slip cannot be told. */
export function methodOf(item: NumericItem): string {
  switch (item.kind) {
    case 'vatn':
      return 'Leggðu saman varmann á hverjum kafla ferilsins: q = m · c · ΔT þar sem hitastigið breytist og q = n · ΔH þar sem það stendur í stað.';
    case 'braedsla':
      return 'q = n · ΔH(bræðslu). Finndu fyrst mólfjöldann úr massanum.';
    case 'gufunarvermi':
      return 'Clausius-Clapeyron: ln(P₂/P₁) = (ΔH/R) · (1/T₁ − 1/T₂), með T í kelvin.';
  }
}

/** An item as the shared practice loop asks it. */
export function asked(item: FasarItem): Asked {
  const base = {
    id: item.id,
    setting: item.setting,
    given: givenFor(item),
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
    answer: printedAnswer(item),
    isRight: (value) => closeTo(value, key),
    slip: (value) => numberSlip(item, value),
    method: methodOf(item),
  };
}

const ITEMS = FASAR_ITEMS.map(asked);

const KANNA_MASS = 100;
const KANNA_FROM = -20;
const KANNA_TO = 120;

const INK = '#57534e';

/** The heating curve of 100 g of ice, with a marker at the heat added so far. */
function Kanna() {
  const total = totalHeat(KANNA_MASS, KANNA_FROM, KANNA_TO);
  const [added, setAdded] = useKept('Kanna.added', 0);
  const state = stateAfter(KANNA_MASS, KANNA_FROM, KANNA_TO, added);
  const points = heatingCurve(KANNA_MASS, KANNA_FROM, KANNA_TO);
  const W = 340;
  const H = 210;
  const LEFT = 38;
  const FOOT = H - 38;
  const x = (q: number) => LEFT + (q / total) * (W - LEFT - 12);
  const y = (t: number) => FOOT - ((t - KANNA_FROM) / (KANNA_TO - KANNA_FROM)) * (FOOT - 24);
  const middle = (i: number) => (x(points[i].q) + x(points[i + 1].q)) / 2;
  const plateau =
    state.ice > 0 && state.water > 0
      ? 'bráðnar'
      : state.water > 0 && state.steam > 0
        ? 'sýður'
        : null;
  return (
    <section
      aria-labelledby="fasar-kanna"
      className="space-y-3 rounded-xl border-2 border-warm-200 p-4 phone:p-3"
    >
      <h2 id="fasar-kanna" className="text-lg font-bold text-warm-800">
        Prófaðu: hitunarferill vatns
      </h2>
      <p className="text-sm text-warm-700">
        {KANNA_MASS} g af ís við {printDecimal(KANNA_FROM)} °C eru hituð jafnt og þétt. Bættu við
        varma með sleðanum og fylgstu með hitastiginu. Appelsínuguli punkturinn sýnir hvar vatnið er
        statt á ferlinum.
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto w-full max-w-md"
        role="img"
        aria-label={`Hitunarferill: hitastig í °C á móti varma í kJ. Ferillinn er láréttur við 0 °C, þar sem ísinn bráðnar, og við 100 °C, þar sem vatnið sýður. Nú ${printDecimal(state.t, 1)} °C eftir ${printDecimal(added)} kJ.`}
      >
        <line x1={LEFT} y1={FOOT} x2={W - 6} y2={FOOT} stroke="#78716c" />
        <line x1={LEFT} y1={18} x2={LEFT} y2={FOOT} stroke="#78716c" />
        {[KANNA_FROM, 0, 100].map((t) => (
          <g key={t}>
            {t !== KANNA_FROM && (
              <line
                x1={LEFT}
                y1={y(t)}
                x2={W - 6}
                y2={y(t)}
                stroke="#d6d3d1"
                strokeDasharray="3 3"
              />
            )}
            <text x={LEFT - 9} y={y(t) + 4} textAnchor="end" fontSize={11} fill={INK}>
              {printDecimal(t)}
            </text>
          </g>
        ))}
        {[0, 100, 200, 300].map((q) => (
          <g key={q}>
            <line x1={x(q)} y1={FOOT} x2={x(q)} y2={FOOT + 4} stroke="#78716c" />
            <text x={x(q)} y={FOOT + 16} textAnchor="middle" fontSize={11} fill={INK}>
              {q}
            </text>
          </g>
        ))}
        <text x={(LEFT + W) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill={INK}>
          Varmi sem bætt er við (kJ)
        </text>
        <text x={4} y={11} fontSize={11} fill={INK}>
          Hitastig (°C)
        </text>
        <polyline
          points={points.map((p) => `${x(p.q)},${y(p.t)}`).join(' ')}
          fill="none"
          stroke="#44403c"
          strokeWidth={2.5}
        />
        <text x={x(points[1].q) + 8} y={y(0) + 15} fontSize={11} fill={INK}>
          ísinn bráðnar
        </text>
        <text x={middle(2) + 12} y={y(45)} fontSize={11} fill={INK}>
          vatnið hitnar
        </text>
        <text x={middle(3)} y={y(100) - 8} textAnchor="middle" fontSize={11} fill={INK}>
          vatnið sýður
        </text>
        <circle cx={x(added)} cy={y(state.t)} r={6} fill="#f36b22" stroke="white" strokeWidth={2} />
      </svg>
      <div>
        <label htmlFor="fasar-varmi" className="block text-sm font-semibold text-warm-800">
          Varmi sem bætt er við: {printDecimal(added)} kJ
        </label>
        <input
          id="fasar-varmi"
          type="range"
          min={0}
          max={Math.floor(total)}
          step={1}
          value={added}
          onChange={(e) => setAdded(Number(e.target.value))}
          aria-valuetext={`${printDecimal(added)} kJ`}
          className="w-full accent-kvenno-orange-600 pointer-coarse:h-11"
        />
      </div>
      <p aria-live="polite" className="text-sm text-warm-900">
        Hitastig: <strong>{printDecimal(state.t, 1)} °C</strong>. Ís {printDecimal(state.ice, 0)} g,
        vatn {printDecimal(state.water, 0)} g, gufa {printDecimal(state.steam, 0)} g.
        {plateau &&
          ` ${plateau === 'bráðnar' ? 'Ísinn' : 'Vatnið'} ${plateau}: hitastigið stendur í stað meðan varminn fer í fasabreytinguna.`}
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
    <figure>
      <svg
        viewBox="0 0 340 210"
        className="mx-auto w-full max-w-md"
        role="img"
        aria-label="Fasarit vatns, ekki teiknað í réttum hlutföllum: ís til vinstri, vatn efst í miðju, gufa neðst til hægri. Ferlarnir þrír mætast í þrípunktinum og ferillinn milli vatns og gufu endar í markpunktinum."
      >
        <line x1={24} y1={186} x2={332} y2={186} stroke="#78716c" />
        <line x1={24} y1={20} x2={24} y2={186} stroke="#78716c" />
        <text x={332} y={203} textAnchor="end" fontSize={11} fill={INK}>
          Hitastig hækkar til hægri
        </text>
        <text x={4} y={12} fontSize={11} fill={INK}>
          Þrýstingur hækkar upp á við
        </text>
        <path d="M 29 184 Q 80 174 110 146" fill="none" stroke="#44403c" strokeWidth={2} />
        <path d="M 110 146 Q 190 126 270 56" fill="none" stroke="#44403c" strokeWidth={2} />
        <path d="M 110 146 L 100 21" fill="none" stroke="#44403c" strokeWidth={2} />
        <circle cx={110} cy={146} r={4} fill="#f36b22" />
        <circle cx={270} cy={56} r={4} fill="#f36b22" />
        <text x={118} y={160} fontSize={11} fill="#9a3412">
          þrípunktur
        </text>
        <text x={262} y={48} textAnchor="end" fontSize={11} fill="#9a3412">
          markpunktur
        </text>
        <text x={52} y={86} fontSize={14} fontWeight="bold" fill="#1c1917">
          Ís
        </text>
        <text x={150} y={86} fontSize={14} fontWeight="bold" fill="#1c1917">
          Vatn
        </text>
        <text x={222} y={150} fontSize={14} fontWeight="bold" fill="#1c1917">
          Gufa
        </text>
      </svg>
      <figcaption className="text-center text-xs text-warm-600">
        Fasarit vatns, ekki teiknað í réttum hlutföllum.
      </figcaption>
    </figure>
  );
}

/** The six changes in three pairs: each takes heat in one direction and gives it in the other. */
const CHANGES = [
  { between: 'Fast efni og vökvi', takes: 'bráðnun', gives: 'storknun' },
  { between: 'Vökvi og gas', takes: 'uppgufun', gives: 'þétting' },
  { between: 'Fast efni og gas', takes: 'þurrgufun', gives: 'hélun' },
];

const HEADING = 'text-lg font-bold text-warm-800';
const FORMULA =
  'rounded-lg border border-warm-200 bg-warm-50 px-2 py-1.5 text-center font-mono text-warm-900';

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
      summary="Á hitunarferli fer varminn ýmist í að hita efnið eða breyta fasa þess og fasaritið segir hvaða fasi er stöðugur við hvert hitastig og þrýsting."
    >
      <section aria-labelledby="fasar-sex" className="space-y-2 text-sm text-warm-700">
        <h2 id="fasar-sex" className={HEADING}>
          Sex fasabreytingar
        </h2>
        <p>
          Fast efni, vökvi og gas eru þrír <strong>fasar</strong> efnis. Þegar efni fer úr einum
          fasa í annan yfirvinnast kraftarnir milli sameindanna eða þeir myndast að nýju. Því fylgir
          alltaf varmi.
        </p>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="align-bottom text-xs text-warm-600">
              <th scope="col" className="py-1 pr-2 font-semibold">
                Á milli
              </th>
              <th scope="col" className="py-1 pr-2 font-semibold">
                Tekur til sín varma
              </th>
              <th scope="col" className="py-1 font-semibold">
                Gefur frá sér varma
              </th>
            </tr>
          </thead>
          <tbody>
            {CHANGES.map(({ between, takes, gives }) => (
              <tr key={between} className="border-t border-warm-200">
                <th scope="row" className="py-1 pr-2 font-normal">
                  {between}
                </th>
                <td className="py-1 pr-2 font-semibold text-warm-900">{takes}</td>
                <td className="py-1 font-semibold text-warm-900">{gives}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Varminn á hvert mól heitir <strong>bræðsluvermi</strong>, ΔH(bræðslu), þegar efni bráðnar
          og <strong>gufunarvermi</strong>, ΔH(gufunar), þegar það gufar upp. Fyrir vatn eru gildin{' '}
          {printDecimal(WATER.fusion)} kJ/mól við 0 °C og {printDecimal(WATER.vaporisation)} kJ/mól
          við 100 °C. Því sterkari sem kraftarnir milli sameindanna eru, því hærri eru þau.
        </p>
      </section>

      <section aria-labelledby="fasar-ferill" className="space-y-2 text-sm text-warm-700">
        <h2 id="fasar-ferill" className={HEADING}>
          Hitunarferill
        </h2>
        <p>
          <strong>Hitunarferill</strong> sýnir hitastig efnis á móti varmanum sem það tekur til sín.
          Þar sem einn fasi hitnar hækkar hitastigið:
        </p>
        <p className={FORMULA}>q = m · c · ΔT</p>
        <p>
          Hér er q varminn, m massinn, ΔT hitabreytingin og c eðlisvarminn. Eðlisvarmi íss er{' '}
          {printDecimal(WATER.cIce)}, vatns {printDecimal(WATER.cWater)} og gufu{' '}
          {printDecimal(WATER.cSteam)} J/(g·°C). Þar sem fasinn breytist stendur hitastigið í stað
          og ferillinn er láréttur. Slíkur kafli kallast slétta og þar er
        </p>
        <p className={FORMULA}>q = n · ΔH</p>
        <p>
          Hér er n fjöldi móla. Heildarvarminn er summa allra kaflanna. Þegar efnið kólnar gefur það
          varmann frá sér og þá er varminn í öllum köflunum neikvæður.
        </p>
      </section>

      <Kanna />

      <section aria-labelledby="fasar-vermi" className="space-y-2 text-sm text-warm-700">
        <h2 id="fasar-vermi" className={HEADING}>
          Gufunarvermi út frá gufunarþrýstingi
        </h2>
        <p>
          Gufunarþrýstingur vökva hækkar með hitastigi. Sé hann þekktur við tvö hitastig má reikna
          gufunarvermið með Clausius-Clapeyron-jöfnunni:
        </p>
        <p className={FORMULA}>
          <span className="inline-block">ln(P₂/P₁) =</span>{' '}
          <span className="inline-block">(ΔH/R) · (1/T₁ − 1/T₂)</span>
        </p>
        <p>
          P₁ er gufunarþrýstingurinn við hitastigið T₁ og P₂ við T₂. Hitastigið er í kelvin og R ={' '}
          {printDecimal(R)} J/(mól·K), svo að ΔH kemur út í J/mól. ln er náttúrlegur logri,
          hnappurinn ln á reiknivélinni.
        </p>
      </section>

      <section aria-labelledby="fasar-fasarit" className="space-y-2 text-sm text-warm-700">
        <h2 id="fasar-fasarit" className={HEADING}>
          Fasarit
        </h2>
        <PhaseDiagram />
        <p>
          <strong>Fasarit</strong> sýnir í hvaða fasa efni er við gefið hitastig og þrýsting. Á
          ferlunum eru tveir fasar í jafnvægi. Ferillinn milli vatns og gufu gefur til dæmis
          suðumarkið við hvern þrýsting.
        </p>
        <p>
          Í <strong>þrípunktinum</strong> eru allir þrír fasarnir í jafnvægi. Við lægri þrýsting en
          þar er getur efnið ekki verið vökvi.
        </p>
        <p>
          Ferillinn milli vökva og gass endar í <strong>markpunktinum</strong>, sem er við 374 °C og
          218 atm hjá vatni. Við hærra hitastig og þrýsting er enginn munur lengur á vökva og gasi
          og efnið er þá kallað yfirmarksvökvi.
        </p>
        <InfoBox kind="watch">
          Ferillinn milli íss og vatns hallar örlítið til vinstri, svo að bræðslumark íss lækkar með
          auknum þrýstingi. Hjá flestum öðrum efnum hallar hann til hægri.
        </InfoBox>
      </section>

      <p className="text-xs text-warm-600">
        Heimild: Efnafræði 2e, kafli 10, „Fasabreytingar“ og „Fasarit“. Tölurnar í æfingunum eru úr
        sýnidæmum og æfingum bókarinnar.
      </p>
    </PracticeSection>
  );
}
