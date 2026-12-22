import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openedNetlist, startNetlist } from '../../src/command/project-folder.ts';
import { serveOpened } from '../../src/command/server.ts';
import type { Board } from '../../src/language/board.ts';

const CONVERTED = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const XML_EXPORT = fileURLToPath(new URL('../fixtures/netlists/kicad-cli/ecc83-pp-xml.net', import.meta.url));
const EXPORT_COMMAND = 'kicad-cli sch export netlist --format kicadsexpr';

async function netlistAlone(fileName: string, text: string): Promise<string> {
  const path = join(await mkdtemp(join(tmpdir(), 'c4-ish-netlist-')), fileName);
  await writeFile(path, text);
  return path;
}

async function servedPage(path: string): Promise<string> {
  const served = await serveOpened(openedNetlist(path), 0);
  try {
    return await (await fetch(served.url)).text();
  } finally {
    await served.close();
  }
}

const cutOffHalfway = (text: string) => text.slice(0, Math.floor(text.length / 2));
const showsNoBlock = (page: string) => !page.includes('U1 · ECC83') && !page.includes('view.js');

describe('open a file that is not a netlist KiCad wrote', () => {
  it('should say the file is not a KiCad netlist in the s-expression format, give the command kicad-cli sch export netlist --format kicadsexpr and show no block when the kicadxml export of ecc83-pp is opened · REQ-VUE-dzs8', async () => {
    const path = await netlistAlone('ecc83-pp-xml.net', await readFile(XML_EXPORT, 'utf8'));

    const page = await servedPage(path);

    assert.match(page, /not a KiCad netlist in the s-expression format/);
    assert.ok(page.includes(EXPORT_COMMAND));
    assert.ok(showsNoBlock(page));
  });
  it('should say the netlist is cut off and show no block when a copy of ecc83-pp.net cut off halfway is opened · REQ-VUE-kw2t', async () => {
    const path = await netlistAlone('ecc83-pp.net', cutOffHalfway(await readFile(CONVERTED, 'utf8')));

    const page = await servedPage(path);

    assert.match(page, /cut off/);
    assert.ok(showsNoBlock(page));
  });
  it('should say the netlist is empty and show no block when an empty .net file is opened · REQ-VUE-kw2t', async () => {
    const path = await netlistAlone('ecc83-pp.net', '');

    const page = await servedPage(path);

    assert.match(page, /is empty/);
    assert.ok(showsNoBlock(page));
  });
  it('should leave U9 out of every block and warn Not in the netlist: U9 on "Push-pull stage" when U9 is added to "Push-pull stage" in ecc83-pp.blocks and the converted ecc83-pp.net is reopened · REQ-VUE-c7rh', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
    const path = join(folder, 'ecc83-pp.net');
    await cp(CONVERTED, path);
    await writeFile(join(folder, 'ecc83-pp.blocks'), 'block "Push-pull stage"\n  C1 C2 P1 P2 P3 P4 R1 R2 R3 R4 U1 U9\n');

    const board: Board = await startNetlist(path);

    assert.ok(!board.root.blocks.some((block) => block.components.some((component) => component.reference === 'U9')));
    assert.ok(board.textWarnings.includes('Not in the netlist: U9 on "Push-pull stage"'));
  });
});
