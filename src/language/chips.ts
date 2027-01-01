export interface ChipFunction {
  readonly name: string;
  readonly gates: readonly (readonly [enable: number, input: number, output: number])[];
}

const QUAD_BUFFER_ENABLED_BY_0: ChipFunction['gates'] = [[1, 2, 3], [4, 5, 6], [10, 9, 8], [13, 12, 11]];
const QUAD_BUFFER_SUPPLY_PINS = [7, 14];

const KNOWN_CHIPS = [
  { name: '74LS125', gates: QUAD_BUFFER_ENABLED_BY_0, supplyPins: QUAD_BUFFER_SUPPLY_PINS },
  { name: '74HC125', gates: QUAD_BUFFER_ENABLED_BY_0, supplyPins: QUAD_BUFFER_SUPPLY_PINS },
];

export type KnownChip = (typeof KNOWN_CHIPS)[number];

export const KNOWN_CHIP_NAMES = KNOWN_CHIPS.map((chip) => chip.name);

export const knownChip = (name: string) => KNOWN_CHIPS.find((chip) => chip.name === name.toUpperCase());

export function hasPinsOf(chip: KnownChip, pinNumbers: readonly string[]): boolean {
  const supplyPins = new Set(chip.supplyPins.map(String));
  const expected = new Set(chip.gates.flat().map(String));
  const given = new Set(pinNumbers.filter((pin) => !supplyPins.has(pin)));
  return given.size === expected.size && [...expected].every((pin) => given.has(pin));
}
