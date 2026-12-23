import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const REGULATOR = 'Régulateur 5 V';
const EXPLAINED_OUT = 'Two high-voltage outputs, one per piezo actuator';
const ASSUMED_CATEGORY = PROTOTYPE_TEXT.replace('  category power\n', '  ? category power\n');
const ASSUMED_POWER = `${PROTOTYPE_TEXT}? power HT\n`;
const ASSUMED_EXPLAIN = `${PROTOTYPE_TEXT}? explain out "${EXPLAINED_OUT}"\n`;
const ALL_THREE = `${ASSUMED_CATEGORY}? power HT\n? explain out "${EXPLAINED_OUT}"\n`;

async function openedBoard(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(join(folder, 'complex_hierarchy.blocks'), text);
  return startProject(folder, 'complex_hierarchy');
}

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function checksOf(page: ShownNode): string[] {
  const [panel] = page.findAll((node) => node.tag === 'section' && node.findAll((child) => child.tag === 'h2' && child.text === 'Checks').length > 0);
  assert.ok(panel, 'no "Checks" panel is shown');
  return panel.findAll((node) => node.tag === 'li').map((item) => item.text);
}

describe('an assumption on a category, a declared supply or a column text', () => {
  it('should show no "Assumption mark ignored" in "Checks" when the blocks text of complex_hierarchy holds ? category power, ? power HT and ? explain out "Two high-voltage outputs, one per piezo actuator" · REQ-VUE-8658', async () => {
    const board = await openedBoard(ALL_THREE);

    const page = await shownPage(board, [board.root.title]);

    assert.deepEqual(checksOf(page).filter((line) => line.includes('Assumption mark ignored')), []);
  });

  it('should show "? assumption" next to the category pictogram in the box of "Régulateur 5 V" when its category line in complex_hierarchy is ? category power · REQ-VUE-83ff', async () => {
    const board = await openedBoard(ASSUMED_CATEGORY);

    const page = await shownPage(board, [board.root.title]);

    const [box] = page.findAll((node) => node.attributes.get('aria-label') === REGULATOR);
    assert.ok(box, `no box "${REGULATOR}" is drawn`);
    const written = box.findAll((node) => node.tag === 'text').map((node) => node.text);
    assert.deepEqual(written.slice(0, 3), ['Power supply', '? assumption', REGULATOR]);
    assert.equal(box.findAll((node) => classOf(node) === 'assumption-frame').length, 1);
  });

  it('should read "HT · power · ? assumption" on the rail of HT when the blocks text of complex_hierarchy holds ? power HT · REQ-VUE-rmxn', async () => {
    const board = await openedBoard(ASSUMED_POWER);

    const page = await shownPage(board, [board.root.title]);

    const rails = page.findAll((node) => classOf(node) === 'supply-label').map((label) => label.text);
    assert.deepEqual(rails.filter((label) => label.startsWith('HT ')), ['HT · power · ? assumption']);
  });

  it('should show "Two high-voltage outputs, one per piezo actuator" followed by "? assumption" under "What goes out" when the blocks text of complex_hierarchy holds ? explain out "Two high-voltage outputs, one per piezo actuator" · REQ-VUE-0n81', async () => {
    const board = await openedBoard(ASSUMED_EXPLAIN);

    const page = await shownPage(board, []);

    const [column] = page.findAll((node) => node.className === 'panel' && node.findAll((child) => child.tag === 'h2' && child.text === 'What goes out').length > 0);
    assert.ok(column, 'no column "What goes out" is shown');
    const [prose] = column.findAll((node) => node.className === 'prose');
    assert.equal(prose?.text, `${EXPLAINED_OUT} ? assumption`);
    assert.deepEqual(prose.findAll((node) => node.className === 'assumption-mark').map((mark) => mark.text), ['? assumption']);
  });
});
