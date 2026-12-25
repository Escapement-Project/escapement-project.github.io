# Design tokens

This folder holds the colours, line patterns and type that the Escapement Project's pages and
verge-gui share. One source, `tokens.toml`, generates everything else:

| Output | For |
|---|---|
| `static/tokens.css` | the site, and any page that keeps a copy |
| `static/fonts/` | the web fonts `tokens.css` loads, subset to Latin |
| `design/out/tokens.rs` | verge-gui's colours, patterns, font list and Verge's mark in motion |
| `design/out/mark.json`, `design/out/tickwave-mark.json` | Verge's and tickwave's marks in motion, which the pages that show them embed |
| `design/out/fonts/` | the fixed font files verge-gui embeds |
| `static/favicon.ico`, `static/apple-touch-icon.png` | the sites' favicon and iOS icon |
| `static/favicon-verge.ico` | the favicon on Verge's page and docs |
| `design/out/boards.html`, `design/out/boards.json` | the two probes' boards on the docs page Pins and jumpers, small on Verge's page, and what their script looks pins and parts up in: below |
| `design/out/icons/` | Verge's app icon for Linux (SVG and PNGs), Windows (ICO) and macOS (ICNS); tickwave's icon (SVG and PNGs) and its pages' favicon; and the org's avatar |
| `static/preview.png` | the site's link preview |
| `static/cards/` | the link previews of Verge's pages and docs, and of the measurements page |
| `design/out/cards/` | the link preview of tickwave's pages, which tickwave's site copies |
| `design/out/previews/` | each repository's social preview, to upload on GitHub |

Edit `tokens.toml`, or `boards.toml` for the boards, then rebuild:

```sh
uv run design/build.py
```

The source fonts download once, from google/fonts at the commit `tokens.toml` pins. The icons
come from the marks in `marks/`. The link previews also read the landing's statement and lede, and
the repositories, from `content/_index.md`; Verge's description from `content/verge/_index.md`; and
the speed they give from `data/landing.json`.

## The boards

`boards.toml` holds what is on each probe's board: every connector, jumper, button and light, where it
sits, what it is for, each pin's name and signals, and the ways a jumper can sit. `board.py` draws both
boards from it, for the docs page Pins and jumpers and, small, for Verge's page. `static/js/board.js` finds and lights the pins,
`static/js/board-parts.js` says what a part is for beside it, on both pages,
and `static/board.css` gives the drawing its colours and plays the lights' patterns.

A part has an address on Verge's page, so a doc can point at it: `/verge/#pro-J4` opens the MCU-Link
Pro's update jumper, and `/verge/#mcu-link-J3` the MCU-Link's.

What the lights say follows Verge's firmware (`src/led.h` and `src/led.c` in mculink-verge). Change
both together: the meanings are in `boards.toml`, the patterns' periods in `board.css`.

## Shared files

The project's pages also share these hand-written files:

| File | What |
|---|---|
| `static/base.css` | the shared base sheet: the header, sections, type, a product's main page, figures, tables, references, the Copy buttons and the footer. A page adds a sheet of its own after it (the site's is `static/site.css`) |
| `design/header.html` | the header every page shows: the mark, the places and the day and night switch. `{{mark}}` stands for the dial and `{{base}}` for the address the links start with. On a product's pages the product's link gives way to its group, below (the site's `templates/partials/header.html` fills the header in for Zola) |
| `design/header-verge.html` | Verge's group, for the header on Verge's pages: the site's and the measurements page's |
| `design/footer.html` | the footer every page shows: the project's name and statement, and under them a line saying the project is not affiliated with NXP |
| `static/js/face.js` | the day and night switch, and the turn between faces: the page dips to the new face's background and comes back up in it (base.css's `.face-cover`) |
| `static/js/header.js` | the header's hairline once the page has scrolled, the mark on the section of the page the reader is in, the header's return when the reader scrolls up on a page where it scrolls away, the published address for a page opened from disk, and the project's mark in motion, below |
| `static/js/mark.js` | the marks in motion on their plates, below. A plate's mark waits for any mark the page plays first, `window.marksWait`, so two never play at once |
| `static/js/copy.js` | a Copy button on each command (`.console`) and on each code block in a doc (`article.doc pre`), except a block marked as text or output, which is a program's output |
| `static/doc.css`, `static/js/doc.js` | a product's docs: the docs index, a doc's text, and its frame. The frame is the contents in a rail beside the text, with the reader's place marked on it. On a narrow screen it is a bar that names the section and opens the contents as a sheet. The markup is below |
| `static/js/search.js` | a product's docs search: a field on the docs index and at the top of the rail, the sections found in the contents' place, the words marked in the page a result opens. Each product's build writes its index, below |

