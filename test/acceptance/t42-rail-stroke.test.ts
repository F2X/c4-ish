import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { linkAt } from '../support/placed-links.ts';
import { boardLevelOf } from '../support/placed-outside.ts';
import { railsAt } from '../support/placed-rails.ts';
import { viewOf } from '../../src/command/static-page.ts';

const PIC_PROGRAMMER = join(import.meta.dirname, '..', 'fixtures', 'pic_programmer');
const U2 = 'U2 · 74HC125';
const U3 = 'U3 · 7805';
const J1 = 'J1 · DB9-FEMAL';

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

const prototype = () => editedBoard('complex_hierarchy', () => TEXT_P);

const railVcc = async () => {
  const level = (await viewOf(await openProject(PIC_PROGRAMMER))).levels.find((candidate) => candidate.path.at(-1) === 'pic_programmer');
  const rail = level?.supplies.find((candidate) => candidate.net === 'VCC');
  assert.ok(rail, 'the rail VCC is not drawn');
  return rail;
};

describe('tell a rail from a signal by its stroke', () => {
  it('should read the kind word on each rail and link, "VCC · power" for the rail of pic_programmer and the word "signal" on the link of U2 · 74HC125 and J1 · DB9-FEMAL, when pic_programmer is opened · REQ-VUE-6yzw', async () => {
    const board = await openProject(PIC_PROGRAMMER);

    const rails = await railsAt(board, 'pic_programmer', 'VCC');
    const link = await linkAt(board, 'pic_programmer', U2, J1);

    assert.deepEqual(rails.map(({ text }) => text), ['VCC · power']);
    assert.ok(link.text.endsWith(' · signal'), link.text);
    assert.equal(link.kind, 'signal');
  });

  it('should read "12Vext · power" on the link of P102, a power entry although 12Vext is no power net, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-6yzw', async () => {
    const level = await boardLevelOf(await prototype());

    const power = level.links.find((candidate) => candidate.outside === 'P102')!;
    const signal = level.links.find((candidate) => candidate.outside === 'P202')!;

    assert.equal(power.text, '12Vext · power · in');
    assert.equal(signal.text, 'PIEZO_OUT · signal · out');
  });

  it('should draw the rail VCC from U3 · 7805 thick and the links pic_sockets — U2 · 74HC125 and U2 · 74HC125 — J1 · DB9-FEMAL thin when pic_programmer is opened · REQ-VUE-4d8c', async () => {
    const board = await openProject(PIC_PROGRAMMER);

    const rail = await railVcc();
    const first = await linkAt(board, 'pic_programmer', 'pic_sockets', U2);
    const second = await linkAt(board, 'pic_programmer', U2, J1);

    assert.deepEqual([rail.stroke, rail.sources], ['thick', [U3]]);
    assert.deepEqual([first.stroke, second.stroke], ['thin', 'thin']);
  });

  it('should draw the link of the power entry P102 thick when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-4d8c', async () => {
    const level = await boardLevelOf(await prototype());

    const strokes = Object.fromEntries(level.links.map((link) => [link.outside, link.stroke]));

    assert.equal(strokes.P102, 'thick');
    assert.equal(strokes.P101, 'thick');
    assert.equal(strokes.P202, 'thin');
  });

  it('should mark with a filled dot the branches of the rail VCC leaving its middle, to D9 · GREEN-LED and U4 · LT1373, and none at its ends toward U2 · 74HC125 and Ungrouped, when pic_programmer is opened · REQ-VUE-jpn9', async () => {
    const rail = await railVcc();

    assert.deepEqual(rail.branches.map(({ block }) => block).sort(), ['D9 · GREEN-LED', 'U4 · LT1373']);
    assert.ok(rail.branches.every(({ point }) => point.every(Number.isFinite)));
  });
});
