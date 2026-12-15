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

export function buildBoard(name: string, rootSchematic: string): Board {
  const schematic = readSchematic(rootSchematic);
  return {
    name,
    format: schematic.format,
    marks: [],
    root: { blocks: schematic.sheets.map((sheet) => ({ name: sheet.name })) },
  };
}
