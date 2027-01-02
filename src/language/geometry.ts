export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export const boxOf = (points: readonly Point[]): Box => ({
  left: Math.min(...points.map(({ x }) => x)),
  top: Math.min(...points.map(({ y }) => y)),
  right: Math.max(...points.map(({ x }) => x)),
  bottom: Math.max(...points.map(({ y }) => y)),
});

function segmentMeetsBox(start: Point, end: Point, box: Box): boolean {
  const span = boxOf([start, end]);
  if (span.left > box.right || span.right < box.left || span.top > box.bottom || span.bottom < box.top) return false;
  const sides = [box.left, box.right].flatMap((x) => [box.top, box.bottom].map((y) => Math.sign((end.x - start.x) * (y - start.y) - (end.y - start.y) * (x - start.x))));
  return !sides.every((side) => side === 1) && !sides.every((side) => side === -1);
}

export function polygonTouchesBox(corners: readonly Point[], box: Box): boolean {
  const edges = corners.map((corner, index) => [corner, corners[(index + 1) % corners.length]!] as const);
  if (edges.some(([start, end]) => segmentMeetsBox(start, end, box))) return true;
  const crossingsOnTheRight = edges.filter(
    ([start, end]) => start.y > box.top !== end.y > box.top && box.left < start.x + ((box.top - start.y) * (end.x - start.x)) / (end.y - start.y),
  );
  return crossingsOnTheRight.length % 2 === 1;
}

export function arcExtremes(start: Point, middle: Point, end: Point): Point[] {
  const ends = [start, middle, end];
  const determinant = 2 * (start.x * (middle.y - end.y) + middle.x * (end.y - start.y) + end.x * (start.y - middle.y));
  if (determinant === 0) return ends;
  const squared = ({ x, y }: Point) => x * x + y * y;
  const center = {
    x: (squared(start) * (middle.y - end.y) + squared(middle) * (end.y - start.y) + squared(end) * (start.y - middle.y)) / determinant,
    y: (squared(start) * (end.x - middle.x) + squared(middle) * (start.x - end.x) + squared(end) * (middle.x - start.x)) / determinant,
  };
  const radius = Math.hypot(start.x - center.x, start.y - center.y);
  const angleOf = ({ x, y }: Point) => Math.atan2(y - center.y, x - center.x);
  const turnFromStart = (angle: number) => (angle - angleOf(start) + 4 * Math.PI) % (2 * Math.PI);
  const isCounterClockwise = turnFromStart(angleOf(middle)) < turnFromStart(angleOf(end));
  const isSwept = (angle: number) => (isCounterClockwise ? turnFromStart(angle) <= turnFromStart(angleOf(end)) : turnFromStart(angle) >= turnFromStart(angleOf(end)));
  const cardinals = [0, 1, 2, 3].map((quarter) => (quarter * Math.PI) / 2).filter(isSwept);
  return [...ends, ...cardinals.map((angle) => ({ x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }))];
}

const BEZIER_STEPS = 64;

export function bezierPoints([first, second, third, fourth]: readonly [Point, Point, Point, Point]): Point[] {
  return Array.from({ length: BEZIER_STEPS + 1 }, (_, step) => {
    const t = step / BEZIER_STEPS;
    const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3] as const;
    const along = (axis: keyof Point) => weights[0] * first[axis] + weights[1] * second[axis] + weights[2] * third[axis] + weights[3] * fourth[axis];
    return { x: along('x'), y: along('y') };
  });
}
