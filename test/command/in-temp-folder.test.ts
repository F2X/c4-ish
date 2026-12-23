import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, type TestContext } from 'node:test';
import { setTimeout } from 'node:timers/promises';

const wrapper = join(import.meta.dirname, '..', '..', 'scripts', 'in-temp-folder.ts');
const leakThen = (next: string) =>
  `const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'leak-')); process.stdout.write(folder); ${next}`;

function killGroupAfter(t: TestContext, run: ChildProcess) {
  t.after(() => {
    try {
      process.kill(-run.pid!, 'SIGKILL');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
    }
  });
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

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
    it(`should stop the script and remove the folder when it receives ${signal}`, { timeout: 10_000 }, async (t) => {
      const run = spawn(process.execPath, [wrapper, '-e', leakThen('setInterval(() => {}, 1000)')], {
        stdio: ['ignore', 'pipe', 'inherit'],
        detached: true,
      });
      killGroupAfter(t, run);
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

  it('should leave no test file running when it receives SIGHUP', { timeout: 10_000 }, async (t) => {
    const folder = mkdtempSync(join(tmpdir(), 'hangup-'));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const pidFile = join(folder, 'pid');
    const testFile = join(folder, 'endless.test.mjs');
    writeFileSync(testFile, `import { renameSync, writeFileSync } from 'node:fs';
writeFileSync(${JSON.stringify(`${pidFile}.part`)}, String(process.pid));
renameSync(${JSON.stringify(`${pidFile}.part`)}, ${JSON.stringify(pidFile)});
setInterval(() => {}, 1000);`);
    const { NODE_TEST_CONTEXT: _, ...env } = process.env;
    const run = spawn(process.execPath, [wrapper, '--test', testFile], { stdio: 'ignore', detached: true, env });
    killGroupAfter(t, run);
    const exited = once(run, 'exit');
    while (!existsSync(pidFile)) await setTimeout(20);
    const testFilePid = Number(readFileSync(pidFile, 'utf8'));

    run.kill('SIGHUP');
    await exited;

    assert.equal(isRunning(testFilePid), false);
  });
});
