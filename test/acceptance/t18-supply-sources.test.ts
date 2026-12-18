import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);

describe('T18 · find where a supply comes from', () => {
  it('should list under "Unknown source" for +12V the blocks ampli_ht_vertical (U201), ampli_ht_horizontal (U301), D101 · 1N4007 (D101), U101 · 78L05 (U101) and "Ungrouped" (C104), with the line `supplies +12V`, when complex_hierarchy is opened · REQ-VUE-3pya', async () => {
    const view = await viewOf(await openProject(fixture('complex_hierarchy')));

    const source = view.board.unknownSources.find((candidate) => candidate.title === '+12V');

    assert.deepEqual(source?.holders, [
      { block: 'ampli_ht_vertical', references: ['U201'] },
      { block: 'ampli_ht_horizontal', references: ['U301'] },
      { block: 'D101 · 1N4007', references: ['D101'] },
      { block: 'U101 · 78L05', references: ['U101'] },
      { block: 'Ungrouped', references: ['C104'] },
    ]);
    assert.equal(source?.declaration, 'supplies +12V');
  });
  it('should list under "Unknown source" for VCC_PIC the blocks pic_sockets (C6 C7 P2 P3 U1 U5 U6), U2 · 74HC125 (Q3), D12 · YELLOW-LED (R21) and "Ungrouped" (JP1), with the line `supplies VCC_PIC`, when pic_programmer is opened · REQ-VUE-3pya', async () => {
    const view = await viewOf(await openProject(await copyFixture('pic_programmer')));

    const source = view.board.unknownSources.find((candidate) => candidate.title === 'VCC_PIC');

    assert.deepEqual(source?.holders, [
      { block: 'pic_sockets', references: ['C6', 'C7', 'P2', 'P3', 'U1', 'U5', 'U6'] },
      { block: 'U2 · 74HC125', references: ['Q3'] },
      { block: 'D12 · YELLOW-LED', references: ['R21'] },
      { block: 'Ungrouped', references: ['JP1'] },
    ]);
    assert.equal(source?.declaration, 'supplies VCC_PIC');
  });
  it('should list under "Unknown source" "Unnamed power net: C1 pin 1, P3 pin 1, U1 pin 6" when ecc83-pp, whose PWR_FLAG sits on a net with no name, is opened · REQ-VUE-zjms', async () => {
    const view = await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp'));

    const unnamed = view.board.unknownSources.filter((source) => source.net === undefined);

    assert.deepEqual(unnamed.map((source) => [source.title, source.declaration]), [['Unnamed power net: C1 pin 1, P3 pin 1, U1 pin 6', undefined]]);
  });
  it('should say "No power: not checked, the marked power net has no name" in the summary when ecc83-pp, whose PWR_FLAG sits on a net with no name, is opened · REQ-VUE-zjms', async () => {
    const board = await openProject(fixture('ecc83'), 'ecc83-pp');

    const lines = board.summary.filter((line) => line.check === 'No power').map((line) => line.text);

    assert.deepEqual(lines, ['No power: not checked, the marked power net has no name']);
  });
});
