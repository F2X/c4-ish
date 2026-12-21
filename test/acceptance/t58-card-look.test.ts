import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';

const TINTS = {
  power: { light: '#fdf0dc', dark: '#3b2b14' },
  signal: { light: '#e3eefb', dark: '#16283c' },
  drive: { light: '#f6e3e3', dark: '#3a1f1f' },
  interface: { light: '#ece7fb', dark: '#2a2440' },
};

const page = async () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const view = async () => readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8');
const stylesheet = async () => (await page()).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');
const themeBlocks = (css: string) => [...css.matchAll(/(:root[^{]*)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ isDark: selector!.includes('dark') || selector!.includes('light"])'), body: body! }));
const variableIn = (body: string, name: string) => body.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();

describe('cards that read like a finished diagram', () => {
  it('should fill a block with the light tint of its category, in both themes, on top of its word and pictogram, when the page is opened', async () => {
    const css = await stylesheet();
    const source = await view();
    const markup = await page();

    for (const [category, tint] of Object.entries(TINTS)) {
      const blocks = themeBlocks(css);
      assert.deepEqual(blocks.filter((block) => !block.isDark).map((block) => variableIn(block.body, `tint-${category}`)), [tint.light], category);
      assert.deepEqual(blocks.filter((block) => block.isDark).map((block) => variableIn(block.body, `tint-${category}`)), [tint.dark, tint.dark], category);
      assert.match(declarationsOf(css, `.category-${category} rect.box`), new RegExp(`fill:\\s*var\\(--tint-${category}\\)`), category);
      assert.match(markup.match(new RegExp(`<li data-legend="${category}">(.*?)</li>`, 's'))?.[1] ?? '', new RegExp(`class="sample[^"]*category-${category}[^"]*".*?<rect class="box"`, 's'), category);
    }
    assert.match(source, /`category-\$\{block\.category\.name\}`|`category-\$\{placedBlock\.category\.name\}`/);
    assert.match(source, /class: 'box'/);
  });

  it('should draw the pictogram of its category faintly in the lower right corner of a block, out of the way of clicks and screen readers, when the page is opened', async () => {
    const css = await stylesheet();
    const source = await view();

    const opacity = Number(declarationsOf(css, '.watermark').match(/opacity:\s*([\d.]+)/)?.[1]);
    assert.ok(opacity > 0 && opacity <= 0.2, String(opacity));
    assert.match(declarationsOf(css, '.watermark'), /pointer-events:\s*none/);
    assert.match(source, /class: 'watermark', 'aria-hidden': 'true'/);
  });

  it('should lift blocks with a soft shadow that grows under the pointer, dot the canvas with a grid and shade the inside of the board frame, in both themes, when the page is opened', async () => {
    const css = await stylesheet();
    const blocks = themeBlocks(css);

    assert.match(declarationsOf(css, '.block rect.box'), /filter:\s*drop-shadow\([^;]*var\(--shadow\)/);
    assert.match(declarationsOf(css, '.block.can-open:hover rect.box'), /filter:\s*drop-shadow/);
    assert.match(declarationsOf(css, '.canvas'), /background-image:\s*radial-gradient\(var\(--grid\)/);
    assert.match(declarationsOf(css, '.board-frame rect'), /fill:\s*var\(--frame-fill\)/);
    for (const name of ['shadow', 'grid', 'frame-fill']) {
      assert.equal(blocks.filter((block) => !block.isDark && variableIn(block.body, name) !== undefined).length, 1, name);
      assert.equal(blocks.filter((block) => block.isDark && variableIn(block.body, name) !== undefined).length, 2, name);
    }
  });
});
