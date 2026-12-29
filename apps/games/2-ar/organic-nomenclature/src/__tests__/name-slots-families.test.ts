/**
 * The naming practices' three steps where the molecule holds oxygen: which chain a name
 * is built on when a group decides it, how the group numbers the chain, which chips the
 * name is built from and what a wrong pick is told. Every expectation is read off a
 * structure; no name the engine made is stored here.
 */
import { describe, expect, it } from 'vitest';

import { readFamilies } from '@shared/engine/families';
import { FAMILY_SUFFIX, nameMolecule, numberingsOf } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import { ACIDS_PRACTICE, ALCOHOLS_PRACTICE } from '../data/naming-practice';
import {
  NO_NUMBER,
  bondCount,
  chipLabel,
  describeMarked,
  describeNumbered,
  explainName,
  isRightOrder,
  nameHint,
  numberingStatus,
  orderHint,
  parentHint,
  isRightPick,
  slipsOf,
  traceParent,
  trayFor,
} from '../utils/nameSlots';

const read = (smiles: string) => {
  const mol = parseSmiles(smiles);
  const named = nameMolecule(mol);
  const parent = named.parents[0];
  const order = numberingsOf(mol, parent)[0];
  const tray = trayFor(mol, parent, named.parts);
  const main = readFamilies(mol).principal;
  return { mol, named, parent, order, tray, main, rights: tray.slots.map((slot) => slot.right) };
};

const carbonsOf = (smiles: string) =>
  parseSmiles(smiles)
    .atoms.filter((atom) => atom.element === 'C')
    .map((atom) => atom.id);

/** Where a chip of this kind stands, counting only the slot that holds the group's own. */
const slotOf = (tray: ReturnType<typeof read>['tray'], kind: string, suffix = false) =>
  tray.slots.findIndex((slot) => slot.kind === kind && Boolean(slot.suffix) === suffix);

const withPick = (rights: readonly string[], index: number, pick: string) =>
  rights.map((right, k) => (k === index ? pick : right));

/** One molecule of each kind the two practices pose. */
const ALCOHOL = 'CCC(O)C';
const BRANCHED_ALCOHOL = 'CC(C)CCO';
const DIOL = 'OCC(O)CC';
const ALDEHYDE = 'CCC(C)C=O';
const RING_KETONE = 'CC1CCCC1=O';
const HYDROXY_KETONE = 'CC(O)CC(=O)C';
const ACID = 'CCCC(=O)O';
const ESTER = 'CC(=O)OCC';
const BRANCHED_ESTER = 'CC(C)C(=O)OCC';
const HYDROXY_ACID = 'CC(O)CC(=O)O';
const OXO_ACID = 'CC(=O)CCC(=O)O';

const EVERY = [...ALCOHOLS_PRACTICE.molecules, ...ACIDS_PRACTICE.molecules].map(
  (mol) => mol.smiles
);
const OPENINGS = [ALCOHOLS_PRACTICE.predict.smiles, ACIDS_PRACTICE.predict.smiles];

