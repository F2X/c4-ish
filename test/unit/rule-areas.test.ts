import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { addArea, copyFixture, rectangle } from '../support/kicad-edit.ts';

const D201_PIN_END = 68.58;

async function notToOrderWithAreaAbove(gap: number): Promise<string[]> {
  const folder = await copyFixture('complex_hierarchy');
  await addArea(folder, 'ampli_ht.kicad_sch', rectangle(184.5, 66, 186.5, D201_PIN_END - gap));
  const board = await openProject(folder, 'complex_hierarchy');
  return board.notToOrder.map(({ reference }) => reference);
}

describe('rule areas', () => {
  it('should mark the component when the area stops within the round end KiCad draws on a pin', async () => {
    const references = await notToOrderWithAreaAbove(0.3);

    assert.deepEqual(references, ['D201', 'D301']);
  });

  it('should not mark the component when the area stops further than that from the pin end', async () => {
    const references = await notToOrderWithAreaAbove(0.5);

    assert.deepEqual(references, []);
  });
});
