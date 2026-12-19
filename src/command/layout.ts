import { Graphviz } from '@hpcc-js/wasm-graphviz';
import { type Block, type Board, type Level, type Link, type OutsideBox, type SharedSignal, type Signal, type ShownCategory, type Supply, UNGROUPED, inReferenceOrder } from '../language/board.ts';
import { type DetailLine, detailLinesOf } from './detail-lines.ts';
import { blockOriginLine, outsideOriginLine, signalsOrigin, supplyOrigin, wrappedOrigin } from './origins.ts';

export type { DetailLine };

export interface BlockLine {
  readonly text: string;
  readonly kind: 'category' | 'role' | 'status' | 'note' | 'small' | 'origin';
  readonly pictogram?: string;
}

export interface BlockShape {
  readonly border: 'thin' | 'very-thick';
  readonly corners: 'square' | 'rounded';
  readonly hasBar: boolean;
}

export interface PlacedBlock {
  readonly name: string;
  readonly lines: readonly BlockLine[];
  readonly details: readonly DetailLine[];
  readonly originLine?: string;
  readonly category?: ShownCategory;
  readonly shape: BlockShape;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type Kind = 'power' | 'signal';
export type Stroke = 'thick' | 'thin';

const STROKES: Readonly<Record<Kind, Stroke>> = { power: 'thick', signal: 'thin' };

export interface PlacedLink {
  readonly kind: Kind;
  readonly stroke: Stroke;
  readonly isDotted: boolean;
  readonly blocks: readonly [string, string];
  readonly arrowheads: readonly string[];
  readonly points: readonly (readonly [number, number])[];
  readonly text: string;
  readonly label?: readonly [number, number];
  readonly outside?: string;
}

export interface PlacedOutside extends PlacedBlock {
  readonly reference: string;
  readonly direction: OutsideBox['direction'];
}

export interface PlacedSharedSignal {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly lines: readonly { readonly block: string; readonly points: readonly (readonly [number, number])[] }[];
}

export interface RailLine {
  readonly block: string;
  readonly isSource: boolean;
  readonly points: readonly (readonly [number, number])[];
  readonly end?: readonly [number, number];
}

export interface PlacedBranch {
  readonly block: string;
  readonly point: readonly [number, number];
}

export interface PlacedSupply {
  readonly kind: 'power';
  readonly stroke: Stroke;
  readonly branches: readonly PlacedBranch[];
  readonly arrowheads: readonly string[];
  readonly net: string;
  readonly text: string;
  readonly sources: readonly string[];
  readonly receivers: readonly string[];
  readonly x: number;
  readonly y: number;
  readonly lines: readonly RailLine[];
}

export interface PlacedFrame {
  readonly title: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PlacedColumn {
  readonly title: string;
  readonly rows: readonly string[];
  readonly emptyNotice: string;
}

export interface PlacedLevel {
  readonly title: string;
  readonly path: readonly string[];
  readonly purpose: BlockLine;
  readonly width: number;
  readonly height: number;
  readonly blocks: readonly PlacedBlock[];
  readonly outside: readonly PlacedOutside[];
  readonly frame?: PlacedFrame;
  readonly columns: readonly PlacedColumn[];
  readonly links: readonly PlacedLink[];
  readonly sharedSignals: readonly PlacedSharedSignal[];
  readonly supplies: readonly PlacedSupply[];
  readonly exchanges: readonly Exchange[];
  readonly outsideExchanges: readonly OutsideExchange[];
  readonly exchangesNotice?: string;
  readonly withOrigin?: PlacedLevel;
}

export interface Exchange {
  readonly between: string;
  readonly exchanged: string;
  readonly kind: Kind;
  readonly origin: string;
}

export interface OutsideExchange {
  readonly reference: string;
  readonly from: string;
  readonly to: string;
  readonly signal: string;
  readonly direction: OutsideBox['direction'];
  readonly kind: Kind;
  readonly origin: string;
}


const inNaturalOrder = (first: string, second: string) => first.localeCompare(second, 'en', { numeric: true });

const EMPTY_EXCHANGES = 'No exchange at this level';

const exchangesOf = (level: Level): Exchange[] => [
  ...[...level.links]
    .sort((first, second) => inNaturalOrder(first.blocks[0], second.blocks[0]) || inNaturalOrder(first.blocks[1], second.blocks[1]))
    .map((link) => ({ between: link.blocks.join(' — '), exchanged: signalNames(link), kind: 'signal' as const, origin: signalsOrigin })),
  ...[...level.supplies]
    .sort((first, second) => inNaturalOrder(first.net, second.net))
    .map((supply) => ({ between: `${supply.from ?? supply.sources.join(', ')} → ${supply.receivers.join(', ')}`, exchanged: supplyLabel(supply), kind: 'power' as const, origin: supplyOrigin(supply) })),
];

interface GraphvizJson {
  readonly bb: string;
  readonly objects?: readonly { readonly _gvid: number; readonly pos: string; readonly width: string; readonly height: string }[];
  readonly edges?: readonly { readonly tail: number; readonly head: number; readonly pos: string }[];
}

const POINTS_PER_INCH = 72;
const MINIMUM_HEIGHT = 76;
const NAME_HEIGHT = 34;
const LINE_HEIGHT = 14;
const NOTE_WIDTH = 34;
const POINT_HEIGHT = 44;

function wrapped(text: string): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last === undefined || last.length + word.length >= NOTE_WIDTH) lines.push(word);
    else lines[lines.length - 1] = `${last} ${word}`;
  }
  return lines;
}

