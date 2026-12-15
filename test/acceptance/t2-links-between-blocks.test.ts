import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openProject } from '../../src/command/project-folder.ts';
import { type Net, readNets } from '../../src/language/nets.ts';
import { linksBetween, openBlock } from '../../src/language/board.ts';
import { type SheetDraft, writeProject } from '../support/kicad-schematic.ts';
import type { Level } from '../../src/language/board.ts';

const fixture = (folder: string) => fileURLToPath(new URL(`../fixtures/${folder}`, import.meta.url));

const netsOf = async (folder: string, rootFileName: string) => {
  const files = (await readdir(fixture(folder))).filter((file) => file.endsWith('.kicad_sch'));
  const sources = new Map(await Promise.all(files.map(async (file) => [file, await readFile(join(fixture(folder), file), 'utf8')] as const)));
  return readNets(rootFileName, sources);
};

const netsOfDraft = async (draft: SheetDraft) => {
  const folder = await writeProject('board', draft);
  const files = (await readdir(folder)).filter((file) => file.endsWith('.kicad_sch'));
  const sources = new Map(await Promise.all(files.map(async (file) => [file, await readFile(join(folder, file), 'utf8')] as const)));
  return readNets('board.kicad_sch', sources);
};

const netOf = (nets: readonly Net[], pin: string) => nets.find((net) => net.pins.includes(pin));

const unnamedNetBoard = async () => {
  return netsOfDraft({
    components: [
      { reference: 'R4', at: [10, 10] },
      { reference: 'U2', at: [20, 10] },
      { reference: 'U5', at: [30, 10] },
    ],
    wires: [
      [10, 6.19, 20, 6.19],
      [20, 6.19, 30, 6.19],
    ],
  });
};

const block = (name: string, reference: string) => ({ name, components: [{ reference, value: 'R' }] });
const sensorRadioMemory = [block('Sensor', 'R4'), block('Radio', 'U2'), block('Memory', 'U5')];

const linkBetween = (level: Level, first: string, second: string) =>
  level.links.find((link) => link.blocks.includes(first) && link.blocks.includes(second));

