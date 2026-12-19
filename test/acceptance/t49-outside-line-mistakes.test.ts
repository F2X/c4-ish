import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { boardLevelOf } from '../support/placed-outside.ts';

const DIODE_BLOCK = 'block "D101 · 1N4007" proposed';
const UNGROUPED = 'block "Ungrouped" proposed';
const ECC83_BLOCK = 'block "U1 · ECC83" proposed';

async function written(fixture: string, header: string, ...lines: string[]): Promise<{ board: Board; text: string }> {
  let text = '';
  const board = await editedBoard(fixture, (draft) => {
    text = draft.replace(`${header}\n`, `${header}\n${lines.map((line) => `  ${line}\n`).join('')}`);
    return text;
  });
  return { board, text };
}

function lineNumber(text: string, line: string): number {
  const numbers = text.split('\n').flatMap((candidate, index) => (candidate.trim() === line ? [index + 1] : []));
  assert.equal(numbers.length, 1, `"${line}" is not written once`);
  return numbers[0]!;
}

describe('be told about wrong outside and connector lines', () => {
  it('should read "12 V" on the box of P102, ignore the second `outside` line and warn with its line number when `connector P102 in`, `outside P102 "12 V"` and later `outside P102 "Alim"` are written in complex_hierarchy · REQ-VUE-n18s', async () => {
    const { board, text } = await written('complex_hierarchy', DIODE_BLOCK, 'connector P102 in', 'outside P102 "12 V"', 'outside P102 "Alim"');

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside.map((box) => box.name), ['12 V']);
    assert.deepEqual(board.textWarnings, [`Second outside name on line ${lineNumber(text, 'outside P102 "Alim"')} for P102, ignored`]);
  });

  it('should draw no box for P101, show "HT" nowhere and warn "Outside name ignored" naming P101, the line number and the `connector P101 in`, `out` or `both` line to add, when `outside P101 "HT"` is written with no `connector` line in complex_hierarchy · REQ-VUE-r0at', async () => {
    const { board, text } = await written('complex_hierarchy', UNGROUPED, 'outside P101 "HT"');

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside, []);
    assert.ok(!JSON.stringify(level).includes('"HT"'));
    assert.deepEqual(board.textWarnings, [`Outside name ignored: P101 on line ${lineNumber(text, 'outside P101 "HT"')} has no direction, add the line \`connector P101 in\`, \`connector P101 out\` or \`connector P101 both\``]);
  });

  it('should ignore the line, draw no box for P102 and warn with the line number and the allowed words in, out and both when `connector P102 inward` is written in complex_hierarchy · REQ-VUE-1mt4', async () => {
    const { board, text } = await written('complex_hierarchy', DIODE_BLOCK, 'connector P102 inward');

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside, []);
    assert.deepEqual(board.textWarnings, [`Unknown direction "inward" on line ${lineNumber(text, 'connector P102 inward')} for P102, ignored (allowed: in, out, both)`]);
  });

  it('should read "P102 · CONN_2" on the box and warn with the line number of the `outside` line when `connector P102 in` and `outside P102 ""` are written in complex_hierarchy · REQ-VUE-h6wn', async () => {
    const { board, text } = await written('complex_hierarchy', DIODE_BLOCK, 'connector P102 in', 'outside P102 ""');

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside.map((box) => box.name), ['P102 · CONN_2']);
    assert.deepEqual(board.textWarnings, [`Empty outside name on line ${lineNumber(text, 'outside P102 ""')} for P102, ignored`]);
  });

  it('should ignore the line, draw no box and warn "Not a component" naming P5 and "U1 · ECC83", while P99 still gives "Not in the schematic", when `connector P5 in`, a mounting hole, is written in ecc83-pp · REQ-VUE-1wa6', async () => {
    const board = await openProject(await copyFixture('ecc83'), 'ecc83-pp', `${ECC83_BLOCK}\n  R1 R2 R4 R3 C2 P1 P2 P3 C1 P4 U1\n  connector P5 in\n  connector P99 in\n`);

    const level = await boardLevelOf(board);

    assert.deepEqual(level.outside, []);
    assert.deepEqual(board.textWarnings, ['Not a component: P5 on "U1 · ECC83"', 'Not in the schematic: P99 on "U1 · ECC83"']);
  });
});
