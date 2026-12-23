import assert from 'node:assert/strict';
import { writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { placedBlockOf, placedLevels } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { shownPage } from '../support/shown-page.ts';

const MARK = '↩ feedback';
const SPLIT_ENTRY_TEXT = PROTOTYPE_TEXT.replace('  P102 D101 C104\n', '  P102 C104\n').concat('block "Protection"\n  D101\n');

async function boardWith(fixture: string, edit: (drafted: string) => string, project = fixture): Promise<Board> {
  const folder = await copyFixture(fixture);
  const blocksFile = join(folder, `${project}.blocks`);
  await startProject(folder, project);
  await writeFile(blocksFile, edit(await readFile(blocksFile, 'utf8')));
  return startProject(folder, project);
}

const amplifiers = (line: string) => boardWith('complex_hierarchy', () => `${PROTOTYPE_TEXT}${line}\n`);

const withLine = (line: string) => (drafted: string) => `${drafted}${line}\n`;

const innerSignalsOf = async (board: Board, name: string) =>
  placedBlockOf(await placedLevels(board), name).details.find((line) => line.kind === 'inner-signals')!.text;

const linksOf = async (board: Board) => (await placedLevels(board)).flatMap((level) => level.links);

const shownNames = async (board: Board) =>
  (await placedLevels(board)).flatMap((level) => [
    ...level.links.map((link) => link.text),
    ...level.sharedSignals.map((point) => point.text),
    ...level.exchanges.map((row) => row.exchanged),
    ...level.blocks.flatMap((block) => block.details.map((line) => line.text)),
  ]);

describe('a signal declared as a feedback', () => {
  it('should read "S_OUT+ ↩ feedback" among the inner signals of ampli_ht_vertical, and no other inner signal with that word, when the blocks text of complex_hierarchy holds feedback S_OUT+ · REQ-VUE-cte4', async () => {
    const board = await amplifiers('feedback S_OUT+');

    const inner = await innerSignalsOf(board, 'ampli_ht_vertical');

    assert.equal(inner, `Inner signals: PIEZO_IN, PIEZO_OUT, S_OUT+ ${MARK}, Vpil_0_3,3V`);
  });

  it('should read "12Vext ↩ feedback · power · in" on the link that P102 brings from outside when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-cte4', async () => {
    const board = await amplifiers('feedback 12Vext');

    const links = (await linksOf(board)).filter((link) => link.outside === 'P102');

    assert.ok(links.length > 0);
    for (const link of links) assert.equal(link.text, `12Vext ${MARK} · power · in`);
  });

  it('should read "S_OUT+ ↩ feedback" among the inner signals of ampli_ht_horizontal too when the blocks text of complex_hierarchy holds the single line feedback S_OUT+ · REQ-VUE-kg1c', async () => {
    const board = await amplifiers('feedback S_OUT+');

    const inner = await innerSignalsOf(board, 'ampli_ht_horizontal');

    assert.ok(inner.includes(`S_OUT+ ${MARK}`), inner);
  });

  it('should read "VPP-MCLR ↩ feedback" on the link of pic_sockets when the blocks text of pic_programmer holds feedback VPP/MCLR, the name on the root sheet · REQ-VUE-qtn4', async () => {
    const board = await boardWith('pic_programmer', withLine('feedback VPP/MCLR'));

    const link = (await linksOf(board)).find((candidate) => candidate.blocks.includes('pic_sockets'))!;

    assert.equal(link.text, `DATA-RB7, CLOCK-RB6, VPP-MCLR ${MARK} · signal`);
    assert.deepEqual(board.textWarnings, []);
  });

  it('should follow no name with "↩ feedback" when the blocks text of pic_programmer holds feedback S_OUT+ · REQ-VUE-kg1c', async () => {
    const board = await boardWith('pic_programmer', withLine('feedback S_OUT+'));

    const names = await shownNames(board);

    assert.ok(names.length > 0);
    assert.deepEqual(names.filter((name) => name.includes(MARK)), []);
  });

  it('should follow no name with "↩ feedback" when the blocks text of ecc83-pp holds feedback S_OUT+ · REQ-VUE-kg1c', async () => {
    const board = await boardWith('ecc83', withLine('feedback S_OUT+'), 'ecc83-pp');

    const names = await shownNames(board);

    assert.ok(names.length > 0);
    assert.deepEqual(names.filter((name) => name.includes(MARK)), []);
  });

  it('should read "VPP-MCLR ↩ feedback" in the selected link when the blocks text of pic_programmer holds feedback VPP/MCLR and its link is selected · REQ-VUE-cte4', async () => {
    const board = await boardWith('pic_programmer', withLine('feedback VPP/MCLR'));
    const page = await shownPage(board, [board.root.title]);

    page.findAll((node) => node.attributes.get('aria-label')?.startsWith('Link pic_sockets') ?? false)[0]!.click();

    const cells = page.findAll((node) => node.tag === 'td').map((cell) => cell.text);
    assert.ok(cells.some((cell) => cell.startsWith(`VPP-MCLR ${MARK}`)), cells.join(' | '));
  });

  it('should read "12Vext ↩ feedback" in the row of 12Vext of the exchanges table when the blocks text of complex_hierarchy holds feedback 12Vext · REQ-VUE-cte4', async () => {
    const board = await boardWith('complex_hierarchy', () => `${SPLIT_ENTRY_TEXT}feedback 12Vext\n`);

    const page = await shownPage(board, [board.root.title]);

    const rows = page.findAll((node) => node.tag === 'tr').map((row) => row.findAll((node) => node.tag === 'td').map((cell) => cell.text));
    assert.deepEqual(rows.filter((cells) => cells[1]?.includes('12Vext')).map((cells) => cells[1]), [`12Vext ${MARK}`]);
  });
});
