"""Check the site's pages against the recordings they cite: every <tickwave-ref> names a
<tickwave-view> on its page, and it, every <tickwave-inset> and every link that opens tickwave's
Open page at an annotation cite what the recording holds, as mculink-bench's page checks its own.
A citation names a hand-written annotation of the recording's sidecar, such as an alias, by its id,
or a decoded item of one of its [[decode]] analyses as <analysis>/<kind>/<anchor>. tickwave then
decodes each cited recording and confirms each item cited.

python3 .github/wire-refs.py [--tickwave BIN] templates/verge.html templates/index.html ../mculink-recordings
"""

import argparse
import re
import subprocess
import sys
import tomllib
from pathlib import Path
from urllib.parse import unquote


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--tickwave", default="tickwave")
    ap.add_argument("pages", nargs="+", type=Path)
    ap.add_argument("recordings", type=Path)
    args = ap.parse_args()
    pages, recordings = args.pages, args.recordings
    # Each recording cited, by (date, name), with the decoded items cited directly.
    cited: dict[tuple[str, str], set[str]] = {}

    def has(date: str, name: str, ann: str) -> str | None:
        """Why recording `name` of `date` holds no `ann` a page can cite, or None."""
        toml = recordings / date / f"{name}.annotations.toml"
        if not toml.is_file():
            return f"no sidecar {toml}"
        side = tomllib.loads(toml.read_text())
        items = cited.setdefault((date, name), set())
        if "/" not in ann:
            return None if ann in {a["id"] for a in side.get("annotation", [])} else f"{name} has no annotation {ann}"
        analysis, *rest = ann.split("/")
        if len(rest) != 2 or analysis not in {d["id"] for d in side.get("decode", [])}:
            return f"{name} decodes no {ann}"
        items.add(ann)
        return None

    for page in pages:
        text = page.read_text()
        date = re.search(r'set rec = config\.base_url ~ "/mculink-recordings/([^/"]+)/"', text)
        if not date:
            raise SystemExit(f"{page}: no recordings date (set rec = ...)")
        rec = r'"\{\{ rec \| safe \}\}([^"]+)\.tickwave"'
        views = dict(re.findall(r'<tickwave-view id="([^"]+)" src=' + rec, text))
        refs = re.findall(r'<tickwave-ref for="([^"]+)" annotation="([^"]+)"', text)
        insets = re.findall(r'<tickwave-inset src=' + rec + r' annotation="([^"]+)"', text)
        open_page = (r'/tickwave/open\.html\?src=%2Fmculink-recordings%2F([^%"]+)%2F([^%"]+)\.tickwave'
                     r'&amp;annotation=([^"&]+)"')
        opens = [(m[1], m[2], unquote(m[3])) for m in re.finditer(open_page, text)]
        if not (refs or insets or opens):
            raise SystemExit(f"{page}: no references, insets or links to a recording found; "
                             "the patterns here need updating")
        problems = []
        for to, ann in refs:
            if to not in views:
                problems.append(f"reference to {ann} names view {to}, not on the page")
            elif why := has(date[1], views[to], ann):
                problems.append(why)
        for name, ann in insets:
            if why := has(date[1], name, ann):
                problems.append(f"inset: {why}")
        for when, name, ann in opens:
            if why := has(when, name, ann):
                problems.append(f"link: {why}")
        if problems:
            raise SystemExit(f"{page}:\n  " + "\n  ".join(problems))
        print(f"{page}: {len(refs)} references to {len(views)} recordings, {len(insets)} insets and "
              f"{len(opens)} links to the Open page, each naming what its sidecar declares")
    problems = []
    for (date, name), items in sorted(cited.items()):
        rec = recordings / date / name
        run = subprocess.run([args.tickwave, "annotations", "check", f"{rec}.tickwave", f"{rec}.annotations.toml",
                              "--decode", *[a for c in sorted(items) for a in ("--cite", c)]], capture_output=True, text=True)
        if run.returncode:
            problems.append(f"{date}/{name}: {(run.stdout + run.stderr).strip()}")
    if problems:
        raise SystemExit("the recordings don't hold what the pages cite:\n  " + "\n  ".join(problems))
    print(f"{len(cited)} recordings hold every item cited, with current decode records")
    return 0


if __name__ == "__main__":
    sys.exit(main())
