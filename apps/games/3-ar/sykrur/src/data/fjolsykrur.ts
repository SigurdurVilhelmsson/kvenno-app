import type { PredictionOption } from '@shared/components';
import type { ChoiceItem, Rule } from '@shared/components/Sections';

import { RINGS_IN_A_TURN } from '../engine/polymer';
import { waterLost } from '../engine/sugar';

export const FJOLSYKRUR_TITLE = '4. Fjölsykrur';

export const SHAPE_PREDICTION = {
  setup:
    'Í maltósa er α-1,4-tengi milli tveggja glúkósa og í sellóbíósa er það β-1,4. Hugsaðu þér nú tvær langar keðjur úr hundruðum glúkósa, aðra með α-1,4-tengjum og hina með β-1,4.',
  question: 'Hvernig verða keðjurnar í laginu?',
  options: [
    { id: 'beinar', label: 'Báðar beinar' },
    { id: 'gormar', label: 'Báðar undnar í gorm' },
    { id: 'olikar', label: 'Önnur bein og hin undin í gorm' },
  ] satisfies PredictionOption[],
  outcome: 'olikar',
  explanation:
    'Báðar keðjurnar eru úr glúkósa og ekkert nema tengið greinir þær að. Samt er önnur í kartöflum og hin í trjám. Á næstu síðu sérðu hvers vegna þær verða svona ólíkar.',
};

/** The two bonds a chain is built with here. */
export const CHAIN_BONDS = { α: 'α-1,4', β: 'β-1,4' } as const;
export const LENGTHS = [2, 4, 6, 12] as const;
/** Long enough to show which way a chain goes. */
export const SHOWS_SHAPE = 6;

export const SEARCH = {
  heading: 'Lengdu keðjuna',
  body: 'Veldu tengi og fjölda hringa. Hver sexhyrningur er einn glúkósi og strikið á honum er CH₂OH-hópurinn. Skoðaðu langar keðjur með báðum tengjum.',
  question: 'Hvers vegna er β-keðjan bein?',
  rules: [
    {
      id: 'sterkara',
      text: 'β-tengið er sterkara og heldur henni strekktri',
      reply:
        'Bæði tengin eru C–O–C og álíka sterk. Skoðaðu heldur hvert strikin á hringjunum vísa.',
    },
    {
      id: 'ofugt',
      text: 'Annar hver hringur snýr öfugt og beygjurnar jafnast út',
      reply: null,
    },
    {
      id: 'hopar',
      text: 'Í henni eru engir CH₂OH-hópar fyrir',
      reply: 'Strik er á hverjum hring í báðum keðjunum. Skoðaðu hvert þau vísa.',
    },
  ] satisfies Rule[],
  found: `Hvert α-tengi beygir keðjuna í sömu átt og hún fer einn snúning á um ${RINGS_IN_A_TURN} glúkósum. Við β-tengi snýr næsti hringur öfugt og beygjurnar jafnast út. Beinar keðjur liggja þétt saman og {vetnistengi} halda þeim hlið við hlið.`,
};

/** What a long α or β chain does, said under the picture. */
export function shapeInWords(bond: 'α' | 'β', length: number): string {
  if (length === 2) return 'Tveir hringir segja lítið um lögunina. Lengdu keðjuna.';
  if (bond === 'β') return 'Keðjan er bein. Strikin vísa upp og niður á víxl.';
  const turns = length / RINGS_IN_A_TURN;
  if (turns < 1) return 'Keðjan er byrjuð að sveigja.';
  return turns === 1 ? 'Keðjan hefur farið einn snúning.' : `Keðjan hefur farið ${turns} snúninga.`;
}

export type Shape = 'gormur' | 'greinar' | 'thettar' | 'beinar';
export interface Kind {
  name: string;
  bonds: string;
  shape: Shape;
  words: string;
  where: string;
}
/** Each number is the book's (chapter 25.9). */
export const KINDS: readonly Kind[] = [
  {
    name: 'amýlósi',
    bonds: 'α-1,4',
    shape: 'gormur',
    words: 'ógreinótt keðja',
    where: 'um {20 %} af sterkju',
  },
  {
    name: 'amýlópektín',
    bonds: 'α-1,4 og α-1,6',
    shape: 'greinar',
    words: 'grein á um 25 hringa fresti',
    where: 'um {80 %} af sterkju',
  },
  {
    name: 'glýkógen',
    bonds: 'α-1,4 og α-1,6',
    shape: 'thettar',
    words: 'enn fleiri greinar',
    where: 'orkuforði dýra, í lifur og vöðvum',
  },
  {
    name: 'sellulósi',
    bonds: 'β-1,4',
    shape: 'beinar',
    words: 'beinar keðjur hlið við hlið',
    where: 'styrkir plöntur',
  },
];

