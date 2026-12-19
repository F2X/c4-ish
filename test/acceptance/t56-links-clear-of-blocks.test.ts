import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PlacedLevel, PlacedLink } from '../../src/command/layout.ts';
import { startProject } from '../../src/command/project-folder.ts';
import { copyFixture } from '../support/kicad-edit.ts';
import { LIVING_DOC_PIC_PROGRAMMER_TEXT } from '../support/living-doc-text.ts';
import { editedBoard, placedLevels } from '../support/placed-boxes.ts';

interface Area {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const rawLevel = async () => (await placedLevels(await startProject(await copyFixture('pic_programmer')))).find((level) => level.path.at(-1) === 'pic_programmer')!;
const writtenLevel = async () => (await placedLevels(await editedBoard('pic_programmer', () => LIVING_DOC_PIC_PROGRAMMER_TEXT))).find((level) => level.path.at(-1) === 'pic_programmer')!;

const boxesOf = (level: PlacedLevel) => [
  ...level.blocks.map((box) => ({ name: box.name, area: areaOf(box) })),
  ...level.outside.map((box) => ({ name: box.reference, area: areaOf(box) })),
];
interface PlacedBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const areaOf = (box: PlacedBox): Area => ({ left: box.x - box.width / 2, right: box.x + box.width / 2, top: box.y - box.height / 2, bottom: box.y + box.height / 2 });
const overlaps = (a: Area, b: Area) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const shrunk = (area: Area, by: number): Area => ({ left: area.left + by, right: area.right - by, top: area.top + by, bottom: area.bottom - by });
const segmentArea = (from: readonly [number, number], to: readonly [number, number]): Area => ({ left: Math.min(from[0], to[0]), right: Math.max(from[0], to[0]), top: Math.min(from[1], to[1]), bottom: Math.max(from[1], to[1]) });
const touches = (a: Area, b: Area) => a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
const isEnd = (link: PlacedLink, name: string) => link.blocks.includes(name) || link.outside === name;

const linesUnderBlocks = (level: PlacedLevel) =>
  level.links.flatMap((link) =>
    boxesOf(level)
      .filter((box) => !isEnd(link, box.name) && link.points.some((point, index) => index > 0 && touches(segmentArea(link.points[index - 1]!, point), shrunk(box.area, 1))))
      .map((box) => `${link.blocks.join(' → ')} under ${box.name}`),
  );
const labelsUnderBlocks = (level: PlacedLevel) =>
  level.links.flatMap((link) =>
    boxesOf(level)
      .filter((box) => overlaps(areaOf((link as unknown as { labelBox: PlacedBox }).labelBox), box.area))
      .map((box) => `"${link.lines.join(' ')}" under ${box.name}`),
  );

describe('T56 · links clear of the blocks', () => {
  it('should draw no link under a block other than its two ends, U2 · 74HC125 → J1 · DB9-FEMAL clear of U4 · LT1373, when pic_programmer is opened with no blocks text · REQ-VUE-te1g', async () => {
    const level = await rawLevel();

    assert.deepEqual(linesUnderBlocks(level), []);
  });

  it('should cover no link label by a block, "DATA-RB7, CLOCK-RB6, VPP-MCLR" clear of U4 · LT1373 and Ungrouped, when pic_programmer is opened with no blocks text · REQ-VUE-4mqp', async () => {
    const level = await rawLevel();

    assert.deepEqual(labelsUnderBlocks(level), []);
  });

  it('should leave no link label under pic_sockets when pic_programmer is opened with the blocks text of the living doc gaps · REQ-VUE-4mqp', async () => {
    const level = await writtenLevel();

    assert.deepEqual(labelsUnderBlocks(level), []);
  });

  it('should draw no link under a block other than its two ends when pic_programmer is opened with the blocks text of the living doc gaps · REQ-VUE-te1g', async () => {
    const level = await writtenLevel();

    assert.deepEqual(linesUnderBlocks(level), []);
  });
});
