import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';

export async function linkAt(board: Board, levelName: string, first: string, second: string) {
  const level = (await viewOf(board)).levels.find((candidate) => candidate.path.at(-1) === levelName);
  if (!level) throw new Error(`${levelName} is not drawn`);
  const link = level.links.find(({ blocks }) => blocks.includes(first) && blocks.includes(second));
  if (!link) throw new Error(`no link between ${first} and ${second}`);
  return link;
}
