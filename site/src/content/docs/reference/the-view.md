---
title: The view
description: Levels, shapes, strokes, origin marks and checks of the page.
---

## Levels

| Level | Shows |
|---|---|
| The board and its outside | The board as one box, its purpose, and one dashed box per declared connector |
| The board | Its functional blocks, the signals between them and the power rails |
| A sheet | What a block that comes from a hierarchical sheet holds |

Click a box to go down one level; the path at the top takes you back up.

## Boxes

| Shape | Word | Pictogram |
|---|---|---|
| Bar on the left edge | Power supply | bolt |
| Plain box | Signal processing | wave |
| Very thick border | Power stage | triangle |
| Rounded corners | Interface | plug |
| Dashed outline | Outside the board | — |

## Links

| Stroke | Means |
|---|---|
| Thick | A power rail, drawn from its source to the blocks it feeds |
| Thin | Signals between two blocks |
| Dotted | A link that carries only unnamed signals |

A link carries its first three signals, the names first, then the unnamed signals by their pins (`R8.1 – U2.3`), then `+N` for the others.

## Origin of each line

Tick **Show origin** to mark where each piece of information comes from:

| Mark | Means |
|---|---|
| `■ read` | Read in the KiCad files |
| `▲ written` | Written by you in the blocks text |
| `◇ drafted` | Proposed by c4-ish, not yet confirmed |

## Simulation

Tick **Simulate** to show the state of each signal, 0, 1 or `unknown`, and to set inputs yourself. Every state and button is in the [simulation reference](/c4-ish/reference/simulation/).

## Checks

| Check | Says |
|---|---|
| Unconnected | A component has no pin connected |
| Unconnected pin | A component has pins left unconnected |
| No power | No power net enters a block, or none of its components is marked as needing power |
| Missing title block | A field of the KiCad title block is empty |
| Different title block | Two sheets disagree on revision or date |
| Unreadable line | A line of the blocks text was ignored |

Checks that found nothing are grouped on one line.
