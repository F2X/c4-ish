import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startNetlist, startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';

const FIXTURES = new URL('../fixtures/', import.meta.url);
const fixture = (path: string) => fileURLToPath(new URL(path, FIXTURES));

interface Folder {
  readonly folder: string;
  readonly blocksFile: string;
  readonly netlist: (extension?: string) => string;
}

async function folderOf(name: string, source: string, netlistSource: string | undefined): Promise<Folder> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-folder-'));
  await cp(fixture(source), folder, { recursive: true });
  const netlist = (extension = '.net') => join(folder, `${name}${extension}`);
  if (netlistSource !== undefined) await cp(fixture(netlistSource), netlist());
  return { folder, blocksFile: join(folder, `${name}.blocks`), netlist };
}

const pic = (hasNetlist = true) => folderOf('pic_programmer', 'pic_programmer', hasNetlist ? 'netlists/kicad-cli/pic_programmer.net' : undefined);

const blocksOf = (board: Board) => (board.proposal ?? board.root).blocks;
const newComponents = (board: Board) => blocksOf(board).flatMap((block) => block.components).filter((component) => component.isNew).map((component) => component.reference);
const changedBlocks = (board: Board) => blocksOf(board).filter((block) => block.changedIn !== undefined).map((block) => block.name);
const powerNetsOf = (board: Board, name: string) => blocksOf(board).find((block) => block.name === name)?.powerNets ?? [];

async function powered(files: Folder): Promise<void> {
  await startProject(files.folder);
  await writeFile(files.blocksFile, `${await readFile(files.blocksFile, 'utf8')}power VPP\n`);
}

describe('one folder, several files', () => {
  it('should mark nothing New nor changed when pic_programmer.net is opened alone after the KiCad project pic_programmer in the same folder · REQ-VUE-yc5g', async () => {
    const files = await pic();
    await startProject(files.folder);
    await writeFile(files.blocksFile, `${await readFile(files.blocksFile, 'utf8')}# checked\n`);
    await startProject(files.folder);

    const board = await startNetlist(files.netlist());

    assert.deepEqual(newComponents(board), []);
    assert.deepEqual(changedBlocks(board), []);
  });
  it('should open the project and state Not read: pic_programmer.net, the folder is opened as its KiCad project when the folder of pic_programmer holds pic_programmer.net · REQ-VUE-4a47', async () => {
    const files = await pic();

    const board = await startProject(files.folder);

    const lines = board.summary.map(({ text }) => text);
    assert.ok(lines.includes('Not read: pic_programmer.net, the folder is opened as its KiCad project'), lines.join('\n'));
  });
  it('should draft the blocks again and state Blocks text not found: ecc83-pp.blocks, saved at an earlier opening, is drafted again when ecc83-pp.blocks was saved then deleted and the converted ecc83-pp.net is reopened · REQ-VUE-r3xq', async () => {
    const files = await folderOf('ecc83-pp', 'netlists', 'netlists/ecc83-pp.net');
    await startNetlist(files.netlist());
    await writeFile(files.blocksFile, `${await readFile(files.blocksFile, 'utf8')}# checked\n`);
    await startNetlist(files.netlist());
    await rm(files.blocksFile);

    const board = await startNetlist(files.netlist());

    const lines = board.summary.map(({ text }) => text);
    assert.ok(lines.includes('Blocks text not found: ecc83-pp.blocks, saved at an earlier opening, is drafted again'), lines.join('\n'));
    assert.ok(!(await readFile(files.blocksFile, 'utf8')).includes('# checked'));
  });
  it('should warn nothing and make VPP a power net of U2 · 74HC125 and U4 · LT1373 when power VPP is written in pic_programmer.blocks and the KiCad project is opened · REQ-VUE-gxa0', async () => {
    const files = await pic(false);
    await powered(files);

    const board = await startProject(files.folder);

    assert.deepEqual(board.textWarnings, []);
    assert.ok(powerNetsOf(board, 'U2 · 74HC125').includes('VPP'));
    assert.ok(powerNetsOf(board, 'U4 · LT1373').includes('VPP'));
  });
  it('should show the blocks of the project and make VPP a power net of U2 · 74HC125 and U4 · LT1373 when pic_programmer.net is opened alone after the project whose pic_programmer.blocks holds power VPP · REQ-VUE-yc5g', async () => {
    const files = await pic();
    await powered(files);
    const project = await startProject(files.folder);

    const board = await startNetlist(files.netlist());

    assert.deepEqual(blocksOf(board).map((block) => block.name), blocksOf(project).map((block) => block.name));
    assert.ok(powerNetsOf(board, 'U2 · 74HC125').includes('VPP'));
    assert.ok(powerNetsOf(board, 'U4 · LT1373').includes('VPP'));
  });
  it('should show the block Push-pull stage when it was named through ecc83-pp.net and ecc83-pp.kicad_net is opened in the same folder · REQ-VUE-q4q3', async () => {
    const files = await folderOf('ecc83-pp', 'netlists', 'netlists/ecc83-pp.net');
    await startNetlist(files.netlist());
    const drafted = await readFile(files.blocksFile, 'utf8');
    await writeFile(files.blocksFile, drafted.replace('block "U1 · ECC83" proposed', 'block "Push-pull stage" proposed'));
    await cp(files.netlist(), files.netlist('.kicad_net'));

    const board = await startNetlist(files.netlist('.kicad_net'));

    assert.ok(blocksOf(board).some((block) => block.name === 'Push-pull stage'), blocksOf(board).map((block) => block.name).join(', '));
  });
});
