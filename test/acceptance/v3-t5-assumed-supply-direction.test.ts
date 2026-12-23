import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { openProject, startProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { writeProject } from '../support/kicad-schematic.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const MARK = '? assumption';
const ASSUMED_HT = ['  supplies HT\n', '  ? supplies HT\n'] as const;
const ASSUMED_P201 = ['  connector P201 in\n', '  ? connector P201 in\n'] as const;

async function openedPage([sure, assumed]: readonly [string, string]): Promise<ShownNode> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(join(folder, 'complex_hierarchy.blocks'), PROTOTYPE_TEXT.replace(sure, assumed));
  const board = await startProject(folder);
  return shownPage(board, [board.root.title]);
}

const classOf = (node: ShownNode) => node.attributes.get('class') ?? '';

function showOrigin(page: ShownNode): void {
  const [box] = page.findAll((node) => node.tag === 'input');
  Object.assign(box!, { checked: true });
  box!.fire('change');
}

function railLabel(page: ShownNode, net: string): string {
  const [label] = page
    .findAll((node) => classOf(node) === 'supply-label')
    .filter((node) => node.findAll((child) => classOf(child) === 'supply-name' && child.text === net).length > 0);
  assert.ok(label, `no rail ${net} is drawn`);
  return label.text;
}

function linkGroup(page: ShownNode, isWanted: (label: string) => boolean): ShownNode {
  const [link] = page.findAll((node) => isWanted(node.attributes.get('aria-label') ?? '') && node.attributes.get('aria-label')!.startsWith('Link '));
  assert.ok(link, 'the link is not drawn');
  return link;
}

function linkReads(link: ShownNode): string {
  const rows = (kind: string) => link.findAll((node) => classOf(node) === `link-${kind}`).map((node) => node.text);
  return [rows('names').join(' '), ...rows('kind')].join(' · ');
}

async function twoConnectorPage(): Promise<ShownNode> {
  const folder = await writeProject('twin', {
    components: [{ reference: 'J1', at: [20, 20] }, { reference: 'J2', at: [60, 20] }],
    wires: [[20, 23.81, 60, 23.81]],
    labels: [{ name: 'SIG', at: [20, 23.81] }],
  });
  const board = await openProject(folder, 'twin', 'block "First end"\n  J1\n  connector J1 in\nblock "Second end"\n  J2\n  ? connector J2 out\n');
  return shownPage(board, [board.root.title]);
}

describe('a supply or a direction given by a line marked as an assumption', () => {
  it('should read "HT · power · Declared · ? assumption" on the rail HT, the mark staying at the end of the label, when "Show origin" is on and the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7', async () => {
    const page = await openedPage(ASSUMED_HT);

    showOrigin(page);

    assert.equal(railLabel(page, 'HT'), `HT · power · Declared · ${MARK}`);
  });

  it('should carry no "? assumption" on a link whose two connectors give the same direction when one connector line is not marked and the other is marked as an assumption · REQ-VUE-7ckd', async () => {
    const page = await twoConnectorPage();

    const link = linkGroup(page, (label) => label.startsWith('Link First end – Second end'));

    assert.equal(link.findAll((node) => node.attributes.has('marker-end')).length, 1);
    assert.equal(linkReads(link), 'SIG · signal');
  });

  it('should read "HT · power · ? assumption" on the rail HT of the diagram when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7', async () => {
    const page = await openedPage(ASSUMED_HT);

    const label = railLabel(page, 'HT');

    assert.equal(label, `HT · power · ${MARK}`);
  });

  it('should end the row of HT in the exchanges table with "? assumption" when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7', async () => {
    const page = await openedPage(ASSUMED_HT);

    const rows = page.findAll((node) => node.tag === 'tr').map((row) => row.findAll((node) => node.tag === 'td').map((cell) => cell.text));
    const exchanged = rows.flatMap((cells) => (cells[1]?.startsWith('HT · ') ? [cells[1]] : []));

    assert.equal(exchanged.length, 1);
    assert.ok(exchanged[0]!.endsWith(` · ${MARK}`), exchanged[0]);
  });

  it('should read "PIEZO_IN · signal · in · ? assumption" on the link from outside of ampli_ht_vertical when the blocks text of complex_hierarchy holds ? connector P201 in · REQ-VUE-7ckd', async () => {
    const page = await openedPage(ASSUMED_P201);

    const link = linkGroup(page, (label) => label.includes('– ampli_ht_vertical: PIEZO_IN'));

    assert.equal(linkReads(link), `PIEZO_IN · signal · in · ${MARK}`);
  });

  it('should read "+12V · power", with no mark, on the rail +12V whose supplies line is not marked when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension" · REQ-VUE-kbk7', async () => {
    const page = await openedPage(ASSUMED_HT);

    const label = railLabel(page, '+12V');

    assert.equal(label, '+12V · power');
  });
});
