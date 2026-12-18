import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { placedLevels } from '../support/placed-boxes.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

async function exchangesAt(name: string, levelName: string) {
  const level = (await placedLevels(await openProject(fixture(name)))).find((candidate) => candidate.path.at(-1) === levelName);
  assert.ok(level, `${levelName} is not drawn`);
  return level.exchanges;
}

describe('T26 · read the exchanges of a level', () => {
  it('should list under the root diagram of complex_hierarchy one row for the rail -VAA from "Outside sub-sheets" to both amplifiers · REQ-VUE-wxd9', async () => {
    const rows = await exchangesAt('complex_hierarchy', 'complex_hierarchy');

    assert.deepEqual(rows, [{ between: 'Outside sub-sheets → ampli_ht_vertical, ampli_ht_horizontal', exchanged: '⚡ -VAA' }]);
  });

  it('should list in "Outside sub-sheets" of pic_programmer the link of U2 · 74HC125 and J1 · DB9-FEMAL with its signals, then the rail VCC from U3 · 7805 · REQ-VUE-wxd9', async () => {
    const rows = await exchangesAt('pic_programmer', 'Outside sub-sheets');

    assert.deepEqual(rows[0], { between: 'U2 · 74HC125 — J1 · DB9-FEMAL', exchanged: 'VPP_ON, PC-DATA-OUT, PC-CLOCK-OUT, PC-DATA-IN' });
    assert.deepEqual(rows.slice(1).map((row) => row.exchanged), ['⚡ VCC']);
    assert.match(rows[1]!.between, /^U3 · 7805 → /);
  });
});
