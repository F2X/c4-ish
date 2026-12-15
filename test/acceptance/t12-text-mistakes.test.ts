import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject, startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture, removeSymbol } from '../support/kicad-edit.ts';

const blocksOf = (board: Board) => board.proposal?.blocks ?? [];
const referencesOf = (board: Board, name: string) => blocksOf(board).find((block) => block.name === name)?.components.map((component) => component.reference).sort();
const holdersOf = (board: Board, reference: string) =>
  blocksOf(board).filter((block) => block.components.some((component) => component.reference === reference)).map((block) => block.name);

const openEcc83 = async (text: string) => openProject(await copyFixture('ecc83'), 'ecc83-pp', text);
const openAmpliThen = (line: string) => openEcc83(`block "Ampli"\n  U1 C1\n${line}\n  C2 R1\n`);

describe('T12 · be told about mistakes in the blocks text', () => {
  it('should keep the components of Power, not marked "Proposed", and warn "Unreadable line" 3 when its mark is misspelt Proposd · REQ-VUE-cjbn', async () => {
    const board = await openAmpliThen('block "Power" Proposd');

    assert.deepEqual(referencesOf(board, 'Ampli'), ['C1', 'U1']);
    assert.deepEqual(referencesOf(board, 'Power'), ['C2', 'R1']);
    assert.equal(blocksOf(board).find((block) => block.name === 'Power')?.isProposed, false);
    assert.deepEqual(board.textWarnings, ['Unreadable line 3: "Proposd" after block "Power" is not "proposed", ignored']);
  });

  it('should put the components of a block without a name in "Ungrouped" and warn "Unreadable line" with the line numbers when ecc83-pp is reopened · REQ-VUE-cjbn', async () => {
    const board = await openAmpliThen('block');

    assert.deepEqual(referencesOf(board, 'Ampli'), ['C1', 'U1']);
    assert.deepEqual([...holdersOf(board, 'C2'), ...holdersOf(board, 'R1')], ['Ungrouped', 'Ungrouped']);
    assert.deepEqual(board.textWarnings, ['Unreadable line 3: block, ignored', 'Unreadable line 4: C2 R1, ignored']);
  });

  it('should warn "Not in the schematic" with R99 and its block, and apply the rest of the text, when R99 is added to a block of pic_programmer · REQ-VUE-cqcv', async () => {
    const board = await openProject(await copyFixture('pic_programmer'), undefined, 'block "Supply"\n  U3 R99 C2\nblock "Light"\n  R14 D9\n');

    assert.deepEqual(referencesOf(board, 'Supply'), ['C2', 'U3']);
    assert.deepEqual(referencesOf(board, 'Light'), ['D9', 'R14']);
    assert.deepEqual(board.textWarnings, ['Not in the schematic: R99 on "Supply"']);
  });

  it('should warn "Not in the schematic" with R14 and its block when R14 was deleted from pic_programmer and the text still names it · REQ-VUE-cqcv', async () => {
    const folder = await copyFixture('pic_programmer');
    await writeFile(join(folder, 'pic_programmer.blocks'), 'block "Light"\n  R14 D9\n');
    await startProject(folder);
    await removeSymbol(folder, 'pic_programmer.kicad_sch', 'R14');

    const board = await startProject(folder);

    assert.deepEqual(referencesOf(board, 'Light'), ['D9']);
    assert.deepEqual(board.textWarnings, ['Not in the schematic: R14 on "Light"']);
  });

  it('should show C1 in Ampli only and warn "In two blocks" with C1, Ampli and Power when the text names C1 in both · REQ-VUE-63gz', async () => {
    const board = await openEcc83('block "Ampli"\n  U1 C1\nblock "Power"\n  C1 C2\n');

    assert.deepEqual(holdersOf(board, 'C1'), ['Ampli']);
    assert.deepEqual(board.textWarnings, ['In two blocks: C1 on "Ampli" and "Power", shown in "Ampli"']);
  });

  it('should put the components below in "Ungrouped" and warn "Unreadable line" when the word block is misspelt blok · REQ-VUE-cjbn', async () => {
    const board = await openAmpliThen('blok "Power"');

    assert.deepEqual(referencesOf(board, 'Ampli'), ['C1', 'U1']);
    assert.deepEqual([...holdersOf(board, 'C2'), ...holdersOf(board, 'R1')], ['Ungrouped', 'Ungrouped']);
    assert.deepEqual(board.textWarnings, ['Unreadable line 3: blok "Power", ignored', 'Unreadable line 4: C2 R1, ignored']);
  });

  it('should keep the components below in their block and warn "Unreadable line" when the word supplies is misspelt suplies inside a block · REQ-VUE-cjbn', async () => {
    const board = await openAmpliThen('  suplies VCC');

    assert.deepEqual(referencesOf(board, 'Ampli'), ['C1', 'C2', 'R1', 'U1']);
    assert.deepEqual(board.textWarnings, ['Unreadable line 3: suplies VCC, ignored']);
  });

  it('should read the mark as "Proposed", without a warning, when it is written Proposed with a capital letter · REQ-VUE-cjbn', async () => {
    const board = await openAmpliThen('block "Power" Proposed');

    assert.deepEqual(referencesOf(board, 'Power'), ['C2', 'R1']);
    assert.equal(blocksOf(board).find((block) => block.name === 'Power')?.isProposed, true);
    assert.deepEqual(board.textWarnings, []);
  });
});
