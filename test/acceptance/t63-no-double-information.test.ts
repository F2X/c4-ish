import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PlacedLevel } from '../../src/command/layout.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';

const blockOf = (levels: readonly PlacedLevel[], name: string) => {
  const block = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block;
};

describe('show each information once', () => {
  it('should keep the notes and the information "No power" of Serial port on its box only, its details giving its components and power nets, when pic_programmer is opened with the blocks text of the living doc · REQ-VUE-a54h', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT));

    const serial = blockOf(levels, 'Serial port');

    assert.ok(serial.lines.some((line) => line.text === '📝 RTS'));
    assert.deepEqual([...new Set(serial.details.map((line) => line.kind))], ['component', 'power']);
  });

  it('should keep the mark "Shared file" of ampli_ht_vertical on its box only when complex_hierarchy is opened · REQ-VUE-a54h', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', (text) => `${text}\n`));

    const amplifier = blockOf(levels, 'ampli_ht_vertical');

    assert.ok(amplifier.lines.some((line) => line.text.startsWith('♻️ Shared file')));
    assert.ok(!amplifier.details.some((line) => line.kind === 'shared-file' || line.kind === 'note' || line.kind === 'flag'));
  });

  it('should give no origin on any line of the details of U101 · 78L05 when "Show origin" is off in complex_hierarchy · REQ-VUE-391a', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', (text) => `${text}\n`));

    const regulator = blockOf(levels, 'U101 · 78L05');

    assert.ok(regulator.details.length > 0);
    assert.ok(regulator.details.every((line) => line.origin === undefined), JSON.stringify(regulator.details));
  });

  it('should draw "To place" as a receiver of no rail and name it in no row of the exchanges table when pic_programmer is opened with no blocks text · REQ-VUE-srcm', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', (text) => `${text}\n`));

    const root = levels.find((level) => level.path.join() === 'pic_programmer')!;

    assert.ok(root.blocks.some((block) => block.name === 'To place'));
    assert.ok(!root.supplies.some((supply) => supply.receivers.includes('To place')));
    assert.ok(!root.exchanges.some((row) => row.between.includes('To place')), JSON.stringify(root.exchanges));
  });

  it('should write `block "To place" proposed` in the drafted text, and read a line `block "Ungrouped" proposed` as the block "To place", with no block "Ungrouped" and no warning, in pic_programmer · REQ-VUE-64bh', async () => {
    let drafted = '';
    const board = await editedBoard('pic_programmer', (text) => {
      drafted = text;
      return text.replace('block "To place" proposed', 'block "Ungrouped" proposed');
    });

    const names = board.root.blocks.map((block) => block.name);

    assert.ok(drafted.includes('block "To place" proposed'), drafted);
    assert.ok(names.includes('To place'));
    assert.ok(!names.includes('Ungrouped'));
    assert.deepEqual(board.textWarnings, []);
  });
});
