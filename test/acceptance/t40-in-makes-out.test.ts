import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { columnsOf } from '../support/placed-outside.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

const TEXT_P = [
  'block "Entrée 12 V"',
  '  P102 D101 C104',
  '  supplies +12V',
  '  connector P102 in',
  '  outside P102 "Alimentation 12 V"',
  'block "Régulateur 5 V"',
  '  U101 C102',
  'block "Alimentation négative"',
  '  U102 C105 C103',
  'block "Entrée haute tension"',
  '  P101 C101',
  '  supplies HT',
  '  connector P101 in',
  '  outside P101 "Source haute tension"',
  'block "ampli_ht_vertical"',
  '  connector P201 in',
  '  connector P202 out',
  'block "ampli_ht_horizontal"',
  '  connector P301 in',
  '  connector P302 out',
  '',
].join('\n');

const J1_BLOCK = 'block "J1 · DB9-FEMAL" proposed';
const withJ1Both = () => editedBoard('pic_programmer', under(J1_BLOCK, 'connector J1 both'));
const has = (sentences: readonly string[], sentence: string) => assert.ok(sentences.includes(sentence), `${JSON.stringify(sentences)} lacks ${sentence}`);
const startsOne = (sentences: readonly string[], start: string) => assert.ok(sentences.some((sentence) => sentence.startsWith(start)), `${JSON.stringify(sentences)} has no sentence starting ${start}`);
const namesNone = (sentences: readonly string[], ...words: string[]) => assert.ok(words.every((word) => !sentences.join(' ').includes(word)), `${JSON.stringify(sentences)} names one of ${words.join(', ')}`);

describe('explain what comes in, what the board makes, what goes out', () => {
  it('should explain in "What comes in" that power comes from "Alimentation 12 V" on P102 and from "Source haute tension" on P101, and that connectors P201 and P301 come in, naming no signal, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-8txh', async () => {
    const { 'What comes in': comesIn } = await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P));

    has(comesIn!.sentences, 'Power comes from "Alimentation 12 V", on connector P102.');
    has(comesIn!.sentences, 'Power comes from "Source haute tension", on connector P101.');
    has(comesIn!.sentences, 'Connectors P201 and P301 come in.');
    namesNone(comesIn!.sentences, 'PIEZO', '12Vext');
  });

  it('should say in each empty column which line to write, "What comes in" and "What goes out" naming `connector <reference> in`, `out` or `both`, and guess nothing, "What it makes" still explaining VCC, when pic_programmer is opened with no blocks text · REQ-VUE-mcs4', async () => {
    const columns = await columnsOf(await openProject(fixture('pic_programmer')));

    for (const title of ['What comes in', 'What goes out']) {
      assert.deepEqual(columns[title]!.sentences, []);
      for (const line of ['`connector <reference> in`', '`connector <reference> out`', '`connector <reference> both`']) assert.ok(columns[title]!.emptyNotice.includes(line));
    }
    startsOne(columns['What it makes']!.sentences, 'VCC is made by');
  });

  it('should explain in "What it makes" that VCC is made by `U101 · 78L05` and -VAA by `U102 · ICL7660` on complex_hierarchy and VCC by `U3 · 7805` on pic_programmer, no declared rail among them, when no blocks text is written · REQ-VUE-gndm', async () => {
    const complex = (await columnsOf(await openProject(fixture('complex_hierarchy'))))['What it makes']!.sentences;
    const pic = (await columnsOf(await openProject(fixture('pic_programmer'))))['What it makes']!.sentences;
    const declared = (await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P)))['What it makes']!.sentences;

    has(complex, 'VCC is made by U101 · 78L05.');
    has(complex, '-VAA is made by U102 · ICL7660.');
    has(pic, 'VCC is made by U3 · 7805.');
    namesNone(declared, '+12V', 'HT ');
  });

  it('should leave "What it makes" empty when ecc83-pp is opened, whose only power output is a PWR_FLAG · REQ-VUE-gndm', async () => {
    const columns = await columnsOf(await openProject(fixture('ecc83'), 'ecc83-pp'));

    assert.deepEqual(columns['What it makes']!.sentences, []);
  });

  it('should explain in "What goes out" that connectors P202 and P302 go out, naming no signal, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-mcgv', async () => {
    const goesOut = (await columnsOf(await editedBoard('complex_hierarchy', () => TEXT_P)))['What goes out']!.sentences;

    has(goesOut, 'Connectors P202 and P302 go out.');
    namesNone(goesOut, 'PIEZO', 'P102');
  });

  it('should explain in "What comes in" that "J1 · DB9-FEMAL" is wired both ways on connector J1, naming none of its signals, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-8txh', async () => {
    const comesIn = (await columnsOf(await withJ1Both()))['What comes in']!.sentences;

    has(comesIn, '"J1 · DB9-FEMAL" is wired both ways, on connector J1.');
    namesNone(comesIn, 'PC-CLOCK-OUT', 'PC-DATA-IN', 'unnamed');
  });

  it('should explain in "What goes out" that "J1 · DB9-FEMAL" is wired both ways on connector J1, naming none of its signals, when `connector J1 both` is written under `J1 · DB9-FEMAL` in pic_programmer · REQ-VUE-mcgv', async () => {
    const goesOut = (await columnsOf(await withJ1Both()))['What goes out']!.sentences;

    has(goesOut, '"J1 · DB9-FEMAL" is wired both ways, on connector J1.');
    namesNone(goesOut, 'PC-CLOCK-OUT', 'PC-DATA-IN', 'unnamed');
  });
});
