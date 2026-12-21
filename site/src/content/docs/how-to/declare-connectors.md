---
title: Declare a connector and what is outside
description: Turn a connector of the board into a box outside it, with its direction and a name.
---

A connector is the place where the board meets the outside world. Declaring it draws a dashed box outside the board, linked to the block that holds it.

## Declare the connector

Under the block that holds the connector, add `connector <reference> <direction>`:

```text
block "5 V supply"
  P1 D1 C2 U3
  connector P1 in
```

| Direction | Means |
|---|---|
| `in` | Something comes into the board through it |
| `out` | Something leaves the board through it |
| `both` | Exchanges go both ways |

## Name what is on the other side

Add `outside <reference> "<name>"` under the same block:

```text
  outside P1 "8 to 15V supply"
```

Without it, the outside box shows the reference and value of the connector, such as `P201 · CONN_2`.

## What you get

- On the first level, the board and one box per connector around it.
- On the link, the signals or power the connector carries, with the direction.
- In **What comes in** and **What goes out**, one row per connector.
