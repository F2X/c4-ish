import { Graphviz } from '@hpcc-js/wasm-graphviz';
import { type Block, type Board, type Level, type Link, type OutsideBox, type SharedSignal, type Signal, type ShownCategory, type Supply, inReferenceOrder, pinGroupOf } from '../language/board.ts';
import { type Explanation, type RolePart, TO_PLACE } from '../language/blocks-text.ts';
import { type DetailLine, type DetailSegment, detailLinesOf, ROLE_IN_BOX } from './detail-lines.ts';
import { ASSUMPTION, blockOriginLine, holdsAssumption, outsideOriginLine, showsAssumption, signalsOrigin, supplyOrigin, wrappedOrigin } from './origins.ts';

export type { DetailLine };

export interface BlockLine {
  readonly text: string;
  readonly kind: 'category' | 'role' | 'status' | 'note' | 'small' | 'technology' | 'port' | 'origin' | 'assumption';
  readonly pictogram?: string;
  readonly isInHeader?: true;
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

export interface ShownSignal {
  readonly name: string;
  readonly pins: readonly string[];
}

export interface SignalLabel {
  readonly signals: readonly ShownSignal[];
  readonly foldedCount: number;
}

export interface PlacedLink {
  readonly kind: Kind;
  readonly stroke: Stroke;
  readonly isDotted: boolean;
  readonly isDashed: boolean;
  readonly blocks: readonly [string, string];
  readonly arrowheads: readonly string[];
  readonly points: readonly (readonly [number, number])[];
  readonly text: string;
  readonly lines: readonly string[];
  readonly kindLine: string;
  readonly signalLabel: SignalLabel;
  readonly label?: readonly [number, number];
  readonly labelBox?: PlacedArea;
  readonly outside?: string;
}

export interface PlacedArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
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
  readonly bus?: { readonly y: number; readonly left: number; readonly right: number };
  readonly hasPoint: boolean;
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
  readonly sentences: readonly string[];
  readonly segments: readonly DetailSegment[];
  readonly emptyNotice: string;
}

export interface PlacedPurpose extends BlockLine {
  readonly segments?: readonly DetailSegment[];
}

export interface PlacedLevel {
  readonly title: string;
  readonly path: readonly string[];
  readonly purpose: PlacedPurpose;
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
  readonly exchangeSubjects: readonly ExchangeSubject[];
  readonly exchangesNotice?: string;
  readonly fileList: readonly ListRow[];
  readonly legend: readonly string[];
  readonly exchangesCaption: string;
  readonly withOrigin?: PlacedLevel;
}

const legendOf = (blocks: readonly PlacedBlock[], outside: readonly unknown[], links: readonly PlacedLink[], supplies: readonly PlacedSupply[]): string[] => [
  ...new Set(blocks.flatMap((block) => (block.category === undefined ? [] : [block.category.name]))),
  ...(blocks.some((block) => block.lines.some((line) => line.kind === 'port')) ? ['port'] : []),
  ...(outside.length > 0 ? ['outside'] : []),
  ...new Set([...links.map((link) => link.kind), ...(supplies.length > 0 ? ['power'] : [])].map((kind) => `stroke-${kind}`)),
  ...(links.some((link) => link.isDashed) ? ['feedback'] : []),
];

const withAssumptionEntry = (level: PlacedLevel): PlacedLevel => (showsAssumption(level) ? { ...level, legend: [...level.legend, 'assumption'] } : level);

export interface Exchange {
  readonly between: string;
  readonly exchanged: string;
  readonly kind: Kind;
  readonly origin: string;
}

export type ExchangeSubject = SignalLabel | { readonly net: string };

export type ListRow = Pick<Exchange, 'between' | 'exchanged'> & { readonly kind: string };



const inNaturalOrder = (first: string, second: string) => first.localeCompare(second, 'en', { numeric: true });

const EMPTY_EXCHANGES = 'No exchange at this level';

const inBlockOrder = (links: readonly Link[]) => [...links].sort((first, second) => inNaturalOrder(first.blocks[0], second.blocks[0]) || inNaturalOrder(first.blocks[1], second.blocks[1]));

function exchangesOf(level: Level): { readonly row: Exchange; readonly subject: ExchangeSubject }[] {
  const links = inBlockOrder(level.links);
  const supplies = [...level.supplies].sort((first, second) => inNaturalOrder(first.net, second.net));
  return [
    ...links.map((link) => ({ row: { between: link.blocks.join(' — '), exchanged: signalNames(link), kind: 'signal' as const, origin: signalsOrigin }, subject: signalLabelOf(link) })),
    ...supplies.map((supply) => ({ row: { between: `${supply.from ?? supply.sources.join(', ')} → ${supply.receivers.join(', ')}`, exchanged: supplyLabel(supply, true), kind: 'power' as const, origin: supplyOrigin(supply) }, subject: { net: supply.net } })),
  ];
}

interface GraphvizJson {
  readonly bb: string;
  readonly objects?: readonly { readonly _gvid: number; readonly name: string; readonly pos: string; readonly width: string; readonly height: string }[];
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
  if (shown === undefined) return [];
  return [{ text: shown.word, kind: 'category', pictogram: shown.pictogram }, ...(block.shownCategory!.isAssumed ? [{ ...assumptionLine, isInHeader: true } as const] : [])];
};

const shapeOf = (block: Block): BlockShape => (block.shownCategory === undefined ? undefined : CATEGORIES[block.shownCategory.name]?.shape) ?? PLAIN_SHAPE;


const assumptionLine: BlockLine = { text: ASSUMPTION, kind: 'assumption' };
const assumptionInsideLine: BlockLine = { text: `${ASSUMPTION} inside`, kind: 'status' };

const textRoleLines = (text: string): BlockLine[] => wrapped(text).map((line) => ({ text: line, kind: 'role' }));

function markedRoleLines(parts: readonly RolePart[]): BlockLine[] {
  const lines: BlockLine[] = [];
  let pending: string[] = [];
  for (const { text, isAssumed } of parts) {
    pending.push(text);
    if (!isAssumed) continue;
    lines.push(...textRoleLines(pending.join(' ')), assumptionLine);
    pending = [];
  }
  return pending.length === 0 ? lines : [...lines, ...textRoleLines(pending.join(' '))];
}

function roleLines(block: Block): BlockLine[] {
  if (block.role === undefined) return block.name === TO_PLACE ? [] : [{ text: 'ℹ️ Role not written', kind: 'status' }];
  const isCut = block.role.length > ROLE_IN_BOX;
  const cutLines = () => [...textRoleLines(`${block.role!.slice(0, ROLE_IN_BOX).trimEnd()}…`), ...(holdsAssumption(block) ? [assumptionLine] : [])];
  return [
    ...(isCut ? cutLines() : markedRoleLines(block.roleParts ?? [])),
    ...(block.isRoleToReread ? [{ text: '🔁 To re-read', kind: 'status' } as const] : []),
  ];
}

function sharedFileLines({ sharedFile }: Block): BlockLine[] {
  if (!sharedFile) return [];
  return [{ text: `♻️ Shared file, also used by ${sharedFile.otherBlocks.join(', ')}`, kind: 'status' }];
}

const originLines = (originLine: string | undefined): BlockLine[] => (originLine === undefined ? [] : wrappedOrigin(originLine).map((text): BlockLine => ({ text, kind: 'origin' })));

