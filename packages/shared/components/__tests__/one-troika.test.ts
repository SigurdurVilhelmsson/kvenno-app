// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The lockfile holds one troika-three-text: the copy drei draws the atom labels with.
 *
 * **Why this exists.** The labels of the 3D view are drei `<Text>`, and drei draws them with its
 * own dependency on troika-three-text. `MoleculeViewer3D.tsx` imports `configureTextBuilder`
 * from troika-three-text to switch off troika's Web Worker, which the site's CSP refuses
 * (`docs/REVIEW-QUEUE.md` C5). That setting belongs to the copy of the module it is called on.
 * When `packages/shared` asks for a version outside the range drei asks for, pnpm installs two
 * copies: the viewer configures one, drei draws with the other, the worker is refused and the
 * view stays on "Sæki þrívíddarsýn…" for good.
 *
 * Dependabot PR #213 did that on 2026-12-21, with 0.54.0 beside drei's 0.52.5, and the only
 * check that said so was `e2e/threejs-labels.spec.ts`, half an hour into the E2E job. This one
 * says it in the Unit Tests job and names the cause.
 *
 * So `troika-three-text` in `packages/shared/package.json` follows drei's by hand, and
 * `.github/dependabot.yml` leaves it alone. **When this fails after a drei update**, set it to
 * the version drei resolves (`pnpm why -r troika-three-text`) and run `pnpm install`.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const lockfile = readFileSync(join(repoRoot, 'pnpm-lock.yaml'), 'utf8');

/** Every version of a package the lockfile holds, read from its `packages:` and `snapshots:` keys. */
function lockedVersions(name: string, text: string): string[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const key = new RegExp(`^ {2}'?${escaped}@(\\d[^:('\\s]*)`, 'gm');
  return [...new Set([...text.matchAll(key)].map((match) => match[1]))].sort();
}

describe('troika-three-text', () => {
  it('is in the lockfile once, so the viewer configures the copy drei draws with', () => {
    const versions = lockedVersions('troika-three-text', lockfile);
    expect(
      versions,
      `pnpm-lock.yaml holds troika-three-text ${versions.join(' and ') || 'nowhere'}. ` +
        'MoleculeViewer3D.tsx switches off the Web Worker on its own copy, so drei must load ' +
        'the same one: set troika-three-text in packages/shared/package.json to the version ' +
        'drei resolves.'
    ).toHaveLength(1);
  });

  it('would see a second copy', () => {
    const split = [
      'packages:',
      '',
      '  troika-three-text@0.52.5:',
      '    resolution: {integrity: sha512-a}',
      '',
      '  troika-three-text@0.54.0:',
      '    resolution: {integrity: sha512-b}',
      '',
      '  troika-three-utils@0.54.0:',
      '    resolution: {integrity: sha512-c}',
      '',
      'snapshots:',
      '',
      '  troika-three-text@0.52.5(three@0.187.0):',
      '    dependencies:',
      '      three: 0.187.0',
      '',
      '  troika-three-text@0.54.0(three@0.187.0):',
      '    dependencies:',
      '      three: 0.187.0',
    ].join('\n');
    expect(lockedVersions('troika-three-text', split)).toEqual(['0.52.5', '0.54.0']);
  });
});