describe('step 1: the chain the group is on', () => {
  it('never offers an oxygen as part of the chain', () => {
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { mol, named } = read(smiles);
      for (const parent of named.parents) {
        for (const id of parent.atoms) expect(mol.atoms[id].element, smiles).toBe('C');
      }
    }
  });

  it('refuses a chain that leaves the group`s carbon out', () => {
    const { mol, named, parent, main } = read(BRANCHED_ALCOHOL);
    // The three carbons of the branched end: the carbon with OH is left out.
    const marked = new Set(parent.atoms.slice(0, 3));
    const trace = traceParent(mol, named.parents, marked);
    expect(trace.kind).toBe('group-out');
    const first = parentHint(trace, parent, 1, bondCount(mol), main);
    expect(first).toBe(
      'Keðjan sem þú merktir nær ekki yfir kolefnið sem aðalhópurinn er á. Nafnið er byggt á lengstu keðjunni sem aðalhópurinn er á.'
    );
    expect(parentHint(trace, parent, 2, bondCount(mol), main)).toBe(
      `${first} Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni.`
    );
  });

  it('says the group`s own carbon counts where the group is C=O', () => {
    for (const smiles of [ALDEHYDE, ACID, BRANCHED_ESTER, OXO_ACID]) {
      const { mol, named, parent, main } = read(smiles);
      const trace = traceParent(mol, named.parents, new Set(parent.atoms.slice(0, -1)));
      expect(trace.kind, smiles).toBe('group-out');
      expect(parentHint(trace, parent, 1, bondCount(mol), main), smiles).toContain(
        'Kolefnið í hópnum sjálfum telst með í keðjunni.'
      );
    }
    // An alcohol's carbon is no part of the group, so the sentence is left out.
    const { mol, named, parent, main } = read(DIOL);
    const trace = traceParent(mol, named.parents, new Set(parent.atoms.slice(1)));
    expect(trace.kind).toBe('group-out');
    expect(parentHint(trace, parent, 1, bondCount(mol), main)).not.toContain('hópnum sjálfum');
  });

  it('tells a chain that holds the group but is too short its own length, and the right one later', () => {
    const { mol, named, parent, main } = read(ALCOHOL);
    const trace = traceParent(mol, named.parents, new Set(parent.atoms.slice(1)));
    expect(trace).toEqual({ kind: 'short', length: 3 });
    const first = parentHint(trace, parent, 1, bondCount(mol), main);
    expect(first).toBe(
      'Þetta er keðja með 3 kolefnum, en aðalhópurinn er á lengri keðju. Keðja má beygja fyrir horn: það skiptir ekki máli hvernig hún er teiknuð.'
    );
    expect(first).not.toContain('4');
    expect(parentHint(trace, parent, 2, bondCount(mol), main)).toContain(
      'Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni.'
    );
  });

  it('refuses carbons marked on both sides of an ester`s oxygen', () => {
    for (const smiles of [ESTER, BRANCHED_ESTER, ACIDS_PRACTICE.predict.smiles]) {
      const { mol, named, parent, main } = read(smiles);
      const all = carbonsOf(smiles);
      expect(all.length).toBeGreaterThan(parent.atoms.length);
      // Every carbon of the acid's part and the first of the other part.
      const outside = all.filter((id) => !parent.atoms.includes(id));
      const bonded = (a: number, b: number) =>
        mol.bonds.some((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a));
      const beyond = outside.filter((id) =>
        mol.atoms.some(
          (atom) =>
            atom.element === 'O' &&
            bonded(atom.id, id) &&
            parent.atoms.some((c) => bonded(atom.id, c))
        )
      );
      expect(beyond, smiles).toHaveLength(1);
      const trace = traceParent(mol, named.parents, new Set([...parent.atoms, ...beyond]));
      expect(trace.kind, smiles).toBe('across-oxygen');
      expect(parentHint(trace, parent, 1, bondCount(mol), main)).toBe(
        'Súrefnið á milli kolefnanna slítur keðjuna í tvo hluta. Nafnið er byggt á hlutanum sem C=O er í, og hinn hlutinn er nefndur sér, fremst í nafninu.'
      );
    }
  });

  it('builds on a ring that carries the group, and says so', () => {
    const { mol, named, parent, main } = read(RING_KETONE);
    expect(parent.kind).toBe('ring');
    const short = traceParent(mol, named.parents, new Set(parent.atoms.slice(1)));
    expect(short.kind).toBe('ring-wanted');
    const first = parentHint(short, parent, 1, bondCount(mol), main);
    expect(first).toBe(
      'Í sameindinni er hringur og aðalhópurinn er á honum. Nafnið er byggt á keðjunni eða hringnum sem aðalhópurinn er á.'
    );
    expect(parentHint(short, parent, 2, bondCount(mol), main)).toBe(
      `${first} Hringurinn hefur 5 kolefni og nafnið er byggt á honum.`
    );
    const all = traceParent(mol, named.parents, new Set(carbonsOf(RING_KETONE)));
    expect(all.kind).toBe('ring-extra');
  });
});

