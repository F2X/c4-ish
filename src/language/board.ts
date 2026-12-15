import { readSchematic } from './schematic.ts';

export interface Block {
  readonly name: string;
}

export interface Level {
  readonly blocks: readonly Block[];
}

export interface Board {
  readonly name: string;
  readonly format: number;
  readonly marks: readonly string[];
  readonly root: Level;
}

const KICAD_9_FORMAT = 20250114;
const KICAD_10_FORMAT = 20260306;

function formatMarks(format: number): string[] {
  if (format < KICAD_9_FORMAT || format > KICAD_10_FORMAT) {
    throw new Error(`Unsupported KiCad file format ${format}: supported are KiCad 9 (${KICAD_9_FORMAT}) to KiCad 10 (${KICAD_10_FORMAT})`);
  }
  return format > KICAD_9_FORMAT && format < KICAD_10_FORMAT ? ['Development version'] : [];
}

export function buildBoard(name: string, rootSchematic: string): Board {
  const schematic = readSchematic(rootSchematic);
  return {
    name,
    format: schematic.format,
    marks: formatMarks(schematic.format),
    root: { blocks: schematic.sheets.map((sheet) => ({ name: sheet.name })) },
  };
}
