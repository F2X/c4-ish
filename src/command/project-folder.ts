import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { type Board, buildBoard } from '../language/board.ts';

const PROJECT_EXTENSION = '.kicad_pro';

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

export async function openProject(folder: string, projectName?: string): Promise<Board> {
  const name = projectName ?? (await soleProject(folder));
  const rootSchematic = await readFile(join(folder, `${name}.kicad_sch`), 'utf8');
  return buildBoard(name, rootSchematic);
}
