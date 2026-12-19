import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { placeLevels } from '../../src/command/layout.ts';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { writeProject } from '../support/kicad-schematic.ts';

const fixture = (folder: string) => fileURLToPath(new URL(`../fixtures/${folder}`, import.meta.url));

const resetBoard = async (blockNames: readonly string[]): Promise<Board> =>
  openProject(
    await writeProject('reset', {
      sheets: blockNames.map((name, index) => ({
        name,
        content: { components: [{ reference: `R${index + 1}`, at: [0, 3.81] }], labels: [{ name: 'RESET', at: [0, 0], kind: 'global_label' }] },
      })),
    }),
  );

const unnamedSignalBoard = async (): Promise<Board> => {
  const folder = await writeProject('unnamed', {
    components: [{ reference: 'R4', at: [10, 10] }, { reference: 'U2', at: [20, 10] }, { reference: 'U5', at: [30, 10] }],
    wires: [[10, 6.19, 20, 6.19], [20, 6.19, 30, 6.19]],
  });
  return openProject(folder, undefined, 'block "Sensor"\n  R4\nblock "Radio"\n  U2\nblock "Memory"\n  U5\n');
};

const NO_SIGNAL = 'No signal between these blocks';

describe('T15 · read a signal shared by many blocks', () => {
  it('should draw one point RESET linked to each block and no direct link when RESET connects the 3 blocks Processor, Radio and Memory · REQ-VUE-3eqh', async () => {
    const board = await resetBoard(['Processor', 'Radio', 'Memory']);

    const placed = (await placeLevels(board)).find((level) => level.path.length === 1);

    assert.deepEqual(placed?.sharedSignals.map((point) => [point.text, point.lines.map((line) => line.block)]), [['RESET', ['Processor', 'Radio', 'Memory']]]);
    assert.deepEqual(board.root.links, []);
  });

  it('should draw one point and 10 links instead of 45 when RESET connects 10 blocks · REQ-VUE-3eqh', async () => {
    const board = await resetBoard(Array.from({ length: 10 }, (_, index) => `Block ${index + 1}`));

    const placed = (await placeLevels(board)).find((level) => level.path.length === 1);

    assert.equal(placed?.sharedSignals.length, 1);
    assert.equal(placed?.sharedSignals[0]?.lines.length, 10);
    assert.equal(placed?.links.length, 0);
  });

  it('should draw a direct link and no point when RESET connects only the 2 blocks Processor and Radio · REQ-VUE-3eqh', async () => {
    const board = await resetBoard(['Processor', 'Radio']);

    assert.deepEqual(board.root.links.map((link) => [link.blocks, link.signals]), [[['Processor', 'Radio'], ['RESET']]]);
    assert.deepEqual(board.root.sharedSignals, []);
  });

  it('should list the pins R1.1, R2.1 and R3.1 when the point RESET of 3 blocks is selected · REQ-VUE-3eqh', async () => {
    const board = await resetBoard(['Processor', 'Radio', 'Memory']);

    assert.deepEqual(board.root.sharedSignals[0]?.signal, { name: 'RESET', otherNames: [], pins: ['R1.1', 'R2.1', 'R3.1'] });
  });

  it('should draw one point "Unnamed signal" with 3 links when a net with no label connects R4 in Sensor, U2 in Radio and U5 in Memory · REQ-VUE-fanq', async () => {
    const board = await unnamedSignalBoard();

    const placed = (await placeLevels(board)).find((level) => level.path.join() === board.proposal?.path.join());

    assert.deepEqual(placed?.sharedSignals.map((point) => [point.text, point.lines.map((line) => line.block).sort()]), [['Unnamed signal', ['Memory', 'Radio', 'Sensor']]]);
    assert.deepEqual(board.proposal?.links, []);
  });

  it('should say "No signal between these blocks" and draw no point for GND when the blocks of complex_hierarchy share only power · REQ-VUE-yydd', async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    assert.equal(board.root.notice, NO_SIGNAL);
    assert.deepEqual(board.root.sharedSignals, []);
  });

  it('should not say "No signal between these blocks" when the two blocks of pic_programmer share signals · REQ-VUE-yydd', async () => {
    const board = await openProject(fixture('pic_programmer'));

    assert.ok(board.root.links.length > 0);
    assert.equal(board.root.notice, undefined);
  });

  it('should not say "No signal between these blocks" when ecc83-pp shows a single block · REQ-VUE-yydd', async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    assert.equal(board.root.blocks.length, 1);
    assert.equal(board.root.notice, undefined);
  });
});
