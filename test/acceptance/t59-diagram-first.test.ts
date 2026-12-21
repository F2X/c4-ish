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

  it('should fold the side panel behind a "Details" button that says whether it is open, give its width to the diagram, and open it when a link is clicked, when a level is opened', async () => {
    const css = await stylesheet();
    const source = await view();

    assert.match(source, /let showsDetails = false;/);
    assert.match(source, /\u2630 Details/);
    assert.match(source, /setAttribute\('aria-expanded', String\(showsDetails\)\)/);
    assert.match(source, /side\.hidden = !showsDetails;/);
    assert.match(source, /if \(selection\) showsDetails = true;/);
    assert.match(declarationsOf(css, 'main.is-folded'), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  });

  it('should show what a block holds in a popover next to it while the pointer or the focus is on it, keep it open while the pointer moves into it, close it with Escape, and leave the click to open the block, when the blocks level is opened', async () => {
    const css = await stylesheet();
    const source = await view();

    assert.match(source, /popover: 'manual'/);
    for (const event of ['mouseenter', 'mouseleave', 'focus', 'blur']) assert.match(source, new RegExp(`addEventListener\\('${event}'`), event);
    assert.match(source, /key === 'Escape'/);
    assert.match(source, /asButton\(group, `Open \$\{block\.name\}`, \(\) => go\(/);
    assert.doesNotMatch(source, /element\('h2', 'Blocks'\)/);
    assert.match(declarationsOf(css, '.block-popover'), /max-width/);
  });

  it('should open the level the address names after its #, fall back to the board and its outside for a name it does not know, and write the level opened into the address so Back and a shared link work, when the page is loaded or a level is opened', async () => {
    const source = await view();

    assert.match(source, /location\.hash\.slice\(1\)\.split\('\/'\)/);
    assert.match(source, /map\(decodeURIComponent\)/);
    assert.match(source, /target\.map\(encodeURIComponent\)\.join\('\/'\)/);
    assert.match(source, /history\.pushState\(/);
    assert.match(source, /addEventListener\('popstate'/);
    assert.match(source, /levelAt\(named\) === undefined \? \[\] : named/);
  });

  it('should show a line to write as code and link to the page that explains the blocks text, when a column of the board and its outside has nothing written yet', async () => {
    const source = await view();

    assert.match(source, /notice\.split\('`'\)/);
    assert.match(source, /element\('code', part\)/);
    assert.match(source, /https:\/\/f2x\.github\.io\/c4-ish\/reference\/blocks-text\//);
    assert.match(source, /How to write it \u203a/);
  });
});
