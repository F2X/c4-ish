import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { PAGE_FOLDER, pageScript } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { changeValue, copyFixture } from '../support/kicad-edit.ts';
import { boxOf, placedLevels } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const BLOCK = 'Alimentation négative';
const MARK = '? assumption';
const SURE_LINE = '  role Makes -VAA from VCC with a charge pump';
const SURE = 'Makes -VAA from VCC with a charge pump';
const ASSUMED = '-VAA is about -5 V';
const ASSUMED_LINE = `  ? role ${ASSUMED}`;
const TEXT = PROTOTYPE_TEXT.replace(`${SURE_LINE}\n`, `${SURE_LINE}\n${ASSUMED_LINE}\n`);

const blocksFile = (folder: string) => join(folder, 'complex_hierarchy.blocks');

async function savedFolder(text = TEXT): Promise<string> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(blocksFile(folder), text);
  await startProject(folder);
  return folder;
}

const linesOf = async (board: Board, name = BLOCK) => boxOf(await placedLevels(board), name);

const textBeforeMark = (lines: readonly string[]) => lines.slice(0, lines.indexOf(MARK)).join(' ');

const marksIn = (lines: readonly string[]) => lines.filter((line) => line === MARK).length;

describe('a role line marked as an assumption', () => {
  it('should show "? assumption" in a dashed frame after "-VAA is about -5 V" and nothing after the first sentence, with "Show origin" off, when the role of "Alimentation négative" holds the line ? role -VAA is about -5 V · REQ-VUE-0kwf', async () => {
    const folder = await savedFolder();
    const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');

    const lines = await linesOf(await startProject(folder));

    assert.equal(marksIn(lines), 1);
    assert.ok(textBeforeMark(lines).endsWith(`${SURE} ${ASSUMED}`), lines.join(' | '));
    assert.match(page, /\.assumption-frame\s*\{[^}]*stroke-dasharray:\s*\d/);
    assert.match(await pageScript(), /line\.kind === 'assumption'[\s\S]{0,200}assumption-frame/);
  });

  it('should mark the role of "Alimentation négative" "To re-read" and still show "? assumption" after its second sentence when C105 went from 10uF to 22uF since the user last saved the text · REQ-VUE-478w', async () => {
    const folder = await savedFolder();
    await changeValue(folder, 'complex_hierarchy.kicad_sch', 'C105', '22uF');

    const board = await startProject(folder);
    const lines = await linesOf(board);

    assert.equal(board.root.blocks.find((block) => block.name === BLOCK)!.components.find((component) => component.reference === 'C105')!.value, '22uF');
    assert.ok(textBeforeMark(lines).endsWith(ASSUMED), lines.join(' | '));
    assert.deepEqual(lines.slice(lines.indexOf(MARK), lines.indexOf(MARK) + 2), [MARK, '🔁 To re-read']);
  });

  it('should show the role "Makes -VAA from VCC with a charge pump -VAA is about -5 V" in the box of "Alimentation négative" when its second role line is ? role -VAA is about -5 V · REQ-VUE-3ajt', async () => {
    const folder = await savedFolder();

    const board = await startProject(folder);
    const lines = await linesOf(board);

    assert.ok(lines.join(' ').includes(`${SURE} ${ASSUMED}`), lines.join(' | '));
    assert.deepEqual(board.textWarnings, []);
  });

  it('should keep the sentence "-VAA is about -5 V" without "? assumption" when the user removes the ? from its line and reopens complex_hierarchy · REQ-VUE-478w', async () => {
    const folder = await savedFolder();
    const marked = await linesOf(await startProject(folder));
    await writeFile(blocksFile(folder), TEXT.replace(ASSUMED_LINE, `  role ${ASSUMED}`));

    const lines = await linesOf(await startProject(folder));

    assert.equal(marksIn(marked), 1);
    assert.equal(marksIn(lines), 0);
    assert.ok(lines.join(' ').includes(ASSUMED), lines.join(' | '));
  });

  it('should show no "? assumption" in the box of "Régulateur 5 V" when only "Alimentation négative" holds a marked line · REQ-VUE-0kwf', async () => {
    const folder = await savedFolder();

    const board = await startProject(folder);

    assert.equal(marksIn(await linesOf(board)), 1);
    assert.equal(marksIn(await linesOf(board, 'Régulateur 5 V')), 0);
  });

  it('should leave the line ? role -VAA is about -5 V as written in complex_hierarchy.blocks when the folder is opened twice with no change · REQ-VUE-478w', async () => {
    const folder = await savedFolder();

    await startProject(folder);
    await startProject(folder);

    assert.equal(await readFile(blocksFile(folder), 'utf8'), TEXT);
  });
});