Edit them here. The copies elsewhere are taken from these.

### A product's group in the header

On a product's own pages the header shows the product's pages beside its name, on one rule. The page
shown sits on a heavier stretch of the rule (base.css). A page's build puts the group in place of
the product's link, which `design/header.html` has once:

```html
<span class="product"><a href="{{base}}/verge/" data-page="verge">Verge</a><a href="{{base}}/verge/docs/" data-page="verge/docs" aria-label="Verge docs">Docs</a><a href="{{base}}/verge/measurements/" data-page="verge/measurements">Measurements</a></span>
```

The product's link comes first, then its pages. Docs shows as "Docs", and its accessible name
names the product (`aria-label="Verge docs"`), so a screen reader that lists the page's links
says whose docs they are. The build marks where the reader is with `aria-current`:

- the page's own entry: `"page"`;
- the entry a page sits inside, as Docs is for a doc: `"true"`;
- the product's link: `"true"`, or `"page"` on the product's main page.

Verge's group is `design/header-verge.html`, which the site and the measurements page both use.
tickwave's site writes its own.

### A product's main page

A product's main page opens with its head, in base.css's parts:

```html
<div class="wrap product-head">
  <div class="product-id">
    <div class="plate" data-mark="verge"><svg>…</svg></div>
    <div><h1>Verge</h1><p class="sub">…</p></div>
  </div>
  <div class="two">
    <div><p class="lede">…</p><p>…</p><p class="ways"><a>…</a><a>…</a></p><p class="status">…</p></div>
    <div class="product-figure">…<p>…</p><p><a>…</a></p></div>
  </div>
</div>
```

The plate holds the product's mark from `marks/`, inlined. The figure beside the lede ends with
its caption and a link to the whole of what it shows. The sections below the head use the same
sheet: `ol.steps` for numbered steps, `ul.steps` for points in the same columns, `.console` for a
command, `.after` for a line after them and `.doc-rows` for the product's docs.

### A product's docs

Each product builds its own docs, into the markup below. doc.css, doc.js, search.js and copy.js do
the rest, so the docs read and work the same whoever built them. The site's templates are
`templates/verge-docs.html` and `templates/verge-doc.html`. tickwave's site writes its own.

The docs index:

```html
<div class="wrap docs-index">
  <div class="docs-head">
    <h1>Verge's docs</h1>
    <search class="find" data-index="search.json">…</search>
  </div>
  <p class="intro">Where the docs are written, in a line.</p>
  <div class="found" id="found" role="listbox" aria-label="Sections found" hidden></div>
  <div class="doc-groups">
    <div id="a-group">
      <h2 class="group">A group</h2>
      <ul>
        <li><a href="…">A doc</a><p>What it covers.</p></li>
      </ul>
    </div>
  </div>
</div>
```

A doc page:

```html
<div class="wrap doc-wrap">
  <button class="doc-bar" type="button" aria-expanded="false" aria-controls="doc-rail">
    <span class="label">Contents</span><span class="where">The doc's title</span></button>
  <div class="doc-rail" id="doc-rail">
    <search class="find" data-index="search.json">…</search>
    <div class="doc-list">
      <nav class="doc-nav" aria-label="…">
        <ul>
          <li><a href="…">Another doc</a></li>
          <li><a href="…" aria-current="page">This doc</a>
            <ul class="toc">
              <li><a href="#a-section">A section</a>
                <ul><li><a href="#a-subsection">A subsection</a></li></ul></li>
            </ul></li>
        </ul>
      </nav>
      <div class="found" id="found" role="listbox" aria-label="Sections found" hidden></div>
    </div>
  </div>
  <article class="doc">
    <h1>The doc's title</h1>
    <h2 id="a-section">A section<a class="anchor" href="#a-section" aria-label="Link to this section">#</a></h2>
    …
    <p class="doc-source">From <a href="…">its repository</a>, where changes to this page go.</p>
  </article>
</div>
```