const noteLines = (note: string) => `📝 ${note.trim()}`.split('\n').flatMap(wrapped).map((text): BlockLine => ({ text, kind: 'note' }));

const PLAIN_SHAPE: BlockShape = { border: 'thin', corners: 'square', hasBar: false };

const CATEGORIES: Readonly<Record<string, { readonly word: string; readonly pictogram: string; readonly shape: BlockShape }>> = {
  power: { word: 'Power supply', pictogram: 'bolt', shape: { ...PLAIN_SHAPE, hasBar: true } },
  signal: { word: 'Signal processing', pictogram: 'wave', shape: PLAIN_SHAPE },
  drive: { word: 'Power stage', pictogram: 'triangle', shape: { ...PLAIN_SHAPE, border: 'very-thick' } },
  interface: { word: 'Interface', pictogram: 'plug', shape: { ...PLAIN_SHAPE, corners: 'rounded' } },
};

const categoryLines = (block: Block): BlockLine[] => {
  const shown = block.shownCategory === undefined ? undefined : CATEGORIES[block.shownCategory.name];
  return shown === undefined ? [] : [{ text: shown.word, kind: 'category', pictogram: shown.pictogram }];
};

const shapeOf = (block: Block): BlockShape => (block.shownCategory === undefined ? undefined : CATEGORIES[block.shownCategory.name]?.shape) ?? PLAIN_SHAPE;

const ROLE_IN_BOX = 80;

function roleLines(block: Block): BlockLine[] {
  if (block.role === undefined) return block.name === UNGROUPED ? [] : [{ text: 'ℹ️ Role not written', kind: 'status' }];
  const role = block.role.length > ROLE_IN_BOX ? `${block.role.slice(0, ROLE_IN_BOX).trimEnd()}…` : block.role;
  return [
    ...wrapped(role).map((text): BlockLine => ({ text, kind: 'role' })),
    ...(block.isRoleToReread ? [{ text: '🔁 To re-read', kind: 'status' } as const] : []),
  ];
}

function sharedFileLines({ sharedFile }: Block): BlockLine[] {
  if (!sharedFile) return [];
  return [`♻️ Shared file ${sharedFile.name}`, ...wrapped(`also used by ${sharedFile.otherBlocks.join(', ')}`)].map((text) => ({ text, kind: 'status' }));
}

const originLines = (originLine: string | undefined): BlockLine[] => (originLine === undefined ? [] : wrappedOrigin(originLine).map((text): BlockLine => ({ text, kind: 'origin' })));

function blockLines(block: Block, originLine?: string): BlockLine[] {
  const statuses: string[] = [];
  if (block.powerOnly.length > 0) statuses.push(`Power only (${block.powerOnly.length})`);
  if (block.isProposed) statuses.push('Proposed');
  if (block.isChangedInSchematic) statuses.push('✏️ Changed in the schematic');
  const newCount = block.components.filter((component) => component.isNew).length;
  if (newCount > 0) statuses.push(`🆕 ${newCount} New`);
  const information = block.flags.filter((flag) => flag.isInformation).length;
  const warnings = block.flags.length - information;
  if (warnings > 0) statuses.push(`⚠️ ${warnings} warning${warnings === 1 ? '' : 's'}`);
  if (information > 0) statuses.push(`ℹ️ ${information} information`);
  return [...categoryLines(block), ...roleLines(block), ...(block.smallLine ? [{ text: block.smallLine, kind: 'small' } as const] : []), ...statuses.map((text): BlockLine => ({ text, kind: 'status' })), ...sharedFileLines(block), ...block.notes.flatMap(noteLines), ...originLines(originLine)];
}

