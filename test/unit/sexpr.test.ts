import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAXIMUM_DEPTH,
  type SexprAtom,
  type SexprList,
  type SexprNode,
  headOf,
  isQuoted,
  parseSexpr,
  textOf,
} from '../../src/language/sexpr.ts';

function list(node: SexprNode | undefined): SexprList {
  assert.equal(node?.kind, 'list');
  return node as SexprList;
}

function atom(node: SexprNode | undefined): SexprAtom {
  assert.equal(node?.kind, 'atom');
  return node as SexprAtom;
}

describe('parseSexpr', () => {
  it('should return the nested lists when the source is one form', () => {
    const source = '(kicad_pcb (version 20240108))';

    const nodes = parseSexpr(source);

    const root = list(nodes[0]);
    assert.equal(nodes.length, 1);
    assert.equal(root.items.length, 2);
    assert.equal(atom(list(root.items[1]).items[1]).raw, '20240108');
  });

  it('should keep the string whole when it holds parentheses and spaces', () => {
    const source = '(descr "a (b) c")';

    const nodes = parseSexpr(source);

    const root = list(nodes[0]);
    assert.equal(root.items.length, 2);
    assert.equal(atom(root.items[1]).raw, '"a (b) c"');
  });

  it('should not end the string when the quote is escaped', () => {
    const source = String.raw`(value "a\"b\\" c)`;

    const nodes = parseSexpr(source);

    const root = list(nodes[0]);
    assert.equal(root.items.length, 3);
    assert.equal(atom(root.items[1]).raw, String.raw`"a\"b\\"`);
  });

  it('should return no node when the source is only whitespace', () => {
    const source = ' \n\t';

    const nodes = parseSexpr(source);

    assert.deepEqual(nodes, []);
  });

  it('should report the innermost opening when a list is not closed', () => {
    const source = '(a (b c';

    const parse = () => parseSexpr(source);

    assert.throws(parse, { reason: 'unclosed-list', offset: 3 });
  });

  it('should report the offset when a close has no opening', () => {
    const source = '(a))';

    const parse = () => parseSexpr(source);

    assert.throws(parse, { reason: 'unexpected-close', offset: 3 });
  });

  it('should report the opening quote when a string is not terminated', () => {
    const source = String.raw`(a "bc\"`;

    const parse = () => parseSexpr(source);

    assert.throws(parse, { reason: 'unterminated-string', offset: 3 });
  });

  it('should accept the source when nesting reaches the maximum depth', () => {
    const source = '('.repeat(MAXIMUM_DEPTH) + ')'.repeat(MAXIMUM_DEPTH);

    const nodes = parseSexpr(source);

    assert.equal(nodes.length, 1);
  });

  it('should refuse the source when nesting exceeds the maximum depth', () => {
    const source = '('.repeat(MAXIMUM_DEPTH + 1);

    const parse = () => parseSexpr(source);

    assert.throws(parse, { reason: 'too-deep', offset: MAXIMUM_DEPTH });
  });
});

describe('headOf', () => {
  it('should return the first atom when it is bare', () => {
    const source = '(segment (width 0.25))';

    const head = headOf(list(parseSexpr(source)[0]));

    assert.equal(head, 'segment');
  });

  it('should return undefined when the first item is quoted', () => {
    const source = '("segment" 1)';

    const head = headOf(list(parseSexpr(source)[0]));

    assert.equal(head, undefined);
  });

  it('should return undefined when the list is empty', () => {
    const source = '()';

    const head = headOf(list(parseSexpr(source)[0]));

    assert.equal(head, undefined);
  });
});

describe('isQuoted', () => {
  it('should tell strings from bare atoms when a list holds both', () => {
    const source = '(layer "F.Cu" signal)';

    const flags = list(parseSexpr(source)[0]).items.map((item) => isQuoted(atom(item)));

    assert.deepEqual(flags, [false, true, false]);
  });
});

describe('textOf', () => {
  const firstText = (source: string) => textOf(atom(parseSexpr(source)[0]));

  it('should return the atom itself when it is bare', () => {
    const text = firstText('F.Cu');

    assert.equal(text, 'F.Cu');
  });

  it('should drop the quotes when the atom is a string', () => {
    const text = firstText('"Net-(P3-P1)"');

    assert.equal(text, 'Net-(P3-P1)');
  });

  it('should decode quote, backslash and line escapes when the string holds them', () => {
    const text = firstText(String.raw`"a\"b\\c\nd\te\rf"`);

    assert.equal(text, 'a"b\\c\nd\te\rf');
  });

  it('should keep the escape verbatim when it is not a known one', () => {
    const text = firstText(String.raw`"a\qb"`);

    assert.equal(text, String.raw`a\qb`);
  });
});
