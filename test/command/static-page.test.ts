import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject } from '../../src/command/project-folder.ts';
import { staticPage, viewOf } from '../../src/command/static-page.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);
const cli = join(import.meta.dirname, '..', '..', 'src', 'command', 'cli.ts');
const embeddedViews = (html: string) => JSON.parse(html.match(/<script type="application\/json" id="c4-ish-views">(.*?)<\/script>/s)![1]!) as Record<string, { board: { name: string } }>;

describe('staticPage', () => {
  it('should embed each placed view and the page script, with no script to fetch, when two projects are built into one page', async () => {
    const views = { 'ecc83-pp': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp')), 'ecc83-pp_v2': await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp_v2')) };

    const html = await staticPage(views);

    assert.deepEqual(Object.entries(embeddedViews(html)).map(([name, view]) => [name, view.board.name]), [['ecc83-pp', 'ecc83-pp'], ['ecc83-pp_v2', 'ecc83-pp_v2']]);
    assert.doesNotMatch(html, /<script[^>]* src=/);
    assert.match(html, /<meta charset="utf-8">/);
  });
});

describe('c4-ish --static', () => {
  it('should write the static page and leave the project folder untouched when the command is run with --static', async () => {
    const out = join(await mkdtemp(join(tmpdir(), 'c4-ish-static-')), 'ecc83-pp.html');
    const before = await readdir(fixture('ecc83'));

    const run = spawnSync(process.execPath, [cli, fixture('ecc83'), 'ecc83-pp', '--static', out], { encoding: 'utf8' });

    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(Object.keys(embeddedViews(await readFile(out, 'utf8'))), ['ecc83-pp']);
    assert.deepEqual(await readdir(fixture('ecc83')), before);
  });
});
