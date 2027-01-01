import type { ReviewTopic } from '@shared/components/Sections';
import { CARBONYL, type Crossing } from '@shared/engine/fischer';

import {
  centres,
  crossed,
  drawn,
  lines,
  lye,
  markedAt,
  peptideMass,
  pick,
  pickMolecule,
} from './make';
import { PRACTISED } from './practised';

/**
 * The two mixed sets, one for each chapter test of the course. The topics and their share follow
 * the kinds of task those tests ask for, finishing reactions most of all; every question,
 * molecule and number is the game's own, since the tests are confidential. R and S and the
 * enzymes are not taught, so nothing asks for them. Three variants of each topic, one per run.
 */
type Topic = keyof typeof PRACTISED;
const topic = (id: Topic, ...variants: ReviewTopic['variants']): ReviewTopic => ({
  id,
  practised: PRACTISED[id],
  variants,
});
const MOLECULE = 'Grindarmynd af sameind';

// ------------------------------------------------- lífræn efnafræði

const NAME_HINT =
  'Finndu lengstu keðjuna með virknihópnum og númeraðu hana þannig að hópurinn fái sem lægsta tölu.';
const GROUP_HINT = 'Finndu súrefni og nitur. Hvaða atóm eru næst þeim og er tvítengi þar?';
const SWAP_HINT = 'Finndu farhópinn. Hvaða atóm gefur kolefninu ótengt par í staðinn?';

