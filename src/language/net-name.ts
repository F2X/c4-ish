const ESCAPES: Readonly<Record<string, string>> = {
  slash: '/',
  backslash: '\\',
  lt: '<',
  gt: '>',
  colon: ':',
  dblquote: '"',
  tab: '\t',
  return: '\n',
  brace: '{',
};

export const displayedNetName = (stored: string) =>
  stored.replace(/\{(\w+)\}/g, (escape, name: string) => ESCAPES[name] ?? escape);
