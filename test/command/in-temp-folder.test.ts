import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const wrapper = join(import.meta.dirname, '..', '..', 'scripts', 'in-temp-folder.ts');
const leakThen = (next: string) =>
  `const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'leak-')); process.stdout.write(folder); ${next}`;

describe('in-temp-folder', () => {
  it('should remove what the script leaves in the temporary folder when it succeeds', () => {
    const run = spawnSync(process.execPath, [wrapper, '-e', leakThen('')], { encoding: 'utf8' });

    assert.equal(run.status, 0, run.stderr);
    assert.notEqual(join(run.stdout, '..'), tmpdir());
    assert.equal(existsSync(join(run.stdout, '..')), false);
  });

  it('should keep the exit code and remove the folder when the script fails', () => {
    const run = spawnSync(process.execPath, [wrapper, '-e', leakThen('process.exitCode = 3')], { encoding: 'utf8' });

    assert.equal(run.status, 3, run.stderr);
    assert.match(run.stdout, /leak-/);
    assert.equal(existsSync(join(run.stdout, '..')), false);
  });

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    it(`should stop the script and remove the folder when it receives ${signal}`, { timeout: 10_000 }, async () => {
      const run = spawn(process.execPath, [wrapper, '-e', leakThen('setInterval(() => {}, 1000)')], {
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      const exited = once(run, 'exit');
      const [folder] = await Promise.race([
        once(run.stdout, 'data'),
        exited.then(() => assert.fail('the wrapper exited before the script started')),
      ]);

      run.kill(signal);
      const [code] = await exited;

      assert.notEqual(code, 0);
      assert.equal(existsSync(join(String(folder), '..')), false);
    });
  }
});
