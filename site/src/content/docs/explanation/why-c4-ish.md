---
title: Why "c4-ish"
description: What c4-ish borrows from the C4 model and LikeC4, and what it leaves out.
---

The [C4 model](https://c4model.com/) describes software as nested levels: a system, its containers, their components. Each level answers one question for one reader. [LikeC4](https://likec4.dev/) turns that into architecture as code: a text model, versioned with the code, rendered as live diagrams.

A board has the same need. A schematic answers *how is it wired?*; a design review asks *what does it do, and what goes between its parts?*. That second answer usually lives in a slide that drifts away from the design.

c4-ish keeps the idea and changes the material:

| | C4 / LikeC4 | c4-ish |
|---|---|---|
| Source of truth | A model you write | The KiCad schematic, read as it is |
| What you write | The whole model | Only the grouping and the words: blocks, roles, connectors |
| Levels | System, containers, components | The board and its outside, the functional blocks, the sheets |
| Relations | Declared by hand | Read from the nets: signals, power rails |
| First draft | None | One block per main component, proposed |

Hence the "-ish": the levels and the text-first habit of C4, without its element kinds, and with the electronics doing most of the drawing.

## Why a text of its own

The blocks text is not LikeC4 syntax. A board model needs references, nets and pins, which LikeC4 does not hold, and a line-based file survives hand edits better: a forgotten brace cannot silently re-nest the blocks below it. Exchanging with LikeC4 is a goal for later, through an export.
