---
title: Signals and rails
description: How c4-ish turns nets into links between blocks.
---

Every link on the view comes from the nets of the schematic. c4-ish invents none.

## A signal

A net that touches components in two blocks becomes a signal between them. When the net has a label placed by the author, the link shows that name: `DATA-RB7`.

## An unnamed signal

When no label names the net, c4-ish does not make a name up. It shows the pins the net connects, as reference and pin number: `R8.1 – U2.3`. You can find them in KiCad in one look, and a label placed later replaces them.

A link that carries only unnamed signals is dotted, so that it reads as "to be named".

## A power rail

A net that feeds power, from a regulator output or a declared `supplies` line, becomes a rail. It is drawn thick, from its source block to the blocks it reaches, so the eye can follow the power from top to bottom.

## Why only three signals per link

A bus can carry dozens of nets. The link shows the first three and `+N`; the details of the link list them all.
