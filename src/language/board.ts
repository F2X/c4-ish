import { type Schematic, readSchematic } from './schematic.ts';

export interface Component {
  readonly reference: string;
  readonly value: string;
}

export interface Block {
  readonly name: string;
  readonly components: readonly Component[];
  readonly inside?: Level;
}

export interface Level {
  readonly path: readonly string[];
  readonly blocks: readonly Block[];
}

export interface Board {
  readonly name: string;
  readonly format: number;
  readonly marks: readonly string[];
  readonly root: Level;
}

export const OUTSIDE_SUB_SHEETS = 'Outside sub-sheets';

const KICAD_9_FORMAT = 20250114;
const KICAD_10_FORMAT = 20260306;

function formatMarks(format: number): string[] {
  if (format < KICAD_9_FORMAT || format > KICAD_10_FORMAT) {
    throw new Error(`Unsupported KiCad file format ${format}: supported are KiCad 9 (${KICAD_9_FORMAT}) to KiCad 10 (${KICAD_10_FORMAT})`);
  }
  return format > KICAD_9_FORMAT && format < KICAD_10_FORMAT ? ['Development version'] : [];
}

const isComponentReference = (reference: string) => !reference.startsWith('#');

class SheetReader {
  readonly #sources: ReadonlyMap<string, string>;
  readonly #schematics = new Map<string, Schematic>();

  constructor(sources: ReadonlyMap<string, string>) {
    this.#sources = sources;
  }

  schematic(fileName: string): Schematic {
    const cached = this.#schematics.get(fileName);
    if (cached) return cached;
    const source = this.#sources.get(fileName);
    if (source === undefined) throw new Error(`Sheet file ${fileName} is missing`);
    const schematic = readSchematic(source);
    this.#schematics.set(fileName, schematic);
    return schematic;
  }

  ownComponents(schematic: Schematic, instancePath: string): Component[] {
    const byReference = new Map<string, Component>();
    for (const symbol of schematic.symbols) {
      const instance = symbol.instances.find((candidate) => candidate.path === instancePath);
      if (instance && isComponentReference(instance.reference)) {
        byReference.set(instance.reference, { reference: instance.reference, value: symbol.value });
      }
    }
    return [...byReference.values()];
  }

  allComponents(schematic: Schematic, instancePath: string): Component[] {
    return [
      ...this.ownComponents(schematic, instancePath),
      ...schematic.sheets.flatMap((sheet) =>
        this.allComponents(this.schematic(sheet.fileName), `${instancePath}/${sheet.uuid}`),
      ),
    ];
  }

  level(schematic: Schematic, instancePath: string, path: readonly string[]): Level {
    const sheetBlocks: Block[] = schematic.sheets.map((sheet) => {
      const sheetSchematic = this.schematic(sheet.fileName);
      const sheetPath = `${instancePath}/${sheet.uuid}`;
      return {
        name: sheet.name,
        components: this.allComponents(sheetSchematic, sheetPath),
        inside: this.level(sheetSchematic, sheetPath, [...path, sheet.name]),
      };
    });
    if (sheetBlocks.length === 0) return { path, blocks: [] };
    const outside = this.ownComponents(schematic, instancePath);
    return { path, blocks: outside.length > 0 ? [...sheetBlocks, { name: OUTSIDE_SUB_SHEETS, components: outside }] : sheetBlocks };
  }
}

export function buildBoard(name: string, rootFileName: string, sources: ReadonlyMap<string, string>): Board {
  const reader = new SheetReader(sources);
  const schematic = reader.schematic(rootFileName);
  const root = reader.level(schematic, `/${schematic.uuid}`, [name]);
  const blocks = root.blocks.length > 0 ? root.blocks : [{ name: OUTSIDE_SUB_SHEETS, components: reader.ownComponents(schematic, `/${schematic.uuid}`) }];
  return { name, format: schematic.format, marks: formatMarks(schematic.format), root: { path: root.path, blocks } };
}

export function openBlock(level: Level, blockName: string): Level {
  const inside = level.blocks.find((block) => block.name === blockName)?.inside;
  if (!inside) throw new Error(`Block ${blockName} cannot be opened from ${pathLabel(level)}`);
  return inside;
}

export function goUp(board: Board, level: Level): Level {
  let parent = board.root;
  for (const name of level.path.slice(1, -1)) parent = openBlock(parent, name);
  return parent;
}

export const pathLabel = (level: Level) => level.path.join(' › ');
