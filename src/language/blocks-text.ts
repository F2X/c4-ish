import type { Board } from './board.ts';

export interface TextBlock {
  readonly name: string;
  readonly isProposed: boolean;
  readonly references: readonly string[];
  readonly supplies: readonly string[];
}

const BLOCK_LINE = /^block\s+"([^"]*)"(\s+proposed)?$/;
const SUPPLIES_LINE = /^supplies\s+(.+)$/;

export function readBlocksText(text: string): TextBlock[] {
  const blocks: { name: string; isProposed: boolean; references: string[]; supplies: string[] }[] = [];
  for (const line of text.split('\n').map((raw) => raw.trim())) {
    if (line === '' || line.startsWith('#')) continue;
    const match = BLOCK_LINE.exec(line);
    const supplied = SUPPLIES_LINE.exec(line)?.[1];
    if (match) blocks.push({ name: match[1]!, isProposed: match[2] !== undefined, references: [], supplies: [] });
    else if (supplied !== undefined) blocks.at(-1)?.supplies.push(...supplied.split(/\s+/));
    else blocks.at(-1)?.references.push(...line.split(/\s+/));
  }
  return blocks;
}

export function draftBlocksText(board: Board): string {
  const blocks = (board.proposal?.blocks ?? []).flatMap((block) => [
    `block "${block.name}"${block.isProposed ? ' proposed' : ''}`,
    `  ${block.components.map((component) => component.reference).join(' ')}`,
  ]);
  return [`# c4-ish blocks · ${board.name}`, ...blocks, ''].join('\n');
}
