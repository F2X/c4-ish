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

export interface Pull {
  readonly resistor: string;
  readonly toward: string;
}

export interface Source {
  readonly pin?: string;
  readonly value: Bit;
}

export type Reason =
  | { readonly kind: 'stopped'; readonly parts: readonly string[] }
  | { readonly kind: 'pulled'; readonly pulls: readonly Pull[] }
  | { readonly kind: 'conflict'; readonly sources: readonly Source[] };

interface Output {
  readonly pin: string;
  readonly value: Reading;
}

interface Neighbour {
  readonly index: number;
  readonly resistor: string;
}

export interface Simulation {
  readonly states: readonly (SignalState | undefined)[];
  readonly reasons: readonly (Reason | undefined)[];
}

type Reading = Bit | undefined;

interface Gate {
  readonly enable: number | undefined;
  readonly input: number | undefined;
  readonly output: number;
  readonly outputPin: string;
}

const RESISTOR = /^R[\d?]/;
const DOES_NOT_STOP = /^(C|CN|D|J|LED|P|R)[\d?]/;

export const signalKey = (pins: readonly string[]) => [...pins].sort().join(' ');

const referenceOf = (pin: string) => pin.slice(0, pin.lastIndexOf('.'));

const heldAt = ({ held }: BoardSignal): Reading => (held === undefined ? undefined : held === 'supply' ? 1 : 0);

const agreed = (readings: readonly Reading[]): Reading => (readings.every((reading) => reading === readings[0]) ? readings[0] : undefined);

function gatesOf(board: Pick<Board, 'chips'>, signalOfPin: ReadonlyMap<string, number>): Gate[] {
  return board.chips.flatMap(({ reference, gates }) =>
    gates.flatMap(([enable, input, output]) => {
      const at = (pin: number) => signalOfPin.get(`${reference}.${pin}`);
      const driven = at(output);
      return driven === undefined ? [] : [{ enable: at(enable), input: at(input), output: driven, outputPin: `${reference}.${output}` }];
    }),
  );
}

const signalOfEveryPin = (signals: readonly BoardSignal[]): ReadonlyMap<string, number> => new Map(signals.flatMap(({ pins }, index) => pins.map((pin) => [pin, index] as const)));

function resistorNeighbours(signals: readonly BoardSignal[]): Neighbour[][] {
  const ends = new Map<string, number[]>();
  signals.forEach(({ pins }, index) => {
    for (const pin of pins) {
      const reference = referenceOf(pin);
      if (RESISTOR.test(reference)) ends.set(reference, [...(ends.get(reference) ?? []), index]);
    }
  });
  const neighbours = signals.map((): Neighbour[] => []);
  for (const [resistor, [first, second, ...others]] of ends) {
    if (first === undefined || second === undefined || others.length > 0) continue;
    neighbours[first]!.push({ index: second, resistor });
    neighbours[second]!.push({ index: first, resistor });
  }
  return neighbours;
}

const byReference = (first: string, second: string) => first.localeCompare(second, 'en', { numeric: true });

function stoppingParts({ signals, chips }: Pick<Board, 'signals' | 'chips'>): string[][] {
  const simulated = new Set(chips.map(({ reference }) => reference));
  return signals.map(({ pins }) => pins.map(referenceOf).filter((reference) => !DOES_NOT_STOP.test(reference) && !simulated.has(reference)));
}

