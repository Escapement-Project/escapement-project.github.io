+++
title = "Verge"
description = "Open CMSIS-DAP firmware for NXP's MCU-Link and MCU-Link Pro, and verge, the tool that installs and updates it."
template = "verge.html"

# The docs, in the order the page lists them. Each lives in its code repository, beside the code it
# describes; .github/verge-docs.py copies them into content/verge/docs/ before the build. `name` is
# the page's address under /verge/docs/; a doc whose file does not exist yet shows as coming.
# `about` is the line under its link; a group's `about` is its row on the overview. `search_title`,
# where a doc has one, is its page's <title> in place of `title`, so a search for the task finds it.
# `was` lists the names a doc's page had before; those addresses lead to it, with their anchor. `board`
# puts the drawing of both boards (templates/partials/board.html) at the top of the page. A changelog's
# `release` names what it releases, for the latest release and its date on Verge's page.
# A group with `inside = true` is for those who work on the firmware: its docs are listed on the page
# the doc without a `repo` names, not in the docs' index or beside the other docs, and a search shows
# them after the rest.
[[extra.groups]]
title = "Do it"
about = "Step by step: installing Verge, loading and debugging a program, reading its printouts, measuring current, and getting help."
docs = [
  { name = "getting-started", title = "Install Verge", search_title = "Install Verge on an MCU-Link", repo = "verge", path = "docs/getting-started.md", about = "Put it on your probe, check that it worked, and go back to NXP's firmware if you want to." },
  { name = "load-and-debug", title = "Load and debug a program", search_title = "Load and debug a program with an MCU-Link", repo = "verge", path = "docs/load-and-debug.md", about = "Connect your board, load your program with probe-rs, and debug it in VS Code or GDB." },
  { name = "printouts", title = "See your printouts", search_title = "Read printf, RTT and SWO output with an MCU-Link", repo = "verge", path = "docs/printouts.md", about = "Read what your program prints, over a serial port, RTT or SWO." },
  { name = "measure-current", title = "Measure your board's current", search_title = "Measure a board's current with an MCU-Link Pro", repo = "verge", path = "docs/measure-current.md", about = "Wire the Pro in line with your board's supply, watch what it draws, and work out battery life." },
  { name = "scripts", title = "Scripts and many probes", search_title = "Use MCU-Links in scripts and CI", repo = "verge", path = "docs/scripts.md", about = "Use verge in a script or a CI job, and set up a whole box of probes." },
  { name = "debug-over-cjtag", title = "Debug over cJTAG", search_title = "Debug a cJTAG chip with an MCU-Link", repo = "verge", path = "docs/debug-over-cjtag.md", about = "Wiring a two-wire JTAG chip, and the build of probe-rs that speaks cJTAG." },
  { name = "help", was = ["updating"], title = "Something wrong? Get help", search_title = "Fix an MCU-Link that doesn't work", repo = "verge", path = "docs/help.md", about = "What to do when a probe, an update or a connection doesn't work, and where to ask." },
]

[[extra.groups]]
title = "Look it up"
about = "Every pin, jumper, command and limit, and what each release changed."
docs = [
  { name = "pins-and-jumpers", was = ["probes", "pro"], board = true, title = "Pins and jumpers", repo = "mculink-verge", path = "docs/probes.md", about = "Both boards drawn, with every connector, pin, jumper and light: search for ground, reset or J4." },
  { name = "verge-command", title = "The verge command", repo = "verge", path = "docs/command.md", about = "Every command and its options, and where releases come from." },
  { name = "desktop-app", title = "The desktop app", repo = "verge", path = "docs/desktop-app.md", about = "What each view and control does, the graph included." },
  { name = "energy", title = "Energy readings in detail", repo = "verge", path = "docs/energy.md", about = "How far to trust the Pro's readings, its two current ranges, and what is in a recording." },
  { name = "speeds-and-limits", was = ["wires", "trace-and-serial"], title = "Speeds and limits", repo = "mculink-verge", path = "docs/wires.md", about = "How fast SWD, JTAG, cJTAG, SWO and the serial ports run, beside NXP's firmware, and what slows them." },
  { name = "firmware-changelog", release = "Firmware", title = "Firmware changelog", repo = "mculink-verge", path = "CHANGELOG.md", about = "What each firmware release changed, for users and for tools that drive the probe." },
  { name = "verge-changelog", release = "Command and app", title = "verge changelog", repo = "verge", path = "CHANGELOG.md", about = "What each release of verge and verge-gui changed." },
]

