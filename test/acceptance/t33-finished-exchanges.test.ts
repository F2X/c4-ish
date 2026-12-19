import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { placeLevels } from '../../src/command/layout.ts';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { placedLevels } from '../support/placed-boxes.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

const stagesBoard = async (): Promise<Board> =>
  openProject(
    await writeProject('stages', {
      components: [{ reference: 'R1', at: [10, 10], symbol: 'Q' }, { reference: 'R2', at: [20, 10], symbol: 'Q' }, { reference: 'R3', at: [30, 30] }],
      wires: [[10, 6.19, 20, 6.19], [15.08, 10, 25.08, 10], [10, 13.81, 10, 26.19], [10, 26.19, 30, 26.19], [20, 13.81, 20, 33.81], [20, 33.81, 30, 33.81]],
      labels: [{ name: 'DATA', at: [15, 6.19] }],
    }),
    undefined,
    'block "Stage 10"\n  R1\nblock "Stage 2"\n  R2\nblock "Stage 3"\n  R3\n',
  );

const stagesLevel = async () => {
  const board = await stagesBoard();
  const level = (await placeLevels(board)).find((candidate) => candidate.path.join() === board.proposal?.path.join());
  assert.ok(level, 'the level of the stages is not drawn');
  return level;
};

describe('T33 · read a finished exchanges table', () => {
  it('should show "DATA, R1.3 – R2.3", as the label of the link, on the row of Stage 10 and Stage 2 when their link carries DATA and one signal with no name · REQ-VUE-ya6h', async () => {
    const level = await stagesLevel();

    const row = level.exchanges.find((candidate) => candidate.between === 'Stage 10 — Stage 2');

    assert.equal(row?.exchanged, 'DATA, R1.3 – R2.3');
  });

  it('should show "No exchange at this level" in place of the table when ecc83-pp has one block and no link or rail · REQ-VUE-3p6h', async () => {
    const levels = await placedLevels(await openProject(fixture('ecc83'), 'ecc83-pp'));

    assert.deepEqual(levels.filter((level) => level.path.length > 0).map((level) => [level.blocks.length, level.exchanges.length, level.exchangesNotice]), [[1, 0, 'No exchange at this level']]);
  });

  it('should show no sentence "No exchange at this level" when a level has a link · REQ-VUE-3p6h', async () => {
    const level = await stagesLevel();

    assert.ok(level.exchanges.length > 0);
    assert.equal(level.exchangesNotice, undefined);
  });

  it('should list the links by the natural order of their first block then of their second when the blocks are Stage 10, Stage 2 and Stage 3 · REQ-VUE-0fya', async () => {
    const level = await stagesLevel();

    assert.deepEqual(level.exchanges.map((row) => row.between), ['Stage 2 — Stage 3', 'Stage 10 — Stage 2', 'Stage 10 — Stage 3']);
  });

  it('should list the rails of the root level of complex_hierarchy by the natural order of their net, -VAA before VCC · REQ-VUE-0fya', async () => {
    const levels = await placedLevels(await openProject(fixture('complex_hierarchy')));

    const level = levels.find((candidate) => candidate.path.at(-1) === 'complex_hierarchy');

    assert.deepEqual(level?.exchanges.map((row) => row.exchanged), ['-VAA · power', 'VCC · power']);
  });
});
