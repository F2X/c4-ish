import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { csvRows, makePdf, openedPicProgrammer, pagesTitled, rowsOf, savedCsv } from '../support/board-file.ts';
import { copyFixture, revalueComponent } from '../support/kicad-edit.ts';
import { shownPage } from '../support/shown-page.ts';

describe('V5 T10 · the parts as CSV', () => {
  it('should save 36 lines under the headers Quantity, References, Value and Footprint, as the page does, when the parts of pic_programmer are saved as CSV · REQ-DOC-zbb7', async () => {
    const page = await openedPicProgrammer();
    const printed = pagesTitled(makePdf(await openedPicProgrammer()), 'Parts to order').flatMap(rowsOf);

    const [header, ...rows] = csvRows(savedCsv(page).text);

    assert.deepEqual(header, ['Quantity', 'References', 'Value', 'Footprint']);
    assert.equal(rows.length, 36);
    assert.deepEqual(rows, printed);
  });

  it('should keep "5,1K" in one column when the parts of pic_programmer are saved as CSV · REQ-DOC-zbb7', async () => {
    const page = await openedPicProgrammer();

    const rows = csvRows(savedCsv(page).text);

    const [line] = rows.filter((cells) => cells.includes('5,1K'));
    assert.deepEqual(line, ['1', 'R10', '5,1K', 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal']);
  });

  it('should save a value that starts with "=" as text, never as a formula, when the parts are saved as CSV · REQ-DOC-zbb7', async () => {
    const folder = await copyFixture('pic_programmer');
    await revalueComponent(folder, 'pic_programmer.kicad_sch', 'R10', '=1+1');
    const page = await shownPage(await openProject(folder, 'pic_programmer'), []);

    const rows = csvRows(savedCsv(page).text);

    const [line] = rows.filter((cells) => cells[1] === 'R10');
    assert.equal(line![2], "'=1+1");
    assert.deepEqual(rows.flat().filter((cell) => cell.startsWith('=')), []);
  });
});
