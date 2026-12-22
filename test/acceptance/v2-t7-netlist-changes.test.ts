import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startNetlist } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { renamed, swapped, withCopyOf } from '../support/netlist-edit.ts';

const FIXTURES = new URL('../fixtures/netlists/', import.meta.url);
const PIC_PROGRAMMER = 'kicad-cli/pic_programmer.net';
const CONVERTED = 'ecc83-pp.net';
const RENUMBERED = 'Renumbered in the netlist: R21 is now R30, on "D12 · YELLOW-LED"';

interface Opened {
  readonly path: string;
  readonly blocksFile: string;
}

async function opened(fixture: string, isSaved: boolean): Promise<Opened> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, fixture.split('/').pop()!);
  const blocksFile = path.replace(/\.net$/, '.blocks');
  await cp(fileURLToPath(new URL(fixture, FIXTURES)), path);
  await startNetlist(path);
  if (isSaved) {
    await writeFile(blocksFile, `${await readFile(blocksFile, 'utf8')}# checked\n`);
    await startNetlist(path);
  }
  return { path, blocksFile };
}

async function exportedAgain(fixture: string, edit: (netlist: string) => string, isSaved = true): Promise<Opened & { readonly board: Board }> {
  const files = await opened(fixture, isSaved);
  await writeFile(files.path, edit(await readFile(files.path, 'utf8')));
  return { ...files, board: await startNetlist(files.path) };
}

const blocksOf = (board: Board) => (board.proposal ?? board.root).blocks;
const newComponents = (board: Board) => blocksOf(board).flatMap((block) => block.components).filter((component) => component.isNew).map((component) => component.reference);
const changedBlocks = (board: Board) => blocksOf(board).filter((block) => block.changedIn !== undefined).map((block) => block.name);
const blockHolding = (board: Board, reference: string) => blocksOf(board).find((block) => block.components.some((component) => component.reference === reference))?.name;
const placedBlock = async (board: Board, name: string) => {
  const block = (await viewOf(board)).levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block;
};

describe('reopen a netlist exported again after a change', () => {
  it('should keep R30 in D12 · YELLOW-LED without the mark New when R21 is renumbered to R30 in the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-q24c', async () => {
    const { board } = await exportedAgain(PIC_PROGRAMMER, (netlist) => renamed(netlist, 'R21', 'R30'));

    assert.equal(blockHolding(board, 'R30'), 'D12 · YELLOW-LED');
    assert.deepEqual(newComponents(board), []);
  });
  it('should mark R2 Changed in the netlist: 1.5K → 100K and R3 Changed in the netlist: 100K → 1.5K when R2 and R3 are swapped in ecc83-pp.net converted again after the user saved the blocks text · REQ-VUE-qenv', async () => {
    const { board } = await exportedAgain(CONVERTED, (netlist) => swapped(netlist, 'R2', 'R3'));

    const details = (await placedBlock(board, 'U1 · ECC83')).details.map(({ text }) => text);

    assert.ok(details.includes('R2 · 100K · ✏️ Changed in the netlist: 1.5K → 100K'), details.join('\n'));
    assert.ok(details.includes('R3 · 1.5K · ✏️ Changed in the netlist: 100K → 1.5K'), details.join('\n'));
  });
  it('should warn Renumbered in the netlist: R21 is now R30, on "D12 · YELLOW-LED" when R21 is renumbered to R30 in the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-sqkm', async () => {
    const { board } = await exportedAgain(PIC_PROGRAMMER, (netlist) => renamed(netlist, 'R21', 'R30'));

    assert.ok(board.textWarnings.includes(RENUMBERED), board.textWarnings.join('\n'));
  });
  it('should show Changed in the netlist and not Changed in the schematic on the card of U3 · 7805 when C10, copied from C2, is added to the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-sqkm', async () => {
    const { board } = await exportedAgain(PIC_PROGRAMMER, (netlist) => withCopyOf(netlist, 'C2', 'C10'));

    const lines = (await placedBlock(board, 'U3 · 7805')).lines.map(({ text }) => text);

    assert.ok(lines.includes('✏️ Changed in the netlist'), lines.join('\n'));
    assert.ok(!lines.includes('✏️ Changed in the schematic'));
  });
  it('should mark C10 New and only U3 · 7805 changed when C10, copied from C2, is added to the pic_programmer netlist exported again after the user saved the blocks text · REQ-VUE-a40w', async () => {
    const { board } = await exportedAgain(PIC_PROGRAMMER, (netlist) => withCopyOf(netlist, 'C2', 'C10'));

    assert.deepEqual(newComponents(board), ['C10']);
    assert.deepEqual(changedBlocks(board), ['U3 · 7805']);
  });
  it('should keep the warning Renumbered in the netlist at the next opening and drop it once the text names R30 when R21 is renumbered to R30 in the pic_programmer netlist · REQ-VUE-nf7g', async () => {
    const { path, blocksFile } = await exportedAgain(PIC_PROGRAMMER, (netlist) => renamed(netlist, 'R21', 'R30'));

    const next = await startNetlist(path);
    await writeFile(blocksFile, (await readFile(blocksFile, 'utf8')).replace(/\bR21\b/, 'R30'));
    const named = await startNetlist(path);

    assert.ok(next.textWarnings.includes(RENUMBERED), next.textWarnings.join('\n'));
    assert.ok(!named.textWarnings.some((warning) => warning.startsWith('Renumbered')), named.textWarnings.join('\n'));
    assert.equal(blockHolding(named, 'R30'), 'D12 · YELLOW-LED');
  });
  it('should mark U1 · ECC83 changed and R5 New when R2 becomes R5 in ecc83-pp.net converted again after the user saved the blocks text · REQ-VUE-1vgf', async () => {
    const { board } = await exportedAgain(CONVERTED, (netlist) => renamed(netlist, 'R2', 'R5'));

    assert.ok(changedBlocks(board).includes('U1 · ECC83'), changedBlocks(board).join(', '));
    assert.deepEqual(newComponents(board), ['R5']);
  });
  it('should mark nothing New nor changed when C10 is added to the pic_programmer netlist before the user ever saved the blocks text · REQ-VUE-yqsr', async () => {
    const { board } = await exportedAgain(PIC_PROGRAMMER, (netlist) => withCopyOf(netlist, 'C2', 'C10'), false);

    assert.deepEqual(newComponents(board), []);
    assert.deepEqual(changedBlocks(board), []);
  });
});
