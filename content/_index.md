+++
title = "Escapement Project"
description = "The first is Verge, open firmware for NXP's MCU-Link debug probes. tickwave is a web viewer for mixed-signal captures."

# The hero's statement and its lede, which the link preview carries too (design/build.py).
# `repos` are the repositories that get a link preview (design/build.py): `summary` is the line on it,
# `icon` an icon from design/tokens.toml's [icon], and `licence` one that differs from the default.
[extra]
statement = "Open debug tools that are correct, fast and easy to use"
lede = "Verge is open firmware for NXP's MCU-Link debug probes. tickwave shows logic analyser recordings in your browser."
licence = "Apache License 2.0"

[[extra.repos]]
name = "mculink-verge"
summary = "Open CMSIS-DAP firmware for NXP's MCU-Link and MCU-Link Pro, with SWD, JTAG and cJTAG."
icon = "verge"
language = "C"

[[extra.repos]]
name = "verge"
summary = "Install, update and control Verge on NXP's MCU-Link, from the command line or a desktop app."
icon = "verge"
language = "Rust"

[[extra.repos]]
name = "verge-probe"
summary = "The Rust library under verge: probe discovery, updates, the Pro's bridges and energy monitoring."
icon = "verge"
language = "Rust"

[[extra.repos]]
name = "mculink-bench"
summary = "How Verge compares with NXP's firmware, and the tools that measure it."
language = "Python, Rust"

[[extra.repos]]
name = "mculink-stock-notes"
summary = "What NXP's firmware for the MCU-Link does, observed on running probes."
language = "Notes"

[[extra.repos]]
name = "tickwave"
summary = "A web viewer for mixed-signal captures, built to sit inside a page."
icon = "tickwave"
language = "Rust, TypeScript"
licence = "MIT or Apache License 2.0"
+++
