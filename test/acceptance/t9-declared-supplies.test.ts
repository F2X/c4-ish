import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { type Board } from '../../src/language/board.ts';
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

describe('T9 · declare where a supply comes from', () => {
  it('should draw one rail VPP from U4 · LT1373 reaching U2 · 74HC125 and "Ungrouped", marked "Declared" when "Show origin" is on, when VPP is declared on the block of U4 · REQ-VUE-ygs9', async () => {
    const board = await withSupplies(['U4 · LT1373', 'VPP']);

    const [rails, withOrigin] = [await railsAt(board, 'pic_programmer', 'VPP'), await railsAt(board, 'pic_programmer', 'VPP', true)];

    assert.deepEqual(rails.map(({ text, sources, receivers }) => ({ text, sources, receivers })), [{ text: 'VPP · power', sources: ['U4 · LT1373'], receivers: ['U2 · 74HC125', 'Ungrouped'] }]);
    assert.deepEqual(withOrigin.map(({ text }) => text), ['VPP · power · Declared']);
  });

  it('should draw a rail VCC_PIC from U2 · 74HC125 reaching pic_sockets, D12 · YELLOW-LED and Ungrouped at the root, marked "Declared" when "Show origin" is on, when VCC_PIC is declared on the block of U2 · REQ-VUE-ygs9', async () => {
    const board = await withSupplies(['U2 · 74HC125', 'VCC_PIC']);

    const [rails, withOrigin] = [await railsAt(board, 'pic_programmer', 'VCC_PIC'), await railsAt(board, 'pic_programmer', 'VCC_PIC', true)];

    assert.deepEqual(rails.map(({ text, sources, receivers }) => ({ text, sources, receivers })), [{ text: 'VCC_PIC · power', sources: ['U2 · 74HC125'], receivers: ['pic_sockets', 'D12 · YELLOW-LED', 'Ungrouped'] }]);
    assert.deepEqual(withOrigin.map(({ text }) => text), ['VCC_PIC · power · Declared']);
  });

  it('should draw no rail and warn "Supply not found in this block" when VPP is declared on the block of U3, which has no pin on it · REQ-VUE-y6tz', async () => {
    const board = await withSupplies(['U3 · 7805', 'VPP']);

    const rails = await railsAt(board, 'pic_programmer', 'VPP');

    assert.deepEqual(rails, []);
    assert.deepEqual(board.textWarnings, ['Supply not found in this block: VPP on "U3 · 7805"']);
  });

  it('should keep the rail of U3 and warn "Source already in the schematic" when VCC, which U3 drives, is declared on the block of U2 · REQ-VUE-6c0s', async () => {
    const before = await railsAt(await withSupplies(), 'pic_programmer', 'VCC');

    const board = await withSupplies(['U2 · 74HC125', 'VCC']);

    assert.deepEqual(before[0]?.sources, ['U3 · 7805']);
    assert.deepEqual(await railsAt(board, 'pic_programmer', 'VCC'), before);
    assert.deepEqual(board.textWarnings, ['Source already in the schematic: VCC on "U2 · 74HC125"']);
  });

  it('should draw one rail VPP with both blocks as its sources, reaching "Ungrouped" and not linking them, when VPP is declared on the blocks of U4 and U2 · REQ-VUE-etha', async () => {
    const board = await withSupplies(['U4 · LT1373', 'VPP'], ['U2 · 74HC125', 'VPP']);

    const rails = await railsAt(board, 'pic_programmer', 'VPP');

    assert.equal(rails.length, 1);
    assert.deepEqual(rails[0]?.sources, ['U2 · 74HC125', 'U4 · LT1373']);
    assert.deepEqual(rails[0]?.receivers, ['Ungrouped']);
    assert.deepEqual([...(rails[0]?.lineBlocks ?? [])].sort(), ['U2 · 74HC125', 'U4 · LT1373', 'Ungrouped']);
  });

  it('should list VPP and VCC_PIC once each under "Unknown source" and flag no block for them when nothing is declared in pic_programmer · REQ-VUE-m08q', async () => {
    const board = await withSupplies();

    const flags = board.root.blocks.flatMap((block) => block.flags.map((flag) => flag.text));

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