const widthOf = (name: string, lines: readonly BlockLine[]) => Math.max(170, name.length * 8 + 40, ...lines.map((line) => line.text.length * 6.5 + 20));
const heightOf = (lines: readonly BlockLine[]) => Math.max(MINIMUM_HEIGHT, NAME_HEIGHT + lines.length * LINE_HEIGHT);
const blockWidth = (block: Block, originLine?: string) => widthOf(block.name, blockLines(block, originLine));
const blockHeight = (block: Block, originLine?: string) => heightOf(blockLines(block, originLine));

function signalNames(link: Pick<Link, 'signals' | 'unnamedSignals'>): string {
  const names = link.signals.slice(0, 3).join(', ');
  const more = link.signals.length > 3 ? ` +${link.signals.length - 3}` : '';
  const unnamed = link.unnamedSignals > 0 ? `${names ? ' · ' : ''}${link.unnamedSignals} unnamed` : '';
  return `${names}${more}${unnamed}`;
}

const linkLabel = (link: Pick<Link, 'signals' | 'unnamedSignals'>, kind: Kind = 'signal', direction?: OutsideBox['direction']) => `${signalNames(link)} · ${kind}${direction === undefined ? '' : ` · ${direction}`}`;

const isUnnamedOnly = ({ signals, unnamedSignals }: Pick<Link, 'signals' | 'unnamedSignals'>) => signals.length === 0 && unnamedSignals > 0;

const sharedSignalLabel = ({ signal }: SharedSignal) => signal.name ?? 'Unnamed signal';
const sharedSignalWidth = (shared: SharedSignal) => sharedSignalLabel(shared).length * 6.5 + 20;

const supplyLabel = (supply: Supply) => `${supply.net} · power${supply.isDeclared ? ' · Declared' : ''}${supply.from === undefined ? '' : ` · from ${supply.from}`}`;

const levelsOf = (level: Level): Level[] => [level, ...level.blocks.flatMap((block) => (block.inside ? levelsOf(block.inside) : []))];

interface RootOutside {
  readonly box: OutsideBox;
  readonly name: string;
  readonly lines: readonly BlockLine[];
  readonly isAbove: boolean;
}

const sourceNames = (supplies: readonly Supply[]) => new Set(supplies.flatMap((supply) => supply.sources));

const isPowerEntry = (board: Board, box: OutsideBox) => box.direction !== 'out' && box.holder !== undefined && sourceNames(board.root.supplies).has(box.holder);

const sizeOf = (name: string, lines: readonly BlockLine[]) => `width=${widthOf(name, lines) / POINTS_PER_INCH}, height=${heightOf(lines) / POINTS_PER_INCH}`;

