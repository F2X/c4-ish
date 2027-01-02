import type { Design } from './board.ts';
import { type Circuit, type Net, type PinState, type SymbolState, markPower } from './nets.ts';
import { DO_NOT_POPULATE, childNamed, childrenNamed, isList, required, valueOf } from './schematic.ts';
import type { PlacedSymbol, Schematic, Terminal } from './schematic.ts';
import { headOf, parseSexpr } from './sexpr.ts';
import type { SexprList, SexprNode } from './sexpr.ts';

const ROOT_SHEET = '/';
const ROOT_UUID = 'netlist';
const ROOT_PATH = `/${ROOT_UUID}`;
const NAMES_MADE_UP_BY_KICAD = ['Net-(', 'unconnected-('];
const SCHEMATIC_PATH = /^([A-Za-z]:|\.{0,2})[/\\]|\.(kicad_sch|sch|tex)$/;

const TERMINAL_VALUES: Readonly<Record<string, Terminal | undefined>> = { Input: 'input', Output: 'output' };

const isMadeByForged = (root: SexprList) => {
  const design = childNamed(root, 'design');
  return ((design && valueOf(childNamed(design, 'tool'))) ?? '').startsWith('ForgED ');
};

const topSheetOf = (names: string) => names.split('/').find((part) => part !== '') ?? ROOT_SHEET;
const isNamedByAuthor = (name: string) => name !== '' && !NAMES_MADE_UP_BY_KICAD.some((prefix) => name.startsWith(prefix));

export const NETLIST_EXPORT_COMMAND = 'kicad-cli sch export netlist --format kicadsexpr';

export class NetlistRefused extends Error {}

function exportOf(fileName: string, source: string): SexprList {
  if (source.trim() === '') throw new NetlistRefused(`${fileName} is empty: it holds no netlist.`);
  const notANetlist = new NetlistRefused(`${fileName} is not a KiCad netlist in the s-expression format. Write one with: ${NETLIST_EXPORT_COMMAND}`);
  if (!source.trimStart().startsWith('(export')) throw notANetlist;
  let nodes: SexprNode[];
  try {
    nodes = parseSexpr(source);
  } catch {
    throw new NetlistRefused(`${fileName} is cut off: the netlist ends before it is complete.`);
  }
  const root = nodes[0];
  if (!isList(root) || headOf(root) !== 'export') throw notANetlist;
  return root;
}

function titleFieldsOf(root: SexprList, sheetName: string): (name: string) => string {
  const design = childNamed(root, 'design');
  const sheet = design && childrenNamed(design, 'sheet').find((candidate) => valueOf(childNamed(candidate, 'name')) === sheetName);
  const block = sheet && childNamed(sheet, 'title_block');
  return (name) => (block && valueOf(childNamed(block, name)))?.trim() ?? '';
}

function titleBlockOf(root: SexprList, fileName: string) {
  const design = childNamed(root, 'design');
  const field = titleFieldsOf(root, ROOT_SHEET);
  const source = (design && valueOf(childNamed(design, 'source'))) || fileName;
  const sourceName = SCHEMATIC_PATH.test(source) ? source.replace(/^.*[/\\]/, '').replace(/\.[^.]*$/, '') : source;
  return { title: field('title') || sourceName, revision: field('rev'), date: field('date'), company: field('company') };
}

