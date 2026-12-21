import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DetailLine } from '../../src/command/layout.ts';
import { editedBoard, placedLevels, under } from '../support/placed-boxes.ts';

const REGULATOR = 'block "U101 · 78L05" proposed';
const ROLE = 'Makes VCC (5 V) from +12V for the charge pump and for the logic of both amplifier channels';

async function detailsOf(name: string, edit: (text: string) => string): Promise<readonly DetailLine[]> {
  const levels = await placedLevels(await editedBoard('complex_hierarchy', edit));
  const block = levels.flatMap((level) => level.withOrigin!.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block.details;
}

const lineOf = (lines: readonly DetailLine[], start: string) => lines.find((line) => line.text.startsWith(start));

describe('T38 · spot what the tool drafted', () => {
  it('should say "drafted by the tool" on the component line of U101 · 78L05 when complex_hierarchy is opened for the first time and "Show origin" is on · REQ-VUE-ab79', async () => {
    const lines = await detailsOf('U101 · 78L05', (text) => `${text}\n`);

    assert.deepEqual(lineOf(lines, 'U101 · 78L05'), { kind: 'component', text: 'U101 · 78L05', origin: 'drafted by the tool' });
  });

  it('should keep "written in the blocks text" on the role line of U101 · 78L05 when she writes a role longer than 80 characters under the block still marked "Proposed" and "Show origin" is on · REQ-VUE-ab79', async () => {
    const lines = await detailsOf('U101 · 78L05', under(REGULATOR, `role ${ROLE}`));

    assert.equal(lineOf(lines, 'Role: ')?.origin, 'written in the blocks text');
    assert.equal(lineOf(lines, 'U101 · 78L05')?.origin, 'drafted by the tool');
  });

  it('should keep "read from the schematic" on the power nets line of U101 · 78L05 when the block is still marked "Proposed" and "Show origin" is on · REQ-VUE-ab79', async () => {
    const lines = await detailsOf('U101 · 78L05', (text) => `${text}\n`);

    assert.equal(lineOf(lines, 'Power nets: ')?.origin, 'read from the schematic');
  });
});
