---
title: Open your first project
description: Install c4-ish, open a KiCad demo, then correct its blocks by hand.
---

In this tutorial you open the `pic_programmer` demo that ships with KiCad, look at the blocks c4-ish drafts, then rename and regroup them by editing a text file. It takes about ten minutes.

## Before you start

- Node.js 22.18 or later: `node --version`.
- Git.
- You do **not** need KiCad.

## 1. Install c4-ish

c4-ish is not published on npm yet. Install it from its repository:

```sh
git clone https://github.com/F2X/c4-ish.git
cd c4-ish
npm ci
npm link
```

`npm link` puts the `c4-ish` command on your path. Check it:

```sh
c4-ish
```

It answers with its usage line.

## 2. Get a copy of the demo

Copy the demo out of the repository, so that the files c4-ish writes stay out of it:

```sh
cp -R test/fixtures/pic_programmer ~/pic_programmer
```

## 3. Open it

```sh
c4-ish ~/pic_programmer
```

c4-ish prints an address such as `http://127.0.0.1:53017/`. Open it in your browser.

You see the board as one box. Click it to go one level down: c4-ish proposes one block per main component, such as `U2 · 74HC125` or `U3 · 7805`, draws the signals between them, and the `VCC` rail from `U3 · 7805` to the blocks it feeds.

## 4. Look at the text it wrote

c4-ish wrote `~/pic_programmer/pic_programmer.blocks`. Open it in your editor:

```text
# c4-ish blocks · pic_programmer
block "U2 · 74HC125" proposed
  U2 R1 D2 D3 R3 D4 D5 R5 D6 D7 R12 R13 R8 Q1 R11 R7 Q2 R9 D8 R17 R18 Q3 R19 R20 D11 C9
block "J1 · DB9-FEMAL" proposed
  J1 R2 R4 R6
block "U3 · 7805" proposed
  P1 D1 C2 U3
…
```

Each `block` line names a block; the lines under it list the KiCad references it holds. `proposed` means c4-ish guessed it.

## 5. Correct a block

Rename the `U3 · 7805` block, drop `proposed`, and say what it is for:

```text
block "5 V supply"
  P1 D1 C2 U3
  role Makes VCC from the 8 to 15 V input
```

Save. The page in your browser refreshes by itself: the block is now called **5 V supply**, the `VCC` rail now starts from it, and its role sits under its name.

## 6. Share it

Stop the server with Ctrl+C, then write the view as one page:

```sh
c4-ish ~/pic_programmer --static ~/pic_programmer.html
```

Send `pic_programmer.html` to anyone: it opens in a browser, offline, without c4-ish or KiCad.

## What you learned

- c4-ish drafts blocks from the schematic and writes them to `<project>.blocks`.
- You correct the architecture by editing that file; the view follows.
- `--static` turns the view into a page you can share.

Next: [group components into blocks](/c4-ish/how-to/group-components/), or read the [blocks text reference](/c4-ish/reference/blocks-text/).
