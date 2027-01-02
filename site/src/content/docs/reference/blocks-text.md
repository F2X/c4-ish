---
title: Blocks text
description: Every line of a <project>.blocks file.
---

The file is named `<project>.blocks` and sits next to `<project>.kicad_pro`. Each line is read on its own. Leading spaces are free; indenting the lines of a block is only for the eye.

## Lines

| Line | Where | Means |
|---|---|---|
| `# …` | anywhere | A comment, ignored |
| `purpose <sentence>` | anywhere, once | What the board does |
| `block "<name>"` | anywhere | Opens a block; the following lines belong to it |
| `block "<name>" proposed` | anywhere | The same, drafted by c4-ish and not yet checked by you |
| `<reference> <reference> …` | under a block | KiCad references of the components it holds |
| `role <sentence>` | under a block | What the block is for; several lines are joined |
| `category <word>` | under a block, once | `power`, `signal`, `drive` or `interface` |
| `supplies <net> <net> …` | under a block | The block is the source of these power nets |
| `power <net>` | anywhere | This net is a supply: it is drawn as a rail, and counts as 1 in a simulation |
| `connector <reference> <direction>` | under a block, once per reference | `in`, `out` or `both` |
| `outside <reference> "<name>"` | under a block, once per reference | The name of what lies beyond that connector |
| `chip <reference> <chip>` | anywhere, once per reference | The component behaves like that chip in a simulation, whatever its value; the chips are `74LS125` and `74HC125` |

## Example

```text
# c4-ish blocks · pic_programmer
purpose Programs PIC chips from a PC serial port, with a 13 V DC/DC converter for VPP.
block "Serial port"
  J1 R2 R4 R6
  role RS-232 to the PC
  category interface
  connector J1 both
  outside J1 "PC serial port"
block "VCC_PIC switch"
  Q3 R19 R20 D11 JP1 R21 D12
  supplies VCC_PIC
block "5 V supply"
  P1 D1 C2 U3 C1 R14 D9
  connector P1 in
  outside P1 "8 to 15 V supply"
```

## Lines that cannot be read

A line c4-ish cannot read is ignored and shown in **Checks** with its line number, for example `Unreadable line 7: …, ignored`. It is never read as references.

| Case | What happens |
|---|---|
| A word after the block name other than `proposed` | The word is ignored |
| A second `purpose`, an empty `purpose` | Ignored |
| An unknown category or direction | Ignored, the allowed words are listed |
| A second `category`, `connector` or `outside` for the same block or reference | Ignored |
| A `chip` line naming no component, an unknown chip, or a chip with other pin numbers | Ignored, **Checks** says which |
| A second `chip` line for the same reference | Ignored, even when the first one is wrong |
| An unreadable line that looks like a block line | It also closes the block above, so the components below it go to **To place** |
| `block "Ungrouped"`, written before the block was renamed | Read as the block **To place**; c4-ish writes `block "To place"` |

## What c4-ish never does

It writes the file once, as a draft, the first time you open a project with none. After that it never rewrites it: the file is yours.
