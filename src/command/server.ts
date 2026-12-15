import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import type { Board } from '../language/board.ts';
import { type PlacedLevel, placeLevels } from './layout.ts';
import { startProject } from './project-folder.ts';

export interface ServedProject {
  readonly url: string;
  readonly changed: () => Promise<void>;
  readonly close: () => Promise<void>;
}

interface View {
  readonly board: Board;
  readonly levels: readonly PlacedLevel[];
}

const PAGE_FOLDER = join(import.meta.dirname, '..', 'page');
const REFRESH_DELAY_MS = 150;

async function viewOf(folder: string, projectName: string): Promise<View> {
  const board = await startProject(folder, projectName);
  return { board, levels: await placeLevels(board) };
}

function send(response: ServerResponse, status: number, type: string, body: string): void {
  response.writeHead(status, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' });
  response.end(body);
}

export async function serveProject(folder: string, projectName: string, port: number): Promise<ServedProject> {
  let view = await viewOf(folder, projectName);
  const listeners = new Set<ServerResponse>();

  const server = createServer(async (request, response) => {
    const route = new URL(request.url ?? '/', 'http://localhost').pathname;
    try {
      if (route === '/') return send(response, 200, 'text/html', await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8'));
      if (route === '/view.js') {
        return send(response, 200, 'text/javascript', stripTypeScriptTypes(await readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8')));
      }
      if (route === '/api/view') return send(response, 200, 'application/json', JSON.stringify(view));
      if (route === '/api/events') {
        response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
        response.write(': connected\n\n');
        listeners.add(response);
        request.on('close', () => listeners.delete(response));
        return;
      }
      send(response, 404, 'text/plain', `Nothing at ${route}`);
    } catch (error) {
      send(response, 500, 'text/plain', String(error));
    }
  });

  const changed = async () => {
    view = await viewOf(folder, projectName);
    for (const listener of listeners) listener.write('event: changed\ndata: {}\n\n');
  };

  let pending: NodeJS.Timeout | undefined;
  const watcher = watch(folder, (_, fileName) => {
    if (fileName !== `${projectName}.blocks` && !fileName?.endsWith('.kicad_sch')) return;
    clearTimeout(pending);
    pending = setTimeout(() => changed().catch((error: unknown) => console.error(`c4-ish: ${String(error)}`)), REFRESH_DELAY_MS);
  });

  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  const { port: chosen } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${chosen}/`,
    changed,
    close: async () => {
      clearTimeout(pending);
      watcher.close();
      for (const listener of listeners) listener.end();
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    },
  };
}
