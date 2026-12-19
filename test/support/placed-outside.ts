import { viewOf } from '../../src/command/static-page.ts';
import type { Board } from '../../src/language/board.ts';

export interface PlacedOutsideBox {
  readonly name: string;
  readonly reference: string;
  readonly direction: 'in' | 'out' | 'both';
  readonly lines: readonly { readonly text: string }[];
}

export interface PlacedBoardLevel {
  readonly path: readonly string[];
  readonly title: string;
  readonly purpose: { readonly text: string };
  readonly blocks: readonly { readonly name: string; readonly lines: readonly { readonly text: string }[] }[];
  readonly outside: readonly PlacedOutsideBox[];
  readonly links: readonly { readonly blocks: readonly string[]; readonly outside?: string; readonly arrowheads: readonly string[]; readonly text: string }[];
}

export async function boardLevelOf(board: Board): Promise<PlacedBoardLevel> {
  return (await viewOf(board)).levels[0] as unknown as PlacedBoardLevel;
}

export const outsideOf = (level: PlacedBoardLevel, reference: string): PlacedOutsideBox => {
  const box = level.outside?.find((candidate) => candidate.reference === reference);
  if (!box) throw new Error(`no outside box for ${reference}`);
  return box;
};

export const outsideBoxesOf = (board: Board) => (board as unknown as { readonly outsideBoxes: readonly { readonly reference: string; readonly holder?: string }[] }).outsideBoxes;
