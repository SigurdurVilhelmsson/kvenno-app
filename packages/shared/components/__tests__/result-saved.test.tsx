import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { savedResults } from '../../utils/results';
import { ResultScreen } from '../Practice';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('the result screen notes its result for Mínar niðurstöður', () => {
  it('under the address it is on, by the section it names', () => {
    render(<ResultScreen title="2. Hraðalögmál" correct={5} total={6} onMenu={() => {}} />);
    render(<ResultScreen title="Kanna" onMenu={() => {}} />);
    const saved = savedResults()[window.location.pathname];
    expect(saved['2. Hraðalögmál']).toMatchObject({ correct: 5, total: 6 });
    expect(Object.keys(saved.Kanna)).toEqual(['day']);
  });

  it('but not one whose name is a picture or a composed heading', () => {
    render(<ResultScreen title={<em>Kanna</em>} onMenu={() => {}} />);
    expect(savedResults()).toEqual({});
  });
});
