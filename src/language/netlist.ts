import type { Design } from './board.ts';
import type { Circuit, Net, PinState, SymbolState } from './nets.ts';
import { childNamed, childrenNamed, isList, required, valueOf } from './schematic.ts';
import type { PlacedSymbol, Schematic } from './schematic.ts';
import { headOf, parseSexpr } from './sexpr.ts';

const ROOT_SHEET = '/';
const ROOT_UUID = 'netlist';
const ROOT_PATH = `/${ROOT_UUID}`;
const NAMES_MADE_UP_BY_KICAD = ['Net-(', 'unconnected-('];

const isNamedByAuthor = (name: string) => name !== '' && !NAMES_MADE_UP_BY_KICAD.some((prefix) => name.startsWith(prefix));

export function netlistDesign(fileName: string, source: string): Design {
  const root = parseSexpr(source)[0];
  if (!isList(root) || headOf(root) !== 'export') throw new Error(`${fileName} is not a KiCad netlist`);
  const components = childNamed(root, 'components');
  const symbols: PlacedSymbol[] = (components ? childrenNamed(components, 'comp') : []).map((comp) => {
    const reference = required(valueOf(childNamed(comp, 'ref')), 'component reference');
    const sheetPath = childNamed(comp, 'sheetpath');
    const sheet = (sheetPath && valueOf(childNamed(sheetPath, 'names'))) ?? ROOT_SHEET;
    if (sheet !== ROOT_SHEET) throw new Error(`${fileName}: ${reference} sits on the sheet ${sheet}, and sheets of a netlist are not read yet`);
    return { uuid: reference, value: valueOf(childNamed(comp, 'value')) ?? '', isInBom: true, instances: [{ path: ROOT_PATH, reference }] };
  });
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
  const schematic: Schematic = { format: 0, uuid: ROOT_UUID, title: '', revision: '', date: '', notes: [], sheets: [], symbols };
  const circuit: Circuit = {
    nets,
    powerInputPins: new Set(),
    powerOutputPins: new Set(),
    powerFlagNets: [],
    symbols: new Map(symbols.map(({ uuid: reference }): [string, SymbolState] => [reference, { reference, isInBom: true, pins: pinsOf.get(reference) ?? [] }])),
    partsOfSheet: new Map([[ROOT_PATH, []]]),
    unannotatedReferences: new Map(),
  };
  return {
    rootFileName: fileName,
    schematic: (name) => {
      if (name !== fileName) throw new Error(`${fileName} is a netlist: it has no sheet file ${name}`);
      return schematic;
    },
    circuit,
    marks: [],
  };
}
