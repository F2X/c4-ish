import { Graphviz } from '@hpcc-js/wasm-graphviz';
import type { Board, Level, Link } from '../language/board.ts';

export interface PlacedBlock {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PlacedLink {
  readonly blocks: readonly [string, string];
  readonly points: readonly (readonly [number, number])[];
  readonly text: string;
  readonly label?: readonly [number, number];
}

export interface PlacedSupply {
  readonly net: string;
  readonly blocks: readonly [string, string];
  readonly points: readonly (readonly [number, number])[];
  readonly end?: readonly [number, number];
  readonly label?: readonly [number, number];
}

export interface PlacedLevel {
  readonly path: readonly string[];
  readonly width: number;
  readonly height: number;
  readonly blocks: readonly PlacedBlock[];
  readonly links: readonly PlacedLink[];
  readonly supplies: readonly PlacedSupply[];
}

interface GraphvizJson {
  readonly bb: string;
  readonly objects?: readonly { readonly _gvid: number; readonly pos: string; readonly width: string; readonly height: string }[];
  readonly edges?: readonly { readonly tail: number; readonly head: number; readonly pos: string }[];
}

const POINTS_PER_INCH = 72;
const BLOCK_HEIGHT = 76;
const blockWidth = (name: string) => Math.max(170, name.length * 8 + 40);

function linkLabel(link: Link): string {
  const names = link.signals.slice(0, 3).join(', ');
  const more = link.signals.length > 3 ? ` +${link.signals.length - 3}` : '';
  const unnamed = link.unnamedSignals > 0 ? `${names ? ' · ' : ''}${link.unnamedSignals} unnamed` : '';
  return `${names}${more}${unnamed}`;
}

const levelsOf = (level: Level): Level[] => [level, ...level.blocks.flatMap((block) => (block.inside ? levelsOf(block.inside) : []))];

function dotOf(level: Level): string {
  const index = new Map(level.blocks.map((block, position) => [block.name, position]));
  const nodes = level.blocks.map(
    (block, position) => `  b${position} [width=${blockWidth(block.name) / POINTS_PER_INCH}, height=${BLOCK_HEIGHT / POINTS_PER_INCH}];`,
  );
  const edges = level.links.map((link) => `  b${index.get(link.blocks[0])} -- b${index.get(link.blocks[1])} [label=${JSON.stringify(linkLabel(link))}];`);
  const supplies = level.supplies.flatMap((supply) =>
    supply.receivers.map((receiver) => `  b${index.get(supply.source)} -- b${index.get(receiver)} [label=${JSON.stringify(supply.net)}, dir=forward];`),
  );
  return ['graph {', '  graph [rankdir=LR, nodesep=0.7, ranksep=0.8];', '  node [shape=box, fixedsize=true, label=""];',
    '  edge [fontsize=11, fontname="sans-serif"];', ...nodes, ...edges, ...supplies, '}'].join('\n');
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

function place(graphviz: Graphviz, level: Level): PlacedLevel {
  const json = JSON.parse(graphviz.layout(dotOf(level), 'json', 'dot')) as GraphvizJson;
  const [, , width, height] = json.bb.split(',').map(Number) as [number, number, number, number];
  const flip = ([x, y]: [number, number]): [number, number] => [x, height - y];
  const blocks = (json.objects ?? []).map((object): PlacedBlock => {
    const [x, y] = flip(pair(object.pos));
    return { name: level.blocks[object._gvid]!.name, x, y, width: Number(object.width) * POINTS_PER_INCH, height: Number(object.height) * POINTS_PER_INCH };
  });
  const edges = json.edges ?? [];
  const links = edges.slice(0, level.links.length).map(
    (edge, position): PlacedLink => {
      const points = edge.pos.split(' ').map((point) => flip(pair(point)));
      const label = middleOf(points);
      return { blocks: level.links[position]!.blocks, text: linkLabel(level.links[position]!), points, ...(label ? { label } : {}) };
    },
  );
  const receivers = level.supplies.flatMap((supply) => supply.receivers.map((receiver) => ({ net: supply.net, blocks: [supply.source, receiver] as const })));
  const supplies = edges.slice(level.links.length).map((edge, position): PlacedSupply => {
    const parts = edge.pos.split(' ');
    const end = parts[0]?.startsWith('e,') ? flip(pair(parts.shift()!.slice(2))) : undefined;
    const points = parts.map((point) => flip(pair(point)));
    const label = middleOf(points);
    return { ...receivers[position]!, points, ...(end ? { end } : {}), ...(label ? { label } : {}) };
  });
  return { path: level.path, width, height, blocks, links, supplies };
}

export async function placeLevels(board: Board): Promise<PlacedLevel[]> {
  const graphviz = await Graphviz.load();
  return levelsOf(board.root).map((level) => place(graphviz, level));
}
