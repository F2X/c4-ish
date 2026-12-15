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

Verified on 2026-12-15: two openings of the same unchanged project place the blocks in the same spot with Graphviz ([REQ-VUE-7xp9], S V1). Measured on two fresh copies and on reopening, for the 4 projects of the test set: identical placement.

Consequences:

- Selecting a link ([REQ-VUE-367c], [REQ-VUE-wtcj]) is handled by the page's own SVG.
- A point for a signal shared by more than two blocks ([REQ-VUE-3eqh], [REQ-VUE-fanq]) is a Graphviz node.
- The DOT built for placement is also the base of a DOT export (spec `Projection:` line).

## D5 · Syntax of the blocks text · 2026-12-14 · decided (PM: A, after an enquête on M)

Decision: **A**, a line-based syntax of our own: a line `block "<name>"`, optionally followed by `proposed`, then lines of KiCad references. Each line is read on its own.

```text
# c4-ish blocks · pic_programmer
block "U3 · PIC16F877" proposed
  U3 C4 C5 X1
block "Power"
  U1 C1 C2 D1
```

(Example values are illustrative, not taken from the test set.)

Added on 2026-12-15 (PM `ok`): under a block, a line `supplies <net>` declares that the block is the source of that power net ([REQ-VUE-ygs9]). Several nets are separated by spaces.

Added on 2026-12-15 (PM `ok pour tout`): a line that cannot be read is ignored and pointed out, never read as references ([REQ-VUE-cjbn]). An unreadable block line closes the previous block, so the components below it go to "Ungrouped". `Proposed` is read as `proposed`.

Added on 2026-12-15 (PM `ok`): under a block, a line `role <sentence>` states what the block is for ([REQ-VUE-2v14]). Several `role` lines are read as one sentence. For a block that comes from a sheet, a `block "<sheet name>"` holding only its role is accepted.

| Option | Summary | Verdict |
|---|---|---|
| A | Line-based syntax of our own | Chosen |
| B | LikeC4 syntax | Rejected: braces, C4 element kinds, no pins or nets in its model |
| M | A valid LikeC4 file written one element per line | Rejected after the enquête: a 5-line `specification` header, `= part` after every reference, and a forgotten brace silently re-nests the following blocks in LikeC4 |
| C | YAML | Rejected: no shorter or clearer than A; its behaviour on an indentation error was not measured |

Facts (enquête on M, `likec4` 1.61.1, run on 2026-12-14):

| Test | Result |
|---|---|
| Identifiers `U3`, `R15` as nested elements | `likec4 validate`: valid |
| References on one line separated by `;` | Refused: `Expecting token of type '}' but found ';'` |
| References on one line separated by spaces (`U3 = part C4 = part R15 = part`) | Valid; `export json` gives `pic.U3 pic.C4 pic.R15` and the tag `proposed` |
| A `}` forgotten before the next block | `validate` fails at the end of file, but `export json` exits 0 and nests the next block inside the unclosed one (`pic.power.U1`) |
| A model with no `views` section | A default `index` view exists |

Consequences:

- [REQ-VUE-cjbn] (an unreadable line is ignored with its line number) holds line by line.
- The `proposed` mark carries [REQ-VUE-j9t0]; renaming a block is editing its quoted name ([REQ-VUE-zthj]).
- Interoperability with LikeC4 goes through an export (spec `Projection:` line), not through the file.
- What the text named when the user last saved it ([REQ-VUE-a40w], [REQ-VUE-1vgf], [REQ-VUE-8g3w]) cannot live in the text, which the tool never rewrites ([REQ-VUE-rr3p]): D6.

## D6 · Where the state at the last save of the blocks text is kept · 2026-12-14 · decided (PM: A)

Decision: **A**, a state folder `.c4-ish/` in the project folder, next to the blocks text, written by the tool each time it sees the blocks text saved. It holds the components of the schematic at that moment, each with its reference and its KiCad identity (uuid). It travels with the folder: a colleague who has the folder sees the same marks.

| Option | Summary | Verdict |
|---|---|---|
| A | State folder in the project folder, as LikeC4 does | Chosen |
| B | Per-user cache outside the project folder | Rejected: the marks belong to the folder, not to the user |
| C | A machine section inside the blocks text | Rejected: the tool would rewrite the text ([REQ-VUE-rr3p], M V1) |
| D | The folder's git history | Rejected: a received KiCad folder is not always a git repository |

Facts:

