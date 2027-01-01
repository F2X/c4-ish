import type { Board, BoardSignal } from '../language/board.ts';

export type Bit = 0 | 1;

export interface CutOff {
  readonly output: string;
  readonly by: string;
}

export type SignalState =
  | { readonly value: Bit; readonly origin: 'set' | 'deduced' | 'supply' | 'ground' }
  | { readonly origin: 'not driven'; readonly cutOffs: readonly CutOff[] }
  | { readonly origin: 'conflict' };

type Reading = Bit | undefined;

interface Gate {
  readonly enable: number | undefined;
  readonly input: number | undefined;
  readonly output: number;
  readonly outputPin: string;
}

const QUAD_BUFFER_ENABLED_BY_0 = [[1, 2, 3], [4, 5, 6], [10, 9, 8], [13, 12, 11]] as const;

const CHIPS = new Map([
  ['74ls125', QUAD_BUFFER_ENABLED_BY_0],
  ['74hc125', QUAD_BUFFER_ENABLED_BY_0],
]);

const RESISTOR = /^R[\d?]/;
const DOES_NOT_STOP = /^(C|CN|D|J|LED|P|R)[\d?]/;

export const signalKey = (pins: readonly string[]) => [...pins].sort().join(' ');

const referenceOf = (pin: string) => pin.slice(0, pin.lastIndexOf('.'));

const chipAt = (value: string | undefined) => CHIPS.get(value?.toLowerCase() ?? '');

const heldAt = ({ held }: BoardSignal): Reading => (held === undefined ? undefined : held === 'supply' ? 1 : 0);

const agreed = (readings: readonly Reading[]): Reading => (readings.every((reading) => reading === readings[0]) ? readings[0] : undefined);

function gatesOf(board: Pick<Board, 'inventory'>, signalOfPin: ReadonlyMap<string, number>): Gate[] {
  return board.inventory.flatMap(({ reference, value }) =>
    (chipAt(value) ?? []).flatMap(([enable, input, output]) => {
      const at = (pin: number) => signalOfPin.get(`${reference}.${pin}`);
      const driven = at(output);
      return driven === undefined ? [] : [{ enable: at(enable), input: at(input), output: driven, outputPin: `${reference}.${output}` }];
    }),
  );
}

const signalOfEveryPin = (signals: readonly BoardSignal[]): ReadonlyMap<string, number> => new Map(signals.flatMap(({ pins }, index) => pins.map((pin) => [pin, index] as const)));

function resistorNeighbours(signals: readonly BoardSignal[]): number[][] {
  const ends = new Map<string, number[]>();
  signals.forEach(({ pins }, index) => {
    for (const pin of pins) {
      const reference = referenceOf(pin);
      if (RESISTOR.test(reference)) ends.set(reference, [...(ends.get(reference) ?? []), index]);
    }
  });
  const neighbours = signals.map((): number[] => []);
  for (const [first, second, ...others] of ends.values()) {
    if (first === undefined || second === undefined || others.length > 0) continue;
    neighbours[first]!.push(second);
    neighbours[second]!.push(first);
  }
  return neighbours;
}

function stoppedSignals({ signals, inventory }: Pick<Board, 'signals' | 'inventory'>): boolean[] {
  const simulated = new Set(inventory.filter(({ value }) => chipAt(value)).map(({ reference }) => reference));
  return signals.map(({ pins }) => pins.map(referenceOf).some((reference) => !DOES_NOT_STOP.test(reference) && !simulated.has(reference)));
}

export function travelOf(board: Pick<Board, 'signals' | 'inventory'>, before: readonly (SignalState | undefined)[], after: readonly (SignalState | undefined)[], start: number): number[][] {
  const gates = gatesOf(board, signalOfEveryPin(board.signals));
  const neighbours = resistorNeighbours(board.signals);
  const hasChanged = (index: number) => JSON.stringify(before[index]) !== JSON.stringify(after[index]);
  const following = (index: number) => [...gates.filter(({ input, enable }) => input === index || enable === index).map(({ output }) => output), ...neighbours[index]!];

  const reached = new Set<number>();
  const byDistance: number[][] = [];
  let candidates = [start];
  for (;;) {
    const found = [...new Set(candidates)].filter((index) => !reached.has(index) && hasChanged(index));
    if (found.length === 0) return byDistance;
    for (const index of found) reached.add(index);
    byDistance.push(found);
    candidates = found.flatMap(following);
  }
}

