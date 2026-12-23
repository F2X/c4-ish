import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const MARK = '? assumption';
const INSIDE = '? assumption inside';
const BOARD_BOX = 'Open the blocks of Complex hierarchy: demo';
const ASSUMED_SUPPLY = PROTOTYPE_TEXT.replace('  supplies HT\n', '  ? supplies HT\n');
const SURE_ROLE = '  role Makes -VAA from VCC with a charge pump\n';
const ASSUMED_ROLE = PROTOTYPE_TEXT.replace(SURE_ROLE, `${SURE_ROLE}  ? role -VAA is about -5 V\n`);
const ASSUMED_IN_AMPLIFIER = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208\nblock "Amplification réglable"\n  R210 RV201\n  ? role Sets the gain with RV201\n`;

async function openedBoard(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(join(folder, 'complex_hierarchy.blocks'), text);
  return startProject(folder, 'complex_hierarchy');
}

const firstLevel = (board: Board) => shownPage(board, []);
const blocksLevel = (board: Board) => shownPage(board, [board.root.title]);

function linesOfBox(page: ShownNode, label: string): string[] {
  const [box] = page.findAll((node) => node.attributes.get('aria-label') === label);
  assert.ok(box, `no box "${label}" is drawn`);
  return box.findAll((node) => node.attributes.get('class')?.startsWith('block-line') ?? false).map((line) => line.text);
}

describe('an assumption deeper than the level shown', () => {
  it('should carry "? assumption inside" on the box of the board of the first level when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" and no other marked line · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_SUPPLY);

    const lines = linesOfBox(await firstLevel(board), BOARD_BOX);

    assert.ok(lines.includes(INSIDE), lines.join(' | '));
  });

  it('should carry "? assumption inside" on the box of the board of the first level, and "? assumption" without "inside" on the box of "Alimentation négative" of the blocks level, when a role line of "Alimentation négative" is marked as an assumption in complex_hierarchy · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_ROLE);

    const boardLines = linesOfBox(await firstLevel(board), BOARD_BOX);
    const blockLines = linesOfBox(await blocksLevel(board), 'Alimentation négative');

    assert.ok(boardLines.includes(INSIDE), boardLines.join(' | '));
    assert.ok(blockLines.includes(MARK), blockLines.join(' | '));
    assert.equal(blockLines.includes(INSIDE), false, blockLines.join(' | '));
  });

  it('should carry "? assumption inside" on the box of ampli_ht_vertical of the blocks level when the amplifier sheet of complex_hierarchy is split and the role of "Amplification réglable" is ? role Sets the gain with RV201 · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_IN_AMPLIFIER);

    const lines = linesOfBox(await blocksLevel(board), 'Open ampli_ht_vertical');

    assert.ok(lines.includes(INSIDE), lines.join(' | '));
  });

  it('should carry "? assumption inside" on the box of ampli_ht_horizontal of the blocks level too when the amplifier sheet of complex_hierarchy is split and the role of "Amplification réglable" is ? role Sets the gain with RV201 · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_IN_AMPLIFIER);

    const lines = linesOfBox(await blocksLevel(board), 'Open ampli_ht_horizontal');

    assert.ok(lines.includes(INSIDE), lines.join(' | '));
  });

  it('should carry "? assumption inside" on the box of the board of the first level, two levels above the assumption, when the amplifier sheet of complex_hierarchy is split and the role of "Amplification réglable" is ? role Sets the gain with RV201 · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_IN_AMPLIFIER);

    const lines = linesOfBox(await firstLevel(board), BOARD_BOX);

    assert.ok(lines.includes(INSIDE), lines.join(' | '));
  });

  it('should carry no "? assumption inside" on the box of "Régulateur 5 V", which holds no assumption, when the amplifier sheet of complex_hierarchy is split and the role of "Amplification réglable" is ? role Sets the gain with RV201 · REQ-VUE-f9wx', async () => {
    const board = await openedBoard(ASSUMED_IN_AMPLIFIER);

    const lines = linesOfBox(await blocksLevel(board), 'Régulateur 5 V');

    assert.ok(lines.includes('Brings +12V down to 5 V (VCC)'), lines.join(' | '));
    assert.equal(lines.includes(INSIDE), false, lines.join(' | '));
  });
});
