// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/islenskubraut/
// Regenerate: pnpm islenskubraut:build
//
// Edit the YAML, not this file. A test fails if this file drifts from it.

import { Category } from '../types';

export const manneskja: Category = {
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
};
