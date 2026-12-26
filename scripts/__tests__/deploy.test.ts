/**
 * What `scripts/deploy.sh` ships. On 2026-12-26 a deploy from a checkout nobody had pulled put
 * the previous day's version up again and said it was complete, so the script gets the newest
 * main and installs the packages itself, and refuses a checkout that is not main as GitHub has it.
 *
 * Every test runs the real script in a clone of a small repository, with stand-ins for `pnpm`,
 * `rsync` and `ssh` that only write down what they were asked. Nothing here reaches a server.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = resolve(__dirname, '../deploy.sh');

let root: string;
/** Where the changes of others arrive from, standing in for GitHub. */
let origin: string;
/** The checkout the deploy runs in. */
let checkout: string;
let log: string;
let env: NodeJS.ProcessEnv;

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();

function commit(cwd: string, file: string, text: string, message: string) {
  writeFileSync(join(cwd, file), text);
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-m', message);
  return git(cwd, 'rev-parse', '--short', 'HEAD');
}

function standIn(name: string, body: string) {
  const file = join(root, 'bin', name);
  writeFileSync(file, `#!/bin/bash\n${body}\n`);
  chmodSync(file, 0o755);
}

function deploy(...args: string[]) {
  const run = spawnSync('bash', [join(checkout, 'scripts/deploy.sh'), ...args], {
    cwd: checkout,
    env,
    encoding: 'utf8',
  });
  const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
  return { status: run.status, out: run.stdout + run.stderr, calls };
}

/** The deploy stopped before it installed, built, copied or restarted anything. */
function expectNothingDone(run: ReturnType<typeof deploy>) {
  expect(run.status).not.toBe(0);
  expect(run.calls).toEqual([]);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'deploy-test-'));
  origin = join(root, 'origin');
  checkout = join(root, 'checkout');
  log = join(root, 'calls.log');
  // None of git's own variables: under a hook they would point these commands at this repository.
  const outside = Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'));
  env = {
    ...Object.fromEntries(outside),
    PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}`,
    CALLS: log,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };

  mkdirSync(join(root, 'bin'));
  standIn(
    'pnpm',
    `echo "pnpm $1 at $(git log -1 --format=%s): $*" >> "$CALLS"
if [ "$1" = build ]; then
  mkdir -p dist server/dist && touch dist/index.html server/dist/index.js
fi
if [ "$1" = --filter ]; then
  mkdir -p "\${@: -1}/dist" && touch "\${@: -1}/dist/index.js"
