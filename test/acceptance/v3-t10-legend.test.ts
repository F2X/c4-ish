import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { staticPage, viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const SPLIT_TEXT = `${PROTOTYPE_TEXT}block "Étage de sortie"\n  R209 R208\nblock "Amplification réglable"\n  R210 RV201\n`;
const SPLIT_WITH_FEEDBACK = `${SPLIT_TEXT}feedback S_OUT+\n`;
const ASSUMED_IN_AMPLIFIER = `${SPLIT_TEXT}  ? role Sets the gain with RV201\n`;
const ASSUMED_OUTSIDE = PROTOTYPE_TEXT.replace('  outside P101 "Source haute tension"\n', '  ? outside P101 "Source haute tension"\n');
const ASSUMED_ROLE = PROTOTYPE_TEXT.replace('  role Makes -VAA from VCC with a charge pump\n', '  ? role Makes -VAA from VCC with a charge pump\n');
const ASSUMPTION_ENTRY = '? assumption not checked';

async function openedBoard(text: string): Promise<Board> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder, 'complex_hierarchy');
  await writeFile(join(folder, 'complex_hierarchy.blocks'), text);
  return startProject(folder, 'complex_hierarchy');
}

const firstLevel = (board: Board) => shownPage(board, []);
const blocksLevel = (board: Board) => shownPage(board, [board.root.title]);
const insideAmplifier = (board: Board) => shownPage(board, [board.root.title, 'ampli_ht_vertical']);

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function legendOf(page: ShownNode): ShownNode[] {
  const [legend] = page.findAll((node) => node.className === 'panel legend');
  assert.ok(legend, 'no legend is shown');
  return legend.findAll((node) => node.tag === 'li');
}

const wordsOf = (entries: readonly ShownNode[]) => entries.map((entry) => entry.text);

function sampleOf(entries: readonly ShownNode[], words: string, isSample: (node: ShownNode) => boolean): string {
  const entry = entries.find((candidate) => candidate.text === words);
  assert.ok(entry, `no entry "${words}" in ${wordsOf(entries).join(' | ')}`);
  const [sample] = entry.findAll(isSample);
  assert.ok(sample, `no sample beside "${words}"`);
  return classOf(sample);
}

async function declarationsOf(board: Board, selector: string): Promise<string> {
  const page = await staticPage({ [board.name]: await viewOf(board) });
  return new RegExp(`^${selector.replaceAll('.', '\\.')}\\s*\\{([^}]*)\\}`, 'm').exec(page)?.[1] ?? '';
}

describe('the legend of a level with an assumption or a feedback', () => {
  it('should show no "? assumption" in the legend of the blocks level, where both amplifiers read only "? assumption inside", when the amplifier sheet of complex_hierarchy is split and the role of "Amplification réglable" is ? role Sets the gain with RV201 · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(ASSUMED_IN_AMPLIFIER);

    const page = await blocksLevel(board);

    const inside = page.findAll((node) => node.text === '? assumption inside' && classOf(node).startsWith('block-line'));
    assert.equal(inside.length, 2);
    const words = wordsOf(legendOf(page));
    assert.ok(words.includes('signal'), words.join(' | '));
    assert.equal(words.some((word) => word.includes('? assumption')), false, words.join(' | '));
  });

  it('should show "? assumption" with the words "not checked" in the legend of the first level when the blocks text of complex_hierarchy holds ? outside P101 "Source haute tension" · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(ASSUMED_OUTSIDE);

    const entries = legendOf(await firstLevel(board));

    assert.equal(sampleOf(entries, ASSUMPTION_ENTRY, (node) => node.text === '? assumption'), 'assumption-mark');
  });

  it('should show a dashed stroke with the word "feedback" in the legend inside ampli_ht_vertical when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT+ · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(SPLIT_WITH_FEEDBACK);

    const entries = legendOf(await insideAmplifier(board));

    assert.equal(sampleOf(entries, 'feedback', (node) => node.tag === 'line'), 'link-line is-signal is-dashed');
    assert.match(await declarationsOf(board, '.link-line.is-dashed'), /stroke-dasharray:\s*6 6/);
  });

  it('should show the dashed frame "? assumption" with the words "not checked" in the legend of the blocks level when a role line of "Alimentation négative" is marked as an assumption in complex_hierarchy · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(ASSUMED_ROLE);

    const entries = legendOf(await blocksLevel(board));

    assert.equal(sampleOf(entries, ASSUMPTION_ENTRY, (node) => node.text === '? assumption'), 'assumption-mark');
    assert.match(await declarationsOf(board, '.assumption-mark'), /border:\s*1px dashed/);
  });

  it('should show neither "feedback" nor "? assumption" in the legend of the blocks level when the blocks text of complex_hierarchy is the prototype text as it is · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(PROTOTYPE_TEXT);

    const words = wordsOf(legendOf(await blocksLevel(board)));

    assert.ok(words.includes('signal'), words.join(' | '));
    assert.equal(words.some((word) => word.includes('feedback') || word.includes('? assumption')), false, words.join(' | '));
  });

  it('should show "feedback" without "? assumption" in the legend inside ampli_ht_vertical, and no "feedback" in the legend of the blocks level, when the amplifier sheet of complex_hierarchy is split and the blocks text holds feedback S_OUT+ and no marked line · REQ-VUE-8aw1', async () => {
    const board = await openedBoard(SPLIT_WITH_FEEDBACK);

    const inside = wordsOf(legendOf(await insideAmplifier(board)));
    const blocks = wordsOf(legendOf(await blocksLevel(board)));

    assert.ok(inside.includes('feedback'), inside.join(' | '));
    assert.equal(inside.some((word) => word.includes('? assumption')), false, inside.join(' | '));
    assert.ok(blocks.includes('signal'), blocks.join(' | '));
    assert.equal(blocks.includes('feedback'), false, blocks.join(' | '));
  });
});