- The docs sit in groups or in one list. In groups, the index has a `.group` heading over each list.
  The rail has a `<details class="group">` for each, with a `<summary>` and its `<ul>`, and the
  reader's group is open. In one list, the index has one `<div>` with no heading, and the rail a
  bare `<ul>`. A doc not yet written can be a `<span class="coming">` in place of its link.
- The search field is `templates/partials/find.html`'s markup, with the product's index at
  `data-index`. Its label names the product's docs. Without it the page works as a plain list.
- Each `.toc` link's fragment is the `id` of its heading in the doc. A subsection's list shows
  while the reader is in its section.
- Headings h2 to h4 end with the link to themselves; the h1 has none.
- In inline code (a `<code>` outside a `<pre>`), each word of up to 22 characters is a `<span
  class="word">`, which doc.css keeps on one line. A word is a run between spaces: `<code><span
  class="word">verge</span> <span class="word">update</span></code>`. A longer word, such as a path,
  is left bare and breaks anywhere. A list item at 320 px holds 23 characters of code in Firefox,
  whose code face is the wider. The 23rd is left for punctuation against the word. A list inside a
  list holds 19, so a longer word kept whole there sticks out past the text. The site's pass is
  `.github/code-words.py`, run after `zola build`.
- The page's title is the doc's name as the rail lists it, then the product, then the project:
  "Host interface – Verge – Escapement Project", and the index's "Docs – Verge – Escapement
  Project".
- The root needs the `js` class before the page draws, as the header does. Without it, a narrow page
  shows the contents above the text and no bar.

### The search index

