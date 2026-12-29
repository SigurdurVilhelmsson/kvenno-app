import type { PredictionOption } from '@shared/components';
import type { ChoiceItem } from '@shared/components/Sections';

export const FLOKKAR_TITLE = '3. Flokkar fituefna';

export const LAYER = {
  setup:
    'Í fosfólípíði er haus með hleðslu, sem vatn laðast að, og tveir langir halar úr fitusýrum, sem vatn laðast ekki að. Mikið af slíkum sameindum er sett í vatn.',
  question: 'Hvernig raða þær sér?',
  options: [
    { id: 'dreift', label: 'Þær dreifast jafnt um vatnið' },
    { id: 'tvilag', label: 'Í tvöfalt lag með halana saman í miðjunni' },
    { id: 'ofugt', label: 'Í tvöfalt lag með hausana saman í miðjunni' },
  ] satisfies PredictionOption[],
  outcome: 'tvilag',
  explanation:
    'Halarnir lenda hver hjá öðrum og hausarnir snúa út í vatnið beggja vegna. Lagið heitir tvílag og er um 5 nm á þykkt. Frumuhimnur eru gerðar úr slíku tvílagi.',
};

export type ClassId = 'vax' | 'fita' | 'fosfolipid' | 'steri';
export const CLASSES: Record<ClassId, { name: string; words: string; look: string }> = {
  vax: {
    name: 'Vax',
    words: 'Ein löng fitusýra og eitt langt alkóhól með einu estertengi á milli sín.',
    look: 'Teldu estertengin og leitaðu að glýseróli.',
  },
  fita: {
    name: 'Þríglýseríð',
    words: 'Glýseról með þremur fitusýrum. Fita og olía eru úr þríglýseríðum.',
    look: 'Teldu fitusýrurnar og gáðu að öðrum hópum á glýserólinu.',
  },
  fosfolipid: {
    name: 'Fosfólípíð',
    words: 'Glýseról með tveimur fitusýrum og fosfathópi sem ber hleðslu. Þau eru í frumuhimnum.',
    look: 'Leitaðu að hleðslum og atómum öðrum en C, H og O.',
  },
  steri: {
    name: 'Steri',
    words: 'Fjórir hringir sem liggja saman. Kólesteról og kynhormón eru sterar.',
    look: 'Skoðaðu hvort sameindin er úr keðjum eða hringjum.',
  },
};
export const CLASS_IDS: readonly ClassId[] = ['vax', 'fita', 'fosfolipid', 'steri'];

export const CLASS_QUESTION = 'Í hvaða flokki er þetta efni?';
export const CLASS_HINT =
  'Leitaðu fyrst að hringjum. Ef þeir eru engir skaltu telja estertengin og leita að fosfór, P.';

export interface ClassItem {
  kind: 'class';
  id: string;
  answer: ClassId;
  picture: 'hvalvax' | 'lesitin' | 'fita' | 'progesteron' | 'testosteron';
  why: string;
}
/** What a wrong pick is told: something to look for, without naming the class. */
export const classSlip = (picked: ClassId): string => CLASSES[picked].look;

export interface AskClassItem {
  kind: 'choice';
  id: string;
  table?: boolean;
  choice: ChoiceItem;
}

/** Approximate shares by weight, percent. */
export const PARTICLES = {
  A: { protein: 45, cholesterol: 25, other: 30 },
  B: { protein: 25, cholesterol: 45, other: 30 },
} as const;

