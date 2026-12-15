import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readNets } from '../../src/language/nets.ts';

interface ExpectedNet {
  readonly name: string;
  readonly pins: readonly string[];
}

async function sources(folder: string): Promise<Map<string, string>> {
  const path = fileURLToPath(new URL(`../fixtures/${folder}/`, import.meta.url));
  const files = (await readdir(path)).filter((file) => file.endsWith('.kicad_sch'));
  return new Map(await Promise.all(files.map(async (file) => [file, await readFile(path + file, 'utf8')] as const)));
}

async function expectedNets(project: string): Promise<ExpectedNet[]> {
  return JSON.parse(await readFile(new URL(`../expected/${project}.nets.json`, import.meta.url), 'utf8'));
}

const partition = (nets: readonly { readonly pins: readonly string[] }[]) =>
  nets.map((net) => [...net.pins].sort().join(' ')).sort();

describe('readNets', () => {
  for (const [folder, project] of [
    ['complex_hierarchy', 'complex_hierarchy'],
    ['ecc83', 'ecc83-pp'],
    ['ecc83', 'ecc83-pp_v2'],
    ['pic_programmer', 'pic_programmer'],
  ] as const) {
    it(`should group the pins as KiCad does when ${project} is read`, async () => {
      const files = await sources(folder);
      const expected = await expectedNets(project);

      const nets = readNets(`${project}.kicad_sch`, files);

      assert.deepEqual(partition(nets), partition(expected));
    });
  }
});
