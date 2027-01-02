import type { TextBlock } from './blocks-text.ts';

export interface SavedComponent {
  readonly reference: string;
  readonly value?: string;
  readonly identities: readonly string[];
}

export interface SavedText {
  readonly isUntouchedDraft?: boolean;
  readonly components: readonly SavedComponent[];
  readonly renumbered?: readonly SavedComponent[];
}

export interface Designation {
  readonly written: string;
  readonly current?: string;
}

export interface DesignatedBlock extends Omit<TextBlock, 'references'> {
  readonly references: readonly Designation[];
}

const knownBy = (saved: SavedText | undefined) => new Map([...(saved?.renumbered ?? []), ...(saved?.components ?? [])].map((component) => [component.reference, component]));

type Referring = Pick<TextBlock, 'references'>;

const writtenIn = (blocks: readonly Referring[]) => [...new Set(blocks.flatMap((block) => block.references))];

export function savedTextOf(blocks: readonly Referring[], inventory: readonly SavedComponent[], previous: SavedText | undefined): SavedText {
  const present = new Set(inventory.map((component) => component.reference));
  const identities = new Set(inventory.flatMap((component) => component.identities));
  const known = knownBy(previous);
  const renumbered = writtenIn(blocks).flatMap((reference) => {
    const component = present.has(reference) ? undefined : known.get(reference);
    return component?.identities.some((identity) => identities.has(identity)) ? [component] : [];
  });
  return { components: inventory, renumbered };
}

export function designate<Block extends Referring>(blocks: readonly Block[], inventory: readonly SavedComponent[], saved: SavedText | undefined): (Omit<Block, 'references'> & { readonly references: readonly Designation[] })[] {
  const present = new Set(inventory.map((component) => component.reference));
  const referenceOf = new Map(inventory.flatMap((component) => component.identities.map((identity) => [identity, component.reference] as const)));
  const known = knownBy(saved);
  const written = writtenIn(blocks).map((reference) => {
    const component = known.get(reference);
    const carriers = new Set((component?.identities ?? []).flatMap((identity) => referenceOf.get(identity) ?? []));
    return { reference, carriers, isUnknown: component === undefined };
  });
  const taken = new Set<string>();
  const current = new Map(written.map(({ reference }) => [reference, [] as string[]]));
  const claim = (reference: string, carrier: string) => {
    if (taken.has(carrier)) return;
    taken.add(carrier);
    current.get(reference)!.push(carrier);
  };
  for (const { reference, carriers, isUnknown } of written) if (carriers.has(reference) || (isUnknown && present.has(reference))) claim(reference, reference);
  for (const { reference, carriers } of written) carriers.forEach((carrier) => claim(reference, carrier));
  for (const { reference, carriers } of written) if (carriers.size === 0 && present.has(reference)) claim(reference, reference);
  return blocks.map((block) => ({
    ...block,
    references: block.references.flatMap((reference): Designation[] => {
      const carriers = current.get(reference)!;
      return carriers.length === 0 ? [{ written: reference }] : carriers.map((carrier) => ({ written: reference, current: carrier }));
    }),
  }));
}
