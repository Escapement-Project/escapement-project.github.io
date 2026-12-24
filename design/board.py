"""Draws the probes' boards from design/boards.toml, for the board section of Verge's page.

build.py writes what this returns: the drawings, which the page inlines, and what the page's script
looks pins and parts up in.
"""
import json
from html import escape

PITCH = 25.4  # 0.1 in, in the file's units of 0.1 mm


def pin(row):
    n, x, y, name, signals, note = row + ["", "", ""][len(row) - 3:]
    return {"n": n, "x": x, "y": y, "name": name, "tags": signals.split(), "note": note}


def light(row):
    n, x, y, name, note, colour, states = row
    return {"n": n, "x": x, "y": y, "name": name, "tags": [], "note": note, "colour": colour, "states": states}


def read(source):
    """The boards with their pins spelled out, after checking what a drawing alone would not show."""
    known = {s[0] for s in source["signals"]}
    boards = []
    for b in source["boards"]:
        refs = [p["ref"] for p in b["parts"]]
        if len(set(refs)) != len(refs):
            raise ValueError(f"design/boards.toml: {b['name']} names a part twice")
        parts = []
        for p in b["parts"]:
            pins = [pin(r) for r in p.get("pins", [])] + [light(r) for r in p.get("lights", [])]
            strange = {t for q in pins for t in q["tags"]} - known
            if strange:
                raise ValueError(f"design/boards.toml: {b['name']} {p['ref']} has no such signal: {', '.join(sorted(strange))}")
            parts.append({k: v for k, v in p.items() if k != "lights"} | {"pins": pins})
        boards.append(b | {"parts": parts})
    return boards


