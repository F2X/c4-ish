import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { type Board, type SummaryLine, buildBoard, buildBoardOf } from '../language/board.ts';
import { netlistDesign } from '../language/netlist.ts';
import type { Opened } from './server.ts';
import { draftBlocksText, readBlocksText } from '../language/blocks-text.ts';
import { type SavedText, savedTextOf } from '../language/saved-text.ts';

const PROJECT_EXTENSION = '.kicad_pro';
export const NETLIST_EXTENSIONS = ['.net', '.kicad_net'];
export const isNetlistFile = (fileName: string) => NETLIST_EXTENSIONS.some((extension) => fileName.endsWith(extension));
const netlistNameOf = (fileName: string) => fileName.slice(0, -NETLIST_EXTENSIONS.find((extension) => fileName.endsWith(extension))!.length);
const SCHEMATIC_EXTENSION = '.kicad_sch';
const BLOCKS_EXTENSION = '.blocks';
const STATE_FOLDER = '.c4-ish';
const NETLIST_STATE_SUFFIX = '.netlist';

export interface FirstFile {
  readonly revision: string;
  readonly date: string;
  readonly content: string;
}

interface SavedState extends SavedText {
  readonly textHash: string;
  readonly isRedrafted?: boolean;
}

type StoredState = SavedState | { readonly textHash: string; readonly components: null };

const firstFilePath = (folder: string, stateName: string, revision: string) => join(folder, STATE_FOLDER, `${stateName}.first-file@${encodeURIComponent(revision)}.json`);

export async function keepFirstFile(folder: string, stateName: string, { revision, date, content }: FirstFile): Promise<void> {
  await mkdir(join(folder, STATE_FOLDER), { recursive: true });
  try {
    await writeFile(firstFilePath(folder, stateName, revision), `${JSON.stringify({ revision, date, content }, null, 2)}\n`, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

function firstFileIn(text: string): Pick<FirstFile, 'date' | 'content'> | undefined {
  try {
    const { date, content } = JSON.parse(text) as Partial<FirstFile>;
    return typeof date === 'string' && typeof content === 'string' ? { date, content } : undefined;
  } catch {
    return undefined;
  }
}

async function withFirstFile(board: Board, folder: string, stateName: string): Promise<Board> {
  const path = firstFilePath(folder, stateName, board.titleBlock.revision);
  const text = await readBlocksFile(path);
  if (text === undefined) return board;
  const first = firstFileIn(text);
  if (first) return { ...board, firstFile: { date: first.date, isChanged: first.content !== board.content } };
  const notRead: SummaryLine = { check: 'First file not read', text: `First file not read: ${STATE_FOLDER}/${basename(path)} is damaged, nothing is compared with it` };
  return { ...board, summary: [...board.summary, notRead] };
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

export async function openProject(folder: string, projectName?: string, blocksText?: string, saved?: SavedText): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const text = blocksText ?? (await readBlocksFile(join(folder, `${name}${BLOCKS_EXTENSION}`)));
  const board = await withFirstFile(buildBoard(name, `${name}${SCHEMATIC_EXTENSION}`, await readSchematics(folder), text, saved), folder, name);
  const netlists = (await readdir(folder)).filter(isNetlistFile).sort();
  if (netlists.length === 0) return board;
  const notRead: SummaryLine = { check: 'Not read', text: `Not read: ${netlists.join(', ')}, the folder is opened as its KiCad project` };
  return { ...board, summary: [...board.summary, notRead] };
}

async function writeState(folder: string, name: string, state: SavedState): Promise<void> {
  await mkdir(join(folder, STATE_FOLDER), { recursive: true });
  await writeFile(join(folder, STATE_FOLDER, `${name}.json`), `${JSON.stringify(state, null, 2)}\n`);
}

async function readState(folder: string, name: string): Promise<StoredState | undefined> {
  const text = await readBlocksFile(join(folder, STATE_FOLDER, `${name}.json`));
  return text === undefined ? undefined : (JSON.parse(text) as StoredState);
}

export async function openNetlist(path: string, blocksText?: string, saved?: SavedText): Promise<Board> {
  const fileName = basename(path);
  const name = netlistNameOf(fileName);
  const text = blocksText ?? (await readBlocksFile(join(dirname(path), `${name}${BLOCKS_EXTENSION}`)));
  const board = buildBoardOf(name, netlistDesign(fileName, await readFile(path, 'utf8')), text, saved);
  return withFirstFile(board, dirname(path), `${name}${NETLIST_STATE_SUFFIX}`);
}

export const openedNetlist = (path: string): Opened => ({
  folder: dirname(path),
  name: netlistNameOf(basename(path)),
  open: () => openNetlist(path),
  start: () => startNetlist(path),
  watches: (fileName) => fileName === basename(path),
  keep: (first) => keepFirstFile(dirname(path), `${netlistNameOf(basename(path))}${NETLIST_STATE_SUFFIX}`, first),
});

export const openedProject = (folder: string, projectName: string): Opened => ({
  folder,
  name: projectName,
  open: () => openProject(folder, projectName),
  start: () => startProject(folder, projectName),
  watches: (fileName) => fileName.endsWith(SCHEMATIC_EXTENSION),
  keep: (first) => keepFirstFile(folder, projectName, first),
});

export const startNetlist = (path: string): Promise<Board> =>
  startOpened(dirname(path), netlistNameOf(basename(path)), (_, blocksText, saved) => openNetlist(path, blocksText, saved), NETLIST_STATE_SUFFIX);

export const startProject = async (folder: string, projectName?: string): Promise<Board> =>
  startOpened(folder, projectName ?? (await soleProject(folder)), (name, blocksText, saved) => openProject(folder, name, blocksText, saved));

const withNotFound = (board: Board, name: string): Board => {
  const notFound: SummaryLine = { check: 'Blocks text not found', text: `Blocks text not found: ${name}${BLOCKS_EXTENSION}, saved at an earlier opening, is drafted again` };
  return { ...board, summary: [...board.summary, notFound] };
};

type Opener = (name: string, blocksText?: string, saved?: SavedText) => Promise<Board>;

async function startOpened(folder: string, name: string, open: Opener, stateSuffix = ''): Promise<Board> {
  const path = join(folder, `${name}${BLOCKS_EXTENSION}`);
  const stateName = `${name}${stateSuffix}`;
  const text = await readBlocksFile(path);
  if (text === undefined) {
    const wasSaved = stateSuffix !== '' && (await readState(folder, stateName)) !== undefined;
    const board = await open(name);
    const draft = draftBlocksText(board);
    await writeFile(path, draft, { flag: 'wx' });
    await writeState(folder, stateName, { textHash: hashOf(draft), isUntouchedDraft: true, components: board.inventory, ...(wasSaved ? { isRedrafted: true } : {}) });
    return wasSaved ? withNotFound(board, name) : board;
  }
  const stored = await readState(folder, stateName);
  const saved = stored?.components ? stored : undefined;
  if (stored?.textHash === hashOf(text)) {
    const board = await open(name, text, saved);
    return 'isRedrafted' in stored && stored.isRedrafted ? withNotFound(board, name) : board;
  }
  const { inventory } = await open(name, text);
  const { blocks, chipLines } = readBlocksText(text);
  const referring = [...blocks, { references: chipLines.map(({ reference }) => reference) }];
  const state: SavedState = { textHash: hashOf(text), ...savedTextOf(referring, inventory, saved) };
  await writeState(folder, stateName, state);
  return open(name, text, state);
}
