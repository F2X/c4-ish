import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { addCopyOf, copyFixture, removeSymbol } from '../support/kicad-edit.ts';

const SHEET = 'pic_programmer.kicad_sch';

async function savedPicProgrammer(edit: (text: string) => string): Promise<string> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const file = join(folder, 'pic_programmer.blocks');
  await writeFile(file, edit(await readFile(file, 'utf8')));
  await startProject(folder);
  return folder;
}

const changedBlocks = (board: Board) => (board.proposal?.blocks ?? []).filter((block) => block.changedIn !== undefined).map((block) => block.name);
const newComponents = (board: Board) =>
  (board.proposal?.blocks ?? []).flatMap((block) => block.components).filter((component) => component.isNew).map((component) => component.reference);

describe('see what the schematic changed', () => {
  it("should mark R22 \"New\" and the blocks it connects to \"Changed in the schematic\" when the author added R22 to pic_programmer since the user last saved the text and the project is reopened · REQ-VUE-a40w", async () => {
    const folder = await savedPicProgrammer((text) => `${text}# checked\n`);
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    const board = await startProject(folder);

    assert.deepEqual(newComponents(board), ['R22']);
    assert.deepEqual(changedBlocks(board), ['D9 · GREEN-LED']);
  });
  it("should keep the marks at each opening until the user next saves the text when R22 was added on Tuesday and the project is opened again on Wednesday without saving the text · REQ-VUE-a40w", async () => {
    const folder = await savedPicProgrammer((text) => `${text}# checked\n`);
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    const wednesday = await startProject(folder);
    const again = await startProject(folder);
    const file = join(folder, 'pic_programmer.blocks');
    await writeFile(file, `${await readFile(file, 'utf8')}# R22 seen\n`);
    const afterSave = await startProject(folder);

    assert.deepEqual([newComponents(wednesday), changedBlocks(wednesday)], [['R22'], ['D9 · GREEN-LED']]);
    assert.deepEqual([newComponents(again), changedBlocks(again)], [['R22'], ['D9 · GREEN-LED']]);
    assert.deepEqual([newComponents(afterSave), changedBlocks(afterSave)], [[], []]);
  });
  it("should mark the block that named R14 \"Changed in the schematic\" when the author deleted R14 from pic_programmer while the text still names it and the project is reopened · REQ-VUE-1vgf", async () => {
    const folder = await savedPicProgrammer((text) => text.replace('  R14 D9', '  D9').replace('block "U4 · LT1373" proposed', 'block "U4 · LT1373" proposed\n  R14'));
    await removeSymbol(folder, SHEET, 'R14');

    const board = await startProject(folder);

    assert.deepEqual(changedBlocks(board), ['U4 · LT1373']);
    assert.deepEqual(newComponents(board), []);
  });
});
