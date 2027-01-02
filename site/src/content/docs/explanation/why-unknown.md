---
title: Why a state is unknown
description: What the simulation deduces, and why it prefers "unknown" to a guess.
---

A schematic says how parts are wired. It does not say everything about what they do. The simulation only shows a state it can deduce, and says `unknown` for the rest.

## Never a 0 by default

A signal with no known state could be shown as 0. You would then read a real 0 and a missing answer the same way. `unknown` keeps them apart.

## Where a state can come from

| What reaches the signal | Result |
|---|---|
| A state you set, or the output of a simulated chip | That state wins |
| Only resistors toward a supply or the ground | They give the state |
| Nothing | `unknown`, or `not driven` when an output is cut off |

Two resistors that pull both ways leave the signal `unknown`: the real voltage is in between, which 0 and 1 cannot say.

## Why a transistor stops everything

A transistor can switch a signal on or off, depending on how it is used. c4-ish does not simulate it, so it cannot tell whether the transistor drives the signal it touches. A resistor that pulls that signal is then no proof either, and the signal stays `unknown`.

The same holds for a chip with a program, such as a PIC: its answer is not in the schematic. Set the signal yourself to play it.

## Why a rail can be unknown

A name such as `VCC_PIC` looks like a supply, but on `pic_programmer` a transistor switches it. c4-ish counts a net as a supply only when the schematic has a power symbol for it, or when you write `power <net>` in the blocks text.

## Why a pulled signal can wait

On an output that may be cut off, a resistor only decides once the output is known to be off. Until then, the signal is `unknown`, because the output could still win. Set the signal that turns the gate on or off, and the state appears.
