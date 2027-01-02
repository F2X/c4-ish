import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { copyFixture } from '../support/kicad-edit.ts';
import { holdTime, passTime, type ShownNode, writtenPage } from '../support/shown-page.ts';
import { classOf, drawnSignals, openLevel, set, stateOf, turnSimulateOn } from '../support/simulated-page.ts';

const CLI = join(import.meta.dirname, '..', '..', 'src', 'command', 'cli.ts');
const BOARD = 'JDM - COM84 PIC Programmer with 13V DC/DC converter';

async function openedWrittenPage(): Promise<ShownNode> {
  const out = join(await mkdtemp(join(tmpdir(), 'c4-ish-written-')), 'pic_programmer.html');
  const run = spawnSync(process.execPath, [CLI, await copyFixture('pic_programmer'), '--static', out], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const page = await writtenPage(await readFile(out, 'utf8'));
  openLevel(page, `the blocks of ${BOARD}`);
  return page;
}

function buttonNamed(page: ShownNode, name: string): ShownNode {
  const [button] = page.findAll((node) => node.tag === 'button' && node.text === name);
  assert.ok(button, `no "${name}" button is shown`);
  return button;
}

function press(page: ShownNode, name: string): void {
  const button = buttonNamed(page, name);
  assert.equal(button.disabled, false, `"${name}" is disabled`);
  button.click();
}

const stepText = (page: ShownNode) => page.findAll((node) => node.attributes.get('role') === 'status').map((node) => node.text).join('');

const shownStates = (page: ShownNode) => [
  ...page.findAll((node) => classOf(node) === 'signal-state').map((node) => node.text),
  ...drawnSignals(page).filter((signal) => / · (0|1|unknown)\b/.test(signal)),
];

describe('V4 T10 the page sent to a colleague', () => {
  it('should show step 1, then step 2 one second later, then no step when PC-DATA-OUT is set to 1, "Play" is clicked, then "Stop", in the page of pic_programmer written with --static · REQ-SIM-vdh7', async () => {
    const page = await openedWrittenPage();
    turnSimulateOn(page);
    holdTime(page);
    set(page, 'PC-DATA-OUT', 1);
    const seen: string[] = [];

    press(page, 'Play');
    seen.push(stepText(page));
    passTime(page, 1000);
    seen.push(stepText(page));
    press(page, 'Stop');
    passTime(page, 5000);
    seen.push(stepText(page));

    assert.deepEqual(seen, ['Step 1 of 3: PC-DATA-OUT · 1 (set)', 'Step 2 of 3: DATA-RB7 · 1 (deduced)', '']);
  });

  it('should bring DATA-RB7 from 0 to 1 when PC-DATA-OUT is set to 1 in the page of pic_programmer written with --static · REQ-SIM-vdh7', async () => {
    const page = await openedWrittenPage();
    turnSimulateOn(page);
    const before = stateOf(page, 'DATA-RB7');

    set(page, 'PC-DATA-OUT', 1);

    assert.deepEqual([before, stateOf(page, 'DATA-RB7')], ['0 (deduced)', '1 (deduced)']);
  });

  it('should show no state before "Simulate" is on, then nothing set and "Play" disabled once it is on, when the page of pic_programmer written with --static is opened · REQ-SIM-vdh7', async () => {
    const page = await openedWrittenPage();
    const before = [stateOf(page, 'PC-DATA-OUT'), shownStates(page)];

    turnSimulateOn(page);

    const states = shownStates(page);
    assert.deepEqual(before, ['', []]);
    assert.equal(stateOf(page, 'PC-DATA-OUT'), '0 (deduced)');
    assert.deepEqual(states.filter((state) => state.includes('(set)')), []);
    assert.equal(buttonNamed(page, 'Play').disabled, true);
  });
});
