#!/usr/bin/env node
import { stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { NetlistRefused } from '../language/netlist.ts';
import { NETLIST_EXTENSION, listProjects, openProject, openedNetlist, startProject } from './project-folder.ts';
import { type Opened, serveOpened } from './server.ts';
import { refusalPage, staticPage, viewOf } from './static-page.ts';

const USAGE = 'Usage: c4-ish <KiCad project folder> [project] | <netlist.net> [--port <number> | --static <page.html>]';

function fail(message: string): never {
  console.error(`c4-ish: ${message}\n${USAGE}`);
  process.exit(1);
}

async function main(argv: readonly string[]): Promise<void> {
  const positional = argv.filter((argument, index) => !argument.startsWith('--') && argv[index - 1] !== '--port' && argv[index - 1] !== '--static');
  const portIndex = argv.indexOf('--port');
  const port = portIndex >= 0 ? Number(argv[portIndex + 1]) : 0;
  if (Number.isNaN(port)) fail('--port expects a number');
  const input = resolve(positional[0] ?? '.');
  if (input.endsWith(NETLIST_EXTENSION)) {
    const isFile = await stat(input).then((entry) => entry.isFile(), () => false);
    if (!isFile) fail(`${input} is not a file`);
    return show(argv, port, openedNetlist(input));
  }
  const folder = input;
  const isFolder = await stat(folder).then((entry) => entry.isDirectory(), () => false);
  if (!isFolder) fail(`${folder} is not a folder`);

  const projects = await listProjects(folder);
  const requested = positional[1];
  if (projects.length === 0) fail(`${folder} holds no KiCad project (.kicad_pro)`);
  if (requested !== undefined && !projects.includes(requested)) fail(`${folder} holds no project ${requested}: ${projects.join(', ')}`);
  if (requested === undefined && projects.length > 1) {
    fail(`${folder} holds ${projects.length} projects: ${projects.join(', ')}. Name one, for example: c4-ish ${positional[0] ?? '.'} ${projects[0]}`);
  }
  const project = requested ?? projects[0]!;
  return show(argv, port, { folder, name: project, open: () => openProject(folder, project), start: () => startProject(folder, project), watches: (fileName) => fileName.endsWith('.kicad_sch') });
}

async function show(argv: readonly string[], port: number, opened: Opened): Promise<void> {
  const project = opened.name;
  const staticIndex = argv.indexOf('--static');
  if (staticIndex >= 0) {
    const out = argv[staticIndex + 1];
    if (!out) fail('--static expects the path of the page to write');
    const page = await opened.open().then(
      async (board) => staticPage({ [project]: await viewOf(board) }),
      (error: unknown) => (error instanceof NetlistRefused ? refusalPage(error.message) : Promise.reject(error)),
    );
    await writeFile(out, page);
    console.log(`c4-ish: ${project} written to ${resolve(out)}`);
    return;
  }

  const served = await serveOpened(opened, port);
  console.log(`c4-ish: ${project} served at ${served.url}, open it in your browser (Ctrl+C to stop)`);
  process.on('SIGINT', () => served.close().finally(() => process.exit(0)));
}

main(process.argv.slice(2)).catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
