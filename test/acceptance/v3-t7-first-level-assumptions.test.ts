import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';
import { type ShownNode, shownPage } from '../support/shown-page.ts';

const MARK = '? assumption';
const SUPPLY = 'supplies +12V';
const ROLE = 'role Takes the external 12 V on P102, D101 guards against reversed polarity';

const P101 = 'Power comes from "Source haute tension", on connector P101.';
const HIGH_VOLTAGE = 'Entrée haute tension: takes the high voltage HT on P101 for the output stages.';
const P102 = 'Power comes from "Alimentation 12 V", on connector P102.';
const ENTRY = 'Entrée 12 V: takes the external 12 V on P102, D101 guards against reversed polarity.';
const INPUTS = 'Connectors P201 and P301 come in.';
const VERTICAL = 'ampli_ht_vertical: high-voltage amplifier, vertical channel.';
const HORIZONTAL = 'ampli_ht_horizontal: high-voltage amplifier, horizontal channel.';
const RAIL = '+12V comes in through Entrée 12 V.';

const comesIn = (changed: Readonly<Record<string, string>> = {}) =>
  [P101, HIGH_VOLTAGE, P102, ENTRY, INPUTS, VERTICAL, RAIL].map((sentence) => changed[sentence] ?? sentence).join(' ');

type Edit = readonly [string, string];

const marked = (line: string): Edit => [`  ${line}\n`, `  ? ${line}\n`];

async function openedFirstLevel(...edits: Edit[]): Promise<ShownNode> {
  const folder = await copyFixture('complex_hierarchy');
  await startProject(folder);
  await writeFile(join(folder, 'complex_hierarchy.blocks'), edits.reduce((text, [from, to]) => text.replace(from, to), PROTOTYPE_TEXT));
  return shownPage(await startProject(folder), []);
}

function columnOf(page: ShownNode, title: string): ShownNode {
  const [panel] = page.findAll((node) => node.className === 'panel' && node.findAll((child) => child.tag === 'h2' && child.text === title).length > 0);
  assert.ok(panel, `no column "${title}" is shown`);
  const [prose] = panel.findAll((node) => node.tag === 'p' && node.className === 'prose');
  assert.ok(prose, `the column "${title}" holds no sentence`);
  return prose;
}

const marksIn = (node: ShownNode) => node.findAll((child) => child.className === 'assumption-mark').map((child) => child.text);

describe('an assumption in the three columns of the first level', () => {
  it('should read ""P202 · CONN_2" goes out on connector P202. ? assumption" under "What goes out", and a sentence of P302 of its own with no mark, when the blocks text of complex_hierarchy holds ? connector P202 out and connector P302 out · REQ-VUE-r8xk', async () => {
    const page = await openedFirstLevel(marked('connector P202 out'));

    const column = columnOf(page, 'What goes out');

    assert.equal(column.text, `"P202 · CONN_2" goes out on connector P202. ${MARK} "P302 · CONN_2" goes out on connector P302. ${HORIZONTAL}`);
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should read "+12V comes in through Entrée 12 V. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds ? supplies +12V under "Entrée 12 V" · REQ-VUE-r8xk', async () => {
    const page = await openedFirstLevel(marked(SUPPLY));

    const column = columnOf(page, 'What comes in');

    assert.equal(column.text, comesIn({ [RAIL]: `${RAIL} ${MARK}` }));
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should read "Entrée 12 V: takes the external 12 V on P102, D101 guards against reversed polarity. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds that role on one line marked as an assumption · REQ-VUE-bmrh', async () => {
    const page = await openedFirstLevel(marked(ROLE));

    const column = columnOf(page, 'What comes in');

    assert.equal(column.text, comesIn({ [ENTRY]: `${ENTRY} ${MARK}` }));
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should show "? assumption" after "takes the external 12 V on P102" and none at the end of the sentence of "Entrée 12 V" under "What comes in" when its role in complex_hierarchy has two lines and only the first is marked as an assumption · REQ-VUE-bmrh', async () => {
    const page = await openedFirstLevel([`  ${ROLE}\n`, '  ? role Takes the external 12 V on P102\n  role D101 guards against reversed polarity\n']);

    const column = columnOf(page, 'What comes in');

    assert.equal(column.text, comesIn({ [ENTRY]: `Entrée 12 V: takes the external 12 V on P102 ${MARK} D101 guards against reversed polarity.` }));
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should read "Power comes from "Source haute tension", on connector P101. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds ? supplies HT under "Entrée haute tension", whose supply has no line of its own · REQ-VUE-r8xk', async () => {
    const page = await openedFirstLevel(marked('supplies HT'));

    const column = columnOf(page, 'What comes in');

    assert.equal(column.text, comesIn({ [P101]: `${P101} ${MARK}` }));
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should read "Power comes from "Alimentation 12 V", on connector P102. ? assumption" under "What comes in" when the blocks text of complex_hierarchy holds ? connector P102 in · REQ-VUE-r8xk', async () => {
    const page = await openedFirstLevel(marked('connector P102 in'));

    const column = columnOf(page, 'What comes in');

    assert.ok(column.text.includes(`${P102} ${MARK} ${ENTRY}`), column.text);
  });

  it('should read "Connectors P202 and P302 go out. ? assumption" under "What goes out" when the blocks text of complex_hierarchy holds ? connector P202 out and ? connector P302 out · REQ-VUE-r8xk', async () => {
    const page = await openedFirstLevel(marked('connector P202 out'), marked('connector P302 out'));

    const column = columnOf(page, 'What goes out');

    assert.equal(column.text, `Connectors P202 and P302 go out. ${MARK}`);
    assert.deepEqual(marksIn(column), [MARK]);
  });

  it('should show no "? assumption" in the sentence "Entrée haute tension: takes the high voltage HT on P101 for the output stages." when only the role of "Entrée 12 V" is marked as an assumption in complex_hierarchy · REQ-VUE-bmrh', async () => {
    const page = await openedFirstLevel(marked(ROLE));

    const column = columnOf(page, 'What comes in');

    assert.ok(column.text.includes(`${HIGH_VOLTAGE} ${P102}`), column.text);
  });
});