export function simulate(board: Pick<Board, 'signals' | 'inventory'>, inputs: ReadonlyMap<string, Bit>): (SignalState | undefined)[] {
  const { signals } = board;
  const gates = gatesOf(board, signalOfEveryPin(signals));
  const neighbours = resistorNeighbours(signals);
  const isStopped = stoppedSignals(board);
  const setStates = signals.map((signal) => (signal.held === undefined ? inputs.get(signalKey(signal.pins)) : undefined));

  const settle = (conflicts: ReadonlySet<number>) => {
    let values = signals.map(heldAt);
    for (;;) {
      const outputs = signals.map((): Reading[] => []);
      const cut = signals.map((): { readonly output: string; readonly enable: number }[] => []);
      for (const { enable, input, output, outputPin } of gates) {
        const enabling = enable === undefined ? undefined : values[enable];
        if (enabling === 1) cut[output]!.push({ output: outputPin, enable: enable! });
        else outputs[output]!.push(enabling === 0 && input !== undefined ? values[input] : undefined);
      }
      const drives = setStates.map((state, index) => (state === undefined ? outputs[index]! : [conflicts.has(index) ? undefined : state]));
      const throughResistors = (start: number) => {
        const visited = new Set([start]);
        const driving: Reading[] = [];
        const pulling: Reading[] = [];
        const drivers: number[] = [];
        const pullers: number[] = [];
        const cutOffs: (typeof cut)[number] = [];
        let meetsStopped = isStopped[start]!;
        let meetsRail = false;
        for (const current of visited) {
          cutOffs.push(...cut[current]!);
          for (const next of neighbours[current]!) {
            if (visited.has(next)) continue;
            if (signals[next]!.held !== undefined) {
              pulling.push(heldAt(signals[next]!));
              pullers.push(next);
            } else if (drives[next]!.length > 0) {
              driving.push(...drives[next]!);
              drivers.push(next);
            } else {
              meetsStopped ||= isStopped[next]!;
              if (signals[next]!.isRail) meetsRail = true;
              else visited.add(next);
            }
          }
        }
        const isDriven = driving.length > 0;
        const isNotDriven = !isDriven && !meetsStopped && !meetsRail && pulling.length === 0 && cutOffs.length > 0;
        return { value: agreed(isDriven ? driving : meetsStopped ? [] : pulling), sources: isDriven ? drivers : pullers, cutOffs: isNotDriven ? cutOffs : [] };
      };
      const next = signals.map((signal, index) => {
        if (signal.held !== undefined) return heldAt(signal);
        if (drives[index]!.length > 0) return agreed(drives[index]!);
        return signal.isRail ? undefined : throughResistors(index).value;
      });
      if (next.every((value, index) => value === values[index])) {
        const sourceOf = (index: number) => {
          const { names, pins } = signals[index]!;
          if (names.length > 0) return names[0]!;
          const named = drives[index]!.length > 0 ? [] : throughResistors(index).sources.flatMap((source) => signals[source]!.names.slice(0, 1));
          return named.length > 0 ? named.join(', ') : pins.join(', ');
        };
        const cutOffs = signals.map((signal, index) =>
          signal.held !== undefined || signal.isRail || drives[index]!.length > 0 ? [] : throughResistors(index).cutOffs.map(({ output, enable }): CutOff => ({ output, by: sourceOf(enable) })),
        );
        return { values, outputs, cutOffs };
      }
      values = next;
    }
  };

  const conflicts = new Set<number>();
  for (;;) {
    const { values, outputs, cutOffs } = settle(conflicts);
    const found = setStates.flatMap((state, index) => (state !== undefined && !conflicts.has(index) && outputs[index]!.some((output) => output !== undefined && output !== state) ? [index] : []));
    if (found.length === 0) {
      return values.map((value, index): SignalState | undefined => {
        if (value !== undefined) return { value, origin: signals[index]!.held ?? (setStates[index] === undefined ? 'deduced' : 'set') };
        if (conflicts.has(index) || ([0, 1] as const).every((bit) => outputs[index]!.includes(bit))) return { origin: 'conflict' };
        return cutOffs[index]!.length > 0 ? { origin: 'not driven', cutOffs: cutOffs[index]! } : undefined;
      });
    }
    for (const index of found) conflicts.add(index);
  }
}
