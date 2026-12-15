import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture, renumber } from '../support/kicad-edit.ts';
import { type SheetDraft, writeProject } from '../support/kicad-schematic.ts';

const blockNamed = (board: Board, name: string) => board.root.blocks.find((block) => block.name === name);

const HALVES: SheetDraft['sheets'] = [
  { name: 'Left', content: { components: [{ reference: 'U1', at: [50, 50], unit: 1 }, { reference: 'R1', at: [80, 50] }] } },
  { name: 'Right', content: { components: [{ reference: 'U1', at: [50, 50], unit: 2 }, { reference: 'R2', at: [80, 50] }] } },
];

describe('T14 · count the board and see what is reused', () => {
  it('should give 68 components as the board total when complex_hierarchy is opened · REQ-VUE-rd74', async () => {
    const board = await openProject(await copyFixture('complex_hierarchy'));

    assert.equal(board.componentCount, 68);
  });

  it('should give 57 components as the board total when pic_programmer is opened, 50 on the root sheet and 7 in pic_sockets · REQ-VUE-rd74', async () => {
    const board = await openProject(await copyFixture('pic_programmer'));

    assert.equal(board.componentCount, 57);
  });

  it('should count U1 once in the board total when its two units are in the sub-sheets Left and Right · REQ-VUE-r431', async () => {
    const board = await openProject(await writeProject('halves', { sheets: HALVES }));

    assert.equal(board.componentCount, 3);
  });

  it('should count U1 once in the block Amp when its two units are in two sub-sheets of Amp · REQ-VUE-r431', async () => {
    const board = await openProject(await writeProject('nested', { sheets: [{ name: 'Amp', content: { sheets: HALVES } }] }));

    assert.deepEqual(blockNamed(board, 'Amp')?.components.map((component) => component.reference).sort(), ['R1', 'R2', 'U1']);
  });

  it('should name ampli_ht.kicad_sch and the other block on ampli_ht_vertical and on ampli_ht_horizontal when complex_hierarchy is opened · REQ-VUE-1h6w', async () => {
    const board = await openProject(await copyFixture('complex_hierarchy'));

    assert.deepEqual(blockNamed(board, 'ampli_ht_vertical')?.sharedFile, { name: 'ampli_ht.kicad_sch', otherBlocks: ['ampli_ht_horizontal'] });
    assert.deepEqual(blockNamed(board, 'ampli_ht_horizontal')?.sharedFile, { name: 'ampli_ht.kicad_sch', otherBlocks: ['ampli_ht_vertical'] });
  });

  it('should show no shared file on pic_sockets when pic_programmer is opened · REQ-VUE-1h6w', async () => {
    const board = await openProject(await copyFixture('pic_programmer'));

    assert.equal(blockNamed(board, 'pic_sockets')?.sharedFile, undefined);
  });

  it('should show and count both resistors when R14 and R21 of pic_programmer still read R? · REQ-VUE-me43', async () => {
    const folder = await copyFixture('pic_programmer');
    await renumber(folder, 'pic_programmer.kicad_sch', { R14: 'R?', R21: 'R?' });

    const board = await openProject(folder);

    const shown = (board.proposal?.blocks ?? []).flatMap((block) => block.components);
    assert.equal(shown.length, 50);
    assert.equal(shown.filter((component) => component.reference.startsWith('R?')).length, 2);
    assert.equal(board.componentCount, 57);
  });
});