export const ORGANIC_TITLE = 'Fyrir prófið úr lífrænni efnafræði';
export const ORGANIC_TOPICS: readonly ReviewTopic[] = [
  topic(
    'groups',
    pick({
      id: 'hopar-ester',
      prompt: 'Hvaða virknihópur er í sameindinni?',
      hint: GROUP_HINT,
      given: drawn(MOLECULE, 'CCC(=O)OC'),
      right: ['Ester', 'C=O er við hliðina á súrefni sem tengist öðru kolefni.'],
      wrong: [
        ['Eter', 'Súrefnið er á milli tveggja kolefna, en hvað er á öðru þeirra?'],
        ['Karboxýlsýra', 'Í sýru er vetni á súrefninu. Hvað er á því hér?'],
        ['Ketón', 'Í ketóni er C=O á milli tveggja kolefna. Er það svo hér?'],
      ],
    }),
    pick({
      id: 'hopar-amid',
      prompt: 'Hvaða virknihópur er í sameindinni?',
      hint: GROUP_HINT,
      given: drawn(MOLECULE, 'CCCC(=O)N'),
      right: ['Amíð', 'Nitrið er fast við kolefnið í C=O.'],
      wrong: [
        ['Amín', 'Nitrið er á sínum stað, en hvað er á kolefninu sem það tengist?'],
        ['Ketón', 'Í ketóni er C=O á milli tveggja kolefna. Er það svo hér?'],
        ['Aldehýð', 'Í aldehýði er vetni á kolefninu í C=O. Hvað er á því hér?'],
      ],
    }),
    pick({
      id: 'hopar-tveir',
      prompt: 'Hvaða virknihópar eru í sameindinni?',
      hint: GROUP_HINT,
      given: drawn(MOLECULE, 'OCCCC=O'),
      right: [
        'Alkóhól og aldehýð',
        'Á öðrum endanum er OH á mettuðu kolefni. Á hinum er C=O með vetni á kolefninu.',
      ],
      wrong: [
        ['Karboxýlsýra', 'Í sýru eru OH og C=O á sama kolefni. Er það svo hér?'],
        ['Alkóhól og ketón', 'Er C=O inni í keðjunni eða á enda hennar?'],
        ['Eter og aldehýð', 'Aldehýðið er rétt. Hvað er á hinu súrefninu?'],
      ],
    })
  ),
  topic(
    'names',
    pickMolecule({
      id: 'nafn-alkohol',
      prompt: 'Hvað heitir sameindin?',
      hint: NAME_HINT,
      given: drawn(MOLECULE, 'CC(C)CC(O)C'),
      right: [
        'CC(C)CC(O)C',
        'Keðjan er 5 kolefni. OH fær lægstu töluna, 2, og metýlhópurinn er þá á kolefni 4.',
      ],
      wrong: [
        ['CC(O)CCC', 'Hvaða hliðarhópur er á keðjunni til viðbótar?'],
        ['CC(C)C(O)C', 'Teldu kolefnin í lengstu keðjunni aftur.'],
        ['OC(C)(C)CCC', 'Eru OH og metýlhópurinn á sama kolefni?'],
      ],
    }),
    pickMolecule({
      id: 'nafn-keton',
      prompt: 'Hvað heitir sameindin?',
      hint: NAME_HINT,
      given: drawn(MOLECULE, 'CCC(=O)CCC'),
      right: ['CCC(=O)CCC', 'Keðjan er 6 kolefni og C=O er á því þriðja, talið frá næsta enda.'],
      wrong: [
        ['CC(=O)CCCC', 'Teldu frá næsta enda að C=O. Á hvaða kolefni er það?'],
        ['CCC(=O)CC', 'Teldu kolefnin aftur. Kolefnið í C=O er líka í keðjunni.'],
        ['O=CCCCCC', 'Þetta nafn á við þegar C=O er á enda keðjunnar.'],
      ],
    }),
    pickMolecule({
      id: 'nafn-halogen',
      prompt: 'Hvað heitir sameindin?',
      hint: 'Finndu lengstu keðjuna. Hliðarhóparnir eru taldir upp í stafrófsröð.',
      given: drawn(MOLECULE, 'CC(Br)C(C)CC'),
      right: [
        'CC(Br)C(C)CC',
        'Keðjan er 5 kolefni. Talið er frá þeim enda sem gefur hliðarhópunum tölurnar 2 og 3.',
      ],
      wrong: [
        ['CCC(Br)C(C)C', 'Hvor hópurinn er nær enda keðjunnar?'],
        ['CC(Br)CC(C)C', 'Teldu hve mörg kolefni eru á milli hópanna tveggja.'],
        ['CC(Br)C(C)C', 'Teldu kolefnin í lengstu keðjunni aftur.'],
      ],
    })
  ),
  topic(
    'forms',
    pickMolecule({
      id: 'hverfur-hvad',
      prompt: 'Hvert þessara efna er til sem cis og trans?',
      hint: 'Á hvoru kolefni í tvítenginu þurfa að vera tveir ólíkir hópar.',
      right: ['CC=CCC', 'Á öðru kolefninu eru H og CH₃ og á hinu H og CH₂CH₃.'],
      wrong: [
        ['C=CCCC', 'Á ysta kolefninu eru tvö vetni. Skiptir þá máli hvernig það snýr?'],
        ['CC(C)=CC', 'Á öðru kolefninu í tvítenginu eru tveir CH₃-hópar.'],
        ['CCCCC', 'Snúningur um eintengi er frjáls. Hvar er tvítengi?'],
      ],
    }),
    pick({
      id: 'hverfur-trans',
      prompt: 'Í hex-3-en eru etýlhóparnir hvor sínum megin við tvítengið. Hvað heitir hverfan?',
      hint: 'Hvort merkir cis sömu megin eða hvorum megin?',
      right: ['trans-hex-3-en', 'Hóparnir tveir eru hvor sínum megin, svo að hverfan er trans.'],
      wrong: [
        ['cis-hex-3-en', 'Cis á við þegar sams konar hópar eru sömu megin við tvítengið.'],
        ['trans-hex-2-en', 'Hverfan er trans. Talan segir hvar tvítengið er. Breytist það?'],
      ],
    }),
    pick({
      id: 'hverfur-ez',
      prompt:
        'Í 1-bróm-2-klórprópeni, CHBr=CClCH₃, eru Br og Cl sömu megin við tvítengið. Hvort er þetta E- eða Z-hverfan?',
      hint: 'Á hvoru kolefni fær hópurinn með hærri sætistölu forgang. Eru þeir tveir sömu megin?',
      right: [
        'Z',
        'Br gengur fyrir H og Cl gengur fyrir CH₃. Forgangshóparnir eru sömu megin og þá er hverfan Z.',
      ],
      wrong: [
        ['E', 'Forgangshóparnir í E-hverfu eru hvor sínum megin. Hverjir eru þeir hér?'],
        [
          'Hvorki E né Z',
          'Á hvoru kolefni eru tveir ólíkir hópar. Er þá ekki hægt að greina hverfurnar að?',
        ],
      ],
    })
  ),
  topic(
    'bonds',
    pick({
      id: 'tengi-sp2',
      prompt: 'Hver er svigrúmablöndun merkta kolefnisins?',
      hint: 'Teldu atómin sem kolefnið tengist, líka vetnin sem ekki eru teiknuð.',
      given: markedAt('Própanal með merkt kolefnið í C=O', 'CCC=O', 2),
      right: ['sp²', 'Kolefnið tengist þremur atómum: C, O og H. Þá þarf þrjú blönduð svigrúm.'],
      wrong: [
        ['sp³', 'Í sp³ tengist kolefnið fjórum atómum. Hve mörg eru þau hér?'],
        ['sp', 'Í sp tengist kolefnið tveimur atómum. Gleymdist vetnið?'],
      ],
    }),
    pick({
      id: 'tengi-sigma',
      prompt: 'Hve mörg σ-tengi og π-tengi eru í própeni, CH₃CH=CH₂?',
      hint: 'Hvert eintengi er σ. Í tvítengi er eitt σ og eitt π. Teldu C–H-tengin með.',
      right: [
        '8 σ og 1 π',
        'C–H-tengin eru 6 og σ-tengin á milli kolefna 2. Seinni hluti tvítengisins er π.',
      ],
      wrong: [
        ['2 σ og 1 π', 'Þetta eru tengin á milli kolefna. Hve mörg eru C–H-tengin?'],
        ['7 σ og 2 π', 'Í tvítengi eru tvö tengi. Eru þau bæði π?'],
        ['9 σ og 0 π', 'Tengin eru 9. Er seinna tengið í tvítengi σ eða π?'],
      ],
    }),
    pick({
      id: 'tengi-sp',
      prompt: 'Hvaða kolefni eru sp-blönduð í bút-1-ýni, CH≡CCH₂CH₃?',
      hint: 'Kolefni í þrítengi tengist aðeins tveimur atómum.',
      right: [
        'Kolefni 1 og 2',
        'Hvort þeirra tengist tveimur atómum og er í þrítengi. Hin tvö eru sp³.',
      ],
      wrong: [
        ['Aðeins kolefni 1', 'Þrítengið er á milli tveggja kolefna.'],
        ['Öll fjögur', 'Hve mörgum atómum tengjast kolefnin í CH₂ og CH₃?'],
        ['Kolefni 3 og 4', 'Þessi kolefni tengjast fjórum atómum hvort.'],
      ],
    })
  ),
  topic(
    'attack',
    pick({
      id: 'saekni-nh3',
      prompt: 'Hvert þessara er kjarnsækið?',
      hint: 'Kjarnsækið efni gefur rafeindapar. Hvert þeirra á ótengt par?',
      right: ['NH₃', 'Nitrið á ótengt rafeindapar sem það getur gefið jákvæðu kolefni.'],
      wrong: [
        ['NO₂⁺', 'Jónin er jákvætt hlaðin. Gefur hún rafeindir eða sækir í þær?'],
        ['CH₄', 'Í CH₄ eru öll rafeindapörin bundin í tengi. Er eitthvert þeirra laust?'],
        ['H⁺', 'H⁺ hefur enga rafeind til að gefa.'],
      ],
    }),
    pick({
      id: 'saekni-br',
      prompt: 'Hvert þessara er rafsækið?',
      hint: 'Rafsækið efni vantar rafeindir og tekur við pari.',
      right: ['CH₃⁺', 'Kolefnið hefur aðeins sex rafeindir í kringum sig og tekur við pari.'],
      wrong: [
        ['CN⁻', 'Jónin er neikvætt hlaðin og á ótengt par. Sækir hún í rafeindir?'],
        ['CH₃OH', 'Súrefnið á ótengd pör. Gefur það þau eða tekur við pari?'],
        ['Br⁻', 'Br⁻ hefur áttuhvolf og neikvæða hleðslu. Vantar jónina rafeindir?'],
      ],
    }),
    pick({
      id: 'saekni-hvar',
      prompt: 'Á hvaða atóm í klóretani, CH₃CH₂Cl, ræðst kjarnsækið efni?',
      hint: 'Hvort atómið í C–Cl-tenginu er rafdrægara? Hvar verður þá jákvæð hluthleðsla?',
      right: [
        'Kolefnið sem klórið er á',
        'Klór dregur rafeindirnar í tenginu til sín, svo að kolefnið er með jákvæða hluthleðslu.',
      ],
      wrong: [
        ['Klórið', 'Klór er með neikvæða hluthleðslu. Dregur það að sér efni sem gefur rafeindir?'],
        [
          'Kolefnið í CH₃',
          'Þetta kolefni er ekki tengt klóri. Hvar eru rafeindirnar dregnar burt?',
        ],
      ],
    })
  ),
  topic(
    'swap',
    pickMolecule({
      id: 'skipti-ester',
      prompt: 'Hvaða lífræna efni myndast?',
      hint: 'OH-hópur sýrunnar er farhópurinn. Hvað kemur í stað hans?',
      given: lines('{própansýra + metanól →}', '{hvati: H⁺}'),
      right: [
        'CCC(=O)OC',
        'Súrefnið í metanóli tengist kolefninu í C=O og vatn losnar. Alkóhólhlutinn kemur fremst í nafni esters.',
      ],
      wrong: [
        [
          'CC(=O)OCC',
          'Fjöldi kolefna er réttur. Hvor hlutinn kom úr sýrunni og hvor úr alkóhólinu?',
        ],
        ['CCC(=O)C', 'Súrefnið í alkóhólinu verður eftir í sameindinni. Hvar er það hér?'],
        ['CCCC(=O)O', 'Kolefnin tengjast ekki beint. Hvaða atóm er á milli þeirra?'],
      ],
    }),
    pickMolecule({
      id: 'skipti-oh',
      prompt: 'Hvaða lífræna efni myndast?',
      hint: SWAP_HINT,
      given: lines('{1-klórhexan + OH⁻ →}'),
      right: [
        'CCCCCCO',
        'OH⁻ gefur kolefni 1 ótengt par og klór fer sem Cl⁻. Kolefnin eru jafnmörg og áður.',
      ],
      wrong: [
        ['CC(O)CCCC', 'Nýi hópurinn kemur á sama kolefni og klórið var á.'],
        ['CCCCCC', 'Klórið er farið. Hvað kom í staðinn?'],
        ['CCCCCC=O', 'Hvarfið er skiptihvarf en ekki oxun. Breytist fjöldi vetna á kolefninu?'],
      ],
    }),
    pickMolecule({
      id: 'skipti-nh3',
      prompt: 'Hvaða lífræna efni myndast?',
      hint: SWAP_HINT,
      given: lines('{brómetan + NH₃ →}'),
      right: ['CCN', 'Nitrið gefur kolefninu ótengt par, bróm fer og HBr myndast að auki.'],
      wrong: [
        ['CCO', 'Hvaða atóm gefur parið í NH₃?'],
        ['CCCN', 'Breytist fjöldi kolefna í skiptihvarfi?'],
        ['CC(=O)N', 'Hér hefur súrefni bæst við. Er súrefni í hvarfefnunum?'],
      ],
    })
  ),
  topic(
    'paths',
    pick({
      id: 'leid-sn2',
      prompt: '1-joðbútan er sett í NaOH-lausn. Hvora leiðina fer hvarfið og hvers vegna?',
      hint: 'Hvort er kolefnið með joðinu 1° eða 3°? Hve mikið pláss er þar?',
      right: [
        'SN2, því að nóg pláss er fyrir OH⁻',
        'Kolefnið er 1°. OH⁻ kemst að því og joð fer í sama skrefi.',
      ],
      wrong: [
        ['SN1, því að katjónin er stöðug', 'Hér yrði katjónin 1°. Er hún stöðug?'],
        ['SN2, því að katjónin er stöðug', 'Í SN2 myndast engin katjón. Hver er þá ástæðan?'],
      ],
    }),
    pick({
      id: 'leid-sn1',
      prompt: '3-bróm-3-metýlpentan er sett í vatn. Hvora leiðina fer hvarfið og hvers vegna?',
      hint: 'Teldu kolefnin við hliðina á kolefninu með brómi.',
      right: [
        'SN1, því að katjónin er stöðug',
        'Kolefnið er 3°. Þröngt er um það og katjónin sem verður eftir er stöðug.',
      ],
      wrong: [
        ['SN2, því að nóg pláss er', 'Þrír kolefnishópar eru á kolefninu. Er nóg pláss?'],
        [
          'SN1, því að vatn er sterkt kjarnsækið efni',
          'Leiðin er rétt. Vatn er veikt kjarnsækið efni. Hver er þá ástæðan?',
        ],
      ],
    }),
    pick({
      id: 'leid-gradur',
      prompt: 'Í hvaða röð eykst stöðugleiki katjónanna?',
      hint: 'Kolefni við hliðina á jákvætt hlaðna kolefninu gefa því hluta af rafeindum sínum.',
      right: [
        'metýl < 1° < 2° < 3°',
        'Því fleiri kolefni sem eru við hliðina, því betur dreifist hleðslan.',
      ],
      wrong: [
        ['3° < 2° < 1° < metýl', 'Röðin er öfug. Hjálpa kolefnin í kring eða ekki?'],
        ['1° < metýl < 3° < 2°', 'Teldu kolefnin við hliðina á hleðslunni í hverri katjón.'],
      ],
    })
  ),
  topic(
    'ring',
    pickMolecule({
      id: 'hringur-nitur',
      prompt: 'Hvaða efni myndast helst?',
      hint: 'NO₂ er með tvítengi við súrefni. Hvert sendir hópurinn þann næsta?',
      given: lines('{nítróbensen + Cl₂ →}', '{hvati: AlCl₃}'),
      right: [
        'NO₂c1cccc(Cl)c1',
        'NO₂ sendir næsta hóp í meta. Cl kemur þar í stað vetnis og HCl myndast að auki.',
      ],
      wrong: [
        ['NO₂c1ccc(Cl)cc1', 'Þetta er para. Sendir NO₂ þangað?'],
        ['NO₂c1ccccc1Cl', 'Þetta er ortó. Sendir NO₂ þangað?'],
        ['Clc1ccccc1', 'Hér hefur NO₂ farið af hringnum. Hvaða atóm víkur fyrir rafsæknu efni?'],
      ],
    }),
    pick({
      id: 'hringur-tveir',
      prompt: 'Metýlbensen hvarfast við Br₂ með AlBr₃ sem hvata. Hvar lendir brómið helst?',
      hint: 'CH₃ er kolefniskeðja. Hvert senda slíkir hópar?',
      right: [
        'Í ortó og para',
        'CH₃ gefur hringnum hluta af rafeindum sínum og beinir næsta hópi í ortó og para.',
      ],
      wrong: [
        ['Í meta', 'Hópar með tvítengi við súrefni næst hringnum senda í meta. Er CH₃ þannig?'],
        [
          'Á kolefnið í CH₃',
          'Með AlBr₃ verður til rafsækið bróm. Hvar eru rafeindirnar sem það sækir í?',
        ],
        ['Í stað CH₃', 'Hvaða atóm víkur af hringnum í rafsæknu skiptihvarfi?'],
      ],
    }),
    pick({
      id: 'hringur-hvati',
      prompt: 'Til hvers er AlCl₃ þegar Cl₂ hvarfast við bensen?',
      hint: 'Bensen hvarfast aðeins við sterkt rafsækið efni. Er Cl₂ það?',
      right: [
        'Það dregur til sín rafeindir svo að Cl verði rafsækið',
        'AlCl₃ tekur við pari frá Cl₂. Þá verður hitt klóratómið nógu rafsækið til að hringurinn ráðist á það.',
      ],
      wrong: [
        ['Það gefur hringnum rafeindir', 'Ál í AlCl₃ vantar rafeindir. Getur það gefið þær?'],
        [
          'Það opnar tvítengin í hringnum',
          'Tvítengin eru aftur í hringnum í lokin. Hvað gerir hvatinn við Cl₂?',
        ],
      ],
    })
  ),
  topic(
    'addition',
    pickMolecule({
      id: 'alagning-hcl',
      prompt: 'Hvaða efni myndast helst?',
      hint: 'Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir.',
      given: lines('{pent-1-en + HCl →}'),
      right: [
        'CC(Cl)CCC',
        'Vetnið fer á kolefni 1. Þá verður katjónin 2° og Cl⁻ tengist kolefni 2.',
      ],
      wrong: [
        ['ClCCCCC', 'Þá væri katjónin 1°. Er hægt að fá stöðugri katjón?'],
        ['CCC(Cl)CC', 'Klórið lendir á öðru af kolefnunum í tvítenginu. Hver eru þau?'],
        ['CCCCC', 'HCl bætist allt við sameindina. Hvar er klórið?'],
      ],
    }),
    pickMolecule({
      id: 'alagning-vatn',
      prompt: 'Hvaða efni myndast helst?',
      hint: 'Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir.',
      given: lines('{2-metýlbút-2-en + H₂O →}', '{hvati: H⁺}'),
      right: [
        'CC(O)(C)CC',
        'Vetnið fer á kolefni 3 og katjónin á kolefni 2 er 3°. Þar tengist vatnið.',
      ],
      wrong: [
        ['CC(C)C(O)C', 'Þá væri katjónin 2°. Er hægt að fá stöðugri katjón?'],
        ['CC(C)CC', 'Vatnið bætist allt við sameindina. Hvar er súrefnið?'],
        ['OCC(C)CC', 'OH lendir á öðru af kolefnunum í tvítenginu. Hver eru þau?'],
      ],
    }),
    pickMolecule({
      id: 'alagning-h2',
      prompt: 'Hvaða efni myndast?',
      hint: 'Hvað verður um tvítengið þegar H₂ bætist við?',
      given: lines('{3-metýlpent-1-en + H₂ →}', '{hvati: Pt}'),
      right: [
        'CCC(C)CC',
        'Eitt vetni fer á hvort kolefni í tvítenginu og það verður að eintengi. Keðjan er óbreytt.',
      ],
      wrong: [
        ['CCCCC', 'Keðjan breytist ekki. Hvar er metýlhópurinn?'],
        ['CCCC(C)C', 'Færist metýlhópurinn þegar vetni bætist við?'],
        ['CC=C(C)CC', 'Tvítengið hverfur þegar vetnið bætist við. Hvar er það hér?'],
      ],
    })
  ),
  topic(
    'redox',
    pick({
      id: 'redox-keton',
      prompt: 'Hvað myndast þegar bútan-2-ól er hitað með súrri lausn af K₂Cr₂O₇?',
      hint: 'Hve mörg vetni eru á kolefninu með OH-hópnum?',
      right: [
        'bútan-2-on',
        'Alkóhólið er 2°. Eitt vetni er á kolefninu, svo að oxunin stoppar við ketón.',
      ],
      wrong: [
        ['bútansýra', 'Sýra verður til úr 1° alkóhóli. Hvar er OH-hópurinn hér?'],
        ['bútanal', 'Súrefnið helst á því kolefni sem það var á. Er það á enda keðjunnar?'],
        ['Ekkert hvarf verður', 'Hjá 3° alkóhóli verður ekkert. Hvers konar alkóhól er þetta?'],
      ],
    }),
    pick({
      id: 'redox-syra',
      prompt: 'Hvað myndast þegar bútan-1-ól er hitað með nægu magni af súrri lausn af K₂Cr₂O₇?',
      hint: 'Oxarinn er sterkur. Hve mörg vetni getur hann tekið af kolefninu með OH-hópnum?',
      right: [
        'bútansýra',
        'Alkóhólið er 1°. Fyrst verður til aldehýð og sterkur oxari heldur áfram að sýru.',
      ],
      wrong: [
        ['bútanal', 'Mildur oxari stoppar hér. Er K₂Cr₂O₇ mildur?'],
        ['bútan-2-on', 'Ketón verður til úr 2° alkóhóli. Hvar er OH-hópurinn hér?'],
        ['bútan', 'Hér er súrefnið farið. Fjölgar tengjum við súrefni við oxun eða fækkar?'],
      ],
    }),
    pick({
      id: 'redox-afoxun',
      prompt: 'Hvað myndast þegar sterkur afoxari hvarfast við pentan-3-on?',
      hint: 'Afoxarinn bætir vetni á C=O.',
      right: [
        'pentan-3-ól',
        'C=O verður að CH–OH. Súrefnið er áfram á kolefni 3 og alkóhólið er 2°.',
      ],
      wrong: [
        ['pentan-1-ól', 'Færist súrefnið á annað kolefni?'],
        ['pentansýra', 'Hér hefur tengjum við súrefni fjölgað. Er það oxun eða afoxun?'],
        ['pentan', 'Súrefnið fer ekki. Við hvaða virknihóp stoppar hvarfið?'],
      ],
    })
  ),
  topic(
    'radicals',
    pick({
      id: 'stakeind-upphaf',
      prompt: 'Hvaða skref kemur keðjuhvarfi metans og Br₂ af stað?',
      hint: 'Í upphafi þarf stakeind að verða til úr efni sem er ekki stakeind.',
      right: ['Br₂ → 2Br•', 'Ljós klýfur tengið og hvort bróm fær eina rafeind.'],
      wrong: [
        ['Br• + CH₄ → HBr + CH₃•', 'Hér er stakeind þegar til. Hvaðan kom hún?'],
        ['CH₃• + Br• → CH₃Br', 'Hér hverfa tvær stakeindir. Á það við í upphafi eða í lokin?'],
      ],
    }),
    pick({
      id: 'stakeind-naest',
      prompt: 'Cl• hefur tekið vetni af etani. Hvað gerist næst?',
      hint: 'Hvaða stakeind varð eftir og hvaða efni er nóg af í blöndunni?',
      right: [
        'CH₃CH₂• + Cl₂ → CH₃CH₂Cl + Cl•',
        'Etýlstakeindin tekur klór úr Cl₂ og nýtt Cl• heldur keðjunni gangandi.',
      ],
      wrong: [
        [
          'CH₃CH₂• + Cl⁻ → CH₃CH₂Cl',
          'Eru jónir í blöndunni? Ljós klýfur Cl₂ þannig að hvort atóm fær eina rafeind.',
        ],
        ['CH₃CH₂⁺ + Cl⁻ → CH₃CH₂Cl', 'Eftir verður stakeind. Er hún með hleðslu?'],
      ],
    }),
    pick({
      id: 'stakeind-fjollida',
      prompt: 'Úr hvaða einliðu er fjölliðan –CH₂–CHCl–CH₂–CHCl–?',
      hint: 'Finndu hlutann sem endurtekur sig. Í einliðunni var tvítengi á milli kolefnanna.',
      right: [
        'CH₂=CHCl',
        'Tvítengið opnast og kolefnin tengjast næstu einliðu. Þetta er plastið PVC.',
      ],
      wrong: [
        ['CH₃–CH₂Cl', 'Til að tengjast í keðju þarf einliðan tvítengi sem opnast.'],
        ['CHCl=CHCl', 'Teldu klóratómin á hverjum tveimur kolefnum í keðjunni.'],
        ['CH₂=CH₂', 'Einingin sem endurtekur sig er með klór.'],
      ],
    })
  ),
  topic(
    'centres',
    centres(
      'midjur-ein',
      'CCC(C)C(=O)O',
      'Á kolefninu með metýlhópnum eru H, CH₃, CH₂CH₃ og COOH. Ekkert annað kolefni hefur fjóra ólíka hópa.'
    ),
    centres(
      'midjur-tvaer',
      'CC(O)C(N)C(=O)O',
      'Kolefnin með OH og NH₂ bera líka hvort sitt vetni og tvo ólíka hluta af keðjunni.'
    ),
    centres(
      'midjur-thrjar',
      'CC(Cl)C(O)C(C)CC',
      'Kolefnin með Cl, OH og metýlhópnum hafa öll fjóra ólíka hópa.'
    )
  ),
];