type PortedBlock = Block & { readonly ports?: readonly OutsideBox[]; readonly hasAssumptionInside?: boolean };

const portLines = (block: PortedBlock): BlockLine[] => (block.ports ?? []).map((box) => ({ text: `${box.reference} · ${box.direction}`, kind: 'port', pictogram: 'plug' }));

function withPorts(level: Level, board: Board | undefined): Level {
  if (board === undefined) return level;
  return {
    ...level,
    blocks: level.blocks.map((block): PortedBlock => {
      const ports = board.outsideBoxes.filter((box) => box.holder === block.name);
      return ports.length === 0 ? block : { ...block, ports };
    }),
  };
}

const withAssumptionsInside = (level: Level, names: ReadonlySet<string>): Level => ({
  ...level,
  blocks: level.blocks.map((block): PortedBlock => (names.has(block.name) ? { ...block, hasAssumptionInside: true } : block)),
});

function blockLines(block: PortedBlock, originLine?: string): BlockLine[] {
  const statuses: string[] = [];
  if (block.powerOnly.length > 0) statuses.push(`Power only (${block.powerOnly.length})`);
  if (block.isProposed) statuses.push('Proposed');
  if (block.changedIn) statuses.push(`✏️ Changed in the ${block.changedIn}`);
  if (block.renumberedIn) statuses.push(`Renumbered in the ${block.renumberedIn}`);
  const newCount = block.components.filter((component) => component.isNew).length;
  if (newCount > 0) statuses.push(`🆕 ${newCount} New`);
  const information = block.flags.filter((flag) => flag.isInformation).length;
  const warnings = block.flags.length - information;
  if (warnings > 0) statuses.push(`⚠️ ${warnings} warning${warnings === 1 ? '' : 's'}`);
  if (information > 0) statuses.push(`ℹ️ ${information} information`);
  return [...categoryLines(block), ...roleLines(block), ...(block.smallLine ? [{ text: block.smallLine, kind: 'technology' } as const] : []), ...portLines(block), ...statuses.map((text): BlockLine => ({ text, kind: 'status' })), ...(block.hasAssumptionInside ? [assumptionInsideLine] : []), ...sharedFileLines(block), ...block.notes.flatMap(noteLines), ...originLines(originLine)];
}

const widthOf = (name: string, lines: readonly BlockLine[]) => Math.max(170, name.length * 8 + 40, ...lines.map((line) => line.text.length * 6.5 + 20));
const heightOf = (lines: readonly BlockLine[]) => Math.max(MINIMUM_HEIGHT, NAME_HEIGHT + lines.length * LINE_HEIGHT);
const blockWidth = (block: Block, originLine?: string) => widthOf(block.name, blockLines(block, originLine));
const blockHeight = (block: Block, originLine?: string) => heightOf(blockLines(block, originLine));

type Carried = Pick<Link, 'signals' | 'unnamedSignals' | 'selection'>;

const SIGNALS_IN_A_LABEL = 3;

function carriedSignals(link: Carried): ShownSignal[] {
  const named = link.signals.map((name): ShownSignal => {
    const signal = link.selection.find((candidate) => candidate.name === name);
    return { name: signal?.feedbackName ?? name, pins: signal?.pins ?? [] };
  });
  const unnamed = link.selection.filter((signal) => signal.name === undefined).map((signal): ShownSignal => ({ name: pinGroupOf(signal), pins: signal.pins }));
  return [...named, ...unnamed];
}

function signalLabelOf(link: Carried): SignalLabel {
  const signals = carriedSignals(link);
  return { signals: signals.slice(0, SIGNALS_IN_A_LABEL), foldedCount: Math.max(0, signals.length - SIGNALS_IN_A_LABEL) };
}

function signalNameParts(link: Carried): string[] {
  const { signals, foldedCount } = signalLabelOf(link);
  const shown = signals.map(({ name }, position) => (position < signals.length - 1 ? `${name},` : name));
  return foldedCount > 0 ? [...shown, `+${foldedCount}`] : shown;
}

const signalNames = (link: Carried): string => signalNameParts(link).join(' ');

interface ShownDirection {
  readonly direction?: OutsideBox['direction'];
  readonly isDirectionAssumed?: boolean;
}

const kindLineOf = (kind: Kind, { direction, isDirectionAssumed }: ShownDirection) => [kind, ...(direction === undefined ? [] : [direction]), ...(isDirectionAssumed ? [ASSUMPTION] : [])].join(' · ');

const linkLabel = (link: Carried & ShownDirection, kind: Kind = 'signal') => `${signalNames(link)} · ${kindLineOf(kind, link)}`;

const listRow = (blocks: readonly string[], link: Carried & ShownDirection, kind: Kind = 'signal'): ListRow => ({ between: blocks.join(' — '), exchanged: carriedSignals(link).map(({ name }) => name).join(', '), kind: kindLineOf(kind, link) });

const LABEL_CHARACTER_WIDTH = 6.5;

function wrapLabel(parts: readonly string[], width: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const part of parts) {
    const candidate = current === '' ? part : `${current} ${part}`;
    if (current !== '' && candidate.length * LABEL_CHARACTER_WIDTH > width) {
      lines.push(current);
      current = part.replace(/^· /, '');
    } else {
      current = candidate;
    }
  }
  return current === '' ? lines : [...lines, current];
}

const lengthOf = (points: readonly Point[]) => {
  const [first, last] = [points[0]!, points.at(-1)!];
  return Math.hypot(last[0] - first[0], last[1] - first[1]);
};

const isUnnamedOnly = ({ signals, unnamedSignals }: Pick<Link, 'signals' | 'unnamedSignals'>) => signals.length === 0 && unnamedSignals > 0;

const isFeedbackOnly = ({ selection }: Pick<Link, 'selection'>) => selection.length > 0 && selection.every((signal) => signal.feedbackName !== undefined);

const strokeOf = (link: Carried, kind: Kind): Pick<PlacedLink, 'kind' | 'stroke' | 'isDotted' | 'isDashed'> => ({ kind, stroke: STROKES[kind], isDotted: isUnnamedOnly(link), isDashed: kind === 'signal' && isFeedbackOnly(link) });

const sharedSignalLabel = ({ signal }: SharedSignal) => signal.feedbackName ?? signal.name ?? 'Unnamed signal';
const sharedSignalWidth = (shared: SharedSignal) => sharedSignalLabel(shared).length * 6.5 + 20;

const supplyLabel = (supply: Supply, showsOrigin: boolean) => `${supply.net} · power${supply.isDeclared && showsOrigin ? ' · Declared' : ''}${supply.from === undefined ? '' : ` · from ${supply.from}`}${supply.isAssumed || supply.isPowerAssumed ? ` · ${ASSUMPTION}` : ''}`;

interface RootOutside {
  readonly box: OutsideBox;
  readonly name: string;
  readonly lines: readonly BlockLine[];
  readonly isAbove: boolean;
}

const sourceNames = (supplies: readonly Supply[]) => new Set(supplies.flatMap((supply) => supply.sources));

const isPowerEntry = (board: Board, box: OutsideBox) => box.direction !== 'out' && box.holder !== undefined && sourceNames(board.root.supplies).has(box.holder);

const sizeOf = (name: string, lines: readonly BlockLine[]) => `width=${widthOf(name, lines) / POINTS_PER_INCH}, height=${heightOf(lines) / POINTS_PER_INCH}`;

