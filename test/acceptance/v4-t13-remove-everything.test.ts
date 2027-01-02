import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { buttonNamed, heldProgrammer, heldSonde, J1, marked, play, press, stepText } from '../support/playback-page.ts';
import { passTime, type ShownNode, shownPage, updateView } from '../support/shown-page.ts';
import { goUp, openLevel, picProgrammer, set, setIn, simulating, stateIn, stateOf } from '../support/simulated-page.ts';

const SET_ON_J1 = [['CTRL-D3', 0], ['TDI-DIN-D0', 1], ['TD0-PROG-D4', 0], ['CLK-D1', 1]] as const;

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

const SPLIT_SOCKETS_TEXT = `block "Socket 18"
  U1
block "Others"
  U5 U6 P2 P3
block "PC port"
  J1 R2 R4 R6
block "Buffer"
  U2 R12 R13
`;

const isSimulateOn = (page: ShownNode) =>
  page.findAll((node) => node.tag === 'label' && node.text.trim() === 'Simulate')[0]!.findAll((node) => node.tag === 'input').map((box) => (box as ShownNode & { checked: boolean }).checked);

const removeAll = (page: ShownNode) => press(page, 'Remove all');

describe('V4 T13 remove everything', () => {
  it('should bring PC-DATA-OUT and DATA-RB7 back to 0 with the word "deduced" when "Remove all" is clicked inside pic_sockets after PC-DATA-OUT is set to 1 on the board and DATA-RB7 to 0 inside pic_sockets in pic_programmer · REQ-SIM-6j6s', async () => {
    const page = await simulating(picProgrammer({ blocksText: SPLIT_SOCKETS_TEXT }));
    set(page, 'PC-DATA-OUT', 1);
    openLevel(page, 'pic_sockets');
    set(page, 'DATA-RB7', 0);

    removeAll(page);

    const inside = stateOf(page, 'DATA-RB7');
    goUp(page);
    assert.deepEqual([inside, stateOf(page, 'PC-DATA-OUT'), stateOf(page, 'DATA-RB7')], ['0 (deduced)', '0 (deduced)', '0 (deduced)']);
  });

  it('should show "unknown" on CTRL-D3, TDI-DIN-D0, TD0-PROG-D4 and CLK-D1, keep PWR_3,3-5V at 1 with the word "supply" and keep "Simulate" on when "Remove all" is clicked after the five are set and a power line for PWR_3,3-5V is added to the blocks text in sonde xilinx · REQ-SIM-6j6s', async () => {
    const folder = await copyFixture('sonde_xilinx');
    const open = (text: string) => openProject(folder, 'sonde xilinx', text);
    const board = await open(SONDE_TEXT);
    const page = await simulating(shownPage(board, [board.root.title], { isServed: true }));
    for (const [name, value] of SET_ON_J1) setIn(page, J1, name, value);
    set(page, 'PWR_3,3-5V', 0);
    await updateView(page, await open(`${SONDE_TEXT}power PWR_3,3-5V\n`));

    removeAll(page);

    assert.deepEqual(SET_ON_J1.map(([name]) => stateIn(page, J1, name)), SET_ON_J1.map(() => 'unknown'));
    assert.deepEqual([stateIn(page, 'J2 · DB9MALE', 'PWR_3,3-5V'), isSimulateOn(page)], ['1 (supply)', [true]]);
  });

  it('should end the playback and show no step when "Remove all" is clicked at step 2 of the path of TD0-PROG-D4 in sonde xilinx · REQ-SIM-6j6s', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    play(page);
    passTime(page, 1000);
    const shownStep = () => [marked(page), stepText(page), buttonNamed(page, 'Stop').disabled];

    removeAll(page);
    const ended = shownStep();
    passTime(page, 5000);

    assert.deepEqual([ended, shownStep()], [[[], '', true], [[], '', true]]);
  });

  it('should disable "Play" when "Remove all" is clicked after PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-6j6s', async () => {
    const page = await heldProgrammer();
    set(page, 'PC-DATA-OUT', 1);

    removeAll(page);

    assert.equal(buttonNamed(page, 'Play').disabled, true);
  });

  it('should disable "Remove all" when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-6j6s', async () => {
    const opened = picProgrammer();

    const page = await simulating(opened);

    assert.equal(buttonNamed(page, 'Remove all').disabled, true);
  });
});
