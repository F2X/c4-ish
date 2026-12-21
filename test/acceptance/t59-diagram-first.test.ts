import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';

const page = async () => readFile(join(PAGE_FOLDER, 'index.html'), 'utf8');
const view = async () => readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8');
const stylesheet = async () => (await page()).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');

describe('the diagram comes first', () => {
  it('should dock the legend in the lower right corner of the diagram, in view while the page scrolls, and draw none when the level has nothing to explain, when a level is opened', async () => {
    const css = await stylesheet();
    const source = await view();

    const docked = declarationsOf(css, '.stage .legend');
    assert.match(docked, /position:\s*sticky/);
    assert.match(docked, /bottom:\s*1rem/);
    assert.match(docked, /margin-left:\s*auto/);
    assert.doesNotMatch(source, /side\.append\(legend\)/);
    assert.match(source, /legend\.querySelector\('li'\)/);
  });
});