interface RowMember {
  readonly row: string;
  readonly offset: number;
  readonly width: number;
  readonly height: number;
  readonly total: number;
}

const ROW_GAP = 50;

function rowOf(name: string, members: readonly { readonly id: string; readonly width: number; readonly height: number }[]): { readonly node: string; readonly places: ReadonlyMap<string, RowMember> } {
  const sized = members.map(({ id, width, height }) => ({ id, width: Math.ceil(width), height: Math.ceil(height) }));
  const total = sized.reduce((sum, { width }) => sum + width, 0) + ROW_GAP * Math.max(0, sized.length - 1);
  const cells = sized.map(({ id, width, height }) => `<TD><TABLE PORT="${id}" BORDER="0" CELLSPACING="0" CELLPADDING="0" FIXEDSIZE="TRUE" WIDTH="${width}" HEIGHT="${height}"><TR><TD></TD></TR></TABLE></TD>`);
  const label = `<<TABLE BORDER="0" CELLBORDER="0" CELLSPACING="0" CELLPADDING="0"><TR>${cells.join(`<TD WIDTH="${ROW_GAP}"></TD>`)}</TR></TABLE>>`;
  let offset = 0;
  const places = new Map(sized.map(({ id, width, height }): [string, RowMember] => {
    const place: RowMember = { row: name, offset, width, height, total };
    offset += width + ROW_GAP;
    return [id, place];
  }));
  return { node: `  ${name} [shape=plaintext, fixedsize=false, margin=0, label=${label}];`, places };
}

const railLabelWidth = (text: string) => text.length * 6.5 + 20;
const railWidth = (supply: Supply) => railLabelWidth(supplyLabel(supply, true));

const sourceRowOf = (level: Level): ReadonlySet<string> => (level.links.some((link) => link.blocks.every((name) => sourceNames(level.supplies).has(name))) ? new Set() : sourceNames(level.supplies));

function rowRails(level: Level): ReadonlyMap<number, { readonly after: string; readonly rowBlocks: ReadonlySet<string> }> {
  const row = sourceRowOf(level);
  const rails = new Map<number, { readonly after: string; readonly rowBlocks: ReadonlySet<string> }>();
  const ordered = level.blocks.map((block) => block.name).filter((name) => row.has(name));
  level.supplies.forEach((supply, position) => {
    const inRow = supply.sources.filter((source) => row.has(source));
    if (supply.from !== undefined || inRow.length === 0 || inRow.length !== supply.sources.length) return;
    const after = ordered.filter((name) => inRow.includes(name)).at(-1)!;
    const neighbours = [ordered[ordered.indexOf(after) - 1], ordered[ordered.indexOf(after) + 1]].filter((name): name is string => name !== undefined && supply.receivers.includes(name));
    if (neighbours.length === 0) return;
    rails.set(position, { after, rowBlocks: new Set([...inRow, ...neighbours]) });
  });
  return rails;
}

interface Dot {
  readonly text: string;
  readonly rows: ReadonlyMap<string, RowMember>;
}

