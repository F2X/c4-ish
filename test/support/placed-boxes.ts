import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PlacedBlock, PlacedLevel } from '../../src/command/layout.ts';
import { startProject } from '../../src/command/project-folder.ts';
import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';
import { copyFixture } from './kicad-edit.ts';

export async function editedBoard(fixture: string, edit: (text: string) => string): Promise<Board> {
  const folder = await copyFixture(fixture);
  const blocksFile = join(folder, `${fixture}.blocks`);
  await startProject(folder);
  const before = await readFile(blocksFile, 'utf8');
  const after = edit(before);
  assert.notEqual(after, before, 'the edit changed nothing in the blocks text');
  await writeFile(blocksFile, after);
  return startProject(folder);
}

export const placedLevels = async (board: Board): Promise<readonly PlacedLevel[]> => (await viewOf(board)).levels;

export function boxOf(levels: readonly PlacedLevel[], name: string, levelName?: string): readonly string[] {
  const block = levels.filter((level) => levelName === undefined || level.path.at(-1) === levelName).flatMap((level) => level.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block.lines.map((line) => line.text);
}

export const under = (header: string, line: string) => (text: string) => text.replace(`${header}\n`, `${header}\n  ${line}\n`);

export function placedBlockOf(levels: readonly PlacedLevel[], name: string): PlacedBlock {
  const block = levels.flatMap((level) => level.blocks).find((candidate) => candidate.name === name);
  assert.ok(block, `${name} is not drawn`);
  return block;
}