function dotOf(level: Level, outsides: readonly RootOutside[] = [], showsOrigin = false): string {
  const originOf = (block: Block) => (showsOrigin ? blockOriginLine(block, level) : undefined);
  const index = new Map(level.blocks.map((block, position) => [block.name, position]));
  const nodes = level.blocks.map(
    (block, position) => `  b${position} [width=${blockWidth(block, originOf(block)) / POINTS_PER_INCH}, height=${blockHeight(block, originOf(block)) / POINTS_PER_INCH}];`,
  );
  const edges = level.links.map((link) => `  b${index.get(link.blocks[0])} -- b${index.get(link.blocks[1])} [label=${JSON.stringify(linkLabel(link))}];`);
  const points = level.sharedSignals.map(
    (shared, position) => `  s${position} [width=${sharedSignalWidth(shared) / POINTS_PER_INCH}, height=${POINT_HEIGHT / POINTS_PER_INCH}];`,
  );
  const pointEdges = level.sharedSignals.flatMap((shared, position) =>
    shared.blocks.map((block, order) => (order % 2 === 0 ? `  b${index.get(block)} -- s${position} [headclip=false];` : `  s${position} -- b${index.get(block)} [tailclip=false];`)),
  );
  const rails = level.supplies.map((supply, position) => `  r${position} [width=${(supplyLabel(supply).length * 6.5 + 20) / POINTS_PER_INCH}, height=${POINT_HEIGHT / POINTS_PER_INCH}];`);
  const railEdges = level.supplies.flatMap((supply, position) => [
    ...supply.sources.map((source) => `  b${index.get(source)} -- r${position} [headclip=false];`),
    ...supply.receivers.map((receiver) => `  r${position} -- b${index.get(receiver)} [tailclip=false, dir=forward];`),
  ]);
  const outsideNodes = outsides.map(({ name, lines }, position) => `  o${position} [${sizeOf(name, lines)}];`);
  const outsideEdges = outsides.map(({ box, isAbove }, position) => `  o${position} -- b${index.get(box.holder ?? '')} [label=${JSON.stringify(linkLabel(box, isAbove ? 'power' : 'signal', box.direction))}];`);
  const sources = sourceNames(level.supplies);
  const named = (isSource: boolean) => level.blocks.flatMap((block, position) => (sources.has(block.name) === isSource ? [`b${position}`] : []));
  const [topRow, otherRow] = sources.size === 0 ? [[], named(false)] : [named(true), named(false)];
  const row = (kind: string, ids: readonly string[]) => (ids.length === 0 ? [] : [`  { rank=${kind}; ${ids.join('; ')} }`]);
  const above = outsides.flatMap(({ isAbove }, position) => (isAbove ? [`o${position}`] : []));
  const below = outsides.flatMap(({ isAbove }, position) => (isAbove ? [] : [`o${position}`]));
  const separation = topRow.length > 0 && otherRow.length > 0 ? [`  ${topRow[0]} -- ${otherRow[0]} [style=invis];`] : [];
  return ['graph {', '  graph [rankdir=TB, nodesep=0.7, ranksep=1.25];', '  node [shape=box, fixedsize=true, label=""];',
    '  edge [fontsize=11, fontname="sans-serif"];', ...nodes, ...points, ...rails, ...outsideNodes, ...edges, ...pointEdges, ...railEdges, ...outsideEdges, ...separation,
    ...row('same', topRow), ...row('same', otherRow), ...row('min', above), ...row('max', below), '}'].join('\n');
}

const pair = (text: string): [number, number] => {
  const [x, y] = text.split(',').map(Number);
  return [x!, y!];
};

type Point = readonly [number, number];

function middleOf(points: readonly Point[]): Point | undefined {
  const segments = Math.floor((points.length - 1) / 3);
  if (segments < 1) return points[0];
  const start = 3 * Math.floor((segments - 1) / 2);
  if (segments % 2 === 0) return points[3 * (segments / 2)];
  const [p0, p1, p2, p3] = [points[start]!, points[start + 1]!, points[start + 2]!, points[start + 3]!];
  return [(p0[0] + 3 * p1[0] + 3 * p2[0] + p3[0]) / 8, (p0[1] + 3 * p1[1] + 3 * p2[1] + p3[1]) / 8];
}

const BRANCH_DOT_AT = 0.45;

function along(points: readonly Point[]): [number, number] {
  const [p0, p1, p2, p3] = [points[0]!, points[1] ?? points[0]!, points[2] ?? points[0]!, points[3] ?? points[0]!];
  const t = BRANCH_DOT_AT;
  const mix = (axis: 0 | 1) => (1 - t) ** 3 * p0[axis] + 3 * (1 - t) ** 2 * t * p1[axis] + 3 * (1 - t) * t ** 2 * p2[axis] + t ** 3 * p3[axis];
  return [mix(0), mix(1)];
}

const FRAME_SIDE = 24;
const FRAME_TOP = 40;
const FRAME_BOTTOM = 24;

