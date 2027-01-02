import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { serveProject } from '../../src/command/server.ts';
import { staticPage, viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);
const embeddedFonts = (html: string) => [...html.matchAll(/@font-face\{font-family:'([^']+)';[^}]*src:url\(data:font\/woff2;base64,[^)]{1000,}\)/g)].map(([, family]) => family);
const FACES = ['Newsreader', 'Hanken Grotesk', 'Newsreader', 'Hanken Grotesk'];
const REMOTE_RESOURCE = /url\(\s*["']?(https?:)?\/\/|<link[^>]+href=["'](https?:)?\/\/|@import/;

describe('fonts of the page', () => {
  it('should carry Newsreader and Hanken Grotesk inside the static page, with no remote resource, when it is built', async () => {
    const views = { 'ecc83-pp': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp')) };

    const html = await staticPage(views);

    assert.deepEqual(embeddedFonts(html), FACES);
    assert.doesNotMatch(html, REMOTE_RESOURCE);
  });

  it('should carry the same fonts inside the served page, with no remote resource, when a project is served', async () => {
    const server = await serveProject(await copyFixture('ecc83'), 'ecc83-pp', 0);

    const html = await (await fetch(server.url)).text();
    await server.close();

    assert.deepEqual(embeddedFonts(html), FACES);
    assert.doesNotMatch(html, REMOTE_RESOURCE);
  });
});
