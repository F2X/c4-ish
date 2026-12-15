import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type Board, type SavedComponent, buildBoard } from '../language/board.ts';
import { draftBlocksText } from '../language/blocks-text.ts';

const PROJECT_EXTENSION = '.kicad_pro';
const SCHEMATIC_EXTENSION = '.kicad_sch';
const BLOCKS_EXTENSION = '.blocks';
const STATE_FOLDER = '.c4-ish';

interface SavedState {
  readonly textHash: string;
  readonly components: readonly SavedComponent[] | null;
}

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex');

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

export async function openProject(folder: string, projectName?: string, blocksText?: string, saved?: readonly SavedComponent[]): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const text = blocksText ?? (await readBlocksFile(join(folder, `${name}${BLOCKS_EXTENSION}`)));
  return buildBoard(name, `${name}${SCHEMATIC_EXTENSION}`, await readSchematics(folder), text, saved);
}

async function writeState(folder: string, name: string, state: SavedState): Promise<void> {
  await mkdir(join(folder, STATE_FOLDER), { recursive: true });
  await writeFile(join(folder, STATE_FOLDER, `${name}.json`), `${JSON.stringify(state, null, 2)}\n`);
}

async function readState(folder: string, name: string): Promise<SavedState | undefined> {
  const text = await readBlocksFile(join(folder, STATE_FOLDER, `${name}.json`));
  return text === undefined ? undefined : (JSON.parse(text) as SavedState);
}

export async function startProject(folder: string, projectName?: string): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const path = join(folder, `${name}${BLOCKS_EXTENSION}`);
  const text = await readBlocksFile(path);
  if (text === undefined) {
    const board = await openProject(folder, name);
    const draft = draftBlocksText(board);
    await writeFile(path, draft, { flag: 'wx' });
    await writeState(folder, name, { textHash: hashOf(draft), components: null });
    return board;
  }
  const state = await readState(folder, name);
  if (state?.textHash !== hashOf(text)) {
    const board = await openProject(folder, name, text);
    await writeState(folder, name, { textHash: hashOf(text), components: board.inventory });
    return board;
  }
  return openProject(folder, name, text, state.components ?? undefined);
}
