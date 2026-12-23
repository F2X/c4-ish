import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const BETWEEN = 'Étage de sortie – Amplification réglable';
const SPLIT_TEXT = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208\nblock "Amplification réglable"\n  R210 RV201\n`;
const TWO_SIGNAL_TEXT = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208 R207 P202\nblock "Amplification réglable"\n  R210 RV201 R206\n`;

async function openedBoard(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(join(folder, 'complex_hierarchy.blocks'), text);
  return startProject(folder, 'complex_hierarchy');
}

const insideAmplifier = (board: Board) => shownPage(board, [board.root.title, 'ampli_ht_vertical']);

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function checksOf(page: ShownNode): string[] {
  const [panel] = page.findAll((node) => node.tag === 'section' && node.findAll((child) => child.tag === 'h2' && child.text === 'Checks').length > 0);
  assert.ok(panel, 'no "Checks" panel is shown');
  return panel.findAll((node) => node.tag === 'li').map((item) => item.text);
}

function linksBetweenTheTwoBlocks(page: ShownNode) {
  return page
    .findAll((node) => node.attributes.get('aria-label')?.startsWith(`Link ${BETWEEN}:`) ?? false)
    .map((link) => ({
      label: link.attributes.get('aria-label')!,
      reads: link.findAll((node) => classOf(node) === 'link-names').map((node) => node.text).join(' '),
      line: classOf(link.findAll((node) => classOf(node).startsWith('link-line'))[0]!),
    }));
}

function exchangedOf(page: ShownNode, between: string): string[] {
  return page
    .findAll((node) => node.tag === 'tr')
    .map((row) => row.findAll((node) => node.tag === 'td').map((cell) => cell.text))
    .filter((cells) => cells[0] === between)
    .map((cells) => cells[1]!);
}

async function dashedLinksOfEveryLevel(board: Board): Promise<string[]> {
  const paths = [[], [board.root.title], [board.root.title, 'ampli_ht_vertical']];
  const pages = await Promise.all(paths.map((path) => shownPage(board, path)));
  return pages.flatMap((page) => page.findAll((node) => classOf(node).startsWith('link-line') && classOf(node).includes('is-dashed')).map(classOf));
}

describe('a feedback line that names a supply, is assumed, or shares its link', () => {
  it('should show "Not a signal: GND" in "Checks" when the blocks text of complex_hierarchy holds feedback GND · REQ-VUE-dk4a', async () => {
    const board = await openedBoard(`${PROTOTYPE_TEXT}feedback GND\n`);

    const page = await shownPage(board, [board.root.title]);

    assert.deepEqual(checksOf(page).filter((line) => line.includes('GND')), ['⚠️ Not a signal: GND']);
  });

  it('should read "S_OUT+ ↩ feedback · ? assumption" in the row of the link under "Exchanged" inside ampli_ht_vertical when the amplifier sheet of complex_hierarchy is split and the blocks text holds ? feedback S_OUT+ · REQ-VUE-p9dj', async () => {
    const board = await openedBoard(`${SPLIT_TEXT}? feedback S_OUT+\n`);

    const page = await insideAmplifier(board);

    assert.deepEqual(exchangedOf(page, 'Étage de sortie — Amplification réglable'), ['S_OUT+ ↩ feedback · ? assumption']);
  });

  it('should show "Not a signal: VCC" in "Checks" and draw no dashed link when the blocks text of complex_hierarchy holds feedback VCC · REQ-VUE-dk4a', async () => {
    const board = await openedBoard(`${SPLIT_TEXT}feedback VCC\n`);

    const page = await shownPage(board, [board.root.title]);
    const dashed = await dashedLinksOfEveryLevel(board);

    assert.deepEqual(checksOf(page).filter((line) => line.includes('VCC')), ['⚠️ Not a signal: VCC']);
    assert.deepEqual(dashed, []);
  });

  it('should read "S_OUT+ ↩ feedback · ? assumption" on the link between "Étage de sortie" and "Amplification réglable" inside ampli_ht_vertical when the amplifier sheet of complex_hierarchy is split and the blocks text holds ? feedback S_OUT+ · REQ-VUE-p9dj', async () => {
    const board = await openedBoard(`${SPLIT_TEXT}? feedback S_OUT+\n`);

    const page = await insideAmplifier(board);

    assert.deepEqual(linksBetweenTheTwoBlocks(page).map((link) => link.reads), ['S_OUT+ ↩ feedback · ? assumption']);
  });

  it('should keep the thin plain stroke of a link of signals, reading "S_OUT+ ↩ feedback" next to the other name, when a link between two blocks of an amplifier of complex_hierarchy carries S_OUT+ and a second signal that is not a feedback and the blocks text holds feedback S_OUT+ · REQ-VUE-grrx', async () => {
    const board = await openedBoard(`${TWO_SIGNAL_TEXT}feedback S_OUT+\n`);

    const page = await insideAmplifier(board);

    const [link, ...others] = linksBetweenTheTwoBlocks(page);
    assert.deepEqual(others, []);
    assert.equal(link?.line, 'link-line is-thin is-signal');
    assert.ok(link.label.startsWith(`Link ${BETWEEN}: S_OUT+ ↩ feedback, PIEZO_OUT · signal`), link.label);
  });
});
