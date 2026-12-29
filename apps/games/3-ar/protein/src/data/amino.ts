import type { ChoiceItem } from '@shared/components/Sections';

import type { Amino, ClassId } from '../engine/amino';
import type { Part } from '../engine/drawing';
import { ALA, ARG, ASN, ASP, GLY, ILE, PHE, SER } from './aminos';

export const AMINO_TITLE = '1. Amínósýrur';

export const PART_WORDS: Record<Part, string> = {
  amine: 'Amínhópurinn',
  alpha: 'Kolefnið í miðju og H-ið á því',
  acid: 'Karboxýlhópurinn',
  side: 'Hliðarkeðjan',
};
export const PARTS: readonly Part[] = ['amine', 'alpha', 'acid', 'side'];

/** One part of a drawn amino acid is to be pressed. */
export interface PartItem {
  kind: 'part';
  id: string;
  amino: Amino;
  question: string;
  answer: Part;
  hint: string;
  slips: Partial<Record<Part, string>>;
  why: string;
}

/** A drawn amino acid is put in one of the four classes. */
export interface ClassItem {
  kind: 'class';
  id: string;
  amino: Amino;
  why: string;
}

/** One amino acid is picked out of drawings. Their names come with the answer. */
export interface PickItem {
  kind: 'pick';
  id: string;
  question: string;
  options: readonly Amino[];
  answer: Amino;
  hint: string;
  slip: string;
  why: string;
}

/** One of three Fischer drawings. */
export interface FormItem {
  kind: 'fischer';
  id: string;
  question: string;
  hint: string;
  options: readonly FischerOption[];
  why: string;
}
export interface FischerOption {
  id: string;
  name: string;
  side: 'CH₃' | 'CH₂OH';
  /** Which side the amine group is on, with COOH at the top. */
  amine: 'left' | 'right';
  slip?: string;
}

export interface AskAminoItem {
  kind: 'choice';
  id: string;
  drawn?: readonly Amino[];
  choice: ChoiceItem;
}

export const CLASS_QUESTION = 'Hvernig er hliðarkeðjan við pH 7?';
export const CLASS_HINT =
  'Skoðaðu aðeins hliðarkeðjuna, sem stendur upp úr stofninum. Er hún með hleðslu? Ef ekki, er þá O, N eða S í henni?';

const CLASS_SLIPS: Record<ClassId, string> = {
  oskautud: 'Í óskautaðri hliðarkeðju eru aðeins C og H. Hvaða atóm eru í þessari?',
  skautud: 'Skautuð, óhlaðin hliðarkeðja er með O, N eða S en enga hleðslu. Á það við um þessa?',
  sur: 'Súr hliðarkeðja er með COO⁻ á endanum. C=O eitt og sér nægir ekki.',
  basisk:
    'Basísk hliðarkeðja ber jákvæða hleðslu við pH 7. Leitaðu að plús í hliðarkeðjunni sjálfri.',
};
export const classSlip = (picked: ClassId): string => CLASS_SLIPS[picked];

