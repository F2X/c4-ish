import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { holdTime, passTime, type ShownNode, shownPage } from '../support/shown-page.ts';
import { drawnSignals, picProgrammer, set, setIn, simulating, stateIn, stateOf } from '../support/simulated-page.ts';

const BLOCK = 'Buffers';

const TWO_OUTPUTS_TEXT = `block "${BLOCK}"
  U1 R1 J1
`;

const simulatedProgrammer = () => simulating(picProgrammer());

async function twoOpposedOutputs(): Promise<ShownNode> {
  const folder = await writeProject('two_outputs', {
    components: [
      { reference: 'U1', symbol: 'BUFFERS', value: '74LS125', at: [20.32, 20.32] },
      { reference: 'R1', at: [50.8, 50.8] },
      { reference: 'J1', symbol: 'IC', value: 'CONN', at: [76.2, 58.42] },
    ],
    powers: [
      { name: 'GND', at: [20.32, 22.86] },
      { name: 'VCC', at: [20.32, 25.4] },
      { name: 'GND', at: [20.32, 30.48] },
      { name: 'GND', at: [20.32, 33.02] },
    ],
    labels: [
      { name: 'OUT', at: [20.32, 27.94] },
      { name: 'OUT', at: [20.32, 35.56] },
      { name: 'OUT', at: [50.8, 46.99] },
      { name: 'NEXT', at: [50.8, 54.61] },
      { name: 'NEXT', at: [76.2, 54.61] },
    ],
  });
  const board = await openProject(folder, 'two_outputs', TWO_OUTPUTS_TEXT);
  return shownPage(board, [board.root.title]);
}

async function twoGatesInARow(): Promise<ShownNode> {
  const folder = await writeProject('two_gates', {
    components: [
      { reference: 'U1', symbol: 'BUFFERS', value: '74LS125', at: [20.32, 20.32] },
      { reference: 'J1', symbol: 'IC', value: 'CONN', at: [76.2, 58.42] },
    ],
    powers: [
      { name: 'GND', at: [20.32, 22.86] },
      { name: 'GND', at: [20.32, 30.48] },
    ],
    labels: [
      { name: 'FIRST', at: [20.32, 25.4] },
      { name: 'MIDDLE', at: [20.32, 27.94] },
      { name: 'MIDDLE', at: [20.32, 33.02] },
      { name: 'LAST', at: [20.32, 35.56] },
      { name: 'LAST', at: [76.2, 54.61] },
    ],
  });
  const board = await openProject(folder, 'two_gates', `block "${BLOCK}"\n  U1 J1\n`);
  return shownPage(board, [board.root.title]);
}

function play(page: ShownNode): void {
  const [button] = page.findAll((node) => node.tag === 'button' && node.text === 'Play');
  assert.ok(button, 'no "Play" button is shown');
  button.click();
}

const stepText = (page: ShownNode) => page.findAll((node) => node.attributes.get('role') === 'status').map((node) => node.text).join('');

describe('V4 T8 conflict', () => {
  it('should show "conflict" on PC-DATA-IN and keep PC-DATA-OUT at 1 when PC-DATA-OUT is set to 1 and PC-DATA-IN to 0 in pic_programmer · REQ-SIM-xhdb', async () => {
    const page = await simulatedProgrammer();
    set(page, 'PC-DATA-OUT', 1);

    set(page, 'PC-DATA-IN', 0);

    assert.deepEqual([stateOf(page, 'PC-DATA-IN'), stateOf(page, 'PC-DATA-OUT')], ['conflict', '1 (set)']);
  });

  it('should end on "Step 3 of 3: PC-DATA-IN · conflict" when PC-DATA-IN is set to 0, then PC-DATA-OUT to 1, and the path is played in pic_programmer · REQ-SIM-xhdb', async () => {
    const page = await simulatedProgrammer();
    holdTime(page);
    set(page, 'PC-DATA-IN', 0);
    set(page, 'PC-DATA-OUT', 1);

    play(page);
    passTime(page, 2000);

    assert.equal(stepText(page), 'Step 3 of 3: PC-DATA-IN · conflict');
  });

  it('should show "conflict" on PC-DATA-IN when it is the only signal set, to 1, against the 0 that U2 outputs in pic_programmer · REQ-SIM-xhdb', async () => {
    const page = await simulatedProgrammer();

    set(page, 'PC-DATA-IN', 1);

    assert.equal(stateOf(page, 'PC-DATA-IN'), 'conflict');
  });

  it('should keep DATA-RB7 at 0 with the word "set", without a conflict, when PC-DATA-OUT is set to 1 and DATA-RB7 to 0 on the other side of R12 in pic_programmer · REQ-SIM-xhdb', async () => {
    const page = await simulatedProgrammer();
    set(page, 'PC-DATA-OUT', 1);

    set(page, 'DATA-RB7', 0);

    assert.deepEqual([stateOf(page, 'DATA-RB7'), stateOf(page, 'PC-DATA-IN')], ['0 (set)', '0 (deduced)']);
    assert.deepEqual([...new Set(drawnSignals(page).filter((signal) => signal.startsWith('DATA-RB7 · ')))], ['DATA-RB7 · 0 (set)']);
  });

  it('should show 1 with the word "set" on PC-DATA-IN, without a conflict, when PC-DATA-OUT and PC-DATA-IN are both set to 1 in pic_programmer · REQ-SIM-xhdb', async () => {
    const page = await simulatedProgrammer();
    set(page, 'PC-DATA-OUT', 1);

    set(page, 'PC-DATA-IN', 1);

    assert.equal(stateOf(page, 'PC-DATA-IN'), '1 (set)');
  });

  it('should show "conflict" on a signal when two outputs of U1 wired together output 1 and 0 on a test schematic · REQ-SIM-xhdb', async () => {
    const page = await twoOpposedOutputs();

    await simulating(Promise.resolve(page));

    assert.equal(stateIn(page, BLOCK, 'OUT'), 'conflict');
  });

  it('should show "unknown", not "conflict", on a signal behind a resistor when the signal on the other side of the resistor is in conflict on a test schematic · REQ-SIM-xhdb', async () => {
    const page = await twoOpposedOutputs();

    await simulating(Promise.resolve(page));

    assert.deepEqual([stateIn(page, BLOCK, 'OUT'), stateIn(page, BLOCK, 'NEXT')], ['conflict', 'unknown']);
  });

  it('should keep a signal at 1 with the word "set" when the only state that opposes it goes through a signal in conflict on a test schematic · REQ-SIM-xhdb', async () => {
    const page = await simulating(twoGatesInARow());
    setIn(page, BLOCK, 'FIRST', 1);
    setIn(page, BLOCK, 'LAST', 1);

    setIn(page, BLOCK, 'MIDDLE', 0);

    assert.deepEqual(['FIRST', 'MIDDLE', 'LAST'].map((name) => stateIn(page, BLOCK, name)), ['1 (set)', 'conflict', '1 (set)']);
  });
});
