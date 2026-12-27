/**
 * What the visitor report counts, and what it keeps of the visitor. The site answers any address
 * with its front page, so its log is mostly scanners and the parts each page loads; and many of
 * the visitors are students, so no address of theirs may reach GoAccess, whose database outlives
 * the log.
 *
 * Every test runs the real program on a small log, with a stand-in for `goaccess` that only
 * writes down the lines it was given.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const REPO = resolve(__dirname, '../..');
const PROGRAM = join(REPO, 'scripts/traffic/kvenno-traffic.py');

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const PHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22G86 [FBAN/FBIOS;FBAV/540.0.0]';

interface Request {
  path: string;
  ip?: string;
  day?: string;
  method?: string;
  status?: number;
  referer?: string;
  agent?: string;
}

let root: string;

const line = ({
  path,
  ip = '192.0.2.7',
  day = '26/Dec/2026',
  method = 'GET',
  status = 200,
  referer = '-',
  agent = CHROME,
}: Request) =>
  `${ip} - - [${day}:10:00:00 +0000] "${method} ${path} HTTP/2.0" ${status} 512 "${referer}" "${agent}"`;

/** What GoAccess is given for these requests, those of a log shared with other sites first. */
function counted(requests: Request[], shared: Request[] = []) {
  writeFileSync(join(root, 'access.log'), requests.map(line).join('\n') + '\n');
  writeFileSync(join(root, 'shared.log'), shared.map(line).join('\n') + '\n');
  const given = join(root, 'given');
  rmSync(given, { force: true });
  const run = spawnSync(
    'python3',
    [
      PROGRAM,
      ...['--log', join(root, 'access.log*')],
      ...['--shared', join(root, 'shared.log*')],
      ...['--state', join(root, 'state')],
    ],
    {
      env: {
        ...process.env,
        PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}`,
        GIVEN: given,
      },
      encoding: 'utf8',
    }
  );
  expect(run.stderr).toBe('');
  expect(run.status).toBe(0);
  if (run.stdout.startsWith('No visits')) return [];
  return readFileSync(given, 'utf8')
    .trim()
    .split('\n')
    .map((text) => {
      const [, visitor, path, referer] =
        /^(\S+) .*"GET (\S+) HTTP\/1\.1" \d+ \d+ "([^"]*)"/.exec(text) ?? [];
      return { visitor, path, referer };
    });
}

const paths = (...requests: Request[]) => counted(requests).map(({ path }) => path);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'traffic-test-'));
  mkdirSync(join(root, 'bin'));
  const goaccess = join(root, 'bin/goaccess');
  writeFileSync(
    goaccess,
    '#!/bin/bash\ncat >"$GIVEN"\nfor a in "$@"; do case "$a" in --output=*) echo report >"${a#--output=}";; esac; done\n'
  );
  chmodSync(goaccess, 0o755);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('what the visitor report counts', () => {
  it('counts pages, PDFs and recordings', () => {
    const own = [
      '/',
      '/efnafraedi',
      '/efnafraedi/1-ar/games/molmassi.html',
      '/islenskubraut/spjald/dyr',
      '/islenskubraut/spjold/spjald-dyr-A1.pdf',
      '/islenskubraut/hljod/0a1b.mp3',
    ];
    expect(paths(...own.map((path) => ({ path })))).toEqual(own);
  });

  it('leaves out what a page loads, scanners, programs and refused requests', () => {
    expect(
      paths(
        { path: '/assets/index-abc.js' },
        { path: '/efnafraedi/2-ar/games/assets/vsepr-geometry/vsepr-geometry-abc.css' },
        { path: '/islenskubraut/myndir/2456.png' },
        { path: '/wp-login.php' },
        { path: '/efnafraedi/wp-login.php' },
        { path: '/.env' },
        { path: '/api/lab-reports/assess', method: 'POST' },
        { path: '/efnafraedi/1-ar/games/jafna-jofnur.html', status: 301 },
        { path: '/islenskubraut/hljod/0000.mp3', status: 404 },
        { path: '/', agent: 'facebookexternalhit/1.1' },
        { path: '/', agent: 'Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)' },
        { path: '/', agent: '-' }
      )
    ).toEqual([]);
  });

  it('leaves out the scraper that poses as an iPhone, and what follows the redirect to https', () => {
    const iphone = (version: string) =>
      `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1`;
    expect(
      paths(
        { path: '/', agent: iphone('13_2_3') },
        { path: '/', referer: 'http://kvenno.app/' },
        { path: '/', referer: 'http://www.kvenno.app' },
        { path: '/efnafraedi', agent: iphone('13_2') },
        { path: '/islenskubraut', referer: 'https://kvenno.app/' }
      )
    ).toEqual(['/efnafraedi', '/islenskubraut']);
  });

  it('gives a page one name', () => {
    expect(
      paths(
        { path: '/efnafraedi/1-ar/' },
        { path: '/efnafraedi/1-ar/games/' },
        { path: '/efnafraedi/1-ar?x=1' }
      )
    ).toEqual(['/efnafraedi/1-ar', '/efnafraedi/1-ar', '/efnafraedi/1-ar']);
  });

  it('knows a visit from Facebook by the mark on the link, and leaves out our own links', () => {
    const visits = counted([
      { path: '/?fbclid=IwAR0', agent: PHONE },
      { path: '/', referer: 'https://l.facebook.com/' },
      { path: '/efnafraedi', referer: 'https://kvenno.app/' },
      { path: '/efnafraedi', referer: 'https://kvenno.app.example.com/' },
    ]);
    expect(visits.map(({ referer }) => referer)).toEqual([
      'https://www.facebook.com/',
      'https://l.facebook.com/',
      '-',
      'https://kvenno.app.example.com/',
    ]);
  });

  it("does not count another site's front page from a log they share", () => {
    const shared = [
      { path: '/', ip: '192.0.2.1' },
      { path: '/assets/index-abc.js', ip: '192.0.2.1', referer: 'https://kvenno.app/' },
      { path: '/', ip: '192.0.2.2' },
      { path: '/assets/app.js', ip: '192.0.2.2', referer: 'https://example.com/' },
      { path: '/islenskubraut', ip: '192.0.2.3' },
      { path: '/', ip: '192.0.2.4', referer: 'http://kvenno.app/' },
    ];
    const own = [{ path: '/efnafraedi', ip: '192.0.2.1' }];
    const visits = counted(own, shared);
    expect(visits.map(({ path }) => path)).toEqual(['/', '/islenskubraut', '/efnafraedi']);
    // One visitor, though the site got a log of its own between the two pages.
    expect(visits[2].visitor).toBe(visits[0].visitor);
  });
});

describe('what the visitor report keeps of a visitor', () => {
  it('knows a visitor within a day and not from one day to the next', () => {
    const [first, again, other, nextDay] = counted([
      { path: '/', ip: '192.0.2.7' },
      { path: '/efnafraedi', ip: '192.0.2.7' },
      { path: '/', ip: '192.0.2.8' },
      { path: '/', ip: '192.0.2.7', day: '27/Dec/2026' },
    ]).map(({ visitor }) => visitor);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
    expect(nextDay).not.toBe(first);
  });

  it('hands no address on, of either kind', () => {
    counted([
      { path: '/', ip: '192.0.2.7' },
      { path: '/', ip: '2001:db8::7' },
    ]);
    const given = readFileSync(join(root, 'given'), 'utf8');
    expect(given).not.toContain('192.0.2');
    expect(given).not.toContain('2001:db8');
    expect(given.match(/^fd00:/gm)).toHaveLength(2);
  });
});

it('throws the random number of an old day away', () => {
  counted([{ path: '/', day: '01/Nov/2026' }]);
  expect(readFileSync(join(root, 'state/salts.json'), 'utf8')).toBe('{}');
});

it('reads the log that nginx writes', () => {
  const read = (file: string) => readFileSync(join(REPO, file), 'utf8');
  const log = /^\s*access_log (\S+);$/m.exec(read('server/nginx-site.conf'))?.[1];
  // logrotate looks after, and in time deletes, what matches /var/log/nginx/*.log.
  expect(log).toMatch(/^\/var\/log\/nginx\/[^/]+\.log$/);
  expect(read('scripts/traffic/install.sh')).toContain(`LOG="${log}"`);
  expect(read('scripts/traffic/kvenno-traffic.py')).toContain(`LOG = "${log}*"`);
});
