import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_AT_0, buttonNamed, heldProgrammer, heldSonde, J1, marked, play, press, shown, SIX_AT_0, sixStates, stepText } from '../support/playback-page.ts';
import { focusedNode, passTime, type ShownNode } from '../support/shown-page.ts';
import { labelOf, set, setIn } from '../support/simulated-page.ts';

const reached = (count: number) => SIX_AT_0.map((state, index) => (index < count ? state : 'unknown'));

const stepButtons = (page: ShownNode) => ['Backward', 'Forward'].map((name) => buttonNamed(page, name).disabled);

const stepNumber = (page: ShownNode) => stepText(page).split(':')[0];

const forward = (page: ShownNode) => press(page, 'Forward');

const backward = (page: ShownNode) => press(page, 'Backward');

async function played(): Promise<ShownNode> {
  const page = await heldSonde();
  setIn(page, J1, 'TD0-PROG-D4', 0);
  play(page);
  return page;
}

async function pausedAtStep2(): Promise<ShownNode> {
  const page = await played();
  forward(page);
  return page;
}

const focusName = (page: ShownNode) => labelOf(focusedNode(page)).split(':')[0] || (focusedNode(page) === page ? 'nothing' : focusedNode(page).text);

describe('V4 T15 step forward and backward', () => {
  for (const name of ['Link J1 · DB25MALE – U1 · 74LS125', '☰ Details']) {
    it(`should keep the keyboard focus on "${name}" when the playback goes on to step 2 in sonde xilinx`, async () => {
      const page = await played();
      const focusable = page.findAll((node) => labelOf(node).split(':')[0] === name || (node.tag === 'button' && node.text === name))[0]!;
      focusable.focus();

      passTime(page, 1000);

      assert.deepEqual([stepNumber(page), focusName(page)], ['Step 2 of 5', name]);
    });
  }

  it('should ask the browser to bring the link between J1 and U1 into view when the playback reaches step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-p5sh', async () => {
    const page = await played();

    passTime(page, 1000);

    assert.deepEqual(page.findAll((node) => node.isAskedIntoView).map((node) => labelOf(node).split(':')[0]), ['Link J1 · DB25MALE – U1 · 74LS125']);
  });

  it('should stay one second on step 2, then show step 3, when "Play" is clicked while the playback is paused at step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk', async () => {
    const page = await pausedAtStep2();
    passTime(page, 5000);
    const seen: unknown[] = [];

    play(page);
    passTime(page, 999);
    seen.push([stepNumber(page), sixStates(page)]);
    passTime(page, 1);
    seen.push([stepNumber(page), sixStates(page)]);

    assert.deepEqual(seen, [['Step 2 of 5', reached(2)], ['Step 3 of 5', reached(3)]]);
  });

  it('should show "Backward" disabled at step 1 and "Forward" disabled at step 5, which stays shown, when the playback is paused at each end of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk', async () => {
    const page = await pausedAtStep2();
    const seen: unknown[] = [];

    backward(page);
    passTime(page, 5000);
    seen.push([stepNumber(page), stepButtons(page)]);
    for (let step = 1; step < 5; step += 1) forward(page);
    passTime(page, 5000);
    seen.push([stepNumber(page), stepButtons(page)]);

    assert.deepEqual(seen, [['Step 1 of 5', [true, false]], ['Step 5 of 5', [false, true]]]);
  });

  it('should go back to step 2 and still show it five seconds later, with the four signals after it unknown, when "Backward" is clicked at step 3 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk', async () => {
    const page = await played();
    passTime(page, 2000);

    backward(page);
    passTime(page, 5000);

    assert.deepEqual([marked(page), stepNumber(page), sixStates(page)], [['Link J1 · DB25MALE – U1 · 74LS125'], 'Step 2 of 5', reached(2)]);
  });

  it('should go to step 4 and still show it five seconds later, with only DONE-SELECT* unknown, when "Forward" is clicked at step 3 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-magk', async () => {
    const page = await played();
    passTime(page, 2000);

    forward(page);
    passTime(page, 5000);

    assert.deepEqual([marked(page), stepNumber(page), sixStates(page)], [['Link J1 · DB25MALE – U2 · 74LS125', 'Signal TD0-DONE'], 'Step 4 of 5', reached(5)]);
  });

  it('should show "Forward" and "Backward" disabled when no playback runs, after TD0-PROG-D4 is set to 0 in sonde xilinx and after VPP_ON is set to 1 in pic_programmer · REQ-SIM-magk', async () => {
    const sonde = await heldSonde();
    const programmer = await heldProgrammer();

    setIn(sonde, J1, 'TD0-PROG-D4', 0);
    set(programmer, 'VPP_ON', 1);

    assert.deepEqual([stepButtons(sonde), stepButtons(programmer)], [[true, true], [true, true]]);
  });

  it('should show the six signals at 0 and no step marked or written when "Stop" is clicked while the playback is paused at step 2 of the path of TD0-PROG-D4 set to 0 in sonde xilinx · REQ-SIM-h5yx', async () => {
    const page = await pausedAtStep2();

    press(page, 'Stop');
    const ended = shown(page);
    passTime(page, 5000);

    assert.deepEqual([ended, shown(page)], [ALL_AT_0, ALL_AT_0]);
  });

  it('should end the playback and show the six signals at 1 when TD0-PROG-D4 is set to 1 while the playback is paused at step 2 of its path in sonde xilinx · REQ-SIM-ej4k', async () => {
    const page = await pausedAtStep2();

    setIn(page, J1, 'TD0-PROG-D4', 1);
    const ended = shown(page);
    passTime(page, 5000);

    const sixAt1 = [[], '', ['1 (set)', ...SIX_AT_0.slice(1).map(() => '1 (deduced)')]];
    assert.deepEqual([ended, shown(page)], [sixAt1, sixAt1]);
  });
});
