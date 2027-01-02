import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { BOARD_LEVEL, linesOf, makePdf, openedPicProgrammer, pagesTitled, ROOT_LEVEL, rowsOf, titlesOf } from '../support/board-file.ts';
import { copyFixture, markDoNotPopulate, revalueComponent } from '../support/kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const PARTS_TITLE = 'Parts to order';
const LISTS_TITLE = 'Components by block';
const ROOT_SHEET = 'pic_programmer.kicad_sch';
const LOW_PASS = 'block "Low-pass filter"\n  R201 R202 R203 C201 C202 C203\n';

const partLinesOf = (file: ShownNode) => pagesTitled(file, PARTS_TITLE).flatMap(rowsOf);
const linesUnderList = (file: ShownNode) => pagesTitled(file, PARTS_TITLE).flatMap(linesOf);

async function openedEditedPicProgrammer(edit: (folder: string) => Promise<void>): Promise<ShownNode> {
  const folder = await copyFixture('pic_programmer');
  await edit(folder);
  const board = await openProject(folder, 'pic_programmer', LIVING_DOC_PIC_PROGRAMMER_TEXT);
  return shownPage(board, [board.root.title]);
}

const lineOf = (file: ShownNode, reference: string) => partLinesOf(file).find(([, references]) => references!.split(/, | to /).includes(reference));

describe('V5 T5 · the parts to order', () => {
  it('should give 36 lines for 56 parts, with R1 to R7 on one line of quantity 7, when the file of pic_programmer is made · REQ-DOC-chdn', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const lines = partLinesOf(file);
    assert.equal(lines.length, 36);
    assert.equal(lines.reduce((total, [quantity]) => total + Number(quantity), 0), 56);
    assert.deepEqual(lineOf(file, 'R1'), ['7', 'R1 to R7', '10K', 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal']);
  });

  it('should give R8 and RV1, both of value 1K, two lines with their two footprints, when the file of pic_programmer is made · REQ-DOC-chdn', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(partLinesOf(file).filter(([, , value]) => value === '1K'), [
      ['1', 'R8', '1K', 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal'],
      ['1', 'RV1', '1K', 'footprints:RV2X4'],
    ]);
  });

  it('should read "Not to order: JP1, P101 to P106 (excluded from the BOM in KiCad)" under the list, with no line for them, when the file of pic_programmer is made · REQ-DOC-5g1v', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.ok(linesUnderList(file).includes('Not to order: JP1, P101 to P106 (excluded from the BOM in KiCad)'));
    assert.deepEqual(partLinesOf(file).filter(([, references]) => /JP1|P10[1-6]/.test(references!)), []);
  });

  it('should name R1 under the list with the reason "Do not populate" when R1 is marked so in the schematic of pic_programmer · REQ-DOC-5g1v', async () => {
    const page = await openedEditedPicProgrammer((folder) => markDoNotPopulate(folder, ROOT_SHEET, 'R1'));

    const file = makePdf(page);

    assert.ok(linesUnderList(file).includes('Not to order: R1 (Do not populate)'));
    assert.equal(lineOf(file, 'R1'), undefined);
    assert.equal(lineOf(file, 'R2')?.[0], '6');
  });

  it('should copy C4 as "0", R10 as "5,1K" and C1 as "100µF" when the file of pic_programmer is made · REQ-DOC-wgqf', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    assert.deepEqual(['C4', 'R10', 'C1'].map((reference) => lineOf(file, reference)?.[2]), ['0', '5,1K', '100µF']);
  });

  it('should keep "2.2K" and "2,2K" on two lines when R9 is rewritten "2,2K" in the schematic of pic_programmer · REQ-DOC-wgqf', async () => {
    const page = await openedEditedPicProgrammer((folder) => revalueComponent(folder, ROOT_SHEET, 'R9', '2,2K'));

    const file = makePdf(page);

    assert.deepEqual(['R9', 'R19'].map((reference) => lineOf(file, reference)?.slice(1, 3)), [['R9', '2,2K'], ['R19, R20', '2.2K']]);
  });

  it('should hold the cover, the checks, the two levels, the lists by block, then the parts to order, when the file of pic_programmer is made · REQ-DOC-k9v7', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const titles = titlesOf(file).slice(1).filter((title, index, all) => title !== all[index - 1]);
    assert.deepEqual(titles, ['Checks', BOARD_LEVEL, ROOT_LEVEL, `${ROOT_LEVEL} · Links and supplies`, LISTS_TITLE, PARTS_TITLE]);
  });

  it('should give each level right before its own sub-levels when the file of complex_hierarchy is made with ampli_ht split · REQ-DOC-k9v7', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}${LOW_PASS}`);
    const page = await shownPage(board, []);

    const file = makePdf(page);

    const root = `${BOARD_LEVEL} › complex_hierarchy`;
    const levels = titlesOf(file).filter((title) => title.startsWith(BOARD_LEVEL) && !title.includes(' · '));
    assert.deepEqual(levels, [root, `${root} › ampli_ht_vertical`, `${root} › ampli_ht_horizontal`]);
  });

  it('should read "not to order: excluded from the BOM in KiCad" on the line of JP1, in the list of "VCC_PIC switch", when the file of pic_programmer is made · REQ-DOC-3281', async () => {
    const page = await openedPicProgrammer();

    const file = makePdf(page);

    const [list] = file.findAll((node) => node.className === 'block-list' && node.findAll((child) => child.tag === 'h2')[0]!.text === 'VCC_PIC switch');
    const line = rowsOf(list!).find(([reference]) => reference === 'JP1');
    assert.match(line!.join(' '), /not to order: excluded from the BOM in KiCad/);
  });
});
