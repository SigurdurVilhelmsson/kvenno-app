import type { AddItem } from './alagning';
import type { RingItem } from './bensen';
import type { MoleculeChoice } from './moleculeChoice';
import type { RedoxItem } from './redox';
import type { SwapItem } from './skipti';

export const BLANDAD_TITLE = 'Hvað myndast?';

/** The kinds of reaction, in the order the sections take them. */
export type Kind = 'kjarnsaekid' | 'rafsaekid' | 'alagning' | 'oxun' | 'afoxun' | 'stakeind';

export const KIND_NAMES: Record<Kind, string> = {
  kjarnsaekid: 'Kjarnsækið skiptihvarf',
  rafsaekid: 'Rafsækið skiptihvarf',
  alagning: 'Álagningarhvarf',
  oxun: 'Oxun',
  afoxun: 'Afoxun',
  stakeind: 'Stakeindahvarf',
};

/** What each kind needs, for the student who chose it where it does not fit. */
const NEEDS: Record<Kind, string> = {
  kjarnsaekid:
    'Í kjarnsæknu skiptihvarfi fer farhópur af kolefni og annað efni gefur því ótengt par í staðinn. Er farhópur í þessum efnum?',
  rafsaekid: 'Rafsækið skiptihvarf verður á bensenhring. Er hringur í þessum efnum?',
  alagning: 'Í álagningarhvarfi opnast tvítengi á milli tveggja kolefna. Er það í þessum efnum?',
  oxun: 'Við oxun fjölgar tengjum kolefnis við súrefni eða tengjum við vetni fækkar. Er oxari hér?',
  afoxun:
    'Við afoxun fækkar tengjum kolefnis við súrefni eða tengjum við vetni fjölgar. Er afoxari hér?',
  stakeind: 'Stakeindahvarf þarf ljós sem klýfur tengi þannig að rafeindirnar skiptast jafnt.',
};
const RING_STAYS =
  'Tvítengin í bensenhring opnast ekki í þessum hvörfum, því þá tapast stöðugleiki hringsins.';

/** The product, asked for the way the section on that kind of reaction asks for it. */
export type ProductStep =
  | { by: 'swap'; item: SwapItem }
  | { by: 'ring'; item: RingItem }
  | { by: 'add'; item: AddItem }
  | { by: 'redox'; item: RedoxItem }
  | { by: 'choice'; item: MoleculeChoice };

export interface MixedReaction {
  id: string;
  /** What is drawn, one or two molecules. */
  drawn: readonly string[];
  /** What is written beside it: `HNO₃`. */
  written?: string;
  /** What helps the reaction on: a catalyst or light. */
  helped?: string;
  kind: Kind;
  /** Why it is that kind. */
  why: string;
  product: ProductStep;
}

