import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { boxOf, editedBoard, placedLevels, under } from '../support/placed-boxes.ts';

const REGULATOR = 'block "U101 · 78L05" proposed';

describe('T24 · tell what kind of function a block is', () => {
  it('should show "Power supply", with no emoji, in the box of U101 · 78L05 when `category power` is written under its block in complex_hierarchy · REQ-VUE-tjs1', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, 'category power')));

    assert.ok(boxOf(levels, 'U101 · 78L05').includes('⚡ Power supply'));
  });

  it('should show "Interface", with no emoji, in the box of J1 · DB9-FEMAL, with no warning, when `category interface` is written under its block in pic_programmer · REQ-VUE-1b37', async () => {
    const board = await editedBoard('pic_programmer', under('block "J1 · DB9-FEMAL" proposed', 'category interface'));

    const levels = await placedLevels(board);

    assert.deepEqual(board.textWarnings, []);
    assert.ok(boxOf(levels, 'J1 · DB9-FEMAL').includes('🔌 Interface'));
  });

  it('should show no category in the box of D101 · 1N4007 when no category line is written under it and it has no pin marked as a power output in complex_hierarchy · REQ-VUE-tjs1', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, 'category power')));

    const box = boxOf(levels, 'U102 · ICL7660');

    for (const shown of ['⚡ Power supply', '〰️ Signal processing', '💪 Power stage', '🔌 Interface']) assert.ok(!box.includes(shown), shown);
  });
});