export function travelOf(board: Pick<Board, 'signals' | 'chips'>, before: readonly (SignalState | undefined)[], after: readonly (SignalState | undefined)[], start: number): number[][] {
  const gates = gatesOf(board, signalOfEveryPin(board.signals));
  const neighbours = resistorNeighbours(board.signals);
  const hasChanged = (index: number) => JSON.stringify(before[index]) !== JSON.stringify(after[index]);
  const following = (index: number) => [...gates.filter(({ input, enable }) => input === index || enable === index).map(({ output }) => output), ...neighbours[index]!.map((neighbour) => neighbour.index)];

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

export function simulate(board: Pick<Board, 'signals' | 'chips'>, inputs: ReadonlyMap<string, Bit>): Simulation {
  const { signals } = board;
  const gates = gatesOf(board, signalOfEveryPin(signals));
  const neighbours = resistorNeighbours(signals);
  const stoppers = stoppingParts(board);
  const setStates = signals.map((signal) => (signal.held === undefined ? inputs.get(signalKey(signal.pins)) : undefined));

  const settle = (conflicts: ReadonlySet<number>) => {
    let values = signals.map(heldAt);
    for (;;) {
      const outputs = signals.map((): Output[] => []);
      const cut = signals.map((): { readonly output: string; readonly enable: number }[] => []);
      for (const { enable, input, output, outputPin } of gates) {
        const enabling = enable === undefined ? undefined : values[enable];
        if (enabling === 1) cut[output]!.push({ output: outputPin, enable: enable! });
        else outputs[output]!.push({ pin: outputPin, value: enabling === 0 && input !== undefined ? values[input] : undefined });
      }
      const drives = setStates.map((state, index) => (state === undefined ? outputs[index]!.map(({ value }) => value) : [conflicts.has(index) ? undefined : state]));
      const throughResistors = (start: number) => {
        const visited = new Set([start]);
        const driving: Reading[] = [];
        const pulling: Reading[] = [];
        const drivers: number[] = [];
        const pullers: number[] = [];
        const pulls: Pull[] = [];
        const cutOffs: (typeof cut)[number] = [];
        const stopping = new Set(stoppers[start]);
        let meetsRail = false;
        for (const current of visited) {
          cutOffs.push(...cut[current]!);
          for (const { index: next, resistor } of neighbours[current]!) {
            if (visited.has(next)) continue;
            if (signals[next]!.held !== undefined) {
              pulling.push(heldAt(signals[next]!));
              pullers.push(next);
              pulls.push({ resistor, toward: signals[next]!.names[0]! });
            } else if (drives[next]!.length > 0) {
              driving.push(...drives[next]!);
              drivers.push(next);
            } else {
              for (const part of stoppers[next]!) stopping.add(part);
              if (signals[next]!.isRail) meetsRail = true;
              else visited.add(next);
            }
          }
        }
        const isDriven = driving.length > 0;
        const meetsStopped = stopping.size > 0;
        const isNotDriven = !isDriven && !meetsStopped && !meetsRail && pulling.length === 0 && cutOffs.length > 0;
        return { value: agreed(isDriven ? driving : meetsStopped || meetsRail ? [] : pulling), sources: isDriven ? drivers : pullers, cutOffs: isNotDriven ? cutOffs : [], stopping: isDriven ? [] : [...stopping].sort(byReference), pulls: isDriven ? [] : pulls.sort((first, second) => byReference(first.resistor, second.resistor)) };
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
        const walks = signals.map((signal, index) => (signal.held !== undefined || drives[index]!.length > 0 ? undefined : throughResistors(index)));
        const cutOffs = signals.map((signal, index) => (signal.isRail ? [] : (walks[index]?.cutOffs ?? []).map(({ output, enable }): CutOff => ({ output, by: sourceOf(enable) }))));
        return { values, outputs, cutOffs, walks };
      }
      values = next;
    }
  };

  const isOpposed = (outputs: readonly Output[][], index: number) => outputs[index]!.some(({ value }) => value !== undefined && value !== setStates[index]);

  const conflicts = new Set<number>();
  for (;;) {
    const { values, outputs, cutOffs, walks } = settle(conflicts);
    const found = setStates.flatMap((state, index) => (state !== undefined && !conflicts.has(index) && isOpposed(outputs, index) ? [index] : []));
    if (found.length === 0) {
      const states = values.map((value, index): SignalState | undefined => {
        if (value !== undefined) return { value, origin: signals[index]!.held ?? (setStates[index] === undefined ? 'deduced' : 'set') };
        if (conflicts.has(index) || ([0, 1] as const).every((bit) => outputs[index]!.some(({ value }) => value === bit))) return { origin: 'conflict' };
        return cutOffs[index]!.length > 0 ? { origin: 'not driven', cutOffs: cutOffs[index]! } : undefined;
      });
      const opposed = (index: number): Source[] => {
        const state = setStates[index];
        const sources = outputs[index]!.flatMap(({ pin, value }): Source[] => (value === undefined || value === state ? [] : [{ pin, value }])).sort((first, second) => byReference(first.pin!, second.pin!));
        return state === undefined ? sources : [{ value: state }, ...sources];
      };
      const reasons = states.map((state, index): Reason | undefined => {
        if (state?.origin === 'conflict') return { kind: 'conflict', sources: opposed(index) };
        const { stopping = [], pulls = [] } = walks[index] ?? {};
        if (state === undefined) return stopping.length > 0 ? { kind: 'stopped', parts: stopping } : undefined;
        return 'value' in state && pulls.length > 0 ? { kind: 'pulled', pulls } : undefined;
      });
      return { states, reasons };
    }
    const opposedByThemselves = found.length === 1 ? found : found.filter((index) => isOpposed(settle(new Set([...conflicts, ...found.filter((other) => other !== index)])).outputs, index));
    for (const index of opposedByThemselves.length > 0 ? opposedByThemselves : found) conflicts.add(index);
  }
}