def draw(b):
    out = []
    width, height = b["size"]
    big = width > 400  # the Pro: labels beside its lights, on their right

    def rect(x, y, w, h, cls, r=2.0):
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:g}" class="{cls}"/>')

    def circle(x, y, r, cls):
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:g}" class="{cls}"/>')

    def text(x, y, side, words, cls=""):
        out.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{side}"{cls and f" class={chr(34)}{cls}{chr(34)}"}>{escape(words)}</text>')

    rect(0, 0, width, height, "pcb", 6 if big else 4)
    for x, y in b["holes"]:
        circle(x, y, 23, "ring")
        circle(x, y, 16, "hole")
    for x, y, w, h in b["blocks"]:
        rect(x - w / 2, y - h / 2, w, h, "package", 3)
    for p in b["parts"]:
        pins, shape = p["pins"], p["shape"]
        out.append(f'<g class="part{" main" if p.get("main") else ""}" data-ref="{p["ref"]}">')
        if pins:
            x0, x1 = min(q["x"] for q in pins), max(q["x"] for q in pins)
            y0, y1 = min(q["y"] for q in pins), max(q["y"] for q in pins)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if shape == "pins":
            rect(x0 - PITCH / 2, y0 - PITCH / 2, x1 - x0 + PITCH, y1 - y0 + PITCH, "body")
        elif shape in ("shroud", "shroud-upright"):
            w, h = (128, 56) if shape == "shroud" else (56, 128)
            rect(cx - w / 2, cy - h / 2, w, h, "body")
            rect(cx - w / 2 + 7, cy - h / 2 + 7, w - 14, h - 14, "well")
            # The key: a gap about two pins wide, in the middle of a wall.
            if p["key"] == "bottom":
                rect(cx - 12, cy + h / 2 - 8, 24, 8, "well", 0)
            else:
                rect(cx + w / 2 - 8, cy - 12, 8, 24, "well", 0)
        elif shape == "holes":
            rect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20, "ghost", 3)
        elif shape == "edge-shroud":
            for q in pins:
                rect(q["x"] - 3, q["y"], 6, height - q["y"], "leg", 1)
            rect(cx - 133.5, height - 8, 267, 90, "body", 3)
            rect(cx - 24, height + 14, 48, 68, "well", 0)
        elif shape == "edge-pins":
            for q in pins:
                rect(q["x"] - 3, q["y"], 6, height + 62 - q["y"], "leg", 1)
            rect(x0 - PITCH / 2, y1 + 13, x1 - x0 + PITCH, 20, "body")
        elif shape == "usb":
            # A micro-B socket from above: its tabs, its five leads, and the shell, whose lip flares
            # past the board's edge and whose two windows take the plug's latches.
            x, y = p["at"]
            for dx in (-45, 35):
                rect(x + dx, y - 6, 10, 20, "metal", 2)
            for i in range(-2, 3):
                rect(x + 6.5 * i - 1.5, y + 28, 3, 9, "leg", 0)
            out.append(f'<path d="M{x - 41:.1f} {y - 29:.1f}H{x + 41:.1f}L{x + 37:.1f} {y - 20:.1f}V{y + 29:.1f}H{x - 37:.1f}V{y - 20:.1f}Z" class="metal"/>')
            for dx in (-26, 16):
                rect(x + dx, y - 13, 10, 13, "well", 1.5)
            text(x, y + 20, "middle", "USB", "print")
        elif shape == "chip":
            x, y = p["at"]
            w, h = p["body"]
            pitch = p.get("pitch", 5)
            across, down = p["leads"]
            for i in range(across):
                for top in (y - h / 2 - 10, y + h / 2):
                    rect(x + (i - (across - 1) / 2) * pitch - 1.1, top, 2.2, 10, "leg", 0)
            for i in range(down):
                for left in (x - w / 2 - 10, x + w / 2):
                    rect(left, y + (i - (down - 1) / 2) * pitch - 1.1, 10, 2.2, "leg", 0)
            rect(x - w / 2, y - h / 2, w, h, "package", 3)
            circle(*p["pin-one"], 3.5, "dot")
            text(x, y, "middle", p["marking"], "print" if p.get("main") else "print tiny")
        elif shape == "button":
            rect(p["at"][0] - 20, p["at"][1] - 17, 40, 34, "body")
            circle(*p["at"], 9, "well")
        elif shape == "leds":
            for q in pins:
                x, y = q["x"], q["y"]
                out.append(f'<g class="pin light {q["colour"]}" data-pin="{p["ref"]}.{q["n"]}" data-tags="">')
                rect(x - 11, y - 6, 22, 12, "led", 1.5)
                rect(x - 14, y - 9, 28, 18, "glow", 4)
                if q["name"]:
                    text(*((x + 19, y + 5.5, "start") if big else (x - 16, y + 3, "end")), q["name"], "tiny" if big else "")
                out.append("</g>")
        else:
            raise ValueError(f"design/boards.toml: {p['ref']} has no such shape: {shape}")
        # Its jumper in every place it can go. The first is how the board is sold, and the one that shows.
        for i, (joined, _) in enumerate(p.get("settings", [])):
            if joined:
                q, r = (pins[n - 1] for n in joined)
                w, h = (abs(q[k] - r[k]) + (22 if q[k] != r[k] else 20) for k in ("x", "y"))
                rect((q["x"] + r["x"] - w) / 2, (q["y"] + r["y"] - h) / 2, w, h, f"jumper at-{i}{'' if i else ' on'}", 4)
        if shape != "leds":
            fine = shape in ("shroud", "shroud-upright", "holes")
            outlined = shape in ("edge-shroud", "edge-pins", "holes")
            size = 9 if shape.startswith("edge") else 4 if fine else 7
            for q in pins:
                out.append(f'<g class="pin" data-pin="{p["ref"]}.{q["n"]}" data-tags="{" ".join(q["tags"])}">')
                # Pin 1 is square, as on the board.
                rect(q["x"] - size / 2, q["y"] - size / 2, size, size, "contact outlined" if outlined else "contact",
                     size / 2 if outlined and q["n"] != 1 else 1)
                circle(q["x"], q["y"], 6.2 if fine else 10.5, "lit")
                out.append("</g>")
        if "label" in p:
            text(*p["label"], p.get("group", p["ref"]))
        out.append("</g>")
    wide, phone = b["label-size"]
    return (f'<svg id="board-{b["id"]}" class="{"large" if big else "small"}" viewBox="{b["view"]}" style="--label:{wide}px;--label-phone:{phone}px" role="img" '
            f'aria-label="The {b["name"]} from above, its USB connector at the top">{"".join(out)}</svg>')


def drawings(source):
    return "\n".join(draw(b) for b in read(source)) + "\n"


def lookup(source):
    """The page's data: what the drawing holds only as shapes."""
    # `address` opens the part on the page: #pro-J4.
    keep = ("ref", "group", "name", "what", "words", "shape", "key", "look", "settings", "pins")
    boards = [{"id": b["id"], "name": b["name"], "parts": [{"address": f"{b['id']}-{p['ref'].replace('–', '-')}"} | {k: p[k] for k in keep if k in p} for p in b["parts"]]} for b in read(source)]
    return json.dumps({"signals": source["signals"], "boards": boards}, ensure_ascii=False, separators=(",", ":")) + "\n"
