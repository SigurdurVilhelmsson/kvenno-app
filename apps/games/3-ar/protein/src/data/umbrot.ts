import type { PredictionOption } from '@shared/components';
import type { ChoiceItem } from '@shared/components/Sections';

import type { Amino } from '../engine/amino';
import { ASP, CYS, GLN, ILE, LYS, PHE, VAL } from './aminos';

export const UMBROT_TITLE = '4. Umbrot og afmyndun';

export const EGG = {
  setup:
    'Í eggjahvítu eru prótein uppleyst í vatni. Hver sameind er löng keðja sem hefur lagst saman í kúlu. Eggið er soðið og hvítan verður hvít og stíf.',
  question: 'Hvað verður um próteinin?',
  options: [
    { id: 'klofna', label: 'Keðjurnar rofna í stakar amínósýrur' },
    { id: 'rakna', label: 'Keðjurnar rakna sundur og flækjast saman' },
    { id: 'gufa', label: 'Vatnið sýður burt og próteinin þorna' },
  ] satisfies PredictionOption[],
  outcome: 'rakna',
  explanation:
    'Hitinn slítur veiku kraftana sem halda keðjunum samanlögðum. Óskautuðu hliðarkeðjurnar losna út og festast við hliðarkeðjur á næstu keðju. Úr verður net sem heldur vatninu í sér. Þetta kallast afmyndun próteins. Peptíðtengin rofna ekki.',
};

/** The four levels of a protein's structure. */
export type LevelId = 'fyrsta' | 'annars' | 'thridja' | 'fjorda';
export const LEVEL_IDS: readonly LevelId[] = ['fyrsta', 'annars', 'thridja', 'fjorda'];
export const LEVELS: Record<LevelId, { name: string; words: string; look: string }> = {
  fyrsta: {
    name: 'Fyrsta stigs bygging',
    words: 'Röð amínósýranna. Peptíðtengi halda henni saman.',
    look: 'Fyrsta stigs bygging er aðeins röðin í keðjunni. Sýnir myndin röð?',
  },
  annars: {
    name: 'Annars stigs bygging',
    words: 'α-gormur eða β-plata. Vetnistengi á milli C=O og N–H í stofninum halda henni saman.',
    look: 'Annars stigs bygging er reglulegt mynstur, gormur eða plata. Er slíkt mynstur aðalatriðið hér?',
  },
  thridja: {
    name: 'Þriðja stigs bygging',
    words: 'Lögun allrar keðjunnar. Kraftar og tengi á milli hliðarkeðja halda henni saman.',
    look: 'Þriðja stigs bygging er lögun einnar heillar keðju. Hve margar keðjur eru á myndinni og hve mikið sést af þeim?',
  },
  fjorda: {
    name: 'Fjórða stigs bygging',
    words: 'Fleiri en ein keðja sem vinna saman, til dæmis fjórar í blóðrauða.',
    look: 'Fjórða stigs bygging er úr fleiri en einni heilli keðju. Eru þær hér?',
  },
};

/** What holds two side chains together. */
export type HoldId = 'vatnsfaelin' | 'vetni' | 'salt' | 'brennisteinn';
export const HOLD_IDS: readonly HoldId[] = ['vatnsfaelin', 'vetni', 'salt', 'brennisteinn'];
export const HOLDS: Record<HoldId, { name: string; words: string; breaks: string; slip: string }> =
  {
    vatnsfaelin: {
      name: 'Vatnsfælin hrif',
      words: 'Óskautaðar hliðarkeðjur saman, fjarri vatni.',
      breaks: 'hiti, sápa og alkóhól',
      slip: 'Vatnsfælin hrif eru á milli óskautaðra hliðarkeðja, úr C og H. Eru þessar þannig?',
    },
    vetni: {
      name: 'Vetnistengi',
      words: 'H á O eða N í annarri, O eða N í hinni.',
      breaks: 'hiti, sýra, basi og alkóhól',
      slip: 'Vetnistengi þarf H á O eða N öðrum megin og O eða N hinum megin. Er það besta lýsingin á þessum?',
    },
    salt: {
      name: 'Saltbrú',
      words: 'Jákvæð hleðsla og neikvæð hleðsla.',
      breaks: 'sýra, basi og þungmálmar',
      slip: 'Í saltbrú er plús öðrum megin og mínus hinum megin. Sérðu hleðslur á báðum?',
    },
    brennisteinn: {
      name: 'Brennisteinsbrú',
      words: 'Samgilt S–S-tengi á milli tveggja systeina.',
      breaks: 'afoxari og þungmálmar',
      slip: 'Brennisteinsbrú er á milli tveggja S-atóma. Eru þau hér?',
    },
  };