/** No kind comes twice in a row, and each comes once at least. */
export const MIXED: readonly MixedReaction[] = [
  {
    id: 'jodbutan',
    drawn: ['CCCCI'],
    written: 'NH₃',
    kind: 'kjarnsaekid',
    why: 'Joð er góður farhópur og nitrið í NH₃ á ótengt par sem það gefur kolefninu.',
    product: {
      by: 'swap',
      item: {
        id: 'b-jodbutan',
        reactants: [{ smiles: 'CCCCI' }, { formula: 'NH₃' }],
        makes: 'amín',
      },
    },
  },
  {
    id: 'klorbensen',
    drawn: ['Clc1ccccc1'],
    written: 'HNO₃',
    helped: 'Hvati: H₂SO₄',
    kind: 'rafsaekid',
    why: 'Úr HNO₃ og H₂SO₄ verður til rafsækin eind, NO₂⁺. Hringurinn gefur henni par og vetni fer.',
    product: { by: 'ring', item: { id: 'b-klorbensen', smiles: 'Clc1ccccc1', adds: 'NO₂' } },
  },
  {
    id: 'metylpenten',
    drawn: ['C=C(C)CCC'],
    written: 'H₂O',
    helped: 'Hvati: H⁺',
    kind: 'alagning',
    why: 'Tvítengið opnast og vatnið bætist allt við sameindina. Ekkert fer í staðinn.',
    product: { by: 'add', item: { id: 'b-metylpenten', smiles: 'C=C(C)CCC', adds: 'H₂O' } },
  },
  {
    id: 'pentanol',
    drawn: ['CCC(O)CC'],
    written: 'K₂Cr₂O₇',
    kind: 'oxun',
    why: 'K₂Cr₂O₇ er sterkur oxari og á kolefninu með OH-hópnum er vetni sem hann getur tekið.',
    product: {
      by: 'redox',
      item: {
        id: 'b-pentanol',
        smiles: 'CCC(O)CC',
        agent: 'strong',
        decoys: [
          {
            smiles: 'CCCCC=O',
            why: 'Hér er C=O á enda keðjunnar. Súrefnið helst á því kolefni sem það var á.',
          },
          { smiles: 'CCCCC', why: 'Hér er súrefnið farið. Við oxun fjölgar tengjum við súrefni.' },
          {
            smiles: 'CCCC(=O)C',
            why: 'Tvítengið er á röngu kolefni. Teldu aftur hvar OH-hópurinn er í keðjunni.',
          },
        ],
      },
    },
  },
  {
    id: 'metansyra',
    drawn: ['OC=O', 'OCC'],
    helped: 'Hvati: H⁺',
    kind: 'kjarnsaekid',
    why: 'OH-hópur sýrunnar er farhópurinn og súrefnið í alkóhólinu gefur ótengt par í staðinn.',
    product: {
      by: 'swap',
      item: {
        id: 'b-metansyra',
        reactants: [{ smiles: 'OC=O' }, { smiles: 'OCC' }],
        makes: 'ester',
      },
    },
  },
  {
    id: 'butanon',
    drawn: ['CC(=O)CC'],
    written: 'sterkur afoxari',
    kind: 'afoxun',
    why: 'Afoxarinn bætir vetni á C=O. Þá fækkar tengjum kolefnisins við súrefni.',
    product: {
      by: 'redox',
      item: {
        id: 'b-butanon',
        smiles: 'CC(=O)CC',
        agent: 'reducer',
        decoys: [
          { smiles: 'CCCC', why: 'Hér er súrefnið alveg farið. Afoxunin stoppar við OH-hópinn.' },
          {
            smiles: 'CCCCO',
            why: 'Hér hefur súrefnið færst á enda keðjunnar. Í hvarfinu helst það á því kolefni sem það var á.',
          },
          {
            smiles: 'CCCC(=O)O',
            why: 'Hér hefur tengjum við súrefni fjölgað. Það er oxun en ekki afoxun.',
          },
        ],
      },
    },
  },
  {
    id: 'etan',
    drawn: ['CC'],
    written: 'Cl₂',
    helped: 'Í sterku ljósi',
    kind: 'stakeind',
    why: 'Ljósið klýfur Cl₂ í tvö Cl•. Etan er alkani, svo þar er hvorki farhópur né tvítengi.',
    product: {
      by: 'choice',
      item: {
        id: 'b-etan',
        prompt: 'Etan og Cl₂ eru í sterku ljósi. Hvaða efni myndast fyrst?',
        smiles: 'CC',
        options: [
          {
            id: 'rett',
            text: 'CH₃CH₂Cl og HCl',
            correct: true,
            why: 'Cl• tekur vetni af etani og eftir verður CH₃CH₂•. Það tekur svo klór úr Cl₂ og nýtt Cl• losnar.',
          },
          {
            id: 'vetni',
            text: 'CH₃CH₂Cl og H₂',
            why: 'Klóratómið sem tekur vetnið myndar tengi við það. Hvaða sameind verður þá til?',
          },
          {
            id: 'tvo',
            text: 'CH₂ClCH₂Cl',
            why: 'Þannig bætist Cl₂ við tvítengi. Í etani er ekkert tvítengi.',
          },
          {
            id: 'klofid',
            text: 'CH₃Cl og CH₃Cl',
            why: 'Hér hefur tengið á milli kolefnanna rofnað. Cl• tekur vetni en slítur ekki keðjuna.',
          },
        ],
        hint: 'Cl• tekur eitt vetni. Hvaða stakeind er þá eftir og hvað tekur hún úr Cl₂?',
      },
    },
  },
  {
    id: 'nitrobensen',
    drawn: ['NO₂c1ccccc1'],
    written: 'HNO₃',
    helped: 'Hvati: H₂SO₄',
    kind: 'rafsaekid',
    why: 'NO₂⁺ er rafsækið. Hringurinn gefur því par og vetni fer af honum í staðinn.',
    product: { by: 'ring', item: { id: 'b-nitrobensen', smiles: 'NO₂c1ccccc1', adds: 'NO₂' } },
  },
];

/** What is wrong with calling this reaction `chosen`. */
export const kindSlip = ({ kind }: MixedReaction, chosen: Kind): string =>
  kind === 'rafsaekid' && chosen === 'alagning' ? RING_STAYS : NEEDS[chosen];

export const KIND_HINT =
  'Leitaðu að því sem getur breyst: farhópur, bensenhringur, tvítengi á milli kolefna eða tengi við súrefni. Skoðaðu svo hvaða efni er sett með.';