describe('step 2: the group decides the numbering', () => {
  it('has one right numbering for every molecule posed, the group`s carbon lowest', () => {
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { mol, parent, order } = read(smiles);
      expect(numberingsOf(mol, parent), smiles).toHaveLength(1);
      expect(isRightOrder(mol, parent, order), smiles).toBe(true);
      if (parent.kind === 'chain') {
        expect(isRightOrder(mol, parent, [...order].reverse()), smiles).toBe(false);
      }
    }
  });

  it('says where the group stands, before the side group', () => {
    expect(numberingStatus(...at(BRANCHED_ALCOHOL))).toBe(
      'Talið frá þessum enda er aðalhópurinn á kolefni 1 og hliðarhópurinn er tengdur við kolefni 3.'
    );
    expect(numberingStatus(...at(DIOL))).toBe(
      'Talið frá þessum enda eru aðalhóparnir á kolefnum 1 og 2.'
    );
    expect(numberingStatus(...at(RING_KETONE))).toBe(
      'Með þessari númeringu er aðalhópurinn á kolefni 1 og hliðarhópurinn er tengdur við kolefni 2.'
    );
  });

  it('tells a numbering from the wrong end the rule, with the number it gave the group', () => {
    const wrong = (smiles: string) => {
      const { mol, parent, order } = read(smiles);
      return orderHint(mol, parent, [...order].reverse());
    };
    expect(wrong(ALCOHOL)).toBe(
      'Með þessari númeringu er aðalhópurinn á kolefni 3. Keðjan er númeruð þannig að aðalhópurinn fái lægstu mögulegu tölu.'
    );
    expect(wrong(DIOL)).toBe(
      'Með þessari númeringu eru aðalhóparnir á kolefnum 3 og 4. Keðjan er númeruð þannig að aðalhóparnir fái lægstu mögulegu tölur.'
    );
    // The group wins over the side group: 2-metýl would be the lower number for the branch.
    const { mol, parent, order } = read(ALCOHOLS_PRACTICE.predict.smiles);
    const other = [...order].reverse();
    expect(isRightOrder(mol, parent, other)).toBe(false);
    expect(orderHint(mol, parent, other)).toContain('er aðalhópurinn á kolefni 4.');
  });
});

function at(smiles: string) {
  const { mol, parent, order } = read(smiles);
  return [mol, parent, order] as const;
}

describe('step 3: the slots of a name with a group', () => {
  const shape = (smiles: string) =>
    read(smiles).tray.slots.map(
      (slot) => `${slot.kind}${slot.suffix ? '/suffix' : ''}:${chipLabel(slot.right)}`
    );

  it('ends on the group`s number and its ending, after the chain`s own ending', () => {
    expect(shape(ALCOHOL)).toEqual(['stem:bút', 'ending:an', 'locants/suffix:2', 'suffix:ól']);
    expect(shape(DIOL)).toEqual(['stem:bút', 'ending:an', 'locants/suffix:1,2', 'suffix:díól']);
    expect(shape(ALDEHYDE)).toEqual([
      'locants:2',
      'group:metýl',
      'stem:bút',
      'ending:an',
      'locants/suffix:engin tala',
      'suffix:al',
    ]);
    expect(shape(RING_KETONE)).toEqual([
      'locants:2',
      'group:metýl',
      'stem:hringpent',
      'ending:an',
      'locants/suffix:engin tala',
      'suffix:on',
    ]);
  });

  it('opens an ester`s name on the group beyond the oxygen', () => {
    expect(shape(ESTER)).toEqual([
      'alkyl:etýl',
      'stem:et',
      'ending:an',
      'locants/suffix:engin tala',
      'suffix:at',
    ]);
    expect(shape(BRANCHED_ESTER).slice(0, 3)).toEqual(['alkyl:etýl', 'locants:2', 'group:metýl']);
  });

  it('writes a number for the group only where its place is not given', () => {
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { tray, main, parent } = read(smiles);
      const number = tray.slots[slotOf(tray, 'locants', true)];
      const placed = main === 'alcohol' || (main === 'ketone' && parent.kind === 'chain');
      expect(number.right !== NO_NUMBER, smiles).toBe(placed);
    }
  });

  it('offers every family`s ending, so the tray does not give the family away', () => {
    // The five families of these two practices; the endings of a nitrogen's two are offered
    // only where one of them is right.
    const all = ['al', 'at', 'on', 'sýra', 'ól'];
    expect(all.every((ending) => Object.values(FAMILY_SUFFIX).includes(ending))).toBe(true);
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { tray } = read(smiles);
      const chips = tray.chips[slotOf(tray, 'suffix')];
      expect(chips.length, smiles).toBe(5);
      const single = chips.filter((chip) => all.includes(chip));
      // The diol trades one family for its own counted ending.
      expect(single.length, smiles).toBeGreaterThanOrEqual(4);
      expect(new Set(chips).size).toBe(chips.length);
    }
    const diol = read(DIOL);
    expect(diol.tray.chips[slotOf(diol.tray, 'suffix')]).toEqual([
      'ól',
      'díól',
      'al',
      'on',
      'sýra',
    ]);
  });

  it('always offers `engin tala` for the group`s number, and a wrong number beside the right', () => {
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { tray } = read(smiles);
      const index = slotOf(tray, 'locants', true);
      const chips = tray.chips[index];
      expect(chips, smiles).toContain(NO_NUMBER);
      expect(chips, smiles).toContain(tray.slots[index].right);
      expect(chips.length, smiles).toBeGreaterThanOrEqual(3);
    }
  });

  it('offers hýdroxý and oxó among the side groups only where the molecule has one', () => {
    for (const smiles of EVERY) {
      const { tray } = read(smiles);
      const index = slotOf(tray, 'group');
      if (index < 0) continue;
      const chips = tray.chips[index];
      const gives = ['hýdroxý', 'oxó'].includes(tray.slots[index].right);
      expect(chips.includes('hýdroxý'), smiles).toBe(gives);
      expect(chips.includes('oxó'), smiles).toBe(gives);
    }
  });
});

