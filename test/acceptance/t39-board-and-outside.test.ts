import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { staticPage, viewOf } from '../../src/command/static-page.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { boardLevelOf, outsideOf } from '../support/placed-outside.ts';

const PURPOSE = 'Amplifies two piezo commands';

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

const SPLIT_WITH_CONNECTORS = ['block "Input"', '  P201', '  connector P201 in', 'block "Output"', '  P202', '  connector P202 out', ''].join('\n');

const DIODE_BLOCK = 'block "D101 · 1N4007" proposed';

const prototype = (text = TEXT_P) => editedBoard('complex_hierarchy', () => text);

describe('see the board and its outside', () => {
  it('should open on the first level "The board and its outside" with one board box carrying the title "Complex hierarchy: demo" and 68 components, its purpose shown only under the title of the page, and selecting it open the blocks level listing ampli_ht_vertical, ampli_ht_horizontal, Entrée 12 V, Régulateur 5 V, Alimentation négative and Entrée haute tension, when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-0kdr', async () => {
    const board = await prototype(`purpose ${PURPOSE}\n${TEXT_P}`);

    const levels = (await viewOf(board)).levels;
    const first = await boardLevelOf(board);

    assert.equal(first.title, 'The board and its outside');
    assert.deepEqual(first.path, []);
    assert.deepEqual(first.blocks.map((block) => block.name), ['Complex hierarchy: demo']);
    assert.deepEqual(first.blocks[0]!.lines.map((line) => line.text), ['68 components']);
    const opened = levels.find((level) => level.path.join() === board.root.path.join());
    assert.deepEqual(opened?.blocks.map((block) => block.name), ['ampli_ht_vertical', 'ampli_ht_horizontal', 'Entrée 12 V', 'Régulateur 5 V', 'Alimentation négative', 'Entrée haute tension']);
  });

  it('should carry on the link of each outside box the names of the signals on the connector pins, GND left out, with the arrowhead of the written direction, `12Vext` toward the board for P102 `in` and `PIEZO_OUT` toward the outside box for P202 `out`, when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-5pnh', async () => {
    const level = await boardLevelOf(await prototype());

    const link = (reference: string) => level.links.find((candidate) => candidate.outside === reference)!;

    assert.equal(link('P102').text, '12Vext · power · in');
    assert.deepEqual(link('P102').arrowheads, ['Complex hierarchy: demo']);
    assert.equal(link('P202').text, 'PIEZO_OUT · signal · out');
    assert.deepEqual(link('P202').arrowheads, [outsideOf(level, 'P202').name]);
    assert.equal(level.links.length, 6);
    assert.ok(level.links.every((candidate) => !/GND/.test(candidate.text)));
  });

  it('should draw six dashed outside boxes `P102 · CONN_2`, `P101 · CONN_2`, `P201 · CONN_2`, `P301 · CONN_2`, `P202 · CONN_2` and `P302 · CONN_2`, each with the pictogram ┄ and the words "Outside the board", when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-gerw', async () => {
    const board = await prototype();

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside.map((box) => box.name).sort(), ['P101 · CONN_2', 'P102 · CONN_2', 'P201 · CONN_2', 'P202 · CONN_2', 'P301 · CONN_2', 'P302 · CONN_2']);
    for (const box of level.outside) assert.ok(box.lines.some((line) => line.text === '┄ Outside the board'), box.name);
    assert.match(await staticPage({ complex_hierarchy: await viewOf(board) }), /\.is-outside rect\s*\{[^}]*stroke-dasharray/);
  });

  it('should draw four outside boxes, P201 and P202 for ampli_ht_vertical and P301 and P302 for ampli_ht_horizontal, when `connector P201 in` and `connector P202 out` are written for the sheet ampli_ht.kicad_sch used twice · REQ-VUE-mqp5', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}${SPLIT_WITH_CONNECTORS}`);

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside.map((box) => box.reference), ['P201', 'P202', 'P301', 'P302']);
    assert.deepEqual(board.outsideBoxes.map((box) => [box.reference, box.holder]), [['P201', 'ampli_ht_vertical'], ['P202', 'ampli_ht_vertical'], ['P301', 'ampli_ht_horizontal'], ['P302', 'ampli_ht_horizontal']]);
  });

  it('should read `P102 · CONN_2` with no "On connector" line, its name starting with the reference, and no invented name, then "12 V supply" with the second line "On connector P102" once `outside P102 "12 V supply"` is written, when `connector P102 in` is written in complex_hierarchy · REQ-VUE-374g', async () => {
    const unnamed = await boardLevelOf(await editedBoard('complex_hierarchy', under(DIODE_BLOCK, 'connector P102 in')));
    const named = await boardLevelOf(await editedBoard('complex_hierarchy', (text) => under(DIODE_BLOCK, 'outside P102 "12 V supply"')(under(DIODE_BLOCK, 'connector P102 in')(text))));

    assert.deepEqual([unnamed.outside.length, unnamed.outside[0]!.name, unnamed.outside[0]!.lines.filter((line) => line.kind !== 'category')], [1, 'P102 · CONN_2', []]);
    assert.deepEqual([named.outside.length, named.outside[0]!.name, named.outside[0]!.lines.find((line) => line.kind !== 'category')!.text], [1, '12 V supply', 'On connector P102']);
  });

  it('should read "Capteur" on both boxes of P201 and P301, told apart by "On connector P201" and "On connector P301", when `outside P201 "Capteur"` and `outside P301 "Capteur"` are written with their `connector` lines `in` in complex_hierarchy · REQ-VUE-374g', async () => {
    const text = ['block "ampli_ht_vertical"', '  connector P201 in', '  outside P201 "Capteur"', 'block "ampli_ht_horizontal"', '  connector P301 in', '  outside P301 "Capteur"', ''].join('\n');

    const level = await boardLevelOf(await editedBoard('complex_hierarchy', (draft) => `${draft}${text}`));

    assert.deepEqual(level.outside.map((box) => [box.name, box.lines.find((line) => line.kind !== 'category')!.text]), [['Capteur', 'On connector P201'], ['Capteur', 'On connector P301']]);
  });

  it('should draw no outside box for J1 · DB9-FEMAL when pic_programmer is opened with no `connector` line · REQ-VUE-aqsf', async () => {
    const board = await openProject(join(import.meta.dirname, '..', 'fixtures', 'pic_programmer'));

    const level = await boardLevelOf(board);

    assert.deepEqual([level.outside, level.links], [[], []]);
    assert.deepEqual(level.blocks.map((block) => block.name), [board.root.title]);
  });

  it('should draw no outside box for P101, the other five boxes unchanged, when the blocks text of the prototype has no `connector` line for P101 in complex_hierarchy · REQ-VUE-aqsf', async () => {
    const whole = await boardLevelOf(await prototype());

    const without = await boardLevelOf(await prototype(TEXT_P.replace('  connector P101 in\n', '')));

    const drawn = (level: typeof whole) => level.outside.map((box) => [box.reference, box.name, box.lines.map((line) => line.text)]);
    assert.deepEqual(without.outside.map((box) => box.reference), ['P102', 'P201', 'P202', 'P301', 'P302']);
    assert.deepEqual(drawn(without), drawn(whole).filter(([reference]) => reference !== 'P101'));
  });
});