export function netlistDesign(fileName: string, source: string): Design {
  const root = exportOf(fileName, source);
  const components = childNamed(root, 'components');
  const symbolsOfSheet = new Map<string, PlacedSymbol[]>([[ROOT_SHEET, []]]);
  const isForged = isMadeByForged(root);
  let hasIdentifiers = false;
  for (const comp of components ? childrenNamed(components, 'comp') : []) {
    const reference = required(valueOf(childNamed(comp, 'ref')), 'component reference');
    const sheetPath = childNamed(comp, 'sheetpath');
    const sheet = topSheetOf((sheetPath && valueOf(childNamed(sheetPath, 'names'))) ?? ROOT_SHEET);
    const path = sheet === ROOT_SHEET ? ROOT_PATH : `${ROOT_PATH}/${sheet}`;
    const ownIdentifier = valueOf(childNamed(comp, 'tstamps'));
    if (ownIdentifier !== undefined) hasIdentifiers = true;
    const properties = childrenNamed(comp, 'property').map((property) => valueOf(childNamed(property, 'name')));
    const notToOrder = properties.includes('exclude_from_bom') ? 'excluded from the BOM' : properties.includes('dnp') ? DO_NOT_POPULATE : undefined;
    const value = valueOf(childNamed(comp, 'value')) ?? '';
    const terminal = isForged ? TERMINAL_VALUES[value] : undefined;
    const symbol = { uuid: ownIdentifier ?? reference, value, ...(terminal === undefined ? {} : { terminal }), footprint: valueOf(childNamed(comp, 'footprint')) ?? '', isInBom: true, ...(notToOrder === undefined ? {} : { notToOrder }), instances: [{ path, reference }] };
    symbolsOfSheet.set(sheet, [...(symbolsOfSheet.get(sheet) ?? []), symbol]);
  }
  const symbols = [...symbolsOfSheet.values()].flat();
  const powerInputPins = new Set<string>();
  const powerOutputPins = new Set<string>();
  const nets: Net[] = (childNamed(root, 'nets') ? childrenNamed(childNamed(root, 'nets')!, 'net') : []).map((net) => {
    const name = valueOf(childNamed(net, 'name')) ?? '';
    const pins = childrenNamed(net, 'node').map((node) => {
      const pin = `${required(valueOf(childNamed(node, 'ref')), 'node reference')}.${required(valueOf(childNamed(node, 'pin')), 'node pin')}`;
      const type = valueOf(childNamed(node, 'pintype')) ?? '';
      if (type.startsWith('power_in')) powerInputPins.add(pin);
      if (type.startsWith('power_out')) powerOutputPins.add(pin);
      return pin;
    });
    const isPower = pins.some((pin) => powerInputPins.has(pin) || powerOutputPins.has(pin));
    return { pins, names: isNamedByAuthor(name) ? [{ kind: isPower ? 'power' : 'label', name, instancePath: ROOT_PATH }] : [] };
  });
  const pinsOf = new Map<string, PinState[]>();
  for (const pin of nets.flatMap((net) => net.pins)) {
    const reference = pin.slice(0, pin.lastIndexOf('.'));
    pinsOf.set(reference, [...(pinsOf.get(reference) ?? []), { pin, isNoConnect: false, isConnected: true }]);
  }
  const sheetNames = [...symbolsOfSheet.keys()].filter((sheet) => sheet !== ROOT_SHEET);
  const sheetFileOf = (sheet: string) => `${fileName}/${sheet}`;
  const sheetOf = (uuid: string, sheets: Schematic['sheets'], sheetSymbols: readonly PlacedSymbol[]): Schematic =>
    ({ format: 0, uuid, title: '', revision: '', date: '', company: '', notes: [], sheets, symbols: sheetSymbols });
  const schematics = new Map<string, Schematic>([
    [fileName, sheetOf(ROOT_UUID, sheetNames.map((sheet) => ({ uuid: sheet, name: sheet, fileName: sheetFileOf(sheet) })), symbolsOfSheet.get(ROOT_SHEET)!)],
    ...sheetNames.map((sheet): [string, Schematic] => {
      const field = titleFieldsOf(root, `/${sheet}/`);
      return [sheetFileOf(sheet), { ...sheetOf(sheet, [], symbolsOfSheet.get(sheet)!), sourceFile: field('source') || sheet, revision: field('rev'), date: field('date') }];
    }),
  ]);
  const circuit: Circuit = {
    nets,
    powerInputPins,
    powerOutputPins,
    powerFlagNets: [],
    symbols: new Map(symbols.map(({ instances: [{ reference }] }): [string, SymbolState] => [reference, {
      reference,
      isInBom: true,
      pins: pinsOf.get(reference) ?? [],
      packagePins: (pinsOf.get(reference) ?? []).filter(({ pin }) => !powerInputPins.has(pin)).map(({ pin }) => pin.slice(pin.lastIndexOf('.') + 1)),
    }])),
    partsOfSheet: new Map([ROOT_PATH, ...sheetNames.map((sheet) => `${ROOT_PATH}/${sheet}`)].map((path) => [path, []])),
    unannotatedReferences: new Map(),
    areaMarks: new Map(),
  };
  return {
    rootFileName: fileName,
    schematic: (name) => {
      const schematic = schematics.get(name);
      if (!schematic) throw new Error(`${fileName} is a netlist: it has no sheet file ${name}`);
      return schematic;
    },
    circuit,
    marks: [],
    source: 'netlist',
    titleBlock: titleBlockOf(root, fileName),
    marksFormerValues: !hasIdentifiers,
    markedPower: (netNames) => markPower(circuit, netNames),
  };
}
