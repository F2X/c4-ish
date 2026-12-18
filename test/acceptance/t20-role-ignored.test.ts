import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';

describe('T20 · be told a role was ignored', () => {
  it('should warn \'Role ignored: "Outside sub-sheets"\' when the blocks text of a copy of pic_programmer gives the role "Holds the programmer" to block "Outside sub-sheets" · REQ-VUE-e9y8', async () => {
    const folder = await copyFixture('pic_programmer');
    await startProject(folder);
    const file = join(folder, 'pic_programmer.blocks');
    await writeFile(file, `${await readFile(file, 'utf8')}block "Outside sub-sheets"\n  role Holds the programmer\n`);

    const view = await viewOf(await startProject(folder));

    assert.deepEqual(view.board.textWarnings, ['Role ignored: "Outside sub-sheets"']);
  });
});
