import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openBlock } from '../../src/language/board.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

const LOW_PASS = 'block "Low-pass filter"\n  R201 R202 R203 C201 C202 C203\nblock "Amplifier"\n  U201\n';

describe('T31 · see a rail that comes from another level', () => {
  it('should draw inside the split ampli_ht_vertical the rail "-VAA · power · from U102 · ICL7660", entering from the edge and reaching each block that receives -VAA · REQ-VUE-y1bm', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}${LOW_PASS}`);
    const receiving = openBlock(board.root, 'ampli_ht_vertical').blocks.filter((block) => block.powerNets.includes('-VAA')).map((block) => block.name);

    const level = (await placedLevels(board)).find((candidate) => candidate.path.at(-1) === 'ampli_ht_vertical');
    const rail = level?.supplies.find((supply) => supply.net === '-VAA');

    assert.ok(receiving.length > 0, 'no block of the split receives -VAA');
    assert.equal(rail?.text, '-VAA · power · from U102 · ICL7660');
    assert.deepEqual(rail?.receivers, receiving);
    assert.ok(rail?.lines.some((line) => line.isSource && line.points.some(([, y]) => y === 0)), 'the rail does not enter from the edge');
  });
});
