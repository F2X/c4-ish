import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject, startProject } from '../../src/command/project-folder.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture, renumberComponent, revalueComponent } from '../support/kicad-edit.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { blockPanel, drawnSignals, set, setIn, turnSimulateOn } from '../support/simulated-page.ts';

const XILINX = 'sonde xilinx';
const XILINX_SHEET = `${XILINX}.kicad_sch`;

async function xilinxWithOtherName(): Promise<string> {
  const folder = await copyFixture('sonde_xilinx');
  await revalueComponent(folder, XILINX_SHEET, 'U1', 'SN74LS125AN');
  return folder;
}

const programmer = () => copyFixture('pic_programmer');

async function withLines(folder: string, name: string, ...lines: string[]): Promise<Board> {
  const draft = draftBlocksText(await openProject(folder, name));
  return openProject(folder, name, [...lines, draft].join('\n'));
}

async function simulated(board: Board): Promise<ShownNode> {
  const page = await shownPage(board, [board.root.title]);
  turnSimulateOn(page);
  return page;
}

function blockOf(board: Board, reference: string): string {
  const block = board.root.blocks.find((candidate) => candidate.components.some((component) => component.reference === reference));
  assert.ok(block, `no block holds ${reference}`);
  return block.name;
}

const detailLines = (page: ShownNode, board: Board, reference: string) =>
  blockPanel(page, blockOf(board, reference)).findAll((node) => node.tag === 'p').map((node) => node.text);

function checksOf(page: ShownNode): string[] {
  const [panel] = page.findAll((node) => node.tag === 'section' && node.findAll((child) => child.tag === 'h2' && child.text === 'Checks').length > 0);
  assert.ok(panel, 'no "Checks" panel is shown');
  return panel.findAll((node) => node.tag === 'li').map((node) => node.text);
}

function enableGateBAndSend(page: ShownNode, board: Board): void {
  setIn(page, blockOf(board, 'J1'), 'CTRL-D3', 0);
  setIn(page, blockOf(board, 'J1'), 'TDI-DIN-D0', 1);
}

const drawnState = (page: ShownNode, name: string) =>
  drawnSignals(page).flatMap((text) => text.match(new RegExp(`(?<![\\w-])${name} · [^,]+`)) ?? []);

