import type { PlacedColumn, PlacedLevel, PlacedOutside } from '../../src/command/layout.ts';
import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';

export async function boardLevelOf(board: Board): Promise<PlacedLevel> {
  const level = (await viewOf(board)).levels.find((candidate) => candidate.path.length === 0);
  if (!level) throw new Error('the board level is not drawn');
  return level;
}

export const outsideOf = (level: PlacedLevel, reference: string): PlacedOutside => {
  const box = level.outside.find((candidate) => candidate.reference === reference);
  if (!box) throw new Error(`no outside box for ${reference}`);
  return box;
};

export async function columnsOf(board: Board): Promise<Readonly<Record<string, PlacedColumn & { readonly sentences: readonly string[] }>>> {
  return Object.fromEntries((await boardLevelOf(board)).columns.map((column) => [column.title, column as PlacedColumn & { readonly sentences: readonly string[] }]));
}
