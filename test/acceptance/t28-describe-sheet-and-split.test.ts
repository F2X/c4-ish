import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openBlock } from '../../src/language/board.ts';
import { linkAt } from '../support/placed-links.ts';
import { boxOf, editedBoard, placedLevels } from '../support/placed-boxes.ts';

const SPLIT = [
  'block "Input"',
  '  P201',
  '  connector P201 in',
  'block "Low-pass filter"',
  '  R201 R202 R203 C201 C202 C203',
  '  role Filters the command',
  '  category signal',
  '',
].join('\n');

describe('T28 · describe a sheet and its split', () => {
  it('should show "Signal processing", with no emoji, in the box of ampli_ht_vertical, with no warning, when `category signal` is written under block "ampli_ht_vertical" in complex_hierarchy · REQ-VUE-zv4b', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}block "ampli_ht_vertical"\n  category signal\n`);

    const levels = await placedLevels(board);

    assert.deepEqual(board.textWarnings, []);
    const box = boxOf(levels, 'ampli_ht_vertical');

    assert.ok(box.includes('Signal processing'));
    assert.ok(!box.includes('〰️'));
  });

  it('should give ampli_ht_vertical the role "Drives the vertical piezo" when it is written under its sheet block in complex_hierarchy · REQ-VUE-zv4b', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}block "ampli_ht_vertical"\n  role Drives the vertical piezo\n`);

    assert.equal(board.root.blocks.find((block) => block.name === 'ampli_ht_vertical')?.role, 'Drives the vertical piezo');
  });

  it('should show the role and "Signal processing", with no emoji, of "Low-pass filter" inside ampli_ht_horizontal when they are written once for the split of ampli_ht.kicad_sch · REQ-VUE-a2t8', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}${SPLIT}`);

    const levels = await placedLevels(board);

    assert.equal(openBlock(board.root, 'ampli_ht_horizontal').blocks.find((block) => block.name === 'Low-pass filter')?.role, 'Filters the command');
    const box = boxOf(levels, 'Low-pass filter', 'ampli_ht_horizontal');

    assert.ok(box.includes('Signal processing'));
    assert.ok(!box.includes('〰️'));
  });

  it('should draw the link of "Input" and "Low-pass filter" inside ampli_ht_horizontal with an arrowhead leaving "Input" when `connector P201 in` is written in the split · REQ-VUE-a2t8', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}${SPLIT}`);

    const link = await linkAt(board, 'ampli_ht_horizontal', 'Input', 'Low-pass filter');

    assert.deepEqual(link.arrowheads, ['Low-pass filter']);
  });
});
