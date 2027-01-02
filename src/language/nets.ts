import { type SexprList, headOf, parseSexpr } from './sexpr.ts';
import { displayedNetName } from './net-name.ts';
import { type Point, arcExtremes, bezierPoints, boxOf, polygonTouchesBox } from './geometry.ts';
import { childNamed, childrenNamed, isList, markedNotToOrder, numbers, property, required, strongestReason, valueOf } from './schematic.ts';

export type NetNameKind = 'label' | 'sheet-pin' | 'power' | 'hidden-power';

export interface NetName {
  readonly kind: NetNameKind;
  readonly name: string;
  readonly instancePath: string;
}

export interface Net {
  readonly pins: readonly string[];
  readonly names: readonly NetName[];
  readonly feedback?: { readonly isAssumed: boolean };
}

export interface PinState {
  readonly pin: string;
  readonly isNoConnect: boolean;
  readonly isConnected: boolean;
}

export interface SymbolState {
  readonly reference: string;
  readonly isInBom: boolean;
  readonly pins: readonly PinState[];
  readonly packagePins: readonly string[];
}

export interface PlacedPart {
  readonly reference: string;
  readonly points: readonly (readonly [number, number])[];
}

export interface Circuit {
  readonly nets: readonly Net[];
  readonly powerInputPins: ReadonlySet<string>;
  readonly powerOutputPins: ReadonlySet<string>;
  readonly powerFlagNets: readonly Net[];
  readonly symbols: ReadonlyMap<string, SymbolState>;
  readonly partsOfSheet: ReadonlyMap<string, readonly PlacedPart[]>;
  readonly unannotatedReferences: ReadonlyMap<string, string>;
  readonly areaMarks: ReadonlyMap<string, string>;
}

const SCALE = 10_000;
const toPoint = (x: number, y: number): Point => ({ x: Math.round(x * SCALE), y: Math.round(y * SCALE) });
const keyOf = (point: Point) => `${point.x},${point.y}`;

function atOf(list: SexprList): { point: Point; angle: number } {
  const [x = 0, y = 0, angle = 0] = numbers(childNamed(list, 'at'));
  return { point: toPoint(x, y), angle };
}

class UnionFind {
  readonly #parents = new Map<string, string>();

  find(node: string): string {
    let root = node;
    while (this.#parents.has(root) && this.#parents.get(root) !== root) root = this.#parents.get(root)!;
    this.#parents.set(node, root);
    return root;
  }

  union(first: string, second: string): void {
    const a = this.find(first);
    const b = this.find(second);
    if (a !== b) this.#parents.set(a, b);
  }
}

const POWER_FLAG = /(^|:)PWR_FLAG$/;

class UnannotatedReferences {
  readonly ofSymbol = new Map<string, string>();
  readonly #packages = new Map<string, { readonly libraryName: string; readonly units: Set<number>; readonly reference: string }[]>();

