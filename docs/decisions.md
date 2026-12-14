# Technical decisions: c4-ish

Decisions taken after the functional spec `specs/vue.md` (V1 closed on 2026-12-14). Each one names its options, the facts it rests on, and who decided.

## D1 · Where the tool runs · 2026-12-14 · decided (PM: A)

Decision: **A**, a local command run on a KiCad project folder. It reads the KiCad files, writes the blocks text in the folder at the first opening, and serves the view as a page opened in the user's browser, refreshed when the blocks text is saved. The view never writes the blocks text.

| Option | Summary | Verdict |
|---|---|---|
| A | Local command serving a page in the browser | Chosen |
| B | Web page alone | Rejected: cannot write the blocks text in a chosen folder in Firefox ([REQ-VUE-rr3p], M V1) |
| C | Desktop application (Tauri, Electron) | Rejected for V1: same coverage as A, with window, packaging and macOS signing to carry |
| D | Editor extension (VS Code) | Later: kept open by separating the language service from the page |

Facts:

| Fact | Source |
|---|---|
| `showDirectoryPicker` and `showSaveFilePicker` are not supported in Firefox; Chrome since 86 | `@mdn/browser-compat-data` 8.1.13, read on 2026-12-14 |
| LikeC4 previews with `likec4 serve` (aliases `start`, `dev`), kept running while the text is edited in any editor; it also ships a VS Code extension, `likec4 build` (static website), exports (`export png`, `codegen mermaid/dot/d2/plantuml`, `export drawio`), `import drawio` and `likec4 mcp` | `packages/likec4/README.md` and root `README.md` of github.com/likec4/likec4, read on 2026-12-14 |

Consequences:

- The language service (reading KiCad files and the blocks text, computing blocks, links and warnings) is a unit of its own, used by the page today and by an editor extension, a static build, exports or an AI-assistant server later (the spec's `Projection:` line).
- The command needs read and write access to the project folder; a read-only folder at first opening is gap G7 of evaluation no. 9 (not shown).

## D2 · Language and stack · 2026-12-14 · decided (PM: A)

Decision: **A**, TypeScript for every unit: the language service, the local command and the page.

| Option | Summary | Verdict |
|---|---|---|
| A | TypeScript everywhere | Chosen |
| B | Language service in Rust, page in TypeScript | Rejected: two languages, and a bridge (one binary per platform, or WASM) for the editor extension and the AI-assistant server |
| C | Rust compiled to WASM inside a TypeScript shell | Rejected: two languages plus a WASM toolchain to reuse 259 lines |

Facts:

| Fact | Source |
|---|---|
| The KiCad S-expression reader of forged is `crates/forged-interop-kicad/src/sexpr.rs`, 259 lines, importing only `std`; only `board.rs` depends on `forged-board` and `forged-kernel` | `~/perso/forged`, read on 2026-12-14 |
| LikeC4, its VS Code extension and its MCP server are TypeScript | D1 facts (LikeC4 README) |

Consequences:

- The S-expression reader is ported from `sexpr.rs` to TypeScript, with its error cases.
- How the user installs the command (through Node, or as a standalone binary) is a decision of its own: D3.

## D3 · How the command is installed · 2026-12-14 · decided (PM: A)

Decision: **A**, an npm package run with `npx c4-ish <folder>` for V1. Node is required.

| Option | Summary | Verdict |
|---|---|---|
| A | npm package | Chosen for V1 |
| B | Standalone binary (Node single executable application) | Later: experimental in Node 22, one binary per platform, macOS signing |
| C | Homebrew formula | Rejected: macOS only, a formula repository to maintain |

Facts:

| Fact | Source |
|---|---|
| Node `v22.24.0` builds a single executable only through `--experimental-sea-config` | `node --help`, run on 2026-12-14 |

To verify: whether the electronics engineers who receive a KiCad folder have Node installed. Not checked; if they do not, B becomes the condition for [REQ-VUE-0jvk] beyond V1.

Consequences:

- V1 is opened on the three KiCad demos of the test set by the PM, through `npx`.

## D4 · How the page places and draws blocks and links · 2026-12-14 · decided (PM: A)

Decision: **A**, Graphviz compiled to WASM (`@hpcc-js/wasm-graphviz`) computes the placement; the page draws its own SVG from it.

| Option | Summary | Verdict |
|---|---|---|
| A | Graphviz WASM for placement, own SVG | Chosen |
| B | `elkjs` for placement, own SVG | Rejected for V1: its ports (pins on block edges) are not needed, EPL-2.0 or GPL-3.0, 8.2 MB |
| C | Generate a LikeC4 model and embed `@likec4/diagram` | Rejected: React 19, Mantine, xyflow, xstate; its C4 model has no pins or nets, so link selection must be rebuilt anyway |
| D | Mermaid | Rejected: little control over clicking a link, 20+ dependencies |

Facts:

| Fact | Source |
|---|---|
| `@hpcc-js/wasm-graphviz` 1.32.1: Apache-2.0, no dependency, 2.2 MB unpacked | `npm view`, run on 2026-12-14 |
| `elkjs` 0.12.2: EPL-2.0 OR GPL-3.0-or-later, 8.2 MB unpacked | `npm view`, run on 2026-12-14 |
| `@likec4/layouts` 1.61.1 depends on `@hpcc-js/wasm-graphviz`; `@likec4/diagram` 1.61.1 depends on React 19, Mantine, xyflow and xstate | `npm view`, run on 2026-12-14 |

To verify: two openings of the same unchanged project place the blocks in the same spot with Graphviz ([REQ-VUE-7xp9], S V1). Not measured; it does not separate the options, and it is the first placement test.

Consequences:

- Selecting a link ([REQ-VUE-367c], [REQ-VUE-wtcj]) is handled by the page's own SVG.
- A point for a signal shared by more than two blocks ([REQ-VUE-3eqh], [REQ-VUE-fanq]) is a Graphviz node.
- The DOT built for placement is also the base of a DOT export (spec `Projection:` line).
