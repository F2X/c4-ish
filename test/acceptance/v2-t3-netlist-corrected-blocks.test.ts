import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startNetlist } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { TO_PLACE } from '../../src/language/blocks-text.ts';

const CONVERTED = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const DRAFTED_U1 = 'block "U1 · ECC83" proposed';
const PUSH_PULL = 'Push-pull stage';

async function reopenedAfter(edit: (text: string) => string): Promise<Board> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, 'ecc83-pp.net');
  const blocksFile = join(folder, 'ecc83-pp.blocks');
  await cp(CONVERTED, path);
  await startNetlist(path);
  const drafted = await readFile(blocksFile, 'utf8');
  const edited = edit(drafted);
  assert.notEqual(edited, drafted, 'the edit changed nothing in the blocks text');
  await writeFile(blocksFile, edited);
  return startNetlist(path);
}

const blockNamed = (board: Board, name: string) => board.root.blocks.find((block) => block.name === name);
const referencesOf = (board: Board, name: string) => blockNamed(board, name)?.components.map((component) => component.reference) ?? [];

describe('correct the blocks of a netlist, then reopen it', () => {
  it('should name the block "Push-pull stage" with C2 in it when the block holding U1 is renamed "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-ymes', async () => {
    const board = await reopenedAfter((text) => text.replace(DRAFTED_U1, `block "${PUSH_PULL}" proposed`));

    const references = referencesOf(board, PUSH_PULL);

    assert.ok(references.includes('U1'));
    assert.ok(references.includes('C2'));
    assert.equal(blockNamed(board, 'U1 · ECC83'), undefined);
  });
  it('should hold R1 alone in "Grid resistor" when R1 is moved into a new block "Grid resistor" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-ymes', async () => {
    const board = await reopenedAfter((text) => `${text.replace(' R1 ', ' ')}block "Grid resistor"\n  R1\n`);

    const references = referencesOf(board, 'Grid resistor');

    assert.deepEqual(references, ['R1']);
    assert.equal(referencesOf(board, 'U1 · ECC83').includes('R1'), false);
  });
  it('should show "Push-pull stage" no longer marked "Proposed" and "To place" still marked "Proposed" when proposed is removed from "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-j9t0', async () => {
    const board = await reopenedAfter((text) => text.replace(DRAFTED_U1, `block "${PUSH_PULL}"`));

    const marks = [PUSH_PULL, TO_PLACE].map((name) => blockNamed(board, name)?.isProposed);

    assert.deepEqual(marks, [false, true]);
  });
  it('should show no "To place" block when P5 to P8 are moved into "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-841f', async () => {
    const board = await reopenedAfter((text) => text.replace(DRAFTED_U1, `block "${PUSH_PULL}" proposed`).replace(' U1\n', ' U1 P5 P6 P7 P8\n').replace(/block "To place" proposed\n {2}P5 P6 P7 P8\n/, ''));

    const names = (await viewOf(board)).levels.filter((level) => level.path.length > 0).flatMap((level) => level.blocks).map((block) => block.name);

    assert.deepEqual(names, [PUSH_PULL]);
  });
});
