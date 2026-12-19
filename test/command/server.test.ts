import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { serveProject } from '../../src/command/server.ts';
import { copyFixture } from '../support/kicad-edit.ts';

interface Placed {
  readonly path: readonly string[];
  readonly blocks: readonly { readonly name: string; readonly x: number; readonly y: number }[];
}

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
});
