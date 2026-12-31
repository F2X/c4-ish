import type { Board, BoardSignal } from '../language/board.ts';

export type Bit = 0 | 1;

export interface SignalState {
  readonly value: Bit;
  readonly origin: 'set' | 'deduced' | 'supply' | 'ground';
}

type Reading = Bit | undefined;

interface Gate {
  readonly enable: number | undefined;
  readonly input: number | undefined;
  readonly output: number;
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
      return driven === undefined ? [] : [{ enable: at(enable), input: at(input), output: driven }];
    }),
  );
}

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

export function simulate(board: Pick<Board, 'signals' | 'inventory'>, inputs: ReadonlyMap<string, Bit>): (SignalState | undefined)[] {
  const { signals } = board;
  const gates = gatesOf(board, new Map(signals.flatMap(({ pins }, index) => pins.map((pin) => [pin, index] as const))));
  const neighbours = resistorNeighbours(signals);
  const isStopped = stoppedSignals(board);
  const setStates = signals.map((signal) => (signal.held === undefined ? inputs.get(signalKey(signal.pins)) : undefined));

  const settle = (conflicts: ReadonlySet<number>) => {
    let values = signals.map(heldAt);
    for (;;) {
      const outputs = signals.map((): Reading[] => []);
      for (const { enable, input, output } of gates) {
        const enabling = enable === undefined ? undefined : values[enable];
        if (enabling !== 1) outputs[output]!.push(enabling === 0 && input !== undefined ? values[input] : undefined);
      }
      const drives = setStates.map((state, index) => (state === undefined ? outputs[index]! : [conflicts.has(index) ? undefined : state]));
      const throughResistors = (start: number) => {
        const visited = new Set([start]);
        const driving: Reading[] = [];
        const pulling: Reading[] = [];
        let meetsStopped = isStopped[start]!;
        for (const current of visited) {
          for (const next of neighbours[current]!) {
            if (visited.has(next)) continue;
            if (signals[next]!.held !== undefined) pulling.push(heldAt(signals[next]!));
            else if (drives[next]!.length > 0) driving.push(...drives[next]!);
            else {
              meetsStopped ||= isStopped[next]!;
              if (!signals[next]!.isRail) visited.add(next);
            }
          }
        }
        return agreed(driving.length > 0 ? driving : meetsStopped ? [] : pulling);
      };
      const next = signals.map((signal, index) => {
        if (signal.held !== undefined) return heldAt(signal);
        if (drives[index]!.length > 0) return agreed(drives[index]!);
        return signal.isRail ? undefined : throughResistors(index);
      });
      if (next.every((value, index) => value === values[index])) return { values, outputs };
      values = next;
    }
  };

  const conflicts = new Set<number>();
  for (;;) {
    const { values, outputs } = settle(conflicts);
    const found = setStates.flatMap((state, index) => (state !== undefined && !conflicts.has(index) && outputs[index]!.some((output) => output !== undefined && output !== state) ? [index] : []));
    if (found.length === 0) {
      return values.map((value, index) => (value === undefined ? undefined : { value, origin: signals[index]!.held ?? (setStates[index] === undefined ? 'deduced' : 'set') }));
    }
    for (const index of found) conflicts.add(index);
  }
}
