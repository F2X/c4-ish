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
