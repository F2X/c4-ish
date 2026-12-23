import { ASSUMPTION, TO_PLACE } from '../language/blocks-text.ts';
import { type Block, type Level, type OutsideBox } from '../language/board.ts';

export type Origin = 'read' | 'written' | 'drafted';

const WORDS: Readonly<Record<Origin, string>> = { read: '■ read', written: '▲ written', drafted: '◇ drafted' };
const SEPARATOR = ' · ';
const LINE_WIDTH = 36;
const PARTS_OF_SHOWN_TEXT = / · |, /;
export { ASSUMPTION };

export const showsAssumption = (shown: unknown): boolean =>
  typeof shown === 'string'
    ? shown.split(PARTS_OF_SHOWN_TEXT).includes(ASSUMPTION)
    : typeof shown === 'object' && shown !== null && Object.entries(shown).some(([field, value]) => field !== 'originLine' && showsAssumption(value));

export const holdsAssumption = (block: Block) => block.roleParts?.some((part) => part.isAssumed) === true;

export const originOf = (part: string, origin: Origin) => `${part}: ${WORDS[origin]}`;

const lineOf = (parts: readonly (string | undefined)[]) => parts.filter((part) => part !== undefined).join(SEPARATOR);

export function blockOriginLine(block: Block, level: Level): string {
  const isDrafted = block.isProposed === true || block.name === TO_PLACE;
  const name: Origin = isDrafted ? 'drafted' : block.isProposed === false ? 'written' : 'read';
  const declaredSupplies = level.supplies.filter((supply) => supply.isDeclared === true && supply.sources.includes(block.name));
  const isDeclaredSource = declaredSupplies.length > 0;
  const isAssumedSource = declaredSupplies.some((supply) => supply.assumedSources?.includes(block.name));
  return lineOf([
    originOf('Name', name),
    block.role === undefined ? undefined : originOf('Role', 'written'),
    holdsAssumption(block) ? ASSUMPTION : undefined,
    block.shownCategory === undefined ? undefined : originOf('Category', block.shownCategory.origin),
    block.shownCategory?.isAssumed ? ASSUMPTION : undefined,
    block.components.length === 0 ? undefined : originOf('Components', isDrafted ? 'drafted' : 'read'),
    isDeclaredSource ? originOf('Supply', 'written') : block.powerNets.length > 0 ? originOf('Supply', 'read') : undefined,
    isAssumedSource ? ASSUMPTION : undefined,
  ]);
}

export const outsideOriginLine = (box: OutsideBox) => lineOf([originOf('Name', box.name === undefined ? 'read' : 'written'), box.isNameAssumed ? ASSUMPTION : undefined, originOf('Connector', 'read')]);

export const signalsOrigin = originOf('Signals', 'read');

export const supplyOrigin = ({ isDeclared, producers = [] }: { readonly isDeclared?: boolean; readonly producers?: readonly string[] }) => {
  const source = isDeclared ? originOf('Source', 'written') : `${originOf('Source', 'read')}${producers.length > 0 ? ` (power output pin of ${producers.join(', ')})` : ''}`;
  return lineOf([source, originOf('Receivers', 'read')]);
};

const unbrokenParts = (line: string) =>
  line.split(SEPARATOR).reduce<string[]>((parts, part) => (part === ASSUMPTION ? [...parts.slice(0, -1), `${parts.at(-1)}${SEPARATOR}${part}`] : [...parts, part]), []);

export function wrappedOrigin(line: string): string[] {
  const lines: string[] = [];
  for (const part of unbrokenParts(line)) {
    const last = lines.at(-1);
    if (last === undefined || last.length + SEPARATOR.length + part.length > LINE_WIDTH) lines.push(part);
    else lines[lines.length - 1] = `${last}${SEPARATOR}${part}`;
  }
  return lines;
}
