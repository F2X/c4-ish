---
title: Simulate a digital board
description: Set inputs to 0 or 1 and see which signals follow.
---

The steps use the [`pic_programmer` demo page](/c4-ish/demos/pic_programmer.html). They are the same on your own board, served or written with `--static`.

## Turn the simulation on

Open the blocks of the board, then tick **Simulate** in the header. Each signal shows its state after its name: `PC-DATA-OUT · 0 (deduced)`.

## Set an input

1. Click the link between **Serial port** and **Level buffers**. The side panel lists its signals.
2. Next to `PC-DATA-OUT`, click **1**.

`DATA-RB7`, on the link to `pic_sockets`, goes to `1 (deduced)`.

When no link carries the signal, click the block that holds it: the panel also lists the signals inside the block.

## See the path of the change

Click **Play**. The view goes back to the states it had before your change, then shows one step per second:

```text
Step 1 of 3: PC-DATA-OUT · 1 (set)
Step 2 of 3: DATA-RB7 · 1 (deduced)
Step 3 of 3: PC-DATA-IN · 1 (deduced)
```

**Backward** and **Forward** move by one step and pause. **Stop** shows all the states again.

**Play** is disabled when your change reaches no other signal of the level shown.

## Go past a part that is not simulated

c4-ish does not simulate transistors, regulators or programmed chips. Set the signal on the other side yourself, to play what the part would do:

1. On the link between **Serial port** and **Level buffers**, set `VPP_ON` to 1.
2. Click the link between `pic_sockets` and **VPP switch**. `VPP-MCLR` is still `unknown`, `stopped by Q2, U5, U6`.
3. Set it to 1 there.

## Make a chip known

c4-ish recognises a chip by its value. When the value is a longer part number, such as `SN74LS125AN`, add a line to the blocks text:

```text
chip U1 74LS125
```

## Start over

Click **Remove** next to one signal, or **Remove all** in the header. Your inputs also go away when you reload the page; nobody else sees them.

## See also

- [Simulation reference](/c4-ish/reference/simulation/): every state, button and part
- [Why a state is unknown](/c4-ish/explanation/why-unknown/)