describe('what a wrong pick is told', () => {
  it('names the slip in the group`s ending and number', () => {
    const slip = (smiles: string, kind: string, suffix: boolean, pick: string) => {
      const { tray, rights } = read(smiles);
      return slipsOf(tray.slots, withPick(rights, slotOf(tray, kind, suffix), pick));
    };
    expect(slip(ALCOHOL, 'suffix', false, 'al')).toEqual(['suffix']);
    expect(slip(DIOL, 'suffix', false, 'ól')).toEqual(['suffix-count']);
    expect(slip(DIOL, 'locants', true, '1')).toEqual(['suffix-number-each']);
    expect(slip(DIOL, 'locants', true, '3,4')).toEqual(['suffix-numbers']);
    expect(slip(ALCOHOL, 'locants', true, NO_NUMBER)).toEqual(['suffix-number-missing']);
    expect(slip(ALCOHOL, 'locants', true, '3')).toEqual(['suffix-numbers']);
    expect(slip(ALDEHYDE, 'locants', true, '1')).toEqual(['suffix-no-number']);
    expect(slip(ACID, 'locants', true, '4')).toEqual(['suffix-no-number']);
    expect(slip(ESTER, 'alkyl', false, 'metýl')).toEqual(['alkyl']);
    expect(slip(HYDROXY_KETONE, 'group', false, 'oxó')).toEqual(['group']);
  });

  it('words each slip as a rule', () => {
    const hint = (smiles: string, kind: string, suffix: boolean, pick: string) => {
      const { tray, rights, parent } = read(smiles);
      return nameHint(parent, tray.slots, withPick(rights, slotOf(tray, kind, suffix), pick));
    };
    expect(hint(ALCOHOL, 'suffix', false, 'on')).toBe(
      'Það sem stendur aftast í nafninu ræðst af aðalhópnum: -ól fyrir OH-hóp, -al fyrir C=O á enda keðju, -on fyrir C=O inni í keðju eða hring, -sýra fyrir COOH og -at fyrir ester, þar sem kolefni er komið í stað vetnisins í COOH.'
    );
    expect(hint(DIOL, 'suffix', false, 'ól')).toBe(
      'Þegar aðalhópurinn kemur fyrir oftar en einu sinni segir forskeyti framan við endinguna hans hve oft: dí- fyrir tvo, trí- fyrir þrjá.'
    );
    expect(hint(DIOL, 'locants', true, '1')).toBe('Hver OH-hópur fær sína tölu.');
    expect(hint(ALCOHOL, 'locants', true, NO_NUMBER)).toBe(
      'Aðalhópurinn fær tölu kolefnisins sem hann er á. Talan stendur beint framan við það sem hann bætir við nafnið.'
    );
    expect(hint(ALCOHOL, 'locants', true, '3')).toBe(
      'Talan aftast í nafninu segir á hvaða kolefni aðalhópurinn er. Lestu hana af tölunum á myndinni.'
    );
    expect(hint(ACID, 'locants', true, '1')).toBe(
      'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Hópur sem getur aðeins verið á enda keðju er alltaf á kolefni 1.'
    );
    expect(hint(RING_KETONE, 'locants', true, '2')).toBe(
      'Talan aftast í nafninu segir á hvaða kolefni aðalhópurinn er. Í hring er númerað frá kolefninu sem hann er á.'
    );
    expect(hint(ESTER, 'alkyl', false, 'própýl')).toBe(
      'Fremsti hluti nafnsins er hópurinn hinum megin við súrefnið, sá sem C=O er ekki í. Nafn hans ræðst af fjölda kolefna í honum (metýl eitt, etýl tvö, própýl þrjú, bútýl fjögur) og hann fær enga tölu.'
    );
    expect(hint(OXO_ACID, 'group', false, 'hýdroxý')).toBe(
      'Virknihópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: OH-hópur heitir þá hýdroxý og =O oxó.'
    );
  });

  it('adds the order of the families where two different groups meet', () => {
    const order =
      'Þegar virknihóparnir eru ólíkir ræður sá sem er aftar í þessari röð: alkóhól, ketón, aldehýð, ester, karboxýlsýra.';
    for (const smiles of EVERY) {
      const { tray, rights, parent } = read(smiles);
      const index = slotOf(tray, 'suffix');
      const wrong = tray.chips[index].find(
        (chip) => chip !== rights[index] && !chip.endsWith(rights[index])
      )!;
      const said = nameHint(parent, tray.slots, withPick(rights, index, wrong));
      const two = [HYDROXY_KETONE, HYDROXY_ACID, OXO_ACID].includes(smiles);
      expect(said.includes(order), smiles).toBe(two);
    }
  });

  it('never says the name, and never singles out the right chip, on a first wrong pick', () => {
    for (const smiles of [...EVERY, ...OPENINGS]) {
      const { tray, rights, parent, named } = read(smiles);
      tray.slots.forEach((slot, index) => {
        for (const chip of tray.chips[index]) {
          if (isRightPick(slot, chip)) continue;
          const said = nameHint(parent, tray.slots, withPick(rights, index, chip));
          const where = `${smiles} slot ${index} <- ${chipLabel(chip)}`;
          expect(said.length, where).toBeGreaterThan(0);
          expect(said.toLowerCase(), where).not.toContain(named.name.toLowerCase());
          // A number chip's hint sends the student to the drawing, never to the number.
          if (slot.kind === 'locants' && slot.right !== NO_NUMBER) {
            expect(said, where).not.toMatch(new RegExp(`(^|[^0-9])${slot.right}([^0-9]|$)`));
          }
        }
      });
    }
  });
});

