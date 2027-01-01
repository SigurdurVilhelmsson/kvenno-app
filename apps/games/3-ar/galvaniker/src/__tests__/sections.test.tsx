// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { checkSections, openSection, setUpPlay, type SectionCase } from '@shared/testing/sections';

import { BilunScreen } from '../components/BilunScreen';
import { KeridScreen } from '../components/KeridScreen';
import { KerritunScreen } from '../components/KerritunScreen';
import { KerspennaScreen } from '../components/KerspennaScreen';
import { NernstScreen } from '../components/NernstScreen';
import { OxararScreen } from '../components/OxararScreen';
import { RafhlodurScreen } from '../components/RafhlodurScreen';
import { TaeringScreen } from '../components/TaeringScreen';
import { BILUN_ITEMS } from '../data/bilun';
import { KERID_ITEMS } from '../data/kerid';
import { KERRITUN_ITEMS } from '../data/kerritun';
import { KERSPENNA_ITEMS } from '../data/kerspenna';
import { NERNST_ITEMS } from '../data/nernst';
import { OXARAR_ITEMS } from '../data/oxarar';
import { RAFHLODUR_ITEMS } from '../data/rafhlodur';
import { TAERING_ITEMS } from '../data/taering';
import { answerLine, setLine } from './play';

/** Every counted section played through its real buttons. */

setUpPlay();

const SECTIONS: readonly SectionCase[] = [
  { name: 'Kerið', Section: KeridScreen, items: KERID_ITEMS, taught: true },
  { name: 'Kerritun', Section: KerritunScreen, items: KERRITUN_ITEMS, taught: true },
  { name: 'Oxarar', Section: OxararScreen, items: OXARAR_ITEMS, taught: true },
  { name: 'Kerspenna', Section: KerspennaScreen, items: KERSPENNA_ITEMS, taught: true },
  { name: 'Nernst', Section: NernstScreen, items: NERNST_ITEMS, taught: true },
  { name: 'Tæring', Section: TaeringScreen, items: TAERING_ITEMS, taught: true },
  {
    name: 'Rafhlöður og efnarafalar',
    Section: RafhlodurScreen,
    items: RAFHLODUR_ITEMS,
    taught: true,
  },
  { name: 'Bilun', Section: BilunScreen, items: BILUN_ITEMS, taught: false },
];

const open = (section: SectionCase) => openSection(section, answerLine);

checkSections(SECTIONS, answerLine);

describe('a typed answer', () => {
  const at = (id: string) => {
    const game = open(SECTIONS[3]);
    for (const item of KERSPENNA_ITEMS) {
      if (item.id === id) return game;
      game.enter(item);
      game.press('Athuga');
      game.next();
    }
    throw new Error(id);
  };

  it('that is not a number is asked for again, with no try used', () => {
    const game = open(SECTIONS[3]);
    fireEvent.change(game.ui.getByRole('textbox'), { target: { value: 'eitt' } });
    game.press('Athuga');
    expect(game.verdict()).toBe('');
    expect(game.ui.getByRole('alert').textContent).toContain('Skrifaðu tölu í reitinn');
    game.enter(KERSPENNA_ITEMS[0], false);
    expect(game.ui.queryByRole('alert')).toBeNull();
    game.press('Athuga');
    expect(game.has('Reyna aftur')).toBe(true);
  });

  it('with a power of ten needs both of its fields', () => {
    const game = at('k-ni-sn');
    const check = game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    const [mantissa, power] = game.ui.getAllByRole('textbox');
    fireEvent.change(mantissa, { target: { value: '1,1' } });
    expect(check.disabled).toBe(true);
    fireEvent.change(power, { target: { value: '4' } });
    expect(check.disabled).toBe(false);
    game.press('Athuga');
    expect(game.verdict()).toContain('Rétt!');
  });
});

describe('a line of kerritun', () => {
  const line = (game: ReturnType<typeof open>) =>
    game.container.querySelector('[data-line]')!.textContent;
  const atFirst = () => {
    const game = open(SECTIONS[1]);
    game.enter(KERRITUN_ITEMS[0]);
    game.press('Athuga');
    game.next();
    return game;
  };

  it('uses each substance once and a sign as often as it is pressed', () => {
    const game = atFirst();
    setLine(game.container, ['Zn', '|', 'Zn', '|']);
    expect(line(game)).toBe('Zn | |');
    game.press('Taka síðasta');
    expect(line(game)).toBe('Zn |');
    setLine(game.container, []);
    expect(line(game)).toContain('Ýttu á');
  });

  it('can be checked once four substances stand in it, and is held while it is judged', () => {
    const game = atFirst();
    const check = () => game.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    setLine(game.container, ['Cu', '|', 'Cu²⁺', '||', 'Zn²⁺']);
    expect(check().disabled).toBe(true);
    game.press('eitt strik');
    game.press('Zn');
    expect(check().disabled).toBe(false);
    game.press('Athuga');
    expect(game.verdict()).toContain('röðin er öfug');
    game.press('Taka síðasta');
    expect(line(game)).toBe('Cu | Cu²⁺ || Zn²⁺ | Zn');
  });

  it('is read out with the names of its signs', () => {
    const game = atFirst();
    setLine(game.container, ['Zn', '|', 'Zn²⁺', '||']);
    expect(game.ui.getByRole('status', { name: 'Zn eitt strik Zn²⁺ tvö strik' })).toBeTruthy();
  });
});