export const FLOKKAR_ITEMS: readonly (ClassItem | AskClassItem)[] = [
  {
    kind: 'class',
    id: 'fita',
    answer: 'fita',
    picture: 'fita',
    why: 'Glýseról lengst til vinstri og þrjár fitusýrur, hver með sitt estertengi.',
  },
  {
    kind: 'class',
    id: 'progesteron',
    answer: 'steri',
    picture: 'progesteron',
    why: 'Hringirnir fjórir eru sameiginlegir öllum sterum. Þetta er kynhormónið prógesterón.',
  },
  {
    kind: 'class',
    id: 'hvalvax',
    answer: 'vax',
    picture: 'hvalvax',
    why: 'Eitt estertengi á milli tveggja langra keðja og ekkert glýseról. Þetta er vax úr höfði búrhvals, sem var notað í kerti.',
  },
  {
    kind: 'class',
    id: 'lesitin',
    answer: 'fosfolipid',
    picture: 'lesitin',
    why: 'Fosfathópurinn er á þriðja kolefni glýserólsins og í hausnum eru bæði neikvæð og jákvæð hleðsla. Þetta er lesitín, sem er meðal annars í eggjarauðu.',
  },
  {
    kind: 'choice',
    id: 'klofnar-ekki',
    choice: {
      id: 'klofnar-ekki',
      prompt:
        'Efnin eru hituð í vatni með sterkum basa. Hvert þeirra klofnar ekki í smærri sameindir?',
      hint: 'Basinn rýfur estertengi. Í hverju þessara efna er ekkert slíkt tengi?',
      options: [
        {
          id: 'vax',
          text: 'Býflugnavax',
          why: 'Í vaxi er fitusýra tengd löngu alkóhóli. Hvaða tengi er á milli þeirra?',
        },
        {
          id: 'smjor',
          text: 'Smjör',
          why: 'Fitan í smjöri er þríglýseríð. Hvernig eru fitusýrurnar fastar við glýserólið?',
        },
        {
          id: 'testosteron',
          text: 'Testósterón',
          why: 'Testósterón er steri. Hringirnir eru úr kolefni með C–C-tengjum og ekkert estertengi er til að rjúfa.',
          correct: true,
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'himna',
    choice: {
      id: 'himna',
      prompt:
        'Þrjú efni eru utan við frumu. Hvert þeirra kemst beint í gegnum tvílagið, án hjálpar frá próteinum?',
      hint: 'Efnið þarf að komast í gegnum miðju lagsins. Þar eru aðeins halar úr C og H.',
      options: [
        {
          id: 'testosteron',
          text: 'Testósterón',
          why: 'Sterinn er að mestu óskautaður og leysist vel í hölunum í miðju lagsins. Jónir og sykrur þurfa göng eða flutningsprótein.',
          correct: true,
        },
        {
          id: 'natrium',
          text: 'Na⁺',
          why: 'Vatn umlykur jónina og heldur henni fast. Hvernig færi um hana á milli halanna?',
        },
        {
          id: 'glukosi',
          text: 'Glúkósi',
          why: 'Sameindin er með fimm OH-hópa sem mynda vetnistengi við vatn. Eru slík tengi í boði á milli halanna?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'kuldi',
    choice: {
      id: 'kuldi',
      prompt:
        'Í köldum sjó eru himnur fiska með fleiri ómettaðar fitusýrur en himnur fiska í hlýjum sjó. Hvað vinnst með því?',
      hint: 'Hugsaðu um bræðslumark mettaðra og ómettaðra keðja.',
      options: [
        {
          id: 'mjuk',
          text: 'Himnan helst mjúk í kuldanum',
          why: 'Beygðu keðjurnar pakkast illa, svo að himnan storknar ekki þótt sjórinn sé kaldur. Beinar keðjur myndu stífna.',
          correct: true,
        },
        {
          id: 'thykk',
          text: 'Himnan þykknar og einangrar betur',
          why: 'Beygð keðja nær ekki lengra en bein. Þykktin vex því ekki.',
        },
        {
          id: 'leysist',
          text: 'Himnan leysist betur í vatni',
          why: 'Tvítengi á milli kolefna er óskautað, svo að halarnir laðast ekki frekar að vatni.',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'agnir',
    table: true,
    choice: {
      id: 'agnir',
      prompt:
        'Taflan sýnir úr hverju tvær agnir í blóði eru. Prótein er eðlisþyngra en fita. Hvor ögnin er HDL, sú eðlisþyngri?',
      hint: 'HDL stendur fyrir high density lipoprotein, eðlisþungt lípóprótein.',
      inOrder: true,
      options: [
        {
          id: 'A',
          text: 'A',
          why: 'Í HDL er mest af próteini og því er ögnin eðlisþyngst. Hún flytur kólesteról frá vefjum til lifrar. LDL er ögn B. Hún flytur kólesteról frá lifur út í vefi og getur skilið það eftir í æðaveggjum.',
          correct: true,
        },
        {
          id: 'B',
          text: 'B',
          why: 'Berðu saman hlut próteinsins í ögnunum. Hvor verður þá þyngri miðað við rúmmál?',
        },
      ],
    },
  },
];