function dotOf(level: Level, outsides: readonly RootOutside[] = [], showsOrigin = false): Dot {
  const originOf = (block: Block) => (showsOrigin ? blockOriginLine(block, level) : undefined);
  const index = new Map(level.blocks.map((block, position) => [block.name, position]));
  const sources = sourceNames(level.supplies);
  const topIds = level.blocks.flatMap((block, position) => (sources.has(block.name) ? [`b${position}`] : []));
  const isJoined = level.links.some((link) => link.blocks.every((name) => sources.has(name)));
  const inRowRails = rowRails(level);
  const belowIds = outsides.flatMap(({ isAbove }, position) => (isAbove ? [] : [`o${position}`]));
  const topRow = rowOf('top', level.blocks.flatMap((block, position) => (sources.has(block.name) && !isJoined ? [{ id: `b${position}`, width: blockWidth(block, originOf(block)), height: blockHeight(block, originOf(block)) }, ...level.supplies.flatMap((supply, rail) => (inRowRails.get(rail)?.after === block.name ? [{ id: `r${rail}`, width: railWidth(supply), height: POINT_HEIGHT }] : []))] : [])));
  const belowRow = rowOf('below', outsides.flatMap(({ name, lines, isAbove }, position) => (isAbove ? [] : [{ id: `o${position}`, width: widthOf(name, lines), height: heightOf(lines) }])));
  const places = new Map([...topRow.places, ...belowRow.places]);
  const end = (id: string) => (places.has(id) ? `${places.get(id)!.row}:${id}` : id);
  const nodes = level.blocks.flatMap((block, position) =>
    places.has(`b${position}`) ? [] : [`  b${position} [width=${blockWidth(block, originOf(block)) / POINTS_PER_INCH}, height=${blockHeight(block, originOf(block)) / POINTS_PER_INCH}];`],
  );
  const edges = level.links.map((link) => `  ${end(`b${index.get(link.blocks[0])}`)} -- ${end(`b${index.get(link.blocks[1])}`)} [label=${JSON.stringify(linkLabel(link))}];`);
  const points = level.sharedSignals.map(
    (shared, position) => `  s${position} [width=${sharedSignalWidth(shared) / POINTS_PER_INCH}, height=${POINT_HEIGHT / POINTS_PER_INCH}];`,
  );
  const pointEdges = level.sharedSignals.flatMap((shared, position) =>
    shared.blocks.map((block, order) => (order % 2 === 0 ? `  ${end(`b${index.get(block)}`)} -- s${position} [headclip=false];` : `  s${position} -- ${end(`b${index.get(block)}`)} [tailclip=false${places.has(`b${index.get(block)}`) ? ', constraint=false' : ''}];`)),
  );
  const rails = level.supplies.flatMap((supply, position) => (inRowRails.has(position) ? [] : [`  r${position} [width=${railWidth(supply) / POINTS_PER_INCH}, height=${POINT_HEIGHT / POINTS_PER_INCH}];`]));
  const railEdges = level.supplies.flatMap((supply, position) => [
    ...(inRowRails.has(position) ? [] : supply.sources.map((source) => `  ${end(`b${index.get(source)}`)} -- ${end(`r${position}`)} [headclip=false];`)),
    ...supply.receivers.filter((receiver) => !inRowRails.get(position)?.rowBlocks.has(receiver)).map((receiver) => `  ${end(`r${position}`)} -- ${end(`b${index.get(receiver)}`)} [tailclip=false, dir=forward${places.has(`b${index.get(receiver)}`) ? ', constraint=false' : ''}];`),
  ]);
  const outsideNodes = outsides.flatMap(({ name, lines }, position) => (places.has(`o${position}`) ? [] : [`  o${position} [${sizeOf(name, lines)}];`]));
  const outsideEdges = outsides.map(({ box, isAbove }, position) => `  ${end(`o${position}`)} -- ${end(`b${index.get(box.holder ?? '')}`)} [label=${JSON.stringify(linkLabel(box, isAbove ? 'power' : 'signal'))}];`);
  const otherRow = level.blocks.flatMap((block, position) => (sources.has(block.name) ? [] : [`b${position}`]));
  const row = (kind: string, ids: readonly string[]) => (ids.length === 0 ? [] : [`  { rank=${kind}; ${ids.join('; ')} }`]);
  const above = outsides.flatMap(({ isAbove }, position) => (isAbove ? [`o${position}`] : []));
  const separation = topIds.length > 0 && otherRow.length > 0 ? [`  ${end(topIds[0]!)} -- ${otherRow[0]} [style=invis];`] : [];
  const joined = isJoined ? [...row('same', topIds), ...topIds.slice(1).map((id, position) => `  ${topIds[position]} -- ${id} [style=invis];`)] : [];
  const text = ['graph {', '  graph [rankdir=TB, nodesep=0.7, ranksep=1.25];', '  node [shape=box, fixedsize=true, label=""];',
    '  edge [fontsize=11, fontname="sans-serif"];', ...(topIds.length > 0 && !isJoined ? [topRow.node] : []), ...(belowIds.length > 0 ? [belowRow.node] : []), ...nodes, ...points, ...rails, ...outsideNodes, ...edges, ...pointEdges, ...railEdges, ...outsideEdges, ...separation, ...joined,
    ...row('same', otherRow), ...row('min', above), ...(belowIds.length > 0 ? ['  { rank=max; below }'] : []), '}'].join('\n');
  return { text, rows: places };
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

const ARROW_LENGTH = 10;
const STRAIGHT_OVERLAP = 16;
const RAIL_GAP = 14;
const RAIL_LABEL_GAP = 8;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const pointBox = (x: number, y: number): Box => ({ x, y, width: 0, height: 0 });
const spanOf = (box: Box, axis: 0 | 1): [number, number] => (axis === 0 ? [box.x - box.width / 2, box.x + box.width / 2] : [box.y - box.height / 2, box.y + box.height / 2]);
const asCurve = (corners: readonly Point[]): Point[] => corners.flatMap((corner, index) => (index === 0 ? [corner] : [corners[index - 1]!, corner, corner]));
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function squaredBetween(from: Box, to: Box, hints: readonly Point[] = []): Point[] {
  const gap = (axis: 0 | 1) => {
    const [[a0, a1], [b0, b1]] = [spanOf(from, axis), spanOf(to, axis)];
    return Math.max(b0 - a1, a0 - b1);
  };
  const main: 0 | 1 = gap(1) >= gap(0) ? 1 : 0;
  const cross: 0 | 1 = main === 1 ? 0 : 1;
  const centre = (box: Box, axis: 0 | 1) => (axis === 0 ? box.x : box.y);
  const half = (box: Box, axis: 0 | 1) => (axis === 0 ? box.width : box.height) / 2;
  const sign = centre(to, main) >= centre(from, main) ? 1 : -1;
  const [start, end] = [centre(from, main) + sign * half(from, main), centre(to, main) - sign * half(to, main)];
  const at = (along: number, across: number): Point => (main === 1 ? [across, along] : [along, across]);
  const [[a0, a1], [b0, b1]] = [spanOf(from, cross), spanOf(to, cross)];
  const [low, high] = [Math.max(a0, b0), Math.min(a1, b1)];
  const hinted = (box: Box, hint: Point | undefined) => {
    const [s0, s1] = spanOf(box, cross);
    return hint === undefined ? centre(box, cross) : clamp(hint[cross], s0, s1);
  };
  const [first, last] = [hinted(from, hints[0]), hinted(to, hints.at(-1))];
  if (high - low >= Math.min(STRAIGHT_OVERLAP, a1 - a0, b1 - b0)) {
    const across = clamp((first + last) / 2, low, high);
    return asCurve([at(start, across), at(end, across)]);
  }
  const middle = (start + end) / 2;
  return asCurve([at(start, first), at(middle, first), at(middle, last), at(end, last)]);
}

const LABEL_BOX_CHARACTER = 6.6;
const LABEL_ROW = 13;
const LANE_GAP = 16;
const LANE_STEP = 4;
const LEG_SPACING = 14;

function labelBoxOf(middle: Point, lines: readonly string[], kindLine: string): Box {
  const rows = [...lines, kindLine];
  const width = Math.max(...rows.map((row) => row.length)) * LABEL_BOX_CHARACTER + 8;
  const height = rows.length * LABEL_ROW + 4;
  const top = middle[1] + 4 - ((rows.length - 1) * LABEL_ROW) / 2 - LABEL_ROW + 1;
  return { x: middle[0], y: top + height / 2, width, height };
}

const overlapsBox = (a: Box, b: Box) => Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < (a.height + b.height) / 2;
const shrunk = (box: Box, by: number): Box => ({ ...box, width: Math.max(0, box.width - 2 * by), height: Math.max(0, box.height - 2 * by) });

function crossesBox(from: Point, to: Point, box: Box): boolean {
  const [[x0, x1], [y0, y1]] = [spanOf(box, 0), spanOf(box, 1)];
  return Math.min(from[0], to[0]) <= x1 && Math.max(from[0], to[0]) >= x0 && Math.min(from[1], to[1]) <= y1 && Math.max(from[1], to[1]) >= y0;
}

interface Route {
  readonly points: Point[];
  readonly lines: string[];
  readonly label?: Point;
  readonly labelBox?: Box;
}

interface RouteContext {
  readonly boxes: readonly (Box & { readonly name: string })[];
  readonly labels: Box[];
  readonly legs: Map<string, number>;
}

function routeOf(context: RouteContext, ends: readonly [string, string], parts: readonly string[], kindLine: string, from: Box, to: Box, hinted: readonly Point[]): Route {
  const routed = (points: Point[]): Route => {
    const label = middleOf(points);
    const lines = wrapLabel(parts, lengthOf(points));
    return { points, lines, ...(label ? { label, labelBox: labelBoxOf(label, lines, kindLine) } : {}) };
  };
  const others = context.boxes.filter((box) => !ends.includes(box.name)).map((box) => shrunk(box, 1));
  const isClear = (route: Route, labels: readonly Box[]) =>
    !route.points.some((point, index) => index > 0 && others.some((box) => crossesBox(route.points[index - 1]!, point, box))) &&
    (route.labelBox === undefined || ![...context.boxes, ...labels].some((box) => overlapsBox(route.labelBox!, box)));
  const direct = routed(squaredBetween(from, to, hinted));
  if (isClear(direct, [])) return keep(context, direct);
  const legOf = (name: string, box: Box, toward: number) => {
    const uses = context.legs.get(name) ?? 0;
    return box.x + Math.sign(toward - box.x || 1) * (box.width / 4 + uses * LEG_SPACING);
  };
  const [fromX, toX] = [legOf(ends[0], from, to.x), legOf(ends[1], to, from.x)];
  const [fromTop, toTop] = [from.y - from.height / 2, to.y - to.height / 2];
  for (let lane = Math.min(fromTop, toTop) - LANE_GAP; lane > 0; lane -= LANE_STEP) {
    const route = routed(asCurve([[fromX, fromTop], [fromX, lane], [toX, lane], [toX, toTop]]));
    if (route.labelBox !== undefined && route.labelBox.y - route.labelBox.height / 2 < 0) break;
    if (!isClear(route, context.labels)) continue;
    ends.forEach((name) => context.legs.set(name, (context.legs.get(name) ?? 0) + 1));
    return keep(context, route);
  }
  return keep(context, direct);
}

function keep(context: RouteContext, route: Route): Route {
  if (route.labelBox) context.labels.push(route.labelBox);
  return route;
}

function withArrow(points: readonly Point[]): { readonly points: Point[]; readonly end: Point } {
  const end = points.at(-1)!;
  const before = points.at(-4) ?? points[0]!;
  const length = Math.hypot(end[0] - before[0], end[1] - before[1]) || 1;
  const stop: Point = [end[0] - ((end[0] - before[0]) / length) * ARROW_LENGTH, end[1] - ((end[1] - before[1]) / length) * ARROW_LENGTH];
  return { points: [...points.slice(0, -2), stop, stop], end };
}

const FRAME_SIDE = 24;
const FRAME_TOP = 40;
const FRAME_BOTTOM = 24;

const isPassive = (reference: string) => /^[CRL]\d/.test(reference);

function blockKey(block: Block): string {
  const references = block.components.map(({ reference }) => reference);
  const main = references.filter((reference) => !isPassive(reference));
  return [...(main.length > 0 ? main : references)].sort(inNaturalOrder)[0] ?? block.name;
}

function sourcesInOrder(level: Level): string[] {
  const sources = sourceNames(level.supplies);
  const keys = new Map(level.blocks.map((block) => [block.name, blockKey(block)]));
  const remaining = level.blocks.filter((block) => sources.has(block.name)).sort((first, second) => inNaturalOrder(keys.get(first.name)!, keys.get(second.name)!) || inNaturalOrder(first.name, second.name)).map((block) => block.name);
  const suppliersOf = (name: string) => level.supplies.filter((supply) => supply.receivers.includes(name)).flatMap((supply) => supply.sources).filter((source) => source !== name);
  const ordered: string[] = [];
  while (remaining.length > 0) {
    const next = remaining.find((name) => suppliersOf(name).every((source) => !remaining.includes(source))) ?? remaining[0]!;
    remaining.splice(remaining.indexOf(next), 1);
    ordered.push(next);
  }
  return ordered;
}

interface Order {
  readonly blocks: readonly number[];
  readonly links: readonly number[];
  readonly sharedSignals: readonly number[];
  readonly supplies: readonly number[];
}

const sortedIndexes = <T>(items: readonly T[], keyOf: (item: T) => string): number[] =>
  items.map((_, position) => position).sort((first, second) => inNaturalOrder(keyOf(items[first]!), keyOf(items[second]!)) || first - second);

function canonical(level: Level): { readonly level: Level; readonly order: Order } {
  const sources = sourcesInOrder(level);
  const rank = (block: Block) => (sources.includes(block.name) ? `0${String(sources.indexOf(block.name)).padStart(6, '0')}` : `1${blockKey(block)}`);
  const blocks = sortedIndexes(level.blocks, (block) => rank(block)).sort((first, second) => {
    const [a, b] = [level.blocks[first]!, level.blocks[second]!];
    const [isA, isB] = [sources.includes(a.name), sources.includes(b.name)];
    if (isA !== isB) return isA ? -1 : 1;
    if (isA) return sources.indexOf(a.name) - sources.indexOf(b.name);
    return inNaturalOrder(blockKey(a), blockKey(b)) || inNaturalOrder(a.name, b.name);
  });
  const position = new Map(blocks.map((original, index) => [level.blocks[original]!.name, index]));
  const links = sortedIndexes(level.links, (link) => link.blocks.map((name) => String(position.get(name)).padStart(6, '0')).join(' '));
  const sharedSignals = sortedIndexes(level.sharedSignals, (shared) => `${sharedSignalLabel(shared)}\n${shared.blocks.join('\n')}`);
  const supplies = sortedIndexes(level.supplies, (supply) => supply.net);
  const pick = <T>(items: readonly T[], order: readonly number[]) => order.map((original) => items[original]!);
  return {
    level: { ...level, blocks: pick(level.blocks, blocks), links: pick(level.links, links), sharedSignals: pick(level.sharedSignals, sharedSignals), supplies: pick(level.supplies, supplies) },
    order: { blocks, links, sharedSignals, supplies },
  };
}

function restore<T>(placed: readonly T[], order: readonly number[]): T[] {
  const original: T[] = [];
  order.forEach((position, index) => {
    original[position] = placed[index]!;
  });
  return original;
}

function place(graphviz: Graphviz, level: Level, purpose: PlacedPurpose, board: Board | undefined, showsOrigin: boolean): PlacedLevel {
  const { level: sorted, order } = canonical(level);
  const placed = placeSorted(graphviz, withPorts(sorted, board), purpose, board, showsOrigin);
  const outsideLinks = placed.links.slice(order.links.length);
  return { ...placed, blocks: restore(placed.blocks, order.blocks), links: [...restore(placed.links.slice(0, order.links.length), order.links), ...outsideLinks], sharedSignals: restore(placed.sharedSignals, order.sharedSignals), supplies: restore(placed.supplies, order.supplies) };
}

function placeSorted(graphviz: Graphviz, level: Level, purpose: PlacedPurpose, board: Board | undefined, showsOrigin: boolean): PlacedLevel {
  const outsides = board === undefined ? [] : board.outsideBoxes.map((box): RootOutside => ({ box, name: outsideName(box), lines: outsideLines(box, showsOrigin), isAbove: isPowerEntry(board, box) }));
  const { text, rows } = dotOf(level, outsides, showsOrigin);
  const json = JSON.parse(graphviz.layout(text, 'json', 'dot')) as GraphvizJson;
  const [, , drawnWidth, drawnHeight] = json.bb.split(',').map(Number) as [number, number, number, number];
  const framed = board !== undefined;
  const [left, above, below] = framed ? [FRAME_SIDE, FRAME_TOP, FRAME_BOTTOM] : [0, 0, 0];
  const width = drawnWidth + 2 * left;
  const height = drawnHeight + above + below;
  const flip = ([x, y]: [number, number]): [number, number] => [x + left, drawnHeight - y + above];
  const objects = new Map((json.objects ?? []).filter((object) => object.pos !== undefined).map((object) => [object.name, object]));
  const geometryOf = (id: string) => {
    const member = rows.get(id);
    const object = objects.get(member?.row ?? id)!;
    const [x, y] = flip(pair(object.pos));
    if (member === undefined) return { x, y, width: Number(object.width) * POINTS_PER_INCH, height: Number(object.height) * POINTS_PER_INCH };
    return { x: x - member.total / 2 + member.offset + member.width / 2, y, width: member.width, height: member.height };
  };
  const blocks = level.blocks.map((block, position): PlacedBlock => {
    const { x, y, width: boxWidth, height: boxHeight } = geometryOf(`b${position}`);
    const originLine = blockOriginLine(block, level);
    return { name: block.name, lines: blockLines(block, showsOrigin ? originLine : undefined), details: detailLinesOf(block, showsOrigin), originLine, ...(block.shownCategory === undefined ? {} : { category: block.shownCategory }), shape: shapeOf(block), x, y, width: boxWidth, height: boxHeight };
  });
  const edges = json.edges ?? [];
  const boxOf = (name: string): Box => blocks.find((block) => block.name === name)!;
  const placedOutsideBoxes = outsides.map((_, position) => geometryOf(`o${position}`));
  const routes: RouteContext = { boxes: [...blocks.map((block) => ({ ...block })), ...outsides.map(({ name }, position) => ({ ...placedOutsideBoxes[position]!, name }))], labels: [], legs: new Map() };
  const links = edges.slice(0, level.links.length).map(
    (edge, position): PlacedLink => {
      const [fromName, toName] = level.links[position]!.blocks;
      const { points, lines, label, labelBox } = routeOf(routes, [fromName, toName], signalNameParts(level.links[position]!), kindLineOf('signal', level.links[position]!), boxOf(fromName), boxOf(toName), edge.pos.split(' ').map((point) => flip(pair(point))));
      return { ...strokeOf(level.links[position]!, 'signal'), blocks: level.links[position]!.blocks, arrowheads: level.links[position]!.arrowheads, text: linkLabel(level.links[position]!), signalLabel: signalLabelOf(level.links[position]!), lines, kindLine: kindLineOf('signal', level.links[position]!), points, ...(label ? { label } : {}), ...(labelBox ? { labelBox } : {}) };
    },
  );
  const pointEdges = edges.slice(level.links.length);
  const sharedSignals = level.sharedSignals.map((shared, position): PlacedSharedSignal => {
    const { x, y } = geometryOf(`s${position}`);
    const lines = shared.blocks.map((block) => {
      const hints = pointEdges.shift()!.pos.split(' ').map((point) => flip(pair(point)));
      return { block, points: squaredBetween(boxOf(block), pointBox(x, y), hints[0] !== undefined && Math.hypot(hints[0][0] - x, hints[0][1] - y) < 1 ? [...hints].reverse() : hints) };
    });
    return { text: sharedSignalLabel(shared), x, y, lines };
  });
  const railLine = (block: string, isSource: boolean): RailLine => {
    const parts = pointEdges.shift()!.pos.split(' ');
    const end = parts[0]?.startsWith('e,') ? flip(pair(parts.shift()!.slice(2))) : undefined;
    return { block, isSource, points: parts.map((point) => flip(pair(point))), ...(end ? { end } : {}) };
  };
  const inRowRails = rowRails(level);
  const railPoints = level.supplies.map((_, position) => geometryOf(`r${position}`));
  const busPositions = level.supplies.flatMap((_, position) => (inRowRails.has(position) ? [] : [position]));
  const busY = new Map<number, number>();
  for (const row of new Set(busPositions.map((position) => Math.round(railPoints[position]!.y)))) {
    const sharing = busPositions.filter((position) => Math.round(railPoints[position]!.y) === row).sort((a, b) => railPoints[a]!.x - railPoints[b]!.x);
    sharing.forEach((position, order) => busY.set(position, railPoints[position]!.y + (order - (sharing.length - 1) / 2) * RAIL_GAP));
  }
  const sideOf = (block: string, position: number) => `${block}\u0000${boxOf(block).y < busY.get(position)! ? 'bottom' : 'top'}`;
  const attached = new Map<string, number[]>();
  for (const position of busPositions) {
    const supply = level.supplies[position]!;
    for (const block of [...supply.sources, ...supply.receivers]) attached.set(sideOf(block, position), [...(attached.get(sideOf(block, position)) ?? []), position]);
  }
  const attachX = (block: string, position: number) => {
    const box = boxOf(block);
    const rails = [...new Set(attached.get(sideOf(block, position))!)].sort((a, b) => railPoints[a]!.x - railPoints[b]!.x);
    return box.x - box.width / 2 + (box.width * (rails.indexOf(position) + 1)) / (rails.length + 1);
  };
  const supplies = level.supplies.map((supply, position): PlacedSupply => {
    const { x, y } = railPoints[position]!;
    if (busY.has(position)) {
      const bus = busY.get(position)!;
      [...supply.sources, ...supply.receivers].forEach(() => pointEdges.shift());
      const edgeOf = (block: string) => {
        const box = boxOf(block);
        return box.y < bus ? box.y + box.height / 2 : box.y - box.height / 2;
      };
      const entering: RailLine[] = supply.from === undefined ? [] : [{ block: supply.from, isSource: true, points: asCurve([[x, 0], [x, bus]]) }];
      const sourceLines = supply.sources.map((block): RailLine => ({ block, isSource: true, points: asCurve([[attachX(block, position), edgeOf(block)], [attachX(block, position), bus]]) }));
      const receiverLines = supply.receivers.map((block): RailLine => ({ block, isSource: false, ...withArrow(asCurve([[attachX(block, position), bus], [attachX(block, position), edgeOf(block)]])) }));
      const lines = [...entering, ...sourceLines, ...receiverLines];
      const xs = lines.map((line) => line.points[0]![0]);
      const [left, right] = [Math.min(...xs), Math.max(...xs)];
      const isInside = (x: number) => x > left + 0.5 && x < right - 0.5;
      const branches = receiverLines.filter((line) => isInside(line.points[0]![0])).map((line): PlacedBranch => ({ block: line.block, point: line.points[0]! }));
      return { kind: 'power', stroke: STROKES.power, branches, arrowheads: supply.receivers, net: supply.net, text: supplyLabel(supply, showsOrigin), sources: supply.sources, receivers: supply.receivers, x: right, y: bus, lines, bus: { y: bus, left, right }, hasPoint: false };
    }
    const rowBlocks = inRowRails.get(position)?.rowBlocks;
    const alongRow = (block: string, isSource: boolean): RailLine => {
      const box = blocks.find((candidate) => candidate.name === block)!;
      const side = box.x < x ? 1 : -1;
      const edge: Point = [box.x + (side * box.width) / 2, y];
      const [from, to]: [Point, Point] = isSource ? [edge, [x, y]] : [[x, y], edge];
      const stop: Point = isSource ? to : [edge[0] + side * ARROW_LENGTH, y];
      const third = (a: Point, b: Point, share: number): Point => [a[0] + (b[0] - a[0]) * share, y];
      return { block, isSource, points: [from, third(from, stop, 1 / 3), third(from, stop, 2 / 3), stop], ...(isSource ? {} : { end: edge }) };
    };
    const lineTo = (block: string, isSource: boolean): RailLine => {
      if (rowBlocks?.has(block)) return alongRow(block, isSource);
      const hints = railLine(block, isSource).points;
      return { block, isSource, ...withArrow(squaredBetween(pointBox(x, y), boxOf(block), hints)) };
    };
    const entering: RailLine[] = supply.from === undefined ? [] : [{ block: supply.from, isSource: true, points: [[x, 0], [x, 0], [x, y], [x, y]] }];
    const lines = [...entering, ...supply.sources.map((source) => lineTo(source, true)), ...supply.receivers.map((receiver) => lineTo(receiver, false))];
    const hasPoint = lines.length > 2;
    const arrowheads = lines.filter((line) => !line.isSource).map((line) => line.block);
    return { kind: 'power', stroke: STROKES.power, branches: [], arrowheads, net: supply.net, text: supplyLabel(supply, showsOrigin), sources: supply.sources, receivers: supply.receivers, x, y, lines, hasPoint };
  });
  const exchanged = exchangesOf(level);
  const exchanges = exchanged.map(({ row }) => row);
  const exchangeSubjects = exchanged.map(({ subject }) => subject);
  const placedOutside = outsides.map(({ box, name, lines }, position): PlacedOutside => {
    const { x, y, width: boxWidth, height: boxHeight } = geometryOf(`o${position}`);
    return { name, lines, details: [], originLine: outsideOriginLine(box), shape: PLAIN_SHAPE, x, y, width: boxWidth, height: boxHeight, reference: box.reference, direction: box.direction };
  });
  const outsideLinks = outsides.map(({ box, name }, position): PlacedLink => {
    const kind: Kind = board !== undefined && isPowerEntry(board, box) ? 'power' : 'signal';
    const { points, lines, label, labelBox } = routeOf(routes, [name, box.holder!], signalNameParts(box), kindLineOf(kind, box), placedOutside[position]!, boxOf(box.holder!), pointEdges.shift()!.pos.split(' ').map((point) => flip(pair(point))));
    const toward = box.direction === 'both' ? [name, box.holder!] : box.direction === 'in' ? [box.holder!] : [name];
    return { ...strokeOf(box, kind), blocks: [name, box.holder!], arrowheads: toward, points, text: linkLabel(box, kind), signalLabel: signalLabelOf(box), lines, kindLine: kindLineOf(kind, box), outside: box.reference, ...(label ? { label } : {}), ...(labelBox ? { labelBox } : {}) };
  });
  const fileList: ListRow[] = [
    ...inBlockOrder(level.links).map((link) => listRow(link.blocks, link)),
    ...level.sharedSignals.map((shared): ListRow => ({ between: shared.blocks.join(' — '), exchanged: shared.signal.name === undefined ? pinGroupOf(shared.signal) : sharedSignalLabel(shared), kind: 'signal' })),
    ...outsides.map(({ box }, position) => listRow(outsideLinks[position]!.blocks, box, outsideLinks[position]!.kind)),
    ...exchanges.filter((row) => row.kind === 'power').map(({ between, exchanged, kind }): ListRow => ({ between, exchanged, kind })),
  ];
  const labelsEnd = Math.max(0, ...supplies.filter((supply) => supply.bus !== undefined).map((supply) => supply.x + RAIL_LABEL_GAP + railLabelWidth(supply.text)));
  const fullWidth = Math.max(width, labelsEnd + left);
  const frame = framed ? frameOf(board.root.title, blocks, supplies, left, above, below, fullWidth, height) : undefined;
  return { title: level.title, path: level.path, purpose, outside: placedOutside, ...(frame ? { frame } : {}), columns: [], width: fullWidth, height, blocks, links: [...links, ...outsideLinks], sharedSignals, supplies, exchanges, exchangeSubjects, fileList, exchangesCaption: `Exchanges (${exchanges.length})`, legend: [...(frame ? ['board'] : []), ...legendOf(blocks, placedOutside, [...links, ...outsideLinks], supplies)], ...(exchanges.length === 0 ? { exchangesNotice: EMPTY_EXCHANGES } : {}) };
}

function frameOf(title: string, blocks: readonly PlacedBlock[], supplies: readonly PlacedSupply[], side: number, above: number, below: number, width: number, height: number): PlacedFrame {
  const boxes = [...blocks, ...supplies.map((supply) => ({ x: supply.bus === undefined ? supply.x : supply.x + RAIL_LABEL_GAP + railLabelWidth(supply.text) / 2, y: supply.y, width: railLabelWidth(supply.text), height: POINT_HEIGHT }))];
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
const outsideLines = (box: OutsideBox, showsOrigin: boolean): BlockLine[] => [{ text: OUTSIDE_TAG, kind: 'category' }, ...(box.isNameAssumed ? [assumptionLine] : []), ...(outsideName(box).startsWith(box.reference) ? [] : [{ text: `On connector ${box.reference}`, kind: 'role' } as const]), ...originLines(showsOrigin ? outsideOriginLine(box) : undefined)];

const assumptionMark: DetailSegment = { text: ASSUMPTION, isMark: true };

type Sentence = readonly DetailSegment[];

const textOf = (segments: readonly DetailSegment[]) => segments.map((segment) => segment.text).join('');

const sentenceOf = (text: string, isAssumed: boolean | undefined): Sentence => (isAssumed ? [{ text: `${text} ` }, assumptionMark] : [{ text }]);

function repeatedRole(lead: string, parts: readonly RolePart[], isAssumedLine?: boolean): Sentence {
  const segments = parts.flatMap(({ text, isAssumed }, index): DetailSegment[] => {
    const opening = index === 0 ? lead : ' ';
    const clause = index === 0 ? asLowerStart(text) : text;
    const repeated = index === parts.length - 1 ? `${clause.replace(/\.$/, '')}.` : clause;
    return isAssumed ? [{ text: `${opening}${repeated} ` }, assumptionMark] : [{ text: `${opening}${repeated}` }];
  });
  return isAssumedLine && segments.at(-1) !== assumptionMark ? [...segments, { text: ' ' }, assumptionMark] : segments;
}

const columnOf = (title: string, sentences: readonly Sentence[], emptyNotice: string): PlacedColumn => ({
  title,
  sentences: sentences.map(textOf),
  segments: sentences.flatMap((sentence, index) => (index === 0 ? sentence : [{ text: ' ' }, ...sentence])),
  emptyNotice,
});

function purposeOf({ purpose, isPurposeAssumed }: Board): PlacedPurpose {
  if (purpose === undefined) return { text: 'ℹ️ Purpose not written: add the line `purpose <sentence>` to the blocks text', kind: 'status' };
  if (!isPurposeAssumed) return { text: purpose, kind: 'role' };
  const segments = sentenceOf(purpose, true);
  return { text: textOf(segments), kind: 'role', segments };
}

const WRITE_A_CONNECTOR = 'Nothing written yet: add the line `connector <reference> in`, `connector <reference> out` or `connector <reference> both` under the block that holds the connector';
const NO_POWER_OUTPUT = 'No rail made by a power output pin was found in the schematic';

const signalKey = (signal: Signal) => signal.name ?? `pins ${[...signal.pins].sort().join(' ')}`;
const carriedKey = (box: OutsideBox) => `${box.name ?? ''}\n${box.selection.map(signalKey).sort().join('\n')}`;

const inWords = (references: readonly string[]) => (references.length === 1 ? references[0]! : `${references.slice(0, -1).join(', ')} and ${references.at(-1)!}`);
const asLowerStart = (text: string) => (/^[A-Z][a-z]/.test(text) ? `${text[0]!.toLowerCase()}${text.slice(1)}` : text);

function groupsOf(boxes: readonly OutsideBox[]): OutsideBox[][] {
  const groups = new Map<string, OutsideBox[]>();
  const sharedKey = (box: OutsideBox) => `${box.isDirectionAssumed === true}\n${carriedKey(box)}`;
  for (const box of boxes) groups.set(sharedKey(box), [...(groups.get(sharedKey(box)) ?? []), box]);
  return [...groups.values()];
}

function connectorSentence(board: Board, group: readonly OutsideBox[], column: 'in' | 'out'): string {
  const [first] = group as [OutsideBox];
  const references = group.map(({ reference }) => reference).sort(inReferenceOrder);
  const where = `connector${references.length > 1 ? 's' : ''} ${inWords(references)}`;
  if (group.length > 1 && first.name === undefined) return `Connectors ${inWords(references)} ${column === 'in' ? 'come in' : 'go out'}.`;
  const name = `"${outsideName(first)}"`;
  if (column === 'in' && isPowerEntry(board, first)) return `Power comes from ${name}, on ${where}.`;
  if (first.direction === 'both') return `${name} is wired both ways, on ${where}.`;
  return `${name} ${column === 'in' ? 'comes in on' : 'goes out on'} ${where}.`;
}

function columnsOf(board: Board): PlacedColumn[] {
  const entryHolders = new Set(board.outsideBoxes.filter((box) => box.direction !== 'out' && box.holder !== undefined).map((box) => box.holder));
  const declared = board.root.supplies.filter((supply) => supply.isDeclared);
  const entering = declared.filter((supply) => supply.sources.some((source) => entryHolders.has(source)));
  const incoming = board.outsideBoxes.filter((box) => box.direction !== 'out');
  const carriedIn = new Set(incoming.flatMap((box) => box.selection.map((signal) => signal.name)));
  const made = board.root.supplies.filter((supply) => !entering.includes(supply));
  const keyOf = (supply: Supply) => board.root.blocks.filter((block) => supply.sources.includes(block.name)).map(blockKey).sort(inNaturalOrder)[0] ?? supply.net;
  const byKey = (first: Supply, second: Supply) => inNaturalOrder(keyOf(first), keyOf(second)) || inNaturalOrder(first.net, second.net);
  const described = new Set<string>();
  const rolePartsOf = (name: string | undefined) => {
    const parts = board.root.blocks.find((block) => block.name === name)?.roleParts;
    if (name === undefined || parts === undefined || described.has(name)) return undefined;
    described.add(name);
    return parts;
  };
  const carriesAssumedSupply = (box: OutsideBox) =>
    entering.some((supply) => supply.isAssumed === true && box.holder !== undefined && supply.sources.includes(box.holder) && box.selection.some((signal) => signal.name === supply.net));
  const connectorSentences = (boxes: readonly OutsideBox[], column: 'in' | 'out') =>
    groupsOf(boxes).flatMap((group): Sentence[] => {
      const parts = rolePartsOf(group[0]!.holder);
      const sentence = sentenceOf(connectorSentence(board, group, column), group[0]!.isDirectionAssumed || (column === 'in' && group.some(carriesAssumedSupply)));
      return [sentence, ...(parts === undefined ? [] : [repeatedRole(`${group[0]!.holder}: `, parts)])];
    });
  const sourceOf = (supply: Supply) => (supply.sources.length > 0 ? supply.sources.join(', ') : supply.from);
  const sureEntryHolders = new Set(incoming.filter((box) => !box.isDirectionAssumed).map((box) => box.holder));
  const entersByAssumption = (supply: Supply) => supply.isAssumed === true || !supply.sources.some((source) => sureEntryHolders.has(source));
  const comesIn = [...connectorSentences(incoming, 'in'), ...[...entering].filter((supply) => !carriedIn.has(supply.net)).sort(byKey).map((supply) => sentenceOf(`${supply.net} comes in through ${sourceOf(supply)}.`, entersByAssumption(supply)))];
  const makes = [...made].sort(byKey).map((supply) => {
    const parts = supply.sources.length === 1 ? rolePartsOf(supply.sources[0]) : undefined;
    const lead = `${supply.net} is made by ${sourceOf(supply)}`;
    return parts === undefined ? sentenceOf(`${lead}.`, supply.isAssumed) : repeatedRole(`${lead}: `, parts, supply.isAssumed);
  });
  const goesOut = connectorSentences(board.outsideBoxes.filter((box) => box.direction === 'out'), 'out');
  const explained = board.explanations ?? {};
  const written = (explanation: Explanation | undefined, derived: readonly Sentence[]) => (explanation === undefined ? derived : [sentenceOf(explanation.text, explanation.isAssumed)]);
  return [
    columnOf('What comes in', written(explained.in, comesIn), WRITE_A_CONNECTOR),
    columnOf('What it makes', written(explained.makes, makes), NO_POWER_OUTPUT),
    columnOf('What goes out', written(explained.out, goesOut), WRITE_A_CONNECTOR),
  ];
}

function placeBoard(graphviz: Graphviz, board: Board, purpose: PlacedPurpose, showsOrigin: boolean, hasAssumptionInside: boolean): PlacedLevel {
  const title = board.root.title;
  const count = board.componentCount;
  const boardLines: BlockLine[] = [{ text: `${count} component${count === 1 ? '' : 's'}`, kind: 'small' }, ...(hasAssumptionInside ? [assumptionInsideLine] : [])];
  const outsides = board.outsideBoxes.map((box) => ({ box, name: outsideName(box), lines: outsideLines(box, showsOrigin) }));
  const size = sizeOf;
  const kindOf = (box: OutsideBox): Kind => (isPowerEntry(board, box) ? 'power' : 'signal');
  const edges = outsides.map(({ box }, index) => (box.direction === 'out' ? `  b -- o${index}` : `  o${index} -- b`) + ` [label=${JSON.stringify(linkLabel(box, kindOf(box)))}];`);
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
  const boardBox = placed(0, title, boardLines);
  const outsideBoxes = outsides.map(({ name, lines }, index) => placed(index + 1, name, lines));
  const links = (json.edges ?? []).map((edge, index): PlacedLink => {
    const { box, name } = outsides[index]!;
    const [from, to] = box.direction === 'out' ? [boardBox, outsideBoxes[index]!] : [outsideBoxes[index]!, boardBox];
    const points = squaredBetween(from, to, edge.pos.split(' ').map((point) => flip(pair(point))));
    const label = middleOf(points);
    const toward = box.direction === 'both' ? [title, name] : box.direction === 'in' ? [title] : [name];
    const kind = kindOf(box);
    return { ...strokeOf(box, kind), blocks: box.direction === 'out' ? [title, name] : [name, title], arrowheads: toward, points, text: linkLabel(box, kind), signalLabel: signalLabelOf(box), lines: wrapLabel(signalNameParts(box), lengthOf(points)), kindLine: kindLineOf(kind, box), outside: box.reference, ...(label ? { label } : {}) };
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
    exchangeSubjects: [],
    fileList: links.map((link, index) => listRow(link.blocks, outsides[index]!.box, link.kind)),
    legend: ['board', ...legendOf([], outsides, links, [])],
    exchangesCaption: 'Exchanges (0)',
  };
}

function placeWithBelow(graphviz: Graphviz, level: Level, purpose: PlacedPurpose, board: Board | undefined, showsOrigin: boolean): PlacedLevel[] {
  const below = level.blocks.map((block) => ({ block, levels: block.inside ? placeWithBelow(graphviz, block.inside, purpose, undefined, showsOrigin) : [] }));
  const opensOntoAssumption = below.filter(({ block, levels }) => block.inside && block.inside.blocks.length > 0 && levels.some(showsAssumption));
  const placed = place(graphviz, withAssumptionsInside(level, new Set(opensOntoAssumption.map(({ block }) => block.name))), purpose, board, showsOrigin);
  return [placed, ...below.flatMap(({ levels }) => levels)];
}

export async function placeLevels(board: Board): Promise<PlacedLevel[]> {
  const graphviz = await Graphviz.load();
  const purpose = purposeOf(board);
  const variant = (showsOrigin: boolean) => {
    const levels = placeWithBelow(graphviz, board.root, purpose, board, showsOrigin);
    return [placeBoard(graphviz, board, purpose, showsOrigin, levels.some(showsAssumption)), ...levels].map(withAssumptionEntry);
  };
  const withOrigin = variant(true);
  return variant(false).map((level, position) => ({ ...level, withOrigin: withOrigin[position]! }));
}
