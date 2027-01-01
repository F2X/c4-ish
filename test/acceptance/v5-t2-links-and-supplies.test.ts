import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { drawingsOf, linesOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesOf, ROOT_LEVEL, titlesOf } from '../support/board-file.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { classOf } from '../support/simulated-page.ts';

const BOARD = 'JDM - COM84 PIC Programmer with 13V DC/DC converter';
const LIST_TITLE = `${ROOT_LEVEL} · Links and supplies`;

const LINKS_BETWEEN_BLOCKS = [
  ['Level buffers — VPP switch', 'R8.1 – U2.3', 'signal'],
  ['pic_sockets — Level buffers', 'DATA-RB7, CLOCK-RB6', 'signal'],
  ['pic_sockets — VPP switch', 'VPP-MCLR', 'signal'],
  ['Serial port — Level buffers', 'VPP_ON, PC-DATA-OUT, PC-CLOCK-OUT, PC-DATA-IN', 'signal'],
  ['VPP switch — VCC_PIC switch', 'D11.1 – Q1.1 – R11.1', 'signal'],
];

const LINKS_TO_THE_OUTSIDE = [
  ['PC serial port — Serial port', 'PC-CLOCK-OUT, PC-DATA-IN, PC-DATA-OUT, VPP_ON', 'signal · both'],
  ['8 to 15 V supply — 5 V supply', 'D1.2 – P1.2', 'power · in'],
  ['PIC to program, 28 pins — pic_sockets', 'CLOCK-RB6, DATA-RB7, VCC_PIC, VPP-MCLR', 'signal · both'],
  ['PIC to program, 40 pins — pic_sockets', 'CLOCK-RB6, DATA-RB7, VCC_PIC, VPP-MCLR', 'signal · both'],
];

const SUPPLIES = [
  ['5 V supply → Level buffers, VCC_PIC switch, VPP converter', 'VCC · power', 'power'],
  ['VCC_PIC switch → pic_sockets', 'VCC_PIC · power · Declared', 'power'],
  ['VPP converter → VPP switch', 'VPP · power · Declared', 'power'],
];

const rowsOf = (page: ShownNode) =>
  page
    .findAll((node) => node.tag === 'tr')
    .map((row) => row.findAll((node) => node.tag === 'td').map((cell) => cell.text))
    .filter((cells) => cells.length > 0);
const headersOf = (page: ShownNode) => page.findAll((node) => node.tag === 'th').map((node) => node.text);
const legendsOf = (page: ShownNode) => page.findAll((node) => classOf(node) === 'legend');

describe('V5 T2 · links and supplies under each drawing', () => {
  it('should list the 4 links of the first level under its drawing, on the same page, when the A4 file of pic_programmer is made · REQ-DOC-tf1p', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const first = pagesOf(file)[2]!;
    assert.equal(drawingsOf(first).length, 1);
    assert.deepEqual(rowsOf(first).map(([between]) => between), [
      `PC serial port — ${BOARD}`,
      `8 to 15 V supply — ${BOARD}`,
      `PIC to program, 28 pins — ${BOARD}`,
      `PIC to program, 40 pins — ${BOARD}`,
    ]);
  });

  it('should title page 4 "The board and its outside › pic_programmer · Links and supplies", and name it so in the pages of the cover, when the A4 file of pic_programmer is made · REQ-DOC-tf1p', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.equal(titlesOf(file)[4], LIST_TITLE);
    assert.ok(linesOf(pagesOf(file)[0]!).includes(`Page 5 · ${LIST_TITLE}`));
  });

  it('should list the links between blocks, then the links to the outside, then the supplies, under "Between", "Exchanged" and "Kind", when the file of pic_programmer is made · REQ-DOC-g7kg', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const list = pagesOf(file)[4]!;
    assert.deepEqual(headersOf(list), ['Between', 'Exchanged', 'Kind']);
    assert.deepEqual(rowsOf(list).map(([between]) => between), [...LINKS_BETWEEN_BLOCKS, ...LINKS_TO_THE_OUTSIDE, ...SUPPLIES].map(([between]) => between));
  });

  it('should read "No exchange at this level" in place of the list when the file of ecc83-pp is made · REQ-DOC-g7kg', async () => {
    const board = await openProject(await copyFixture('ecc83'), 'ecc83-pp');
    const page = await shownPage(board, []);

    const file = makePdf(page);

    const level = pagesOf(file)[2]!;
    assert.ok(linesOf(level).includes('No exchange at this level'));
    assert.deepEqual(rowsOf(level), []);
  });

  it('should give the 9 links of the board level with all their signals, without "+1", when the file of pic_programmer is made · REQ-DOC-g7kg', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const rows = rowsOf(pagesOf(file)[4]!);
    assert.deepEqual(rows.slice(0, 9), [...LINKS_BETWEEN_BLOCKS, ...LINKS_TO_THE_OUTSIDE]);
    assert.deepEqual(rows.flat().filter((cell) => /\+\d/.test(cell)), []);
  });

  it('should give the 3 supplies of the board level after its links, each with its source and the blocks it reaches, when the file of pic_programmer is made · REQ-DOC-g7kg', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(rowsOf(pagesOf(file)[4]!).slice(9), SUPPLIES);
  });

  it('should list no link and the 2 supplies VCC and -VAA when the file of complex_hierarchy is made · REQ-DOC-g7kg', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.equal(titlesOf(file)[3], 'Components by block');
    assert.deepEqual(rowsOf(pagesOf(file)[2]!), [
      ['U102 · ICL7660 → ampli_ht_vertical, ampli_ht_horizontal', '-VAA · power', 'power'],
      ['U101 · 78L05 → U102 · ICL7660', 'VCC · power', 'power'],
    ]);
  });

  it('should draw the board level on page 3 and give its whole list on page 4 when the A4 file of pic_programmer is made · REQ-DOC-tf1p', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(pagesOf(file).map((sheet) => drawingsOf(sheet).length), [0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(rowsOf(pagesOf(file)[3]!), []);
    assert.equal(rowsOf(pagesOf(file)[4]!).length, 12);
  });

  it('should keep the legend of the board level on page 3, with its drawing, when the A4 file of pic_programmer is made · REQ-DOC-tf1p', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(pagesOf(file).map((sheet) => legendsOf(sheet).length), [0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    assert.equal(drawingsOf(pagesOf(file)[3]!).length, 1);
  });

  it('should print the 6 entries of the legend of the board level under its drawing when the file of pic_programmer is made · REQ-DOC-m4pq', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const sheet = pagesOf(file)[3]!;
    const [legend] = legendsOf(sheet);
    assert.deepEqual(legend!.findAll((node) => node.tag === 'li').map((node) => node.text.trim()), ['Power supply', 'The board', 'Connector to the outside', 'Outside the board', 'power', 'signal']);
    const order = sheet.findAll((node) => classOf(node) === 'drawing' || classOf(node) === 'legend').map(classOf);
    assert.deepEqual(order, ['drawing', 'legend']);
  });
});
