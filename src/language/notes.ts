import type { PlacedPart } from './nets.ts';
import type { Note } from './schematic.ts';

interface Holder {
  readonly components: readonly { readonly reference: string }[];
}

export interface PlacedNotes {
  readonly onHolders: readonly (readonly string[])[];
  readonly sheetNotes: readonly string[];
}

const CLEARLY_NEARER = 2;

const distanceTo = (note: Note, part: PlacedPart) => Math.min(...part.points.map(([x, y]) => Math.hypot(x - note.at[0], y - note.at[1])));

function holderOf(note: Note, parts: readonly PlacedPart[], holders: readonly Holder[]): number | undefined {
  const byDistance = parts
    .map((part) => ({ distance: distanceTo(note, part), holder: holders.findIndex((holder) => holder.components.some((component) => component.reference === part.reference)) }))
    .sort((first, second) => first.distance - second.distance);
  const nearest = byDistance[0];
  if (nearest === undefined || nearest.holder === -1) return undefined;
  const next = byDistance.find((part) => part.holder !== -1 && part.holder !== nearest.holder);
  return next && next.distance < nearest.distance * CLEARLY_NEARER ? undefined : nearest.holder;
}

export function placeNotes(notes: readonly Note[], parts: readonly PlacedPart[], holders: readonly Holder[]): PlacedNotes {
  const placed = notes.map((note) => ({ text: note.text, holder: holderOf(note, parts, holders) }));
  return {
    onHolders: holders.map((_, index) => placed.filter((note) => note.holder === index).map((note) => note.text)),
    sheetNotes: placed.filter((note) => note.holder === undefined).map((note) => note.text),
  };
}
