/**
 * `Turns`: a fixed number of places, a line for the rest, and each one in line told where it
 * stands. The lab reports route reads at most a few reports at once through it.
 */
import { describe, expect, it } from 'vitest';

import { LineFull, Turns } from '../lib/turns.js';

/** Let every promise that is ready run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('Turns', () => {
  it('gives out its places at once and makes the next caller wait', async () => {
    const turns = new Turns(2);
    const first = await turns.take();
    await turns.take();
    expect(turns.free).toBe(false);

    let third = false;
    const waiting = turns.take().then((release) => {
      third = true;
      return release;
    });
    await settle();
    expect(third).toBe(false);
    expect(turns.waiting).toBe(1);

    first();
    await waiting;
    expect(third).toBe(true);
    expect(turns.waiting).toBe(0);
  });

  it('serves those in line in the order they came', async () => {
    const turns = new Turns(1);
    const release = await turns.take();
    const order: string[] = [];
    const a = turns.take().then((done) => (order.push('a'), done));
    const b = turns.take().then((done) => (order.push('b'), done));
    release();
    (await a)();
    (await b)();
    expect(order).toEqual(['a', 'b']);
  });

  it('frees a place when the last one in is done, and only once', async () => {
    const turns = new Turns(1);
    const release = await turns.take();
    release();
    release();
    expect(turns.free).toBe(true);
    await turns.take();
    expect(turns.free).toBe(false);
  });

  it('turns away one more than the line may hold', async () => {
    const turns = new Turns(1, 1);
    await turns.take();
    void turns.take();
    await settle();
    expect(turns.full).toBe(true);
    await expect(turns.take()).rejects.toBeInstanceOf(LineFull);
  });

  it('tells each one in line how many wait before it, again as the line moves', async () => {
    const turns = new Turns(1);
    const release = await turns.take();
    const a: number[] = [];
    const b: number[] = [];
    const c: number[] = [];
    const first = turns.take(undefined, (ahead) => a.push(ahead));
    const second = turns.take(undefined, (ahead) => b.push(ahead));
    const third = turns.take(undefined, (ahead) => c.push(ahead));
    await settle();
    expect([a, b, c]).toEqual([[0], [1], [2]]);

    release();
    const done = await first;
    expect([a, b, c]).toEqual([[0], [1, 0], [2, 1]]);

    done();
    (await second)();
    (await third)();
    expect([a, b, c]).toEqual([[0], [1, 0], [2, 1, 0]]);
  });

  it('tells nothing to a caller who gets a place at once', async () => {
    const turns = new Turns(1);
    const told: number[] = [];
    await turns.take(undefined, (ahead) => told.push(ahead));
    expect(told).toEqual([]);
  });

  it('lets one who gives up leave the line, and moves those behind it up', async () => {
    const turns = new Turns(1);
    const release = await turns.take();
    const leaving = new AbortController();
    const gone = turns.take(leaving.signal);
    const behind: number[] = [];
    const next = turns.take(undefined, (ahead) => behind.push(ahead));
    await settle();

    leaving.abort(new Error('gone'));
    await expect(gone).rejects.toThrow('gone');
    expect(turns.waiting).toBe(1);
    expect(behind).toEqual([1, 0]);

    release();
    (await next)();
    expect(turns.free).toBe(true);
  });

  it('refuses a caller who had already given up', async () => {
    const turns = new Turns(1);
    await expect(turns.take(AbortSignal.abort(new Error('gone')))).rejects.toThrow('gone');
    expect(turns.free).toBe(true);
  });
});
