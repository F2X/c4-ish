import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { type Level, openBlock } from '../../src/language/board.ts';
import { writeProject } from '../support/kicad-schematic.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

const blocksWithNote = (level: Level, note: string) => level.blocks.filter((block) => block.notes.includes(note)).map((block) => block.name);

describe('T8 · read what the author wrote', () => {
  it('should show "JDM - COM84 PIC Programmer with 13V DC/DC converter" at both levels when pic_programmer is opened and "Outside sub-sheets" is entered · REQ-VUE-31mg', async () => {
    const board = await openProject(fixture('pic_programmer'));

    const titles = [board.root, openBlock(board.root, 'Outside sub-sheets')].map((level) => level.title);

    assert.deepEqual(titles, ['JDM - COM84 PIC Programmer with 13V DC/DC converter', 'JDM - COM84 PIC Programmer with 13V DC/DC converter']);
  });

  it('should show the project name "board" when the title of its root sheet is empty · REQ-VUE-31mg', async () => {
    const folder = await writeProject('board', { title: '', components: [{ reference: 'U1', at: [100, 100] }] });

    const board = await openProject(folder);

    assert.equal(board.root.title, 'board');
  });

  it('should show "VPP (13V) power" on U4 · LT1373 when "Outside sub-sheets" of pic_programmer is entered · REQ-VUE-0tmj', async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = openBlock(board.root, 'Outside sub-sheets');

    assert.deepEqual(blocksWithNote(outside, 'VPP (13V) power'), ['U4 · LT1373']);
  });

  it('should show "8 to 15V" on U3 · 7805 when "Outside sub-sheets" of pic_programmer is entered · REQ-VUE-0tmj', async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = openBlock(board.root, 'Outside sub-sheets');

    assert.deepEqual(blocksWithNote(outside, '8 to 15V'), ['U3 · 7805']);
  });

  it('should list "Mounting holes" under "Sheet notes" and on no block when "Outside sub-sheets" of pic_programmer is entered · REQ-VUE-0y5h', async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = openBlock(board.root, 'Outside sub-sheets');

    assert.deepEqual(outside.sheetNotes, ['Mounting holes']);
    assert.deepEqual(blocksWithNote(outside, 'Mounting holes'), []);
  });

  it('should list a note under "Sheet notes" when it is 10 mm from the block of U1 and 15 mm from the block of U2 · REQ-VUE-0y5h', async () => {
    const folder = await writeProject('board', {
      components: [{ reference: 'U1', at: [100, 100] }, { reference: 'U2', at: [100, 132.62] }],
      notes: [{ text: 'Between the two', at: [100, 113.81] }],
    });

    const board = await openProject(folder, undefined, 'block "First"\n  U1\nblock "Second"\n  U2\n');

    assert.deepEqual(board.root.sheetNotes, ['Between the two']);
    assert.deepEqual(blocksWithNote(board.root, 'Between the two'), []);
  });

  it('should show the note "Filter: Fc =1000Hz" on ampli_ht_vertical and ampli_ht_horizontal when complex_hierarchy is opened · REQ-VUE-15qt', async () => {
    const board = await openProject(fixture('complex_hierarchy'));

    const holders = blocksWithNote(board.root, 'Filter:\nFc =1000Hz');

    assert.deepEqual(holders.sort(), ['ampli_ht_horizontal', 'ampli_ht_vertical']);
  });

  it('should show "8 to 15V" on U3 · 7805 one level down and no note on "Outside sub-sheets" when pic_programmer is opened · REQ-VUE-m1cn', async () => {
    const board = await openProject(fixture('pic_programmer'));

    const outside = board.root.blocks.find((block) => block.name === 'Outside sub-sheets');

    assert.deepEqual(outside?.notes, []);
    assert.deepEqual(blocksWithNote(board.root, '8 to 15V'), []);
    assert.deepEqual(blocksWithNote(openBlock(board.root, 'Outside sub-sheets'), '8 to 15V'), ['U3 · 7805']);
  });
});
