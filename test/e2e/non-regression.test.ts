import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { promisify } from 'node:util';
import { copyFixture } from '../support/kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const REPOSITORY = join(import.meta.dirname, '..', '..');
const EXPECTED = join(REPOSITORY, 'test', 'expected', 'e2e');
const isUpdating = process.env['UPDATE_E2E'] === '1';

interface Run {
  readonly name: string;
  readonly fixture: string;
  readonly project: string;
  readonly text?: string;
}

const RUNS: readonly Run[] = [
  { name: 'complex_hierarchy', fixture: 'complex_hierarchy', project: 'complex_hierarchy' },
  { name: 'ecc83-pp', fixture: 'ecc83', project: 'ecc83-pp' },
  { name: 'ecc83-pp_v2', fixture: 'ecc83', project: 'ecc83-pp_v2' },
  { name: 'pic_programmer', fixture: 'pic_programmer', project: 'pic_programmer' },
  { name: 'complex_hierarchy.prototype-text', fixture: 'complex_hierarchy', project: 'complex_hierarchy', text: PROTOTYPE_TEXT },
  { name: 'pic_programmer.living-doc-text', fixture: 'pic_programmer', project: 'pic_programmer', text: LIVING_DOC_PIC_PROGRAMMER_TEXT },
];

interface PageBlock {
  readonly name: string;
  readonly components: readonly { readonly reference: string }[];
  readonly inside?: PageLevel;
}

interface PageLevel {
  readonly path: readonly string[];
  readonly blocks: readonly PageBlock[];
}

interface PageView {
  readonly board: { readonly root: PageLevel; readonly proposal?: PageLevel };
  readonly levels: readonly {
    readonly title: string;
    readonly path: readonly string[];
    readonly blocks: readonly { readonly name: string }[];
    readonly links: readonly { readonly blocks: readonly string[]; readonly text: string }[];
    readonly sharedSignals: readonly { readonly text: string; readonly lines: readonly { readonly block: string }[] }[];
    readonly supplies: readonly { readonly net: string; readonly sources: readonly string[]; readonly receivers: readonly string[] }[];
    readonly outside: readonly { readonly name: string; readonly reference: string }[];
  }[];
}

async function pageOf(run: Run): Promise<PageView> {
  const folder = await copyFixture(run.fixture);
  if (run.text !== undefined) await writeFile(join(folder, `${run.project}.blocks`), run.text);
  const page = join(folder, 'page.html');
  await promisify(execFile)(process.execPath, [join(REPOSITORY, 'src', 'command', 'cli.ts'), folder, run.project, '--static', page]);
  const data = (await readFile(page, 'utf8')).match(/<script type="application\/json" id="c4-ish-views">(.*?)<\/script>/s)![1]!;
  return Object.values(JSON.parse(data) as Record<string, PageView>)[0]!;
}

function componentsByBlock(view: PageView): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const walk = (level: PageLevel) => {
    for (const block of level.blocks) {
      found.set([...level.path, block.name].join(' › '), block.components.map((component) => component.reference));
      if (block.inside) walk(block.inside);
    }
  };
  walk(view.board.root);
  if (view.board.proposal) walk(view.board.proposal);
  return found;
}

function structureOf(view: PageView) {
  const components = componentsByBlock(view);
  return view.levels.map((level) => ({
    level: level.path.join(' › ') || level.title,
    blocks: level.blocks.map((block) => ({ name: block.name, components: components.get([...level.path, block.name].join(' › ')) ?? [] })),
    outside: level.outside.map((box) => `${box.reference} · ${box.name}`),
    links: level.links.map((link) => `${link.blocks.join(' — ')}: ${link.text}`),
    sharedSignals: level.sharedSignals.map((shared) => `${shared.text}: ${shared.lines.map((line) => line.block).join(', ')}`),
    rails: level.supplies.map((rail) => `${rail.net}: ${rail.sources.join(', ')} → ${rail.receivers.join(', ')}`),
  }));
}

describe('end to end · the blocks and their relations of each project of the test set', () => {
  for (const run of RUNS) {
    it(`should write the same blocks and relations as test/expected/e2e/${run.name}.json when ${run.name} is opened with --static`, async () => {
      const expectedFile = join(EXPECTED, `${run.name}.json`);
      const view = await pageOf(run);

      const structure = structureOf(view);

      if (isUpdating) await mkdir(EXPECTED, { recursive: true });
      if (isUpdating) await writeFile(expectedFile, `${JSON.stringify(structure, null, 2)}\n`);
      assert.deepEqual(structure, JSON.parse(await readFile(expectedFile, 'utf8')));
    });
  }
});
