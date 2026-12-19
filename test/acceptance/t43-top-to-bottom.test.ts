import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PlacedBlock, PlacedLevel } from '../../src/command/layout.ts';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard } from '../support/placed-boxes.ts';

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  'block "Régulateur 5 V"',
  '  U101 C102',
  'block "Alimentation négative"',
  '  U102 C105 C103',
  'block "Entrée haute tension"',
  '  P101 C101',
  '  supplies HT',
  '  connector P101 in',
  'block "ampli_ht_vertical"',
  '  connector P201 in',
  '  connector P202 out',
  'block "ampli_ht_horizontal"',
  '  connector P301 in',
  '  connector P302 out',
  '',
].join('\n');

const blocksLevelOf = async (board: Awaited<ReturnType<typeof openProject>>): Promise<PlacedLevel> => {
  const level = (await viewOf(board)).levels.find((candidate) => candidate.path.join() === board.root.path.join());
  assert.ok(level, 'the blocks level is not drawn');
  return level;
};

const named = (level: PlacedLevel, name: string): PlacedBlock => {
  const block = level.blocks.find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block;
};

const top = (box: PlacedBlock) => box.y - box.height / 2;
const bottom = (box: PlacedBlock) => box.y + box.height / 2;

describe('read the diagram from top to bottom', () => {
  it('should put U101 · 78L05 and U102 · ICL7660 on the top row and the two amplifiers below, when complex_hierarchy is opened with no blocks text · REQ-VUE-efsf', async () => {
    const level = await blocksLevelOf(await openProject(await copyFixture('complex_hierarchy')));

    const sources = ['U101 · 78L05', 'U102 · ICL7660'].map((name) => named(level, name));
    const amplifiers = ['ampli_ht_vertical', 'ampli_ht_horizontal'].map((name) => named(level, name));

    assert.equal(sources[0]!.y, sources[1]!.y);
    for (const amplifier of amplifiers) assert.ok(top(amplifier) >= Math.max(...sources.map(bottom)), amplifier.name);
  });

  it('should put U3 · 7805 alone on the top row and every other block below it when pic_programmer is opened · REQ-VUE-efsf', async () => {
    const level = await blocksLevelOf(await openProject(await copyFixture('pic_programmer')));

    const source = named(level, 'U3 · 7805');
    const others = level.blocks.filter((block) => block.name !== 'U3 · 7805');

    assert.ok(others.length > 0);
    for (const block of others) assert.ok(top(block) >= bottom(source), block.name);
  });

  it('should put P102 and P101 above the board frame and P201, P202, P301 and P302 below it, each linked to the block holding it, Entrée 12 V, Entrée haute tension, ampli_ht_vertical and ampli_ht_horizontal, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-n3pn', async () => {
    const level = await blocksLevelOf(await editedBoard('complex_hierarchy', () => TEXT_P));

    const frame = level.frame;
    assert.ok(frame, 'no board frame is drawn');
    const above = level.outside.filter((box) => ['P102', 'P101'].includes(box.reference));
    const below = level.outside.filter((box) => ['P201', 'P202', 'P301', 'P302'].includes(box.reference));
    const holderOf = (reference: string) => level.links.find((link) => link.outside === reference)?.blocks[1];

    assert.deepEqual([above.length, below.length, level.outside.length], [2, 4, 6]);
    for (const box of above) assert.ok(bottom(box) < frame.y - frame.height / 2, box.reference);
    for (const box of below) assert.ok(top(box) > frame.y + frame.height / 2, box.reference);
    for (const block of level.blocks) {
      assert.ok(top(block) > frame.y - frame.height / 2 && bottom(block) < frame.y + frame.height / 2, block.name);
    }
    assert.deepEqual(
      ['P102', 'P101', 'P201', 'P202', 'P301', 'P302'].map(holderOf),
      ['Entrée 12 V', 'Entrée haute tension', 'ampli_ht_vertical', 'ampli_ht_vertical', 'ampli_ht_horizontal', 'ampli_ht_horizontal'],
    );
  });
});
