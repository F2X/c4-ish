---
title: Group components into blocks
description: Move components between blocks, create a block, merge two blocks.
---

The blocks of a project live in `<project>.blocks`, next to its `.kicad_pro`. c4-ish writes a first draft there the first time you open the project, and never rewrites it after that.

## Move a component to another block

Cut its reference from one block and paste it under another:

```text
block "Level buffers"
  U2 R1 D2 D3 R3 D4 D5 R5 D6 D7 R12 R13
block "VPP switch"
  R8 Q1 R11 R7 Q2 R9 D8 R17 R18 C9
```

References on one line are separated by spaces. A block may spread its references over several lines.

## Create a block

Add a `block` line with a quoted name, then its references:

```text
block "VCC_PIC switch"
  Q3 R19 R20 D11 JP1 R21 D12
```

## Merge two blocks

Keep one `block` line and move the references of the other under it.

## Accept a proposed block as it is

Delete the word `proposed` after its name. The block then counts as written by you.

## What happens to the components you leave out

A component that no block lists goes to **To place**, which the view draws like any other block, except that no rail reaches it.

## Check your edit

- Served view (`c4-ish <folder>`): the page refreshes when you save.
- A line c4-ish cannot read is ignored and listed in **Checks**, with its line number.