describe('see the links between blocks', () => {
  it("should show a link carrying DATA-RB7 between pic_sockets and the root-sheet block when pic_programmer is opened and both blocks share the net DATA-RB7 · REQ-VUE-g46d", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const link = linkBetween(board.root, 'pic_sockets', 'Outside sub-sheets');

    assert.ok(link?.signals.includes('DATA-RB7'));
  });
  it("should carry the count of unnamed signals (1) and no name on the link when a net with no label touches R4 in Sensor, U2 in Radio and U5 in Memory · REQ-VUE-dea6", async () => {
    const nets = await unnamedNetBoard();

    const links = linksBetween(sensorRadioMemory, nets);

    assert.equal(links.length, 3);
    for (const link of links) {
      assert.equal(link.unnamedSignals, 1, link.blocks.join());
      assert.deepEqual(link.signals, []);
    }
  });
  it("should list R4 and U2 with the number of the pin each one touches for the unnamed signal when the user selects the link of a net with no label between R4 in Sensor and U2 in Radio · REQ-VUE-367c", async () => {
    const nets = await unnamedNetBoard();

    const link = linksBetween(sensorRadioMemory, nets).find((candidate) => candidate.blocks.includes('Sensor') && candidate.blocks.includes('Radio'));
    const unnamed = link?.selection.find((signal) => signal.name === undefined);

    assert.ok(unnamed?.pins.includes('R4.1'));
    assert.ok(unnamed?.pins.includes('U2.1'));
  });
  it("should make up no name for the net when a net with no label touches R4 in Sensor, U2 in Radio and U5 in Memory · REQ-VUE-180t", async () => {
    const nets = await unnamedNetBoard();

    const signals = linksBetween(sensorRadioMemory, nets).flatMap((link) => link.selection);

    assert.equal(signals.length, 3);
    for (const signal of signals) assert.deepEqual([signal.name, signal.otherNames], [undefined, []]);
  });
  it("should treat pins 7 and 14 of U2 as connected when pic_programmer is opened and U2 (74HC125) joins its hidden supply pins to GND and VCC by name, with no wire · REQ-VUE-e5ca", async () => {
    const nets = await netsOf('pic_programmer', 'pic_programmer.kicad_sch');

    const supply = ['U2.7', 'U2.14'].map((pin) => nets.find((net) => net.pins.includes(pin)));

    for (const net of supply) assert.ok((net?.pins.length ?? 0) > 1, net?.pins.join());
  });
  it("should connect nothing when the wires SDA and 3V3 cross without a junction dot · REQ-VUE-jgn6", async () => {
    const nets = await netsOfDraft({
      components: [
        { reference: 'R1', at: [0, 3.81] },
        { reference: 'R2', at: [20, 23.81] },
      ],
      wires: [
        [0, 0, 40, 0],
        [20, 20, 20, -10],
      ],
      labels: [
        { name: 'SDA', at: [40, 0] },
        { name: '3V3', at: [20, -10] },
      ],
    });

    const sda = netOf(nets, 'R1.1');

    assert.notEqual(sda, netOf(nets, 'R2.1'));
    assert.deepEqual(sda?.names.map((name) => name.name), ['SDA']);
  });
  it("should connect nothing when the end of the wire EN rests on the middle of the wire PWR_EN without a junction dot · REQ-VUE-jgn6", async () => {
    const nets = await netsOfDraft({
      components: [
        { reference: 'R1', at: [0, 3.81] },
        { reference: 'R2', at: [20, 23.81] },
      ],
      wires: [
        [0, 0, 40, 0],
        [20, 20, 20, 0],
      ],
      labels: [
        { name: 'PWR_EN', at: [40, 0] },
        { name: 'EN', at: [20, 20] },
      ],
    });

    const enable = netOf(nets, 'R2.1');

    assert.notEqual(enable, netOf(nets, 'R1.1'));
    assert.deepEqual(enable?.names.map((name) => name.name), ['EN']);
  });
  it("should connect the label to that wire when the label VPP_ON of pic_programmer lies on the middle of a wire on the root sheet · REQ-VUE-6dzb", async () => {
    const nets = await netsOf('pic_programmer', 'pic_programmer.kicad_sch');

    const net = nets.find((candidate) => candidate.pins.includes('J1.3'));

    assert.deepEqual(net?.pins, ['J1.3', 'R1.1', 'R2.1']);
    assert.ok(net?.names.some((name) => name.kind === 'label' && name.name === 'VPP_ON'));
  });
  it("should not connect the pins to that wire when pins 5 and 9 of U1 of ecc83-pp end on the middle of a wire with no junction · REQ-VUE-6dzb", async () => {
    const nets = await netsOf('ecc83', 'ecc83-pp.kicad_sch');

    const heaterPins = ['U1.5', 'U1.9'].map((pin) => netOf(nets, pin));

    assert.notEqual(heaterPins[0], heaterPins[1]);
  });
  it("should treat both pins as connected when a pin of pic_sockets is wired only to the hierarchical label DATA-RB7 and its partner on the root sheet only to the sheet pin DATA-RB7 · REQ-VUE-vcpb", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const link = linkBetween(board.root, 'pic_sockets', 'Outside sub-sheets');
    const signal = link?.selection.find((candidate) => candidate.name === 'DATA-RB7');

    assert.ok(signal?.pins.includes('U5.13'));
    assert.ok(signal?.pins.includes('R12.2'));
  });
  it("should pass no link through that sheet pin nor through the renamed label when the hierarchical label matching a sheet pin was renamed inside its sub-sheet · REQ-VUE-njcj", async () => {
    const folder = await writeProject('board', {
      components: [{ reference: 'R1', at: [0, 3.81] }],
      wires: [[0, 0, 50, 0]],
      sheets: [
        {
          name: 'Sub',
          pins: [{ name: 'DATA', at: [50, 0] }],
          content: {
            components: [{ reference: 'R2', at: [0, 3.81] }],
            wires: [[0, 0, 10, 0]],
            labels: [{ name: 'DATA_RENAMED', at: [10, 0], kind: 'hierarchical_label' }],
          },
        },
      ],
    });

    const board = await openProject(folder);

    assert.equal(linkBetween(board.root, 'Sub', 'Outside sub-sheets'), undefined);
  });
  it("should make the two blocks share the net +12V when ampli_ht_vertical and ampli_ht_horizontal of complex_hierarchy each carry +12V with no wire between them · REQ-VUE-aajx", async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const vertical = board.root.blocks.find((block) => block.name === 'ampli_ht_vertical');
    const horizontal = board.root.blocks.find((block) => block.name === 'ampli_ht_horizontal');

    assert.ok(vertical?.powerNets.includes('+12V'));
    assert.ok(horizontal?.powerNets.includes('+12V'));
  });
  it("should connect the blocks on a single sheet and not across two sheets when two blocks carry a local label of the same name · REQ-VUE-601h", async () => {
    const singleSheet = await netsOfDraft({
      components: [
        { reference: 'R1', at: [0, 3.81] },
        { reference: 'R2', at: [20, 3.81] },
      ],
      labels: [
        { name: 'CLK', at: [0, 0] },
        { name: 'CLK', at: [20, 0] },
      ],
    });
    const twoSheets = await openProject(
      await writeProject('board', {
        sheets: ['A', 'B'].map((name) => ({
          name,
          content: { components: [{ reference: `R${name}`, at: [0, 3.81] }], labels: [{ name: 'CLK', at: [0, 0] }] },
        })),
      }),
    );

    const sameSheetLink = linksBetween([block('A', 'R1'), block('B', 'R2')], singleSheet)[0];

    assert.deepEqual(sameSheetLink?.signals, ['CLK']);
    assert.equal(linkBetween(twoSheets.root, 'A', 'B'), undefined);
  });
  it("should draw no link for GND, +12V, HT and -VAA and list them as power nets of each block when the blocks ampli_ht_vertical and ampli_ht_horizontal of complex_hierarchy share only those nets · REQ-VUE-xqb1", async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const blocks = board.root.blocks.filter((block) => block.name.startsWith('ampli_ht_'));

    assert.equal(linkBetween(board.root, 'ampli_ht_vertical', 'ampli_ht_horizontal'), undefined);
    for (const block of blocks) assert.deepEqual([...block.powerNets].sort(), ['+12V', '-VAA', 'GND', 'HT'], block.name);
  });
  it("should count GND as a power net entering pic_sockets when the GND power symbol is placed in pic_sockets of pic_programmer · REQ-VUE-k2z4", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');

    assert.ok(sockets?.powerNets.includes('GND'));
  });
  it("should show VPP-MCLR once on the link and list VPP/MCLR when the link is selected when the net crosses the sheet pin VPP-MCLR of pic_programmer under several names · REQ-VUE-wtcj", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const link = linkBetween(board.root, 'pic_sockets', 'Outside sub-sheets');

    assert.equal(link?.signals.filter((name) => name.startsWith('VPP')).join(), 'VPP-MCLR');
    assert.deepEqual(link?.selection.find((signal) => signal.name === 'VPP-MCLR')?.otherNames, ['VPP/MCLR']);
  });
  it("should show the net name VPP/MCLR when the root-sheet label of pic_programmer is stored as VPP{slash}MCLR · REQ-VUE-2m9t", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const link = linkBetween(board.root, 'pic_sockets', 'Outside sub-sheets');
    const names = link?.selection.flatMap((signal) => [...(signal.name === undefined ? [] : [signal.name]), ...signal.otherNames]) ?? [];

    assert.ok(names.includes('VPP/MCLR'));
    assert.deepEqual(names.filter((name) => name.includes('{slash}')), []);
  });
  it("should join no blocks, count as no power net entering its block and name no net when pic_programmer has a PWR_FLAG on GND and another on VPP · REQ-VUE-7vg5", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const names = [...board.root.blocks.flatMap((block) => block.powerNets), ...board.root.links.flatMap((link) => link.signals)];

    assert.ok(board.root.blocks.some((block) => block.powerNets.includes('VPP')));
    assert.deepEqual(names.filter((name) => name.includes('PWR_FLAG')), []);
  });
  it("should count VCC_PIC as a power net entering pic_sockets when VCC_PIC of pic_programmer, with no power symbol, enters pic_sockets through the sheet pin VCC_PIC · REQ-VUE-qned", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');

    assert.ok(sockets?.powerNets.includes('VCC_PIC'));
    assert.ok(!linkBetween(board.root, 'pic_sockets', 'Outside sub-sheets')?.signals.includes('VCC_PIC'));
  });
});

