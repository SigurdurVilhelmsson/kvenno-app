import type { AskAminoItem, ClassItem } from './amino';
import { ALA, GLN, GLY, LYS, PHE, SER, THR, VAL } from './aminos';
import type { AskChargeItem, PhItem } from './hledsla';
import { massItem, type MassItem, type ReadItem } from './peptid';
import type { AskFoldItem, PairItem } from './umbrot';

export const AEFING_TITLE = 'Frá amínósýru til próteins';

export type MixedItem =
  ClassItem | AskAminoItem | PhItem | AskChargeItem | ReadItem | MassItem | PairItem | AskFoldItem;

export const MIXED_ITEMS: readonly MixedItem[] = [
  {
    kind: 'class',
    id: 'glutamin',
    amino: GLN,
    why: 'Þetta er glútamín. Það er með amíð, CONH₂, í hliðarkeðjunni og er því skautað en óhlaðið. Glútamínsýra er með COO⁻ á sama stað og er súr.',
  },
  {
    kind: 'form',
    id: 'fenylalanin-6',
    amino: PHE,
    pH: 6,
    why: 'pH er yfir pKₐ karboxýlhópsins en undir pKₐ amínhópsins. Karboxýlhópurinn hefur því misst H⁺ en amínhópurinn heldur sínu H⁺. Heildarhleðslan er 0.',
  },
  {
    kind: 'read',
    id: 'lesa-ofugt',
    peptide: [THR, LYS, ALA],
    turned: true,
    offered: [
      [ALA, THR, SER],
      [LYS, GLN, VAL],
      [ALA, THR, SER],
    ],
    why: 'NH₃⁺ er til hægri á teikningunni, svo að lesið er frá hægri til vinstri: Thr–Lys–Ala.',
  },
  {
    kind: 'pair',
    id: 'vetnistengi',
    pair: [GLN, THR],
    answer: 'vetni',
    why: 'Báðar hliðarkeðjurnar eru skautaðar og óhlaðnar. H á O í þreóníni myndar vetnistengi við O í C=O í glútamíni.',
  },
  massItem(
    [GLY, ALA, VAL],
    'Peptíðtengin eru tvö og tvær vatnssameindir losna: 75 + 89 + 117 − 36 = 245.'
  ),
  {
    kind: 'choice',
    id: 'lysosym',
    choice: {
      id: 'lysosym',
      prompt:
        'Lýsósým er prótein í tárum og munnvatni og hefur pI um {11}. Hvert fer það í rafdrætti við {pH 7}?',
      hint: 'Er pH hærra eða lægra en pI? Hvaða hleðslu ber próteinið þá?',
      options: [
        {
          id: 'minus',
          text: 'Að neikvæða raftroðinu',
          why: 'pH er lægra en pI, svo að próteinið ber plús og fer að neikvæða raftroðinu. Margar basískar hliðarkeðjur eru í próteini með svo hátt pI.',
          correct: true,
        },
        {
          id: 'plus',
          text: 'Að jákvæða raftroðinu',
          why: 'Þangað fer sameind sem ber mínus. Hvaða hleðslu ber prótein þegar pH er lægra en pI?',
        },
        {
          id: 'kyrrt',
          text: 'Það hreyfist ekki',
          why: 'Prótein stendur kyrrt þegar pH er jafnt og pI. Er það svo hér?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'gormur',
    choice: {
      id: 'gormur',
      prompt: 'Hvaða hópar mynda vetnistengin sem halda α-gormi saman?',
      hint: 'Allar amínósýrur, nema prólín, geta verið í gorminum, sama hver hliðarkeðjan er.',
      options: [
        {
          id: 'stofn',
          text: 'C=O og N–H í stofninum',
          why: 'O í C=O tengist H á N í amínósýru fjórum sætum síðar í keðjunni. Hliðarkeðjurnar standa út úr gorminum.',
          correct: true,
        },
        {
          id: 'hlidar',
          text: 'OH og NH₂ í hliðarkeðjunum',
          why: 'Slík vetnistengi eru til, en þau halda þriðja stigs byggingu saman. Hvað er sameiginlegt öllum amínósýrum?',
        },
        {
          id: 'endar',
          text: 'NH₃⁺ og COO⁻ á endunum',
          why: 'Endarnir eru aðeins tveir á langri keðju. Hvað er við hverja amínósýru í keðjunni?',
        },
      ],
    },
  },
  {
    kind: 'choice',
    id: 'hrisgrjon',
    choice: {
      id: 'hrisgrjon',
      prompt:
        'Níu amínósýrur þurfa að koma úr fæðunni. Lítið er af lýsíni í hrísgrjónum og lítið af metíóníni í baunum. Hvers vegna er gott að borða hvort tveggja?',
      hint: 'Hvað vantar í hvora fæðutegund um sig?',
      options: [
        {
          id: 'baeta',
          text: 'Hvor fæðan bætir upp það sem lítið er af í hinni',
          why: 'Hrísgrjón gefa nóg af metíóníni og baunir nóg af lýsíni. Þannig fær líkaminn allar lífsnauðsynlegu amínósýrurnar án kjöts, fisks, eggja eða mjólkur.',
          correct: true,
        },
        {
          id: 'breyta',
          text: 'Líkaminn breytir metíóníni í lýsín',
          why: 'Báðar amínósýrurnar eru lífsnauðsynlegar. Það merkir að líkaminn getur ekki búið þær til.',
        },
        {
          id: 'magn',
          text: 'Aðeins heildarmagn próteina skiptir máli',
          why: 'Líkaminn þarf hverja lífsnauðsynlega amínósýru. Hvað gerist ef ein þeirra klárast?',
        },
      ],
    },
  },
];