/** Two side chains that face each other in a folded protein. */
export interface PairItem {
  kind: 'pair';
  id: string;
  pair: readonly [Amino, Amino];
  answer: HoldId;
  why: string;
}
export const PAIR_QUESTION = 'Hvað heldur þessum tveimur hliðarkeðjum saman?';
export const PAIR_HINT =
  'Leitaðu fyrst að hleðslum, svo að S-atómum og svo að H á O eða N. Hvað er eftir ef ekkert af þessu er þar?';

/** A picture of one of the four levels. */
export interface LevelItem {
  kind: 'level';
  id: string;
  picture: 'plata' | 'fjorar';
  answer: LevelId;
  why: string;
}
export const LEVEL_QUESTION = 'Hvaða stig byggingar sýnir myndin?';
export const LEVEL_HINT =
  'Teldu fyrst keðjurnar. Er myndin af röð, af mynstri í hluta keðju, af heilli keðju eða af fleiri keðjum saman?';

/** One side chain is picked by where it stands in a folded protein. */
export interface InsideItem {
  kind: 'pick';
  id: string;
  question: string;
  options: readonly Amino[];
  answer: Amino;
  hint: string;
  slip: string;
  why: string;
}

export interface AskFoldItem {
  kind: 'choice';
  id: string;
  choice: ChoiceItem;
}

