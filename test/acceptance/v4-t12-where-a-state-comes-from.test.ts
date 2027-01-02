import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { J1 } from '../support/playback-page.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { blockPanel, detailsOf, picProgrammer, rowIn, set, setIn, simulating, sondeXilinx, stateAndReason } from '../support/simulated-page.ts';

const BLOCK = 'Divider';

const DIVIDER_TEXT = `block "${BLOCK}"
  R1 R2 J1
`;

const simulatedProbe = () => simulating(sondeXilinx());

const simulatedProgrammer = () => simulating(picProgrammer());

async function pulledBothWays(lower = 'GND'): Promise<ShownNode> {
  const folder = await writeProject('divider', {
    components: [
      { reference: 'R1', at: [20.32, 20.32] },
      { reference: 'R2', at: [50.8, 20.32] },
      { reference: 'J1', symbol: 'IC', value: 'CONN', at: [76.2, 20.32] },
    ],
    powers: [
      { name: 'VCC', at: [20.32, 16.51] },
      { name: lower, at: [50.8, 16.51] },
    ],
    labels: [
      { name: 'MID', at: [20.32, 24.13] },
      { name: 'MID', at: [50.8, 24.13] },
      { name: 'MID', at: [76.2, 16.51] },
    ],
  });
  const board = await openProject(folder, 'divider', DIVIDER_TEXT);
  return shownPage(board, [board.root.title]);
}

describe('V4 T12 where a state comes from', () => {
  for (const supply of ['0V', 'NEUT', 'V-', 'VNEG', '-12V', 'VSS', 'VEE']) {
    it(`should show "unknown" on a supply marked by the KiCad power symbol ${supply}, then 0 with the word "set" once the engineer sets it to 0, on a test schematic · REQ-SIM-sd7q`, async () => {
      const page = await simulating(pulledBothWays(supply));
      const before = stateAndReason(rowIn(blockPanel(page, BLOCK), supply))[0];

      setIn(page, BLOCK, supply, 0);

      assert.deepEqual([before, stateAndReason(rowIn(blockPanel(page, BLOCK), supply))[0]], ['unknown', '0 (set)']);
    });
  }

  it('should show 1 with the word "supply" on the KiCad power symbol 0V9, a supply of 0.9 V, on a test schematic · REQ-SIM-sd7q', async () => {
    const page = await simulating(pulledBothWays('0V9'));

    const row = rowIn(blockPanel(page, BLOCK), '0V9');

    assert.equal(stateAndReason(row)[0], '1 (supply)');
  });

  it('should name R2 and VCC, and not R14, in the details of TD0-DONE, at 1 with the word "deduced", when TD0-PROG-D4 is set to 1 in sonde xilinx · REQ-SIM-j3wy', async () => {
    const page = await simulatedProbe();
    setIn(page, J1, 'TD0-PROG-D4', 1);

    const row = detailsOf(page, 'TD0-DONE');

    assert.deepEqual(stateAndReason(row), ['1 (deduced)', 'pulled by R2 toward VCC']);
  });

  it('should name the state set to 0 and the 1 of U2.11 in the details of PC-DATA-IN, in conflict, when PC-DATA-OUT is set to 1 and PC-DATA-IN to 0 in pic_programmer · REQ-SIM-73hp', async () => {
    const page = await simulatedProgrammer();
    set(page, 'PC-DATA-OUT', 1);
    set(page, 'PC-DATA-IN', 0);

    const row = detailsOf(page, 'PC-DATA-IN');

    assert.deepEqual(stateAndReason(row), ['conflict', 'set to 0, U2.11 at 1']);
  });

  it('should name R4 and GND in the details of PC-DATA-OUT, at 0 with the word "deduced", when "Simulate" is on in pic_programmer and nothing is set · REQ-SIM-j3wy', async () => {
    const page = await simulatedProgrammer();

    const row = detailsOf(page, 'PC-DATA-OUT');

    assert.deepEqual(stateAndReason(row), ['0 (deduced)', 'pulled by R4 toward GND']);
  });

  it('should name no resistor in the details of TD0-DONE, at 0 with the word "deduced", when TD0-PROG-D4 is set to 0 in sonde xilinx · REQ-SIM-j3wy', async () => {
    const page = await simulatedProbe();
    setIn(page, J1, 'TD0-PROG-D4', 0);

    const row = detailsOf(page, 'TD0-DONE');

    assert.deepEqual(stateAndReason(row), ['0 (deduced)', '']);
  });

  it('should name no resistor in the details of DATA-RB7, at 1 with the word "deduced", when PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-j3wy', async () => {
    const page = await simulatedProgrammer();
    set(page, 'PC-DATA-OUT', 1);

    const row = detailsOf(page, 'DATA-RB7');

    assert.deepEqual(stateAndReason(row), ['1 (deduced)', '']);
  });

  it('should show "unknown" on a signal that one resistor links to VCC and another to GND when nothing drives it on a test schematic · REQ-SIM-ntwn', async () => {
    const page = await pulledBothWays();

    await simulating(Promise.resolve(page));

    assert.deepEqual(stateAndReason(rowIn(blockPanel(page, BLOCK), 'MID')), ['unknown', '']);
  });

  it('should show "unknown" on a signal that one resistor links to VCC and another to -12V, a supply whose state is unknown, when nothing drives it on a test schematic · REQ-SIM-5s26', async () => {
    const page = await pulledBothWays('-12V');

    await simulating(Promise.resolve(page));

    assert.deepEqual(stateAndReason(rowIn(blockPanel(page, BLOCK), 'MID')), ['unknown', '']);
  });
});
