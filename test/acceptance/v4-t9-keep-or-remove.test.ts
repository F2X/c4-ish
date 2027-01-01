import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture, removeSymbol } from '../support/kicad-edit.ts';
import { buttonNamed, heldSonde, J1, play, stepText } from '../support/playback-page.ts';
import { type ShownNode, shownPage, updateView } from '../support/shown-page.ts';
import { blockPanel, buttonsIn, detailsOf, goUp, labelOf, namesIn, openLevel, picProgrammer, set, setIn, simulating, sondeXilinx, stateIn, stateOf } from '../support/simulated-page.ts';

const U1 = 'U1 · 74LS125';
const J2 = 'J2 · DB9MALE';
const SCHEMATIC = 'sonde xilinx.kicad_sch';
const SET_ON_J1 = [['CTRL-D3', 0], ['TDI-DIN-D0', 1], ['TD0-PROG-D4', 0], ['CLK-D1', 1]] as const;

const SONDE_TEXT = `block "J1 · DB25MALE"
  J1 R4 R6 R10 R9 R7 R8
block "U1 · 74LS125"
  U1 R2 R14 C4 R11 R13 R12 C3 C2 C5
block "U2 · 74LS125"
  U2
block "J2 · DB9MALE"
  D2 J2
block "P1 · CONN_6"
  P1
block "D1 · BAT46"
  R1 D1
`;

async function servedSonde(blocksText?: string) {
  const folder = await copyFixture('sonde_xilinx');
  const open = (text = blocksText) => openProject(folder, 'sonde xilinx', text);
  const board = await open();
  const page = await simulating(shownPage(board, [board.root.title], { isServed: true }));
  const update = async (text?: string) => updateView(page, await open(text));
  return { folder, page, update };
}

async function renameLabel(folder: string, former: string, name: string): Promise<void> {
  const path = join(folder, SCHEMATIC);
  const source = await readFile(path, 'utf8');
  assert.ok(source.includes(`(label "${former}"`), `no label ${former}`);
  await writeFile(path, source.replaceAll(`(label "${former}"`, `(label "${name}"`));
}

const canvasOf = (page: ShownNode) => page.findAll((node) => node.className === 'canvas')[0]!;

function scrollDrawing(page: ShownNode): ShownNode {
  const canvas = canvasOf(page);
  Object.assign(canvas, { scrollLeft: 300, scrollTop: 40 });
  return canvas;
}

const scrollOf = (canvas: ShownNode) => [canvas.scrollLeft, canvas.scrollTop];

const isSimulateOn = (page: ShownNode) =>
  page.findAll((node) => node.tag === 'label' && node.text.trim() === 'Simulate')[0]!.findAll((node) => node.tag === 'input').map((box) => (box as ShownNode & { checked: boolean }).checked);

function remove(row: ShownNode, name: string): void {
  const [button] = row.findAll((node) => node.tag === 'button' && labelOf(node) === `Remove the state of ${name}`);
  assert.ok(button, `no button removes the state of ${name}`);
  assert.equal(button.text, 'Remove');
  button.click();
}

const setButtons = (name: string) => [`Set ${name} to 0`, `Set ${name} to 1`];

