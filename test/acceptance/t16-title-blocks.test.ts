import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { type SheetDraft, writeProject } from '../support/kicad-schematic.ts';

const linesOf = (board: Board, check: 'Missing title block' | 'Different title block') => board.summary.filter((line) => line.check === check).map((line) => line.text);
const RESISTOR: SheetDraft = { components: [{ reference: 'R1', at: [0, 3.81] }] };

const openWithSub = async (root: SheetDraft, sub: SheetDraft): Promise<Board> =>
  openProject(await writeProject('board', { ...root, sheets: [{ name: 'Sensor', content: { ...RESISTOR, ...sub } }] }));

const openFuseBoard = async (text: string): Promise<Board> =>
  openProject(
    await writeProject('fuse', {
      components: [{ reference: 'U1', at: [0, 3.81], symbol: 'POWERED' }, { reference: 'R1', at: [20, 3.81] }, { reference: 'F1', at: [40, 3.81] }, { reference: 'J2', at: [60, 3.81] }],
      powers: [{ name: '3V3', at: [0, 0] }, { name: 'GND', at: [0, 7.62] }, { name: '3V3', at: [20, 7.62] }],
      labels: [{ name: 'LINE', at: [20, 0] }, { name: 'LINE', at: [40, 0] }, { name: 'OUT', at: [40, 7.62] }, { name: 'OUT', at: [60, 0] }],
    }),
    undefined,
    text,
  );

const noPowerOf = (board: Board, name: string) => {
  const block = board.proposal?.blocks.find((candidate) => candidate.name === name);
  assert.deepEqual(block?.components.map((component) => component.reference), ['F1', 'J2']);
  return block.flags.filter((flag) => flag.check === 'No power').length;
};

describe('T16 · compare title blocks and quiet tool-made blocks', () => {
  it('should list "Revision not set in KiCad" when the root sheet of complex_hierarchy has no revision · REQ-VUE-5fq4', async () => {
    const board = await openProject(await copyFixture('complex_hierarchy'));

    assert.deepEqual(linesOf(board, 'Missing title block'), ['Revision not set in KiCad']);
  });

  it('should list one line for the title, the revision and the date when the title block has none of them · REQ-VUE-5fq4', async () => {
    const board = await openProject(await writeProject('board', RESISTOR));

    assert.deepEqual(linesOf(board, 'Missing title block'), ['Title not set in KiCad', 'Revision not set in KiCad', 'Date not set in KiCad']);
  });

  it('should list no missing title block information when pic_programmer, whose title block is complete, is opened · REQ-VUE-5fq4', async () => {
    const board = await openProject(await copyFixture('pic_programmer'));

    assert.deepEqual(linesOf(board, 'Missing title block'), []);
  });

  it('should flag pic_sockets "Different title block" with both revisions and both dates when pic_programmer is opened · REQ-VUE-radn', async () => {
    const board = await openProject(await copyFixture('pic_programmer'));

    assert.deepEqual(linesOf(board, 'Different title block'), [
      'Different title block: pic_sockets has revision 3 (root sheet: 2) and date Sun 22 Mar 2015 (root sheet: 05 jan 2014)',
    ]);
  });

  it('should flag no different title block when the sub-sheet has the revision and the date of the root sheet · REQ-VUE-radn', async () => {
    const board = await openWithSub({ revision: '2', date: '2026-03-01' }, { revision: '2', date: '2026-03-01' });

    assert.deepEqual(linesOf(board, 'Different title block'), []);
  });

  it('should flag ampli_ht.kicad_sch once with its two blocks when complex_hierarchy uses it twice with revision 1 and the root sheet has none · REQ-VUE-1e2d', async () => {
    const board = await openProject(await copyFixture('complex_hierarchy'));

    assert.deepEqual(linesOf(board, 'Different title block'), ['Different title block: ampli_ht_vertical, ampli_ht_horizontal have revision 1 (root sheet: not set)']);
  });

  it('should flag the dates as different when the root sheet says 2026-03-01 and the sub-sheet 01/03/2026 · REQ-VUE-ng7v', async () => {
    const board = await openWithSub({ revision: '2', date: '2026-03-01' }, { revision: '2', date: '01/03/2026' });

    assert.deepEqual(linesOf(board, 'Different title block'), ['Different title block: Sensor has date 01/03/2026 (root sheet: 2026-03-01)']);
  });

  it('should not flag "Ungrouped" "No power" when it holds only F1 and J2, wired to signals · REQ-VUE-hyrv', async () => {
    const board = await openFuseBoard('block "Logic"\n  U1 R1\n');

    assert.equal(noPowerOf(board, 'Ungrouped'), 0);
  });

  it('should still flag "No power" on the block Fuse of the engineer when it holds only F1 and J2, wired to signals · REQ-VUE-hyrv', async () => {
    const board = await openFuseBoard('block "Logic"\n  U1 R1\nblock "Fuse"\n  F1 J2\n');

    assert.equal(noPowerOf(board, 'Fuse'), 1);
  });
});
