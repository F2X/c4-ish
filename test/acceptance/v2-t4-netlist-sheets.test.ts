import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openNetlist } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { goUp, OUTSIDE_SUB_SHEETS, openBlock, pathLabel } from '../../src/language/board.ts';
import type { Board } from '../../src/language/board.ts';

const PIC_PROGRAMMER = fileURLToPath(new URL('../fixtures/netlists/kicad-cli/pic_programmer.net', import.meta.url));
const SOCKETS = ['C6', 'C7', 'P2', 'P3', 'U1', 'U5', 'U6'];

async function openedAlone(): Promise<Board> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, 'pic_programmer.net');
  await cp(PIC_PROGRAMMER, path);
  return openNetlist(path);
}

describe('open alone the netlist of a board spread over sheets', () => {
  it('should show a block pic_sockets holding C6 C7 P2 P3 U1 U5 U6 when the pic_programmer netlist, with 7 components on /pic_sockets/, is opened alone · REQ-VUE-ygzz', async () => {
    const board = await openedAlone();

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');

    assert.deepEqual(sockets?.components.map((component) => component.reference).sort(), SOCKETS);
  });
  it('should name the sheet block exactly pic_sockets, as the author named the sheet, when the pic_programmer netlist is opened alone · REQ-VUE-d8dv', async () => {
    const board = await openedAlone();

    const sheetBlocks = board.root.blocks.filter((block) => block.components.some((component) => SOCKETS.includes(component.reference)));

    assert.deepEqual(sheetBlocks.map((block) => block.name), ['pic_sockets']);
  });
  it('should place the 56 root-sheet components in proposed blocks of the root level next to pic_sockets, with no block "Outside sub-sheets", when the pic_programmer netlist is opened alone · REQ-VUE-vabx', async () => {
    const board = await openedAlone();

    const rootLevel = (await viewOf(board)).levels.find((level) => level.path.length === 1)!;

    const others = board.root.blocks.filter((block) => block.name !== 'pic_sockets');
    assert.equal(others.flatMap((block) => block.components).length, 56);
    assert.ok(others.every((block) => block.isProposed));
    assert.ok(rootLevel.blocks.some((block) => block.name === 'pic_sockets'));
    assert.ok(!rootLevel.blocks.some((block) => block.name === OUTSIDE_SUB_SHEETS));
  });
  it('should end the path with pic_sockets and lead back up to pic_programmer when the block pic_sockets of the pic_programmer netlist is opened · REQ-VUE-0dmc', async () => {
    const board = await openedAlone();

    const sockets = openBlock(board.root, 'pic_sockets');
    const back = goUp(board, sockets);

    assert.equal(pathLabel(sockets), 'pic_programmer › pic_sockets');
    assert.equal(back, board.root);
  });
});