function place(graphviz: Graphviz, level: Level, purpose: BlockLine, board: Board | undefined, showsOrigin: boolean): PlacedLevel {
  const outsides = board === undefined ? [] : board.outsideBoxes.map((box): RootOutside => ({ box, name: outsideName(box), lines: outsideLines(box, showsOrigin), isAbove: isPowerEntry(board, box) }));
  const json = JSON.parse(graphviz.layout(dotOf(level, outsides, showsOrigin), 'json', 'dot')) as GraphvizJson;
  const [, , drawnWidth, drawnHeight] = json.bb.split(',').map(Number) as [number, number, number, number];
  const framed = board !== undefined;
  const [left, above, below] = framed ? [FRAME_SIDE, FRAME_TOP, FRAME_BOTTOM] : [0, 0, 0];
  const width = drawnWidth + 2 * left;
  const height = drawnHeight + above + below;
  const flip = ([x, y]: [number, number]): [number, number] => [x + left, drawnHeight - y + above];
  const nodes = (json.objects ?? []).filter((object) => object.pos !== undefined);
  const blocks = nodes.slice(0, level.blocks.length).map((object, position): PlacedBlock => {
    const [x, y] = flip(pair(object.pos));
    const block = level.blocks[position]!;
    const originLine = blockOriginLine(block, level);
    return { name: block.name, lines: blockLines(block, showsOrigin ? originLine : undefined), details: detailLinesOf(block), originLine, ...(block.shownCategory === undefined ? {} : { category: block.shownCategory }), shape: shapeOf(block), x, y, width: Number(object.width) * POINTS_PER_INCH, height: Number(object.height) * POINTS_PER_INCH };
  });
  const edges = json.edges ?? [];
  const links = edges.slice(0, level.links.length).map(
    (edge, position): PlacedLink => {
      const points = edge.pos.split(' ').map((point) => flip(pair(point)));
      const label = middleOf(points);
      return { kind: 'signal', stroke: STROKES.signal, isDotted: isUnnamedOnly(level.links[position]!), blocks: level.links[position]!.blocks, arrowheads: level.links[position]!.arrowheads, text: linkLabel(level.links[position]!), points, ...(label ? { label } : {}) };
    },
  );
  const pointEdges = edges.slice(level.links.length);
  const sharedSignals = level.sharedSignals.map((shared, position): PlacedSharedSignal => {
    const [x, y] = flip(pair(nodes[level.blocks.length + position]!.pos));
    const lines = shared.blocks.map((block) => ({ block, points: pointEdges.shift()!.pos.split(' ').map((point) => flip(pair(point))) }));
    return { text: sharedSignalLabel(shared), x, y, lines };
  });
  const railLine = (block: string, isSource: boolean): RailLine => {
    const parts = pointEdges.shift()!.pos.split(' ');
    const end = parts[0]?.startsWith('e,') ? flip(pair(parts.shift()!.slice(2))) : undefined;
    return { block, isSource, points: parts.map((point) => flip(pair(point))), ...(end ? { end } : {}) };
  };
  const supplies = level.supplies.map((supply, position): PlacedSupply => {
    const [x, y] = flip(pair(nodes[level.blocks.length + level.sharedSignals.length + position]!.pos));
    const entering: RailLine[] = supply.from === undefined ? [] : [{ block: supply.from, isSource: true, points: [[x, 0], [x, 0], [x, y], [x, y]] }];
    const lines = [...entering, ...supply.sources.map((source) => railLine(source, true)), ...supply.receivers.map((receiver) => railLine(receiver, false))];
    const branches = lines.filter((line) => !line.isSource).map((line): PlacedBranch => ({ block: line.block, point: along(line.points) }));
    const arrowheads = lines.filter((line) => !line.isSource).map((line) => line.block);
    return { kind: 'power', stroke: STROKES.power, branches, arrowheads, net: supply.net, text: supplyLabel(supply), sources: supply.sources, receivers: supply.receivers, x, y, lines };
  });
  const exchanges = exchangesOf(level);
  const objectAt = (position: number) => nodes[position]!;
  const outsideStart = level.blocks.length + level.sharedSignals.length + level.supplies.length;
  const placedOutside = outsides.map(({ box, name, lines }, position): PlacedOutside => {
    const object = objectAt(outsideStart + position);
    const [x, y] = flip(pair(object.pos));
    return { name, lines, details: [], originLine: outsideOriginLine(box), shape: PLAIN_SHAPE, x, y, width: Number(object.width) * POINTS_PER_INCH, height: Number(object.height) * POINTS_PER_INCH, reference: box.reference, direction: box.direction };
  });
  const outsideLinks = outsides.map(({ box, name }, position): PlacedLink => {
    const points = pointEdges.shift()!.pos.split(' ').map((point) => flip(pair(point)));
    const label = middleOf(points);
    const kind: Kind = board !== undefined && isPowerEntry(board, box) ? 'power' : 'signal';
    const toward = box.direction === 'both' ? [name, box.holder!] : box.direction === 'in' ? [box.holder!] : [name];
    return { kind, stroke: STROKES[kind], isDotted: isUnnamedOnly(box), blocks: [name, box.holder!], arrowheads: toward, points, text: linkLabel(box, kind, box.direction), outside: box.reference, ...(label ? { label } : {}) };
  });
  const frame = framed ? frameOf(board.root.title, blocks, supplies, left, above, below, width, height) : undefined;
  return { title: level.title, path: level.path, purpose, outside: placedOutside, ...(frame ? { frame } : {}), columns: [], width, height, blocks, links: [...links, ...outsideLinks], sharedSignals, supplies, exchanges, outsideExchanges: [], ...(exchanges.length === 0 ? { exchangesNotice: EMPTY_EXCHANGES } : {}) };
}