describe('V4 T11 the line that says how a chip behaves', () => {
  it('should say "U1 · behaves like 74LS125 (written in the blocks text)" and "U2 · behaves like 74LS125 (known by the tool)" in the details of their blocks when the blocks text holds "chip U1 74LS125" in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-72f1', async () => {
    const board = await withLines(await xilinxWithOtherName(), XILINX, 'chip U1 74LS125');
    const page = await simulated(board);

    const lines = [detailLines(page, board, 'U1'), detailLines(page, board, 'U2')];

    assert.ok(lines[0]!.includes('U1 · behaves like 74LS125 (written in the blocks text)'), lines[0]!.join(' | '));
    assert.ok(lines[1]!.includes('U2 · behaves like 74LS125 (known by the tool)'), lines[1]!.join(' | '));
  });

  it('should say "Not simulated: U1" in the details of its block when no line says how U1 behaves in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-2by4', async () => {
    const board = await openProject(await xilinxWithOtherName(), XILINX);
    const page = await simulated(board);

    const lines = detailLines(page, board, 'U1');

    assert.ok(lines.includes('Not simulated: U1'), lines.join(' | '));
  });

  it('should warn "Unknown chip "74LS999" on line 2 for U2, ignored (allowed: 74LS125, 74HC125)" when line 2 of the blocks text is "chip U2 74LS999" in pic_programmer · REQ-SIM-fyp3', async () => {
    const board = await withLines(await programmer(), 'pic_programmer', '# chips', 'chip U2 74LS999');

    const page = await shownPage(board, [board.root.title]);

    assert.ok(checksOf(page).includes('⚠️ Unknown chip "74LS999" on line 2 for U2, ignored (allowed: 74LS125, 74HC125)'), checksOf(page).join(' | '));
  });

  it('should warn "Pins do not match: U5 and 74LS125" when the blocks text holds "chip U5 74LS125" in pic_programmer · REQ-SIM-afk9', async () => {
    const board = await withLines(await programmer(), 'pic_programmer', 'chip U5 74LS125');

    const page = await shownPage(board, [board.root.title]);

    assert.ok(checksOf(page).includes('⚠️ Pins do not match: U5 and 74LS125'), checksOf(page).join(' | '));
  });

  it('should warn "Second chip line on line 4 for U2, ignored" and still bring DATA-RB7 to 1 from PC-DATA-OUT when the blocks text starts with the lines U9 74LS125, U2 74LS999, U5 74LS125 and U2 74LS125 in pic_programmer · REQ-SIM-p134', async () => {
    const board = await withLines(await programmer(), 'pic_programmer', 'chip U9 74LS125', 'chip U2 74LS999', 'chip U5 74LS125', 'chip U2 74LS125');
    const page = await simulated(board);

    set(page, 'PC-DATA-OUT', 1);

    assert.ok(checksOf(page).includes('⚠️ Second chip line on line 4 for U2, ignored'), checksOf(page).join(' | '));
    assert.deepEqual([...new Set(drawnState(page, 'DATA-RB7'))], ['DATA-RB7 · 1 (deduced)']);
  });

  it('should warn "Not in the schematic: U9" and open the board when the blocks text holds "chip U9 74LS125" in pic_programmer · REQ-SIM-nhnq', async () => {
    const board = await withLines(await programmer(), 'pic_programmer', 'chip U9 74LS125');

    const page = await shownPage(board, [board.root.title]);

    assert.ok(checksOf(page).includes('⚠️ Not in the schematic: U9'), checksOf(page).join(' | '));
    assert.ok(drawnSignals(page).length > 0, 'the board is not drawn');
  });

  it('should bring TDI-DIN to 1 when CTRL-D3 is set to 0, TDI-DIN-D0 to 1 and the blocks text holds "chip U1 74LS125" in sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-sanb', async () => {
    const board = await withLines(await xilinxWithOtherName(), XILINX, 'chip U1 74LS125');
    const page = await simulated(board);

    enableGateBAndSend(page, board);

    assert.deepEqual([...new Set(drawnState(page, 'TDI-DIN'))], ['TDI-DIN · 1 (deduced)']);
  });

  it('should say "U2 · behaves like 74LS125 (written in the blocks text)" when the blocks text holds "chip U2 74LS125" in pic_programmer, where U2 has the value 74HC125 · REQ-SIM-sanb', async () => {
    const board = await withLines(await programmer(), 'pic_programmer', 'chip U2 74LS125');
    const page = await simulated(board);

    const lines = detailLines(page, board, 'U2');

    assert.ok(lines.includes('U2 · behaves like 74LS125 (written in the blocks text)'), lines.join(' | '));
  });

  it('should still simulate the chip and not warn that it is missing when U1, named by "chip U1 74LS125", is renumbered U7 in the schematic of sonde xilinx where U1 has the value SN74LS125AN · REQ-SIM-nhnq', async () => {
    const folder = await xilinxWithOtherName();
    const textFile = join(folder, `${XILINX}.blocks`);
    await startProject(folder, XILINX);
    await writeFile(textFile, `chip U1 74LS125\n${await readFile(textFile, 'utf8')}`);
    await startProject(folder, XILINX);
    await renumberComponent(folder, XILINX_SHEET, 'U1', 'U7');

    const board = await startProject(folder, XILINX);
    const page = await simulated(board);
    enableGateBAndSend(page, board);

    assert.deepEqual([...new Set(drawnState(page, 'TDI-DIN'))], ['TDI-DIN · 1 (deduced)']);
    const warnings = checksOf(page);
    assert.equal(warnings.filter((warning) => warning.includes('Not in the schematic')).length, 0, warnings.join(' | '));
    assert.equal(warnings.filter((warning) => warning.includes('Renumbered in the schematic: U1 is now U7')).length, 1, warnings.join(' | '));
  });
});
