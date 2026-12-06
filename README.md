# Sleep on it

Small, slow puzzle games for the last minutes of the day. The site is a static Progressive Web App: plain HTML, CSS and JavaScript files that run in the browser, install to a phone's home screen, and play offline.

## The games

| Game | Folder | Levels | What it is |
|---|---|---|---|
| Ants | `games/ants/` | 1004 | Choose colour boxes and send ants to carry a pixel picture home, one cube at a time. 502 pictures, each played as drawn and mirrored. |
| Opossums | `games/opossums/` | 300 | One opossum in every row, column and coloured region, and no two touching (the rules of Meowdoku / one-star Star Battle). |
| Japanese garden | `games/garden/` | 200 | Place stones, lanterns, pines, path, pond and bridge on gravel so a few rules of harmony hold. |
| Mowing | `games/mowing/` | 250 | Draw a route for a mower; cut grass grows back, so the whole lawn has to be cut at the same moment. |
| Embers | `games/embers/` | 300 | Place sparks and let Conway's Game of Life spread them until every ringed cell has burned. |
| Ink | `games/ink/` | 200 | Drop coloured ink into a tank so the blooming clouds settle into the target picture. |
| Rain on the window | `games/rain/` | 200 | Draw wet streaks on the glass to gather raindrops into drops big enough for each ring. |
| Drifts | `games/drifts/` | 200 | Place wooden fences to steer falling snow until every marked hollow is full. |
| Watching paint dry | `games/paint/` | 200 | Paint a mural one stencil at a time, finding the order in which the coats cover each other. |
| Shuffle | `games/shuffle/` | 120 | Objects drift in one at a time; picture each one, then drop it into the box where it belongs (cognitive shuffling). |
| Tide | `games/tide/` | 120 | A boat rises and falls on slow swells, six breaths a minute; light a lantern at the top of each swell. |
| Hue shelf | `games/hues/` | 200 | Swap books, jars and yarn until their colours run in one smooth gradient. |
| Stargazing | `games/stars/` | 111 | Join the stars of a slowly turning sky to trace the 88 constellations and 23 asterisms. |
| Odd socks | `games/socks/` | 240 | Pair the socks in a tumbled pile, lifting the ones on top first, and fold them away. |
| Cross-stitch | `games/stitch/` | 150 | Stitch small pictures in a hoop, one cross at a time; later charts are worked out from a fold or counts. |
| Village lights | `games/lights/` | 200 | Tap houses to switch their lights and their neighbours' until the whole village is dark. |
| Tomorrow box | `games/tomorrow/` | 200 | Write tomorrow's tasks on paper slips if you like, and pack the slips so they fill the box exactly. |
| Slow blocks | `games/slowblocks/` | 200 | Falling blocks that wait for you: place a short, known queue of pieces to clear the marked rows. |
| Mandala | `games/mandala/` | 200 | Colour one sector of a symmetric mandala, mirrored all round, following a few colour rules with one answer. |
| Three good things | `games/goodthings/` | 200 | Write three good things from the day; each becomes a night flower to plant where its needs are met. |
| Stay awake | `games/stayawake/` | 200 | Block the draughts with screens, books and cushions so a candle burns down by itself. |
| Music box | `games/musicbox/` | 122 | Place the missing pins on a music box cylinder to complete an old lullaby or folk tune. |

Every game follows the shared rules in `docs/CONVENTIONS.md`: numbered levels built from a seed, progress saved in the browser's local storage, every level checked to be winnable, one plain next/again button, and nothing loaded from the network.

## Files

```
index.html             landing page listing the games
manifest.webmanifest   app name, colours and icons for installing to a home screen
sw.js                  service worker that caches every file for offline play
icon-192.png           app icons
icon-512.png
.htaccess              Apache headers: content security policy limited to the site's own origin
docs/CONVENTIONS.md    shared rules for every game
tools/                 build, deploy and test helpers (kept off the server)
lang.js                French / English helper shared by every page
site.json              site settings (Umami website id)
js/ct.js               Umami statistics script, served from this site
js/music.js            optional background music, generated with WebAudio
legal/index.html       legal notice and privacy page
.github/workflows/     the deploy workflow
games/<game>/
  index.html           the whole game in one file
  icon.png             picture used on the landing page
  game.json            title and description in English and French
games/ants/pictures/
  base.js              picture helpers, colour palette and the first 44 pictures
  set-01.js … set-10.js  further pictures, grouped by theme
```

