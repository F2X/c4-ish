import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Block, Board } from '../../src/language/board.ts';
import { addCopyOf, changeValue, copyFixture, removeSymbol } from '../support/kicad-edit.ts';

const SHEET = 'pic_programmer.kicad_sch';
const ROLE = 'Makes the 13 V programming voltage';

const blocksFile = (folder: string) => join(folder, 'pic_programmer.blocks');

async function savedWithRole(blockName: string, role = ROLE): Promise<string> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const text = await readFile(blocksFile(folder), 'utf8');
  const header = `block "${blockName}" proposed\n`;
  await writeFile(blocksFile(folder), text.includes(header) ? text.replace(header, `${header}  role ${role}\n`) : `${text}block "${blockName}"\n  role ${role}\n`);
  await startProject(folder);
  return folder;
}

const blocksOf = (board: Board) => [...board.root.blocks, ...(board.proposal?.blocks ?? [])];

function blockNamed(board: Board, name: string): Block {
  const block = blocksOf(board).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not shown`);
  return block;
}

const toReread = (board: Board) => blocksOf(board).filter((block) => block.isRoleToReread).map((block) => block.name);

describe('T10 · say what a block is for', () => {
  it('should show "Makes the 13 V programming voltage" on U4 · LT1373 when the user wrote it as the role of that block · REQ-VUE-2v14', async () => {
    const folder = await savedWithRole('U4 · LT1373');

    const board = await startProject(folder);

    assert.equal(blockNamed(board, 'U4 · LT1373').role, ROLE);
    assert.deepEqual(toReread(board), []);
  });

  it('should show the role on pic_sockets at the root, with no text warning, when the user wrote one for that sheet block · REQ-VUE-2v14', async () => {
    const folder = await savedWithRole('pic_sockets', 'Holds the chip to program');

    const board = await startProject(folder);

    assert.equal(board.root.blocks.find((block) => block.name === 'pic_sockets')?.role, 'Holds the chip to program');
    assert.deepEqual(board.textWarnings, []);
  });

  it('should write no role and flag no block for it when pic_programmer is opened for the first time · REQ-VUE-q4tb', async () => {
    const folder = await copyFixture('pic_programmer');

    const board = await startProject(folder);
    const reopened = await startProject(folder);

    assert.doesNotMatch(await readFile(blocksFile(folder), 'utf8'), /^\s*role\b/m);
    for (const opened of [board, reopened]) {
      assert.deepEqual(blocksOf(opened).filter((block) => block.role !== undefined || block.isRoleToReread), []);
      assert.deepEqual(blocksOf(opened).flatMap((block) => block.flags).filter((flag) => /role/i.test(flag.text)), []);
      assert.deepEqual(opened.textWarnings, []);
    }
  });

  it('should mark the role of U4 · LT1373 "To re-read" when R16, in that block, went from 62K to 68K since the user last saved the text · REQ-VUE-9020', async () => {
    const folder = await savedWithRole('U4 · LT1373');
    await changeValue(folder, SHEET, 'R16', '68K');

    const board = await startProject(folder);

    assert.equal(blockNamed(board, 'U4 · LT1373').components.find((component) => component.reference === 'R16')?.value, '68K');
    assert.deepEqual(toReread(board), ['U4 · LT1373']);
  });

  it('should remove "To re-read" when the user saves the text after R16 went from 62K to 68K · REQ-VUE-9020', async () => {
    const folder = await savedWithRole('U4 · LT1373');
    await changeValue(folder, SHEET, 'R16', '68K');
    const before = await startProject(folder);
    await writeFile(blocksFile(folder), `${await readFile(blocksFile(folder), 'utf8')}# read again\n`);

    const board = await startProject(folder);
    const reopened = await startProject(folder);

    assert.deepEqual(toReread(before), ['U4 · LT1373']);
    assert.deepEqual([toReread(board), toReread(reopened)], [[], []]);
  });

  it('should mark the role of D9 · GREEN-LED "To re-read" when R22, connected to that block, was added and the block is marked "Changed in the schematic" · REQ-VUE-9020', async () => {
    const folder = await savedWithRole('D9 · GREEN-LED', 'Shows that the board is powered');
    await addCopyOf(folder, SHEET, 'R14', 'R22');

    const board = await startProject(folder);

    assert.equal(blockNamed(board, 'D9 · GREEN-LED').isChangedInSchematic, true);
    assert.deepEqual(toReread(board), ['D9 · GREEN-LED']);
  });

  it('should mark the role of pic_sockets "To re-read" when C6 was deleted from that sheet since the user last saved the text · REQ-VUE-9020', async () => {
    const folder = await savedWithRole('pic_sockets', 'Holds the chip to program');
    await removeSymbol(folder, 'pic_sockets.kicad_sch', 'C6');

    const board = await startProject(folder);

    assert.deepEqual(toReread(board), ['pic_sockets']);
  });

  it('should mark no role "To re-read" when R16, in the block of U4, changed and only U3 · 7805 has a role · REQ-VUE-9020', async () => {
    const folder = await savedWithRole('U3 · 7805', 'Makes the 5 V supply');
    await changeValue(folder, SHEET, 'R16', '68K');

    const board = await startProject(folder);

    assert.equal(blockNamed(board, 'U3 · 7805').role, 'Makes the 5 V supply');
    assert.deepEqual(toReread(board), []);
  });
});
