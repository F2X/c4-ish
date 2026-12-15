export const MAXIMUM_DEPTH = 128;

export interface SexprList {
  readonly kind: 'list';
  readonly items: readonly SexprNode[];
}

export interface SexprAtom {
  readonly kind: 'atom';
  readonly raw: string;
}

export type SexprNode = SexprList | SexprAtom;

export type SexprParseFailure = 'unclosed-list' | 'unexpected-close' | 'unterminated-string' | 'too-deep';

export class SexprParseError extends Error {
  readonly reason: SexprParseFailure;
  readonly offset: number;

  constructor(reason: SexprParseFailure, offset: number) {
    super(`${reason} at offset ${offset}`);
    this.name = 'SexprParseError';
    this.reason = reason;
    this.offset = offset;
  }
}

interface OpenList {
  readonly openedAt: number;
  readonly items: SexprNode[];
}

const isWhitespace = (character: string | undefined) =>
  character === ' ' || character === '\t' || character === '\n' || character === '\r';

function stringEnd(source: string, openedAt: number): number {
  let position = openedAt + 1;
  while (position < source.length) {
    const character = source[position];
    if (character === '"') return position + 1;
    position += character === '\\' ? 2 : 1;
  }
  throw new SexprParseError('unterminated-string', openedAt);
}

function bareAtomEnd(source: string, start: number): number {
  let position = start;
  while (position < source.length) {
    const character = source[position];
    if (isWhitespace(character) || character === '(' || character === ')' || character === '"') break;
    position += 1;
  }
  return position;
}

export function parseSexpr(source: string): SexprNode[] {
  const openLists: OpenList[] = [];
  const nodes: SexprNode[] = [];
  let position = 0;
  for (;;) {
    while (isWhitespace(source[position])) position += 1;
    if (position >= source.length) {
      const open = openLists.at(-1);
      if (open) throw new SexprParseError('unclosed-list', open.openedAt);
      return nodes;
    }
    const character = source[position];
    let node: SexprNode;
    if (character === '(') {
      if (openLists.length === MAXIMUM_DEPTH) throw new SexprParseError('too-deep', position);
      openLists.push({ openedAt: position, items: [] });
      position += 1;
      continue;
    } else if (character === ')') {
      const open = openLists.pop();
      if (!open) throw new SexprParseError('unexpected-close', position);
      position += 1;
      node = { kind: 'list', items: open.items };
    } else {
      const end = character === '"' ? stringEnd(source, position) : bareAtomEnd(source, position);
      node = { kind: 'atom', raw: source.slice(position, end) };
      position = end;
    }
    (openLists.at(-1)?.items ?? nodes).push(node);
  }
}

export const isQuoted = (atom: SexprAtom) => atom.raw.startsWith('"');

export function headOf(list: SexprList): string | undefined {
  const first = list.items[0];
  return first?.kind === 'atom' && !isQuoted(first) ? first.raw : undefined;
}

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' };

export function textOf(atom: SexprAtom): string {
  if (!isQuoted(atom) || atom.raw.length < 2 || !atom.raw.endsWith('"')) return atom.raw;
  const inner = atom.raw.slice(1, -1);
  if (!inner.includes('\\')) return inner;
  let text = '';
  for (let index = 0; index < inner.length; index += 1) {
    const character = inner[index];
    if (character !== '\\') {
      text += character;
      continue;
    }
    const escaped = inner[index + 1];
    if (escaped === undefined) {
      text += '\\';
      continue;
    }
    text += ESCAPES[escaped] ?? `\\${escaped}`;
    index += 1;
  }
  return text;
}