fi`
  );
  standIn('rsync', 'echo "rsync $*" >> "$CALLS"');
  standIn('ssh', 'echo "ssh $*" >> "$CALLS"; case "$*" in *health*) echo 200 ;; esac');

  mkdirSync(join(origin, 'scripts'), { recursive: true });
  git(origin, 'init', '-q', '-b', 'main');
  copyFileSync(SCRIPT, join(origin, 'scripts/deploy.sh'));
  writeFileSync(join(origin, '.gitignore'), 'dist/\n.deploy-bundle/\n');
  commit(origin, 'page.txt', 'one', 'first');
  git(root, 'clone', '-q', origin, checkout);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('a checkout behind main', () => {
  it('ships the newest main, with its packages installed before the build', () => {
    const newest = commit(origin, 'page.txt', 'two', 'second');
    const run = deploy();

    expect(run.out).toContain(`Deployment complete: ${newest} second`);
    expect(run.status).toBe(0);
    expect(readFileSync(join(checkout, 'page.txt'), 'utf8')).toBe('two');
    expect(run.calls.slice(0, 2)).toEqual([
      'pnpm install at second: install --frozen-lockfile',
      'pnpm build at second: build',
    ]);
    expect(run.calls.filter((call) => call.startsWith('pnpm install'))).toHaveLength(1);
    expect(run.calls.filter((call) => call.startsWith('rsync'))).toHaveLength(2);
    expect(run.calls.some((call) => call.includes('systemctl restart kvenno-backend'))).toBe(true);
  });

  it('goes on with the script it fetched, and hands it the options it was given', () => {
    const next = readFileSync(SCRIPT, 'utf8').replace(
      'COMMIT="$(',
      'echo "the fetched script, dry run: $DRY_RUN"\nCOMMIT="$('
    );
    commit(origin, 'scripts/deploy.sh', next, 'second');
    const run = deploy('--dry-run');

    expect(run.status).toBe(0);
    expect(run.out.match(/the fetched script, dry run: --dry-run/g)).toHaveLength(1);
  });
});

describe('a checkout already at main', () => {
  it('installs the packages all the same', () => {
    const run = deploy();
    expect(run.status).toBe(0);
    expect(run.calls[0]).toBe('pnpm install at first: install --frozen-lockfile');
  });

  it('is not held up by a file git does not track', () => {
    writeFileSync(join(checkout, 'notes.txt'), 'mine');
    expect(deploy().status).toBe(0);
  });

  it('changes nothing on the server in a dry run', () => {
    const run = deploy('--dry-run');
    const copies = run.calls.filter((call) => call.startsWith('rsync'));

    expect(run.status).toBe(0);
    expect(copies).toHaveLength(2);
    for (const copy of copies) expect(copy).toContain('--dry-run');
    expect(run.calls.filter((call) => call.startsWith('ssh'))).toEqual([]);
  });
});

describe('a checkout that is not main as GitHub has it', () => {
  it('is refused on another branch', () => {
    git(checkout, 'switch', '-q', '-c', 'tilraun');
    const run = deploy();
    expectNothingDone(run);
    expect(run.out).toContain('is on tilraun, not main');
  });

  it('is refused with changes that are not committed, and keeps them', () => {
    commit(origin, 'page.txt', 'two', 'second');
    writeFileSync(join(checkout, 'page.txt'), 'mine');
    const run = deploy();
    expectNothingDone(run);
    expect(run.out).toContain('page.txt');
    expect(readFileSync(join(checkout, 'page.txt'), 'utf8')).toBe('mine');
  });

  it('is refused with a commit of its own, whether or not main has moved', () => {
    const own = commit(checkout, 'own.txt', 'mine', 'my own');
    expect(deploy().out).toContain(`${own} my own`);

    commit(origin, 'page.txt', 'two', 'second');
    const run = deploy();
    expectNothingDone(run);
    expect(run.out).toContain(`${own} my own`);
    expect(git(checkout, 'log', '-1', '--format=%s')).toBe('my own');
  });

  it('is refused when GitHub does not answer', () => {
    rmSync(origin, { recursive: true });
    const run = deploy();
    expectNothingDone(run);
    expect(run.out).toContain('Could not reach GitHub');
  });

  it('ships as it stands with --as-is', () => {
    commit(origin, 'page.txt', 'two', 'second');
    git(checkout, 'switch', '-q', '-c', 'tilraun');
    commit(checkout, 'page.txt', 'mine', 'my own');
    const run = deploy('--as-is');

    expect(run.status).toBe(0);
    expect(run.out).toContain('shipping this checkout as it stands');
    expect(run.calls.slice(0, 2)).toEqual([
      'pnpm install at my own: install --frozen-lockfile',
      'pnpm build at my own: build',
    ]);
  });
});

describe('what stops a deploy before anything is copied', () => {
  it('an option it does not know, such as a mistyped --dry-run', () => {
    const run = deploy('--dryrun');
    expectNothingDone(run);
    expect(run.out).toContain('Unknown option: --dryrun');
  });

  it('packages that do not install', () => {
    standIn('pnpm', 'echo "pnpm $1" >> "$CALLS"; exit 1');
    const run = deploy();
    expect(run.status).not.toBe(0);
    expect(run.calls).toEqual(['pnpm install']);
  });
});
