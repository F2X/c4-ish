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
    ['sonde_xilinx', 'sonde xilinx'],
  ] as const) {
    it(`should group the pins as KiCad does when ${project} is read`, async () => {
      const files = await sources(folder);
      const expected = await expectedNets(project);

      const nets = readNets(`${project}.kicad_sch`, files);

      assert.deepEqual(partition(nets), partition(expected));
    });
  }

  it('should read the pins of the symbol named by lib_name when the library also holds the one named by lib_id', () => {
    const resistor = (name: string, height: number) => `(symbol "${name}" (symbol "R_1_1"
      (pin passive line (at 0 ${height} 270) (name "~") (number "1"))
      (pin passive line (at 0 ${-height} 90) (name "~") (number "2"))))`;
    const placed = (reference: string, x: number, libName: string) => `(symbol ${libName} (lib_id "test:R") (at ${x} 0 0) (unit 1) (uuid "${reference}")
      (instances (project "board" (path "/root" (reference "${reference}") (unit 1)))))`;
    const schematic = `(kicad_sch (uuid "root")
      (lib_symbols ${resistor('test:R', 5)} ${resistor('R_1', 10)})
      ${placed('R1', 0, '')} ${placed('R2', 20, '(lib_name "R_1")')}
      (wire (pts (xy 0 -5) (xy 20 -10))))`;

    const nets = readNets('board.kicad_sch', new Map([['board.kicad_sch', schematic]]));

    assert.deepEqual(partition(nets), ['R1.1 R2.1', 'R1.2', 'R2.2']);
  });
});
