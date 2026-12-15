import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const cli = join(import.meta.dirname, '..', '..', 'src', 'command', 'cli.ts');
const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

describe('c4-ish command', () => {
  it('should list the projects and open none when the folder holds two projects and none is named', () => {
    const run = spawnSync(process.execPath, [cli, fixture('ecc83')], { encoding: 'utf8' });

    assert.equal(run.status, 1);
    assert.match(run.stderr, /ecc83-pp, ecc83-pp_v2/);
    assert.match(run.stderr, /c4-ish .*ecc83 ecc83-pp/);
  });

  it('should explain its use when the folder does not exist', () => {
    const run = spawnSync(process.execPath, [cli, fixture('missing')], { encoding: 'utf8' });

    assert.equal(run.status, 1);
    assert.match(run.stderr, /Usage: c4-ish <KiCad project folder> \[project\]/);
  });
});
