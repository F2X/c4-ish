import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openNetlist } from '../../src/command/project-folder.ts';
import { detailLinesOf } from '../../src/command/detail-lines.ts';
import type { Board, Link } from '../../src/language/board.ts';
import { TO_PLACE } from '../../src/language/blocks-text.ts';
import { placedLevels } from '../support/placed-boxes.ts';

const CONVERTED = fileURLToPath(new URL('../fixtures/netlists/ecc83-pp.net', import.meta.url));
const EXPORTED_BY_KICAD = fileURLToPath(new URL('../fixtures/netlists/kicad-cli/ecc83-pp.net', import.meta.url));
const GRID_RESISTOR = 'Grid resistor';
const AMPLIFIER = 'Amplifier';
const GRID_RESISTOR_AND_AMPLIFIER = `block "${GRID_RESISTOR}"\n  R1\nblock "${AMPLIFIER}"\n  C1 C2 P1 P2 P3 P4 P5 P6 P7 P8 R2 R3 R4 U1\n`;

async function openedAlone(netlist: string, blocksText?: string): Promise<Board> {
  const folder = await mkdtemp(join(tmpdir(), 'c4-ish-netlist-'));
  const path = join(folder, 'ecc83-pp.net');
  await cp(netlist, path);
  return openNetlist(path, blocksText);
}

const linksOf = (board: Board): Link[] => board.root.links.filter((link) => link.blocks.includes(GRID_RESISTOR) && link.blocks.includes(AMPLIFIER));

async function placedLinkText(board: Board): Promise<string> {
  const placed = (await placedLevels(board)).flatMap((level) => level.links).filter((link) => link.blocks.includes(GRID_RESISTOR) && link.blocks.includes(AMPLIFIER));
  assert.equal(placed.length, 1);
  return [placed[0]!.text, ...placed[0]!.lines].join('\n');
}

describe('see the links of a netlist', () => {
  it('should draw one link between "Grid resistor" and "Amplifier" carrying 2 signals when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-g46d', async () => {
    const board = await openedAlone(CONVERTED, GRID_RESISTOR_AND_AMPLIFIER);

    const links = linksOf(board);

    assert.equal(links.length, 1);
    assert.equal(links[0]!.selection.length, 2);
  });
  it('should show R1.1 – U1.1 – U1.7 on the link and never Net-(U1A-G) when the netlist kicad-cli exports from ecc83-pp is opened alone with R1 in "Grid resistor" and the other components in "Amplifier" · REQ-VUE-kpnk', async () => {
    const board = await openedAlone(EXPORTED_BY_KICAD, GRID_RESISTOR_AND_AMPLIFIER);

    const text = await placedLinkText(board);

    assert.match(text, /R1\.1 – U1\.1 – U1\.7/);
    assert.doesNotMatch(text, /Net-\(U1A-G\)/);
  });
  it('should show no Net-(…) name in the details of "U1 · ECC83" and no unconnected-(…) name in those of "To place" when the converted ecc83-pp.net is opened alone with no blocks text · REQ-VUE-kpnk', async () => {
    const board = await openedAlone(CONVERTED);

    const details = (name: string) => detailLinesOf(board.root.blocks.find((block) => block.name === name)!, false).map((line) => line.text).join('\n');

    assert.doesNotMatch(details('U1 · ECC83'), /Net-\(/);
    assert.doesNotMatch(details(TO_PLACE), /unconnected-\(/);
  });
  it('should show C2.2 – R1.2 – U1.8 and R1.1 – U1.1 – U1.7 on the link when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-dea6', async () => {
    const board = await openedAlone(CONVERTED, GRID_RESISTOR_AND_AMPLIFIER);

    const text = await placedLinkText(board);

    assert.match(text, /C2\.2 – R1\.2 – U1\.8/);
    assert.match(text, /R1\.1 – U1\.1 – U1\.7/);
  });
  it('should list both unnamed signals with the reference and pin number of each pin when the link between "Grid resistor" and "Amplifier" of the converted ecc83-pp.net is selected · REQ-VUE-367c', async () => {
    const board = await openedAlone(CONVERTED, GRID_RESISTOR_AND_AMPLIFIER);

    const selection = linksOf(board).flatMap((link) => link.selection);

    assert.deepEqual(selection.map((signal) => [...signal.pins].sort()).sort(), [['C2.2', 'R1.2', 'U1.8'], ['R1.1', 'U1.1', 'U1.7']]);
    assert.ok(selection.every((signal) => signal.name === undefined));
  });
  it('should carry no signal name on the link when the converted ecc83-pp.net is opened with R1 in "Grid resistor" and the other 14 components in "Amplifier" · REQ-VUE-180t', async () => {
    const board = await openedAlone(CONVERTED, GRID_RESISTOR_AND_AMPLIFIER);

    const links = linksOf(board);

    assert.deepEqual(links.flatMap((link) => link.signals), []);
    assert.deepEqual(links.flatMap((link) => link.selection.flatMap((signal) => [signal.name, ...signal.otherNames])).filter((name) => name !== undefined), []);
  });
});