describe('V4 T9 keep or remove the set states', () => {
  it('should keep TDI-DIN-D0 at 1 with the word "set" when R7 is removed from the schematic after TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-80yr', async () => {
    const { folder, page, update } = await servedSonde();
    setIn(page, J1, 'TDI-DIN-D0', 1);
    await removeSymbol(folder, SCHEMATIC, 'R7');

    await update();

    assert.equal(stateIn(page, J1, 'TDI-DIN-D0'), '1 (set)');
  });

  it('should show PWR_3,3-5V at 1 with the word "supply" and no button, then "unknown", when a power line for it is added to the blocks text, then removed, after it is set to 0 in sonde xilinx · REQ-SIM-80yr', async () => {
    const { page, update } = await servedSonde(SONDE_TEXT);
    set(page, 'PWR_3,3-5V', 0);

    await update(`${SONDE_TEXT}power PWR_3,3-5V\n`);
    const asSupply = [stateIn(page, J2, 'PWR_3,3-5V'), buttonsIn(page, J2, 'PWR_3,3-5V')];
    await update(SONDE_TEXT);

    assert.deepEqual([asSupply, stateOf(page, 'PWR_3,3-5V')], [['1 (supply)', []], 'unknown']);
  });

  it('should show "unknown" on PROG, then on TD0-PROG-D4, when TD0-PROG-D4, set to 0, is renamed PROG in the schematic, then back, in sonde xilinx · REQ-SIM-80yr', async () => {
    const { folder, page, update } = await servedSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);

    await renameLabel(folder, 'TD0-PROG-D4', 'PROG');
    await update();
    const renamed = stateIn(page, J1, 'PROG');
    await renameLabel(folder, 'PROG', 'TD0-PROG-D4');
    await update();

    assert.deepEqual([renamed, stateIn(page, J1, 'TD0-PROG-D4')], ['unknown', 'unknown']);
  });

  it('should bring DATA-RB7 and PC-DATA-IN to 1 with the word "deduced" when "Remove" is clicked on DATA-RB7, set to 0, while PC-DATA-OUT is set to 1 in pic_programmer · REQ-SIM-5t8h', async () => {
    const page = await simulating(picProgrammer());
    set(page, 'PC-DATA-OUT', 1);
    set(page, 'DATA-RB7', 0);

    remove(detailsOf(page, 'DATA-RB7'), 'DATA-RB7');

    assert.deepEqual([stateOf(page, 'DATA-RB7'), stateOf(page, 'PC-DATA-IN')], ['1 (deduced)', '1 (deduced)']);
  });

  it('should show "unknown" on TDI-DIN-D0 and no longer show its "Remove" button when "Remove" is clicked after TDI-DIN-D0 is set to 1 in sonde xilinx · REQ-SIM-5t8h', async () => {
    const page = await simulating(sondeXilinx());
    setIn(page, J1, 'TDI-DIN-D0', 1);
    const row = blockPanel(page, J1).findAll((node) => node.tag === 'tr').find((candidate) => namesIn(candidate).includes('TDI-DIN-D0'))!;

    remove(row, 'TDI-DIN-D0');

    assert.deepEqual([stateIn(page, J1, 'TDI-DIN-D0'), buttonsIn(page, J1, 'TDI-DIN-D0')], ['unknown', setButtons('TDI-DIN-D0')]);
  });

  it('should start at "Step 1 of 5: TD0-PROG-D4 · unknown" when "Play" is clicked after the state set to 0 on TD0-PROG-D4 is removed in sonde xilinx · REQ-SIM-qx4m', async () => {
    const page = await heldSonde();
    setIn(page, J1, 'TD0-PROG-D4', 0);
    const row = blockPanel(page, J1).findAll((node) => node.tag === 'tr').find((candidate) => namesIn(candidate).includes('TD0-PROG-D4'))!;
    remove(row, 'TD0-PROG-D4');
    assert.equal(buttonNamed(page, 'Play').disabled, false);

    play(page);

    assert.equal(stepText(page), 'Step 1 of 5: TD0-PROG-D4 · unknown');
  });

  it('should keep the scroll position of the drawing when the link between J1 and U1 is clicked after the drawing is scrolled to the right in sonde xilinx · REQ-SIM-gz4h', async () => {
    const page = await simulating(sondeXilinx());
    const scrolled = scrollDrawing(page);

    page.findAll((node) => labelOf(node).startsWith(`Link ${J1} – ${U1}:`))[0]!.click();

    assert.notEqual(canvasOf(page), scrolled);
    assert.deepEqual(scrollOf(canvasOf(page)), [300, 40]);
  });

  it('should keep the scroll position of the drawing when the blocks text changes after the drawing is scrolled to the right in sonde xilinx · REQ-SIM-gz4h', async () => {
    const { page, update } = await servedSonde(SONDE_TEXT);
    const scrolled = scrollDrawing(page);

    await update(SONDE_TEXT.replace('  J1 R4', '  role Programming port\n  J1 R4'));

    assert.notEqual(canvasOf(page), scrolled);
    assert.deepEqual(scrollOf(canvasOf(page)), [300, 40]);
  });

  it('should keep CTRL-D3, TDI-DIN-D0, TD0-PROG-D4 and CLK-D1 as they were set when a role is added to the block of J1 in the blocks text of sonde xilinx · REQ-SIM-80yr', async () => {
    const { page, update } = await servedSonde(SONDE_TEXT);
    for (const [name, value] of SET_ON_J1) setIn(page, J1, name, value);

    await update(SONDE_TEXT.replace('  J1 R4', '  role Programming port\n  J1 R4'));

    assert.deepEqual(SET_ON_J1.map(([name]) => stateIn(page, J1, name)), SET_ON_J1.map(([, value]) => `${value} (set)`));
  });

  it('should give J1.3 in GND, at 0 with the word "ground" and no button, when the label CLK-D1, set to 1, is replaced by GND in the schematic of sonde xilinx · REQ-SIM-80yr', async () => {
    const { folder, page, update } = await servedSonde();
    setIn(page, J1, 'CLK-D1', 1);
    await renameLabel(folder, 'CLK-D1', 'GND');

    await update();

    const pins = blockPanel(page, J1).findAll((node) => node.tag === 'tr').find((row) => namesIn(row).includes('GND'))!.findAll((node) => node.tag === 'td')[1]!.text;
    assert.ok(pins.split(', ').includes('J1.3'), pins);
    assert.deepEqual([stateIn(page, J1, 'GND'), buttonsIn(page, J1, 'GND')], ['0 (ground)', []]);
  });

  it('should show nothing set when sonde xilinx is opened in a second page after CTRL-D3 and TDI-DIN-D0 are set in the first · REQ-SIM-4gky', async () => {
    const board = await openProject(await copyFixture('sonde_xilinx'), 'sonde xilinx');
    const first = await simulating(shownPage(board, [board.root.title]));
    setIn(first, J1, 'CTRL-D3', 0);
    setIn(first, J1, 'TDI-DIN-D0', 1);

    const second = await simulating(shownPage(board, [board.root.title]));

    const names = ['CTRL-D3', 'TDI-DIN-D0'];
    assert.deepEqual(names.map((name) => [stateIn(second, J1, name), buttonsIn(second, J1, name)]), names.map((name) => ['unknown', setButtons(name)]));
  });

  it('should keep "Simulate" on when pic_sockets is opened, then left with "Up", in pic_programmer · REQ-SIM-h9kb', async () => {
    const page = await simulating(picProgrammer());

    openLevel(page, 'pic_sockets');
    const inside = isSimulateOn(page);
    goUp(page);

    assert.deepEqual([inside, isSimulateOn(page)], [[true], [true]]);
  });

  it('should keep "Simulate" on when the blocks text of sonde xilinx changes · REQ-SIM-h9kb', async () => {
    const { page, update } = await servedSonde(SONDE_TEXT);

    await update(SONDE_TEXT.replace('  J1 R4', '  role Programming port\n  J1 R4'));

    assert.deepEqual([isSimulateOn(page), stateIn(page, J1, 'TD0-PROG-D4')], [[true], 'unknown']);
  });
});