export const CHAIN_LENGTH = 500;

export interface PolymerItem {
  id: string;
  picture?: Shape | 'greining';
  choice: ChoiceItem;
}

export const POLYMER_ITEMS: readonly PolymerItem[] = [
  {
    id: 'gormur',
    picture: 'gormur',
    choice: {
      id: 'gormur',
      prompt: 'Hvaða fjölsykra er á myndinni?',
      options: [
        {
          id: 'amylosi',
          text: 'Amýlósi',
          why: 'Keðjan er ógreinótt og undin í gorm. Það gerist með α-1,4-tengjum einum.',
          correct: true,
        },
        {
          id: 'amylopektin',
          text: 'Amýlópektín',
          why: 'Í amýlópektíni eru greinar. Leitaðu að þeim á myndinni.',
        },
        { id: 'sellulosi', text: 'Sellulósi', why: 'Keðjurnar í sellulósa eru beinar.' },
      ],
      hint: 'Skoðaðu tvennt: er keðjan bein eða undin, og er hún greinótt?',
    },
  },
  {
    id: 'vetnistengi',
    picture: 'beinar',
    choice: {
      id: 'vetnistengi',
      prompt: 'Hér liggja beinar keðjur hlið við hlið. Hvað heldur þeim saman?',
      options: [
        {
          id: 'vetnis',
          text: 'Vetnistengi milli OH-hópa',
          why: 'OH-hópar standa út úr keðjunum og ná til þeirra næstu. Hvert vetnistengi er veikt en þau eru mörg þúsund. Þess vegna er sellulósi sterkur og leysist ekki í vatni.',
          correct: true,
        },
        {
          id: 'sexan',
          text: 'α-1,6-tengi',
          why: 'α-1,6-tengi tengja keðjur saman í eina greinótta sameind. Hér eru keðjurnar hver sín sameindin.',
        },
        {
          id: 'jona',
          text: 'Jónatengi',
          why: 'Engar hleðslur eru í keðjunum, svo að jónatengi getur ekki myndast.',
        },
      ],
      hint: 'Hvaða hópar standa út úr hringjunum? Hvernig verka slíkir hópar hver á annan?',
    },
  },
  {
    id: 'greining',
    picture: 'greining',
    choice: {
      id: 'greining',
      prompt: 'Keðja með α-1,4-tengjum greinist. Hvaða tengi er appelsínugult?',
      options: [
        {
          id: 'a16',
          text: 'α-1,6',
          why: 'Í keðjunni eru kolefni 1 og 4 þegar í notkun. Á kolefni 6 er laus OH-hópur og þar getur ný keðja byrjað.',
          correct: true,
        },
        {
          id: 'a14',
          text: 'α-1,4',
          why: 'Kolefni 4 í hringnum sem greinin er á er þegar tengt næsta hring í keðjunni.',
        },
        {
          id: 'b14',
          text: 'β-1,4',
          why: 'Kolefni 4 í hringnum sem greinin er á er þegar tengt næsta hring í keðjunni.',
        },
      ],
      hint: 'Hringurinn sem greinin er á tengist líka báðum nágrönnum sínum í keðjunni. Hvaða kolefni eru þá upptekin?',
    },
  },
  {
    id: 'vatn',
    choice: {
      id: 'vatn',
      prompt: `Ógreinótt keðja verður til úr ${CHAIN_LENGTH} glúkósum. Hve margar vatnssameindir losna?`,
      options: [1, waterLost(CHAIN_LENGTH), CHAIN_LENGTH, 2 * CHAIN_LENGTH].map((count) => ({
        id: String(count),
        text: String(count),
        why:
          count === waterLost(CHAIN_LENGTH)
            ? 'Tengin eru einu færri en hringirnir og ein vatnssameind losnar við hvert tengi.'
            : 'Teldu tengin í stuttri keðju, til dæmis úr þremur hringjum, og heimfærðu það á þá löngu.',
        ...(count === waterLost(CHAIN_LENGTH) ? { correct: true } : {}),
      })),
      inOrder: true,
      hint: 'Ein vatnssameind losnar við hvert tengi. Hve mörg tengi eru í keðju úr þremur hringjum?',
    },
  },
  {
    id: 'endar',
    choice: {
      id: 'endar',
      prompt:
        'Glúkósi losnar aðeins af endum keðjanna þegar líkaminn þarf orku. Hvor af tveimur jafnstórum fjölsykrum getur losað hann hraðar?',
      options: [
        {
          id: 'greind',
          text: 'Sú sem er með mörgum greinum',
          why: 'Hver grein hefur sinn enda, svo að glúkósi losnar á mörgum stöðum í einu. Þannig er glýkógen í vöðvunum.',
          correct: true,
        },
        {
          id: 'ein',
          text: 'Sú sem er ein löng keðja',
          why: 'Hve margir endar eru á einni ógreinóttri keðju?',
        },
        {
          id: 'jafnt',
          text: 'Báðar jafnhratt',
          why: 'Jafnmikið er af glúkósa í þeim, en teldu endana á hvorri.',
        },
      ],
      hint: 'Teiknaðu báðar gróft upp og teldu endana.',
    },
  },
  {
    id: 'benedict',
    choice: {
      id: 'benedict',
      prompt: 'Glúkósi er afoxandi sykra en sterkja ekki, þótt hún sé úr glúkósa. Hvers vegna?',
      options: [
        {
          id: 'endi',
          text: 'Aðeins einn hringur af mörgum hundruðum getur opnast',
          why: 'Í öllum hinum er kolefni 1 bundið í tengi. Aldehýðið sem afoxar kemur aðeins fram þegar hringur opnast.',
          correct: true,
        },
        {
          id: 'oh',
          text: 'Enginn OH-hópur er eftir í sterkju',
          why: 'Hver hringur er enn með OH-hópa, til dæmis á kolefnum 2 og 3.',
        },
        {
          id: 'gormur',
          text: 'Hringirnir í gorminum eru ekki lengur glúkósi',
          why: 'Vatn klýfur sterkju aftur í glúkósa, svo að hringirnir hafa ekki breyst.',
        },
      ],
      hint: 'Hvað þarf að vera á kolefni 1 til að hringur geti opnast?',
    },
  },
  {
    id: 'kitin',
    choice: {
      id: 'kitin',
      prompt:
        'Kítín styrkir húð skordýra. Hringirnir í því líkjast glúkósa og tengjast með β-1,4. Hvernig eru keðjurnar?',
      options: [
        {
          id: 'beinar',
          text: 'Beinar og liggja þétt saman',
          why: 'Tengið er það sama og í sellulósa og lögunin líka. Bæði efnin eru til styrktar.',
          correct: true,
        },
        {
          id: 'gormur',
          text: 'Undnar í gorm',
          why: 'Gormur verður til þegar öll tengin beygja keðjuna í sömu átt.',
        },
        {
          id: 'greindar',
          text: 'Mjög greinóttar',
          why: 'Til að grein myndist þarf fleiri en eina gerð af tengjum.',
        },
      ],
      hint: 'Hvernig var keðjan í laginu þegar þú valdir β-1,4?',
    },
  },
  {
    id: 'blanda',
    choice: {
      id: 'blanda',
      prompt:
        'Í fjölsykru eru aðeins glúkósar. Flest tengin eru α-1,4 en α-1,6-tengi er á um 25 hringja fresti. Hvaða fjölsykra er þetta?',
      options: [
        {
          id: 'amylopektin',
          text: 'Amýlópektín',
          why: 'Það er greinótt eins og glýkógen, en lengra er á milli greinanna.',
          correct: true,
        },
        { id: 'glykogen', text: 'Glýkógen', why: 'Í glýkógeni eru greinarnar mun þéttari.' },
        { id: 'amylosi', text: 'Amýlósi', why: 'Í amýlósa eru engin α-1,6-tengi.' },
        { id: 'sellulosi', text: 'Sellulósi', why: 'Í sellulósa eru engin α-tengi.' },
      ],
      hint: 'α-1,6-tengi eru þar sem keðjan greinist. Tvær fjölsykranna eru greinóttar og önnur mun meira en hin.',
    },
  },
];
