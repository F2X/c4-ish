import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { addCopyOf, copyFixture, renumber } from '../support/kicad-edit.ts';

const SHEET = 'pic_programmer.kicad_sch';
const blocksFile = (folder: string) => join(folder, 'pic_programmer.blocks');

async function savedWith(folder: string, text: string): Promise<string> {
  await writeFile(blocksFile(folder), text);
  await startProject(folder);
  return folder;
}

const editText = async (folder: string, edit: (text: string) => string) => writeFile(blocksFile(folder), edit(await readFile(blocksFile(folder), 'utf8')));

const blocksOf = (board: Board) => board.proposal?.blocks ?? [];
const referencesOf = (board: Board, name: string) => blocksOf(board).find((block) => block.name === name)?.components.map((component) => component.reference).sort();
const newComponents = (board: Board) => blocksOf(board).flatMap((block) => block.components).filter((component) => component.isNew).map((component) => component.reference);

describe('T13 · keep a renumbered component in its block', () => {
  it('should keep R23 in Power and warn "Renumbered in the schematic" with R14 and R23 when the author renumbered R14, which the text names in Power · REQ-VUE-nf7g', async () => {
    const folder = await savedWith(await copyFixture('pic_programmer'), 'block "Power"\n  R14 D9\n');
    await renumber(folder, SHEET, { R14: 'R23' });

    const board = await startProject(folder);

    assert.deepEqual(referencesOf(board, 'Power'), ['D9', 'R23']);
    assert.deepEqual(board.textWarnings, ['Renumbered in the schematic: R14 is now R23, on "Power"']);
    assert.deepEqual(newComponents(board), []);
  });

  it('should show "Renumbered in the schematic" at each opening until the text names R23 when the author renumbered R14 to R23 · REQ-VUE-nf7g', async () => {
    const folder = await savedWith(await copyFixture('pic_programmer'), 'block "Power"\n  R14 D9\n');
    await renumber(folder, SHEET, { R14: 'R23' });

    const first = await startProject(folder);
    const second = await startProject(folder);
    await editText(folder, (text) => text.replace('R14', 'R23'));
    const corrected = await startProject(folder);

    const warning = 'Renumbered in the schematic: R14 is now R23, on "Power"';
    assert.deepEqual([first, second, corrected].map((board) => board.textWarnings), [[warning], [warning], []]);
    assert.deepEqual(referencesOf(corrected, 'Power'), ['D9', 'R23']);
  });

  it('should keep the resistor in Power when it was still R? in the text and the author annotated it R23 · REQ-VUE-yrcb', async () => {
    const folder = await copyFixture('pic_programmer');
    await renumber(folder, SHEET, { R14: 'R?' });
    await savedWith(folder, 'block "Power"\n  R? D9\n');
    await renumber(folder, SHEET, { 'R?': 'R23' });

    const board = await startProject(folder);

    assert.deepEqual(referencesOf(board, 'Power'), ['D9', 'R23']);
    assert.deepEqual(newComponents(board), []);
  });

  it('should keep each resistor in its block and warn "Renumbered in the schematic" for both when R14 (in Power) and R20 (in Sensor) swapped references · REQ-VUE-8g3w', async () => {
    const folder = await savedWith(await copyFixture('pic_programmer'), 'block "Power"\n  R14 D9\nblock "Sensor"\n  R20 Q3\n');
    await renumber(folder, SHEET, { R14: 'R20', R20: 'R14' });

    const board = await startProject(folder);

    assert.deepEqual(referencesOf(board, 'Power'), ['D9', 'R20']);
    assert.deepEqual(referencesOf(board, 'Sensor'), ['Q3', 'R14']);
    assert.deepEqual(board.textWarnings, ['Renumbered in the schematic: R14 is now R20, on "Power"', 'Renumbered in the schematic: R20 is now R14, on "Sensor"']);
  });

  it('should keep R23 in Power, still with the warning, when the user saved another change of the text after the author renumbered R14 to R23 · REQ-VUE-nf7g', async () => {
    const folder = await savedWith(await copyFixture('pic_programmer'), 'block "Power"\n  R14 D9\n');
    await renumber(folder, SHEET, { R14: 'R23' });
    await startProject(folder);
    await editText(folder, (text) => `${text}block "Sensor"\n  R20\n`);

    const saved = await startProject(folder);
    const reopened = await startProject(folder);

    assert.deepEqual([referencesOf(saved, 'Power'), referencesOf(reopened, 'Power')], [['D9', 'R23'], ['D9', 'R23']]);
    assert.deepEqual([saved.textWarnings, reopened.textWarnings], Array(2).fill(['Renumbered in the schematic: R14 is now R23, on "Power"']));
  });

  it('should keep R23 in Power and show the new R14 in "Ungrouped", marked "New", when the author renumbered R14 to R23 and added another R14 · REQ-VUE-8g3w', async () => {
    const folder = await savedWith(await copyFixture('pic_programmer'), 'block "Power"\n  R14 D9\n');
    await renumber(folder, SHEET, { R14: 'R23' });
    await addCopyOf(folder, SHEET, 'R23', 'R14');

    const board = await startProject(folder);

    assert.deepEqual(referencesOf(board, 'Power'), ['D9', 'R23']);
    assert.ok(referencesOf(board, 'Ungrouped')?.includes('R14'));
    assert.deepEqual(newComponents(board), ['R14']);
  });
});