describe('the explanation with the answer', () => {
  const explain = (smiles: string) => {
    const { mol, parent, named } = read(smiles);
    return explainName(mol, parent, named.parts);
  };

  it('names the chain, the group and its ending, then the number', () => {
    expect(explain(ALCOHOL)).toBe(
      'Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni: bútan. Aðalhópurinn er OH-hópur, svo að nafnið endar á -ól. Hann er á kolefni 2.'
    );
    expect(explain(DIOL)).toBe(
      'Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni: bútan. Aðalhóparnir eru OH-hópar á kolefnum 1 og 2, svo að nafnið endar á -díól.'
    );
  });

  it('says why no number is written for a group whose place is given', () => {
    expect(explain(ALDEHYDE)).toContain(
      'Aðalhópurinn er C=O á enda keðjunnar, svo að nafnið endar á -al. Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.'
    );
    expect(explain(ACID)).toBe(
      'Lengsta keðjan sem aðalhópurinn er á hefur 4 kolefni: bútan. Aðalhópurinn er COOH, svo að nafnið endar á -sýra. Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.'
    );
    expect(explain(RING_KETONE)).toBe(
      'Nafnið er byggt á hringnum, því að aðalhópurinn er á honum. Hann hefur 5 kolefni: hringpentan. Aðalhópurinn er C=O inni í hringnum, svo að nafnið endar á -on. Í hring er númerað frá kolefninu sem hann er á, svo að talan er óþörf. Hliðarhópurinn er 2-metýl.'
    );
  });

  it('says where an ester`s two parts come from', () => {
    expect(explain(ESTER)).toBe(
      'Lengsta keðjan sem aðalhópurinn er á hefur 2 kolefni: etan. Aðalhópurinn er COOH þar sem kolefni er komið í stað vetnisins, svo að nafnið endar á -at. Kolefnið í C=O er númer 1 og talan er ekki skrifuð. Hópurinn hinum megin við súrefnið, etýl, stendur fremst í nafninu og fær enga tölu.'
    );
  });

  it('names the group that gives way, and why it is a side group', () => {
    expect(explain(HYDROXY_KETONE)).toContain(
      'Hann er á kolefni 2. Hliðarhópurinn er 4-hýdroxý. OH-hópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: hýdroxý.'
    );
    expect(explain(OXO_ACID)).toContain(
      'Hliðarhópurinn er 4-oxó. C=O sem víkur fyrir aðalhópnum er nefnt sem hliðarhópur: oxó.'
    );
  });
});

