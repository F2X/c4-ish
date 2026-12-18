import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { type Board, openBlock } from '../../src/language/board.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { copyFixture } from '../support/kicad-edit.ts';

const referencesIn = (board: Board, sheet: string) =>
  openBlock(board.root, sheet).blocks.find((block) => block.name === 'Low-pass filter')?.components.map((component) => component.reference).sort();

describe('T29 · be told a split is mistyped', () => {
  it('should ignore R302 with the warning "Other use of the sheet" when the split "Low-pass filter" of complex_hierarchy names R201 then R302 · REQ-VUE-q4mf', async () => {
    const board = await editedBoard('complex_hierarchy', (text) => `${text}block "Low-pass filter"\n  R201 R302\n`);

    assert.deepEqual(board.textWarnings, ['Other use of the sheet: R302 on "Low-pass filter", ignored']);
    assert.deepEqual(referencesIn(board, 'ampli_ht_vertical'), ['R201']);
    assert.deepEqual(referencesIn(board, 'ampli_ht_horizontal'), ['R301']);
  });

  it('should warn "Not in this use" naming ampli_ht_horizontal when a copy of complex_hierarchy has no R303 and the split names R203 (proposal) · REQ-VUE-rr36', async () => {
    const folder = await copyFixture('complex_hierarchy');
    const sheet = join(folder, 'ampli_ht.kicad_sch');
    const source = await readFile(sheet, 'utf8');
    const withoutR303 = source.replace(/\(path "[^"]*"\s*\(reference "R303"\)\s*\(unit 1\)\s*\)/, '');
    assert.notEqual(withoutR303, source, 'R303 was not removed');
    await writeFile(sheet, withoutR303);
    await startProject(folder);
    const blocks = join(folder, 'complex_hierarchy.blocks');
    await writeFile(blocks, `${await readFile(blocks, 'utf8')}block "Low-pass filter"\n  R201 R202 R203\n`);

    const board = await startProject(folder);

    assert.ok(board.textWarnings.includes('Not in this use: R203 on "Low-pass filter", in ampli_ht_horizontal'), board.textWarnings.join(' | '));
    assert.deepEqual(referencesIn(board, 'ampli_ht_horizontal'), ['R301', 'R302']);
  });
});
