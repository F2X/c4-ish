import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openNetlist, openProject } from '../../src/command/project-folder.ts';
import { BOARD_LEVEL, linesOf, makePdf, openedComplexHierarchy, openedPicProgrammer, pagesOf, ROOT_LEVEL, titlesOf } from '../support/board-file.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { classOf } from '../support/simulated-page.ts';

const LISTS_TITLE = 'Components by block';
const REGULATOR_NETLIST = join(import.meta.dirname, '..', 'fixtures', 'netlists', 'forged', 'regulated-5v-supply.net');
const LOW_PASS = 'block "Low-pass filter"\n  R201 R202 R203 C201 C202 C203\n';
const PIC_LISTS = ['5 V supply', 'Level buffers', 'pic_sockets', 'Serial port', 'VCC_PIC switch', 'VPP converter', 'VPP switch'];

const textsOf = (node: ShownNode, tag: string) => node.findAll((child) => child.tag === tag).map((child) => child.text);
const listNodesOf = (node: ShownNode) => node.findAll((child) => classOf(child) === 'block-list');
const listsOf = (file: ShownNode) =>
  listNodesOf(file).map((list) => ({
    name: textsOf(list, 'h2').join(''),
    role: textsOf(list, 'p'),
    rows: list.findAll((node) => node.tag === 'tr').map((row) => textsOf(row, 'td')).filter((cells) => cells.length > 0),
  }));
const namesOf = (file: ShownNode) => listsOf(file).map((list) => list.name).filter((name, index, names) => name !== names[index - 1]);
const referencesOf = (file: ShownNode) => listsOf(file).flatMap((list) => list.rows.map(([reference]) => reference!));

function listNamed(file: ShownNode, name: string) {
  const list = listsOf(file).find((candidate) => candidate.name === name);
  assert.ok(list, `no list "${name}" is printed`);
  return list;
}

async function openedSplitHierarchy(): Promise<ShownNode> {
  const board = await editedBoard('complex_hierarchy', (text) => `${text}${LOW_PASS}`);
  return shownPage(board, []);
}

