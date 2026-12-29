// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/islenskubraut/
// Regenerate: pnpm islenskubraut:build
//
// Edit the YAML, not this file. A test fails if this file drifts from it.

import type { Category } from '../types/islenskubraut.js';

export const categories: Category[] = [
  {
    id: 'dyr',
    name: 'Dýr',
    icon: '🐾',
    description: 'Orðaforði um dýr: gæludýr, villt dýr og húsdýr',
    color: '#2D6A4F',
    subCategories: [
      {
        name: 'Tegund',
        options: ['gæludýr', 'villt dýr', 'húsdýr (búfénaður)'],
      },
      {
        name: 'Líffræðilegur flokkur',
        options: ['spendýr', 'fugl', 'fiskur', 'skriðdýr', 'froskdýr', 'skordýr'],
        startsAt: {
          spendýr: 'A2',
          skriðdýr: 'B1',
          froskdýr: 'B1',
          skordýr: 'A2',
        },
      },
      {
        name: 'Búsvæði',
        options: ['á landi', 'í vatni', 'í lofti', 'á landi og í vatni'],
        startsAt: {
          'á landi og í vatni': 'A2',
        },
      },
      {
        name: 'Útlit',
        options: [
          'feld',
          'fjaðrir',
          'hreistur',
          'rófu',
          'hala',
          'tagl',
          'dindil',
          'sporð',
          'gogg',
          'horn',
          'fjóra fætur',
          'tvo fætur',
        ],
        startsAt: {
          tagl: 'A2',
          dindil: 'A2',
          sporð: 'A2',
          gogg: 'A2',
          horn: 'A2',
        },
      },
      {
        name: 'Hreyfing',
        options: ['flýgur', 'syndir', 'hleypur'],
      },
      {
        name: 'Stærð',
        options: ['lítið', 'meðalstórt', 'stórt', 'mjög stórt'],
      },
      {
        name: 'Fæða',
        options: ['plöntur (grasæta)', 'kjöt (kjötæta)', 'plöntur og kjöt (alæta)'],
        startsAt: {
          'plöntur (grasæta)': 'A2',
          'kjöt (kjötæta)': 'A2',
          'plöntur og kjöt (alæta)': 'A2',
        },
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: [
          'Þetta er dýr.',
          'Það er ___.',
          'Það hefur ___.',
          'Það heyrist ___ í því.',
          'Það ___.',
        ],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem lifir ___.',
          'Það hefur ___ og ___.',
          'Það étur ___.',
          'Það er ___ viðkomu.',
          'Maður finnur það ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Ég held að þetta sé ___ vegna þess að ___.',
          'Þetta dýr er ___ og ___.',
          'Það er líkt ___ en ólíkt ___.',
          'Það er ___ viðkomu vegna þess að ___.',
          'Það sést oftast ___ vegna þess að ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er dýr. Það er stórt. Það hefur feld.',
      },
      {
        level: 'A2',
        text: 'Þetta er dýr sem lifir í vatni. Það hefur hreistur og sporð. Það étur plöntur.',
      },
      {
        level: 'B1',
        text: 'Ég held að þetta sé höfrungur vegna þess að hann syndir og lifir í sjónum. Þetta dýr er grátt og snjallt. Það er líkt hval en ólíkt fiski.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Rammarnir segja „það“ vegna þess að þar er talað um dýr. Þegar nemandinn nefnir dýrið fer fornafnið eftir kyni orðsins: hundur → hann, kisa → hún, lamb → það.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvers konar dýr er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: ['gæludýr', 'villt dýr', 'húsdýr'],
          },
          {
            level: 'A2',
            options: ['gæludýr', 'villt dýr', 'húsdýr', 'spendýr', 'fugl', 'fiskur'],
          },
          {
            level: 'B1',
            options: [
              'gæludýr',
              'villt dýr',
              'húsdýr',
              'spendýr',
              'fugl',
              'fiskur',
              'skriðdýr',
              'froskdýr',
              'skordýr',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur það út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['feldur', 'fjaðrir', 'hreistur', 'rófa', 'hali'],
          },
          {
            level: 'A2',
            options: [
              'feldur',
              'fjaðrir',
              'hreistur',
              'rófa',
              'hali',
              'tagl',
              'dindill',
              'sporður',
              'goggur',
              'horn',
              'fjórir fætur',
              'tveir fætur',
            ],
          },
          {
            level: 'B1',
            options: [
              'feldur',
              'fjaðrir',
              'hreistur',
              'rófa',
              'hali',
              'tagl',
              'dindill',
              'sporður',
              'goggur',
              'horn',
              'fjórir fætur',
              'tveir fætur',
            ],
          },
        ],
      },
      {
        question: 'Hvernig er það viðkomu?',
        icon: '✋',
        label: 'Áferð',
        answers: [
          {
            level: 'A1',
            options: ['mjúkt', 'hart'],
          },
          {
            level: 'A2',
            options: ['mjúkt', 'hart', 'slétt', 'gróft', 'blautt', 'þurrt'],
          },
          {
            level: 'B1',
            options: ['mjúkt', 'hart', 'slétt', 'gróft', 'blautt', 'þurrt', 'loðið', 'hált'],
          },
        ],
      },
      {
        question: 'Hvaða hljóð gefur það frá sér?',
        icon: '🔊',
        label: 'Hljóð',
        answers: [
          {
            level: 'A1',
            options: ['hátt', 'lágt', 'ekkert'],
          },
          {
            level: 'A2',
            options: ['hátt', 'lágt', 'ekkert', 'geltir', 'galar', 'mjálmar', 'öskrar', 'suðar'],
          },
          {
            level: 'B1',
            options: [
              'hátt',
              'lágt',
              'ekkert',
              'geltir',
              'galar',
              'mjálmar',
              'öskrar',
              'suðar',
              'hvæsir',
            ],
          },
        ],
      },
      {
        question: 'Hvað gerir það?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['flýgur', 'syndir', 'hleypur'],
          },
          {
            level: 'A2',
            options: ['flýgur', 'syndir', 'hleypur'],
          },
          {
            level: 'B1',
            options: ['flýgur', 'syndir', 'hleypur'],
          },
        ],
      },
      {
        question: 'Hver hugsar um það?',
        icon: '👤',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['börn', 'fullorðnir'],
          },
          {
            level: 'A2',
            options: ['börn', 'fullorðnir', 'bændur', 'dýralæknar'],
          },
          {
            level: 'B1',
            options: ['börn', 'fullorðnir', 'bændur', 'dýralæknar'],
          },
        ],
      },
      {
        question: 'Hvar er hægt að finna það?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['heima', 'úti', 'á sveitabæ'],
          },
          {
            level: 'A2',
            options: ['heima', 'úti', 'á sveitabæ', 'í dýragarðinum', 'í náttúrunni', 'í sjónum'],
          },
          {
            level: 'B1',
            options: [
              'heima',
              'úti',
              'á sveitabæ',
              'í dýragarðinum',
              'í náttúrunni',
              'í sjónum',
              'á hálendinu',
              'í skóginum',
            ],
          },
        ],
      },
      {
        question: 'Hvenær sést það?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: ['á morgnana', 'á daginn', 'á kvöldin', 'alltaf', 'á veturna', 'á sumrin'],
          },
          {
            level: 'A2',
            options: ['á morgnana', 'á daginn', 'á kvöldin', 'alltaf', 'á veturna', 'á sumrin'],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'word',
          word: 'dýr',
        },
        frames: [
          {
            frame: 'Þetta er dýr.',
            agree: [],
            blank: null,
          },
          {
            frame: 'Það er ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Stærð',
              options: ['lítið', 'meðalstórt', 'stórt', 'mjög stórt'],
              form: 'agree',
            },
          },
          {
            frame: 'Það hefur ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Hvernig lítur það út?',
              options: ['feldur', 'fjaðrir', 'hreistur', 'rófa', 'hali'],
              form: 'ÞF',
            },
          },
          {
            frame: 'Það heyrist ___ í því.',
            agree: [],
            blank: {
              words: 'Hvaða hljóð gefur það frá sér?',
              options: ['hátt', 'lágt', 'ekkert'],
              form: 'as-is',
            },
          },
          {
            frame: 'Það ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Hvað gerir það?',
              options: ['flýgur', 'syndir', 'hleypur'],
              form: 'as-is',
            },
          },
        ],
        lemmas: {
          hali: 'hali',
        },
      },
    ],
  },
  {
    id: 'matur',
    name: 'Matur og drykkur',
    icon: '🍽️',
    description: 'Orðaforði um mat og drykk: tegundir, bragð og matreiðslu',
    color: '#BF3B1A',
    subCategories: [
      {
        name: 'Tegund',
        options: [
          'ávöxtur',
          'grænmeti',
          'kjöt',
          'kjúklingur',
          'lambakjöt',
          'svínakjöt',
          'fiskur',
          'egg',
          'mjólkurvara',
          'sælgæti',
          'brauð/korn',
          'hrísgrjón',
          'drykkur',
        ],
        startsAt: {
          lambakjöt: 'A2',
          mjólkurvara: 'A2',
        },
      },
      {
        name: 'Bragð',
        options: ['sætt', 'salt', 'súrt', 'beiskt', 'kryddað/sterkt'],
        startsAt: {
          'kryddað/sterkt': 'A2',
        },
      },
      {
        name: 'Áferð/form',
        options: ['mjúkt', 'hart', 'fljótandi', 'þurrt'],
        startsAt: {
          fljótandi: 'A2',
          þurrt: 'A2',
        },
      },
      {
        name: 'Matreiðsla',
        options: ['hrátt', 'soðið', 'steikt', 'bakað', 'heitt', 'kalt', 'frosið'],
        startsAt: {
          hrátt: 'A2',
          soðið: 'A2',
          steikt: 'A2',
          bakað: 'A2',
          frosið: 'A2',
        },
      },
      {
        name: 'Hvar',
        options: ['í eldhúsinu', 'í ísskápnum', 'í búðinni', 'á veitingastað'],
      },
      {
        name: 'Hvenær',
        options: [
          'í morgunmat',
          'í hádegismat',
          'í kvöldmat',
          'sem millimál',
          'alltaf/hvenær sem er',
        ],
        startsAt: {
          'sem millimál': 'A2',
        },
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: ['Þetta er ___.', 'Það er ___.', 'Maður borðar það ___.'],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem er ___.',
          'Maður borðar/drekkur það ___.',
          'Það er ___.',
          'Það er ___ viðkomu.',
          'Það er gert úr ___.',
          'Maður finnur það ___.',
          'Maður notar það ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Þetta er ___ sem bragðast ___.',
          'Það er oft borðað/drukkið ___.',
          'Mér finnst ___.',
          'Það er ___ viðkomu vegna þess að ___.',
          'Það er gert úr ___ sem er ___.',
          '___ nota það oftast ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er ávöxtur. Hann er sætur. Maður borðar hann í morgunmat.',
      },
      {
        level: 'A2',
        text: 'Þetta er grænmeti sem er grænt. Maður borðar það hrátt. Það er hollt.',
      },
      {
        level: 'B1',
        text: 'Þetta er ávöxtur sem bragðast sætt og súrt. Hann er oft borðaður sem millimál. Mér finnst hann mjög góður.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Fornafnið fer eftir kyni orðsins: ávöxtur → hann, mjólk → hún, kjöt → það, hrísgrjón → þau.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvers konar matur er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: ['ávöxtur', 'grænmeti', 'kjöt', 'kjúklingur', 'egg', 'hrísgrjón', 'drykkur'],
          },
          {
            level: 'A2',
            options: [
              'ávöxtur',
              'grænmeti',
              'kjöt',
              'kjúklingur',
              'lambakjöt',
              'svínakjöt',
              'fiskur',
              'egg',
              'mjólkurvara',
              'sælgæti',
              'brauð/korn',
              'hrísgrjón',
              'drykkur',
            ],
          },
          {
            level: 'B1',
            options: [
              'ávöxtur',
              'grænmeti',
              'kjöt',
              'kjúklingur',
              'lambakjöt',
              'svínakjöt',
              'fiskur',
              'egg',
              'mjólkurvara',
              'sælgæti',
              'brauð/korn',
              'hrísgrjón',
              'drykkur',
              'krydd',
              'sósa',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur það út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['rautt', 'grænt', 'gult', 'hvítt', 'brúnt', 'appelsínugult'],
          },
          {
            level: 'A2',
            options: [
              'rautt',
              'grænt',
              'gult',
              'hvítt',
              'brúnt',
              'appelsínugult',
              'stórt',
              'lítið',
            ],
          },
          {
            level: 'B1',
            options: [
              'rautt',
              'grænt',
              'gult',
              'hvítt',
              'brúnt',
              'appelsínugult',
              'stórt',
              'lítið',
              'kringlótt',
              'langt',
              'flatt',
            ],
          },
        ],
      },
      {
        question: 'Hvernig bragðast það?',
        icon: '👅',
        label: 'Bragð',
        answers: [
          {
            level: 'A1',
            options: ['sætt', 'salt', 'súrt', 'beiskt'],
          },
          {
            level: 'A2',
            options: ['sætt', 'salt', 'súrt', 'beiskt', 'kryddað', 'sterkt', 'milt', 'ferskt'],
          },
          {
            level: 'B1',
            options: [
              'sætt',
              'salt',
              'súrt',
              'beiskt',
              'kryddað',
              'sterkt',
              'milt',
              'ferskt',
              'bragðmikið',
              'bragðlaust',
              'mjög sætt',
              'náttúrulega sætt',
            ],
          },
        ],
      },
      {
        question: 'Hvernig er það viðkomu?',
        icon: '✋',
        label: 'Áferð',
        answers: [
          {
            level: 'A1',
            options: ['mjúkt', 'hart'],
          },
          {
            level: 'A2',
            options: ['mjúkt', 'hart', 'slétt', 'gróft', 'heitt', 'kalt', 'blautt', 'þurrt'],
          },
          {
            level: 'B1',
            options: [
              'mjúkt',
              'hart',
              'slétt',
              'gróft',
              'heitt',
              'kalt',
              'blautt',
              'þurrt',
              'loðið',
              'hált',
              'stinnt',
              'seigt',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lykt er af því?',
        icon: '👃',
        label: 'Lykt',
        answers: [
          {
            level: 'A1',
            options: ['góð', 'vond', 'engin'],
          },
          {
            level: 'A2',
            options: ['góð', 'vond', 'engin', 'fersk', 'sterk', 'mild'],
          },
          {
            level: 'B1',
            options: [
              'góð',
              'vond',
              'engin',
              'fersk',
              'sterk',
              'mild',
              'ilmandi',
              'stingandi',
              'sæt',
              'beisk',
            ],
          },
        ],
      },
      {
        question: 'Hvernig er það í laginu?',
        icon: '🔷',
        label: 'Lögun',
        answers: [
          {
            level: 'A1',
            options: ['kringlótt', 'ferkantað', 'ílangt', 'flatt'],
          },
          {
            level: 'A2',
            options: [
              'kringlótt',
              'ferkantað',
              'ílangt',
              'flatt',
              'kúlulaga',
              'oddhvasst',
              'bogið',
              'beint',
            ],
          },
          {
            level: 'B1',
            options: [
              'kringlótt',
              'ferkantað',
              'ílangt',
              'flatt',
              'kúlulaga',
              'oddhvasst',
              'bogið',
              'beint',
              'sporöskjulaga',
              'þríhyrningslaga',
              'sívalningslaga',
              'óreglulegt',
            ],
          },
        ],
      },
      {
        question: 'Til hvers er það notað?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['til að borða', 'til að drekka'],
          },
          {
            level: 'A2',
            options: ['til að borða', 'til að drekka', 'til að elda með', 'til að baka með'],
          },
          {
            level: 'B1',
            options: [
              'til að borða',
              'til að drekka',
              'til að elda með',
              'til að baka með',
              'til að næra sig',
              'til að njóta',
            ],
          },
        ],
      },
      {
        question: 'Hver notar þetta?',
        icon: '👤',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['allir', 'börn', 'fullorðnir'],
          },
          {
            level: 'A2',
            options: ['allir', 'börn', 'fullorðnir', 'kokkar', 'bakarar'],
          },
          {
            level: 'B1',
            options: ['allir', 'börn', 'fullorðnir', 'kokkar', 'bakarar'],
          },
        ],
      },
      {
        question: 'Hvar er hægt að finna þetta?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['heima', 'í búð', 'á veitingastað'],
          },
          {
            level: 'A2',
            options: ['heima', 'í búð', 'á veitingastað', 'í skólanum', 'úti'],
          },
          {
            level: 'B1',
            options: [
              'heima',
              'í búð',
              'á veitingastað',
              'í skólanum',
              'úti',
              'á markaði',
              'í garðinum',
            ],
          },
        ],
      },
      {
        question: 'Hvenær er það borðað eða drukkið?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: [
              'í morgunmat',
              'í hádegismat',
              'í kvöldmat',
              'sem millimál',
              'á veturna',
              'á sumrin',
              'um helgar',
            ],
          },
          {
            level: 'A2',
            options: [
              'í morgunmat',
              'í hádegismat',
              'í kvöldmat',
              'sem millimál',
              'á veturna',
              'á sumrin',
              'um helgar',
            ],
          },
          {
            level: 'B1',
            options: [
              'í morgunmat',
              'í hádegismat',
              'í kvöldmat',
              'sem millimál',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á hátíðum',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'words',
          words: 'Hvers konar matur er þetta?',
          options: ['ávöxtur', 'grænmeti', 'kjöt', 'kjúklingur', 'egg', 'hrísgrjón', 'drykkur'],
          plural: ['hrísgrjón'],
        },
        frames: [
          {
            frame: 'Þetta er ___.',
            agree: [
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              subject: true,
            },
          },
          {
            frame: 'Það er ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              words: 'Hvernig bragðast það?',
              options: ['sætt', 'salt', 'súrt', 'beiskt'],
              form: 'agree',
            },
          },
          {
            frame: 'Maður borðar það ___.',
            agree: [
              {
                word: 'það',
                role: 'ÞF',
              },
            ],
            blank: {
              words: 'Hvenær er það borðað eða drukkið?',
              options: [
                'í morgunmat',
                'í hádegismat',
                'í kvöldmat',
                'sem millimál',
                'á veturna',
                'á sumrin',
                'um helgar',
              ],
              form: 'as-is',
            },
            except: ['drykkur'],
          },
        ],
        lemmas: {
          sætt: 'sætur',
          egg: 'egg (hk)',
        },
      },
    ],
  },
  {
    id: 'farartaeki',
    name: 'Farartæki',
    icon: '🚗',
    description: 'Orðaforði um farartæki: á landi, sjó og í lofti',
    color: '#264653',
    subCategories: [
      {
        name: 'Tegund',
        options: [
          'bíll',
          'rúta',
          'strætó',
          'hjól/reiðhjól',
          'mótorhjól',
          'lest',
          'flugvél',
          'skip/bátur',
          'sleði',
          'hlaupahjól',
        ],
        startsAt: {
          sleði: 'A2',
          hlaupahjól: 'A2',
        },
      },
      {
        name: 'Hvar fer það?',
        options: ['á landi', 'á sjó/vatni', 'í lofti', 'á snjó'],
        startsAt: {
          'á snjó': 'A2',
        },
      },
      {
        name: 'Stærð',
        options: ['lítið', 'meðalstórt', 'stórt', 'risastórt'],
      },
      {
        name: 'Eiginleikar',
        options: ['hjól', 'ekki hjól', 'með vél', 'án vélar', 'hraðskreitt', 'hægfara'],
        startsAt: {
          'með vél': 'A2',
          'án vélar': 'A2',
          hraðskreitt: 'A2',
          hægfara: 'A2',
        },
      },
      {
        name: 'Hvenær',
        options: ['á veturna', 'á sumrin', 'allt árið', 'í sérstökum tilvikum'],
        startsAt: {
          'í sérstökum tilvikum': 'B1',
        },
      },
      {
        name: 'Fjöldi farþega',
        options: ['einn', 'fáir', 'margir'],
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: [
          'Þetta er ___.',
          'Það fer ___.',
          'Það er ___.',
          'Það heyrist ___ í því.',
          'Maður notar það ___.',
        ],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem fer ___.',
          'Það hefur ___ og er ___.',
          'Það er gert ___.',
          'Maður finnur það ___.',
          'Maður notar það ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Þetta farartæki er ___ sem er notað ___.',
          'Það getur flutt ___ og fer ___.',
          'Það er gert ___ sem er ___.',
          '___ nota það oftast ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er bíll. Hann fer á landi. Hann er stór.',
      },
      {
        level: 'A2',
        text: 'Þetta er skip sem fer á sjó. Það hefur ekki hjól og er stórt.',
      },
      {
        level: 'B1',
        text: 'Þetta farartæki er flugvél sem er notuð til að ferðast langar leiðir. Hún getur flutt marga og fer í lofti.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Fornafnið fer eftir kyni orðsins: bíll → hann, rúta → hún, skip → það.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvers konar farartæki er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: ['bíll', 'rúta', 'strætó', 'reiðhjól', 'flugvél', 'skip'],
          },
          {
            level: 'A2',
            options: [
              'bíll',
              'rúta',
              'strætó',
              'reiðhjól',
              'mótorhjól',
              'lest',
              'flugvél',
              'skip/bátur',
              'sleði',
            ],
          },
          {
            level: 'B1',
            options: [
              'bíll',
              'rúta',
              'strætó',
              'reiðhjól',
              'mótorhjól',
              'lest',
              'flugvél',
              'skip/bátur',
              'sleði',
              'hlaupahjól',
              'sportbíll',
              'þyrla',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur það út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['stórt', 'lítið', 'með hjólum', 'án hjóla'],
          },
          {
            level: 'A2',
            options: ['stórt', 'lítið', 'með hjólum', 'án hjóla', 'langt', 'stutt', 'hátt', 'lágt'],
          },
          {
            level: 'B1',
            options: [
              'stórt',
              'lítið',
              'með hjólum',
              'án hjóla',
              'langt',
              'stutt',
              'hátt',
              'lágt',
              'straumlínulaga',
              'ferkantað',
              'litríkt',
            ],
          },
        ],
      },
      {
        question: 'Hvaða hljóð gefur það frá sér?',
        icon: '🔊',
        label: 'Hljóð',
        answers: [
          {
            level: 'A1',
            options: ['hátt', 'lágt', 'ekkert'],
          },
          {
            level: 'A2',
            options: ['hátt', 'lágt', 'ekkert', 'suðar', 'drynur'],
          },
          {
            level: 'B1',
            options: ['hátt', 'lágt', 'ekkert', 'suðar', 'drynur', 'hvæsir'],
          },
        ],
      },
      {
        question: 'Úr hverju er það gert?',
        icon: '🧱',
        label: 'Efniviður',
        answers: [
          {
            level: 'A1',
            options: ['úr málmi', 'úr plasti', 'úr tré'],
          },
          {
            level: 'A2',
            options: ['úr málmi', 'úr plasti', 'úr tré', 'úr gleri'],
          },
          {
            level: 'B1',
            options: [
              'úr málmi',
              'úr plasti',
              'úr tré',
              'úr gleri',
              'úr endurunnu efni',
              'úr náttúrulegum efnum',
              'úr gerviefnum',
            ],
          },
        ],
      },
      {
        question: 'Til hvers er það notað?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['til að ferðast', 'til að flytja vörur', 'til að leika sér'],
          },
          {
            level: 'A2',
            options: ['til að ferðast', 'til að flytja vörur', 'til að leika sér', 'til að vinna'],
          },
          {
            level: 'B1',
            options: [
              'til að ferðast',
              'til að flytja vörur',
              'til að leika sér',
              'til að vinna',
              'til að keppa',
              'til að bjarga fólki',
            ],
          },
        ],
      },
      {
        question: 'Hver notar þetta?',
        icon: '👤',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['allir', 'börn', 'fullorðnir'],
          },
          {
            level: 'A2',
            options: ['allir', 'börn', 'fullorðnir', 'bílstjórar', 'flugmenn', 'sjómenn'],
          },
          {
            level: 'B1',
            options: [
              'allir',
              'börn',
              'fullorðnir',
              'bílstjórar',
              'flugmenn',
              'sjómenn',
              'ferðamenn',
              'iðnaðarmenn',
            ],
          },
        ],
      },
      {
        question: 'Hvar er hægt að nota/finna þetta?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['á götunni', 'á sjónum', 'í loftinu'],
          },
          {
            level: 'A2',
            options: ['á götunni', 'á sjónum', 'í loftinu', 'á þjóðveginum', 'á flugvellinum'],
          },
          {
            level: 'B1',
            options: [
              'á götunni',
              'á sjónum',
              'í loftinu',
              'á þjóðveginum',
              'á flugvellinum',
              'í höfninni',
              'á lestarstöðinni',
            ],
          },
        ],
      },
      {
        question: 'Hvenær er þetta notað?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'A2',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
              'í sérstökum tilvikum',
              'á hátíðum',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'words',
          words: 'Hvers konar farartæki er þetta?',
          options: ['bíll', 'rúta', 'strætó', 'reiðhjól', 'flugvél', 'skip'],
        },
        frames: [
          {
            frame: 'Þetta er ___.',
            agree: [
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              subject: true,
            },
          },
          {
            frame: 'Það fer ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Hvar fer það?',
              options: ['á landi', 'á sjó/vatni', 'í lofti'],
              form: 'as-is',
            },
          },
          {
            frame: 'Það er ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              words: 'Hvernig lítur það út?',
              options: ['stórt', 'lítið', 'með hjólum', 'án hjóla'],
              form: 'agree',
            },
          },
          {
            frame: 'Það heyrist ___ í því.',
            agree: [
              {
                word: 'því',
                role: 'ÞGF',
              },
            ],
            blank: {
              words: 'Hvaða hljóð gefur það frá sér?',
              options: ['hátt', 'lágt', 'ekkert'],
              form: 'as-is',
            },
          },
          {
            frame: 'Maður notar það ___.',
            agree: [
              {
                word: 'það',
                role: 'ÞF',
              },
            ],
            blank: {
              words: 'Til hvers er það notað?',
              options: ['til að ferðast', 'til að flytja vörur', 'til að leika sér'],
              form: 'as-is',
            },
          },
        ],
        lemmas: {
          strætó: 'strætó',
        },
      },
    ],
  },
  {
    id: 'manneskja',
    name: 'Manneskja',
    icon: '👤',
    description: 'Orðaforði um fólk: útlit, starf og athafnir',
    color: '#7B2CBF',
    subCategories: [
      {
        name: 'Staða',
        options: ['á lífi', 'látin/látinn', 'skálduð persóna'],
        startsAt: {
          'á lífi': 'A2',
          'látin/látinn': 'A2',
          'skálduð persóna': 'B1',
        },
      },
      {
        name: 'Frægð',
        options: ['fræg/frægur', 'ekki fræg/frægur'],
        startsAt: {
          'fræg/frægur': 'A2',
          'ekki fræg/frægur': 'A2',
        },
      },
      {
        name: 'Starf/hlutverk',
        options: [
          'leikari',
          'íþróttamaður',
          'söngvari',
          'stjórnmálamaður',
          'nemandi',
          'kennari',
          'læknir',
          'hjúkrunarfræðingur',
          'lögreglumaður',
          'kokkur',
          'bílstjóri',
          'listamaður',
        ],
        startsAt: {
          stjórnmálamaður: 'A2',
          hjúkrunarfræðingur: 'A2',
          listamaður: 'A2',
        },
      },
      {
        name: 'Aldur',
        options: ['barn', 'unglingur', 'fullorðin/fullorðinn', 'öldruð/aldraður'],
        startsAt: {
          'öldruð/aldraður': 'A2',
        },
      },
      {
        name: 'Útlit',
        options: [
          'há/hár',
          'lág/lágur',
          'ung/ungur',
          'gömul/gamall',
          'með sítt hár',
          'með stutt hár',
          'sköllótt/sköllóttur',
          'með gleraugu',
          'án gleraugna',
          'með skegg',
          'án skeggs',
        ],
        startsAt: {
          'sköllótt/sköllóttur': 'A2',
          'án gleraugna': 'A2',
          'með skegg': 'A2',
          'án skeggs': 'A2',
        },
      },
      {
        name: 'Athafnir',
        options: ['vinnur', 'lærir', 'syngur', 'spilar', 'ferðast', 'eldar', 'les', 'teiknar'],
        startsAt: {
          ferðast: 'A2',
        },
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: ['Þetta er ___.', 'Hún/Hann er ___.', 'Hún/Hann ___.'],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem er ___.',
          'Hún/Hann er ___ og ___.',
          'Hún/Hann vinnur sem ___.',
          'Hún/Hann er oft ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Ég held að þetta sé ___ vegna þess að ___.',
          'Þessi manneskja er ___ og er þekkt fyrir ___.',
          'Hún/Hann er oft ___ vegna þess að ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er kennari. Hún er ung. Hún les.',
      },
      {
        level: 'A2',
        text: 'Þetta er kona sem er há. Hún er ung og með gleraugu. Hún vinnur sem læknir.',
      },
      {
        level: 'B1',
        text: 'Ég held að þetta sé söngvari vegna þess að hún er fræg og syngur. Þessi manneskja er ung og er þekkt fyrir tónlist.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Um fólk er notað hún eða hann eftir manneskjunni sjálfri, ekki eftir kyni starfsheitisins: kennari getur verið hún eða hann.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvers konar manneskja er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: ['barn', 'fullorðin/fullorðinn', 'gömul/gamall'],
          },
          {
            level: 'A2',
            options: [
              'barn',
              'unglingur',
              'fullorðin/fullorðinn',
              'öldruð/aldraður',
              'fræg/frægur',
              'ekki fræg/frægur',
            ],
          },
          {
            level: 'B1',
            options: [
              'barn',
              'unglingur',
              'fullorðin/fullorðinn',
              'öldruð/aldraður',
              'fræg/frægur',
              'ekki fræg/frægur',
              'á lífi',
              'látin/látinn',
              'skálduð persóna',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur hún/hann út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['há/hár', 'lág/lágur', 'ung/ungur', 'gömul/gamall'],
          },
          {
            level: 'A2',
            options: [
              'há/hár',
              'lág/lágur',
              'ung/ungur',
              'gömul/gamall',
              'með sítt hár',
              'með stutt hár',
              'með gleraugu',
            ],
          },
          {
            level: 'B1',
            options: [
              'há/hár',
              'lág/lágur',
              'ung/ungur',
              'gömul/gamall',
              'með sítt hár',
              'með stutt hár',
              'sköllótt/sköllóttur',
              'með gleraugu',
              'með skegg',
              'án skeggs',
            ],
          },
        ],
      },
      {
        question: 'Hvað gerir hún/hann?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['vinnur', 'lærir', 'leikur sér', 'kennir', 'eldar', 'syngur'],
          },
          {
            level: 'A2',
            options: [
              'vinnur',
              'lærir',
              'leikur sér',
              'kennir',
              'eldar',
              'syngur',
              'læknar fólk',
              'keppir',
            ],
          },
          {
            level: 'B1',
            options: [
              'vinnur',
              'lærir',
              'leikur sér',
              'kennir',
              'eldar',
              'syngur',
              'læknar fólk',
              'keppir',
              'stjórnar',
              'skapar list',
            ],
          },
        ],
      },
      {
        question: 'Hvar er hún/hann?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['heima', 'í vinnunni', 'í skólanum'],
          },
          {
            level: 'A2',
            options: ['heima', 'í vinnunni', 'í skólanum', 'á sjúkrahúsi', 'á leikvelli'],
          },
          {
            level: 'B1',
            options: [
              'heima',
              'í vinnunni',
              'í skólanum',
              'á sjúkrahúsi',
              'á leikvelli',
              'á sviði',
              'í sjónvarpi',
              'á ferðalagi',
            ],
          },
        ],
      },
      {
        question: 'Hvenær er hún/hann þar?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'A2',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
              'í sérstökum tilvikum',
              'á hátíðum',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'person',
        },
        frames: [
          {
            frame: 'Þetta er ___.',
            agree: [],
            blank: {
              words: 'Starf/hlutverk',
              options: [
                'leikari',
                'íþróttamaður',
                'söngvari',
                'nemandi',
                'kennari',
                'læknir',
                'lögreglumaður',
                'kokkur',
                'bílstjóri',
              ],
              form: 'as-is',
            },
          },
          {
            frame: 'Hún/Hann er ___.',
            agree: [
              {
                word: 'Hún/Hann',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Hvernig lítur hún/hann út?',
              options: ['há/hár', 'lág/lágur', 'ung/ungur', 'gömul/gamall'],
              form: 'agree',
            },
          },
          {
            frame: 'Hún/Hann ___.',
            agree: [
              {
                word: 'Hún/Hann',
                role: 'NF',
              },
            ],
            blank: {
              words: 'Hvað gerir hún/hann?',
              options: ['vinnur', 'lærir', 'leikur sér', 'kennir', 'eldar', 'syngur'],
              form: 'as-is',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'stadir',
    name: 'Staðir og byggingar',
    icon: '🏠',
    description: 'Orðaforði um staði: tegundir bygginga og hvað maður gerir þar',
    color: '#C1121F',
    subCategories: [
      {
        name: 'Tegund',
        options: [
          'hús',
          'íbúð',
          'skóli',
          'sjúkrahús',
          'heilsugæsla',
          'búð/verslun',
          'veitingastaður',
          'safn',
          'kirkja',
          'moska',
          'sundlaug',
          'leikvöllur',
        ],
        startsAt: {
          sjúkrahús: 'A2',
          heilsugæsla: 'A2',
          safn: 'A2',
          kirkja: 'A2',
          moska: 'A2',
        },
      },
      {
        name: 'Staðsetning',
        options: [
          'í bænum/borginni',
          'í úthverfi',
          'úti á landi/í sveitinni',
          'við sjóinn',
          'í fjöllunum',
        ],
        startsAt: {
          'í úthverfi': 'A2',
          'í fjöllunum': 'A2',
        },
      },
      {
        name: 'Stærð',
        options: ['lítill/lítil/lítið', 'meðalstór/meðalstórt', 'stór/stórt'],
      },
      {
        name: 'Hvað gerir maður þar?',
        options: ['borðar', 'verslar', 'syndir', 'lærir', 'vinnur', 'sefur', 'leikur sér'],
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: ['Þetta er ___.', 'Maður ___ þar.', 'Það er ___.'],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem er ___.',
          'Maður fer þangað ___.',
          'Það er byggt ___.',
          'Maður finnur það ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Þetta er ___ sem er ___.',
          'Fólk fer þangað ___ og ___.',
          'Mér finnst þetta ___ vegna þess að ___.',
          'Það er byggt ___ sem er ___.',
          '___ fara þangað oftast ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er skóli. Maður lærir þar.',
      },
      {
        level: 'A2',
        text: 'Þetta er sundlaug sem er í bænum. Maður fer þangað til að synda.',
      },
      {
        level: 'B1',
        text: 'Þetta er safn sem er í borginni. Fólk fer þangað til að læra og skoða list.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Fornafnið fer eftir kyni orðsins: skóli → hann, búð → hún, hús → það.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvers konar staður er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: ['hús', 'skóli', 'búð', 'sundlaug'],
          },
          {
            level: 'A2',
            options: [
              'hús',
              'íbúð',
              'skóli',
              'sjúkrahús',
              'heilsugæsla',
              'búð/verslun',
              'veitingastaður',
              'safn',
              'kirkja',
              'moska',
              'sundlaug',
              'leikvöllur',
            ],
          },
          {
            level: 'B1',
            options: [
              'hús',
              'íbúð',
              'skóli',
              'sjúkrahús',
              'heilsugæsla',
              'búð/verslun',
              'veitingastaður',
              'safn',
              'kirkja',
              'moska',
              'sundlaug',
              'leikvöllur',
              'bókasafn',
              'íþróttahús',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur þetta út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['stórt', 'lítið', 'hátt', 'lágt'],
          },
          {
            level: 'A2',
            options: ['stórt', 'lítið', 'hátt', 'lágt', 'gamalt', 'nýtt', 'fallegt', 'ljótt'],
          },
          {
            level: 'B1',
            options: [
              'stórt',
              'lítið',
              'hátt',
              'lágt',
              'gamalt',
              'nýtt',
              'fallegt',
              'ljótt',
              'nútímalegt',
              'sögulegt',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lykt er þar?',
        icon: '👃',
        label: 'Lykt',
        answers: [
          {
            level: 'A1',
            options: ['góð', 'vond', 'engin'],
          },
          {
            level: 'A2',
            options: ['góð', 'vond', 'engin', 'fersk', 'sterk', 'mild'],
          },
          {
            level: 'B1',
            options: [
              'góð',
              'vond',
              'engin',
              'fersk',
              'sterk',
              'mild',
              'ilmandi',
              'stingandi',
              'sæt',
              'beisk',
            ],
          },
        ],
      },
      {
        question: 'Úr hverju er það byggt?',
        icon: '🧱',
        label: 'Efniviður',
        answers: [
          {
            level: 'A1',
            options: ['úr tré', 'úr steini', 'úr málmi'],
          },
          {
            level: 'A2',
            options: ['úr tré', 'úr steini', 'úr málmi', 'úr gleri', 'úr plasti'],
          },
          {
            level: 'B1',
            options: [
              'úr tré',
              'úr steini',
              'úr málmi',
              'úr gleri',
              'úr plasti',
              'úr endurunnu efni',
              'úr náttúrulegum efnum',
              'úr gerviefnum',
            ],
          },
        ],
      },
      {
        question: 'Hvað gerir maður þar?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['býr', 'sefur', 'lærir', 'verslar', 'syndir', 'borðar', 'leikur sér'],
          },
          {
            level: 'A2',
            options: [
              'býr',
              'sefur',
              'lærir',
              'verslar',
              'syndir',
              'borðar',
              'leikur sér',
              'vinnur',
              'hvílir sig',
            ],
          },
          {
            level: 'B1',
            options: [
              'býr',
              'sefur',
              'lærir',
              'verslar',
              'syndir',
              'borðar',
              'leikur sér',
              'vinnur',
              'hvílir sig',
              'stundar íþróttir',
              'skemmtir sér',
            ],
          },
        ],
      },
      {
        question: 'Hverjir fara þangað?',
        icon: '👤',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['allir', 'börn', 'fullorðnir'],
          },
          {
            level: 'A2',
            options: ['allir', 'börn', 'fullorðnir', 'nemendur', 'kennarar', 'læknar'],
          },
          {
            level: 'B1',
            options: [
              'allir',
              'börn',
              'fullorðnir',
              'nemendur',
              'kennarar',
              'læknar',
              'listamenn',
              'ferðamenn',
              'iðnaðarmenn',
            ],
          },
        ],
      },
      {
        question: 'Hvar er þetta?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['í bænum', 'úti á landi', 'við sjóinn'],
          },
          {
            level: 'A2',
            options: ['í bænum', 'úti á landi', 'við sjóinn', 'í úthverfi', 'í fjöllunum'],
          },
          {
            level: 'B1',
            options: [
              'í bænum',
              'úti á landi',
              'við sjóinn',
              'í úthverfi',
              'í fjöllunum',
              'í miðborginni',
              'á hálendinu',
            ],
          },
        ],
      },
      {
        question: 'Hvenær fer fólk þangað?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'A2',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
              'í sérstökum tilvikum',
              'á hátíðum',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'words',
          words: 'Hvers konar staður er þetta?',
          options: ['hús', 'skóli', 'búð', 'sundlaug'],
        },
        frames: [
          {
            frame: 'Þetta er ___.',
            agree: [
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              subject: true,
            },
          },
          {
            frame: 'Maður ___ þar.',
            agree: [],
            blank: {
              words: 'Hvað gerir maður þar?',
              options: ['býr', 'sefur', 'lærir', 'verslar', 'syndir', 'borðar', 'leikur sér'],
              form: 'as-is',
            },
          },
          {
            frame: 'Það er ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              words: 'Hvernig lítur þetta út?',
              options: ['stórt', 'lítið', 'hátt', 'lágt'],
              form: 'agree',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'klaednadur',
    name: 'Föt og klæðnaður',
    icon: '👕',
    description: 'Orðaforði um föt: tegundir, litir, efni og hvenær þau eru notuð',
    color: '#A6500C',
    subCategories: [
      {
        name: 'Tegund',
        options: [
          'bolur/stuttermabolur',
          'peysa',
          'skyrta',
          'buxur',
          'pils',
          'kjóll',
          'jakki',
          'úlpa',
          'sokkar',
          'skór',
          'húfa',
          'slæða',
          'hanskar',
          'trefill',
        ],
        startsAt: {
          hanskar: 'A2',
          trefill: 'A2',
        },
      },
      {
        name: 'Litur',
        options: [
          'rauður/rauð/rautt',
          'blár/blá/blátt',
          'grænn/græn/grænt',
          'gulur/gul/gult',
          'svartur/svört/svart',
          'hvítur/hvít/hvítt',
          'bleikur/bleik/bleikt',
          'brúnn/brún/brúnt',
        ],
      },
      {
        name: 'Litur í fleirtölu',
        options: [
          'rauðir/rauðar',
          'bláir/bláar',
          'grænir/grænar',
          'gulir/gular',
          'svartir/svartar',
          'hvítir/hvítar',
          'bleikir/bleikar',
          'brúnir/brúnar',
        ],
      },
      {
        name: 'Efni',
        options: ['úr ull', 'úr bómull', 'úr leðri', 'úr plasti'],
      },
      {
        name: 'Hvenær',
        options: ['á veturna', 'á sumrin', 'allt árið', 'þegar rignir', 'við sérstök tilefni'],
        startsAt: {
          'við sérstök tilefni': 'A2',
        },
      },
      {
        name: 'Á hvaða líkamshluta',
        options: [
          'á höfðinu',
          'á efri hluta líkamans',
          'á neðri hluta líkamans',
          'á fótunum',
          'á höndunum',
        ],
        startsAt: {
          'á efri hluta líkamans': 'A2',
          'á neðri hluta líkamans': 'A2',
        },
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: ['Þetta er ___.', 'Það er ___.', 'Maður notar það ___.'],
      },
      {
        level: 'A2',
        frames: [
          'Þetta er ___ sem er ___.',
          'Maður klæðist því ___.',
          'Það er ___ viðkomu.',
          'Það er gert ___.',
          'Maður finnur það ___.',
          'Maður notar það ___.',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Þetta er ___ sem er ___. Maður notar það ___.',
          'Það er ___ og hentar vel ___.',
          'Það er ___ viðkomu vegna þess að ___.',
          'Það er gert ___ sem er ___.',
          '___ nota það oftast ___.',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er úlpa. Hún er blá.',
      },
      {
        level: 'A2',
        text: 'Þetta er peysa sem er rauð. Maður klæðist henni á veturna.',
      },
      {
        level: 'B1',
        text: 'Þetta er jakki sem er úr leðri. Maður notar hann á veturna. Hann er svartur og hentar vel í kulda.',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á orð af spjaldinu og myndar einfaldar setningar. Hjálpið nemandanum að velja rétt orð og segja heila setningu. Fornafnið fer eftir kyni orðsins: jakki → hann, úlpa → hún, pils → það. Orð í fleirtölu: sokkar → þeir, buxur → þær.',
      },
      {
        level: 'A2',
        text: 'Nemandi tengir saman tvær eða þrjár setningar. Hvetjið nemandann til að nota mismunandi orð úr undirflokkunum.',
      },
      {
        level: 'B1',
        text: 'Nemandi notar setningaramma sem grunn en bætir við eigin hugmyndum. Hvetjið til samanburðar og rökstuðnings.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvaða flík er þetta?',
        icon: '📚',
        label: 'Flokkar',
        answers: [
          {
            level: 'A1',
            options: [
              'bolur',
              'peysa',
              'skyrta',
              'buxur',
              'pils',
              'kjóll',
              'jakki',
              'úlpa',
              'sokkar',
              'skór',
              'húfa',
              'slæða',
            ],
          },
          {
            level: 'A2',
            options: [
              'bolur',
              'peysa',
              'skyrta',
              'buxur',
              'pils',
              'kjóll',
              'jakki',
              'úlpa',
              'sokkar',
              'skór',
              'húfa',
              'slæða',
            ],
          },
          {
            level: 'B1',
            options: [
              'bolur',
              'peysa',
              'skyrta',
              'buxur',
              'pils',
              'kjóll',
              'jakki',
              'úlpa',
              'sokkar',
              'skór',
              'húfa',
              'slæða',
              'hanskar',
              'trefill',
            ],
          },
        ],
      },
      {
        question: 'Hvernig lítur það út?',
        icon: '👁️',
        label: 'Útlit',
        answers: [
          {
            level: 'A1',
            options: ['rautt', 'blátt', 'grænt', 'svart', 'hvítt', 'gult', 'bleikt', 'brúnt'],
          },
          {
            level: 'A2',
            options: [
              'rautt',
              'blátt',
              'grænt',
              'svart',
              'hvítt',
              'gult',
              'bleikt',
              'brúnt',
              'stórt',
              'lítið',
            ],
          },
          {
            level: 'B1',
            options: [
              'rautt',
              'blátt',
              'grænt',
              'svart',
              'hvítt',
              'gult',
              'bleikt',
              'brúnt',
              'stórt',
              'lítið',
              'með mynstri',
              'einlitt',
            ],
          },
        ],
      },
      {
        question: 'Hvernig er það viðkomu?',
        icon: '✋',
        label: 'Áferð',
        answers: [
          {
            level: 'A1',
            options: ['mjúkt', 'hart'],
          },
          {
            level: 'A2',
            options: ['mjúkt', 'hart', 'slétt', 'gróft', 'hlýtt', 'kalt', 'blautt', 'þurrt'],
          },
          {
            level: 'B1',
            options: [
              'mjúkt',
              'hart',
              'slétt',
              'gróft',
              'hlýtt',
              'kalt',
              'blautt',
              'þurrt',
              'loðið',
              'hált',
              'stinnt',
              'teygjanlegt',
            ],
          },
        ],
      },
      {
        question: 'Úr hverju er það gert?',
        icon: '🧱',
        label: 'Efniviður',
        answers: [
          {
            level: 'A1',
            options: ['úr ull', 'úr bómull', 'úr leðri', 'úr plasti'],
          },
          {
            level: 'A2',
            options: ['úr ull', 'úr bómull', 'úr leðri', 'úr plasti'],
          },
          {
            level: 'B1',
            options: [
              'úr ull',
              'úr bómull',
              'úr leðri',
              'úr plasti',
              'úr endurunnu efni',
              'úr náttúrulegum efnum',
              'úr gerviefnum',
            ],
          },
        ],
      },
      {
        question: 'Til hvers er það notað?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['til að hlýja sér', 'til að verja sig', 'til að líta vel út'],
          },
          {
            level: 'A2',
            options: [
              'til að hlýja sér',
              'til að verja sig',
              'til að líta vel út',
              'til að stunda íþróttir',
            ],
          },
          {
            level: 'B1',
            options: [
              'til að hlýja sér',
              'til að verja sig',
              'til að líta vel út',
              'til að stunda íþróttir',
              'til að vinna',
              'til að líða vel',
            ],
          },
        ],
      },
      {
        question: 'Hver notar þetta?',
        icon: '👤',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['allir', 'börn', 'fullorðnir'],
          },
          {
            level: 'A2',
            options: ['allir', 'börn', 'fullorðnir', 'nemendur', 'íþróttamenn'],
          },
          {
            level: 'B1',
            options: [
              'allir',
              'börn',
              'fullorðnir',
              'nemendur',
              'íþróttamenn',
              'ferðamenn',
              'iðnaðarmenn',
            ],
          },
        ],
      },
      {
        question: 'Hvar er hægt að nota þetta?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['inni', 'úti', 'í skólanum'],
          },
          {
            level: 'A2',
            options: ['inni', 'úti', 'í skólanum', 'í vinnunni', 'í íþróttum'],
          },
          {
            level: 'B1',
            options: [
              'inni',
              'úti',
              'í skólanum',
              'í vinnunni',
              'í íþróttum',
              'á hátíð',
              'á ferðalagi',
            ],
          },
        ],
      },
      {
        question: 'Hvenær er þetta notað?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'A2',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
            ],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'á daginn',
              'á kvöldin',
              'alltaf',
              'á veturna',
              'á sumrin',
              'um helgar',
              'á virkum dögum',
              'við sérstök tilefni',
              'á hátíðum',
              'daglega',
              'sjaldan',
              'oft',
            ],
          },
        ],
      },
    ],
    builder: [
      {
        level: 'A1',
        confirmed: false,
        subject: {
          kind: 'words',
          words: 'Hvaða flík er þetta?',
          options: [
            'bolur',
            'peysa',
            'skyrta',
            'buxur',
            'pils',
            'kjóll',
            'jakki',
            'úlpa',
            'sokkar',
            'skór',
            'húfa',
            'slæða',
          ],
          plural: ['skór'],
        },
        frames: [
          {
            frame: 'Þetta er ___.',
            agree: [
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              subject: true,
            },
          },
          {
            frame: 'Það er ___.',
            agree: [
              {
                word: 'Það',
                role: 'NF',
              },
              {
                word: 'er',
                role: 'sögn',
              },
            ],
            blank: {
              words: 'Hvernig lítur það út?',
              options: ['rautt', 'blátt', 'grænt', 'svart', 'hvítt', 'gult', 'bleikt', 'brúnt'],
              form: 'agree',
            },
          },
          {
            frame: 'Maður notar það ___.',
            agree: [
              {
                word: 'það',
                role: 'ÞF',
              },
            ],
            blank: {
              words: 'Hvar er hægt að nota þetta?',
              options: ['inni', 'úti', 'í skólanum'],
              form: 'as-is',
            },
          },
        ],
        lemmas: {
          bleikt: 'bleikur',
          húfa: 'húfa',
        },
      },
    ],
  },
  {
    id: 'skolinn',
    name: 'Skólinn',
    icon: '🏫',
    description: 'Orðaforði um skólann: hluti, staði, fög og fyrirmæli',
    color: '#1D4ED8',
    draft: true,
    subCategories: [
      {
        name: 'Hlutir',
        options: [
          'bók',
          'penni',
          'blýantur',
          'tölva',
          'stílabók',
          'strokleður',
          'reglustika',
          'reiknivél',
          'taska',
        ],
        startsAt: {
          stílabók: 'A2',
          strokleður: 'A2',
          reglustika: 'A2',
          reiknivél: 'A2',
        },
      },
      {
        name: 'Staðir',
        options: ['skólastofa', 'bókasafn', 'matsalur', 'íþróttasalur', 'gangur', 'skrifstofa'],
        startsAt: {
          matsalur: 'A2',
          gangur: 'A2',
          skrifstofa: 'A2',
        },
      },
      {
        name: 'Fólk',
        options: ['kennari', 'nemandi', 'túlkur', 'skólameistari', 'námsráðgjafi', 'bekkjarfélagi'],
        startsAt: {
          skólameistari: 'A2',
          námsráðgjafi: 'A2',
          bekkjarfélagi: 'A2',
        },
      },
      {
        name: 'Fög',
        options: ['íslenska', 'stærðfræði', 'enska', 'saga', 'náttúrufræði', 'íþróttir'],
        startsAt: {
          saga: 'A2',
          náttúrufræði: 'A2',
        },
      },
      {
        name: 'Fyrirmæli',
        options: [
          'lestu',
          'skrifaðu',
          'hlustaðu',
          'svaraðu',
          'merktu við',
          'lýstu',
          'berðu saman',
          'útskýrðu',
        ],
        startsAt: {
          'merktu við': 'A2',
          lýstu: 'A2',
          'berðu saman': 'A2',
          útskýrðu: 'A2',
        },
      },
    ],
    sentenceFrames: [
      {
        level: 'A1',
        frames: [
          'Þetta er ___.',
          'Ég er ___.',
          'Við ___ í tímanum.',
          'Kennarinn segir: ___!',
          'Ég skil ekki.',
        ],
      },
      {
        level: 'A2',
        frames: [
          'Í ___ lærum við að ___.',
          'Ég þarf ___ til að ___.',
          'Kennarinn biður okkur að ___.',
          'Ég skil ekki ___. Getur þú hjálpað mér?',
        ],
      },
      {
        level: 'B1',
        frames: [
          'Í dag lærðum við um ___.',
          '___ skiptir máli vegna þess að ___.',
          'Ég er sammála/ósammála af því að ___.',
          'Hvað finnst þér um ___?',
        ],
      },
    ],
    examples: [
      {
        level: 'A1',
        text: 'Þetta er bók. Ég er í skólastofunni. Við lesum í tímanum.',
      },
      {
        level: 'A2',
        text: 'Í stærðfræði lærum við að reikna. Ég þarf reiknivél til að reikna. Kennarinn biður okkur að svara.',
      },
      {
        level: 'B1',
        text: 'Í dag lærðum við um breytingar á loftslagi. Þær skipta máli vegna þess að þær hafa áhrif á alla. Hvað finnst þér um það?',
      },
    ],
    teacherNotes: [
      {
        level: 'A1',
        text: 'Nemandi bendir á hluti og staði í skólanum og nefnir þá. Æfið fyrirmælin í verki, til dæmis með því að biðja nemandann að lesa eða skrifa.',
      },
      {
        level: 'A2',
        text: 'Nemandi segir hvað gert er í hverju fagi og skilur algeng fyrirmæli. Hvetjið nemandann til að biðja um hjálp með setningunni „Ég skil ekki …“.',
      },
      {
        level: 'B1',
        text: 'Rammarnir fylgja fjórum leiðum til að nota tungumálið í námi: að segja frá, útskýra, rökstyðja og ræða. Námsorðin eru úr orðalistanum LÍNO-2 og eru notuð í öllum fögum.',
      },
    ],
    guidingQuestions: [
      {
        question: 'Hvað er í skólatöskunni?',
        icon: '🎒',
        label: 'Hlutir',
        answers: [
          {
            level: 'A1',
            options: ['bók', 'penni', 'blýantur', 'tölva'],
          },
          {
            level: 'A2',
            options: [
              'bók',
              'penni',
              'blýantur',
              'tölva',
              'stílabók',
              'strokleður',
              'reglustika',
              'reiknivél',
            ],
          },
          {
            level: 'B1',
            options: [
              'bók',
              'penni',
              'blýantur',
              'tölva',
              'stílabók',
              'strokleður',
              'reglustika',
              'reiknivél',
              'kennslubók',
              'verkefnablað',
            ],
          },
        ],
      },
      {
        question: 'Hvaða fag er þetta?',
        icon: '📚',
        label: 'Fög',
        answers: [
          {
            level: 'A1',
            options: ['íslenska', 'stærðfræði', 'enska', 'íþróttir'],
          },
          {
            level: 'A2',
            options: [
              'íslenska',
              'stærðfræði',
              'enska',
              'íþróttir',
              'saga',
              'náttúrufræði',
              'listir',
              'danska',
            ],
          },
          {
            level: 'B1',
            options: [
              'íslenska',
              'stærðfræði',
              'enska',
              'íþróttir',
              'saga',
              'náttúrufræði',
              'listir',
              'danska',
              'félagsfræði',
              'efnafræði',
            ],
          },
        ],
      },
      {
        question: 'Hvað á ég að gera?',
        icon: '✏️',
        label: 'Fyrirmæli',
        answers: [
          {
            level: 'A1',
            options: ['lestu', 'skrifaðu', 'hlustaðu', 'svaraðu'],
          },
          {
            level: 'A2',
            options: [
              'lestu',
              'skrifaðu',
              'hlustaðu',
              'svaraðu',
              'merktu við',
              'lýstu',
              'berðu saman',
              'útskýrðu',
            ],
          },
          {
            level: 'B1',
            options: [
              'lestu',
              'skrifaðu',
              'hlustaðu',
              'svaraðu',
              'merktu við',
              'lýstu',
              'berðu saman',
              'útskýrðu',
              'rökstyddu',
              'dragðu saman',
              'greindu',
            ],
          },
        ],
      },
      {
        question: 'Hvaða námsorð notum við?',
        icon: '🔤',
        label: 'Námsorð',
        answers: [
          {
            level: 'B1',
            options: [
              'hluti',
              'áhrif',
              'breyting',
              'mikilvægur',
              'einstaklingur',
              'starf',
              'auka',
              'meðferð',
              'heimild',
              'greina',
              'tengja',
              'hugmynd',
            ],
          },
        ],
      },
      {
        question: 'Hvað gerum við í tímanum?',
        icon: '🎯',
        context: {
          kind: 'notagildi',
          color: '#1D4ED8',
        },
        answers: [
          {
            level: 'A1',
            options: ['lesum', 'skrifum', 'hlustum', 'tölum', 'reiknum'],
          },
          {
            level: 'A2',
            options: [
              'lesum',
              'skrifum',
              'hlustum',
              'tölum',
              'reiknum',
              'svörum',
              'spyrjum',
              'vinnum saman',
            ],
          },
          {
            level: 'B1',
            options: [
              'lesum',
              'skrifum',
              'hlustum',
              'tölum',
              'reiknum',
              'svörum',
              'spyrjum',
              'vinnum saman',
              'ræðum saman',
              'kynnum verkefni',
            ],
          },
        ],
      },
      {
        question: 'Hver hjálpar?',
        icon: '👥',
        context: {
          kind: 'hver',
          color: '#C2410C',
        },
        answers: [
          {
            level: 'A1',
            options: ['kennari', 'nemandi', 'vinur', 'túlkur'],
          },
          {
            level: 'A2',
            options: [
              'kennari',
              'nemandi',
              'vinur',
              'túlkur',
              'skólameistari',
              'námsráðgjafi',
              'bekkjarfélagi',
            ],
          },
          {
            level: 'B1',
            options: [
              'kennari',
              'nemandi',
              'vinur',
              'túlkur',
              'skólameistari',
              'námsráðgjafi',
              'bekkjarfélagi',
              'umsjónarkennari',
            ],
          },
        ],
      },
      {
        question: 'Hvar í skólanum?',
        icon: '📍',
        context: {
          kind: 'hvar',
          color: '#B91C1C',
        },
        answers: [
          {
            level: 'A1',
            options: ['í skólastofunni', 'á bókasafninu', 'í íþróttasalnum'],
          },
          {
            level: 'A2',
            options: [
              'í skólastofunni',
              'á bókasafninu',
              'í íþróttasalnum',
              'í matsalnum',
              'á ganginum',
              'á skrifstofunni',
            ],
          },
          {
            level: 'B1',
            options: [
              'í skólastofunni',
              'á bókasafninu',
              'í íþróttasalnum',
              'í matsalnum',
              'á ganginum',
              'á skrifstofunni',
              'hjá námsráðgjafa',
            ],
          },
        ],
      },
      {
        question: 'Hvenær?',
        icon: '🕐',
        context: {
          kind: 'hvenaer',
          color: '#107837',
        },
        answers: [
          {
            level: 'A1',
            options: ['á morgnana', 'í frímínútum', 'eftir skóla'],
          },
          {
            level: 'A2',
            options: [
              'á morgnana',
              'í frímínútum',
              'eftir skóla',
              'í hádeginu',
              'á mánudögum',
              'í prófinu',
            ],
          },
          {
            level: 'B1',
            options: [
              'á morgnana',
              'í frímínútum',
              'eftir skóla',
              'í hádeginu',
              'á mánudögum',
              'í prófinu',
              'fyrir próf',
              'í lok annar',
            ],
          },
        ],
      },
    ],
  },
];

export const categoryIds: string[] = categories.map((c) => c.id);

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
