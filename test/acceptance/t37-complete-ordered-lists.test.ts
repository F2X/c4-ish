import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { placeLevels } from '../../src/command/layout.ts';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { writeProject } from '../support/kicad-schematic.ts';

const STAGES = 12;

const chainBoard = async (): Promise<Board> => {
  const stages = Array.from({ length: STAGES }, (_, index) => index);
  return openProject(
    await writeProject('chain', {
      components: stages.map((index) => ({ reference: `Q${index + 1}`, at: [20 * index, 10], symbol: 'Q' })),
      wires: stages.slice(0, -1).flatMap((index) => [[20 * index + 5.08, 10, 20 * index + 5.08, 6.19], [20 * index + 5.08, 6.19, 20 * index + 20, 6.19]] as const),
    }),
    undefined,
    stages.map((index) => `block "Stage ${index + 1}"\n  Q${index + 1}\n`).join(''),
  );
};

const unnamedBoard = async (components: readonly string[], wires: readonly (readonly [number, number, number, number])[], text: string): Promise<Board> =>
  openProject(
    await writeProject('unnamed', {
      components: components.map((reference, index) => ({ reference, at: [10 + 10 * (index % 2), 10 + 20 * Math.floor(index / 2)] as const })),
      wires,
    }),
    undefined,
    text,
  );

const unnamedPinsOf = (board: Board) => {
  const link = board.proposal?.links.find((candidate) => candidate.blocks.includes('Sensor') && candidate.blocks.includes('Radio'));
  assert.ok(link, 'no link between Sensor and Radio');
  return link.selection.filter((signal) => signal.name === undefined).map((signal) => [...signal.pins].sort());
};

describe('T37 · read complete and ordered lists', () => {
  it('should list the 11 links of a level when 12 blocks are chained, with no limit on the rows · REQ-VUE-6ed3', async () => {
    const board = await chainBoard();

    const level = (await placeLevels(board)).find((candidate) => candidate.path.join() === board.proposal?.path.join());

    assert.equal(level?.exchanges.length, STAGES - 1);
  });

  it('should list R4 before R10 in the details of the link when R10 and R4 of Sensor each have an unnamed signal with U2 and U3 of Radio · REQ-VUE-ffnj', async () => {
    const board = await unnamedBoard(['R10', 'U2', 'R4', 'U3'], [[10, 6.19, 20, 6.19], [10, 26.19, 20, 26.19]], 'block "Sensor"\n  R10\n  R4\nblock "Radio"\n  U2\n  U3\n');

    assert.deepEqual(unnamedPinsOf(board), [['R4.1', 'U3.1'], ['R10.1', 'U2.1']]);
  });

  it('should list pin 1 of R4 before pin 2 in the details of the link when two unnamed signals both leave R4 for U2 · REQ-VUE-ffnj', async () => {
    const board = await unnamedBoard(['R4', 'U2'], [[10, 13.81, 20, 13.81], [10, 6.19, 20, 6.19]], 'block "Sensor"\n  R4\nblock "Radio"\n  U2\n');

    assert.deepEqual(unnamedPinsOf(board), [['R4.1', 'U2.1'], ['R4.2', 'U2.2']]);
  });
});