describe('see which block supplies the others', () => {
  it("should draw U3 · 7805 as the source of VCC, with an arrow VCC toward U2 · 74HC125, U4 · LT1373, D9 · GREEN-LED and Ungrouped, when the user opens \"Outside sub-sheets\" of pic_programmer, which has no blocks text, and the output pin of U3 is marked as a power output · REQ-VUE-q88z", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = openBlock(board.root, 'Outside sub-sheets');
    const vcc = outside.supplies.find((supply) => supply.net === 'VCC');

    assert.equal(vcc?.source, 'U3 · 7805');
    assert.deepEqual([...(vcc?.receivers ?? [])].sort(), ['D9 · GREEN-LED', 'U2 · 74HC125', 'U4 · LT1373', 'Ungrouped']);
  });
  it("should draw no arrow for VPP and keep it in the power nets of U2 · 74HC125, U4 · LT1373 and Ungrouped when the user opens \"Outside sub-sheets\" of pic_programmer, whose converter U4 does not mark its output pin as a power output · REQ-VUE-kr0n", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = openBlock(board.root, 'Outside sub-sheets');
    const receivingVpp = outside.blocks.filter((block) => block.powerNets.includes('VPP')).map((block) => block.name);

    assert.deepEqual(outside.supplies.filter((supply) => supply.net === 'VPP'), []);
    assert.deepEqual(receivingVpp.sort(), ['U2 · 74HC125', 'U4 · LT1373', 'Ungrouped']);
  });
});
