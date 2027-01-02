# Study Flight Tracker
Study timer shown as a flight across a 3D globe, built for Drish and I.
Live at kathiir17.github.io/drish-study-flight-tracker (GitHub Pages: pushing to main deploys).
The filename must stay `index.html` for Pages to serve it.

`REVAMP.md` has the revamp's history and the decisions made (phases 0 to 4 done, phase 5 two pilots
mostly done). Ideas and what's next are private: `~/code/ideas/flight-tracker.md`.

## Where the detail is
**Read the matching file before changing that part of the app.** Keep new detail there, not here.

| File | Covers |
|---|---|
| `docs/globe.md` | globe maths, camera, zoom, land and borders, sky, sidebar layout, picking cities |
| `docs/cities.md` | city list rules, "near" suggestions, fun facts |
| `docs/flights.md` | flight clock, speed profile, pause, pomodoro, modules, chimes |
| `docs/two-pilots.md` | drish / kathiir, live planes, missed flights, long polling |
| `docs/passes-and-passport.md` | boarding passes, passport and its page turn |
| `docs/map.md` | map tab and replay |
| `docs/stats.md` | stats, badges, shared stats |
| `tests/README.md` | how to run each test |

## Workflow
- No branch. Check locally, then commit and push to main together.
- Every release bumps the version in index.html: the `?v=` tag on styles.css, app.js and
  db.js (all three the same, e.g. `2026-11-28b`; tests/behaviour.py fails if app files differ
  from origin/main but the tag doesn't). Open apps fetch index.html fresh when they come to
  the front and reload onto a new version (app.js "Updates"); the stats tab shows the version.
- Local: `python3 -m http.server 8001` → http://localhost:8001 (8000 is used by another
  project). Local runs use the LIVE database.
- Try both pilots locally: `python3 tests/preview.py` (127.0.0.1:8002 = drish, localhost:8002 = kathiir;
  real db.js + rules on a local emulator, can't reach the live data). `tests/live_two.py` = the
  same, automatic; run it after touching db.js, the rules or live planes.
- Tests: `tests/` (Playwright + WebKit, fake database; see tests/README.md). Run
  `tests/behaviour.py` after every change and look at `tests/screenshots.py` output. It runs its
  groups side by side (~2 min); `tests/behaviour.py pilots` runs just the matching groups while
  working, but always the full set before a push.
  Playwright (Python) + WebKit are installed; Node and the Firebase CLI are too
  (/opt/homebrew/bin); no Chrome on this Mac.
- Drish uses Safari, mainly on Mac and iPad, rarely iPhone, now mostly as the home-screen /
  dock app (its own cache: it only updates via the "Updates" check or a full quit + reopen).

## Release
Used by `/release`.
- **Tests:** `python3 tests/behaviour.py` (full set), then look at `tests/screenshots.py` output. Also
  `tests/live_two.py` after touching db.js, the rules or live planes; `tests/safari_delay.py` after touching
  the Firestore setup; `tests/her_view.py` after touching anything drish sees that should look the same.
- **Try it:** http://localhost:8001, or `python3 tests/preview.py` for both pilots with made-up data.
- **Before shipping:** if app files changed, bump the three `?v=` tags. If `firestore.rules` changed, publish
  the rules BEFORE pushing the code (ask first).
- **Ship:** once kathiir OKs it, commit and push to main together. Pushing deploys.
- **Check it's live:** https://kathiir17.github.io/drish-study-flight-tracker/ serves the new `?v=` tag
  (Pages takes a minute or two).

## Stack
- No build step, no framework. `index.html` (structure), `styles.css` (design tokens on
  `:root`, then components), `app.js` (everything except the database, in labelled
  sections), `db.js` (the only file that talks to Firebase; an ES module, blocked on
  file://, exposes `window.DB` and fires `db-ready`; app.js awaits it via `dbReady`).
- Home-screen / dock app: `manifest.webmanifest`, `icons/` (icon.svg is the source;
  PNGs rendered from it with Playwright), apple meta tags in index.html.
  Firestore's offline cache (IndexedDB) keeps a flight landed without a connection and
  uploads it later.
- Firebase Firestore, project `drish-flight-study-tracker`, no auth.
- Layout: `flights/{id}` = `{seq, from, to, km, dur, realDur, date:"DD/MM/YYYY"}` plus
  optional `module, flightMin, realMin, startedAt, endedAt, pilot` (see REVAMP.md phase 0).
  `seq` increases (oldest = 1); list shows highest first. No cap. The flight's own id is
  the doc id, so a duplicate save (two tabs) is refused rather than doubled.
  `modules/{name}` = `{name}`, id = name (drish's); `modules/kathiir:{name}` =
  `{name, pilot:"kathiir"}` (kathiir's).
  `progress/{flightId}` = `{pilot, from, to, module?, startedAt, realMin, state, updatedAt}`:
  kathiir's study time so far on a flight in the air, for his dash; the one updatable doc.
- Rules live in `firestore.rules`, published with
  `firebase deploy --only firestore:rules` (ask first; compare with live first using
  `python3 ~/.claude/skills/checkup/live_rules.py .`). Anyone can read, add a well-formed flight/module, or
  delete a flight; only `progress` and `live` docs can be edited. The rules whitelist exact fields and limits:
  adding or changing a field means updating the rules AND re-publishing them BEFORE the
  code that writes it goes live, or saves silently fail. New fields stay optional.
- CDN deps: topojson-client 3.1.0 + world-atlas 2.0.2 (jsdelivr, pinned with SRI hashes:
  upgrading means a new version AND hash), Firebase SDK 10.12.2 (gstatic).
- Admin key: `~/code/secrets/drish-admin-key.json` (bypasses rules). Never copy into the
  repo or print.
- Legacy: the app used Supabase, then localStorage for history. Both gone; history must
  stay in Firestore. localStorage holds only the in-progress flight (and device prefs).

## Data rules
- Never lose her saved flights: saves add or delete single documents; never rewrite the
  whole list.
- Test in Safari (incl. iPhone) as well as Chrome. She's fully on Apple devices.
- Anything from the database is shown with textContent, never innerHTML (anyone can add).
- Never `await` a Firestore write or read without a timeout: write promises only resolve
  when the server confirms, so offline/stalled they hang forever (this froze delete once).
  db.js `settle()` gives writes 3 s, `loadFlights` falls back to the device copy after 4 s.
- NO `pilot` field = drish. `pilot` is only ever "kathiir": never add it to drish's flights or modules. Views read
  `loadMine()`, never `DB.loadFlights()` (except `seq` and shared stats).
- kathiir's dash (`~/code/kdot-hub`) reads kathiir's flights and `progress`: never rename or remove a field it uses
  (REVAMP.md "kathiir's dash reads kathiir's flights").
- Drish's app must look and behave exactly as before when a change is for kathiir.

## Always true
- Voice: everything lowercase, dark navy palette, warm and encouraging.
- Timing is clock-based: `flight.virtMs` at `flight.lastT` plus `(now - lastT) × speed` (0 while paused).
  Never count ticks. A Web Worker drives `tick()`; `visibilitychange` catches up.
- Stop and delete both need two taps.
- History is saved only on landing, not on stop.
- The mumbai and jaffna fun facts are a deliberate personal joke: never "fix" them.
- Globe maths is fiddly: never "tidy" it without reading `docs/globe.md`.

## Known limitations
- The globe needs jsdelivr, so the page doesn't fully work offline (data is safe).
- iOS suspends the page when locked/backgrounded: no chimes then; it catches up on return.
- Anyone with the link can delete flights (no auth). Known, parked.
