<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.svg">
    <img alt="c4-ish" src="docs/images/banner-light.svg">
  </picture>
</h1>

The functional blocks of a KiCad project, kept as text and viewable without KiCad.

[Docs](https://f2x.github.io/c4-ish/) · [Live demo](https://f2x.github.io/c4-ish/demos/pic_programmer.html) · [Tutorial](https://f2x.github.io/c4-ish/tutorial/first-project/)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![Node.js 22.18 or later](https://img.shields.io/badge/node-%E2%89%A522.18-informational)
[![Docs](https://github.com/F2X/c4-ish/actions/workflows/docs.yml/badge.svg)](https://github.com/F2X/c4-ish/actions/workflows/docs.yml)

![The blocks of the KiCad pic_programmer demo, with their power rails and signals](docs/images/pic_programmer.png)

## What is c4-ish? Why "-ish"?

A schematic answers *how is it wired?*. A design review asks *what does it do, and what goes between its parts?*: that answer usually lives in a slide that drifts away from the design.

c4-ish reads the `.kicad_sch` files of a project, proposes one block per function, and draws the signals and power rails between them. You correct the blocks in a plain text file that you version next to the design, and you share the result as one HTML page.

It borrows the nested levels and the text-first habit of the [C4 model](https://c4model.com/) and [LikeC4](https://likec4.dev/), hence the name; it leaves out their element kinds, and lets the schematic do most of the drawing. [More on the name](https://f2x.github.io/c4-ish/explanation/why-c4-ish/).

## What does it look like?

The blocks live in `<project>.blocks`, next to `<project>.kicad_pro`:

```text
block "Serial port"
  J1 R2 R4 R6
  role RS-232 to the PC
block "Level buffers"
  U2 R1 D2 D3 R3 D4 D5 R5 D6 D7 R12 R13
block "VCC_PIC switch"
  Q3 R19 R20 D11 JP1 R21 D12
  supplies VCC_PIC
block "5 V supply"
  P1 D1 C2 U3 C1 R14 D9
```

Serve the view while you edit, or write it as one page:

```sh
c4-ish ~/pic_programmer
c4-ish ~/pic_programmer --static pic_programmer.html
```

The links, the rails and their names come from the schematic: c4-ish never invents a signal name. An unnamed net reads by its pins, such as `R8.1 – U2.3`.

On a digital board, tick **Simulate** in the page to set inputs to 0 or 1 and see which signals follow. [How to simulate a board](https://f2x.github.io/c4-ish/how-to/simulate-a-digital-board/).

## Getting started

c4-ish is not published on npm yet. It needs Node.js 22.18 or later; KiCad is not needed.

```sh
git clone https://github.com/F2X/c4-ish.git
cd c4-ish
npm ci
npm link
c4-ish <KiCad project folder>
```

Then follow the [tutorial](https://f2x.github.io/c4-ish/tutorial/first-project/), or read the [blocks text reference](https://f2x.github.io/c4-ish/reference/blocks-text/).

## Status

First version, in progress, tried on three demo projects that ship with KiCad: `complex_hierarchy`, `ecc83` and `pic_programmer`. The board layout (`.kicad_pcb`) is not read.

## Development

| Command | Does |
|---|---|
| `npm test` | Unit, acceptance and end-to-end tests |
| `npm run typecheck` | TypeScript check |
| `npm run e2e:update` | Rewrites the end-to-end snapshots in `test/expected/e2e/` |
| `cd site && npm ci && npm run dev` | The docs site, with the demo pages built from the fixtures |

## License

[MIT](LICENSE). The KiCad demo projects in `test/fixtures/` come from the KiCad project and stay under CC BY-SA 4.0: see [`test/fixtures/SOURCE.md`](test/fixtures/SOURCE.md).