describe('V5 T3 · components by block', () => {
  it('should print pages titled "Components by block" after the levels, several lists on a page, each page named in the pages of the cover, when the file of pic_programmer is made · REQ-DOC-vtjt', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const titles = titlesOf(file);
    const listTitles = titles.slice(5, titles.indexOf('Parts to order'));
    assert.deepEqual(titles.slice(2, 5), [BOARD_LEVEL, ROOT_LEVEL, `${ROOT_LEVEL} · Links and supplies`]);
    assert.ok(listTitles.length > 0, 'no page follows the levels');
    assert.deepEqual(listTitles.filter((title) => title !== LISTS_TITLE), []);
    assert.ok(pagesOf(file).some((sheet) => listNodesOf(sheet).length > 1), 'no page holds several lists');
    const cover = linesOf(pagesOf(file)[0]!);
    assert.deepEqual(cover.filter((line) => line.endsWith(LISTS_TITLE)), listTitles.map((title, index) => `Page ${index + 6} · ${title}`));
  });

  it('should give the lists in the natural order of the block names, "To place" last, when the files of pic_programmer and of complex_hierarchy are made · REQ-DOC-vtjt', async () => {
    const picProgrammer = await openedPicProgrammer();
    const complexHierarchy = await openedComplexHierarchy();

    const files = [picProgrammer, complexHierarchy].map((page) => makePdf(page));

    assert.deepEqual(files.map(namesOf), [PIC_LISTS, ['ampli_ht_horizontal', 'ampli_ht_vertical', 'D101 · 1N4007', 'U101 · 78L05', 'U102 · ICL7660', 'To place']]);
  });

  it('should give the footprint of C1 as KiCad writes it, with its library, when the file of pic_programmer is made · REQ-DOC-vtjt', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const row = listNamed(file, '5 V supply').rows.find(([reference]) => reference === 'C1');
    assert.equal(row?.[2], 'Capacitor_THT:CP_Axial_L18.0mm_D6.5mm_P25.00mm_Horizontal');
  });

  it('should read "No footprint" on the line of C1 when the file of the ForgED netlist "Regulated 5 V supply" is made · REQ-DOC-vtjt', async () => {
    const page = await shownPage(await openNetlist(REGULATOR_NETLIST), []);

    const file = makePdf(page);

    const rows = listsOf(file).flatMap((list) => list.rows);
    assert.deepEqual(rows.find(([reference]) => reference === 'C1'), ['C1', '330 nF', 'No footprint']);
  });

  it('should read "Role not written" under the name of the block "U1 · ECC83" when the file of ecc83-pp is made · REQ-DOC-vtjt', async () => {
    const page = await shownPage(await openProject(await copyFixture('ecc83'), 'ecc83-pp'), []);

    const file = makePdf(page);

    assert.deepEqual(listNamed(file, 'U1 · ECC83').role, ['Role not written']);
  });

  it('should give the role of "5 V supply", then C1, C2, D1, D9, P1, R14 and U3 with their values and footprints, when the file of pic_programmer is made · REQ-DOC-vtjt', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const { role, rows } = listNamed(file, '5 V supply');
    assert.deepEqual(role, ['Makes VCC from the 8 to 15 V input']);
    assert.deepEqual(rows, [
      ['C1', '100µF', 'Capacitor_THT:CP_Axial_L18.0mm_D6.5mm_P25.00mm_Horizontal'],
      ['C2', '220uF', 'Capacitor_THT:CP_Axial_L18.0mm_D6.5mm_P25.00mm_Horizontal'],
      ['D1', '1N4004', 'Diode_THT:D_DO-35_SOD27_P12.70mm_Horizontal'],
      ['D9', 'GREEN-LED', 'LED_THT:LED_D5.0mm'],
      ['P1', 'CONN_2', 'TerminalBlock_Altech:Altech_AK300_1x02_P5.00mm_45-Degree'],
      ['R14', '470', 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal'],
      ['U3', '7805', 'Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown'],
    ]);
  });

  it('should hold 7 lists and the 57 components of the cover, each of them once, when the file of pic_programmer is made · REQ-DOC-khpb', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const references = referencesOf(file);
    assert.ok(linesOf(pagesOf(file)[0]!).includes('57 components'));
    assert.equal(listsOf(file).length, 7);
    assert.equal(references.length, 57);
    assert.equal(new Set(references).size, 57);
  });

  it('should list C101 to C104 and P101 under "To place", and 68 components in all, when the file of complex_hierarchy is made · REQ-DOC-khpb', async () => {
    const page = await openedComplexHierarchy();

    const file = makePdf(page);

    assert.deepEqual(listNamed(file, 'To place').rows.map(([reference]) => reference), ['C101', 'C102', 'C103', 'C104', 'P101']);
    assert.equal(referencesOf(file).length, 68);
    assert.equal(new Set(referencesOf(file)).size, 68);
  });

  it('should hold 8 lists and 68 components, with no list for ampli_ht_vertical itself, when the file of complex_hierarchy is made with ampli_ht split · REQ-DOC-vtjt', async () => {
    const page = await openedSplitHierarchy();

    const file = makePdf(page);

    assert.equal(listsOf(file).length, 8);
    assert.equal(new Set(referencesOf(file)).size, 68);
    assert.equal(referencesOf(file).length, 68);
    assert.ok(!namesOf(file).includes('ampli_ht_vertical'));
  });

  it('should title a list "ampli_ht_vertical › Low-pass filter" when the file of complex_hierarchy is made with ampli_ht split · REQ-DOC-3qp2', async () => {
    const page = await openedSplitHierarchy();

    const file = makePdf(page);

    assert.deepEqual(listNamed(file, 'ampli_ht_vertical › Low-pass filter').rows.map(([reference]) => reference), ['C201', 'C202', 'C203', 'R201', 'R202', 'R203']);
  });

  it('should keep each list whole on one page when the A4 file of pic_programmer is made · REQ-DOC-3frp', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const listPages = pagesOf(file).filter((sheet) => listNodesOf(sheet).length > 0);
    assert.ok(listPages.length > 1, 'the 7 lists, 57 lines, are on one page');
    assert.deepEqual(namesOf(file), PIC_LISTS);
    assert.deepEqual(listsOf(file).map((list) => list.rows.length), [7, 12, 7, 4, 7, 10, 10]);
  });

  it('should list U1 in one list only when its two units are in the sub-sheets Left and Right · REQ-DOC-khpb', async () => {
    const halves = await writeProject('halves', {
      sheets: [
        { name: 'Left', content: { components: [{ reference: 'U1', at: [50, 50], unit: 1 }, { reference: 'R1', at: [80, 50] }] } },
        { name: 'Right', content: { components: [{ reference: 'U1', at: [50, 50], unit: 2 }, { reference: 'R2', at: [80, 50] }] } },
      ],
    });
    const page = await shownPage(await openProject(halves), []);

    const file = makePdf(page);

    assert.deepEqual(referencesOf(file).sort(), ['R1', 'R2', 'U1']);
  });
});
