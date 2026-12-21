import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard, under } from '../support/placed-boxes.ts';
import { columnsOf } from '../support/placed-outside.ts';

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

const prototype = () => editedBoard('complex_hierarchy', () => TEXT_P);
const sensor = () => editedBoard('complex_hierarchy', () => TEXT_P.replace('  connector P201 in\n', '  connector P201 in\n  outside P201 "Capteur"\n').replace('  connector P301 in\n', '  connector P301 in\n  outside P301 "Capteur"\n'));

async function ecc83Inputs() {
  const folder = await copyFixture('ecc83');
  return openProject(folder, 'ecc83-pp', 'block "Ampli"\n  U1 C1 C2 R1\nblock "Entrée"\n  P1 P2\n  connector P1 in\n  connector P2 in\n');
}

const has = (sentences: readonly string[], sentence: string) => assert.ok(sentences.includes(sentence), `${JSON.stringify(sentences)} lacks ${sentence}`);

describe('explain grouped columns', () => {
  it('should put the declared rail +12V in "What comes in", not "What it makes", since "Entrée 12 V" holds P102 written `in`, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-3z5m', async () => {
    const columns = await columnsOf(await prototype());

    has(columns['What comes in']!.sentences, '+12V comes in through Entrée 12 V.');
    assert.ok(columns['What it makes']!.sentences.every((sentence) => !sentence.includes('+12V')));
  });

  it('should not repeat HT, carried by P101, in its own sentence of "What comes in", and keep "+12V comes in through Entrée 12 V.", when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-3z5m', async () => {
    const sentences = (await columnsOf(await prototype()))['What comes in']!.sentences;

    assert.deepEqual(sentences.filter((sentence) => /\bHT\b/.test(sentence)), []);
    has(sentences, 'Power comes from "Source haute tension", on connector P101.');
    has(sentences, '+12V comes in through Entrée 12 V.');
  });

  it('should explain in "What it makes" that VPP is made by `U4 · LT1373` when `supplies VPP` is written under it, a block with no power entry, in pic_programmer · REQ-VUE-3z5m', async () => {
    const columns = await columnsOf(await editedBoard('pic_programmer', under('block "U4 · LT1373" proposed', 'supplies VPP')));

    assert.ok(columns['What it makes']!.sentences.some((sentence) => sentence.startsWith('VPP is made by U4 · LT1373')));
    assert.ok(columns['What comes in']!.sentences.every((sentence) => !sentence.includes('VPP')));
  });

  it('should share one sentence for connectors carrying the same signals, "Connectors P201 and P301 come in." and "Connectors P202 and P302 go out.", references in natural order, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-hra2', async () => {
    const columns = await columnsOf(await prototype());

    assert.equal(columns['What comes in']!.sentences.filter((sentence) => sentence.includes('P201') || sentence.includes('P301')).length, 1);
    has(columns['What comes in']!.sentences, 'Connectors P201 and P301 come in.');
    assert.equal(columns['What goes out']!.sentences.filter((sentence) => sentence.includes('P202') || sentence.includes('P302')).length, 1);
    has(columns['What goes out']!.sentences, 'Connectors P202 and P302 go out.');
  });

  it('should share the one sentence \'"Capteur" comes in on connectors P201 and P301.\' when `outside P201 "Capteur"` and `outside P301 "Capteur"` are written in complex_hierarchy · REQ-VUE-hra2', async () => {
    const sentences = (await columnsOf(await sensor()))['What comes in']!.sentences;

    assert.equal(sentences.filter((sentence) => sentence.includes('P201')).length, 1);
    has(sentences, '"Capteur" comes in on connectors P201 and P301.');
  });

  it('should give two sentences, one for P1 and one for P2, since their unnamed signals are on different nets, and name none of their pins, when `connector P1 in` and `connector P2 in` are written in ecc83-pp · REQ-VUE-j8zd', async () => {
    const sentences = (await columnsOf(await ecc83Inputs()))['What comes in']!.sentences;

    assert.equal(sentences.filter((sentence) => sentence.includes('connector P1.')).length, 1);
    assert.equal(sentences.filter((sentence) => sentence.includes('connector P2.')).length, 1);
    assert.ok(sentences.every((sentence) => !sentence.includes('R4.1')));
  });
});
