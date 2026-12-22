import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import type { Board } from '../language/board.ts';
import { NetlistRefused } from '../language/netlist.ts';
import { openProject, startProject } from './project-folder.ts';
import { PAGE_FOLDER, type View, pageScript, refusalPage, viewOf } from './static-page.ts';

export interface ServedProject {
  readonly url: string;
  readonly changed: () => Promise<void>;
  readonly close: () => Promise<void>;
}

const REFRESH_DELAY_MS = 150;

export interface Opened {
  readonly folder: string;
  readonly name: string;
  readonly open: () => Promise<Board>;
  readonly start: () => Promise<Board>;
  readonly watches: (fileName: string) => boolean;
}

function send(response: ServerResponse, status: number, type: string, body: string): void {
  response.writeHead(status, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' });
  response.end(body);
}

export const serveProject = (folder: string, projectName: string, port: number): Promise<ServedProject> =>
  serveOpened({ folder, name: projectName, open: () => openProject(folder, projectName), start: () => startProject(folder, projectName), watches: (fileName) => fileName.endsWith('.kicad_sch') }, port);

export async function serveOpened(opened: Opened, port: number): Promise<ServedProject> {
  const { folder, name: projectName } = opened;
  const servedView = async (): Promise<View | NetlistRefused> => {
    try {
      return await viewOf(await opened.start());
    } catch (error) {
      if (error instanceof NetlistRefused) return error;
      throw error;
    }
  };
  let view = await servedView();
  const listeners = new Set<ServerResponse>();

  const server = createServer(async (request, response) => {
    const route = new URL(request.url ?? '/', 'http://localhost').pathname;
    try {
      if (view instanceof NetlistRefused) return send(response, 200, 'text/html', await refusalPage(view.message));
      if (route === '/') return send(response, 200, 'text/html', await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8'));
      if (route === '/view.js') {
        return send(response, 200, 'text/javascript', await pageScript());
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
    view = await servedView();
    for (const listener of listeners) listener.write('event: changed\ndata: {}\n\n');
  };

  let pending: NodeJS.Timeout | undefined;
  const watcher = watch(folder, (_, fileName) => {
    if (fileName !== `${projectName}.blocks` && !(fileName && opened.watches(fileName))) return;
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
