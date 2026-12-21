import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PlacedBlock, PlacedLevel } from '../../src/command/layout.ts';
import { PAGE_FOLDER, viewOf } from '../../src/command/static-page.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { boardLevelOf, columnsOf } from '../support/placed-outside.ts';

const BLOCKS = [
  ['block "Entrée 12 V"', '  P102 D101 C104', '  supplies +12V', '  connector P102 in'],
  ['block "Régulateur 5 V"', '  U101 C102'],
  ['block "Alimentation négative"', '  U102 C105 C103'],
  ['block "Entrée haute tension"', '  P101 C101', '  supplies HT', '  connector P101 in'],
  ['block "ampli_ht_vertical"', '  connector P201 in', '  connector P202 out'],
  ['block "ampli_ht_horizontal"', '  connector P301 in', '  connector P302 out'],
];

const textOf = (order: readonly number[]) => `${order.map((index) => BLOCKS[index]!.join('\n')).join('\n')}\n`;

const TEXT_P = textOf([0, 1, 2, 3, 4, 5]);
const REVERSED = textOf([5, 4, 3, 2, 1, 0]);
const SHUFFLED = textOf([3, 5, 1, 0, 4, 2]);

const blocksLevelOf = async (text: string): Promise<PlacedLevel> => {
  const board = await editedBoard('complex_hierarchy', () => text);
  const level = (await viewOf(board)).levels.find((candidate) => candidate.path.join() === board.root.path.join());
  assert.ok(level, 'the blocks level is not drawn');
  return level;
};

const named = (level: PlacedLevel, name: string): PlacedBlock => {
  const block = level.blocks.find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block;
};

const positions = (level: PlacedLevel) => Object.fromEntries([...level.blocks, ...level.outside].map((box) => [box.name, [box.x, box.y]]));

const strictlyIncreasing = (values: readonly number[]) => values.every((value, index) => index === 0 || value > values[index - 1]!);

describe('keep a stable and whole diagram', () => {
  it('should come in natural order of the smallest reference, P201, P202, P301, P302 below the frame and the sentence of P101 before the sentence of P102 in "What comes in", whatever the order of the blocks text, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-7ah0', async () => {
    for (const text of [TEXT_P, REVERSED, SHUFFLED]) {
      const board = await editedBoard('complex_hierarchy', () => text);
      const level = await boardLevelOf(board);
      const blocksLevel = await blocksLevelOf(text);

      const below = ['P201', 'P202', 'P301', 'P302'].map((reference) => blocksLevel.outside.find((box) => box.reference === reference)!);
      const comesIn = (await columnsOf(board))['What comes in']!.sentences.filter((sentence) => sentence.includes('onnector'));

      assert.ok(strictlyIncreasing(below.map((box) => box.x)), 'the boxes below the frame are not from left to right P201, P202, P301, P302');
      assert.ok(comesIn[0]!.endsWith('P101.'), comesIn[0]);
      assert.ok(comesIn[1]!.endsWith('P102.'), comesIn[1]);
      assert.equal(comesIn[2], 'Connectors P201 and P301 come in.');
    }
  });

  it('should keep every box and the size of its text and scroll the area, with the details panel in place, for six outside boxes and six blocks, when all six `connector` lines are written in complex_hierarchy · REQ-VUE-st00', async () => {
    const level = await blocksLevelOf(TEXT_P);
    const boxes = [...level.blocks, ...level.outside];
    const page = await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');

    assert.deepEqual([level.blocks.length, level.outside.length], [6, 6]);
    for (const box of boxes) {
      assert.ok(box.x - box.width / 2 >= 0 && box.x + box.width / 2 <= level.width, `${box.name} is cut off horizontally`);
      assert.ok(box.y - box.height / 2 >= 0 && box.y + box.height / 2 <= level.height, `${box.name} is cut off vertically`);
      for (const line of box.lines) assert.ok(box.width >= line.text.length * 6.5, `${box.name}: "${line.text}" is shrunk`);
    }
    for (const [index, box] of boxes.entries()) {
      for (const other of boxes.slice(index + 1)) {
        const apart = Math.abs(box.x - other.x) >= (box.width + other.width) / 2 || Math.abs(box.y - other.y) >= (box.height + other.height) / 2;
        assert.ok(apart, `${box.name} and ${other.name} overlap`);
      }
    }
    assert.match(page, /\.canvas\s*\{[^}]*overflow:\s*auto/);
    assert.match(page, /\.drawing\s*\{[^}]*max-width:\s*none/);
    assert.match(page, /main\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*22rem/);
    assert.doesNotMatch(await readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8'), /transform|zoom|scale\(/);
  });

  it('should put Entrée 12 V to the left of Régulateur 5 V and Régulateur 5 V (U101 · 78L05) to the left of Alimentation négative (U102 · ICL7660) on the top row when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-8bmc', async () => {
    for (const text of [TEXT_P, REVERSED]) {
      const level = await blocksLevelOf(text);

      const [twelve, regulator, negative] = ['Entrée 12 V', 'Régulateur 5 V', 'Alimentation négative'].map((name) => named(level, name));

      assert.equal(regulator!.y, twelve!.y);
      assert.equal(negative!.y, twelve!.y);
      assert.ok(twelve!.x < regulator!.x, 'Entrée 12 V is not left of Régulateur 5 V');
      assert.ok(regulator!.x < negative!.x, 'Régulateur 5 V (U101) is not left of Alimentation négative (U102)');
    }
  });

  it('should put on the top row Entrée 12 V (D101), Entrée haute tension (P101), Régulateur 5 V (U101) and Alimentation négative (U102) in that order, and move no box when the blocks text is reordered, in complex_hierarchy · REQ-VUE-9w0k', async () => {
    const levels = await Promise.all([TEXT_P, REVERSED, SHUFFLED].map(blocksLevelOf));

    for (const level of levels) {
      const row = ['Entrée 12 V', 'Entrée haute tension', 'Régulateur 5 V', 'Alimentation négative'].map((name) => named(level, name));
      assert.ok(row.every((box) => box.y === row[0]!.y), 'the sources are not on one row');
      assert.ok(strictlyIncreasing(row.map((box) => box.x)), 'the top row is not D101, P101, U101, U102');
    }
    assert.deepEqual(positions(levels[1]!), positions(levels[0]!));
    assert.deepEqual(positions(levels[2]!), positions(levels[0]!));
  });
});
