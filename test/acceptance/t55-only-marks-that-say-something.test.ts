import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

const stylesheet = async () => (await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8')).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');
const prototypeLevels = async () => placedLevels(await editedBoard('complex_hierarchy', () => PROTOTYPE_TEXT));
const blocksLevel = async () => (await prototypeLevels()).find((level) => level.frame !== undefined)!;
const railOf = async (net: string) => (await blocksLevel()).supplies.find((rail) => rail.net === net)!;

describe('T55 · only the marks that say something', () => {
  it('should keep the branch points of +12V on the descents to ampli_ht_vertical and ampli_ht_horizontal only, none on the rise to "Régulateur 5 V" at its end, and none on HT, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-pjcx', async () => {
    const [twelve, high] = [await railOf('+12V'), await railOf('HT')];

    assert.deepEqual(twelve.branches.map((branch) => branch.block), ['ampli_ht_vertical', 'ampli_ht_horizontal']);
    assert.deepEqual(high.branches, []);
  });

  it('should draw no branch point on VCC, whose lines all leave its middle point, when pic_programmer is opened with the blocks text of the living doc gaps · REQ-VUE-pjcx', async () => {
    const level = (await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT))).find((candidate) => candidate.path.at(-1) === 'pic_programmer')!;

    const rail = level.supplies.find((supply) => supply.net === 'VCC')!;

    assert.equal(rail.hasPoint, true);
    assert.deepEqual(rail.branches, []);
  });

  it('should title the board frame "Complex hierarchy: demo" alone, when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-3gsm', async () => {
    const level = await blocksLevel();

    assert.equal(level.frame!.title, 'Complex hierarchy: demo');
    assert.doesNotMatch(await readFile(join(PAGE_FOLDER, 'view.ts'), 'utf8'), /Board frame/);
  });

  it('should give each link label a background that hides the frame line under it, when the page is opened · REQ-VUE-bxxs', async () => {
    const css = await stylesheet();

    assert.match(declarationsOf(css, '.label-background'), /fill:\s*var\(--bg\)/);
  });

  it('should draw VCC, from "Régulateur 5 V" to "Alimentation négative" only, with no middle point, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-15yx', async () => {
    const rail = await railOf('VCC');

    assert.equal(rail.hasPoint, false);
    assert.deepEqual(rail.branches, []);
  });

  it('should read "♻️ Shared file, also used by ampli_ht_horizontal" in the box of ampli_ht_vertical, its file name once on its component line, when complex_hierarchy is opened with the blocks text of the prototype · REQ-VUE-ewvc', async () => {
    const box = (await blocksLevel()).blocks.find((block) => block.name === 'ampli_ht_vertical')!;

    const texts = box.lines.map((line) => line.text);

    assert.ok(texts.includes('♻️ Shared file, also used by ampli_ht_horizontal'), texts.join(' | '));
    assert.equal(texts.filter((text) => text.includes('ampli_ht.kicad_sch')).length, 1);
  });

  it('should title the folded tables "Exchanges with the outside (6)" on the board level and "Exchanges (4)" on the blocks level, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-n02v', async () => {
    const levels = await prototypeLevels();

    assert.equal(levels[0]!.outsideExchangesCaption, 'Exchanges with the outside (6)');
    assert.equal(levels.find((level) => level.frame !== undefined)!.exchangesCaption, 'Exchanges (4)');
  });
});
