import type { Design } from './board.ts';
import type { Circuit, Net, PinState, SymbolState } from './nets.ts';
import { childNamed, childrenNamed, isList, required, valueOf } from './schematic.ts';
import type { PlacedSymbol, Schematic } from './schematic.ts';
import { headOf, parseSexpr } from './sexpr.ts';

const ROOT_SHEET = '/';
const ROOT_UUID = 'netlist';
const ROOT_PATH = `/${ROOT_UUID}`;
const NAMES_MADE_UP_BY_KICAD = ['Net-(', 'unconnected-('];

const topSheetOf = (names: string) => names.split('/').find((part) => part !== '') ?? ROOT_SHEET;
const isNamedByAuthor = (name: string) => name !== '' && !NAMES_MADE_UP_BY_KICAD.some((prefix) => name.startsWith(prefix));

export function netlistDesign(fileName: string, source: string): Design {
  const root = parseSexpr(source)[0];
  if (!isList(root) || headOf(root) !== 'export') throw new Error(`${fileName} is not a KiCad netlist`);
  const components = childNamed(root, 'components');
  const symbolsOfSheet = new Map<string, PlacedSymbol[]>([[ROOT_SHEET, []]]);
  for (const comp of components ? childrenNamed(components, 'comp') : []) {
    const reference = required(valueOf(childNamed(comp, 'ref')), 'component reference');
    const sheetPath = childNamed(comp, 'sheetpath');
    const sheet = topSheetOf((sheetPath && valueOf(childNamed(sheetPath, 'names'))) ?? ROOT_SHEET);
    const path = sheet === ROOT_SHEET ? ROOT_PATH : `${ROOT_PATH}/${sheet}`;
    const symbol = { uuid: reference, value: valueOf(childNamed(comp, 'value')) ?? '', isInBom: true, instances: [{ path, reference }] };
    symbolsOfSheet.set(sheet, [...(symbolsOfSheet.get(sheet) ?? []), symbol]);
  }
  const symbols = [...symbolsOfSheet.values()].flat();
  const nets: Net[] = (childNamed(root, 'nets') ? childrenNamed(childNamed(root, 'nets')!, 'net') : []).map((net) => {
    const name = valueOf(childNamed(net, 'name')) ?? '';
    const pins = childrenNamed(net, 'node').map((node) => `${required(valueOf(childNamed(node, 'ref')), 'node reference')}.${required(valueOf(childNamed(node, 'pin')), 'node pin')}`);
    return { pins, names: isNamedByAuthor(name) ? [{ kind: 'label', name, instancePath: ROOT_PATH }] : [] };
  });
  const pinsOf = new Map<string, PinState[]>();
  for (const pin of nets.flatMap((net) => net.pins)) {
    const reference = pin.slice(0, pin.lastIndexOf('.'));
    pinsOf.set(reference, [...(pinsOf.get(reference) ?? []), { pin, isNoConnect: false, isConnected: true }]);
  }
  const sheetNames = [...symbolsOfSheet.keys()].filter((sheet) => sheet !== ROOT_SHEET);
  const sheetFileOf = (sheet: string) => `${fileName}/${sheet}`;
  const sheetOf = (uuid: string, sheets: Schematic['sheets'], sheetSymbols: readonly PlacedSymbol[]): Schematic =>
    ({ format: 0, uuid, title: '', revision: '', date: '', notes: [], sheets, symbols: sheetSymbols });
  const schematics = new Map<string, Schematic>([
    [fileName, sheetOf(ROOT_UUID, sheetNames.map((sheet) => ({ uuid: sheet, name: sheet, fileName: sheetFileOf(sheet) })), symbolsOfSheet.get(ROOT_SHEET)!)],
    ...sheetNames.map((sheet): [string, Schematic] => [sheetFileOf(sheet), sheetOf(sheet, [], symbolsOfSheet.get(sheet)!)]),
  ]);
  const circuit: Circuit = {
    nets,
    powerInputPins: new Set(),
    powerOutputPins: new Set(),
    powerFlagNets: [],
    symbols: new Map(symbols.map(({ uuid: reference }): [string, SymbolState] => [reference, { reference, isInBom: true, pins: pinsOf.get(reference) ?? [] }])),
    partsOfSheet: new Map([ROOT_PATH, ...sheetNames.map((sheet) => `${ROOT_PATH}/${sheet}`)].map((path) => [path, []])),
    unannotatedReferences: new Map(),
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
  };
}
