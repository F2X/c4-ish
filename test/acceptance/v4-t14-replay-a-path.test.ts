import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { holdTime, passTime, type ShownNode, shownPage, updateView } from '../support/shown-page.ts';
import { classOf, drawnSignals, labelOf, openLevel, picProgrammer, set, setIn, signalsOnLink, simulating, sondeXilinx, stateIn, turnSimulateOff, turnSimulateOn } from '../support/simulated-page.ts';

const J1 = 'J1 · DB25MALE';

const DRAWN_OF_THE_PATH = ['R6.1 – U1.1', 'C3.1 – R2.2 – R14.2 – U1.3 – U2.2', 'TD0-DONE', 'R4.1 – U2.3'];

const SIX_AT_0 = ['0 (set)', ...Array<string>(5).fill('0 (deduced)')];

const SPLIT_SOCKETS_TEXT = `block "Socket 18"
  U1
block "Others"
  U5 U6 P2 P3
block "PC port"
  J1 R2 R4 R6
block "Buffer"
  U2 R12 R13
`;

const SONDE_TEXT = `block "J1 · DB25MALE"
  J1 R4 R6 R10 R9 R7 R8
block "U1 · 74LS125"
  U1 R2 R14 C4 R11 R13 R12 C3 C2 C5
block "U2 · 74LS125"
  U2
block "J2 · DB9MALE"
  D2 J2
block "P1 · CONN_6"
  P1
block "D1 · BAT46"
  R1 D1
`;

const ALL_AT_0 = [[], '', SIX_AT_0];

const shown = (page: ShownNode) => [marked(page), stepText(page), sixStates(page)];

async function held(opened: Promise<ShownNode>): Promise<ShownNode> {
  const page = await simulating(opened);
  holdTime(page);
  return page;
}

const heldSonde = () => held(sondeXilinx());
const heldProgrammer = () => held(picProgrammer());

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

const play = (page: ShownNode) => press(page, 'Play');

const disabledButtons = (page: ShownNode) => ['Play', 'Stop'].map((name) => buttonNamed(page, name).disabled);

const stepText = (page: ShownNode) => page.findAll((node) => node.attributes.get('role') === 'status').map((node) => node.text).join('');

const marked = (page: ShownNode) =>
  page
    .findAll((node) => classOf(node).split(' ').includes('is-current-step'))
    .map((node) => labelOf(node).split(labelOf(node).startsWith('Link ') ? ':' : labelOf(node).startsWith('Signal ') ? ' · ' : '\n')[0]!);

function sixStates(page: ShownNode): string[] {
  const drawn = drawnSignals(page);
  const onDrawing = DRAWN_OF_THE_PATH.map((name) => [...new Set(drawn.filter((signal) => signal.startsWith(`${name} · `)))].map((signal) => signal.slice(name.length + 3)).join(' | '));
  return [stateIn(page, J1, 'TD0-PROG-D4'), ...onDrawing, stateIn(page, J1, 'DONE-SELECT*')];
}