[[extra.groups]]
title = "Build on it"
about = "Drive the probe from your own program, or change the firmware."
docs = [
  { name = "own-program", title = "Use it from your own program", search_title = "Control an MCU-Link from Python, Rust or USB", repo = "verge", path = "docs/own-program.md", about = "Drive the probe from Python or any language, from Rust, or with raw USB commands." },
  { name = "host-interface", title = "Host interface", repo = "mculink-verge", path = "docs/host-interface.md", about = "How the probe identifies itself, its vendor commands, Verge Aux and the energy stream." },
  { name = "library", title = "The verge-probe library", repo = "verge-probe", path = "docs/library.md", about = "Finding probes, debugging with Verge's commands beside probe-rs, and the Pro's supply, pins, bridges and energy, from Rust." },
  { name = "change-the-firmware", was = ["building-the-firmware", "building-verge"], title = "Change the firmware", search_title = "Build and change the MCU-Link's firmware", repo = "mculink-verge", path = "docs/change-the-firmware.md", about = "Build Verge, put your build on a probe, and get back to a release." },
  { name = "inside", title = "How Verge works inside", about = "The firmware's design, one page a subject, and the log of what the bench measured." },
]

[[extra.groups]]
title = "The firmware"
inside = true
about = "How the firmware works inside: the two cores, concurrency, the buses, timing, code generation, cJTAG, the boards and the stacks."
docs = [
  { name = "architecture", title = "Architecture", repo = "mculink-verge", path = "ARCHITECTURE.md", about = "What each core runs, and the path from each USB interface to its feature." },
  { name = "concurrency", title = "Concurrency", repo = "mculink-verge", path = "CONCURRENCY.md", about = "The state the cores, interrupts and DMA share, and what orders each access." },
  { name = "buses", title = "Buses", repo = "mculink-verge", path = "BUSES.md", about = "Which code uses which bus port, and when." },
  { name = "timing", title = "Timing", repo = "mculink-verge", path = "TIMING.md", about = "The timing rules the SWD generator places instructions by." },
  { name = "code-generation", title = "Code generation", repo = "mculink-verge", path = "CODEGEN.md", about = "Generating the SWD, JTAG and cJTAG transfers at runtime." },
  { name = "cjtag", title = "cJTAG", repo = "mculink-verge", path = "CJTAG.md", about = "cJTAG as the firmware uses it: the standard, the wire, and ARM's paths." },
  { name = "boards", title = "Boards", repo = "mculink-verge", path = "BOARDS.md", about = "Both boards' pins and straps, and the Pro's circuits." },
  { name = "stacks", title = "Stacks", repo = "mculink-verge", path = "STACK.md", about = "Where each core's stack sits, and how an overflow is caught." },
  { name = "testing", title = "Testing", repo = "mculink-verge", path = "TESTING.md", about = "What each check of the firmware looks for, and what to suspect when a build misbehaves." },
  { name = "cjtag-targets", title = "cJTAG targets", repo = "mculink-verge", path = "docs/cjtag-targets.md", about = "Bringing up a TI cJTAG target: power, the activation, other formats and detach." },
]

[[extra.groups]]
title = "The evidence"
inside = true
about = "The evidence behind the figures on the other pages: what the bench measured, newest first."
docs = [
  { name = "measurement-log", title = "Measurement log", repo = "mculink-verge", path = "MEASUREMENTS.md", about = "What the bench measured, each entry dated and true of the build it names." },
]
+++