## Running it locally

```
python3 tools/build.py
python3 -m http.server 8000 --directory _site
```

Then open http://localhost:8000. Service workers need `localhost` or HTTPS.

`tools/build.py` builds the deployable site into `_site/`: it fills the landing page's game list from each `games/<slug>/game.json` (title and description in English and French), lists every file in the service worker's offline cache, adds the background music script to every page, and adds the Umami statistics script to every page once `site.json` holds the website id.

## Languages

Pages and games appear in French or English, following the browser's language preferences; the landing page has a switch, and the choice is remembered in the browser. The shared helper is `lang.js`; see `docs/CONVENTIONS.md`.

## Background music

`js/music.js` plays a slow, quiet tune generated in the browser (soft chords, a low note, a few bell notes in D major at about 54 beats a minute). It is off by default; the landing page's settings turn it on, and the choice is kept in `localStorage` under `sleep.music`. It starts with the first tap on each page, fades in, and fades out for good after 30 minutes of listening (counted across pages for the browser session). Games with their own sound call `sleepMusic.pause()` and `sleepMusic.resume()`.

## Statistics and legal notice

Visits are measured with the self-hosted Umami at ct.mayetco.fr, like the other MayetSoft sites: `js/ct.js` is served from this site, Do Not Track is respected, and no cookie is set. The website id goes in `site.json`. The legal notice and privacy page is `legal/index.html`.

## Deploying

Every push to `main` (that is, every merged pull request) deploys the site to https://sleep.mayetsoft.fr. The workflow in `.github/workflows/deploy.yml`:

1. builds the site into `_site/` with `tools/build.py`, giving the service worker a fresh cache name so phones that installed the app fetch the new files (the build also runs on every pull request, and fails if a game's `game.json`, icon or page is missing);
2. uploads `_site/` over FTPS with `tools/deploy_ftp.sh` (lftp), sending new and changed files and leaving everything else on the server in place;
3. checks that the live site answers and serves the new `sw.js`.

`docs/`, `tools/`, `.github/` and `README.md` stay in the repository. The `.htaccess` file is uploaded and sets the security headers.

A deploy can also be started by hand from the repository's Actions tab ("deploy", then "Run workflow"), or run from a computer with lftp installed:

```
python3 tools/build.py
FTP_HOST=<host> FTP_USER=<user> LFTP_PASSWORD=<password> tools/deploy_ftp.sh
```

The workflow reads three repository secrets: `DEPLOY_FTP_HOST`, `DEPLOY_FTP_USERNAME` and `DEPLOY_FTP_PASSWORD`. The FTP account opens straight into the site's document root.

New files are picked up by the build automatically.

## Adding an Ants picture

Pictures are lists of shapes painted on a square grid; the helpers are documented at the top of `games/ants/pictures/base.js`.

```js
PICTURES.push({ tier: 1, name: "pear", make: () => picture(["green", "brown", "dkgreen", "white", "ink"], P => {
  P.ell("green", 16, 21, 8, 7.5); P.ell("green", 16, 12, 5, 6);
  P.line("brown", 16, 6.5, 17.5, 2.5, 1.3); P.rell("dkgreen", 20.5, 5, 3.5, 1.5, -0.5);
  P.outline("ink");
}, 32) });
```

Pixels left unpainted are transparent and start out eaten. `P.outline("ink")` draws a one-pixel line around the shape; `P.outline("ink", true)` also draws lines between colour areas. Check a set with:

```
python3 tools/check_pictures.py set-02 8812
```

It renders a contact sheet to `/tmp/set-02-sheet.png` and plays each picture once. The level list builds itself: every picture appears as drawn and mirrored, with a complex picture every fourth level.
