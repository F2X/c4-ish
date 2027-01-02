---
title: Simulation
description: The states, reasons, buttons and parts of the simulation.
---

The simulation works on 0s and 1s. It has no voltages, no delays and no clocks.

## States

| Shown | Means |
|---|---|
| `1 (set)` | You set it |
| `1 (deduced)` | It follows from the other states |
| `1 (supply)` | A supply: a KiCad power symbol, or a `power` line of the blocks text |
| `0 (ground)` | The ground |
| `unknown` | c4-ish cannot tell |
| `not driven` | Every output that reaches the signal is cut off, and no resistor pulls it |
| `conflict` | The signal receives a 0 and a 1 directly |

A name that starts with `VCC` or `VDD` is not enough to make a supply.

A supply whose name says that it is negative, at 0 V or a neutral (`-12V`, `V-`, `VNEG`, `VSS`, `VEE`, `0V`, `NEUT`) shows `unknown` until you set it.

An unnamed signal that touches no simulated chip shows nothing instead of `unknown`.

## Reasons

The **Why** column of the side panel:

| Shown | Means |
|---|---|
| `stopped by Q1, Q2, RV1` | These parts are not simulated; they touch the signal directly or through resistors |
| `pulled by R2 toward VCC` | Nothing drives the signal, and this resistor gives its state |
| `set to 0, U2.11 at 1` | The two sides of a conflict: your state, and what pin 11 of `U2` outputs |

A signal that is not driven says it in the **State** column: the output that is cut off, and the signal that cuts it off.

## Buttons

| Button | Where | Does |
|---|---|---|
| **Simulate** | header | Shows or hides the states |
| **0**, **1** | side panel, next to a named signal | Sets the signal; not offered on the ground or a supply |
| **Remove** | side panel, next to a signal you set | Removes that state |
| **Remove all** | header | Removes every state you set, at every level |
| **Play** | header | Replays your last change, one step per second |
| **Backward**, **Forward** | header | Moves by one step and pauses |
| **Stop** | header | Ends the playback and shows all the states |

Setting a signal, changing level or turning **Simulate** off also ends the playback.

## Parts

| Part | In the simulation |
|---|---|
| `74LS125`, `74HC125` | Simulated: each gate copies its input when its enable is 0, and is cut off when it is 1 |
| Resistor with two pins | Passes a state, or pulls toward a supply or the ground |
| Diode, LED, capacitor, connector | Ignored: passes nothing, stops nothing |
| Any other part: transistor, regulator, inductor, potentiometer, jumper, other chip | Stops the simulation |

A chip is recognised when its value is exactly one of the two names, in upper or lower case, or through a [`chip` line](/c4-ish/reference/blocks-text/#lines). The details of a block list its chips that are not simulated.

## How long your states last

| Event | States you set |
|---|---|
| Changing level | Kept: a signal has one state on the whole board |
| The schematic or the blocks text changes while the page is open | Kept, except on signals that are gone or have become a supply or the ground |
| Opening or reloading the page | None |
