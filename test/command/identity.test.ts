import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { serveProject } from '../../src/command/server.ts';
import { PAGE_FOLDER, staticPage, viewOf } from '../../src/command/static-page.ts';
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

const page = () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const themes = async () => [...(await page()).matchAll(/(:root[^{]*)\{([^{}]*)\}/g)].map(([, , body]) => body!);
const variable = (body: string, name: string) => body.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))![1]!;
const luminance = (colour: string) =>
  [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255).map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index]!, 0);
const contrast = (one: string, other: string) => {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
};

describe('colours of the page', () => {
  it('should keep every text at 4.5:1 and every stroke at 3:1 on each background, when the page is read in any theme', async () => {
    const blocks = await themes();

    const tooLow = blocks.flatMap((body) => {
      const backgrounds = ['bg', 'surface', 'tint-power', 'tint-signal', 'tint-drive', 'tint-interface'];
      return backgrounds.flatMap((background) =>
        ([['text', 4.5], ['muted', 4.5], ['accent', 4.5], ['line', 3], ['block-border', 3], ['power', 3], ['signal', 3]] as const)
          .filter(([ink, floor]) => contrast(variable(body, ink), variable(body, background)) < floor)
          .map(([ink]) => `${ink} on ${background}`),
      );
    });

    assert.equal(blocks.length, 3);
    assert.deepEqual(tooLow, []);
  });

  it('should show the c4-ish mark as its icon, drawn inside the page, when the page is opened', async () => {
    assert.match(await page(), /<link rel="icon" href="data:image\/svg\+xml,[^"]*aria-label='c4-ish'/);
  });
});

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...path: string[]) => readFile(join(ROOT, ...path), 'utf8');

describe('identity of the docs', () => {
  it('should give the site the c4-ish mark, logo and fonts from the repository, when it is built', async () => {
    const config = await read('site', 'astro.config.mjs');
    const styles = await read('site', 'src', 'styles', 'identity.css');

    assert.match(await read('site', 'public', 'favicon.svg'), /aria-label="c4-ish"/);
    assert.match(config, /logo:\s*\{[^}]*logo-light\.svg[^}]*replacesTitle:\s*true/);
    assert.match(config, /customCss:\s*\['\.\/src\/styles\/identity\.css'\]/);
    assert.match(styles, /url\('\.\.\/\.\.\/\.\.\/src\/page\/fonts\/Newsreader-latin\.woff2'\)/);
    assert.doesNotMatch(styles, REMOTE_RESOURCE);
  });

  it('should head the README with the banner of the theme of the reader, named c4-ish, when it is read', async () => {
    const readme = await read('README.md');

    assert.match(readme, /<source media="\(prefers-color-scheme: dark\)" srcset="docs\/images\/banner-dark\.svg">\s*<img alt="c4-ish" src="docs\/images\/banner-light\.svg"/);
    for (const theme of ['light', 'dark']) assert.doesNotMatch(await read('docs', 'images', `banner-${theme}.svg`), /<text|href="http/);
  });
});