// ------------------------------------------------- lífefnafræði

const R: Crossing = { left: 'H', right: 'OH' };
const L: Crossing = { left: 'OH', right: 'H' };

export const BIO_TITLE = 'Fyrir prófið úr lífefnafræði';
export const BIO_TOPICS: readonly ReviewTopic[] = [
  topic(
    'chain',
    pick({
      id: 'kedja-aldo',
      prompt: 'Hvernig flokkast sykran?',
      hint: 'Hvar er C=O, hve mörg eru kolefnin og hvorum megin er neðsti OH-hópurinn í krossi?',
      given: crossed({ top: 'CHO', bottom: 'CH₂OH', crossings: [L, R, R] }),
      right: [
        'D-sykra, aldósi og pentósi',
        'C=O er á kolefni 1, kolefnin eru 5 og neðsti OH-hópurinn í krossi er til hægri.',
      ],
      wrong: [
        ['L-sykra, aldósi og pentósi', 'Skoðaðu neðsta krossinn. Hvorum megin er OH þar?'],
        ['D-sykra, aldósi og hexósi', 'Teldu kolefnin aftur. Endarnir teljast með.'],
        ['D-sykra, ketósi og pentósi', 'Er C=O á enda keðjunnar eða inni í henni?'],
      ],
    }),
    pick({
      id: 'kedja-keto',
      prompt: 'Hvernig flokkast sykran?',
      hint: 'Hvar er C=O, hve mörg eru kolefnin og hvorum megin er neðsti OH-hópurinn í krossi?',
      given: crossed({ top: 'CH₂OH', bottom: 'CH₂OH', crossings: [CARBONYL, R, R, R] }),
      right: [
        'D-sykra, ketósi og hexósi',
        'C=O er á kolefni 2, kolefnin eru 6 og neðsti OH-hópurinn í krossi er til hægri.',
      ],
      wrong: [
        ['D-sykra, aldósi og hexósi', 'Er C=O á enda keðjunnar eða inni í henni?'],
        ['D-sykra, ketósi og pentósi', 'Teldu kolefnin aftur. Endarnir og C=O teljast með.'],
        ['L-sykra, ketósi og hexósi', 'Skoðaðu neðsta krossinn. Hvorum megin er OH þar?'],
      ],
    }),
    pick({
      id: 'kedja-l',
      prompt: 'Hvernig flokkast sykran?',
      hint: 'Hvar er C=O, hve mörg eru kolefnin og hvorum megin er neðsti OH-hópurinn í krossi?',
      given: crossed({ top: 'CHO', bottom: 'CH₂OH', crossings: [R, L] }),
      right: [
        'L-sykra, aldósi og tetrósi',
        'C=O er á kolefni 1, kolefnin eru 4 og neðsti OH-hópurinn í krossi er til vinstri.',
      ],
      wrong: [
        [
          'D-sykra, aldósi og tetrósi',
          'Ekki efsti krossinn heldur sá neðsti ræður. Hvorum megin er OH þar?',
        ],
        ['L-sykra, aldósi og pentósi', 'Teldu kolefnin aftur.'],
        ['L-sykra, ketósi og tetrósi', 'Er C=O á enda keðjunnar eða inni í henni?'],
      ],
    })
  ),
  topic(
    'rings',
    pick({
      id: 'hringur-munur',
      prompt: 'Hver er munurinn á α-D-glúkósa og β-D-glúkósa?',
      hint: 'Nýr OH-hópur verður til þegar keðjan lokast. Á hvaða kolefni er hann?',
      right: [
        'OH á kolefni 1 vísar niður í α en upp í β',
        'Hringurinn getur lokast á tvo vegu. Að öðru leyti eru formin eins.',
      ],
      wrong: [
        [
          'OH á kolefni 4 vísar niður í α en upp í β',
          'Þetta er munurinn á glúkósa og galaktósa. Hvar er nýi OH-hópurinn?',
        ],
        ['α er keðja en β er hringur', 'Bæði α og β eiga við hringinn.'],
        [
          'CH₂OH vísar upp í α en niður í β',
          'CH₂OH vísar upp í öllum D-sykrum. Hvar er nýi OH-hópurinn?',
        ],
      ],
    }),
    pick({
      id: 'hringur-haegri',
      prompt: 'OH-hópur er til hægri í Fischer-teikningu sykru. Hvert vísar hann í hringnum?',
      hint: 'Hugsaðu þér að keðjan leggist á hliðina þegar hún lokast.',
      right: [
        'Niður',
        'Það sem er til hægri í keðjunni vísar niður í hringnum og það sem er til vinstri vísar upp.',
      ],
      wrong: [
        ['Upp', 'Þannig snúa þeir sem eru til vinstri í keðjunni.'],
        ['Ýmist upp eða niður', 'Þetta á aðeins við um nýja OH-hópinn á kolefninu sem bar C=O.'],
      ],
    }),
    pick({
      id: 'hringur-tengi',
      prompt: 'Hvaða hópar í glúkósakeðju hvarfast saman þegar sex atóma hringur myndast?',
      hint: 'Í hringnum eru fimm kolefni og eitt súrefni.',
      right: [
        'OH á kolefni 5 og C=O á kolefni 1',
        'Súrefnið á kolefni 5 tengist kolefni 1. Hringurinn er þá úr kolefnum 1 til 5 og súrefninu.',
      ],
      wrong: [
        ['OH á kolefni 6 og C=O á kolefni 1', 'Þá væru sjö atóm í hringnum.'],
        ['OH á kolefni 4 og C=O á kolefni 1', 'Þá væru fimm atóm í hringnum.'],
        ['OH á kolefnum 1 og 5', 'Á kolefni 1 er ekki OH-hópur í keðjunni. Hvað er þar?'],
      ],
    })
  ),
  topic(
    'doubles',
    pick({
      id: 'tvisykra-laktosi',
      prompt: 'Hvaða einsykrur fást þegar vatn klýfur laktósa?',
      hint: 'Laktósi er mjólkursykur. Í honum eru tvær ólíkar einsykrur.',
      right: ['Galaktósi og glúkósi', 'Hringirnir eru tengdir með β-1,4-tengi og vatn klýfur það.'],
      wrong: [
        ['Tveir glúkósar', 'Þannig er maltósi. Hvað er ólíkt í laktósa?'],
        ['Glúkósi og frúktósi', 'Þannig er súkrósi, venjulegur sykur.'],
      ],
    }),
    pick({
      id: 'tvisykra-sukrosi',
      prompt: 'Hvers vegna er súkrósi ekki afoxandi sykra?',
      hint: 'Hringur getur opnast ef OH-hópur er á kolefninu sem bar C=O.',
      right: [
        'Tengið er á kolefnunum sem báru C=O í báðum hringjum',
        'Tengið er á milli kolefnis 1 í glúkósa og kolefnis 2 í frúktósa. Hvorugur hringurinn getur því opnast.',
      ],
      wrong: [
        [
          'Í súkrósa eru engir OH-hópar',
          'OH-hóparnir eru margir. Hvaða kolefni skipta máli þegar hringur opnast?',
        ],
        [
          'Frúktósi er ketósi',
          'Frúktósi einn og sér er afoxandi. Hvað breytist þegar hann tengist glúkósa?',
        ],
      ],
    }),
    pick({
      id: 'tvisykra-formula',
      prompt: 'Tvær einsykrur með formúluna C₆H₁₂O₆ tengjast. Hver er formúla tvísykrunnar?',
      hint: 'Hvaða sameind losnar þegar tengið myndast?',
      right: ['C₁₂H₂₂O₁₁', 'Ein vatnssameind losnar, svo að tvö H og eitt O vantar í summuna.'],
      wrong: [
        ['C₁₂H₂₄O₁₂', 'Hér var formúlan tvöfölduð. Hvað losnar þegar tengið myndast?'],
        ['C₁₂H₂₀O₁₀', 'Hér voru tvær vatnssameindir dregnar frá. Hve mörg tengi myndast?'],
      ],
    })
  ),
  topic(
    'polymers',
    pick({
      id: 'fjolsykra-glykogen',
      prompt: 'Í hvaða fjölsykru eru α-1,6-greinar þéttastar?',
      hint: 'Þéttar greinar hafa marga enda. Þá losnar glúkósi hratt þegar vöðvi þarf orku.',
      right: [
        'Glýkógeni',
        'Glýkógen er orkuforði dýra. Endarnir eru margir, svo að glúkósi losnar á mörgum stöðum í einu.',
      ],
      wrong: [
        ['Amýlópektíni', 'Það er greinótt, en lengra er á milli greinanna.'],
        ['Amýlósa', 'Í amýlósa eru aðeins α-1,4-tengi. Hvernig er þá keðjan?'],
        ['Sellulósa', 'Í sellulósa eru β-1,4-tengi. Eru keðjurnar greinóttar?'],
      ],
    }),
    pick({
      id: 'fjolsykra-beint',
      prompt: 'Hvers vegna eru keðjurnar í sellulósa beinar en ekki undnar?',
      hint: 'Hvernig snýr hver glúkósi miðað við þann næsta þegar tengið er β?',
      right: [
        'β-tengin láta annan hvern hring snúa öfugt',
        'Beygjurnar jafnast þá út. Við α-tengi beygir keðjan alltaf í sömu átt og úr verður gormur.',
      ],
      wrong: [
        ['Þar eru α-1,6-tengi', 'Slík tengi mynda greinar. Hvaða tengi eru í sellulósa?'],
        ['Hringirnir eru stærri en í sterkju', 'Einsykran er sú sama í báðum. Hvað er þá ólíkt?'],
        [
          'Þar eru engir OH-hópar',
          'OH-hóparnir eru margir og halda keðjunum saman með vetnistengjum.',
        ],
      ],
    }),
    pick({
      id: 'fjolsykra-vatn',
      prompt:
        '200 glúkósasameindir tengjast í eina ógreinótta keðju. Hve margar vatnssameindir losna?',
      hint: 'Ein vatnssameind losnar fyrir hvert tengi. Hve mörg eru tengin?',
      right: ['199', 'Tengin eru einu færri en hringirnir.'],
      wrong: [
        ['200', 'Prófaðu með þremur sameindum. Hve mörg verða tengin?'],
        ['100', 'Hver sameind í miðri keðju er tengd báðum megin.'],
        ['400', 'Losna tvær vatnssameindir fyrir hvert tengi?'],
      ],
    })
  ),
  topic(
    'acids',
    pick({
      id: 'fitusyra-braedsla',
      prompt: 'Hvaða fitusýra hefur hæst bræðslumark?',
      hint: 'Beinar keðjur pakkast þétt. Hvað gerir cis-tvítengi við keðjuna?',
      right: [
        '18 kolefni og ekkert tvítengi',
        'Keðjan er bein og löng, svo að kraftarnir á milli sameindanna eru sterkastir.',
      ],
      wrong: [
        ['18 kolefni og eitt cis-tvítengi', 'Keðjan er beygð um tvítengið. Pakkast hún þá þétt?'],
        [
          '18 kolefni og þrjú cis-tvítengi',
          'Hvert tvítengi beygir keðjuna meira. Hækkar bræðslumarkið við það?',
        ],
        ['12 kolefni og ekkert tvítengi', 'Keðjan er bein, en er hún sú lengsta?'],
      ],
    }),
    pick({
      id: 'fitusyra-omega',
      prompt:
        'Fitusýra hefur 18 kolefni og tvítengi á kolefnum 9 og 12, talið frá COOH. Hvaða ómega-flokki tilheyrir hún?',
      hint: 'Ómega-talan er talin frá hinum endanum, CH₃-endanum.',
      right: ['Ómega-6', 'Síðasta tvítengið byrjar á kolefni 12 og {18 − 12 = 6}.'],
      wrong: [
        ['Ómega-9', 'Hér var talið að fjær tvítenginu. Hvort þeirra er nær CH₃-endanum?'],
        ['Ómega-3', 'Dragðu númer síðasta tvítengisins frá fjölda kolefna.'],
        ['Ómega-12', 'Þetta er talið frá COOH-endanum. Hvar byrjar ómega-talningin?'],
      ],
    }),
    pick({
      id: 'fitusyra-formula',
      prompt: 'Mettuð fitusýra hefur 14 kolefni. Hver er formúla hennar?',
      hint: 'Í mettaðri keðju eru vetnin tvöfalt fleiri en kolefnin, þegar COOH-hópurinn er talinn með.',
      right: ['C₁₄H₂₈O₂', 'Í keðjunni eru CH₃, tólf CH₂-hópar og COOH: {3 + 24 + 1 = 28} vetni.'],
      wrong: [
        ['C₁₄H₃₀O₂', 'Þetta ætti við ef COOH væri ekki á endanum. Teldu vetnin í hópunum.'],
        ['C₁₄H₂₆O₂', 'Hér vantar tvö vetni. Hvað þýðir það um tvítengi í keðjunni?'],
      ],
    })
  ),
  topic(
    'fats',
    pick({
      id: 'fita-vatn',
      prompt: 'Hve margar vatnssameindir losna þegar glýseról tengist þremur fitusýrum?',
      hint: 'Hve mörg estertengi myndast?',
      right: ['Þrjár', 'Ein vatnssameind losnar fyrir hvert estertengi.'],
      wrong: [
        ['Ein', 'Glýseról hefur þrjá OH-hópa. Hvarfast aðeins einn þeirra?'],
        ['Engin', 'H og OH verða afgangs þegar estertengi myndast. Hvað verður úr þeim?'],
        ['Sex', 'Losna tvær vatnssameindir fyrir hvert tengi?'],
      ],
    }),
    pick({
      id: 'fita-herda',
      prompt:
        'Í fitusameind eru tvær línólsýrur og ein olíusýra. Hve margar H₂-sameindir þarf til að herða hana að fullu?',
      hint: 'Línólsýra hefur tvö tvítengi á milli kolefna og olíusýra eitt.',
      right: ['Fimm', '{2 × 2 + 1 = 5} tvítengi og ein H₂-sameind fer á hvert þeirra.'],
      wrong: [
        ['Þrjár', 'Þetta er fjöldi fitusýranna. Hve mörg eru tvítengin?'],
        ['Átta', 'Hér voru tvítengin í C=O talin með. Bætist vetni á þau?'],
        ['Tíu', 'Ein H₂-sameind dugar á hvert tvítengi.'],
      ],
    }),
    pick({
      id: 'fita-trans',
      prompt: 'Hvers vegna er fita með transfitusýrum fastari en fita með cis-hverfum sömu sýra?',
      hint: 'Hvernig er lögun keðjunnar við cis-tvítengi og við trans-tvítengi?',
      right: [
        'Trans-keðjan er næstum bein og pakkast þéttar',
        'Við cis-tvítengi beygir keðjan og þá verður lengra á milli sameindanna.',
      ],
      wrong: [
        ['Trans-keðjan er mettuð', 'Í báðum er tvítengi. Hvað er ólíkt við það?'],
        ['Trans-keðjan er lengri', 'Kolefnin eru jafnmörg. Hvað er ólíkt í löguninni?'],
      ],
    })
  ),
  topic(
    'lipidKinds',
    pick({
      id: 'flokkur-fosfo',
      prompt: 'Hvaða fituefni er úr glýseróli, tveimur fitusýrum og fosfathópi?',
      hint: 'Annar endi sameindarinnar er hlaðinn. Hvar í frumu kemur það sér vel?',
      right: [
        'Fosfólípíð',
        'Hausinn er hlaðinn og halarnir tveir óskautaðir. Þannig efni mynda frumuhimnur.',
      ],
      wrong: [
        ['Þríglýseríð', 'Í þríglýseríði eru fitusýrurnar þrjár. Hvað er í stað einnar þeirra hér?'],
        ['Vax', 'Vax er úr einni fitusýru og einu löngu alkóhóli. Er glýseról í því?'],
        ['Steri', 'Sterar eru úr fjórum samföstum hringjum. Eru hringir hér?'],
      ],
    }),
    pick({
      id: 'flokkur-steri',
      prompt: 'Hvað einkennir stera eins og kólesteról?',
      hint: 'Hugsaðu um lögun sameindarinnar.',
      right: [
        'Fjórir samfastir kolefnishringir',
        'Hringirnir fjórir eru í öllum sterum. Hliðarhóparnir á þeim eru ólíkir.',
      ],
      wrong: [
        ['Þrjú estertengi við glýseról', 'Þetta á við um þríglýseríð.'],
        ['Langt alkóhól tengt fitusýru', 'Þetta á við um vax.'],
        ['Keðja af glúkósa', 'Þetta á við um fjölsykrur. Kólesteról er fituefni.'],
      ],
    }),
    pick({
      id: 'flokkur-himna',
      prompt: 'Hvernig snúa fosfólípíð í frumuhimnu?',
      hint: 'Vatn er báðum megin við himnuna. Hvor endinn laðast að því?',
      right: [
        'Hausarnir út í vatnið og halarnir inn á við',
        'Lögin eru tvö. Halarnir snúa saman í miðjunni, fjarri vatninu.',
      ],
      wrong: [
        [
          'Halarnir út í vatnið og hausarnir inn á við',
          'Halarnir eru óskautaðir. Laðast vatn að þeim?',
        ],
        ['Hausarnir allir sömu megin', 'Vatn er báðum megin við himnuna. Hvað yrði um halana?'],
      ],
    })
  ),
  topic(
    'soap',
    lye('sapa-palmitin', 'þrípalmitíni', 'C₅₁H₉₈O₆', 30),
    lye('sapa-olein', 'þríóleíni', 'C₅₇H₁₀₄O₆', 120),
    pick({
      id: 'sapa-hvad',
      prompt: 'Hvaða efni myndast þegar þríglýseríð hvarfast við NaOH?',
      hint: 'NaOH klýfur estertengin þrjú. Hvað var hvorum megin við þau?',
      right: [
        'Glýseról og sölt af fitusýrum',
        'Súrefnið verður eftir á glýseróli sem OH. Fitusýrurnar verða að jónum og söltin eru sápan.',
      ],
      wrong: [
        ['Glýseról og fitusýrur', 'Lausnin er basísk. Heldur COOH-hópur H⁺ í henni?'],
        ['Vatn og fosfólípíð', 'Hvarfið klýfur estertengi. Er fosfór í hvarfefnunum?'],
      ],
    })
  ),
  topic(
    'amino',
    pick({
      id: 'amino-oskautud',
      prompt: 'Hver þessara amínósýra er með óskautaða hliðarkeðju?',
      hint: 'Óskautuð hliðarkeðja er aðeins úr C og H.',
      given: lines(
        '{Ile: –CH(CH₃)CH₂CH₃}',
        '{Asn: –CH₂CONH₂}',
        '{Asp: –CH₂COOH}',
        '{Thr: –CH(OH)CH₃}'
      ),
      right: ['Ile', 'Í hliðarkeðjunni eru aðeins C og H og vatn laðast ekki að henni.'],
      wrong: [
        ['Asn', 'Í hliðarkeðjunni er amíð. Myndar það vetnistengi við vatn?'],
        ['Asp', 'Í hliðarkeðjunni er karboxýlhópur. Hvernig er hann við pH 7?'],
        ['Thr', 'Í hliðarkeðjunni er OH-hópur. Myndar hann vetnistengi við vatn?'],
      ],
    }),
    pick({
      id: 'amino-basisk',
      prompt: 'Hver þessara amínósýra er með hliðarkeðju sem ber plús við pH 7?',
      hint: 'Hvaða hópur tekur við H⁺?',
      given: lines('{Lys: –(CH₂)₄NH₂}', '{Glu: –(CH₂)₂COOH}', '{Phe: –CH₂C₆H₅}'),
      right: ['Lys', 'Amínhópurinn tekur við H⁺ og verður NH₃⁺.'],
      wrong: [
        ['Glu', 'Karboxýlhópur missir H⁺ við pH 7. Hver verður hleðslan þá?'],
        ['Phe', 'Hliðarkeðjan er aðeins úr C og H. Getur hún tekið við H⁺?'],
      ],
    }),
    pick({
      id: 'amino-form',
      prompt: 'Hvernig er alanín að mestu við pH 7?',
      hint: 'Hvað gera karboxýlhópur og amínhópur við H⁺ þegar pH er 7?',
      right: [
        'Með NH₃⁺ og COO⁻',
        'Karboxýlhópurinn hefur misst H⁺ og amínhópurinn heldur því. Heildarhleðslan er 0.',
      ],
      wrong: [
        ['Með NH₂ og COOH', 'Karboxýlhópur er sýra. Heldur hann H⁺ við pH 7?'],
        ['Með NH₃⁺ og COOH', 'Þannig er sameindin í mjög súrri lausn.'],
        ['Með NH₂ og COO⁻', 'Þannig er sameindin í mjög basískri lausn.'],
      ],
    })
  ),
  topic(
    'charge',
    pick({
      id: 'hledsla-pi',
      prompt: 'Amínósýra hefur pI 9,7. Hvert fer hún í rafdrætti við pH 7?',
      hint: 'Er pH fyrir ofan eða neðan pI? Þegar pH lækkar bætist H⁺ á sameindina.',
      right: ['Að neikvæða raftroðinu', 'pH er lægra en pI, svo að heildarhleðslan er plús.'],
      wrong: [
        ['Að jákvæða raftroðinu', 'Þá bæri sameindin mínus. Er pH hærra en pI?'],
        ['Hún hreyfist ekki', 'Þetta á við þegar pH er jafnt og pI.'],
      ],
    }),
    pick({
      id: 'hledsla-glu',
      prompt: 'Hver er heildarhleðsla glútamínsýru við pH 7?',
      hint: 'Undir pKₐ heldur hópurinn H⁺. Yfir pKₐ hefur hann misst það.',
      given: lines('{COOH: pKₐ = 2,19}', '{hliðarkeðja: pKₐ = 4,25}', '{NH₃⁺: pKₐ = 9,67}'),
      right: ['−1', 'Báðir karboxýlhóparnir hafa misst H⁺ og bera −1 hvor. Amínhópurinn ber +1.'],
      wrong: [
        ['0', 'Þetta ætti við ef aðeins einn karboxýlhópur væri. Hvað um hliðarkeðjuna?'],
        ['−2', 'Karboxýlhóparnir eru rétt taldir. Hvað um amínhópinn?'],
        ['+1', 'Aðeins amínhópurinn ber plús. Hvað um hina tvo?'],
      ],
    }),
    pick({
      id: 'hledsla-sura',
      prompt: 'pH í lausn valíns er lækkað úr 7 í 1. Hvað gerist?',
      hint: 'Hvor hópurinn getur enn tekið við H⁺?',
      right: [
        'COO⁻ tekur við H⁺ og heildarhleðslan verður +1',
        'Mínusinn hverfur en amínhópurinn er áfram NH₃⁺.',
      ],
      wrong: [
        [
          'NH₃⁺ missir H⁺ og heildarhleðslan verður −1',
          'Mikið er af H⁺ við pH 1. Missir hópur það þá?',
        ],
        [
          'Ekkert, því að heildarhleðslan er alltaf 0',
          'Heildarhleðslan er 0 nálægt pI. Er pH 1 nálægt því?',
        ],
      ],
    })
  ),
  topic(
    'peptide',
    peptideMass('peptid-gvt', 'Gly–Val–Thr', [
      ['Gly', 75],
      ['Val', 117],
      ['Thr', 119],
    ]),
    pick({
      id: 'peptid-rod',
      prompt: 'Hve mörg ólík þrípeptíð er hægt að gera úr einu Ala, einu Gly og einu Ser?',
      hint: 'Peptíð er lesið frá amínendanum, svo að röðin skiptir máli. Skrifaðu raðirnar.',
      right: [
        '6',
        'Þrír kostir eru í fyrsta sæti, tveir í öðru og einn í því þriðja: {3 × 2 × 1 = 6}.',
      ],
      wrong: [
        ['3', 'Þetta er fjöldi amínósýranna. Hve margar raðir má gera úr þeim?'],
        ['1', 'Er Ala–Gly–Ser sama efnið og Ser–Gly–Ala?'],
        ['9', 'Aðeins er ein sameind af hverri tegund. Má nota sömu amínósýruna tvisvar?'],
      ],
    }),
    pick({
      id: 'peptid-tengi',
      prompt: 'Hvaða tengi er peptíðtengi?',
      hint: 'Vatn losnar úr karboxýlhópi annarrar amínósýrunnar og amínhópi hinnar.',
      right: [
        'C–N á milli C=O og NH',
        'Kolefnið úr karboxýlhópi annarrar amínósýru tengist nitri hinnar. Þetta er amíð.',
      ],
      wrong: [
        ['C=O í stofninum', 'C=O var í karboxýlhópnum áður en amínósýrurnar tengdust.'],
        ['N–H í stofninum', 'N–H var í amínhópnum fyrir. Hvaða nýja tengi varð til?'],
        ['S–S á milli tveggja systeina', 'Þetta er brennisteinsbrú og er á milli hliðarkeðja.'],
      ],
    })
  ),
  topic(
    'fold',
    pick({
      id: 'umbrot-annars',
      prompt: 'Hvað heldur α-gormi í próteini saman?',
      hint: 'α-gormur er annars stigs bygging. Kraftarnir eru í stofninum en ekki á milli hliðarkeðja.',
      right: [
        'Vetnistengi á milli C=O og N–H í stofninum',
        'Hvert C=O í gorminum myndar vetnistengi við N–H nokkrum amínósýrum frá.',
      ],
      wrong: [
        [
          'Brennisteinsbrýr á milli systeina',
          'Þær eru á milli hliðarkeðja og halda þriðja stigs byggingu saman.',
        ],
        ['Peptíðtengi', 'Þau halda röðinni saman. Hvað heldur gorminum undnum?'],
        ['Saltbrýr', 'Þær eru á milli hlaðinna hliðarkeðja. Hvað er í stofninum?'],
      ],
    }),
    pick({
      id: 'umbrot-inni',
      prompt: 'Hvaða hliðarkeðjur eru oftast inni í kúlulaga próteini í vatni?',
      hint: 'Vatn er í kringum próteinið. Hvaða hliðarkeðjur forðast það?',
      right: ['Óskautaðar', 'Þær lenda saman fjarri vatninu. Þetta eru vatnsfælin hrif.'],
      wrong: [
        ['Hlaðnar', 'Vatn laðast að hleðslum. Hvar eru þær þá helst?'],
        ['Skautaðar með OH-hóp', 'OH-hópur myndar vetnistengi við vatn. Hvar er hann þá helst?'],
      ],
    }),
    pick({
      id: 'umbrot-suda',
      prompt: 'Hvað breytist ekki þegar prótein afmyndast við suðu?',
      hint: 'Hitinn slítur veika krafta en ekki samgild tengi.',
      right: [
        'Röð amínósýranna',
        'Peptíðtengin eru samgild og halda. Fyrsta stigs bygging er því óbreytt.',
      ],
      wrong: [
        ['Lögun keðjunnar', 'Veiku kraftarnir sem halda löguninni rofna. Hvað verður þá um hana?'],
        ['α-gormar og β-plötur', 'Vetnistengi halda þeim saman. Þola þau suðu?'],
        [
          'Hvernig keðjurnar fjórar í blóðrauða raðast',
          'Veikir kraftar halda keðjunum saman. Hvað verður um þá?',
        ],
      ],
    })
  ),
];