function frameOf(title: string, blocks: readonly PlacedBlock[], supplies: readonly PlacedSupply[], side: number, above: number, below: number, width: number, height: number): PlacedFrame {
  const boxes = [...blocks, ...supplies.map((supply) => ({ x: supply.x, y: supply.y, width: (supply.text.length * 6.5 + 20), height: POINT_HEIGHT }))];
  const edges = {
    left: Math.min(...boxes.map((box) => box.x - box.width / 2)) - side,
    right: Math.max(...boxes.map((box) => box.x + box.width / 2)) + side,
    top: Math.min(...boxes.map((box) => box.y - box.height / 2)) - above,
    bottom: Math.max(...boxes.map((box) => box.y + box.height / 2)) + below,
  };
  const [x0, x1, y0, y1] = [Math.max(0, edges.left), Math.min(width, edges.right), Math.max(0, edges.top), Math.min(height, edges.bottom)];
  return { title, x: (x0 + x1) / 2, y: (y0 + y1) / 2, width: x1 - x0, height: y1 - y0 };
}

const BOARD_LEVEL_TITLE = 'The board and its outside';
const OUTSIDE_TAG = '┄ Outside the board';

const outsideName = ({ name, reference, value }: OutsideBox) => name ?? (value === '' ? reference : `${reference} · ${value}`);
const outsideLines = (box: OutsideBox, showsOrigin: boolean): BlockLine[] => [{ text: `On connector ${box.reference}`, kind: 'role' }, { text: OUTSIDE_TAG, kind: 'small' }, ...originLines(showsOrigin ? outsideOriginLine(box) : undefined)];

const WRITE_A_CONNECTOR = 'Nothing written yet: add the line `connector <reference> in`, `connector <reference> out` or `connector <reference> both` under the block that holds the connector';
const NO_POWER_OUTPUT = 'No rail made by a power output pin was found in the schematic';

const signalKey = (signal: Signal) => signal.name ?? `pins ${[...signal.pins].sort().join(' ')}`;
const carriedKey = (box: OutsideBox) => `${box.name ?? ''}\n${box.selection.map(signalKey).sort().join('\n')}`;

function outsideRows(boxes: readonly OutsideBox[]): string[] {
  const groups = new Map<string, OutsideBox[]>();
  for (const box of boxes) groups.set(carriedKey(box), [...(groups.get(carriedKey(box)) ?? []), box]);
  return [...groups.values()].map((group) => {
    const [first] = group;
    const references = group.map(({ reference }) => reference).sort(inReferenceOrder).join(', ');
    const name = group.length === 1 || first!.name !== undefined ? `${outsideName(first!)} — ` : '';
    return `${name}${signalNames(first!)} (${references})`;
  });
}

const railRow = (supply: Supply) => `${supply.net} — ${supply.sources.length > 0 ? supply.sources.join(', ') : supply.from}`;

function columnsOf(board: Board): PlacedColumn[] {
  const entryHolders = new Set(board.outsideBoxes.filter((box) => box.direction !== 'out' && box.holder !== undefined).map((box) => box.holder));
  const declared = board.root.supplies.filter((supply) => supply.isDeclared);
  const entering = declared.filter((supply) => supply.sources.some((source) => entryHolders.has(source)));
  const made = board.root.supplies.filter((supply) => !entering.includes(supply));
  return [
    { title: 'What comes in', rows: [...outsideRows(board.outsideBoxes.filter((box) => box.direction !== 'out')), ...entering.map(railRow)], emptyNotice: WRITE_A_CONNECTOR },
    { title: 'What it makes', rows: made.map(railRow), emptyNotice: NO_POWER_OUTPUT },
    { title: 'What goes out', rows: outsideRows(board.outsideBoxes.filter((box) => box.direction !== 'in')), emptyNotice: WRITE_A_CONNECTOR },
  ];
}

