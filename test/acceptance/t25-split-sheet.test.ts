import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type Board, openBlock } from '../../src/language/board.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

const LOW_PASS = 'block "Low-pass filter"\n  R201 R202 R203 C201 C202 C203\n';
const split = () => editedBoard('complex_hierarchy', (text) => `${text}${LOW_PASS}`);
const referencesIn = (board: Board, sheet: string, block: string) =>
  openBlock(board.root, sheet).blocks.find((candidate) => candidate.name === block)?.components.map((component) => component.reference).sort();

describe('T25 · open the inside of an amplifier', () => {
  it('should open ampli_ht_vertical onto "Low-pass filter" with R201 to C203 when the blocks text of complex_hierarchy splits ampli_ht.kicad_sch with them · REQ-VUE-bf2q', async () => {
    const board = await split();

    assert.deepEqual(referencesIn(board, 'ampli_ht_vertical', 'Low-pass filter'), ['C201', 'C202', 'C203', 'R201', 'R202', 'R203']);
  });

  it('should open ampli_ht_horizontal onto "Low-pass filter" with R301 to C303, the components at the same place, when the split is written with R201 to C203 · REQ-VUE-bf2q', async () => {
    const board = await split();

    assert.deepEqual(referencesIn(board, 'ampli_ht_horizontal', 'Low-pass filter'), ['C301', 'C302', 'C303', 'R301', 'R302', 'R303']);
  });

  it('should draw "Low-pass filter" and "Ungrouped" inside ampli_ht_vertical, with no proposed block and no warning, when the blocks text splits ampli_ht.kicad_sch · REQ-VUE-43pv', async () => {
    const board = await split();

    const level = (await placedLevels(board)).find((candidate) => candidate.path.at(-1) === 'ampli_ht_vertical');

    assert.deepEqual(level?.blocks.map((block) => block.name).sort(), ['Low-pass filter', 'Ungrouped']);
    assert.ok(openBlock(board.root, 'ampli_ht_vertical').blocks.every((block) => !block.isProposed));
    assert.deepEqual(board.textWarnings, []);
  });
});

describe('T25 · checks of a split sheet used twice', () => {
  it('should list the "No power" information of "Low-pass filter" once in the Checks when the blocks text splits ampli_ht.kicad_sch, used by ampli_ht_vertical and ampli_ht_horizontal · REQ-VUE-bf2q', async () => {
    const board = await split();

    const lines = board.summary.filter((line) => line.text.includes('Low-pass filter'));

    assert.equal(lines.length, 1, lines.map((line) => line.text).join(' | '));
  });
});
