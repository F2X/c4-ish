import assert from 'node:assert/strict';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { serveProject } from '../../src/command/server.ts';
import { copyFixture } from '../support/kicad-edit.ts';

interface Placed {
  readonly path: readonly string[];
  readonly blocks: readonly { readonly name: string; readonly x: number; readonly y: number }[];
}

const posted = (address: URL, headers: Record<string, string>, body: string) =>
  new Promise<number>((resolve, reject) => {
    const sent = request(address, { method: 'POST', headers: { 'content-type': 'application/json', ...headers } }, (response) => {
      response.resume();
      resolve(response.statusCode!);
    });
    sent.on('error', reject);
    sent.end(body);
  });

describe('serveProject', () => {
  it('should serve the page and the board with one placed node per block when ecc83-pp is served', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);

    const page = await (await fetch(server.url)).text();
    const view = (await (await fetch(`${server.url}api/view`)).json()) as { board: { name: string }; levels: Placed[] };
    await server.close();

    assert.match(page, /<html lang="en">/);
    assert.equal(view.board.name, 'ecc83-pp');
    assert.deepEqual(view.levels.map((level) => [level.path, level.blocks.map((block) => block.name)]), [[[], ['ECC Push-Pull']], [['ecc83-pp'], ['U1 · ECC83']]]);
  });

  it('should serve the corrected blocks when the blocks text is saved while the project is served', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);
    const file = join(folder, 'ecc83-pp.blocks');

    await writeFile(file, (await readFile(file, 'utf8')).replace('block "U1 · ECC83" proposed', 'block "Ampli"'));
    await server.changed();
    const view = (await (await fetch(`${server.url}api/view`)).json()) as { board: { root: { blocks: { name: string }[] } } };
    await server.close();

    assert.deepEqual(view.board.root.blocks.map((block) => block.name), ['Ampli']);
  });

  it('should serve the page script as JavaScript when the page asks for it', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);

    const response = await fetch(`${server.url}view.js`);
    const script = await response.text();
    await server.close();

    assert.equal(response.headers.get('content-type'), 'text/javascript; charset=utf-8');
    assert.doesNotMatch(script, /: Board\b/);
  });

  it('should write nothing when a first file is posted by another origin, under another host, too large or by another method', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);
    const address = new URL('api/first-file', server.url);
    const body = JSON.stringify({ revision: '0.1', date: '2027-01-01', content: '{}' });

    const statuses = [
      await posted(address, { origin: 'http://elsewhere.test' }, body),
      await posted(address, {}, body),
      await posted(address, { origin: 'http://elsewhere.test', host: 'elsewhere.test' }, body),
      await posted(address, { origin: address.origin }, 'x'.repeat(2_000_000)),
      await posted(address, { origin: address.origin }, '{"revision":1}'),
      (await fetch(address)).status,
    ];
    await server.close();

    assert.deepEqual(statuses, [403, 403, 403, 413, 400, 405]);
    assert.deepEqual((await readdir(join(folder, '.c4-ish'))).filter((name) => name.includes('first-file')), []);
  });

  it('should answer with the reason when the first file cannot be written', async () => {
    const folder = await copyFixture('ecc83');
    const server = await serveProject(folder, 'ecc83-pp', 0);
    const address = new URL('api/first-file', server.url);
    await rm(join(folder, '.c4-ish'), { recursive: true });
    await writeFile(join(folder, '.c4-ish'), 'not a folder');

    const status = await posted(address, { origin: address.origin }, JSON.stringify({ revision: '0.1', date: '2027-01-01', content: '{}' }));
    await server.close();

    assert.equal(status, 500);
  });
});
