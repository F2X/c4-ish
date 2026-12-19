import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { railsAt } from '../support/placed-rails.ts';

describe('T22 · read the supplies as rails', () => {
  it('should draw one rail VCC from U101 · 78L05 reaching U102 · ICL7660, "Ungrouped", ampli_ht_vertical and ampli_ht_horizontal, and no ground, on the root level of complex_hierarchy · REQ-VUE-q88z', async () => {
    const board = await startProject(await copyFixture('complex_hierarchy'));

    const rails = await railsAt(board, 'Outside sub-sheets', 'VCC');

    assert.equal(rails.length, 1);
    assert.equal(rails[0]?.text, '⚡ VCC');
    assert.deepEqual(rails[0]?.sources, ['U101 · 78L05']);
    assert.deepEqual([...(rails[0]?.receivers ?? [])].sort(), ['U102 · ICL7660', 'Ungrouped']);
    assert.deepEqual(await railsAt(board, 'Outside sub-sheets', 'GND'), []);
  });
});
