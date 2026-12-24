/**
 * A fixed number of places for work that must not all run at once. Whoever finds them taken waits
 * in line, and is served in the order they came.
 */

/** The line was as long as it may get, so the caller was turned away. */
export class LineFull extends Error {
  constructor() {
    super('The line is full');
    this.name = 'LineFull';
  }
}

interface Waiting {
  start: () => void;
  /** Told how many wait before this one, on joining the line and each time that changes. */
  ahead?: (count: number) => void;
}

export class Turns {
  private running = 0;
  private readonly line: Waiting[] = [];

  /**
   * @param atOnce      how many may run at the same time
   * @param longestLine how many may wait; one more is refused with `LineFull`
   */
  constructor(
    private readonly atOnce: number,
    private readonly longestLine = Infinity
  ) {}

  /** How many are waiting for a place. */
  get waiting(): number {
    return this.line.length;
  }

  /** Whether the next caller gets a place at once. */
  get free(): boolean {
    return this.running < this.atOnce;
  }

  /** Whether the next caller would be turned away. */
  get full(): boolean {
    return this.running >= this.atOnce && this.line.length >= this.longestLine;
  }

  /** Tell everyone from place `from` on where they now stand. */
  private moved(from: number): void {
    for (let at = from; at < this.line.length; at += 1) this.line[at].ahead?.(at);
  }

  /**
   * Wait for a place. The function returned gives the place back, and must be called.
   *
   * @param signal leaves the line when it aborts; the promise then rejects with the signal's reason
   * @param ahead  called only by a caller who must wait: with how many wait before it, when it
   *               joins the line and each time the line before it gets shorter
   */
  async take(signal?: AbortSignal, ahead?: (count: number) => void): Promise<() => void> {
    if (signal?.aborted) throw signal.reason;
    if (this.running < this.atOnce) {
      this.running += 1;
    } else {
      if (this.line.length >= this.longestLine) throw new LineFull();
      await new Promise<void>((resolve, reject) => {
        const entry: Waiting = {
          start: () => {
            signal?.removeEventListener('abort', leave);
            resolve();
          },
          ahead,
        };
        const leave = () => {
          const at = this.line.indexOf(entry);
          if (at !== -1) {
            this.line.splice(at, 1);
            this.moved(at);
          }
          reject(signal?.reason);
        };
        signal?.addEventListener('abort', leave, { once: true });
        this.line.push(entry);
        ahead?.(this.line.length - 1);
      });
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.line.shift();
      // The place goes straight to whoever waited longest, so the count stays as it is.
      if (next) {
        next.start();
        this.moved(0);
      } else {
        this.running -= 1;
      }
    };
  }
}
