import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { linesOf, makePdf, pagesOf, pagesTitled, rowsOf } from '../support/board-file.ts';
import { copyFixture, excludeSheetFromBom, giveUnitToOtherUse, markSheetDoNotPopulate, moveUnitToRoot, nestSheet } from '../support/kicad-edit.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const ROOT_SHEET = 'complex_hierarchy.kicad_sch';
const AMPLIFIER_SHEET = 'ampli_ht.kicad_sch';
const VERTICAL = 'ampli_ht_vertical';
const HORIZONTAL = 'ampli_ht_horizontal';
const OTHERS = 'C201 to C204, D201 to D204, P201, P202, Q201 to Q204, R201 to R213, RV201, U201';

const partLinesOf = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(rowsOf);
const linesUnderList = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(linesOf);
const partCountOf = (file: ShownNode) => partLinesOf(file).reduce((total, [quantity]) => total + Number(quantity), 0);
const lineOf = (file: ShownNode, reference: string) => partLinesOf(file).find(([, references]) => references!.split(/, | to /).includes(reference));

async function openedEdited(edit: (folder: string) => Promise<void>): Promise<ShownNode> {
  const folder = await copyFixture('complex_hierarchy');
  await edit(folder);
  return shownPage(await openProject(folder, 'complex_hierarchy'), []);
}

describe('V5 T15 · a sheet left out of the order', () => {
  it('should order 39 parts of 68, name the 29 others under the list and keep the line of U201 in its block, when the sheet ampli_ht_vertical of complex_hierarchy is marked "Do not populate" · REQ-VUE-ypht', async () => {
    const page = await openedEdited((folder) => markSheetDoNotPopulate(folder, ROOT_SHEET, VERTICAL));

    const file = makePdf(page);

    assert.equal(partLinesOf(file).length, 24);
    assert.equal(partCountOf(file), 39);
    assert.deepEqual(lineOf(file, 'U301')?.slice(0, 3), ['1', 'U301', 'LM358N']);
    assert.ok(linesUnderList(file).includes(`Not to order: ${OTHERS} (Do not populate)`));
    assert.match(pagesOf(file)[0]!.text, /68 components/);
    const blockLines = pagesTitled(file, 'Components by block').flatMap(rowsOf).filter(([reference]) => reference === 'U201');
    assert.equal(blockLines.length, 1);
    assert.match(blockLines[0]!.join(' '), /not to order: Do not populate/);
  });

  it('should leave out the parts of a sheet placed inside the sheet marked "Do not populate" when that inner sheet has no mark · REQ-VUE-ypht', async () => {
    const page = await openedEdited(async (folder) => {
      await nestSheet(folder, ROOT_SHEET, VERTICAL);
      await markSheetDoNotPopulate(folder, ROOT_SHEET, VERTICAL);
    });

    const file = makePdf(page);

    assert.equal(partCountOf(file), 39);
    assert.ok(linesUnderList(file).includes(`Not to order: ${OTHERS} (Do not populate)`));
  });

  it('should order 39 parts and name the 29 others with the reason "excluded from the BOM in KiCad" when the sheet ampli_ht_vertical of complex_hierarchy is excluded from the BOM · REQ-DOC-djpk', async () => {
    const page = await openedEdited((folder) => excludeSheetFromBom(folder, ROOT_SHEET, VERTICAL));

    const file = makePdf(page);

    assert.equal(partCountOf(file), 39);
    assert.ok(linesUnderList(file).includes(`Not to order: ${OTHERS} (excluded from the BOM in KiCad)`));
  });

  it('should keep U201 in the parts to order when one of its units is in the excluded sheet and the other in the root sheet · REQ-DOC-0142', async () => {
    const page = await openedEdited(async (folder) => {
      await moveUnitToRoot(folder, ROOT_SHEET, AMPLIFIER_SHEET, 'U201', 2, VERTICAL);
      await excludeSheetFromBom(folder, ROOT_SHEET, VERTICAL);
    });

    const file = makePdf(page);

    assert.ok(lineOf(file, 'U201'), 'U201 is not to order');
    assert.equal(lineOf(file, 'R201'), undefined);
  });

  it('should leave U201 out of the parts to order when its units are in two sheets, both excluded · REQ-DOC-0142', async () => {
    const page = await openedEdited(async (folder) => {
      await giveUnitToOtherUse(folder, ROOT_SHEET, AMPLIFIER_SHEET, 'U201', 2, VERTICAL, HORIZONTAL);
      await markSheetDoNotPopulate(folder, ROOT_SHEET, VERTICAL);
      await excludeSheetFromBom(folder, ROOT_SHEET, HORIZONTAL);
    });

    const file = makePdf(page);

    assert.equal(lineOf(file, 'U201'), undefined);
    assert.ok(linesUnderList(file).some((line) => /^Not to order: .*U201.* \(excluded from the BOM in KiCad\)$/.test(line)));
  });
});
