import type { Board } from './board.ts';

export interface TextBlock {
  readonly name: string;
  readonly isProposed: boolean;
  readonly references: readonly string[];
}

const BLOCK_LINE = /^block\s+"([^"]*)"(\s+proposed)?$/;

export function readBlocksText(text: string): TextBlock[] {
  const blocks: { name: string; isProposed: boolean; references: string[] }[] = [];
  for (const line of text.split('\n').map((raw) => raw.trim())) {
    if (line === '' || line.startsWith('#')) continue;
    const match = BLOCK_LINE.exec(line);
    if (match) blocks.push({ name: match[1]!, isProposed: match[2] !== undefined, references: [] });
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