describe('what is said of the drawing to someone who cannot see it', () => {
  const marked = (smiles: string) => {
    const { mol, parent } = read(smiles);
    return describeMarked(mol, parent);
  };
  const numbered = (smiles: string) => describeNumbered(...at(smiles));

  it('says what oxygen is on the chain without naming the family', () => {
    expect(marked(ALCOHOL)).toBe('Keðjan er merkt, 4 kolefni. OH-hópur er tengdur við keðjuna.');
    expect(marked(DIOL)).toBe(
      'Keðjan er merkt, 4 kolefni. Tveir OH-hópar eru tengdir við keðjuna.'
    );
    expect(marked(ACID)).toBe(
      'Keðjan er merkt, 4 kolefni. Tvítengt súrefni og OH-hópur eru tengd við keðjuna.'
    );
    expect(marked(ESTER)).toBe(
      'Keðjan er merkt, 2 kolefni. Tvítengt súrefni er tengt við keðjuna, og annað súrefni tengir það kolefni við hóp með tveimur kolefnum.'
    );
    expect(marked(RING_KETONE)).toBe(
      'Hringurinn er merktur, 5 kolefni. Hliðarhópur með einu kolefni er tengdur við hringinn. Tvítengt súrefni er tengt við hringinn.'
    );
    for (const smiles of [...EVERY, ...OPENINGS]) {
      for (const family of ['alkóhól', 'aldehýð', 'ketón', 'karboxýlsýr', 'ester']) {
        expect(marked(smiles).toLowerCase(), smiles).not.toContain(family);
        expect(numbered(smiles).toLowerCase(), smiles).not.toContain(family);
      }
    }
  });

  it('says which carbon each oxygen is on once the chain is numbered', () => {
    expect(numbered(DIOL)).toBe(
      'Keðjan er merkt og númeruð, 4 kolefni. OH-hópur er tengdur við kolefni 1. OH-hópur er tengdur við kolefni 2.'
    );
    expect(numbered(HYDROXY_KETONE)).toBe(
      'Keðjan er merkt og númeruð, 5 kolefni. OH-hópur er tengdur við kolefni 4. Tvítengt súrefni er tengt við kolefni 2.'
    );
    expect(numbered(ESTER)).toBe(
      'Keðjan er merkt og númeruð, 2 kolefni. Tvítengt súrefni er tengt við kolefni 1, og annað súrefni tengir það kolefni við hóp með tveimur kolefnum.'
    );
  });
});