function placeBoard(graphviz: Graphviz, board: Board, purpose: BlockLine, showsOrigin: boolean): PlacedLevel {
  const title = board.root.title;
  const count = board.componentCount;
  const boardLines: BlockLine[] = [...wrapped(purpose.text).map((text): BlockLine => ({ text, kind: purpose.kind })), { text: `${count} component${count === 1 ? '' : 's'}`, kind: 'small' }];
  const outsides = board.outsideBoxes.map((box) => ({ box, name: outsideName(box), lines: outsideLines(box, showsOrigin) }));
  const size = sizeOf;
  const kindOf = (box: OutsideBox): Kind => (isPowerEntry(board, box) ? 'power' : 'signal');
  const edges = outsides.map(({ box }, index) => (box.direction === 'out' ? `  b -- o${index}` : `  o${index} -- b`) + ` [label=${JSON.stringify(linkLabel(box, kindOf(box), box.direction))}];`);
  const dot = ['graph {', '  graph [rankdir=LR, nodesep=0.5, ranksep=0.9];', '  node [shape=box, fixedsize=true, label=""];', '  edge [fontsize=11, fontname="sans-serif"];',
    `  b [${size(title, boardLines)}];`, ...outsides.map(({ name, lines }, index) => `  o${index} [${size(name, lines)}];`), ...edges, '}'].join('\n');
  const json = JSON.parse(graphviz.layout(dot, 'json', 'dot')) as GraphvizJson;
  const [, , width, height] = json.bb.split(',').map(Number) as [number, number, number, number];
  const flip = ([x, y]: [number, number]): [number, number] => [x, height - y];
  const objects = json.objects ?? [];
  const placed = (index: number, name: string, lines: readonly BlockLine[], originLine?: string): PlacedBlock => {
    const object = objects[index]!;
    const [x, y] = flip(pair(object.pos));
    return { name, lines, details: [], ...(originLine === undefined ? {} : { originLine }), shape: PLAIN_SHAPE, x, y, width: Number(object.width) * POINTS_PER_INCH, height: Number(object.height) * POINTS_PER_INCH };
  };
  const links = (json.edges ?? []).map((edge, index): PlacedLink => {
    const { box, name } = outsides[index]!;
    const points = edge.pos.split(' ').map((point) => flip(pair(point)));
    const label = middleOf(points);
    const toward = box.direction === 'both' ? [title, name] : box.direction === 'in' ? [title] : [name];
    const kind = kindOf(box);
    return { kind, stroke: STROKES[kind], isDotted: isUnnamedOnly(box), blocks: box.direction === 'out' ? [title, name] : [name, title], arrowheads: toward, points, text: linkLabel(box, kind, box.direction), outside: box.reference, ...(label ? { label } : {}) };
  });
  return {
    title: BOARD_LEVEL_TITLE,
    path: [],
    purpose,
    width,
    height,
    blocks: [placed(0, title, boardLines)],
    columns: columnsOf(board),
    outside: outsides.map(({ box, name, lines }, index): PlacedOutside => ({ ...placed(index + 1, name, lines, outsideOriginLine(box)), reference: box.reference, direction: box.direction })),
    links,
    sharedSignals: [],
    supplies: [],
    exchanges: [],
    outsideExchanges: outsides.map(({ box, name }): OutsideExchange => ({ reference: box.reference, from: box.direction === 'out' ? title : name, to: box.direction === 'out' ? name : title, signal: signalNames(box), direction: box.direction, kind: kindOf(box), origin: outsideOriginLine(box) })),
  };
}

export async function placeLevels(board: Board): Promise<PlacedLevel[]> {
  const graphviz = await Graphviz.load();
  const purpose: BlockLine = board.purpose === undefined ? { text: 'ℹ️ Purpose not written: add the line `purpose <sentence>` to the blocks text', kind: 'status' } : { text: board.purpose, kind: 'role' };
  const both = (without: PlacedLevel, withOrigin: PlacedLevel): PlacedLevel => ({ ...without, withOrigin });
  return [
    both(placeBoard(graphviz, board, purpose, false), placeBoard(graphviz, board, purpose, true)),
    ...levelsOf(board.root).map((level) => {
      const framed = level === board.root ? board : undefined;
      return both(place(graphviz, level, purpose, framed, false), place(graphviz, level, purpose, framed, true));
    }),
  ];
}
