import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { editedBoard, placedLevels, under } from '../support/placed-boxes.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const REGULATOR = 'block "U101 · 78L05" proposed';
const PURPOSE = 'Drives two piezo actuators.';

async function removeSheet(folder: string, sheetName: string): Promise<void> {
  const file = join(folder, 'complex_hierarchy.kicad_sch');
  const source = await readFile(file, 'utf8');
  const start = source.lastIndexOf('(sheet\n', source.indexOf(`"Sheetname" "${sheetName}"`));
  let depth = 0;
  let end = start;
  do {
    depth += source[end] === '(' ? 1 : source[end] === ')' ? -1 : 0;
    end += 1;
  } while (depth > 0);
  await writeFile(file, source.slice(0, start) + source.slice(end));
}

describe('T36 · keep a stable purpose', () => {
  it('should show the purpose of the board on every level when `purpose` is written inside the section of U101 · 78L05 in complex_hierarchy · REQ-VUE-c8vq', async () => {
    const board = await editedBoard('complex_hierarchy', under(REGULATOR, `purpose ${PURPOSE}`));

    const levels = await placedLevels(board);

    assert.equal(board.purpose, PURPOSE);
    assert.ok(levels.length > 0);
    assert.deepEqual(levels.map((level) => level.purpose), levels.map(() => ({ text: PURPOSE, kind: 'role' })));
    assert.deepEqual(board.textWarnings, []);
  });

  it('should keep the purpose with no "To re-read" and no block ampli_ht_horizontal at the root when that sheet is deleted from complex_hierarchy since the user last saved the text with a `purpose` · REQ-VUE-nw0y', async () => {
    const folder = await copyFixture('complex_hierarchy');
    await startProject(folder);
    const file = join(folder, 'complex_hierarchy.blocks');
    await writeFile(file, `purpose ${PURPOSE}\n${await readFile(file, 'utf8')}`);
    await startProject(folder);
    await removeSheet(folder, 'ampli_ht_horizontal');

    const board = await startProject(folder);

    const levels = await placedLevels(board);
    assert.ok(levels.length > 0);
    for (const level of levels) assert.deepEqual(level.purpose, { text: PURPOSE, kind: 'role' });
    assert.ok(!levels.find((level) => level.path.length === 1)!.blocks.some((block) => block.name === 'ampli_ht_horizontal'));
  });
});