  nameOf(written: string, libraryName: string, unit: number, identity: string): string {
    if (!written.endsWith('?') || written.startsWith('#')) return written;
    const packages = this.#packages.get(written) ?? [];
    this.#packages.set(written, packages);
    let found = packages.find((candidate) => candidate.libraryName === libraryName && !candidate.units.has(unit));
    if (!found) packages.push((found = { libraryName, units: new Set(), reference: packages.length === 0 ? written : `${written}#${packages.length + 1}` }));
    found.units.add(unit);
    this.ofSymbol.set(identity, found.reference);
    return found.reference;
  }
}

interface LibraryPin {
  readonly x: number;
  readonly y: number;
  readonly outline: readonly Point[];
  readonly number: string;
  readonly unit: number;
  readonly bodyStyle: number;
  readonly isPowerInput: boolean;
  readonly isPowerOutput: boolean;
  readonly isNoConnect: boolean;
  readonly hiddenPowerName?: string;
}

const pointOf = (list: SexprList | undefined): Point => {
  const [x = 0, y = 0] = numbers(list);
  return { x, y };
};

const pointsOf = (shape: SexprList): Point[] => {
  const points = childNamed(shape, 'pts');
  return points ? childrenNamed(points, 'xy').map(pointOf) : [];
};

const squareAround = ({ x, y }: Point, halfSide: number): Point[] => [{ x: x - halfSide, y: y - halfSide }, { x: x + halfSide, y: y + halfSide }];

const PIN_END_RADIUS = 0.381;

function drawingPoints(unitSymbol: SexprList): Point[] {
  const ofShapes = (head: string, points: (shape: SexprList) => Point[]) =>
    childrenNamed(unitSymbol, head).flatMap((shape) => {
      const stroke = childNamed(shape, 'stroke');
      const [width = 0] = numbers(stroke && childNamed(stroke, 'width'));
      return points(shape).flatMap((point) => squareAround(point, Math.max(width, 0) / 2));
    });
  const namedPoint = (shape: SexprList, name: string) => pointOf(childNamed(shape, name));
  return [
    ...ofShapes('rectangle', (shape) => [namedPoint(shape, 'start'), namedPoint(shape, 'end')]),
    ...ofShapes('polyline', pointsOf),
    ...ofShapes('bezier', (shape) => bezierPoints(pointsOf(shape) as [Point, Point, Point, Point])),
    ...ofShapes('arc', (shape) => arcExtremes(namedPoint(shape, 'start'), namedPoint(shape, 'mid'), namedPoint(shape, 'end'))),
    ...ofShapes('circle', (shape) => {
      const { x, y } = namedPoint(shape, 'center');
      const [radius = 0] = numbers(childNamed(shape, 'radius'));
      return [{ x: x - radius, y: y - radius }, { x: x + radius, y: y + radius }];
    }),
  ];
}

interface LibrarySymbol {
  readonly pins: LibraryPin[];
  readonly drawing: { readonly unit: number; readonly bodyStyle: number; readonly points: readonly Point[] }[];
  readonly isPower: boolean;
  readonly isLocalPower: boolean;
}

const isOfPlacedUnit = (part: { readonly unit: number; readonly bodyStyle: number }, unit: number, bodyStyle: number) =>
  (part.unit === 0 || part.unit === unit) && (part.bodyStyle === 0 || part.bodyStyle === bodyStyle);

function readLibrary(root: SexprList): Map<string, LibrarySymbol> {
  const library = new Map<string, LibrarySymbol>();
  const libSymbols = childNamed(root, 'lib_symbols');
  for (const symbol of libSymbols ? childrenNamed(libSymbols, 'symbol') : []) {
    const name = required(valueOf(symbol), 'library symbol name');
    const pins: LibraryPin[] = [];
    const drawing: LibrarySymbol['drawing'] = [];
    for (const unitSymbol of childrenNamed(symbol, 'symbol')) {
      const match = /_(\d+)_(\d+)$/.exec(required(valueOf(unitSymbol), 'unit name'));
      const unit = Number(match?.[1] ?? 0);
      const bodyStyle = Number(match?.[2] ?? 0);
      drawing.push({ unit, bodyStyle, points: drawingPoints(unitSymbol) });
      for (const pin of childrenNamed(unitSymbol, 'pin')) {
        const [x = 0, y = 0, angle = 0] = numbers(childNamed(pin, 'at'));
        const [length = 0] = numbers(childNamed(pin, 'length'));
        const bodyEnd = { x: x + length * Math.round(Math.cos((angle * Math.PI) / 180)), y: y + length * Math.round(Math.sin((angle * Math.PI) / 180)) };
        const pinNumber = required(valueOf(childNamed(pin, 'number')), 'pin number');
        const isHidden = valueOf(childNamed(pin, 'hide')) === 'yes' || pin.items.some((item) => item.kind === 'atom' && item.raw === 'hide');
        const type = pin.items[1]?.kind === 'atom' ? pin.items[1].raw : '';
        const outline = isHidden ? [] : [...squareAround({ x, y }, type === 'no_connect' ? 0 : PIN_END_RADIUS), bodyEnd];
        const pinName = valueOf(childNamed(pin, 'name')) ?? '';
        pins.push({ x, y, outline, number: pinNumber, unit, bodyStyle, isPowerInput: type === 'power_in', isPowerOutput: type === 'power_out', isNoConnect: type === 'no_connect', ...(isHidden && type === 'power_in' ? { hiddenPowerName: pinName } : {}) });
      }
    }
    const power = childNamed(symbol, 'power');
    library.set(name, { pins, drawing, isPower: power !== undefined, isLocalPower: power?.items[1]?.kind === 'atom' && power.items[1].raw === 'local' });
  }
  return library;
}

function placeOnSheet(libraryPoint: Point, symbol: SexprList): Point {
  const { angle } = atOf(symbol);
  const [sx = 0, sy = 0] = numbers(childNamed(symbol, 'at'));
  let x = libraryPoint.x;
  let y = -libraryPoint.y;
  const radians = (angle * Math.PI) / 180;
  const cos = Math.round(Math.cos(radians));
  const sin = Math.round(Math.sin(radians));
  [x, y] = [x * cos + y * sin, -x * sin + y * cos];
  const mirror = valueOf(childNamed(symbol, 'mirror'));
  if (mirror === 'x') y = -y;
  if (mirror === 'y') x = -x;
  return toPoint(sx + x, sy + y);
}

function readMarkedAreas(root: SexprList): { readonly corners: readonly Point[]; readonly reason: string }[] {
  return childrenNamed(root, 'rule_area').flatMap((area) => {
    const reason = markedNotToOrder(area);
    const outline = childNamed(area, 'polyline');
    return reason === undefined || !outline ? [] : [{ reason, corners: pointsOf(outline).map(({ x, y }) => toPoint(x, y)) }];
  });
}

const isOnSegment = (point: Point, start: Point, end: Point) =>
  (point.x - start.x) * (end.y - start.y) === (point.y - start.y) * (end.x - start.x) &&
  point.x >= Math.min(start.x, end.x) && point.x <= Math.max(start.x, end.x) &&
  point.y >= Math.min(start.y, end.y) && point.y <= Math.max(start.y, end.y);

export function readNets(rootFileName: string, sources: ReadonlyMap<string, string>): Net[] {
  return [...readCircuit(rootFileName, sources).nets];
}

export function markPower(circuit: Circuit, netNames: readonly string[]): { readonly circuit: Circuit; readonly missing: readonly string[] } {
  const marked = new Set(netNames);
  const asPower = (net: Net): Net => (net.names.some(({ name }) => marked.has(name)) ? { ...net, names: net.names.map((name) => ({ ...name, kind: 'power' })) } : net);
  return { circuit: { ...circuit, nets: circuit.nets.map(asPower) }, missing: namesOfNoNet(circuit, marked) };
}

function namesOfNoNet(circuit: Circuit, netNames: ReadonlySet<string>): string[] {
  const named = new Set(circuit.nets.flatMap((net) => net.names.map(({ name }) => name)));
  return [...netNames].filter((name) => !named.has(name));
}

export function markFeedback(circuit: Circuit, declared: readonly { readonly net: string; readonly isAssumed: boolean }[], isSupply: (net: Net) => boolean): { readonly circuit: Circuit; readonly missing: readonly string[]; readonly notSignals: readonly string[] } {
  const marked = new Set(declared.map(({ net }) => net));
  const supplies = new Set(circuit.nets.filter(isSupply).flatMap((net) => net.names.map(({ name }) => name)));
  const nets = circuit.nets.map((net) => {
    const names = new Set(net.names.map(({ name }) => name).filter((name) => !supplies.has(name)));
    const lines = declared.filter((line) => names.has(line.net));
    return lines.length === 0 ? net : { ...net, feedback: { isAssumed: lines.every((line) => line.isAssumed) } };
  });
  return { circuit: { ...circuit, nets }, missing: namesOfNoNet(circuit, marked), notSignals: [...marked].filter((name) => supplies.has(name)) };
}

export function readCircuit(rootFileName: string, sources: ReadonlyMap<string, string>): Circuit {
  const union = new UnionFind();
  const pinNodes = new Set<string>();
  const powerInputPins = new Set<string>();
  const powerOutputPins = new Set<string>();
  const noConnectNodes = new Set<string>();
  const powerFlagNodes = new Set<string>();
  const partsOfSheet = new Map<string, PlacedPart[]>();
  const unannotated = new UnannotatedReferences();
  const areaMarks = new Map<string, string>();
  const placedPins: { readonly reference: string; readonly pin: string; readonly pointNode: string; readonly isNoConnect: boolean; readonly isInBom: boolean; readonly packagePins: readonly string[] }[] = [];
  const names: { readonly node: string; readonly name: NetName }[] = [];
  const nameAt = (node: string, kind: NetNameKind, name: string, instancePath: string) => names.push({ node, name: { kind, name, instancePath } });
  const parsed = new Map<string, SexprList>();
  const rootOf = (fileName: string) => {
    let root = parsed.get(fileName);
    if (!root) {
      const node = parseSexpr(required(sources.get(fileName), `sheet file ${fileName}`))[0];
      if (!isList(node) || headOf(node) !== 'kicad_sch') throw new Error(`${fileName} is not a KiCad schematic`);
      root = node;
      parsed.set(fileName, root);
    }
    return root;
  };

  const visit = (fileName: string, instancePath: string): void => {
    const root = rootOf(fileName);
    const library = readLibrary(root);
    const markedAreas = readMarkedAreas(root);
    const node = (kind: string, id: string) => `${instancePath}|${kind}|${id}`;
    const pointNode = (point: Point) => node('point', keyOf(point));
    const segments: [Point, Point, string][] = [];
    const parts: PlacedPart[] = [];
    partsOfSheet.set(instancePath, parts);

    childrenNamed(root, 'wire').forEach((wire, index) => {
      const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (childNamed(wire, 'pts') ? childrenNamed(childNamed(wire, 'pts')!, 'xy') : []).flatMap((xy) => numbers(xy));
      const start = toPoint(x1, y1);
      const end = toPoint(x2, y2);
      const id = node('wire', String(index));
      union.union(id, pointNode(start));
      union.union(id, pointNode(end));
      segments.push([start, end, id]);
    });
    const joinMiddle = (point: Point) => {
      for (const [start, end, id] of segments) if (isOnSegment(point, start, end)) union.union(id, pointNode(point));
    };
    for (const junction of childrenNamed(root, 'junction')) joinMiddle(atOf(junction).point);
    for (const marker of childrenNamed(root, 'no_connect')) noConnectNodes.add(pointNode(atOf(marker).point));

    for (const label of childrenNamed(root, 'label')) {
      const { point } = atOf(label);
      joinMiddle(point);
      const name = displayedNetName(required(valueOf(label), 'label name'));
      union.union(pointNode(point), node('local', name));
      nameAt(pointNode(point), 'label', name, instancePath);
    }
    for (const label of childrenNamed(root, 'global_label')) {
      const { point } = atOf(label);
      joinMiddle(point);
      const name = displayedNetName(required(valueOf(label), 'label name'));
      union.union(pointNode(point), `global|${name}`);
      nameAt(pointNode(point), 'label', name, instancePath);
    }
    for (const label of childrenNamed(root, 'hierarchical_label')) {
      const { point } = atOf(label);
      joinMiddle(point);
      const name = displayedNetName(required(valueOf(label), 'label name'));
      union.union(pointNode(point), node('hierarchical', name));
      nameAt(pointNode(point), 'label', name, instancePath);
    }

    for (const symbol of childrenNamed(root, 'symbol')) {
      const libraryName = required(valueOf(childNamed(symbol, 'lib_id')), 'lib_id');
      const definitionName = valueOf(childNamed(symbol, 'lib_name')) ?? libraryName;
      const definition = library.get(definitionName);
      if (!definition) throw new Error(`Library symbol ${definitionName} missing from ${fileName}`);
      const unit = Number(valueOf(childNamed(symbol, 'unit')) ?? 1);
      const bodyStyle = Number(valueOf(childNamed(symbol, 'body_style')) ?? 1);
      const instance = childNamed(symbol, 'instances');
      const reference = (instance ? childrenNamed(instance, 'project') : [])
        .flatMap((project) => childrenNamed(project, 'path'))
        .find((path) => valueOf(path) === instancePath);
      const written = reference ? valueOf(childNamed(reference, 'reference')) : undefined;
      if (!written) continue;
      const identity = `${instancePath}/${valueOf(childNamed(symbol, 'uuid')) ?? ''}`;
      const referenceName = unannotated.nameOf(written, libraryName, unit, identity);
      const pins = definition.pins
        .filter((pin) => isOfPlacedUnit(pin, unit, bodyStyle))
        .map((pin) => ({ pin, point: placeOnSheet(pin, symbol) }));
      if (markedAreas.length > 0) {
        const drawn = definition.drawing
          .filter((part) => isOfPlacedUnit(part, unit, bodyStyle))
          .flatMap((part) => part.points)
          .map((point) => placeOnSheet(point, symbol));
        const outline = [...drawn, ...pins.flatMap(({ pin }) => pin.outline.map((point) => placeOnSheet(point, symbol)))];
        const box = boxOf(outline.length > 0 ? outline : [atOf(symbol).point]);
        const reason = strongestReason(markedAreas.filter((area) => polygonTouchesBox(area.corners, box)).map((area) => area.reason));
        if (reason !== undefined) areaMarks.set(identity, reason);
      }
      if (!referenceName.startsWith('#')) {
        const points = pins.length > 0 ? pins.map(({ point }) => point) : [atOf(symbol).point];
        parts.push({ reference: referenceName, points: points.map((point) => [point.x / SCALE, point.y / SCALE]) });
      }
      for (const { pin, point } of pins) {
        if (definition.isPower && pin.isPowerInput) {
          const value = required(property(symbol, 'Value'), 'power value');
          union.union(pointNode(point), definition.isLocalPower ? node('local-power', value) : `global|${value}`);
          nameAt(pointNode(point), 'power', displayedNetName(value), instancePath);
          continue;
        }
        if (pin.hiddenPowerName) {
          union.union(pointNode(point), `global|${pin.hiddenPowerName}`);
          nameAt(pointNode(point), 'hidden-power', displayedNetName(pin.hiddenPowerName), instancePath);
        }
        if (POWER_FLAG.test(libraryName)) powerFlagNodes.add(pointNode(point));
        if (referenceName.startsWith('#')) continue;
        const pinNode = `pin|${referenceName}.${pin.number}`;
        const packagePins = definition.pins.filter((candidate) => !candidate.isPowerInput && candidate.bodyStyle <= 1).map((candidate) => candidate.number);
        pinNodes.add(pinNode);
        union.union(pinNode, pointNode(point));
        if (pin.isPowerInput) powerInputPins.add(`${referenceName}.${pin.number}`);
        if (pin.isPowerOutput) powerOutputPins.add(`${referenceName}.${pin.number}`);
        placedPins.push({ reference: referenceName, pin: `${referenceName}.${pin.number}`, pointNode: pointNode(point), isNoConnect: pin.isNoConnect, isInBom: valueOf(childNamed(symbol, 'in_bom')) !== 'no', packagePins });
      }
    }

    for (const sheet of childrenNamed(root, 'sheet')) {
      const childPath = `${instancePath}/${required(valueOf(childNamed(sheet, 'uuid')), 'sheet uuid')}`;
      for (const pin of childrenNamed(sheet, 'pin')) {
        const { point } = atOf(pin);
        const name = displayedNetName(required(valueOf(pin), 'sheet pin name'));
        union.union(pointNode(point), `${childPath}|hierarchical|${name}`);
        nameAt(pointNode(point), 'sheet-pin', name, instancePath);
      }
      visit(required(property(sheet, 'Sheetfile'), 'sheet file'), childPath);
    }
  };

  const root = rootOf(rootFileName);
  visit(rootFileName, `/${required(valueOf(childNamed(root, 'uuid')), 'root uuid')}`);

  const groups = new Map<string, { pins: string[]; names: NetName[] }>();
  const groupOf = (node: string) => {
    const key = union.find(node);
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { pins: [], names: [] }));
    return group;
  };
  for (const pinNode of pinNodes) groupOf(pinNode).pins.push(pinNode.slice('pin|'.length));
  for (const { node, name } of names) groupOf(node).names.push(name);
  const isPowerName = (name: NetName) => name.kind === 'power' || name.kind === 'hidden-power';
  const symbols = new Map<string, { reference: string; isInBom: boolean; pins: Map<string, PinState>; packagePins: readonly string[] }>();
  for (const placed of placedPins) {
    const group = groupOf(`pin|${placed.pin}`);
    let symbol = symbols.get(placed.reference);
    if (!symbol) symbols.set(placed.reference, (symbol = { reference: placed.reference, isInBom: placed.isInBom, pins: new Map(), packagePins: placed.packagePins }));
    const previous = symbol.pins.get(placed.pin);
    symbol.pins.set(placed.pin, {
      pin: placed.pin,
      isNoConnect: (previous?.isNoConnect ?? false) || placed.isNoConnect || noConnectNodes.has(placed.pointNode),
      isConnected: group.pins.length > 1 || group.names.some(isPowerName),
    });
  }
  const netOfGroup = new Map([...groups.values()].filter((group) => group.pins.length > 0).map((group) => [group, { pins: group.pins.sort(), names: group.names }]));
  return {
    powerInputPins,
    powerOutputPins,
    areaMarks,
    powerFlagNets: [...new Set([...powerFlagNodes].flatMap((node) => netOfGroup.get(groupOf(node)) ?? []))],
    partsOfSheet,
    unannotatedReferences: unannotated.ofSymbol,
    nets: [...netOfGroup.values()],
    symbols: new Map([...symbols].map(([reference, symbol]) => [reference, { reference, isInBom: symbol.isInBom, pins: [...symbol.pins.values()], packagePins: symbol.packagePins }])),
  };
}
