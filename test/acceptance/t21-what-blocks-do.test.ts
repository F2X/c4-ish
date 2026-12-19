import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PlacedBlock, PlacedLevel } from '../../src/command/layout.ts';
import { startProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';

const PURPOSE = 'Amplifies two commands to high voltage to drive two piezo actuators, one per channel (vertical and horizontal).';
const ROLE = 'Makes VCC (5 V) from +12V';

const blocksFile = (folder: string) => join(folder, 'complex_hierarchy.blocks');

async function openedWith(edit: (text: string) => string): Promise<readonly PlacedLevel[]> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(blocksFile(folder), edit(await readFile(blocksFile(folder), 'utf8')));
  return (await viewOf(await startProject(folder))).levels;
}

const renamedRegulator = (text: string) => text.replace('block "U101 · 78L05" proposed\n  U101\n', `block "5 V regulator"\n  U101\n  role ${ROLE}\n`);

function boxOf(levels: readonly PlacedLevel[], name: string): readonly string[] {
  const block: PlacedBlock | undefined = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block.lines.map((line) => line.text);
}

const levelAt = (levels: readonly PlacedLevel[], last: string) => levels.find((level) => level.path.at(-1) === last);

const componentCount = /^\d+ components?$/;

describe('T21 · read what the board and each block do', () => {
  it('should show "Purpose not written: add the line `purpose <sentence>` to the blocks text" once, under the title, and no purpose line in the board box, when the blocks text of complex_hierarchy has no purpose line · REQ-VUE-645q', async () => {
    const levels = await openedWith((text) => text);

    for (const level of levels) assert.equal(level.purpose.text, 'ℹ️ Purpose not written: add the line `purpose <sentence>` to the blocks text');
    assert.deepEqual(levels[0]!.blocks.map((block) => block.lines.map((line) => line.text)), [['68 components']]);
  });

  it('should show "Role not written" in the box of U102 · ICL7660 and write no role line when complex_hierarchy is opened · REQ-VUE-297k', async () => {
    const folder = await copyFixture('complex_hierarchy');

    const levels = (await viewOf(await startProject(folder))).levels;

    assert.ok(boxOf(levels, 'U102 · ICL7660').includes('ℹ️ Role not written'));
    assert.doesNotMatch(await readFile(blocksFile(folder), 'utf8'), /^\s*role\b/m);
  });

  it('should show the purpose "Amplifies two commands to high voltage to drive two piezo actuators, one per channel (vertical and horizontal)." under the title at the root and in ampli_ht_vertical when the blocks text of complex_hierarchy holds that purpose line · REQ-VUE-b8ch', async () => {
    const levels = await openedWith((text) => text.replace('\n', `\npurpose ${PURPOSE}\n`));

    assert.equal(levelAt(levels, 'complex_hierarchy')?.purpose.text, PURPOSE);
    assert.equal(levelAt(levels, 'ampli_ht_vertical')?.purpose.text, PURPOSE);
  });

  it('should show "Makes VCC (5 V) from +12V" first in the box of "5 V regulator" and no component count when the blocks text of complex_hierarchy gives U101 that block and role · REQ-VUE-hh13', async () => {
    const levels = await openedWith(renamedRegulator);

    const box = boxOf(levels, '5 V regulator');

    assert.equal(box.filter((line) => line !== 'Power supply').join(' ').startsWith(ROLE), true);
    assert.equal(box.some((line) => componentCount.test(line)), false);
  });

  it('should show the small line "U101 · 78L05" in the box of "5 V regulator" when the blocks text of complex_hierarchy renames the block of U101 · REQ-VUE-64rp', async () => {
    const levels = await openedWith(renamedRegulator);

    assert.ok(boxOf(levels, '5 V regulator').includes('U101 · 78L05'));
  });

  it('should show the small line "ampli_ht.kicad_sch" in the box of ampli_ht_vertical when complex_hierarchy is opened · REQ-VUE-64rp', async () => {
    const levels = (await viewOf(await startProject(await copyFixture('complex_hierarchy')))).levels;

    assert.ok(boxOf(levels, 'ampli_ht_vertical').includes('ampli_ht.kicad_sch'));
  });
});
