"""Check that the service worker's offline list (FILES in sw.js) matches the site.

Every page, icon and picture script must be listed so the app plays offline,
and every listed path must exist. Exits with status 1 and a short report otherwise.

Usage: python3 tools/check_offline_list.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

listed = set(re.findall(r'"([^"]+)"', re.search(r"const FILES = \[(.*?)\];", (ROOT / "sw.js").read_text(), re.S).group(1)))

expected = {"./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"}
for game in sorted(p for p in (ROOT / "games").iterdir() if p.is_dir()):
    rel = game.relative_to(ROOT).as_posix()
    expected |= {f"{rel}/", f"{rel}/index.html"}
    for f in game.rglob("*"):
        if f.is_file() and f.suffix in {".png", ".js"}:
            expected.add(f.relative_to(ROOT).as_posix())

missing = sorted(expected - listed)
dangling = sorted(p for p in listed - expected if not (ROOT / p.rstrip("/")).exists() and p != "./")

for p in missing:
    print(f"missing from sw.js FILES: {p}")
for p in dangling:
    print(f"listed in sw.js FILES but not in the repository: {p}")
if missing or dangling:
    sys.exit(1)
print(f"sw.js lists all {len(expected)} site files")
