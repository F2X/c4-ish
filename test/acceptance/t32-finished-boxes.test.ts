import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture, removeSymbol } from '../support/kicad-edit.ts';
import { boxOf, editedBoard, placedLevels, under } from '../support/placed-boxes.ts';

const REGULATOR = 'block "U101 · 78L05" proposed';
const LONG_ROLE = Array.from({ length: 30 }, (_, index) => `step${index} regulates`).join(' ').slice(0, 300);

describe('T32 · read finished boxes', () => {
  it('should cut the role of U101 · 78L05 after its 80th character with "…" in the box when it is 300 characters long · REQ-VUE-vfpj', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, `role ${LONG_ROLE}`)));

    const block = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === 'U101 · 78L05');
    const role = block?.lines.filter((line) => line.kind === 'role').map((line) => line.text).join(' ');

    assert.equal(LONG_ROLE.length, 300);
    assert.equal(role, `${LONG_ROLE.slice(0, 80).trimEnd()}…`);
  });

  it('should show the whole role of U101 · 78L05 in the details of the block when the box cuts it after 80 characters · REQ-VUE-vfpj', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, `role ${LONG_ROLE}`)));

    const details = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === 'U101 · 78L05')?.details ?? [];

    assert.deepEqual(details.filter((line) => line.kind === 'role').map((line) => line.text), [`Role: ${LONG_ROLE}`]);
  });

  it('should show no role in the details of U101 · 78L05 when its box shows the role "Makes VCC" whole · REQ-VUE-vfpj', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, 'role Makes VCC')));

    const details = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === 'U101 · 78L05')?.details ?? [];

    assert.deepEqual(details.filter((line) => line.kind === 'role'), []);
  });

  it('should show "C101, C102, C103 +2" on the small line of "To place" on the root level of complex_hierarchy · REQ-VUE-51ef', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', (text) => `${text}\n`));

    assert.ok(boxOf(levels, 'To place', 'complex_hierarchy').includes('C101, C102, C103 +2'));
  });

  it('should show "No component" in the box "5 V regulator" when its only component U101 is removed from a copy of complex_hierarchy · REQ-VUE-51ef', async () => {
    const folder = await copyFixture('complex_hierarchy');
    await startProject(folder);
    const blocks = join(folder, 'complex_hierarchy.blocks');
    await writeFile(blocks, (await readFile(blocks, 'utf8')).replace(REGULATOR, 'block "5 V regulator"'));
    await startProject(folder);
    await removeSymbol(folder, 'complex_hierarchy.kicad_sch', 'U101');

    const levels = await placedLevels(await startProject(folder));

    assert.ok(boxOf(levels, '5 V regulator').includes('No component'));
  });

  it('should not show "Role not written" in the box of "To place" in complex_hierarchy · REQ-VUE-e3nk', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', (text) => `${text}\n`));

    assert.ok(!boxOf(levels, 'To place', 'complex_hierarchy').includes('ℹ️ Role not written'));
  });
});
