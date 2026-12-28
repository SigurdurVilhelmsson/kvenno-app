import type { PracticeItem } from '@shared/components';

/**
 * Hvað er að kerinu?: seven cells that do not do what was worked out for them. In the lab class
 * the students build a cell of their own, and finding out why the meter shows nothing is most of
 * the work. The game says nothing of how to build one; it asks what each fault does.
 */
export const BILUN_TITLE = 'Hvað er að kerinu?';

export const BILUN_ITEMS: readonly PracticeItem[] = [
  {
    id: 'engin-bru',
    kind: 'choice',
    prompt: 'Mælirinn sýnir {0 V}. Hvað er að?',
    given: 'Lausnirnar eru báðar {1 M}.',
    options: [
      {
        id: 'jonir',
        text: 'Saltbrú vantar, svo engar jónir jafna hleðsluna',
        correct: true,
        why: 'Um leið og fáeinar rafeindir flytjast verður önnur lausnin plúshlaðin og hin mínushlaðin, og það stöðvar strauminn.',
      },
      {
        id: 'rafeindir',
        text: 'Saltbrú vantar, svo rafeindirnar komast ekki milli lausnanna',
        why: 'Saltbrúna vantar vissulega, en eftir hverju fara rafeindirnar á milli raftroðanna?',
      },
      {
        id: 'platina',
        text: 'Annað raftroðið þarf að vera úr platínu',
        why: 'Platína er notuð þegar enginn fastur málmur er í hálfhvarfinu. Er það svo hér?',
      },
      {
        id: 'styrkur',
        text: 'Lausnirnar þurfa að hafa ólíkan styrk',
        why: 'Ker gengur með {1 M} í báðum hálfkerum ef málmarnir eru ólíkir. Hvað vantar á myndina?',
      },
    ],
  },
  {
    id: 'sami-malmur',
    kind: 'choice',
    prompt: 'Allt er rétt tengt en mælirinn sýnir {0 V}. Hvers vegna?',
    given: 'Lausnirnar eru báðar {1 M}.',
    options: [
      {
        id: 'enginn-munur',
        text: 'Enginn munur er á hálfkerunum',
        correct: true,
        why: 'Hvorugt raftroðið gefur rafeindir frekar en hitt. Spenna verður aðeins ef málmarnir eða styrkurinn er ólíkur.',
      },
      {
        id: 'leidir',
        text: 'Kopar leiðir ekki nógu vel',
        why: 'Kopar er í flestum vírum. Berðu hálfkerin tvö saman.',
      },
      {
        id: 'oxast',
        text: 'Kopar getur ekki oxast',
        why: 'Kopar oxast til dæmis í keri með silfri. Berðu hálfkerin tvö saman.',
      },
      {
        id: 'bru',
        text: 'Saltbrúin þarf að vera úr koparsalti',
        why: 'Jónirnar í saltbrúnni eiga aðeins að jafna hleðslu. Berðu hálfkerin tvö saman.',
      },
    ],
  },
  {
    id: 'laus-vir',
    kind: 'choice',
    prompt: 'Mælirinn sýnir {0 V}. Hvað er að?',
    given: 'Lausnirnar eru báðar {1 M}.',
    options: [
      {
        id: 'vir',
        text: 'Vírinn er laus, svo rafeindirnar komast ekki á milli',
        correct: true,
        why: 'Hringrásin er rofin. Saltbrúin hleypir jónum í gegn en ekki rafeindum.',
      },
      {
        id: 'vir-jonir',
        text: 'Vírinn er laus, svo jónirnar komast ekki á milli',
        why: 'Vírinn er vissulega laus, en hvað er á ferð um hann?',
      },
      {
        id: 'uppurid',
        text: 'Sinkið er uppurið',
        why: 'Á myndinni er enn nóg af sinki. Fylgdu vírnum frá mælinum í báðar áttir.',
      },
      {
        id: 'bru',
        text: 'Saltbrúin tekur við rafeindunum á leiðinni',
        why: 'Rafeindirnar fara um vírinn en ekki saltbrúna. Fylgdu honum í báðar áttir.',
      },
    ],
  },
  {
    id: 'vixladir-virar',
    kind: 'choice',
    prompt: 'Reiknuð spenna er {1,10 V} en mælirinn sýnir {−1,10 V}. Hvað er að?',
    options: [
      {
        id: 'maelir',
        text: 'Vírarnir í mælinn hafa víxlast, en kerið er í lagi',
        correct: true,
        why: 'Mælirinn sýnir aðeins hvort raftroðið er plús miðað við tengingarnar. Hvarfið er það sama.',
      },
      {
        id: 'afturabak',
        text: 'Hvarfið gengur öfugt, svo kopar oxast og Zn²⁺ afoxast',
        why: 'Það gerist ekki af sjálfu sér. Hvort ræður tenging mælisins því í hvora átt hvarfið gengur?',
      },
      {
        id: 'anoda',
        text: 'Spenna er alltaf neikvæð þegar sink er anóða',
        why: 'Spenna galvaníkers er jákvæð þegar rétt er tengt. Hvað ræður formerkinu á mælinum?',
      },
      {
        id: 'bru',
        text: 'Saltbrúin snýr öfugt',
        why: 'Saltbrúin er eins í báða enda. Hvað ræður formerkinu á mælinum?',
      },
    ],
  },
  {
    id: 'sykur',
    kind: 'choice',
    prompt: 'Saltbrúin er fyllt með sykurlausn. Hvers vegna sýnir mælirinn {0 V}?',
    options: [
      {
        id: 'jonir',
        text: 'Engar jónir eru í sykurlausn',
        correct: true,
        why: 'Sykur er órafkleyft efni og leysist upp sem heilar sameindir. Ekkert jafnar þá hleðslu lausnanna.',
      },
      {
        id: 'afoxari',
        text: 'Sykurinn afoxast í stað Cu²⁺',
        why: 'Sykurinn hvarfast ekki við raftroðin. Hvað þarf lausnin í saltbrúnni að geta gert?',
      },
      {
        id: 'hreyfa',
        text: 'Sykurlausn hleypir rafeindum ekki í gegn',
        why: 'Það gerir saltlausn ekki heldur. Hvað er á ferð um saltbrú?',
      },
      {
        id: 'thykk',
        text: 'Sykurlausn er of þykk fyrir koparjónirnar',
        why: 'Cu²⁺ á ekki að fara um saltbrúna að sinkinu. Hvaða jónir jafna hleðsluna þar venjulega?',
      },
    ],
  },
  {
    id: 'oxidhud',
    kind: 'choice',
    prompt: 'Reiknuð spenna er {2,00 V} en mælirinn sýnir miklu minna. Hvað er líklegast?',
    given: 'Allt er rétt tengt og lausnirnar eru báðar {1 M}.',
    options: [
      {
        id: 'hud',
        text: 'Oxíðhúð er á álinu, svo lausnin nær illa til málmsins',
        correct: true,
        why: 'Ál oxast strax í lofti og húðin ver málminn undir. Þess vegna er ál pússað rétt fyrir mælingu.',
      },
      {
        id: 'tidni',
        text: 'Ál gefur þrjár rafeindir, svo spennan deilist í þrennt',
        why: 'Spenna er orka á hverja hleðslu. Breytist hún með fjölda rafeindanna?',
      },
      {
        id: 'katoda',
        text: 'Ál er katóða en ekki anóða',
        why: 'E° áls er langt undir E° kopars. Þá væri formerkið á mælinum líka annað.',
      },
      {
        id: 'e0',
        text: 'Staðalafoxunarspenna áls hækkar í hvert sinn sem það er notað',
        why: 'Hún er fasti fyrir efnið. Hvað gæti verið utan á álplötunni?',
      },
    ],
  },
  {
    id: 'vixladar-lausnir',
    kind: 'choice',
    prompt: 'Rauðbrúnt lag sest á sinkið, líka þegar vírinn er tekinn af. Hvað er að?',
    options: [
      {
        id: 'beint',
        text: 'Sinkið er í lausn Cu²⁺ og gefur jónunum rafeindir beint',
        correct: true,
        why: 'Kopar sest þá á sinkið án þess að rafeindirnar fari um vírinn. Lausnirnar hafa víxlast.',
      },
      {
        id: 'ryd',
        text: 'Sinkið ryðgar, því súrefni er í lausninni',
        why: 'Ryð myndast á járni. Skoðaðu hvað er í lausninni sem sinkið stendur í.',
      },
      {
        id: 'bru',
        text: 'Kopar fer um saltbrúna og sest á sinkið',
        why: 'Skoðaðu litinn á lausnunum. Hvorum megin er Cu²⁺ frá upphafi?',
      },
      {
        id: 'ofugt',
        text: 'Koparinn er í lausn Zn²⁺ og gefur jónunum rafeindir beint',
        why: 'Lausnirnar hafa vissulega víxlast. En gefur kopar Zn²⁺ rafeindir af sjálfu sér?',
      },
    ],
  },
];
