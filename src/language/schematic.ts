import { type SexprList, type SexprNode, headOf, parseSexpr, textOf } from './sexpr.ts';

export interface SheetSymbol {
  readonly uuid: string;
  readonly name: string;
  readonly fileName: string;
}

export interface Schematic {
  readonly format: number;
  readonly uuid: string;
  readonly sheets: readonly SheetSymbol[];
}

const isList = (node: SexprNode | undefined): node is SexprList => node?.kind === 'list';

const childrenNamed = (list: SexprList, head: string) =>
  list.items.filter((item): item is SexprList => isList(item) && headOf(item) === head);

const childNamed = (list: SexprList, head: string) => childrenNamed(list, head)[0];

function valueOf(list: SexprList | undefined): string | undefined {
  const value = list?.items[1];
  return value?.kind === 'atom' ? textOf(value) : undefined;
}

function property(list: SexprList, name: string): string | undefined {
  const found = childrenNamed(list, 'property').find((candidate) => valueOf(candidate) === name);
  const value = found?.items[2];
  return value?.kind === 'atom' ? textOf(value) : undefined;
}

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Schematic without ${what}`);
  return value;
}

function readSheet(sheet: SexprList): SheetSymbol {
  return {
    uuid: required(valueOf(childNamed(sheet, 'uuid')), 'sheet uuid'),
    name: required(property(sheet, 'Sheetname'), 'sheet name'),
    fileName: required(property(sheet, 'Sheetfile'), 'sheet file'),
  };
}

export function readSchematic(source: string): Schematic {
  const root = parseSexpr(source)[0];
  if (!isList(root) || headOf(root) !== 'kicad_sch') throw new Error('Not a KiCad schematic');
  return {
    format: Number(required(valueOf(childNamed(root, 'version')), 'version')),
    uuid: required(valueOf(childNamed(root, 'uuid')), 'uuid'),
    sheets: childrenNamed(root, 'sheet').map(readSheet),
  };
}
