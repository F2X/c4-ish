---
title: What c4-ish reads and writes
description: The files it reads in a KiCad project, the two it writes, and what it leaves out.
---

## Read

| File | For |
|---|---|
| `<project>.kicad_pro` | Finding the projects of a folder |
| `*.kicad_sch` | Components, values, pins, wires, labels, power symbols, hierarchical sheets, title blocks, text notes |
| `<project>.blocks` | Your blocks, roles, categories, connectors |

The nets are computed from the schematic the way KiCad does; the test suite checks them against the netlists that `kicad-cli` exports for the three demo projects.

## Not read

| File | Why |
|---|---|
| `.kicad_pcb` | The view describes functions, which the schematic holds. A view from the board layout is a goal for later |
| Libraries | The schematic embeds the symbols it uses |

## Written

| File | When |
|---|---|
| `<project>.blocks` | Once, as a draft, when it is missing |
| `.c4-ish/<project>.json` | When the blocks text has been saved: it remembers the components of that moment, to mark what is new or changed in the schematic since |

c4-ish never writes the KiCad files and never rewrites your blocks text.
