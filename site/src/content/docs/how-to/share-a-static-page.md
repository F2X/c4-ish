---
title: Share the view as a static page
description: Write one HTML file that opens without c4-ish, KiCad or a network.
---

```sh
c4-ish <KiCad project folder> [project] --static <page.html>
```

For example:

```sh
c4-ish ~/pic_programmer --static pic_programmer.html
```

The page holds everything: the drawing, the tables, the checks. Attach it to a design review, publish it next to your project, or commit it.

## When the folder holds several projects

Name the project after the folder:

```sh
c4-ish ~/ecc83 ecc83-pp --static ecc83-pp.html
```

Without it, c4-ish lists the projects it found and stops.

## Keep it up to date in CI

Run the same command in your pipeline after each change of the schematic or of the `.blocks` file. The docs of c4-ish build their [live demos](/c4-ish/) this way.
