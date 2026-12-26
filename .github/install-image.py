# /// script
# requires-python = ">=3.11"
# dependencies = ["cryptography"]
# ///
"""Puts Verge's newest release beside the page that installs it from the browser.

GitHub serves release files without the header a page needs to read them, so the page takes them from
this site: firmware.bin, the image as whole flash pages, and firmware.json, which says where each run of
pages goes, which boards it is for, and the SHA-256 the page checks. Nothing is written unless the
release's signature is good.

Usage: install-image.py SITE [IMAGE SIGNATURE TAG]
"""

import base64
import hashlib
import json
import struct
import sys
import urllib.request
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

RELEASES = "https://github.com/Escapement-Project/mculink-verge/releases"
# As verge-probe's src/release.rs has it.
KEY = "RWRMeVBkfEs9OaKwx3TuHvAtEsmPjKFgKkqGmHxmqqPm/Lj5Uup2/eQX"
PAGE = 512
# As verge-probe's src/image.rs has them.
FLASH_END = 0x9D800
DECLARATION = b"VERGEIMG"


def fetch(url):
    with urllib.request.urlopen(url, timeout=60) as reply:
        return reply.read(), reply.url


def check_signature(image, signature, name, tag):
    """Raises unless `signature` is minisign's, by our key, of `image` as file `name` of release `tag`."""
    _, sealed, comment, sealed_comment = signature.decode().splitlines()[:4]
    key, sealed = base64.b64decode(KEY), base64.b64decode(sealed)
    if sealed[:2] != b"ED" or sealed[2:10] != key[2:10]:
        raise SystemExit(f"{name} isn't signed with our key")
    comment = comment.removeprefix("trusted comment: ")
    public = Ed25519PublicKey.from_public_bytes(key[10:])
    public.verify(sealed[10:], hashlib.blake2b(image).digest())
    public.verify(base64.b64decode(sealed_comment), sealed[10:] + comment.encode())
    if not {f"file:{name}", f"tag:{tag}"} <= set(comment.split()):
        raise SystemExit(f"the signature is for something else: {comment}")


def pages_of(srecord):
    """The S-record's bytes as whole pages by address, filled with 0xff."""
    pages = {}
    for line in srecord.decode().split():
        record = bytes.fromhex(line[2:])
        if len(record) != record[0] + 1 or sum(record) & 0xFF != 0xFF:
            raise SystemExit(f"a damaged S-record: {line}")
        width = {"1": 2, "2": 3, "3": 4}.get(line[1])
        if width is None:
            continue
        address = int.from_bytes(record[1 : 1 + width])
        for at, byte in enumerate(record[1 + width : -1], address):
            pages.setdefault(at - at % PAGE, bytearray(b"\xff" * PAGE))[at % PAGE] = byte
    return dict(sorted(pages.items()))


def boards_of(data):
    """The board numbers the image declares."""
    if data.count(DECLARATION) != 1:
        raise SystemExit("the image doesn't declare its boards once")
    at = data.index(DECLARATION)
    if data[at + 8] == 0 or data[at + 9] < 16:
        raise SystemExit("the image's board declaration doesn't hold together")
    (bits,) = struct.unpack_from("<I", data, at + 12)
    return [board for board in range(32) if bits >> board & 1]


def main(site, image=None, signature=None, tag=None):
    if tag is None:
        tag = fetch(f"{RELEASES}/latest")[1].rpartition("/")[2]
        name = f"mculink-verge-{tag}.s19"
        image, _ = fetch(f"{RELEASES}/download/{tag}/{name}")
        signature, _ = fetch(f"{RELEASES}/download/{tag}/{name}.minisig")
    else:
        name = Path(image).name
        image, signature = Path(image).read_bytes(), Path(signature).read_bytes()
    check_signature(image, signature, name, tag)

    pages = pages_of(image)
    if max(pages) + PAGE > FLASH_END:
        raise SystemExit("the image reaches past the flash it may use")
    runs, data = [], b"".join(pages.values())
    for address in pages:
        if runs and runs[-1]["address"] + runs[-1]["length"] == address:
            runs[-1]["length"] += PAGE
        else:
            runs.append({"address": address, "length": PAGE})
    about = {"tag": tag, "boards": boards_of(data), "runs": runs, "sha256": hashlib.sha256(data).hexdigest()}

    out = Path(site) / "static/verge/install"
    out.mkdir(parents=True, exist_ok=True)
    (out / "firmware.bin").write_bytes(data)
    (out / "firmware.json").write_text(json.dumps(about, indent=1) + "\n")
    print(f"{tag}: {len(data)} bytes in {len(runs)} runs, boards {about['boards']}")


main(*sys.argv[1:])
