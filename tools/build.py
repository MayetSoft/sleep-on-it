"""Builds the deployable site into _site/.

- copies the site files (docs/, tools/, .github/, README.md, site.json and game.json files stay behind);
- fills the landing page's game list from games/<slug>/game.json, in both languages;
- fills the service worker's offline list with every file of the site, and sets its cache name;
- adds the optional background music (js/music.js) to every page;
- adds the Umami statistics script to every page when site.json has a website id.

Usage:
  python3 tools/build.py                       build _site/ with cache name "sleep-on-it-dev"
  python3 tools/build.py --cache sleep-on-it-1a2b3c4d
Exits with status 1 and a list of problems if a game's metadata or files are incomplete.
"""
import argparse
import base64
import hashlib
import html
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
KEEP_OUT = {".git", ".github", "docs", "tools", "_site", "README.md", "site.json", ".gitignore", ".DS_Store"}
LANGS = ("en", "fr")


def fail(problems):
    for p in problems:
        print("problem:", p)
    sys.exit(1)


def load_games():
    games, problems = [], []
    for folder in sorted(p for p in (ROOT / "games").iterdir() if p.is_dir()):
        slug = folder.name
        meta_path = folder / "game.json"
        if not meta_path.exists():
            problems.append(f"games/{slug}/game.json is missing")
            continue
        meta = json.loads(meta_path.read_text())
        for field in ("title", "text"):
            for lang in LANGS:
                if not str(meta.get(field, {}).get(lang, "")).strip():
                    problems.append(f"games/{slug}/game.json needs {field}.{lang}")
        for f in ("index.html", "icon.png"):
            if not (folder / f).exists():
                problems.append(f"games/{slug}/{f} is missing")
        meta["slug"] = slug
        games.append(meta)
    if problems:
        fail(problems)
    return sorted(games, key=lambda g: (g.get("order", 999), g["title"]["en"]))


def game_list_html(games):
    items = []
    for g in games:
        def both(field):
            return "".join(f'<span class="{l}">{html.escape(g[field][l])}</span>' for l in LANGS)
        items.append(f"""      <li class="game"><a href="games/{g['slug']}/index.html">
        <img src="games/{g['slug']}/icon.png" alt="" width="128" height="128">
        <h3>{both('title')}</h3>
        <p>{both('text')}</p>
      </a></li>""")
    return "\n".join(items)


def copy_site():
    if OUT.exists():
        shutil.rmtree(OUT)
    for path in ROOT.rglob("*"):
        rel = path.relative_to(ROOT)
        if rel.parts[0] in KEEP_OUT or path.name in {".DS_Store", "game.json"} or path.is_dir():
            continue
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, dest)


def offline_files():
    files = ["./"]
    for path in sorted(OUT.rglob("*")):
        rel = path.relative_to(OUT).as_posix()
        if path.is_dir() or rel in {"sw.js", ".htaccess"}:
            continue
        if rel.endswith("index.html") and rel != "index.html":
            files.append(rel[: -len("index.html")])
        files.append(rel)
    return files


def umami_tag(site):
    u = site.get("umami", {})
    if not u.get("websiteId"):
        return ""
    script = (ROOT / u["src"].lstrip("/")).read_bytes()
    sri = "sha256-" + base64.b64encode(hashlib.sha256(script).digest()).decode()
    return (f'<script defer src="{u["src"]}" integrity="{sri}" crossorigin="anonymous" '
            f'data-website-id="{u["websiteId"]}" data-host-url="{u["host"]}" data-do-not-track="true"></script>\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default="sleep-on-it-dev", help="service worker cache name")
    args = ap.parse_args()

    games = load_games()
    copy_site()

    landing = OUT / "index.html"
    text = landing.read_text()
    if "<!-- games -->" not in text:
        fail(["index.html needs a <!-- games --> marker inside the game list"])
    landing.write_text(text.replace("<!-- games -->", game_list_html(games)))

    tag = umami_tag(json.loads((ROOT / "site.json").read_text()))
    pages = sorted(OUT.rglob("*.html"))
    for page in pages:
        up = "../" * (len(page.relative_to(OUT).parts) - 1)
        music = f'<script defer src="{up}js/music.js"></script>\n'
        t = page.read_text()
        if "</head>" not in t:
            fail([f"{page.relative_to(OUT)} has no </head>"])
        page.write_text(t.replace("</head>", music + tag + "</head>", 1))

    files = offline_files()
    sw = (OUT / "sw.js").read_text()
    sw = re.sub(r'const CACHE = "[^"]*";', f'const CACHE = "{args.cache}";', sw)
    sw = re.sub(r"const FILES = \[[^\]]*\];", "const FILES = " + json.dumps(files, indent=2) + ";", sw)
    (OUT / "sw.js").write_text(sw)

    missing = [f for f in files if f != "./" and not (OUT / f).exists()]
    if missing:
        fail([f"offline list names a missing file: {m}" for m in missing])
    print(f"built _site/: {len(games)} games, {len(pages)} pages, {len(files)} files in the offline list, "
          f"cache {args.cache}, statistics {'on' if tag else 'off (no Umami website id in site.json)'}")


if __name__ == "__main__":
    main()
