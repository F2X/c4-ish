import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { type Board, openBlock } from '../../src/language/board.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import { railsAt } from '../support/placed-rails.ts';

const PIC_PROGRAMMER = join(import.meta.dirname, '..', 'fixtures', 'pic_programmer');

async function withSupplies(...declarations: readonly (readonly [block: string, net: string])[]): Promise<Board> {
  const draft = draftBlocksText(await openProject(PIC_PROGRAMMER));
  const text = declarations.reduce((current, [block, net]) => {
    const header = `block "${block}" proposed\n`;
    assert.ok(current.includes(header), `${block} is not in the draft`);
    return current.replace(header, `${header}  supplies ${net}\n`);
  }, draft);
  return openProject(PIC_PROGRAMMER, undefined, text);
}

const outsideOf = (board: Board) => openBlock(board.root, 'Outside sub-sheets');

describe('T9 · declare where a supply comes from', () => {
  it('should draw one "Declared" rail VPP from U4 · LT1373 reaching U2 · 74HC125 and "Ungrouped" when VPP is declared on the block of U4 · REQ-VUE-ygs9', async () => {
    const board = await withSupplies(['U4 · LT1373', 'VPP']);

    const rails = await railsAt(board, 'Outside sub-sheets', 'VPP');

    assert.deepEqual(rails.map(({ text, sources, receivers }) => ({ text, sources, receivers })), [{ text: '⚡ VPP · Declared', sources: ['U4 · LT1373'], receivers: ['U2 · 74HC125', 'Ungrouped'] }]);
  });

  it('should draw a "Declared" rail VCC_PIC from "Outside sub-sheets" reaching pic_sockets at the root when VCC_PIC is declared on the block of U2 · REQ-VUE-ygs9', async () => {
    const board = await withSupplies(['U2 · 74HC125', 'VCC_PIC']);

    const rails = await railsAt(board, 'pic_programmer', 'VCC_PIC');

    assert.deepEqual(rails.map(({ text, sources, receivers }) => ({ text, sources, receivers })), [{ text: '⚡ VCC_PIC · Declared', sources: ['Outside sub-sheets'], receivers: ['pic_sockets'] }]);
  });

  it('should draw no rail and warn "Supply not found in this block" when VPP is declared on the block of U3, which has no pin on it · REQ-VUE-y6tz', async () => {
    const board = await withSupplies(['U3 · 7805', 'VPP']);

    const rails = await railsAt(board, 'Outside sub-sheets', 'VPP');

    assert.deepEqual(rails, []);
    assert.deepEqual(board.textWarnings, ['Supply not found in this block: VPP on "U3 · 7805"']);
  });

  it('should keep the rail of U3 and warn "Source already in the schematic" when VCC, which U3 drives, is declared on the block of U2 · REQ-VUE-6c0s', async () => {
    const before = await railsAt(await withSupplies(), 'Outside sub-sheets', 'VCC');

    const board = await withSupplies(['U2 · 74HC125', 'VCC']);

    assert.deepEqual(before[0]?.sources, ['U3 · 7805']);
    assert.deepEqual(await railsAt(board, 'Outside sub-sheets', 'VCC'), before);
    assert.deepEqual(board.textWarnings, ['Source already in the schematic: VCC on "U2 · 74HC125"']);
  });

  it('should draw one rail VPP with both blocks as its sources, reaching "Ungrouped" and not linking them, when VPP is declared on the blocks of U4 and U2 · REQ-VUE-etha', async () => {
    const board = await withSupplies(['U4 · LT1373', 'VPP'], ['U2 · 74HC125', 'VPP']);

    const rails = await railsAt(board, 'Outside sub-sheets', 'VPP');

    assert.equal(rails.length, 1);
    assert.deepEqual(rails[0]?.sources, ['U2 · 74HC125', 'U4 · LT1373']);
    assert.deepEqual(rails[0]?.receivers, ['Ungrouped']);
    assert.deepEqual([...(rails[0]?.lineBlocks ?? [])].sort(), ['U2 · 74HC125', 'U4 · LT1373', 'Ungrouped']);
  });

  it('should list VPP and VCC_PIC once each under "Unknown source" and flag no block for them when nothing is declared in pic_programmer · REQ-VUE-m08q', async () => {
    const board = await withSupplies();

    const flags = [board.root, outsideOf(board)].flatMap((level) => level.blocks.flatMap((block) => block.flags.map((flag) => flag.text)));

    assert.deepEqual(board.unknownSources.map((source) => source.net).sort(), ['VCC_PIC', 'VPP']);
    assert.deepEqual(flags.filter((text) => /VPP|VCC_PIC/.test(text)), []);
  });

  it('should keep only VCC_PIC under "Unknown source" when VPP is declared on the block of U4 · REQ-VUE-m08q', async () => {
    const board = await withSupplies(['U4 · LT1373', 'VPP']);

    assert.deepEqual(board.unknownSources.map((source) => source.net), ['VCC_PIC']);
  });

  it('should not list GND under "Unknown source" when pic_programmer, which has PWR_FLAG on GND, is opened · REQ-VUE-m08q', async () => {
    const board = await withSupplies();

    assert.ok(board.unknownSources.length > 0);
    assert.ok(!board.unknownSources.some((source) => source.net === 'GND'));
  });
});
