import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';

export async function railsAt(board: Board, levelName: string, net: string, isOriginShown = false) {
  const found = (await viewOf(board)).levels.find((candidate) => candidate.path.at(-1) === levelName);
  const level = isOriginShown ? found?.withOrigin : found;
  if (!level) throw new Error(`${levelName} is not drawn`);
  return level.supplies.filter((rail) => rail.net === net).map(({ text, sources, receivers, lines }) => ({ text, sources, receivers, lineBlocks: lines.map((line) => line.block) }));
}
