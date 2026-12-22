const OWN_IDENTIFIER_OF_COPY = '00000000-0000-0000-0000-00000000c010';

function closingOf(text: string, opening: number): number {
  let depth = 0;
  for (let index = opening; index < text.length; index++) {
    if (text[index] === '(') depth++;
    else if (text[index] === ')' && --depth === 0) return index + 1;
  }
  throw new Error(`unbalanced netlist from ${opening}`);
}

export const renamed = (netlist: string, from: string, to: string) => netlist.replaceAll(`(ref "${from}")`, `(ref "${to}")`);

export const swapped = (netlist: string, first: string, second: string) => renamed(renamed(renamed(netlist, first, '\u0000'), second, first), '\u0000', second);

export function withCopyOf(netlist: string, from: string, to: string): string {
  const reference = `(ref "${from}")`;
  const start = netlist.lastIndexOf('(comp', netlist.indexOf(reference));
  const end = closingOf(netlist, start);
  const component = netlist.slice(start, end).replace(reference, `(ref "${to}")`);
  const ownIdentifier = component.lastIndexOf('(tstamps "');
  const copy = component.slice(0, ownIdentifier) + component.slice(ownIdentifier).replace(/"[^"]*"/, `"${OWN_IDENTIFIER_OF_COPY}"`);
  const withComponent = `${netlist.slice(0, end)}\n${copy}${netlist.slice(end)}`;
  const parts: string[] = [];
  let kept = 0;
  for (const node of withComponent.matchAll(/\(node\s*\(ref "([^"]+)"\)/g)) {
    if (node[1] !== from) continue;
    const nodeEnd = closingOf(withComponent, node.index);
    parts.push(withComponent.slice(kept, nodeEnd), `\n${withComponent.slice(node.index, nodeEnd).replace(reference, `(ref "${to}")`)}`);
    kept = nodeEnd;
  }
  return parts.join('') + withComponent.slice(kept);
}
