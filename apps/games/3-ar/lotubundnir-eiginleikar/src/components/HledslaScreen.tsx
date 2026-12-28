import { InfoBox } from '@shared/components';

import { HLEDSLA_ITEMS, HLEDSLA_TITLE } from '../data/hledsla';
import { COVALENT } from '../data/radii';
import { atom, coreElectrons, protons, simpleCount } from '../engine/kjarnhledsla';
import { AtomPicture } from './AtomPicture';
import { ATOM_COLOR, AtomRow } from './AtomRow';
import type { Pictures, SectionProps } from './ItemPractice';
import { TaughtSection } from './Teach';

const MG = atom('Mg');

const PICTURES: Pictures = {
  'be-o': (out) => (
    <AtomRow
      label={
        out
          ? 'Berýllíumatóm er breiðara en súrefnisatóm.'
          : 'Berýllíumatóm, og súrefnisatóm sem spurt er um.'
      }
      balls={[
        { name: 'Be', pm: COVALENT.Be, color: ATOM_COLOR.metal },
        { name: 'O', pm: COVALENT.O, color: ATOM_COLOR.nonmetal, asked: !out },
      ]}
    />
  ),
};

/** 1. Virk kjarnhleðsla: protons minus core electrons, for atoms and ions, and what it tells. */
export function HledslaScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={HLEDSLA_TITLE}
      heading="Innri rafeindir skerma kjarnann"
      items={HLEDSLA_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Kjarninn togar í allar rafeindir atómsins. Rafeindirnar á innri hvolfunum, sem heita{' '}
            <strong>kjarnarafeindir</strong>, eru á milli hans og gildisrafeindanna. Þær hrinda
            gildisrafeindunum frá sér og vega upp hluta af toginu. Það kallast{' '}
            <strong>skermun</strong>.
          </p>
          <p>
            Hleðslan sem gildisrafeind finnur þá í raun heitir <strong>virk kjarnhleðsla</strong> og
            er táknuð Z<sub>eff</sub>. Einfaldasta leiðin til að meta hana er að láta hverja
            kjarnarafeind vega upp eina róteind:
          </p>
          <p className="rounded-lg bg-warm-50 p-3 text-center font-semibold text-warm-800">
            virk kjarnhleðsla ={' '}
            <span className="whitespace-nowrap">róteindir − kjarnarafeindir</span>
          </p>
          <InfoBox kind="remember">
            Tvennt ræður hve fast atóm heldur ystu rafeindunum: virka kjarnhleðslan og hvaða hvolf
            er yst. Berðu alltaf hvort tveggja saman.
          </InfoBox>
        </>
      }
      beside={
        <>
          <div className="mx-auto lg:max-w-sm">
            <AtomPicture species={MG} />
          </div>
          <InfoBox heading="Dæmi: magnesíum (Mg)" level={3}>
            Rafeindaskipanin er <span className="whitespace-nowrap">1s² 2s² 2p⁶ 3s²</span>. Þriðja
            hvolfið er yst, svo kjarnarafeindirnar eru {coreElectrons(MG)}. Hvor gildisrafeind
            finnur{' '}
            <span className="whitespace-nowrap">
              {protons(MG)} − {coreElectrons(MG)} = +{simpleCount(MG)}
            </span>
            .
          </InfoBox>
          <InfoBox kind="watch">
            Þegar atóm verður að jón getur annað hvolf orðið yst. Notaðu þá rafeindaskipan
            jónarinnar.
          </InfoBox>
        </>
      }
    />
  );
}
