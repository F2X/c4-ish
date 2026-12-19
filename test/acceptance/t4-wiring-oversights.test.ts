import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { openProject } from '../../src/command/project-folder.ts';
import { type Board, openBlock } from '../../src/language/board.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const fixture = (folder: string) => fileURLToPath(new URL(`../fixtures/${folder}`, import.meta.url));

const listedReferences = (board: Board) => board.root.blocks.flatMap((block) => block.components.map((component) => component.reference));

const flagsOf = (board: Board) => board.root.blocks.flatMap((block) => block.flags);

const standoffBoard = async () =>
  openProject(
    await writeProject('board', {
      components: [{ reference: 'S1', at: [0, 3.81] }],
      noConnects: [
        [0, 0],
        [0, 7.62],
      ],
    }),
  );

const integratedCircuitBoard = async () =>
  openProject(
    await writeProject('board', {
      components: [
        { reference: 'U1', at: [0, 3.81], symbol: 'IC' },
        { reference: 'R1', at: [10, 3.81] },
      ],
      wires: [[0, 0, 10, 0]],
      noConnects: [[10, 7.62]],
    }),
  );

const MOUNTING_HOLES = ['P5', 'P6', 'P7', 'P8'];

describe('spot wiring oversights', () => {
  it("should not flag the part \"Unconnected\" when a metal standoff has its two pins marked no connect by the author · REQ-VUE-bftj", async () => {
    const board = await standoffBoard();

    const flags = flagsOf(board);

    assert.ok(listedReferences(board).includes('S1'));
    assert.deepEqual(flags.filter((flag) => flag.check === 'Unconnected'), []);
  });
  it("should not flag P5 to P8 \"Unconnected\" when the mounting holes P5 to P8 of ecc83 have their single pin marked no connect · REQ-VUE-bftj", async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    const flags = flagsOf(board);

    assert.deepEqual(flags.filter((flag) => flag.reference !== undefined && MOUNTING_HOLES.includes(flag.reference)), []);
  });
  it("should not flag the part \"Unconnected pin\" when a metal standoff has its two pins marked no connect by the author · REQ-VUE-es47", async () => {
    const board = await standoffBoard();

    const flags = flagsOf(board);

    assert.deepEqual(flags.filter((flag) => flag.check === 'Unconnected pin'), []);
  });
  it("should not count the three pins in an \"Unconnected pin\" flag when an integrated circuit has three pins of library type no connect, unmarked and unwired · REQ-VUE-es47", async () => {
    const board = await integratedCircuitBoard();

    const flags = flagsOf(board);

    assert.deepEqual(flags.filter((flag) => flag.reference === 'U1'), []);
  });
  it("should neither count, nor list, nor flag P5 to P8 when ecc83 is opened with its four mounting holes P5 to P8 · REQ-VUE-we3m", async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    const references = listedReferences(board);

    assert.deepEqual(references.filter((reference) => MOUNTING_HOLES.includes(reference)), []);
  });
  it("should treat P5 to P8 as mounting holes when the symbols P5 to P8 of ecc83 are excluded from the BOM and their pins are all marked no connect · REQ-VUE-vjse", async () => {
    const boards = await Promise.all(['ecc83-pp', 'ecc83-pp_v2'].map((name) => openProject(fixture('ecc83'), name)));

    const references = boards.flatMap(listedReferences);

    assert.ok(references.length > 0);
    assert.deepEqual(references.filter((reference) => MOUNTING_HOLES.includes(reference)), []);
  });
  it("should treat the three pins as marked no connect when an integrated circuit has three pins of library type no connect, unmarked and unwired · REQ-VUE-exrx", async () => {
    const board = await integratedCircuitBoard();

    const flags = flagsOf(board);

    assert.ok(listedReferences(board).includes('U1'));
    assert.deepEqual(flags, []);
  });
  it("should count, list and check JP1 as a component when JP1 of pic_programmer is excluded from the BOM and its pins are wired to VCC and VCC_PIC · REQ-VUE-ra4a", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const references = listedReferences(board);

    assert.ok(references.includes('JP1'));
  });
  it("should flag the USB block \"No power\" when its 5 V arrives through a global label and is marked as power nowhere on the board · REQ-VUE-ke4h", async () => {
    const board = await openProject(
      await writeProject('board', {
        sheets: [
          { name: 'USB', content: { components: [{ reference: 'J1', at: [0, 3.81] }], labels: [{ name: '5V', at: [0, 0], kind: 'global_label' }], noConnects: [[0, 7.62]] } },
          { name: 'Logic', content: { components: [{ reference: 'U1', at: [0, 3.81] }, { reference: 'R1', at: [10, 3.81] }], labels: [{ name: '5V', at: [10, 0], kind: 'global_label' }], powers: [{ name: '3V3', at: [0, 0] }], noConnects: [[0, 7.62], [10, 7.62]] } },
        ],
      }),
    );

    const usb = board.root.blocks.find((block) => block.name === 'USB');

    assert.ok(usb?.flags.some((flag) => flag.check === 'No power'));
  });
  it("should flag the block \"No power\" when the sensor block receives only ground · REQ-VUE-ge2v", async () => {
    const board = await openProject(
      await writeProject('board', {
        sheets: [
          { name: 'Sensor', content: { components: [{ reference: 'R1', at: [0, 3.81] }], powers: [{ name: 'GND', at: [0, 0] }], noConnects: [[0, 7.62]] } },
          { name: 'Logic', content: { components: [{ reference: 'R2', at: [0, 3.81] }], powers: [{ name: '3V3', at: [0, 0] }], noConnects: [[0, 7.62]] } },
        ],
      }),
    );

    const noPower = (name: string) => board.root.blocks.find((block) => block.name === name)?.flags.some((flag) => flag.check === 'No power');

    assert.equal(noPower('Sensor'), true);
    assert.equal(noPower('Logic'), false);
  });
  it("should treat GND as ground when the GND power symbol is placed in pic_sockets of pic_programmer · REQ-VUE-ttzp", async () => {
    const board = await openProject(fixture('pic_programmer'));

    const sockets = board.root.blocks.find((block) => block.name === 'pic_sockets');

    assert.deepEqual(sockets?.groundNets, ['GND']);
  });
  it("should flag no block \"No power\" and state in one line that the author marked no power when a hand-built board has no PWR_FLAG and no power symbol other than GND · REQ-VUE-jb6x", async () => {
    const board = await openProject(
      await writeProject('board', {
        components: [
          { reference: 'R1', at: [0, 3.81] },
          { reference: 'R2', at: [10, 3.81] },
        ],
        wires: [[0, 0, 10, 0]],
        powers: [
          { name: 'GND', at: [0, 7.62] },
          { name: 'GND', at: [10, 7.62] },
        ],
      }),
    );

    const flags = flagsOf(board);

    assert.deepEqual(flags.filter((flag) => flag.check === 'No power'), []);
    assert.equal(board.summary.filter((line) => line.check === 'No power').length, 1);
    assert.match(board.summary.find((line) => line.check === 'No power')?.text ?? '', /marked no power/);
  });
  it("should say in words that the check was not made because the marked power net has no name when the No power line of the ecc83-pp summary is read · REQ-VUE-w79b", async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    const line = board.summary.find((candidate) => candidate.check === 'No power');

    assert.equal(line?.text, 'No power: not checked, the marked power net has no name');
  });
  it("should list the flag Unconnected pin (1) and show the block Sensor when that summary line is chosen on a board whose sub-sheet Sensor holds R1 with one pin left unwired · REQ-VUE-jsxp", async () => {
    const board = await openProject(
      await writeProject('board', {
        sheets: [
          {
            name: 'Sensor',
            content: {
              components: [
                { reference: 'R1', at: [0, 3.81] },
                { reference: 'R2', at: [10, 3.81] },
              ],
              wires: [[0, 0, 10, 0]],
              noConnects: [[10, 7.62]],
            },
          },
        ],
      }),
    );

    const lines = board.summary.filter((line) => line.blockPath !== undefined);
    const chosen = openBlock(board.root, lines[0]?.blockPath?.at(-1) ?? '');

    assert.deepEqual(lines.map((line) => [line.check, line.text]), [['Unconnected pin', 'Unconnected pin: R1 has 1 pin left unconnected']]);
    assert.deepEqual(chosen.path, ['board', 'Sensor']);
  });
  it("should say \"3 checks found nothing: Unconnected, Unconnected pin, No power\" in one line when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-ed3b", async () => {
    const board = await openProject(fixture('complex_hierarchy'), undefined, PROTOTYPE_TEXT);

    const lines = board.summary.filter((line) => line.text.includes('found nothing') || line.text.includes('none found'));

    assert.deepEqual(lines.map((line) => line.text), ['3 checks found nothing: Unconnected, Unconnected pin, No power']);
  });
});
