import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DetailLine } from '../../src/command/layout.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

const REGULATOR = 'block "U101 · 78L05" proposed';
const ROLE = 'Makes VCC (5 V) from +12V for the charge pump and for the logic of both amplifier channels';

const written = (text: string) => text.replace(REGULATOR, 'block "U101 · 78L05"').replace('block "U101 · 78L05"\n', `block "U101 · 78L05"\n  role ${ROLE}\n`);

async function detailsOf(name: string): Promise<readonly DetailLine[]> {
  const levels = await placedLevels(await editedBoard('complex_hierarchy', written));
  const block = levels.flatMap((level) => level.withOrigin!.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block.details;
}

const lineOf = (lines: readonly DetailLine[], start: string) => lines.find((line) => line.text.startsWith(start));

describe('T34 · know where each detail line comes from', () => {
  it('should say "written in the blocks text" on the role line of U101 · 78L05 when its role, longer than 80 characters, is written in the blocks text of complex_hierarchy and "Show origin" is on · REQ-VUE-391a', async () => {
    const lines = await detailsOf('U101 · 78L05');

    assert.deepEqual(lineOf(lines, 'Role: '), { kind: 'role', text: `Role: ${ROLE}`, origin: 'written in the blocks text' });
  });

  it('should say "read from the schematic" on the power nets line of U101 · 78L05 when complex_hierarchy is opened and "Show origin" is on · REQ-VUE-391a', async () => {
    const lines = await detailsOf('U101 · 78L05');

    assert.deepEqual(lineOf(lines, 'Power nets: '), { kind: 'power', text: 'Power nets: GND, +12V, VCC', origin: 'read from the schematic' });
  });

  it('should say "written in the blocks text" on the component line of U101 · 78L05 when the blocks text of complex_hierarchy lists U101 under it and "Show origin" is on · REQ-VUE-391a', async () => {
    const lines = await detailsOf('U101 · 78L05');

    assert.deepEqual(lineOf(lines, 'U101 · 78L05'), { kind: 'component', text: 'U101 · 78L05', origin: 'written in the blocks text' });
  });

  it('should say "read from the schematic" on every line of the block ampli_ht_vertical when complex_hierarchy is opened and "Show origin" is on · REQ-VUE-391a', async () => {
    const lines = await detailsOf('ampli_ht_vertical');

    assert.ok(lines.length > 0);
    assert.deepEqual([...new Set(lines.map((line) => line.origin))], ['read from the schematic']);
  });
});