| Fact | Source |
|---|---|
| LikeC4 keeps its manual layouts in the project folder: `getManualLayoutsOutDir` resolves `config.manualLayouts.outDir` against the folder, default `.likec4`, one `${viewId}.likec4.snap` file per view; the page shows `outdated-manual-layout-warning` and `likec4 validate` reports layout drifts when the model changed since | `likec4` 1.61.1 `dist/chunks/node.mjs`, read on 2026-12-14 |

Consequences:

- [REQ-VUE-yqsr] reworded by the PM on 2026-12-14, since the marks belong to the folder: "A project whose blocks text has never been saved shows no "New" or "Changed in the schematic" mark."
- The tool writes only in `.c4-ish/`, never the blocks text ([REQ-VUE-rr3p] holds).
- [REQ-VUE-ex5f] reworded by the PM (2026-12-15) to name the state folder next to the blocks text.
- Gap for the next gap evaluation: a blocks text saved while the command is not running is only noticed at the next opening; the schematic of that moment becomes the reference, and the schematic changes made in between are not marked.

Added on 2026-12-15 (T13): the state also keeps the identity of each component from the first draft on, and of each renumbered component the text still names by its former reference ([REQ-VUE-nf7g], [REQ-VUE-yrcb], [REQ-VUE-8g3w]).

## D7 · Code layout and test set · 2026-12-14 · decided (PM: A)

Decision: **A**, one npm package with three folders, tests run by `node:test` on the TypeScript sources, and the three KiCad demos of the test set copied into the repository.

```text
src/language/   S-expression reader, blocks text, blocks, links, warnings (no I/O)
src/command/    project folder, watching saves, .c4-ish/, server
src/page/       SVG, link selection
test/fixtures/  complex_hierarchy, ecc83, pic_programmer (KiCad 10.0) + CC BY-SA 4.0 licence
```

| Option | Summary | Verdict |
|---|---|---|
| A | One package, three folders, `node:test` | Chosen |
| B | A workspace of packages from the start | Rejected: three `package.json` for one consumer; split when the editor extension, the second consumer, arrives |
| — | Demos downloaded during the tests | Rejected: tests would need the network, and the demos could change unnoticed |

Facts:

| Fact | Source |
|---|---|
| Node `v22.24.0` runs a `.ts` file directly (type stripping, no flag) | Probe file run on 2026-12-14 |
| The KiCad demos are licensed CC BY-SA 4.0 ("All the demo files provided in demos/*") | `LICENSE.README` of the KiCad repository, branches `master` and `10.0`, read on 2026-12-14 |

Consequences:

- `src/language/` imports nothing from `src/command/` or `src/page/`, and does no file or network access: it is the unit D1 keeps separate.
- The fixtures are taken fresh from the KiCad `10.0` branch, never from earlier work copies, with the licence and the source commit noted next to them.
- Acceptance tests carry the anchors of the rules they illustrate in their titles.

## D8 · File name of the blocks text · 2026-12-15 · decided (PM: `<project>.blocks`)

Decision: the blocks text of a project is the file `<project>.blocks` in the project folder, next to `<project>.kicad_pro`, for example `pic_programmer.blocks` or `ecc83-pp.blocks`.

Consequences:

- A folder holding several projects (ecc83 holds `ecc83-pp` and `ecc83-pp_v2`) keeps one blocks text per project, with no clash.
- The state folder `.c4-ish/` (D6) sits next to these files.

## D9 · The static page is a deliverable · 2026-12-15 · decided (PM: "je considère le static comme un livrable")

Decision: besides the served page (D1), the command writes a self-contained static page: `c4-ish <folder> [project] --static <page.html>`. The page carries the placed view and its script inline, needs no server, and the command writes nothing in the project folder for it.

Consequences:

- The static page shows the schematic and the blocks text as they are when it is written; it is not refreshed, and it shows no "New" or "Changed in the schematic" mark unless the state folder `.c4-ish/` already holds a saved state.
- `npm run demo-page` writes `build/demos.html` (ignored by git), one page holding the demos of the test set, with a project picker; it is the page used to check the rendering.
- This is the "static build" that D1 listed as later.

## D10 · Asking which project to open · 2026-12-15 · decided (PM: `ok pour tout`)

Decision: in the command, "asking" which project to open ([REQ-VUE-gjkk]) is listing the projects of the folder and stopping; the user runs the command again with a project name. Opening nothing and writing nothing is what closing the question means ([REQ-VUE-qjb2]).
