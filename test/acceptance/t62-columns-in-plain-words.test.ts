import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { editedBoard } from '../support/placed-boxes.ts';
import { columnsOf } from '../support/placed-outside.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';

const CONNECTOR_WORD = 'A connector is where a cable or another board plugs into this one.';
const RAIL_WORD = 'A rail is a supply line the board makes for itself, shared by several parts.';
const livingDoc = (more = '') => editedBoard('pic_programmer', () => `${more}${LIVING_DOC_PIC_PROGRAMMER_TEXT}`);
const sentencesOf = async (title: string, more = '') => (await columnsOf(await livingDoc(more)))[title]!.sentences;
const follows = (sentences: readonly string[], first: string, second: string) => assert.equal(sentences[sentences.indexOf(first) + 1], second, JSON.stringify(sentences));

describe('the columns explain the board in plain words', () => {
  it('should follow each connector of "What comes in" with the role written under the block that holds it, when pic_programmer is opened with the blocks text of the living doc · REQ-VUE-8txh', async () => {
    const comesIn = await sentencesOf('What comes in');

    follows(comesIn, 'Power comes from "8 to 15 V supply", on connector P1.', '5 V supply: makes VCC from the 8 to 15 V input.');
    follows(comesIn, '"PC serial port" is wired both ways, on connector J1.', 'Serial port: RS-232 to the PC.');
  });

  it('should say which block makes each rail with the role written under it, given once on the level, when pic_programmer is opened with the blocks text of the living doc · REQ-VUE-gndm', async () => {
    const makes = await sentencesOf('What it makes');

    assert.ok(makes.includes('VPP is made by VPP converter: steps 5 V up to VPP, 13 V set with RV1.'), JSON.stringify(makes));
    assert.ok(makes.includes('VCC is made by 5 V supply.'), JSON.stringify(makes));
  });

  it('should explain "connector" once, first in "What comes in", and "rail" once, first in "What it makes", when pic_programmer is opened with the blocks text of the living doc · REQ-VUE-ne0f', async () => {
    const [comesIn, makes, goesOut] = [await sentencesOf('What comes in'), await sentencesOf('What it makes'), await sentencesOf('What goes out')];

    assert.equal(comesIn[0], CONNECTOR_WORD);
    assert.equal(makes[0], RAIL_WORD);
    assert.ok(!goesOut.includes(CONNECTOR_WORD));
    assert.ok(!comesIn.includes(RAIL_WORD));
  });

  it('should replace the sentences of each column with the text of its `explain` line, and warn about a second `explain in`, when `explain in`, `explain makes` and `explain out` are written in pic_programmer · REQ-VUE-az4c', async () => {
    const more = 'explain in "It takes power and talks to a PC."\nexplain makes "It makes three supplies."\nexplain out "It programs a chip."\nexplain in "Again."\n';
    const board = await livingDoc(more);
    const columns = await columnsOf(board);

    assert.deepEqual(columns['What comes in']!.sentences, ['It takes power and talks to a PC.']);
    assert.deepEqual(columns['What it makes']!.sentences, ['It makes three supplies.']);
    assert.deepEqual(columns['What goes out']!.sentences, ['It programs a chip.']);
    assert.ok(board.textWarnings.some((warning) => warning.startsWith('Second explain in on line 4')), JSON.stringify(board.textWarnings));
  });
});
