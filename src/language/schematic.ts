import { type SexprList, type SexprNode, headOf, parseSexpr, textOf } from './sexpr.ts';

export interface SheetSymbol {
  readonly uuid: string;
  readonly name: string;
  readonly fileName: string;
  readonly notToOrder?: string;
}

export interface SymbolInstance {
  readonly path: string;
  readonly reference: string;
}

export interface PlacedSymbol {
  readonly uuid: string;
  readonly value: string;
  readonly footprint: string;
  readonly isInBom: boolean;
  readonly notToOrder?: string;
  readonly terminal?: Terminal;
  readonly instances: readonly SymbolInstance[];
}

export interface Note {
  readonly text: string;
  readonly at: readonly [number, number];
}

export interface Schematic {
  readonly sourceFile?: string;
  readonly format: number;
  readonly uuid: string;
  readonly title: string;
  readonly revision: string;
  readonly company: string;
  readonly date: string;
  readonly notes: readonly Note[];
  readonly sheets: readonly SheetSymbol[];
  readonly symbols: readonly PlacedSymbol[];
}

export const isList = (node: SexprNode | undefined): node is SexprList => node?.kind === 'list';

export const childrenNamed = (list: SexprList, head: string) =>
  list.items.filter((item): item is SexprList => isList(item) && headOf(item) === head);

export const childNamed = (list: SexprList, head: string) => childrenNamed(list, head)[0];

export function valueOf(list: SexprList | undefined): string | undefined {
  const value = list?.items[1];
  return value?.kind === 'atom' ? textOf(value) : undefined;
}

export function property(list: SexprList, name: string): string | undefined {
  const found = childrenNamed(list, 'property').find((candidate) => valueOf(candidate) === name);
  const value = found?.items[2];
  return value?.kind === 'atom' ? textOf(value) : undefined;
}

export function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Schematic without ${what}`);
  return value;
}

function readSheet(sheet: SexprList): SheetSymbol {
  const notToOrder = markedNotToOrder(sheet);
  return {
    ...(notToOrder === undefined ? {} : { notToOrder }),
    uuid: required(valueOf(childNamed(sheet, 'uuid')), 'sheet uuid'),
    name: required(property(sheet, 'Sheetname'), 'sheet name'),
    fileName: required(property(sheet, 'Sheetfile'), 'sheet file'),
  };
}

function readInstances(symbol: SexprList): SymbolInstance[] {
  const instances = childNamed(symbol, 'instances');
  if (!instances) return [];
  return childrenNamed(instances, 'project').flatMap((project) =>
    childrenNamed(project, 'path').map((path) => ({
      path: required(valueOf(path), 'instance path'),
      reference: required(valueOf(childNamed(path, 'reference')), 'instance reference'),
    })),
  );
}

export type Terminal = 'input' | 'output';

export const DO_NOT_POPULATE = 'Do not populate';

const EXCLUDED_FROM_BOM = 'excluded from the BOM in KiCad';

const isExcludedFromBom = (element: SexprList) => valueOf(childNamed(element, 'in_bom')) === 'no';

export function markedNotToOrder(element: SexprList): string | undefined {
  if (isExcludedFromBom(element)) return EXCLUDED_FROM_BOM;
  return valueOf(childNamed(element, 'dnp')) === 'yes' ? DO_NOT_POPULATE : undefined;
}

export const strongestReason = (reasons: readonly (string | undefined)[]) =>
  reasons.includes(EXCLUDED_FROM_BOM) ? EXCLUDED_FROM_BOM : reasons.find((reason) => reason !== undefined);

function readSymbol(symbol: SexprList): PlacedSymbol {
  const isInBom = !isExcludedFromBom(symbol);
  const notToOrder = markedNotToOrder(symbol);
  return { uuid: valueOf(childNamed(symbol, 'uuid')) ?? '', value: property(symbol, 'Value') ?? '', footprint: property(symbol, 'Footprint') ?? '', isInBom, ...(notToOrder === undefined ? {} : { notToOrder }), instances: readInstances(symbol) };
}

export function numbers(list: SexprList | undefined): number[] {
  return (list?.items.slice(1) ?? []).flatMap((item) => (item.kind === 'atom' ? [Number(item.raw)] : []));
}

function readNote(note: SexprList): Note {
  const [x = 0, y = 0] = numbers(childNamed(note, 'at'));
  return { text: required(valueOf(note), 'note text'), at: [x, y] };
}

function titleBlockField(root: SexprList, field: 'title' | 'rev' | 'date' | 'company'): string {
  const titleBlock = childNamed(root, 'title_block');
  return (titleBlock && valueOf(childNamed(titleBlock, field)))?.trim() ?? '';
}

export function readSchematic(source: string): Schematic {
  const root = parseSexpr(source)[0];
  if (!isList(root) || headOf(root) !== 'kicad_sch') throw new Error('Not a KiCad schematic');
  return {
    format: Number(required(valueOf(childNamed(root, 'version')), 'version')),
    uuid: required(valueOf(childNamed(root, 'uuid')), 'uuid'),
    title: titleBlockField(root, 'title'),
    revision: titleBlockField(root, 'rev'),
    date: titleBlockField(root, 'date'),
    company: titleBlockField(root, 'company'),
    notes: [...childrenNamed(root, 'text'), ...childrenNamed(root, 'text_box')].map(readNote),
    sheets: childrenNamed(root, 'sheet').map(readSheet),
    symbols: childrenNamed(root, 'symbol').map(readSymbol),
  };
}
