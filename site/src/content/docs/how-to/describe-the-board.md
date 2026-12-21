---
title: Describe the board and its blocks
description: Give the board a purpose, each block a role and a category.
---

## Say what the board does

Add one `purpose` line, anywhere in the file:

```text
purpose Programs PIC chips from a PC serial port, with a 13 V DC/DC converter for VPP.
```

It shows at the top of the first level.

## Say what a block is for

Under the block, add `role` and a sentence:

```text
block "Serial port"
  J1 R2 R4 R6
  role RS-232 to the PC
```

Several `role` lines are joined into one sentence.

## Give a block a category

```text
block "5 V supply"
  P1 D1 C2 U3
  category power
```

| Word | Drawn as |
|---|---|
| `power` | Power supply: a bar on the left edge |
| `signal` | Signal processing: a plain box |
| `drive` | Power stage: a very thick border |
| `interface` | Interface: rounded corners |

Each category also shows its word and a pictogram, so it never relies on colour alone.

## Declare which block makes a power net

When c4-ish cannot tell where a rail comes from, say it:

```text
block "VPP converter"
  L1 C5 R15 R16 U4 C4 R10 D10 RV1 C3
  supplies VPP
```

Several nets are separated by spaces.
