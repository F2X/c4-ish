import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels, under } from '../support/placed-boxes.ts';
import { copyFixture, removeSymbol } from '../support/kicad-edit.ts';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const REGULATOR = 'block "U101 · 78L05" proposed';
const PURPOSE = 'Drives two piezo actuators.';

describe('T36 · keep a stable purpose', () => {
  it('should show the purpose of the board on every level when `purpose` is written inside the section of U101 · 78L05 in complex_hierarchy · REQ-VUE-c8vq', async () => {
    const board = await editedBoard('complex_hierarchy', under(REGULATOR, `purpose ${PURPOSE}`));

    const levels = await placedLevels(board);

    assert.equal(board.purpose, PURPOSE);
    assert.ok(levels.length > 0);
    assert.deepEqual(levels.map((level) => level.purpose), levels.map(() => ({ text: PURPOSE, kind: 'role' })));
    assert.deepEqual(board.textWarnings, []);
  });

  it('should show the purpose with no "To re-read" when D101 was deleted from complex_hierarchy.kicad_sch since the user last saved the text · REQ-VUE-nw0y', async () => {
    const folder = await copyFixture('complex_hierarchy');
    await startProject(folder);
    const file = join(folder, 'complex_hierarchy.blocks');
    await writeFile(file, `purpose ${PURPOSE}\n${await readFile(file, 'utf8')}`);
    await startProject(folder);
    await removeSymbol(folder, 'complex_hierarchy.kicad_sch', 'D101');

    const board = await startProject(folder);

    const levels = (await viewOf(board)).levels;
    assert.ok(levels.length > 0);
    for (const level of levels) assert.deepEqual(level.purpose, { text: PURPOSE, kind: 'role' });
  });
});
