import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject, startProject } from '../../src/command/project-folder.ts';
import { pageScript, viewOf } from '../../src/command/static-page.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { editedBoard } from '../support/placed-boxes.ts';
import { linkAt } from '../support/placed-links.ts';

const LOW_PASS = 'block "Low-pass filter"\n  R201 R202 R203 C201 C202 C203\n';
const split = () => editedBoard('complex_hierarchy', (text) => `${text}${LOW_PASS}`);

async function snapshot(folder: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) {
      const path = join(entry.parentPath, entry.name);
      files[path] = (await readFile(path)).toString('base64');
    }
  }
  return files;
}

describe('finishing touches', () => {
  it('should run the rail VCC along the top row at a constant y between U101 · 78L05 and U102 · ICL7660 when complex_hierarchy is opened with no blocks text · REQ-VUE-pd9z', async () => {
    const board = await openProject(await copyFixture('complex_hierarchy'));

    const level = (await viewOf(board)).levels.find((candidate) => candidate.path.join() === board.root.path.join())!;
    const [vcc] = level.supplies.filter((rail) => rail.net === 'VCC');
    const [regulator, inverter] = ['U101 · 78L05', 'U102 · ICL7660'].map((name) => level.blocks.find((block) => block.name === name)!);
    const along = vcc!.lines.filter((line) => line.block === regulator!.name || line.block === inverter!.name);

    assert.equal(regulator!.y, inverter!.y);
    assert.equal(vcc!.y, regulator!.y);
    assert.equal(along.length, 2);
    for (const point of along.flatMap((line) => [...line.points, ...(line.end ? [line.end] : [])])) assert.equal(point[1], regulator!.y);
    assert.ok(vcc!.x > regulator!.x + regulator!.width / 2 && vcc!.x < inverter!.x - inverter!.width / 2);
    assert.equal(level.supplies.find((rail) => rail.net === '-VAA')!.lines.length, 4);
  });

  it('should keep "Show origin" on when she opens "Low-pass filter" in ampli_ht_vertical and goes back up, turn it off when the page is reopened and leave the project folder byte-identical, when the sheet is split with R201 R202 R203 C201 C202 C203 in complex_hierarchy · REQ-VUE-96td', async () => {
    const folder = await copyFixture('complex_hierarchy');
    await startProject(folder);
    const before = await snapshot(folder);
    const board = await openProject(folder);

    const view = await viewOf(board);
    const script = await pageScript();

    assert.ok(view.levels.some((level) => level.path.at(-1) === 'ampli_ht_vertical'));
    assert.equal([...script.matchAll(/\bshowsOrigin = /g)].length, 2);
    assert.match(script, /^let showsOrigin = false;$/m);
    assert.match(script, /showsOrigin = box\.checked;/);
    assert.doesNotMatch(script, /localStorage|sessionStorage|indexedDB|document\.cookie/);
    assert.deepEqual(await snapshot(folder), before);
    const reopened = await split();
    const inner = (await viewOf(reopened)).levels.find((level) => level.path.at(-1) === 'ampli_ht_vertical');
    assert.deepEqual(inner?.blocks.map((block) => block.name).sort(), ['Low-pass filter', 'Ungrouped']);
    assert.ok(inner?.withOrigin?.blocks.every((block) => block.lines.at(-1)?.kind === 'origin'));
  });

  it('should break the label of `Vpil_0_3,3V`, `PIEZO_IN` and the pins of 1 unnamed signal between signals, never inside `Vpil_0_3,3V` or a group of pins, when it is longer than the link of "Low-pass filter" and "Ungrouped" in ampli_ht_vertical · REQ-VUE-a9xa', async () => {
    const link = await linkAt(await split(), 'ampli_ht_vertical', 'Low-pass filter', 'Ungrouped');

    const [first, last] = [link.points[0]!, link.points.at(-1)!];
    const linkLength = Math.hypot(last[0] - first[0], last[1] - first[1]);

    const rows = [...link.lines, link.kindLine];
    assert.ok(link.text.length * 6.5 > linkLength);
    assert.ok(rows.length > 1);
    assert.ok(rows.some((line) => line.includes('Vpil_0_3,3V')));
    assert.ok(rows.some((line) => / – /.test(line)));
    assert.ok(rows.every((line) => !/^–|–,?$/.test(line.trim())));
    assert.ok(rows.every((line) => !line.startsWith('Vpil_0_3,3V') || line.startsWith('Vpil_0_3,3V,')));
    assert.equal(rows.join(' ').replaceAll(/[\s·]/g, ''), link.text.replaceAll(/[\s·]/g, ''));
    for (const line of rows) assert.ok(line.length * 6.5 <= linkLength || !line.includes(' '), line);
    assert.match(await pageScript(), /\.lines/);
  });
});