export const AMINO_ITEMS: readonly (PartItem | ClassItem | PickItem | FormItem | AskAminoItem)[] = [
  {
    kind: 'part',
    id: 'hlidarkedja',
    amino: PHE,
    question: 'Hvaða hluti greinir þessa amínósýru frá öllum hinum?',
    answer: 'side',
    hint: 'Allar amínósýrur í próteinum hafa sama stofn. Aðeins einn hluti er breytilegur.',
    slips: {
      amine: 'Amínhópurinn er eins í nær öllum amínósýrum í próteinum. Hvað er breytilegt?',
      alpha: 'Kolefni með einu H er í miðjunni í þeim öllum. Hvað er breytilegt?',
      acid: 'Karboxýlhópurinn er eins í þeim öllum. Hvað er breytilegt?',
    },
    why: 'Þetta er fenýlalanín og hliðarkeðjan er CH₂ með bensenhring. Stofninn er sá sami í þeim öllum, svo að hliðarkeðjan ræður eiginleikum amínósýrunnar.',
  },
  {
    kind: 'class',
    id: 'isoleusin',
    amino: ILE,
    why: 'Þetta er ísóleusín. Hliðarkeðjan er aðeins úr C og H, svo að hún er óskautuð og vatn laðast ekki að henni.',
  },
  {
    kind: 'class',
    id: 'asparagin',
    amino: ASN,
    why: 'Þetta er asparagín. CONH₂ er amíð. Það er skautað og myndar vetnistengi, en N-ið í amíði tekur ekki við H⁺ og því er engin hleðsla.',
  },
  {
    kind: 'class',
    id: 'arginin',
    amino: ARG,
    why: 'Þetta er arginín. N-atómin í hliðarkeðjunni eru basísk og taka við H⁺. Hliðarkeðjan ber því jákvæða hleðslu við pH 7.',
  },
  {
    kind: 'pick',
    id: 'ekki-hendin',
    question: 'Ein þessara amínósýra er ekki hendin. Hver þeirra?',
    options: [ALA, GLY, SER],
    answer: GLY,
    hint: 'Hendnimiðja er kolefni með fjóra ólíka hópa. Skoðaðu kolefnið í miðju hverrar amínósýru.',
    slip: 'Teldu hópana á kolefninu í miðjunni. Eru þeir allir ólíkir?',
    why: 'Hliðarkeðja glýsíns er H, svo að tvö H eru á sama kolefni. Allar hinar amínósýrurnar í próteinum eru hendnar.',
  },
  {
    kind: 'class',
    id: 'aspartinsyra',
    amino: ASP,
    why: 'Þetta er aspartínsýra. COOH í hliðarkeðjunni hefur misst H⁺ við pH 7, svo að hliðarkeðjan ber neikvæða hleðslu.',
  },
  {
    kind: 'fischer',
    id: 'l-form',
    question: 'Aðeins ein þessara amínósýra er í próteinum. Hver þeirra?',
    hint: 'Í próteinum er aðeins L-myndin. Finndu hvorum megin NH₂ er þegar COOH er efst.',
    options: [
      {
        id: 'd-alanin',
        name: 'D-alanín',
        side: 'CH₃',
        amine: 'right',
        slip: 'Alanín er í próteinum, en skoðaðu hvorum megin NH₂ er á þessari teikningu.',
      },
      { id: 'l-serin', name: 'L-serín', side: 'CH₂OH', amine: 'left' },
      {
        id: 'd-serin',
        name: 'D-serín',
        side: 'CH₂OH',
        amine: 'right',
        slip: 'Serín er í próteinum, en skoðaðu hvorum megin NH₂ er á þessari teikningu.',
      },
    ],
    why: 'NH₂ er til vinstri þegar COOH er efst, svo að þetta er L-serín. Hinar tvær eru D-myndir. Sykrurnar í líkamanum eru hins vegar D-sykrur.',
  },
  {
    kind: 'choice',
    id: 'kristallar',
    drawn: [GLY],
    choice: {
      id: 'kristallar',
      prompt:
        'Glýsín er fast efni sem þolir hitun í meira en {200 °C}. Própansýra er álíka stór sameind en er fljótandi við stofuhita. Hvað veldur?',
      hint: 'Teikningin sýnir glýsín eins og það er í föstu efni. Skoðaðu endana á því.',
      options: [
        {
          id: 'hledslur',
          text: 'Glýsín ber bæði jákvæða og neikvæða hleðslu',
          why: 'Plús á einni sameind dregur að sér mínus á þeirri næstu, eins og jónir í salti. Slík sameind, með báðar hleðslur en enga heildarhleðslu, kallast tvíjón (á ensku zwitterion).',
          correct: true,
        },
        {
          id: 'mettud',
          text: 'Glýsín myndar vetnistengi en própansýra ekki',
          why: 'Própansýra er með COOH og myndar líka vetnistengi. Hvað hefur glýsín sem er sterkara en það?',
        },
        {
          id: 'tengi',
          text: 'Tengin á milli atóma í glýsíni eru sterkari',
          why: 'Tengin innan sameindar rofna ekki þegar efni bráðnar. Hvað heldur einni sameind að annarri?',
        },
      ],
    },
  },
];
