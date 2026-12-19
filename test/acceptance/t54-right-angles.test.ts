import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { PlacedLevel } from '../../src/command/layout.ts';
import { PAGE_FOLDER } from '../../src/command/static-page.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';
import { PROTOTYPE_TEXT } from '../support/prototype-text.ts';

type Point = readonly [number, number];

const stylesheet = async () => (await readFile(join(PAGE_FOLDER, 'index.html'), 'utf8')).match(/<style>(.*?)<\/style>/s)?.[1] ?? '';
const declarationsOf = (css: string, selector: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selectors]) => selectors!.split(',').map((part) => part.trim()).includes(selector)).map(([, , body]) => body!).join(';');
const blocksLevel = async () => (await placedLevels(await editedBoard('complex_hierarchy', () => PROTOTYPE_TEXT))).find((level) => level.blocks.some((block) => block.name === 'Entrée 12 V'))!;
const close = (a: number, b: number) => Math.abs(a - b) < 0.01;
const isSquare = (points: readonly Point[]) => {
  for (let start = 0; start + 3 < points.length; start += 3) {
    const segment = points.slice(start, start + 4);
    if (!segment.every(([x]) => close(x, segment[0]![0])) && !segment.every(([, y]) => close(y, segment[0]![1]))) return false;
  }
  return true;
};
const pathsOf = (level: PlacedLevel) => [
  ...level.links.map((link) => [`link ${link.text}`, link.points] as const),
  ...level.sharedSignals.flatMap((shared) => shared.lines.map((line) => [`shared ${shared.text} to ${line.block}`, line.points] as const)),
  ...level.supplies.flatMap((supply) => supply.lines.map((line) => [`rail ${supply.net} to ${line.block}`, line.end ? [...line.points, line.points.at(-1)!, line.end, line.end] : line.points] as const)),
];

describe('lines at right angles', () => {
  it('should draw every link of the blocks level in horizontal and vertical segments, 12Vext straight down to "Entrée 12 V" and PIEZO_IN straight up to ampli_ht_vertical, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-mqms', async () => {
    const level = await blocksLevel();

    const bent = pathsOf(level).filter(([, points]) => !isSquare(points)).map(([name]) => name);
    const straightX = (reference: string) => {
      const points = level.links.find((link) => link.outside === reference)!.points;
      return points.every(([x]) => close(x, points[0]![0]));
    };
    assert.deepEqual(bent, []);
    assert.deepEqual([straightX('P102'), straightX('P201')], [true, true]);
  });

  it('should draw HT, -VAA and +12V each as one horizontal line between the two rows, its name at its right end, with one arrow down to each amplifier, when the blocks text of the prototype is written in complex_hierarchy · REQ-VUE-8s3e', async () => {
    const level = await blocksLevel();
    const css = await stylesheet();

    const amplifiers = level.blocks.filter((block) => block.name.startsWith('ampli_ht_'));
    const topOfAmplifiers = Math.min(...amplifiers.map((block) => block.y - block.height / 2));
    const rails = ['HT', '-VAA', '+12V'].map((net) => level.supplies.find((supply) => supply.net === net)!);
    for (const rail of rails) {
      const bus = (rail as { bus?: { y: number; left: number; right: number } }).bus!;
      const xs = rail.lines.flatMap((line) => line.points.map(([x]) => x));
      assert.ok(bus.y < topOfAmplifiers, rail.net);
      assert.ok(bus.left <= Math.min(...xs) + 0.01 && bus.right >= Math.max(...xs) - 0.01, rail.net);
      assert.deepEqual([rail.x, rail.y], [bus.right, bus.y], rail.net);
      for (const amplifier of amplifiers) {
        const down = rail.lines.filter((line) => line.block === amplifier.name);
        assert.equal(down.length, 1, `${rail.net} to ${amplifier.name}`);
        const [line] = down;
        assert.ok(rail.arrowheads.includes(amplifier.name));
        assert.ok([...line!.points, line!.end!].every(([x]) => close(x, line!.points[0]![0])), `${rail.net} to ${amplifier.name} is vertical`);
        assert.deepEqual([close(line!.points[0]![1], bus.y), close(line!.end![1], amplifier.y - amplifier.height / 2)], [true, true], `${rail.net} to ${amplifier.name}`);
      }
    }
    assert.equal(new Set(rails.map((rail) => Math.round((rail as { bus?: { y: number } }).bus!.y))).size, 3);
    assert.match(declarationsOf(css, '.supply-name'), /font-weight:\s*(600|700|bold)/);
  });
});
