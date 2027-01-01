import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { linesOf, makePdf, pagesOf, pagesTitled, rowsOf } from '../support/board-file.ts';
import { addArea, copyFixture, rectangle } from '../support/kicad-edit.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const ROOT_SHEET = 'complex_hierarchy.kicad_sch';
const AMPLIFIER_SHEET = 'ampli_ht.kicad_sch';
const AROUND_D201 = rectangle(184.5, 70.5, 186.5, 71.5);
const AROUND_UNIT_1_OF_U201 = rectangle(161.5, 136.5, 163.5, 137.5);

const partLinesOf = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(rowsOf);
const linesUnderList = (file: ShownNode) => pagesTitled(file, 'Parts to order').flatMap(linesOf);
const partCountOf = (file: ShownNode) => partLinesOf(file).reduce((total, [quantity]) => total + Number(quantity), 0);
const lineOf = (file: ShownNode, reference: string) => partLinesOf(file).find(([, references]) => references!.split(/, | to /).includes(reference));

async function openedEdited(edit: (folder: string) => Promise<void>): Promise<ShownNode> {
  const folder = await copyFixture('complex_hierarchy');
  await edit(folder);
  return shownPage(await openProject(folder, 'complex_hierarchy'), []);
}

describe('V5 T16 · an area left out of the order', () => {
  it('should order 66 parts of 68, name D201 and D301 under the list and keep their line in their block, when an area marked "Do not populate" is drawn around D201 in the amplifier sheet of complex_hierarchy · REQ-VUE-61ha', async () => {
    const page = await openedEdited((folder) => addArea(folder, AMPLIFIER_SHEET, AROUND_D201));

    const file = makePdf(page);

    assert.equal(partCountOf(file), 66);
    assert.ok(linesUnderList(file).includes('Not to order: D201, D301 (Do not populate)'));
    assert.match(pagesOf(file)[0]!.text, /68 components/);
    const blockLines = pagesTitled(file, 'Components by block').flatMap(rowsOf).filter(([reference]) => reference === 'D201' || reference === 'D301');
    assert.equal(blockLines.length, 2);
    for (const line of blockLines) assert.match(line.join(' '), /not to order: Do not populate/);
  });

  it('should leave out only C104 and D101 when an area marked "Do not populate" is drawn around them and the frame of a sub-sheet · REQ-VUE-61ha', async () => {
    const page = await openedEdited((folder) => addArea(folder, ROOT_SHEET, rectangle(60, 58, 125, 155)));

    const file = makePdf(page);

    assert.equal(partCountOf(file), 66);
    assert.ok(linesUnderList(file).includes('Not to order: C104, D101 (Do not populate)'));
  });

  it('should order 66 parts and name D201 and D301 with the reason "excluded from the BOM in KiCad" when the area around D201 is excluded from the BOM · REQ-DOC-ge7m', async () => {
    const page = await openedEdited((folder) => addArea(folder, AMPLIFIER_SHEET, AROUND_D201, { dnp: false, inBom: false }));

    const file = makePdf(page);

    assert.equal(partCountOf(file), 66);
    assert.ok(linesUnderList(file).includes('Not to order: D201, D301 (excluded from the BOM in KiCad)'));
  });

  it('should leave D201 out of the parts to order when the area only cuts its edge · REQ-DOC-rjvj', async () => {
    const page = await openedEdited((folder) => addArea(folder, AMPLIFIER_SHEET, rectangle(183, 70.5, 184.6, 71.5)));

    const file = makePdf(page);

    assert.equal(lineOf(file, 'D201'), undefined);
    assert.ok(linesUnderList(file).includes('Not to order: D201, D301 (Do not populate)'));
  });

  it('should keep D201 in the parts to order when the area only touches its value text · REQ-DOC-rjvj', async () => {
    const page = await openedEdited((folder) => addArea(folder, AMPLIFIER_SHEET, rectangle(179.5, 69, 181.5, 73.5)));

    const file = makePdf(page);

    assert.deepEqual(lineOf(file, 'D201')?.slice(0, 3), ['8', 'D201 to D204, D301 to D304', '1N4148']);
    assert.equal(partCountOf(file), 68);
  });

  it('should keep U201 in the parts to order when one of its two parts is in the area, and leave U201 and U301 out when both are · REQ-DOC-h8sg', async () => {
    const oneUnit = await openedEdited((folder) => addArea(folder, AMPLIFIER_SHEET, AROUND_UNIT_1_OF_U201));
    const bothUnits = await openedEdited(async (folder) => {
      await addArea(folder, AMPLIFIER_SHEET, AROUND_UNIT_1_OF_U201);
      await addArea(folder, AMPLIFIER_SHEET, rectangle(122, 60, 124, 62));
    });

    const [fileWithOne, fileWithBoth] = [makePdf(oneUnit), makePdf(bothUnits)];

    assert.ok(lineOf(fileWithOne, 'U201'), 'U201 is not to order');
    assert.equal(partCountOf(fileWithOne), 68);
    assert.equal(lineOf(fileWithBoth, 'U201'), undefined);
    assert.ok(linesUnderList(fileWithBoth).includes('Not to order: U201, U301 (Do not populate)'));
  });
});