describe('replay the path of a state', () => {
  it('should show step 1 at once, with TD0-PROG-D4 at 0 and the five other signals of its path back to unknown, when "Play" is clicked after TD0-PROG-D4 is set to 0 in sonde xilinx · REQ-SIM-qx4m', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);

    play(page);

    assert.deepEqual(sixStates(page), ['0 (set)', 'unknown', 'unknown', 'unknown', 'unknown', 'unknown']);
  });

  it('should end by itself, with no step marked or written and the six signals at 0, when one second has passed after step 5 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-qx4m', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 4000);
    assert.ok(stepText(page).startsWith('Step 5 of 5: '), stepText(page));

    passTime(page, 1000);

    assert.deepEqual([marked(page), stepText(page), sixStates(page)], [[], '', SIX_AT_0]);
  });

  it('should mark the link between U2 and J1 and read "Step 3 of 3: PC-DATA-IN · 1 (deduced)" when the playback of PC-DATA-OUT set to 1 reaches step 3 in pic_programmer · REQ-SIM-bbpg', async () => {
    const page = await heldProgrammer();
    set(page, 'PC-DATA-OUT', 1);
    play(page);

    passTime(page, 2000);

    assert.deepEqual([marked(page), stepText(page)], [['Link U2 · 74HC125 – J1 · DB9-FEMAL'], 'Step 3 of 3: PC-DATA-IN · 1 (deduced)']);
  });

  it('should mark both signals and read "Step 4 of 5: R4.1 – U2.3 · 0 (deduced), TD0-DONE · 0 (deduced)" when the playback of TD0-PROG-D4 set to 0 reaches step 4 in sonde xilinx · REQ-SIM-bbpg', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);

    passTime(page, 3000);

    assert.deepEqual([marked(page), stepText(page)], [['Link J1 · DB25MALE – U2 · 74LS125', 'Signal TD0-DONE'], 'Step 4 of 5: R4.1 – U2.3 · 0 (deduced), TD0-DONE · 0 (deduced)']);
  });

  it('should show "Play" and "Stop" disabled when "Simulate" has just been turned on, and when VPP_ON is then set to 1, in pic_programmer · REQ-SIM-qx4m', async () => {
    const page = await heldProgrammer();
    const seen = [disabledButtons(page)];

    set(page, 'VPP_ON', 1);
    seen.push(disabledButtons(page));

    assert.deepEqual(seen, [[true, true], [true, true]]);
  });

  it('should bring the signals to 0 one step per second, TD0-PROG-D4, R6.1 – U1.1, the output of U1, TD0-DONE with R4.1 – U2.3, then DONE-SELECT*, when the path of TD0-PROG-D4 set to 0 is played in sonde xilinx · REQ-SIM-qx4m', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    const seen: string[][] = [];

    play(page);
    for (let second = 0; second < 5; second += 1) {
      seen.push(sixStates(page));
      passTime(page, 999);
      assert.deepEqual(sixStates(page), seen.at(-1));
      passTime(page, 1);
    }

    const reached = (count: number) => SIX_AT_0.map((state, index) => (index < count ? state : 'unknown'));
    assert.deepEqual(seen, [1, 2, 3, 5, 6].map(reached));
  });

  it('should start from the states at 0 and move the 1 forward when TD0-PROG-D4 is set to 0, then to 1, then "Play" is clicked in sonde xilinx · REQ-SIM-qx4m', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    setIn(page, J1, 'TD0-PROG-D4', 1);
    const seen: string[][] = [];

    play(page);
    seen.push(sixStates(page));
    passTime(page, 4000);
    seen.push(sixStates(page));

    assert.deepEqual(seen, [['1 (set)', ...SIX_AT_0.slice(1)], ['1 (set)', ...SIX_AT_0.slice(1).map(() => '1 (deduced)')]]);
  });

  it('should take three steps, PC-DATA-OUT, DATA-RB7 and PC-DATA-IN, when the path of PC-DATA-OUT set to 1 is played in pic_programmer · REQ-SIM-gaje', async () => {
    const page = await heldProgrammer();
    set(page, 'PC-DATA-OUT', 1);
    const seen: string[] = [];

    play(page);
    for (let second = 0; second < 4; second += 1) {
      seen.push(stepText(page));
      passTime(page, 1000);
    }

    assert.deepEqual(seen, ['Step 1 of 3: PC-DATA-OUT · 1 (set)', 'Step 2 of 3: DATA-RB7 · 1 (deduced)', 'Step 3 of 3: PC-DATA-IN · 1 (deduced)', '']);
  });

  it('should show the six signals at 0 and no step marked or written when "Stop" is clicked at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-h5yx', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 1000);

    press(page, 'Stop');
    const ended = shown(page);
    passTime(page, 5000);

    assert.deepEqual([ended, shown(page)], [ALL_AT_0, ALL_AT_0]);
  });

  it('should mark the block J1 at step 1, then the link between J1 and U1 at step 2, when the path of TD0-PROG-D4 is played in sonde xilinx · REQ-SIM-bbpg', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    const seen: string[][] = [];

    play(page);
    seen.push(marked(page));
    passTime(page, 1000);
    seen.push(marked(page));

    assert.deepEqual(seen, [['Details of J1 · DB25MALE'], ['Link J1 · DB25MALE – U1 · 74LS125']]);
  });

  it('should end the playback and show the six signals at 1 when TD0-PROG-D4 is set to 1 at step 2 of its path in sonde xilinx · REQ-SIM-ej4k', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 1000);

    setIn(page, J1, 'TD0-PROG-D4', 1);
    const ended = shown(page);
    passTime(page, 5000);

    const sixAt1 = [[], '', ['1 (set)', ...SIX_AT_0.slice(1).map(() => '1 (deduced)')]];
    assert.deepEqual([ended, shown(page)], [sixAt1, sixAt1]);
  });

  it('should end the playback and show DATA-RB7 at 1 when pic_sockets, split into two blocks, is opened at step 1 of the path of PC-DATA-OUT in pic_programmer · REQ-SIM-ej4k', async () => {
    const page = await simulating(picProgrammer({ blocksText: SPLIT_SOCKETS_TEXT }));
    holdTime(page);
    set(page, 'PC-DATA-OUT', 1);
    play(page);

    openLevel(page, 'pic_sockets');
    const opened = () => [marked(page), stepText(page), signalsOnLink(page, 'Socket 18', 'Others').includes('DATA-RB7 · 1 (deduced)')];
    const ended = opened();
    passTime(page, 5000);

    assert.deepEqual([ended, opened()], [[[], '', true], [[], '', true]]);
  });

  it('should end the playback and show the six signals at 0 when a line is added to the blocks text at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-ej4k', async () => {
    const folder = await copyFixture('sonde_xilinx');
    const board = await openProject(folder, 'sonde xilinx', SONDE_TEXT);
    const page = await simulating(shownPage(board, [board.root.title], { isServed: true }));
    holdTime(page);
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 1000);
    const withRole = await openProject(folder, 'sonde xilinx', SONDE_TEXT.replace('  J1 R4', '  role Programming port\n  J1 R4'));

    await updateView(page, withRole);
    const ended = shown(page);
    passTime(page, 5000);

    const roles = page.findAll((node) => classOf(node) === 'block-line is-role').map((node) => node.text);
    assert.deepEqual(roles, ['Programming port']);
    assert.deepEqual([ended, shown(page)], [ALL_AT_0, ALL_AT_0]);
  });

  it('should end the playback and show the six signals at 0 when "Simulate" is turned off at step 2 of the path of TD0-PROG-D4, then on again, in sonde xilinx · REQ-SIM-ej4k', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 1000);

    turnSimulateOff(page);
    turnSimulateOn(page);
    const ended = shown(page);
    passTime(page, 5000);

    assert.deepEqual([ended, shown(page)], [ALL_AT_0, ALL_AT_0]);
  });
});
