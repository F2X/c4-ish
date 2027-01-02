import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { drawingsOf, makePdf, pagesOf, pagesTitled, rowsOf } from '../support/board-file.ts';
import { addCopyOf, changeValue, copyFixture, renumber } from '../support/kicad-edit.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';
import { classOf } from '../support/simulated-page.ts';

const SHEET = 'pic_programmer.kicad_sch';
const LEVEL = 'The board and its outside › pic_programmer';
const MARK = /New|Changed in the schematic|Renumbered in the schematic|To re-read/;

async function savedPicProgrammer(): Promise<string> {
  const folder = await copyFixture('pic_programmer');
  await startProject(folder);
  const file = join(folder, 'pic_programmer.blocks');
  await writeFile(file, (await readFile(file, 'utf8')).replace('block "U4 · LT1373" proposed', 'block "U4 · LT1373" proposed\n  role Makes the programming voltage'));
  await startProject(folder);
  return folder;
}

async function fileAfter(edit: (folder: string) => Promise<void>): Promise<ShownNode> {
  const folder = await savedPicProgrammer();
  await edit(folder);
  return makePdf(await shownPage(await startProject(folder), []));
}

function blockOnDrawing(file: ShownNode, name: string): string {
  const [block] = drawingsOf(pagesTitled(file, LEVEL)[0]!)[0]!.findAll((node) => node.tag === 'g' && (classOf(node) ?? '').startsWith('block') && node.text.includes(name));
  assert.ok(block, `${name} is not drawn`);
  return block.text;
}

const pageOfTheLevel = (file: ShownNode) => String(pagesOf(file).indexOf(pagesTitled(file, LEVEL)[0]!) + 1);
const checkRowsOf = (file: ShownNode) => pagesTitled(file, 'Checks').flatMap(rowsOf);
const markRows = (file: ShownNode) => checkRowsOf(file).filter(([, point]) => MARK.test(point!));

describe('V5 T13 · the change marks', () => {
  it('should print "New" and "Changed in the schematic" on the drawing, and list them as "Warning" on the checks page, when R22 was added to pic_programmer since the text was saved · REQ-DOC-cceb', async () => {
    const edit = (folder: string) => addCopyOf(folder, SHEET, 'R14', 'R22');

    const file = await fileAfter(edit);

    assert.match(blockOnDrawing(file, 'To place'), /1 New/);
    assert.match(blockOnDrawing(file, 'D9 · GREEN-LED'), /Changed in the schematic/);
    const page = pageOfTheLevel(file);
    assert.deepEqual(markRows(file), [
      ['Warning', 'Changed in the schematic: "D9 · GREEN-LED"', page],
      ['Warning', 'New: R22, on "To place"', page],
    ]);
  });

  it('should print "To re-read" on the block and list it as "Warning" when R16 went from 62K to 68K since the text was saved · REQ-DOC-cceb', async () => {
    const edit = (folder: string) => changeValue(folder, SHEET, 'R16', '68K');

    const file = await fileAfter(edit);

    assert.match(blockOnDrawing(file, 'U4 · LT1373'), /To re-read/);
    assert.deepEqual(markRows(file), [['Warning', 'To re-read: the role of "U4 · LT1373"', pageOfTheLevel(file)]]);
    const listed = file.findAll((node) => classOf(node) === 'block-list' && node.text.includes('U4 · LT1373'))[0]!;
    assert.match(listed.text, /Makes the programming voltage · To re-read/);
  });

  it('should print "Renumbered in the schematic" on the block and list it as "Warning" when one of its components was renumbered since the text was saved · REQ-DOC-cceb', async () => {
    const edit = (folder: string) => renumber(folder, SHEET, { R14: 'R23' });

    const file = await fileAfter(edit);

    assert.match(blockOnDrawing(file, 'D9 · GREEN-LED'), /Renumbered in the schematic/);
    assert.deepEqual(markRows(file), [['Warning', 'Renumbered in the schematic: R14 is now R23, on "D9 · GREEN-LED"', pageOfTheLevel(file)]]);
  });

  it('should print and list no change mark when nothing changed in pic_programmer since the text was saved · REQ-DOC-cceb', async () => {
    const edit = async () => {};

    const file = await fileAfter(edit);

    assert.deepEqual(drawingsOf(file).filter((drawing) => MARK.test(drawing.text)), []);
    assert.deepEqual(markRows(file), []);
    assert.ok(checkRowsOf(file).length > 0, 'the checks page is empty');
  });
});