search.js reads `{"docs": [[title, address], ...], "sections": [[doc, id, heading, text], ...]}`
from the field's `data-index`. A doc can have a third item, the name of a page that lists docs set
apart, such as the ones about a product's insides: a search shows those after all the others, under
that name. The docs are in the index's order, and each doc's sections in page
order. `doc` is a doc's place in `docs`. Every address is relative to the index file. Each product's
build writes the index to this definition (the site's is `.github/search-index.py`, run after `zola
build`):

- A doc's text is its `article.doc` and nothing outside it.
- A doc's title is its name as the rail lists it.
- The first section is the text after the h1 and before the first h2 or h3 with an id. Its heading
  is the doc's title and its id is `""`. It is left out when it is empty.
- Then each h2 or h3 with an id starts a section, which runs to the next h2 or h3 with an id. A
  heading without an id does not start one: its text joins the section it is in. A heading's
  section is kept even with no text of its own, as when an h3 follows its h2 directly. h4 and
  deeper stay in their section.
- Text, a heading's included, is plain, with its whitespace collapsed and a space between blocks.
  These are left out wherever they sit, headings included: `svg`, `script`, `style`, the heading
  link (`.anchor`) and the source line (`.doc-source`).

## Keeping copies current

A page or program outside this repository keeps its own copy of the files it uses. To check them,
run this from this repository:

```sh
uv run design/build.py --check ../mculink-bench/page/tokens.css ../mculink-bench/page/out/fonts/* \
    ../mculink-bench/page/dial.svg ../mculink-bench/page/favicon-verge.ico \
    ../mculink-bench/page/base.css ../mculink-bench/page/header.html ../mculink-bench/page/header-verge.html \
    ../mculink-bench/page/footer.html ../mculink-bench/page/face.js ../mculink-bench/page/header.js \
    ../verge/gui/icons/*.png ../tickwave/crates/desktop/src/tokens.rs \
    ../tickwave/crates/desktop/fonts/*.ttf ../tickwave/crates/desktop/fonts/*-OFL.txt \
    ../tickwave/site/tokens.css ../tickwave/site/fonts/* ../tickwave/site/dial.svg \
    ../tickwave/site/base.css ../tickwave/site/header.html \
    ../tickwave/site/footer.html ../tickwave/site/face.js ../tickwave/site/header.js \
    ../tickwave/site/copy.js ../tickwave/site/doc.css ../tickwave/site/doc.js ../tickwave/site/search.js \
    ../tickwave/site/mark.js ../tickwave/site/tickwave.svg ../tickwave/site/tickwave-mark.json \
    ../tickwave/site/favicon-tickwave.ico ../tickwave/site/card-tickwave.png
```

The copies:

- the measurements page in mculink-bench: `page/tokens.css`, `page/out/fonts/`, `page/dial.svg`,
  Verge's favicon `page/favicon-verge.ico`, and the shared files `page/base.css`,
  `page/header.html`, `page/header-verge.html`, `page/footer.html`, `page/face.js` and
  `page/header.js`. The page inlines all but the fonts, so after updating a copy, rebuild the page.
  `page/build.py --check` fails while the page still carries the old one.
- verge-gui in verge: the app icon's PNGs in `gui/icons/`.
- tickwave's desktop crate, `crates/desktop`, which gives verge-gui and tickwave's own viewer their
  colours and fonts: `src/tokens.rs`, and the fixed fonts and their licences in `fonts/`.
- tickwave's site: `site/tokens.css`, the web fonts and their licences in `site/fonts/`,
  `site/dial.svg`, its favicon `site/favicon-tickwave.ico` from `out/icons/`, its link preview
  `site/card-tickwave.png` from `out/cards/`, its mark `site/tickwave.svg` from `marks/`, the mark's
  motion `site/tickwave-mark.json` from `out/`, and the shared files `site/base.css`,
  `site/header.html`, `site/footer.html`, `site/face.js`, `site/header.js`, `site/copy.js`,
  `site/doc.css`, `site/doc.js`, `site/search.js` and `site/mark.js`.

The check rebuilds everything from `tokens.toml`, the marks and the content the previews show. It
fails if a committed output differs from that build, if the build no longer makes a file it made
before (`design/out/outputs.txt` lists what the last build wrote), or if a copy differs from the
output, mark or shared file of the same name. Copies are matched by name, so the build refuses two
outputs, marks or shared files that share a name and differ. It always writes the same bytes for the
same source, on any system. That is why it pins fontTools, Brotli, resvg and Pillow exactly. The
publish workflow runs the check, and the measurements page's, before it builds the site.

## Colours

Every colour has a role, and a role keeps its meaning wherever it appears. Each role has a day and a
night value. `tokens.css` sets the day values on `:root`. It sets the night values when the page
sets `data-face="night"` on `<html>`, or when the system prefers dark and the page has not set
`data-face="day"`. Any element with `data-face` takes that face's values. The switch's turn uses
that to show the new face over the old. The night values are for the screen alone. Paper is white, and a
browser leaves backgrounds out unless asked, so a page prints in its day values.

| Role | Day | Night | For |
|---|---|---|---|
| `page` | `#dce8ed` | `#0e1216` | the page behind everything |
| `surface` | `#eef4f6` | `#151b21` | panels and figures |
| `raised` | `#ffffff` | `#1b232b` | what sits above a surface |
| `sunken` | `#cbd9e0` | `#0a0d10` | wells and inputs |
| `hair` | `#bccbd3` | `#29333c` | dividers |
| `rule` | `#738691` | `#636e79` | stronger lines and control outlines, at least 3:1 against page, surface and raised |
| `ink` | `#11171d` | `#e6ebee` | text, and the interaction layer |
| `ink-2` | `#525f6a` | `#aab5be` | secondary text |
| `lume` | `#c4f03c` | `#c4f03c` | the identity: a fill only, never a line or text |
| `on-lume` | `#11171d` | `#11171d` | text and marks on lume |
| `plate` | `#11171d` | `#11171d` | the plate under the marks and app icons |
| `plate-line` | `#aab5be` | `#aab5be` | lines drawn on the plate, such as the mark's stems, trace and beam, at partial opacity |
| `hand`, `ring`, `face` | | | unused |
| `window-edge` | `#11171d` | transparent | the edge of a window of lume: the measurements headline's |
| `fault-ink`, `fault-fill` | `#b81c20`, `#ef4b4b` | `#f24e4d`, `#ef4b4b` | something failed |
| `attention-ink`, `attention-fill` | `#924a03`, `#f1710d` | `#f1710d` | something needs a look |
| `on-status` | `#11171d` | `#11171d` | text on a status fill |
| `series-verge` | `#0f8a6c` | `#1aa384` | Verge in data |
| `series-nxp` | `#2a78d6` | `#3987e5` | NXP's firmware in data |
| `series-context` | `#47525c` | `#aab5be` | reference probes in data |

Every text role (`ink`, `ink-2` and both status inks) keeps at least 4.5:1 on page, surface, raised
and sunken, in both faces. In each status pair, the ink is for text and lines, and the fill for
areas. A status colour always comes with an icon or words, because fault and attention sit close:
10.3 apart in normal vision and 2.1 under deuteranopia by day (OKLab ΔE ×100).

On the boards, lume marks what is lit: a signal's pins and its button, a green light, and a fitted
jumper. A red light takes the fault fill, as its own colour rather than a status.

Interaction has no hue. Focus is a 2 px ink ring. What the pointer is on gets a wash of ink at
12 % (`--wash`), and what is selected an ink fill with page text.

Nothing moves under the reader. A readout's words and figures hold their places as the values
change: the figures are tabular, and a word that changes is set as wide as its widest form. A label
keeps off what it reads. An embedded chart or recording holds its height from the first paint,
before its script loads, and keeps it. A control stays where the reader pressed it. One that opens
or switches something undoes it when pressed again: Open becomes Close.

## Data

A colour follows the probe it measures, never its rank, so a filter never repaints what remains.
Verge and NXP's firmware are 18.0 apart under colour-vision deficiency and 18.9 in normal vision
(OKLab ΔE ×100) on both faces' surfaces. Both status inks are at least 9.7 from both. The status
fills come closer: by day the fault fill is 6.1 from Verge's teal under protanopia. The icon or
words that come with a status colour make up for that. Data sits on page, surface or raised, never
in a sunken well: by day Verge's teal is 2.98:1 on sunken, under the 3:1 a line needs. No third hue
passed against all of these, so reference probes share the context colour and are told apart by
pattern and name. The day context is a step darker than `ink-2`, because at `ink-2` it would sit
12.7 from Verge's teal, under the floor of 15.

Patterns, as stroke dash arrays at a 2 px line:

| Pattern | Dashes | For |
|---|---|---|
| solid | | a probe's headline build (Clang) |
| `--dash-second-build` | `6 3` | its other build (GCC) |
| `--dash-misread` | `2 4` | figures from a clock where the firmware reads wrong; their points hollow |
| `--dash-reference` | `8 3 2 3` | a reference probe |
| `--capture-opacity`, `--capture-width` | 60 %, 1.5 px | a run under energy capture |
| `--dash-capture-second` | `12 4` | a second run of one build under energy capture; the first keeps the build's pattern |
| `--dash-overlay-2` | `6 2 6 6` | the second trace in a row that overlays several |
| `--dash-overlay-3` | `6 2 2 2 2 2` | that row's third trace |
| `--dash-overlay-4` | `2 2 2 2 2 6` | that row's fourth trace |

The overlay patterns say only where a trace sits in its row. tickwave draws them where the
recording gives a trace no pattern of its own.

## Code

Code in the docs takes Catppuccin's colours: Latte by day and Mocha by night. Each of nine roles
has one Catppuccin colour, set in `[code]` in `tokens.toml` and written as `--code-<role>`:

| Role | Catppuccin | Day | Night | More contrast, day |
|---|---|---|---|---|
| `keyword` | mauve | `#8839ef` | `#cba6f7` | `#7a22dd` |
| `type` | yellow | `#df8e1d` | `#f9e2af` | `#855103` |
| `function` | blue | `#1e66f5` | `#89b4fa` | `#024edc` |
| `number` | peach | `#fe640b` | `#fab387` | `#a13c03` |
| `builtin` | red | `#d20f39` | `#f38ba8` | `#ba0530` |
| `operator` | teal | `#179299` | `#94e2d5` | `#03686e` |
| `escape` | pink | `#ea76cb` | `#f5c2e7` | `#9c2d83` |
| `string` | green | `#40a02b` | `#a6e3a1` | `#1b6c02` |
| `parameter` | maroon | `#e64553` | `#eba0ac` | `#950324` |

Comments and punctuation take `ink-2`. Nothing is set in italics.

The highlighters paint with Catppuccin Latte's theme. `[code-latte]` gives the role each Latte
colour becomes, and `build.py` refuses a role whose day colour is not one that `[code-latte]` gives
it. tickwave's docs map the colours as they highlight. Zola highlights Verge's docs in class mode.
`.github/code-colours.py`, run after `zola build`, rewrites Zola's `giallo.css` so each class takes
its role. Zola's highlighter reads a block marked `text` as plain, like one with no language, so
`.github/verge-docs.py` marks program output `output` instead. `config.toml` gives `output` a
grammar that highlights nothing.

Latte gets its look from chroma, not contrast. Seven of its nine colours are under 4.5:1 on the
surface a code block sits on, and the lowest is `type`, at 2.4:1. So each day colour has a second
value at its own hue, darkened until it keeps 4.5:1 on page, surface, raised and sunken. The pages
use these when the reader's system asks for more contrast (`prefers-contrast: more`). Darkening
brings red and maroon together, so `parameter` sits darker than the rest, as far from `builtin` as
Latte has it. Mocha keeps at least 7.5:1 on every ground, so night has one set.

These colours appear only in code. They never mark status or data, so they are not held apart
from those colours: by day `type`, `number`, `builtin` and `parameter` sit close to the status
colours.

## Type

| Role | Face | CSS |
|---|---|---|
| display | Saira, expanded (`wdth` 125), 500 | `--font-display`, `--display-stretch`, `--display-weight` |
| text | Hanken Grotesk, 400 to 600 | `--font-text` |
| figures that change in place | Martian Mono, semi-expanded (`wdth` 112.5), 500 | `--font-figures`, `--figures-stretch`, `--figures-weight` |
| code | Martian Mono, normal width, 500 | `--font-code`, `--code-stretch`, `--code-weight` |

All three have tabular figures. The web fonts set text within 0.05 px of Google Fonts' own cuts.
egui has no variable axes, so verge-gui gets fixed instances, named as the fonts' own style tables
name them: Saira Expanded Medium and SemiBold, Hanken Grotesk Regular, Medium and SemiBold, and
Martian Mono Medium and SemiExpanded Medium.

Until a web font loads, its text sets in a fallback face: Arial, or Courier New for Martian Mono.
The fallback is scaled so the site's text takes the same width on average, and it has the web font's
ascent and descent. Most lines then break where they will in the web font, so little moves when it
arrives. `design/fallbacks.py` fits the numbers in `[[fallbacks]]` from the fixed instances and the
built site's text.

The fonts are under the SIL Open Font License 1.1, with no Reserved Font Name. Each family's
licence sits beside its files.

## Icons

There are three marks in `marks/`: the project's dial with one rising edge, Verge's V of samples,
and tickwave's wave on its ticks. They and every image drawn from them are under CC BY 4.0, with a
note on their use in the repository's README. Each has a master on a 64-unit grid. At 16, 24 and
32 px, a master fitted to the pixel grid takes over (`dial-16.svg`, `verge-24.svg` and so on). Its
straight edges sit on whole pixels, so the mark stays sharp where the scaled master would blur. A
fitted master fills its plate at the size it names.

An icon is a mark on a plate, both set in `tokens.toml` by colour role:

| Icon | Mark | Plate | For |
|---|---|---|---|
| `project` | the dial in `on-lume` | `lume` | the sites' favicon, the iOS icon, the org's avatar |
| `verge` | the V in `lume` | `plate` | verge-gui's app icon, the favicon on Verge's page and docs |
| `tickwave` | the wave in `lume`, its other ticks in `plate-line` | `plate` | tickwave's icon and its pages' favicon, its repository's preview |

A mark's parts with `class="line"` take the icon's `line` colour at its `line-opacity`. The rest
take its `ink`. tickwave's mark is the one that has them: the ticks under the wave's edges are lume,
and the ticks between them grey. Its fitted masters keep two pulses at every size, with fewer,
thinner ticks than the scaled master would draw.

The plate's corners round by 14/64 of its side, and a 64-unit master sits an eighth of the side in
from each edge. iOS and GitHub round an icon's corners themselves, so the iOS icon and the avatar
are square. The macOS icon follows Apple's grid: an 824 plate on a 1024 canvas.

The shared header (`design/header.html`, through `{{mark}}`), the landing page's hero and plates,
and Verge's page's plate inline the 64-unit masters of the dial, the V and the wave. An inlined
master must not refer to anything by `url(#id)`: a page that sets another base URL breaks the
reference. The fitted masters are only ever drawn into images, so their clips are fine. Two drawings
carry their own copy of the dial's geometry, which nothing checks: the band thickness of Verge's
headline bars in `static/js/bars.js`, and the not-found page's dial with its edge left flat in
`templates/404.html`.

Verge's app icon as SVG is `verge-icon.svg`, not `verge.svg`: that is the mark's name. tickwave's is
`tickwave-icon.svg`, for the same reason.

The org's avatar is uploaded by hand, in the org's settings on GitHub:
`design/out/icons/escapement-project-avatar.png`.

## The marks in motion

Verge's mark moves on the landing page's Verge plate, on Verge's page and in verge-gui. Its motion
is a capture taken again, drawn in tickwave's visual language. The V dims to grey while a floor and
stems grow under it. A beam sweeps the plate. As it reaches each sample, the grey one fades and a
new one rises in lume from the floor to its place on the project's step. The step has the low run,
the middle sample half-way up the riser, then the high run. The riser's stem is lume: it is the
step's edge, shown as tickwave's ruler and the project's mark show one. The mark holds on the step,
and the step dims as the hold ends. The next sweep takes the V again the same way.

The site and verge-gui draw it from one source, so they cannot drift apart. The samples' places come
from the marks: `marks/verge.svg`, and `marks/verge-24.svg` for verge-gui's 24 px strip. Everything
else is in `tokens.toml`'s `[motion.mark]`:

- **Times:** the sweep, a sample's rise, the hold on the step, the dim before each sweep (which is
  also how long the stems take to grow and retract), and the rest between plays where it loops.
- **The rise's easing:** the power of an ease-out; 3 is out-cubic, which never overshoots.
- **The step:** each sample's level, from the floor (0) to the top (1).
- **Lines:** the riser's place and the floor's, the beam's run, the line widths and opacities, in
  `plate-line`. A dimmed sample takes the lines' opacity. The trace, floor, stems and dimmed
  samples draw under the lit samples, and the beam over them.

The build writes the result twice: as `tokens.rs`'s `mark` module for verge-gui, and as
`out/mark.json`, which the landing page and Verge's page embed for `static/js/mark.js`. Each drawing
comes with its places and widths in its own units: the 64-unit master on its plate, the fitted 24 px
master, and the landing page's 64-unit box.

To change the timing, edit `tokens.toml` and rebuild, then copy `tokens.rs` into tickwave's
`crates/desktop`. `--check` reports the copy until then. verge-gui takes it from the tickwave
release that carries it.

tickwave's mark moves on the landing page's tickwave plate and on tickwave's page. The time axis
zooms in on one rising edge, which glides to the middle, until it is the only edge in view: the
project's step. It holds there and zooms back out. Its times are Verge's, so both marks reach the
step, hold and return together. It stays still while Verge's samples dim, then zooms in over Verge's
sweep and rise. The zoom's own tokens are in `[motion.tickwave-mark]`:

- **The edge:** the rising edge it zooms to.
- **The scale:** how far it zooms. The build fails unless every other edge leaves the wave's run.
- **The thirds:** the zoom over which a tick at each third fades in, so the ruler stays as dense
  as at rest.

The wave and ruler come from `marks/tickwave.svg`. The build writes them with the times to
`out/tickwave-mark.json`, which the landing page and tickwave's page embed for `static/js/mark.js`.
A plate names its mark with `data-mark="verge"` or `data-mark="tickwave"`.

The project's mark moves in the header, as the logo on every page of the project, and in the landing
page's hero. Its edge is a signal through the ring. In Lock, which the hero plays as it comes into
view, the ring opens on the mark's low run alone, flat as the not-found page draws it. Then a chirp
passes through the ring at one speed, its pulses widening. It slows to rest as one rising edge
reaches the centre, which is the mark. In Again, which the logo plays when a mouse or pen reaches
it, the signal moves on from the mark through a new chirp and locks again. It gathers speed as Lock
sheds it. A tap follows the logo's link and plays nothing. tickwave's ruler runs under the signal
while it moves, and fades once it stops. It has a raised tick on every edge and lower ones between,
in `[icon.tickwave]`'s colours, so a change to tickwave's icon carries into it. The ruler passes
behind the ring. So a page that shows the mark faint, as the hero does, mixes the ring's colour
opaque rather than lowering its opacity.

Its tokens are in `[motion.project-mark]`:

- **Speeds:** Lock's and Again's, and the distance each takes to slow to rest, which Again also
  takes to gather speed.
- **The chirp:** its densest half-period, how many of those open it, how much longer each later
  one is, and the low it ends on. The build fails unless that low fills the ring's left half, so
  only the mark's one edge shows at rest. Lock's lead: the low run before the chirp. The build fails
  if it is short enough to show the chirp's first edge in Lock's first frame.
- **The ruler:** the ticks' width, spacing and heights, the line they stand on, how far under the
  low run the raised ones stop, and the circle inside the ring's outside they are cut to.
- **Floors in pixels:** the least gap between two pulses and the least tick width, spacing and
  heights. Below a pixel's worth each keeps its floor, so the 24 px logo still reads.
- **Fades:** the ruler's, in and out.

The build reads the mark's geometry from `marks/dial.svg` (the ring's radii, the edge's width, its
runs and riser) and writes it with the tokens into `tokens.css` as `--project-mark-*` properties.
`static/js/header.js` reads them there, so every page that has the shared header and tokens has the
logo's motion without embedding anything. A page whose `tokens.css` lacks them keeps the mark still.
The two routes are the rule: a mark that belongs to the header takes its motion from `tokens.css`,
and a mark on a plate takes it from the JSON its page embeds. At rest the mark is the page's own
markup and refers to nothing by id. Its clips exist only while it moves, because Firefox's reader
view breaks such references.

## Link previews

A link to the site shows `static/preview.png`: the landing's hero at rest, its statement and lede
over the project's mark, large and faint and cropped at the card's edges. Each repository gets a
social preview with its name, the `summary` from `content/_index.md`, its language and licence
(the content's default, or its own `licence`). Verge's three repositories also carry Verge's icon
(`icon = "verge"`), and tickwave its own.

A product's pages show their own card, with the product's icon beside a name and one line:

- Verge's page and docs: `static/cards/card-verge.png`, "Verge" and the page's description;
- the measurements page: `static/cards/card-measurements.png`, its title and the landing's headline
  sentence, from the same figures;
- tickwave's pages: `design/out/cards/card-tickwave.png`, its name and its repository's summary.
  tickwave's site copies it.

A site page names its card in `templates/base.html`'s `og_image` block, and the card's words in
`og_image_alt`. The measurements page names its own in mculink-bench's `page/template.html`.

The previews are drawn on the night face, with the plate as ground. They use the fixed fonts the
build makes and never the system's, so any machine draws the same bytes. The build fails when a
character has no glyph in its font, or when text would run past its room: a name into the icon, a
summary into the rule below it. Change the statement, the lede or a summary, and `--check` reports
the preview as stale.

A repository's preview is uploaded to GitHub by hand, in the repository's settings:
`design/out/previews/<repository>.png`.
