import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER, viewOf } from '../../src/command/static-page.ts';
import { openProject } from '../../src/command/project-folder.ts';
import { editedBoard, placedBlockOf, placedLevels, under } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name);
const REGULATOR = 'block "U101 · 78L05" proposed';
const WORDS = { power: 'Power supply', signal: 'Signal processing', drive: 'Power stage', interface: 'Interface' };
const PICTOGRAMS = { power: 'bolt', signal: 'wave', drive: 'triangle', interface: 'plug' };

const shapesTemplate = async () => (await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8')).match(/<template id="c4-ish-shapes">(.*?)<\/template>/s)?.[1] ?? '';
const symbolOf = (template: string, id: string) => template.match(new RegExp(`<symbol id="i-${id}".*?</symbol>`, 's'))?.[0] ?? '';

describe('tell a category by its shape', () => {
  it('should list in the legend only what the level draws, "The board", "Outside the board", "power" and "signal" on the board level of complex_hierarchy with the blocks text of the prototype, "Power supply" and "Connector to the outside" added on its blocks level, each entry with its word and pictogram · REQ-VUE-x6z3', async () => {
    const template = await shapesTemplate();
    const levels = await placedLevels(await editedBoard('complex_hierarchy', () => PROTOTYPE_TEXT));
    const legendOf = (level: (typeof levels)[number]) => [...level.legend].sort();

    assert.deepEqual(legendOf(levels[0]!), ['board', 'outside', 'stroke-power', 'stroke-signal']);
    assert.deepEqual(legendOf(levels.find((level) => level.frame !== undefined)!), ['board', 'outside', 'port', 'power', 'stroke-power', 'stroke-signal']);

    for (const [category, word] of Object.entries(WORDS)) {
      const entry = template.match(new RegExp(`<li data-legend="${category}">(.*?)</li>`, 's'))?.[1] ?? '';
      assert.ok(entry.includes(word), `${category}: word`);
      assert.ok(entry.includes(`href="#i-${PICTOGRAMS[category as keyof typeof PICTOGRAMS]}"`), `${category}: pictogram`);
      assert.ok(entry.includes('<svg'), `${category}: shape`);
    }
    const outside = template.match(/<li data-legend="outside">(.*?)<\/li>/s)?.[1] ?? '';
    assert.ok(outside.includes('Outside the board'));
    assert.match(outside, /stroke-dasharray/);
    for (const stroke of ['power', 'signal']) {
      const entry = template.match(new RegExp(`<li data-legend="stroke-${stroke}">(.*?)</li>`, 's'))?.[1] ?? '';
      assert.match(entry, new RegExp(`>${stroke}<`));
    }
  });

  it('should draw the box of U101 · 78L05 with a thick bar on its left edge, with its word and pictogram, when `category power` is written under it in complex_hierarchy · REQ-VUE-ptxt', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, 'category power')));

    const box = placedBlockOf(levels, 'U101 · 78L05');

    assert.equal(box.shape.hasBar, true);
    assert.deepEqual(box.lines.find((line) => line.kind === 'category'), { text: 'Power supply', kind: 'category', pictogram: 'bolt' });
  });

  it('should draw the box of U4 · LT1373 with a very thick border all around when `category drive` is written under it in pic_programmer · REQ-VUE-22kc', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', under('block "U4 · LT1373" proposed', 'category drive')));

    const box = placedBlockOf(levels, 'U4 · LT1373');

    assert.equal(box.shape.border, 'very-thick');
    assert.equal(box.shape.hasBar, false);
    assert.equal(box.shape.corners, 'square');
  });

  it('should draw the box of J1 · DB9-FEMAL with rounded corners when `category interface` is written under it in pic_programmer · REQ-VUE-9rwf', async () => {
    const levels = await placedLevels(await editedBoard('pic_programmer', under('block "J1 · DB9-FEMAL" proposed', 'category interface')));

    const box = placedBlockOf(levels, 'J1 · DB9-FEMAL');

    assert.equal(box.shape.corners, 'rounded');
    assert.equal(box.shape.border, 'thin');
  });

  it('should draw the boxes of ampli_ht_vertical, with `category signal`, and of D101 · 1N4007, with no category, with a thin border and square corners in complex_hierarchy · REQ-VUE-e6f4', async () => {
    const levels = await placedLevels(await editedBoard('complex_hierarchy', (text) => `${text}block "ampli_ht_vertical"\n  category signal\n`));

    for (const name of ['ampli_ht_vertical', 'D101 · 1N4007']) assert.deepEqual(placedBlockOf(levels, name).shape, { border: 'thin', corners: 'square', hasBar: false }, name);
  });

  it('should draw the four category pictograms in one colour, a lightning bolt for `power`, a wave ∿ for `signal`, a triangle ▷ for `drive` and a plug for `interface`, when the page is opened · REQ-VUE-f7y3', async () => {
    const template = await shapesTemplate();

    for (const id of Object.values(PICTOGRAMS)) {
      const symbol = symbolOf(template, id);
      assert.ok(symbol.includes('currentColor'), id);
      assert.doesNotMatch(symbol, /(fill|stroke)="(?!none|currentColor)/, id);
    }
    assert.doesNotMatch(template, /\p{Extended_Pictographic}/u);
  });

  it('should show the category `power`, origin read, on U101 · 78L05 and U102 · ICL7660 in complex_hierarchy and on U3 · 7805 in pic_programmer when no blocks text is written · REQ-VUE-s84r', async () => {
    const complex = (await viewOf(await openProject(fixture('complex_hierarchy')))).levels;
    const programmer = (await viewOf(await openProject(fixture('pic_programmer')))).levels;

    for (const [levels, name] of [[complex, 'U101 · 78L05'], [complex, 'U102 · ICL7660'], [programmer, 'U3 · 7805']] as const) {
      const box = placedBlockOf(levels, name);
      assert.deepEqual(box.category, { name: 'power', origin: 'read' }, name);
      assert.equal(box.lines.find((line) => line.kind === 'category')?.text, 'Power supply', name);
    }
  });

  it('should show the category `power` on no block of ecc83-pp, whose only power output is a PWR_FLAG, when no blocks text is written · REQ-VUE-s84r', async () => {
    const { levels } = await viewOf(await openProject(fixture('ecc83'), 'ecc83-pp'));

    const withPower = levels.flatMap((level) => level.blocks).filter((block) => block.category?.name === 'power');

    assert.deepEqual(withPower.map((block) => block.name), []);
  });

  it('should ignore `category Power` with a warning giving the allowed words and keep `power`, origin read, on U101 · 78L05 when it is written under it in complex_hierarchy · REQ-VUE-s84r', async () => {
    const board = await editedBoard('complex_hierarchy', under(REGULATOR, 'category Power'));

    const box = placedBlockOf(await placedLevels(board), 'U101 · 78L05');

    assert.ok(board.textWarnings.some((warning) => warning.includes('"Power"') && warning.includes('allowed: power, signal, drive, interface')));
    assert.deepEqual(box.category, { name: 'power', origin: 'read' });
  });

  it('should show the category `signal`, written, on U101 · 78L05 in place of the default `power` when `category signal` is written under it in complex_hierarchy · REQ-VUE-d3n5', async () => {
    const box = placedBlockOf(await placedLevels(await editedBoard('complex_hierarchy', under(REGULATOR, 'category signal'))), 'U101 · 78L05');

    assert.deepEqual(box.category, { name: 'signal', origin: 'written' });
    assert.equal(box.lines.find((line) => line.kind === 'category')?.text, 'Signal processing');
  });
});
