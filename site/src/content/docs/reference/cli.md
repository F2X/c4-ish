---
title: Command line
description: Arguments, modes and messages of the c4-ish command.
---

```text
c4-ish <KiCad project folder> [project] [--port <number> | --static <page.html>]
```

## Arguments

| Argument | Default | Means |
|---|---|---|
| `<KiCad project folder>` | `.` | A folder holding at least one `.kicad_pro` |
| `[project]` | the only project of the folder | Which project to open when the folder holds several |
| `--port <number>` | a free port | The port of the served view |
| `--static <page.html>` | — | Write the view to this file, whose name ends in `.html`, and exit, instead of serving it. A page already there is replaced |

## Modes

| Mode | What it does |
|---|---|
| Served (default) | Serves the view at `http://127.0.0.1:<port>/` and refreshes it when you save `<project>.blocks` or a `.kicad_sch` file. Ctrl+C stops it |
| Static (`--static`) | Writes one self-contained HTML page and exits |

## Files

| File | Written by c4-ish | Commit it? |
|---|---|---|
| `<project>.blocks` | Once, as a draft, when it is missing | Yes: it is the architecture |
| `.c4-ish/<project>.json` | When it sees the blocks text saved: the components of the schematic at that moment | Yes: it travels with the folder, so a colleague sees the same "New" and "Changed in the schematic" marks |

## Errors

| Message | Cause |
|---|---|
| `<folder> is not a folder` | The first argument is not a folder |
| `<folder> holds no KiCad project (.kicad_pro)` | No project in it |
| `<folder> holds N projects: …` | Several projects and none named |
| `<folder> holds no project <name>: …` | The named project is not there |
| `--port expects a number`, `--static expects the path of the page to write` | A missing or wrong option value |
| `--static writes an HTML page: <file> does not end in .html` | The file to write is not a page, for example a `.kicad_sch`. Nothing is written |

## Requirements

Node.js 22.18 or later. KiCad is not needed.
