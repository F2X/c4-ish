import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { openBlock } from '../../src/language/board.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

describe('T19 · read the signals that stay inside a block', () => {
  it('should list PIEZO_IN, PIEZO_OUT, S_OUT+ and Vpil_0_3,3V, in that order, in the panel of ampli_ht_vertical when complex_hierarchy is opened · REQ-VUE-hzpz', async () => {
    const view = await viewOf(await openProject(fixture('complex_hierarchy')));

    const block = view.board.root.blocks.find((candidate) => candidate.name === 'ampli_ht_vertical');

    assert.deepEqual(block?.innerSignals, ['PIEZO_IN', 'PIEZO_OUT', 'S_OUT+', 'Vpil_0_3,3V']);
  });
  it('should list 12Vext, which joins P102 to D101, in the panel of D101 · 1N4007 when the user opens "Outside sub-sheets" of complex_hierarchy · REQ-VUE-hzpz', async () => {
    const view = await viewOf(await openProject(fixture('complex_hierarchy')));

    const block = openBlock(view.board.root, 'Outside sub-sheets').blocks.find((candidate) => candidate.name === 'D101 · 1N4007');

    assert.deepEqual(block?.innerSignals, ['12Vext']);
  });
});
