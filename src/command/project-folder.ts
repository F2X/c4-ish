import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type Board, buildBoard } from '../language/board.ts';
import { draftBlocksText } from '../language/blocks-text.ts';

const PROJECT_EXTENSION = '.kicad_pro';
const SCHEMATIC_EXTENSION = '.kicad_sch';
const BLOCKS_EXTENSION = '.blocks';

async function readBlocksFile(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

async function readSchematics(folder: string): Promise<Map<string, string>> {
  const entries = (await readdir(folder)).filter((entry) => entry.endsWith(SCHEMATIC_EXTENSION));
  return new Map(await Promise.all(entries.map(async (entry) => [entry, await readFile(join(folder, entry), 'utf8')] as const)));
}

export async function listProjects(folder: string): Promise<string[]> {
  const entries = await readdir(folder);
  return entries
    .filter((entry) => entry.endsWith(PROJECT_EXTENSION))
    .map((entry) => entry.slice(0, -PROJECT_EXTENSION.length))
    .sort();
}

async function soleProject(folder: string): Promise<string> {
  const projects = await listProjects(folder);
  if (projects.length !== 1) {
    throw new Error(`${folder} holds ${projects.length} projects (${projects.join(', ')}): name the one to open`);
  }
  return projects[0]!;
}

export async function openProject(folder: string, projectName?: string, blocksText?: string): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const text = blocksText ?? (await readBlocksFile(join(folder, `${name}${BLOCKS_EXTENSION}`)));
  return buildBoard(name, `${name}${SCHEMATIC_EXTENSION}`, await readSchematics(folder), text);
}

export async function startProject(folder: string, projectName?: string): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const board = await openProject(folder, name);
  const path = join(folder, `${name}${BLOCKS_EXTENSION}`);
  if ((await readBlocksFile(path)) === undefined) await writeFile(path, draftBlocksText(board), { flag: 'wx' });
  return board;
}
