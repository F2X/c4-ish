import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { type Board, openBlock } from '../../src/language/board.ts';
import { draftBlocksText } from '../../src/language/blocks-text.ts';
import { boxOf, placedLevels } from '../support/placed-boxes.ts';

const REGULATOR = 'block "U101 · 78L05" proposed';
const J1 = 'block "J1 · DB9-FEMAL" proposed';

async function written(fixture: string, edit: (draft: string) => string): Promise<{ board: Board; text: string }> {
  const folder = join(import.meta.dirname, '..', 'fixtures', fixture);
  const draft = draftBlocksText(await openProject(folder));
  const text = edit(draft);
  assert.notEqual(text, draft, 'the edit changed nothing in the blocks text');
  return { board: await openProject(folder, undefined, text), text };
}

const below = (header: string, ...lines: string[]) => (draft: string) => draft.replace(`${header}\n`, `${header}\n${lines.map((line) => `  ${line}\n`).join('')}`);

function lineNumber(text: string, line: string, occurrence = 1): number {
  const numbers = text.split('\n').flatMap((candidate, index) => (candidate.trim() === line ? [index + 1] : []));
  assert.ok(numbers.length >= occurrence, `"${line}" is not written ${occurrence} times`);
  return numbers[occurrence - 1]!;
}

describe('T27 · be told a description line is mistyped', () => {
  it('should keep the first purpose and warn with the line number of the second when complex_hierarchy has two purpose lines · REQ-VUE-h7fd', async () => {
    const { board, text } = await written('complex_hierarchy', (draft) => `purpose Drives two piezo actuators.\n${draft}purpose Something else.\n`);

    assert.equal(board.purpose, 'Drives two piezo actuators.');
    assert.deepEqual(board.textWarnings, [`Second purpose on line ${lineNumber(text, 'purpose Something else.')}, ignored`]);
  });

  it('should show no category on U101 · 78L05 and warn with the allowed words when `category filter` is written under it in complex_hierarchy · REQ-VUE-pnnh', async () => {
    const { board, text } = await written('complex_hierarchy', below(REGULATOR, 'category filter'));

    assert.deepEqual(board.textWarnings, [`Unknown category "filter" on line ${lineNumber(text, 'category filter')}, ignored (allowed: power, signal, drive, interface)`]);
    assert.equal(openBlock(board.root, 'Outside sub-sheets').blocks.find((block) => block.name === 'U101 · 78L05')?.category, undefined);
  });

  it('should keep `category power` on U101 · 78L05 and warn with the line number of `category signal` when both are written under it · REQ-VUE-fs5h', async () => {
    const { board, text } = await written('complex_hierarchy', below(REGULATOR, 'category power', 'category signal'));

    const levels = await placedLevels(board);

    assert.ok(boxOf(levels, 'U101 · 78L05').includes('⚡ Power supply'));
    assert.deepEqual(board.textWarnings, [`Second category on line ${lineNumber(text, 'category signal')} for "U101 · 78L05", ignored`]);
  });

  it('should keep `connector J1 in` and warn with the line number of `connector J1 out` when both are written in pic_programmer · REQ-VUE-fs5h', async () => {
    const { board, text } = await written('pic_programmer', below(J1, 'connector J1 in', 'connector J1 out'));

    assert.deepEqual(board.textWarnings, [`Second connector on line ${lineNumber(text, 'connector J1 out')} for J1, ignored`]);
  });

  it('should count as no purpose and warn with its line number when complex_hierarchy has a `purpose` line with no sentence · REQ-VUE-9jv5', async () => {
    const { board, text } = await written('complex_hierarchy', (draft) => `${draft}purpose\n`);

    assert.equal(board.purpose, undefined);
    assert.deepEqual(board.textWarnings, [`Empty purpose on line ${lineNumber(text, 'purpose')}, ignored`]);
  });

  it('should warn \'Category ignored: "Outside sub-sheets"\' when `category power` is written under block "Outside sub-sheets" in pic_programmer · REQ-VUE-9pah', async () => {
    const { board } = await written('pic_programmer', (draft) => `${draft}block "Outside sub-sheets"\n  category power\n`);

    assert.deepEqual(board.textWarnings, ['Category ignored: "Outside sub-sheets"']);
  });

  it('should read the role "Makes VCC (5 V) from +12V" when U101 · 78L05 has `role Makes VCC (5 V)` then `role from +12V` · REQ-VUE-mqna', async () => {
    const { board } = await written('complex_hierarchy', below(REGULATOR, 'role Makes VCC (5 V)', 'role from +12V'));

    assert.equal(openBlock(board.root, 'Outside sub-sheets').blocks.find((block) => block.name === 'U101 · 78L05')?.role, 'Makes VCC (5 V) from +12V');
  });
});
