#!/usr/bin/env node
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { listProjects } from './project-folder.ts';
import { serveProject } from './server.ts';

const USAGE = 'Usage: c4-ish <KiCad project folder> [project] [--port <number>]';

function fail(message: string): never {
  console.error(`c4-ish: ${message}\n${USAGE}`);
  process.exit(1);
}

async function main(argv: readonly string[]): Promise<void> {
  const positional = argv.filter((argument, index) => !argument.startsWith('--') && argv[index - 1] !== '--port');
  const portIndex = argv.indexOf('--port');
  const port = portIndex >= 0 ? Number(argv[portIndex + 1]) : 0;
  if (Number.isNaN(port)) fail('--port expects a number');
  const folder = resolve(positional[0] ?? '.');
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

  const served = await serveProject(folder, project, port);
  console.log(`c4-ish: ${project} served at ${served.url}, open it in your browser (Ctrl+C to stop)`);
  process.on('SIGINT', () => served.close().finally(() => process.exit(0)));
}

main(process.argv.slice(2)).catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
