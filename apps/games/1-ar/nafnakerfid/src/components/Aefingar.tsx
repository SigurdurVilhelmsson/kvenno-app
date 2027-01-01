import { InfoBox } from '@shared/components';
import { versionAt } from '@shared/components/Practice';
import {
  anyTask,
  blanksTask,
  choiceTask,
  CountedSection,
  OneTask,
  TeachingPage,
  textTask,
  type AnyTask,
  type SectionProps,
} from '@shared/components/Sections';

import { ENSKA_READ, ENSKA_TITLE, ENSKA_TYPED } from '../data/enska';
import { FLOKKUN_ITEMS, FLOKKUN_TITLE } from '../data/flokkun';
import { REYNSLA_CHOOSE, REYNSLA_REDUCE, REYNSLA_TITLE } from '../data/reynsluformula';

/**
 * Three practices the autumn course's tests ask for (Siggi, 2027-01-01): what kind of compound a
 * formula is, its English name, and the empirical formula from the molecular one. Each place has
 * three versions, and a new run takes the next.
 */
type Places = readonly (readonly AnyTask[])[];

export const FLOKKUN: Places = FLOKKUN_ITEMS.map((items) =>
  items.map((item) => anyTask(choiceTask(item)))
);
export const ENSKA: Places = [
  ...ENSKA_TYPED.map((items) => items.map((item) => anyTask(textTask(item)))),
  ...ENSKA_READ.map((items) => items.map((item) => anyTask(choiceTask(item)))),
];
export const REYNSLA: Places = [
  ...REYNSLA_REDUCE.map((items) => items.map((item) => anyTask(blanksTask(item)))),
  REYNSLA_CHOOSE.map((item) => anyTask(choiceTask(item))),
];

const nowrap = 'whitespace-nowrap';

/** A small table of what belongs together, beside the words of a teaching page. */
function Pairs({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <table className="w-full text-left text-sm text-warm-700">
      <thead>
        <tr className="border-b-2 border-warm-200 text-warm-800">
          {head.map((cell) => (
            <th key={cell} scope="col" className="py-1.5 pr-3 font-semibold">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]} className="border-b border-warm-100">
            {row.map((cell, i) => (
              <td key={i} className="py-1.5 pr-3">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FlokkunScreen(props: SectionProps) {
  return (
    <CountedSection {...props} title={FLOKKUN_TITLE} total={FLOKKUN.length} versions="flokkun">
      {(run, round) => <OneTask run={run} task={versionAt(FLOKKUN[run.index], round)} />}
    </CountedSection>
  );
}

export function EnskaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={ENSKA_TITLE}
      total={ENSKA.length}
      versions="enska"
      opening={(onDone) => (
        <TeachingPage
          heading="Sömu reglur, tvö orð"
          onStart={onDone}
          words={
            <>
              <p>
                Ensk heiti fylgja sömu reglum og þau íslensku. Rómverskar tölur og forskeyti standa
                á sama stað. Munurinn er að enska heitið er tvö orð og endingarnar breytast.
              </p>
              <InfoBox kind="remember">
                Sum frumefni heita allt öðru nafni á ensku. Þau þarf að læra utan að.
              </InfoBox>
            </>
          }
          beside={
            <>
              <Pairs
                head={['Íslenska', 'Enska']}
                rows={[
                  ['-íð: klóríð', '-ide: chloride'],
                  ['-at: súlfat', '-ate: sulfate'],
                  ['járn(II)klóríð', 'iron(II) chloride'],
                  ['fosfórtríklóríð', 'phosphorus trichloride'],
                ]}
              />
              <p className="text-sm text-warm-700">
                <span className={nowrap}>Na sodium</span>,{' '}
                <span className={nowrap}>K potassium</span>, <span className={nowrap}>Fe iron</span>
                , <span className={nowrap}>Cu copper</span>,{' '}
                <span className={nowrap}>Ag silver</span>, <span className={nowrap}>Sn tin</span>,{' '}
                <span className={nowrap}>Pb lead</span>, <span className={nowrap}>N nitrogen</span>,{' '}
                <span className={nowrap}>S sulfur</span>, <span className={nowrap}>C carbon</span>
              </p>
            </>
          }
        />
      )}
    >
      {(run, round) => <OneTask run={run} task={versionAt(ENSKA[run.index], round)} />}
    </CountedSection>
  );
}

export function ReynslaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={REYNSLA_TITLE}
      total={REYNSLA.length}
      versions="reynsla"
      opening={(onDone) => (
        <TeachingPage
          heading="Fjöldi atóma eða hlutföll"
          onStart={onDone}
          words={
            <>
              <p>
                <strong>Sameindaformúla</strong> segir hve mörg atóm eru í einni sameind.{' '}
                <strong>Reynsluformúla</strong> segir aðeins hlutföllin, í lægstu heilu tölum.
              </p>
              <p>
                Deildu í allar tölurnar með hæstu tölunni sem gengur upp í þær allar. Ef engin tala
                hærri en 1 gerir það eru formúlurnar tvær eins.
              </p>
              <InfoBox kind="remember">
                Í jónaefni eru engar sameindir. Formúla þess er alltaf reynsluformúla.
              </InfoBox>
            </>
          }
          beside={
            <Pairs
              head={['Sameindaformúla', 'Reynsluformúla']}
              rows={[
                ['C₃H₆, deilt með 3', 'CH₂'],
                ['C₈H₁₈, deilt með 2', 'C₄H₉'],
                ['CO₂, deilt með 1', 'CO₂'],
              ]}
            />
          }
        />
      )}
    >
      {(run, round) => <OneTask run={run} task={versionAt(REYNSLA[run.index], round)} />}
    </CountedSection>
  );
}