export const UMBROT_ITEMS: readonly (PairItem | LevelItem | InsideItem | AskFoldItem)[] = [
  {
    kind: 'pair',
    id: 'saltbru',
    pair: [LYS, ASP],
    answer: 'salt',
    why: 'Lýsín ber plús og aspartínsýra mínus við pH 7. Ólíkar hleðslur dragast hvor að annarri.',
  },
  {
    kind: 'level',
    id: 'plata',
    picture: 'plata',
    answer: 'annars',
    why: 'Þetta er β-plata. Hlutar keðjunnar liggja hlið við hlið og vetnistengi á milli C=O og N–H í stofninum halda þeim saman.',
  },
  {
    kind: 'pair',
    id: 'oskautad-par',
    pair: [ILE, PHE],
    answer: 'vatnsfaelin',
    why: 'Báðar hliðarkeðjurnar eru aðeins úr C og H. Þær lenda saman þar sem vatn nær ekki til þeirra.',
  },
  {
    kind: 'pick',
    id: 'inni',
    question: 'Hver þessara amínósýra er líklegust til að vera inni í kúlulaga próteini í blóði?',
    options: [LYS, VAL, GLN],
    answer: VAL,
    hint: 'Blóð er að mestu vatn. Hvaða hliðarkeðjur forðast vatn?',
    slip: 'Vatn laðast að þessari hliðarkeðju. Hvar í próteininu er hún þá helst?',
    why: 'Hliðarkeðja valíns er óskautuð og lendir inni í próteininu. Lýsín ber hleðslu og glútamín er skautað, svo að þau eru oftast yst.',
  },
  {
    kind: 'pair',
    id: 'brennisteinsbru',
    pair: [CYS, CYS],
    answer: 'brennisteinn',
    why: 'Tvö systein missa H af S-atómunum og S–S-tengi verður til. Þetta er samgilt tengi og það sterkasta af þessum fjórum. Það heitir líka tvísúlfíðtengi.',
  },
  {
    kind: 'level',
    id: 'fjorar',
    picture: 'fjorar',
    answer: 'fjorda',
    why: 'Fjórar keðjur mynda saman eitt prótein. Þannig er blóðrauði, sem flytur súrefni í blóðinu. Hver keðja heitir undireining.',
  },
  {
    kind: 'choice',
    id: 'sudan',
    choice: {
      id: 'sudan',
      prompt: 'Kjöt er soðið. Hvaða stig byggingar er enn óbreytt í próteinunum í því?',
      hint: 'Hvaða tengi eru svo sterk að suða slítur þau ekki?',
      inOrder: true,
      options: LEVEL_IDS.map((id) => ({
        id,
        text: LEVELS[id].name,
        ...{
          fyrsta: {
            why: 'Peptíðtengin eru samgild og rofna ekki við suðu, svo að röð amínósýranna er sú sama. Afmyndað prótein er auðveldara að melta, því að ensím komast þá að tengjunum.',
            correct: true,
          },
          annars: { why: 'Vetnistengi halda henni saman. Eru þau sterk eða veik?' },
          thridja: { why: 'Hún hverfur þegar keðjan raknar sundur.' },
          fjorda: { why: 'Hvað verður um hana þegar hver keðja fyrir sig raknar sundur?' },
        }[id],
      })),
    },
  },
  {
    kind: 'choice',
    id: 'limesafi',
    choice: {
      id: 'limesafi',
      prompt:
        'Hrár fiskur er látinn liggja í límónusafa. Hann verður hvítur og þéttur eins og soðinn fiskur. Hvað gerir sýran?',
      hint: 'Hvað verður um COO⁻ þegar mikið er af H⁺ í lausninni?',
      options: [
        {
          id: 'saltbryr',
          text: 'COO⁻ tekur við H⁺ og saltbrýrnar rofna',
          why: 'Þegar neikvæða hleðslan hverfur er engin saltbrú eftir. Vetnistengi breytast líka. Próteinin rakna sundur og festast saman, eins og við suðu.',
          correct: true,
        },
        {
          id: 'peptid',
          text: 'H⁺ rýfur peptíðtengin',
          why: 'Til þess þarf sterka sýru og langa suðu. Hvaða hleðslur á hliðarkeðjum breytast í súrri lausn?',
        },
        {
          id: 'brennistein',
          text: 'H⁺ slítur brennisteinsbrýrnar',
          why: 'Afoxari slítur S–S-tengi en sýra ekki. Hvaða hleðslur á hliðarkeðjum breytast í súrri lausn?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'permanent',
    choice: {
      id: 'permanent',
      prompt:
        'Í permanenti er hárið fyrst vætt með afoxara, svo undið upp á rúllur og loks vætt með oxara. Hvaða tengi eru rofin og svo mynduð á ný?',
      hint: 'Í hári er mikið af systeini. Hvaða tengi oxast og afoxast?',
      options: [
        {
          id: 'brennisteinn',
          text: 'Brennisteinsbrýr',
          why: 'Afoxarinn breytir S–S í tvo SH-hópa. Oxarinn myndar S–S á ný, en nú á milli annarra systeina, svo að krullurnar haldast.',
          correct: true,
        },
        {
          id: 'peptid',
          text: 'Peptíðtengi',
          why: 'Ef þau rofnuðu dytti hárið í sundur. Hvaða tengi oxast og afoxast?',
        },
        {
          id: 'vetni',
          text: 'Vetnistengi',
          why: 'Vatn eitt nægir til að breyta þeim og þess vegna endast krullur úr blautu hári stutt. Hvaða tengi oxast og afoxast?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'sigdkorn',
    choice: {
      id: 'sigdkorn',
      prompt:
        'Í sigðkornablóðleysi er valín í blóðrauða þar sem annars er glútamínsýra, yst á sameindinni. Sameindirnar festast saman í langa þræði. Hvers vegna?',
      hint: 'Berðu hliðarkeðjurnar saman. Að hvorri þeirra laðast vatn?',
      options: [
        {
          id: 'blettur',
          text: 'Á yfirborðinu er kominn óskautaður blettur',
          why: 'Glútamínsýra ber mínus og snýr út í vatnið. Valín er óskautað og lendir við óskautaðan blett á næstu sameind. Þræðirnir aflaga rauðu blóðkornin, svo að þau verða eins og sigð í laginu.',
          correct: true,
        },
        {
          id: 'brennisteinn',
          text: 'Valín myndar brennisteinsbrú við næstu sameind',
          why: 'Aðeins systein myndar brennisteinsbrú. Hvernig er hliðarkeðja valíns?',
        },
        {
          id: 'hledsla',
          text: 'Plús á valíni dregst að mínus á næstu sameind',
          why: 'Valín ber enga hleðslu í hliðarkeðjunni. Hvernig er hún?',
        },
      ],
    },
  },
];
