# Study Flight Tracker
Study timer shown as a flight across a 3D globe, built for Drish.
Live at kathiir17.github.io/drish-study-flight-tracker (GitHub Pages: pushing to main deploys).
The filename must stay `index.html` for Pages to serve it.

**A revamp is in progress: read `REVAMP.md` for the plan, phase order and decisions.**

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
  Playwright (Python) + WebKit are installed; no node, no Chrome on this Mac.
- Drish uses Safari, mainly on Mac and iPad, rarely iPhone, now mostly as the home-screen /
  dock app (its own cache: it only updates via the "Updates" check or a full quit + reopen).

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
- Two pilots (app.js "Pilots", REVAMP.md phase 5): drish and kathiir. `pilot` is only ever
  "kathiir"; NO `pilot` = drish (all her data, and everything she saves: never add it to
  hers). Every device is drish's unless switched by `?pilot=kathiir` (`?pilot=drish` back) or
  5 taps on the stats version line; localStorage `pilot` exists only on kathiir's devices. Planes
  (`PLANE_COLOURS`): drish forest green, kathiir crimson, both with the gold glow and trail; the map
  replay's plane matches, and so does "you're here" (`HERE_COLOURS`, a brighter green). Every
  view reads `loadMine()` (the device pilot's flights), never `DB.loadFlights()`, except `seq`,
  which counts everyone's, and shared stats. A flight keeps the pilot it took off with. Her app must look and
  behave exactly as before: `tests/her_view.py` (run `old` on the previous commit and `new` on
  this one, then `compare`). kathiir's dash (`~/code/kdot-hub`, docs/cfa-brief.md)
  reads his flights and `progress`: never rename or remove fields it uses (REVAMP.md
  "kathiir's dash reads kathiir's flights").
  `live/{drish|kathiir}` = `{flightId, from, to, startedAt, virtMs, lastT, speed, state, updatedAt}`:
  each pilot's flight in the air or their last one (never the module), overwritten, never deleted.
- db.js forces long polling: Safari holds back streamed live updates (up to 30 s). Playwright's WebKit
  doesn't show it; `python3 tests/safari_delay.py` does (Mac's own WebKit, small window). Run it after
  touching the Firestore setup or upgrading the SDK.
- Live planes (app.js "The other pilot"): `reportLive` writes `live/` on takeoff, pause, resume, speed
  change, stop, after a refresh, and "landed" only once saved; never on a timer. The other app
  works out the position from the clock (`otherPlace`, same profile as its own flights) and draws it
  under its own route (`drawOther`), on every tab but the map. Parked = standing on the `to` of their
  newest flight (`DB.watchFlights`, live, apart from `loadMine`) with "kathiir’s here" under the city's
  name. A finished flight fades out (`other.ghost`). Either plane out of sight = a button on the rim
  (`drawRims`, `#btn-mine` / `#btn-other`). All planes lie flat on the globe (`planePose`). A landing that
  never arrives parks at the destination for 24 h. Takeoff and landing news
  (`announceOther`) = `showNote` (8 s over the pill, any tab) + chime 'other', once each per flight
  (`otherSeen`), no chime while the viewer is in flight. A stop is never announced.
  Flights they landed while this device wasn't looking are told in one silent message (`tellMissed`,
  `missedText`: "flew 8 times while you were away, now in tokyo"), however long ago: the device keeps the ids
  of their flights it knows about (`otherKnown:{pilot}`), only from server-confirmed lists (`watchFlights`' `fresh`).
- Rules live in `firestore.rules`, applied by pasting into the Firebase console
  (Firestore → Rules → Publish). Anyone can read, add a well-formed flight/module, or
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

## How the app behaves
- UI: full-screen globe + sky (app.js `drawSky`: tiling backdrop `skyLayer` painted once per
  size, live `STARS`, a sun placed by `placeSun()` that the globe's lighting follows, comets /
  shooting stars `skyStreaks`, off with reduced motion), with an Apple Maps-style floating sidebar panel
  (`#panel`): tabs (fly, passes, map, stats) across its top, content below, sized to its
  content. ≥700px wide it sits top-left and the globe centres in the space to its right;
  narrower it docks at the bottom and the globe sits above. app.js measures the panel
  (`computeLayout`, ResizeObserver) and eases the globe into place; `--globe-cx` centres
  the top message pill over the globe. Fly tab: plan → flying → landed blocks, plus a
  speed segmented control (1x–10000x) shown before takeoff and in flight.
- Cities (`CITIES`, 179): every city has another within a 1h30 flight (~1,015 km), except
  the open-ocean island stepping-stones (honolulu, suva, papeete, …); tests/behaviour.py
  checks this, so a new city must keep it true. Each needs a real airport code
  (`AIRPORTS`) and a continent. Zoomed in, a name that would overlap one already drawn is
  skipped (list order = priority, so the original big cities come first).
- Pick from/to by tapping cities on the globe (1st = from, 2nd = to) or typing
  (autocomplete with country, arrow keys). Pointer events handle mouse, touch drag and
  pinch; Safari trackpad pinch comes as gesture events.
- Flight profile (`buildProfile`): airborne only, speed ramps: runway 0→280 km/h (40 s),
  climb →850 (22 min), cruise 850, descent →250 (28 min), touchdown →30 (40 s). Short
  routes peak below cruise. `flightProgress` = share of TIME (study timer, messages,
  halfway chime); `flightState` = share of DISTANCE, speed and phase (plane, km flown).
  Persisted flights carry `model: 2`; one without it keeps the old km/900 timing
  (`legacyProfile`) so an in-progress flight never jumps when the app updates.
- Pause: flight clock freezes (`flight.paused`, rebased like a speed change); paused time
  (`pausedMs`) is left out of realDur/realMin; resume restarts the pomodoro's focus.
  A paused flight survives refresh.
- Timing is clock-based: `flight.virtMs` at `flight.lastT` plus `(now - lastT) × speed` (0 while paused).
  Never count ticks. A Web Worker drives `tick()`; `visibilitychange` catches up.
- Speed can change mid-flight without jumping.
- The in-progress flight is in localStorage (`activeFlight`) and resumes on reload;
  a flight that landed while closed is saved with its real landing time.
- Pomodoro: custom focus/break minutes (default 50/10, remembered per device in
  `pomoPrefs`); each flight stores its own lengths. Phase derived from the clock.
- Stop and delete both need two taps.
- Boarding passes (app.js "Boarding passes"): built from a flight's record, nothing extra
  stored. Airport codes = `AIRPORTS` (every city's `c.a`); seat/gate = `seatGate(id)`, a hash
  of the flight id, so they never change. Takeoff: pass prints below the sidebar
  (`#pass-dock`), tears its stub, stays docked; landing: stamp, then flies into the passes
  tab. A stopped flight's pass fades. Pass field elements use class `.pf` (NOT `.fill`,
  which is the progress bar). Passes tab: every flight as a pass, total in km or miles
  (`distUnit`, per device), tapping a pass shows its route (`viewRoute`).
- Passport (app.js "Passport"): `#btn-passport` at the top of the passes tab opens `#passport` over
  everything (sidebar `inert`; esc, ✕ or a press beside the book closes). `buildPassportPages()` makes
  the pages from `lastHistory` on every open, nothing stored: cover, endpaper, pilot page, stamps (first
  landing per city, 5 a page), passes by month (2 a page), endpaper, back cover; the count must stay even.
  Never filtered by the passes filters. `PASSPORTS` = each pilot's details (drish: home mumbai, height 4 ft 8;
  kathiir's stays plain); covers = `--cover` in styles.css (maroon / navy). Page turn = `vendor/page-flip-2.0.7.js`
  (StPageFlip, MIT), loaded when the passes tab first opens, patched so `destroy()` really cleans up:
  keep the patch if it's ever replaced. Its own touch handling is off (it ignores quick finger taps and lags
  0.25 s); `passportTouch()` drives its `flipController` with pointer events instead. Page sizes are in em. Playwright's screenshots flatten 3D
  (a hard cover mid-turn looks wrong there but not in Safari).
- Map tab (app.js "Flight map tab"): `mapState` holds the filters and the grouped
  `routes`/`cities`; `drawMap()` replaces the route + city drawing while it's open, and taps
  go to `mapTap`/`mapHit` instead of `onCityTap`. Colour = destination continent (`c.ct`,
  from `CONTINENTS`, every city has one). "Visited" = landed in. Dates come from the
  `date` field (all flights have it). No recentre button or drift-back on this tab.
  Replay (`replay`, `startReplay`/`stopReplay`): draws from its own growing `routes`/`cities`
  via `addToMap`; 1.25 s per flight ÷ speed; any interaction or filter change stops it
  (`interacted()` and `applyMapFilters()` both end it). The yes/no box is `askConfirm()`,
  shared with the no-module warning.
- Stats tab (app.js "Stats tab"): `statRec` normalises a flight, `statTotals` sums,
  `BADGES` is the badge list (`of` = which total, `kind` = how progress reads). Study time =
  `realMin` (or the old duration strings). Week/month/all affects numbers, modules, records,
  places; streaks, calendar and badges are all-time. `saveToHistory` compares
  `earnedIds()` before/after to show new badges on the landed card (`#ld-badge`).
- Shared stats (`#stats-who`: you / the other pilot / both; always opens on "you"): `setStats` splits every
  flight into `statsOf.drish` / `.kathiir` (stats is the one view that reads both pilots' flights). The other's
  page = `drawStats` with `theirs`: never their modules, nothing that opens the map. "both" = `drawBothStats`,
  numbers from `bothStats(today)`: race to `WEEK_GOAL_MIN` (12 h each, monday to sunday by landing date; revisit
  mid-march 2027), crown for last week's most hours (ties share), a shared trip on study time (`TRIP_KMH` 850,
  from `TRIP_FROM` 4 jan 2027), all-time table. Live while open (`onFlights`). Early bird / night owl use the
  viewer's clock, so the other's badge count can differ by one or two across time zones.
- Suggestions (app.js "Suggestions"): `here` = the `to` of her newest flight (`setHereFrom`,
  loaded at start-up, updated on landing). Planning, the globe marks it ("you're here", breathing
  ring; `youHereNow()`) and turns to it on opening. The plan card's "you're in …" button opens
  `#card-near` (`openNear(city)`, `nearFrom`): every city grouped by study time at the chosen
  speed (`suggestFrom`, `NEAR_GROUPS` under 45 min / 1.5 / 2.25 / 3 h / 3 h+), shortest first,
  "new" = never landed there. A start that isn't `here` (no destination yet) offers "what's near
  {city}?" (`#btn-near-any`, with a "just looking" note). Only while the panel is open from
  `here`, her last two flights glow gold (`recentLegs`, `legsShown()`): she wants the plain
  globe kept clean, so no extra drawing outside that mode. Only 11 city pairs are under 45 min.
- Fun facts (app.js `CITY_FACTS` under `CITIES`, "Fun facts" section): one per city, lowercase,
  ≤120 chars, each sourced in `city-facts-sources.md` (keep it updated). mumbai and jaffna are
  a deliberate personal joke ("world's biggest paj"): never "fix" them. Shown on the landed
  card (`#ld-fact`), a bubble by a city (`#fact-bubble`, `placeFact()` every frame, clear of the
  panel) when the "fun facts" toggle (`factsOn`, per device) is on: hover on Mac, tap on touch
  (tap still picks the city); for a tapped pass's destination; in the map's city details; and
  a daily "from your travels" card in stats (`statsFactI`, tap for another).
- Every flight has `flightMin`/`realMin`: the 23 pre-module flights (june–july 2026) were
  given modules (akt/osce alternating) and minutes from their `dur` on 2026-11-15 with the
  admin key (backup: ~/code/drish-backups/). There is no "before modules" case any more;
  a flight with no `module` is uncategorised.
- Modules: her list is `DRISH_MODULES` in app.js (year 4/5 modules a–c, year 6, cpp, exam prep),
  kathiir's `KATHIIR_MODULES` (cfa level 1 topics + practice); `MODULE_GROUPS` = the device pilot's.
  Ones they add go to `modules/` ("your modules", per pilot). The plan card's module row opens
  a picker below the sidebar (above the panel on iPhone). Flying with none shows a
  warning: yes = fly uncategorised (no `module` field saved), no = open the picker and
  take off on pick. The chosen module stays selected between flights (not across reloads).
- Chimes (Web Audio, synthesised): takeoff, halfway, landing, break, resume. None at
  25/75%. Audio unlocks on first tap (iOS silent-buffer trick). Tests are silent
  (`tests/quiet.py`, imported by every test script: kathiir may be listening to music).
- History is saved only on landing, not on stop.
- Voice: everything lowercase, dark navy palette, warm and encouraging.

## Gotchas
- Globe math is fiddly. `ll2xyz` negates longitude to fix a mirrored map, and drag signs
  are matched to that. Don't "tidy" these without testing orientation and drag direction.
- Camera (app.js "Camera" section): `solveRotation(P, qx, qy)` gives the rotation that puts
  world point P at a screen offset; `unproject()` is project()'s exact inverse. Dragging,
  zoom-to-cursor, pinch and facing routes (`frameRoute`, `faceCity`) all use them.
  tests/behaviour.py checks both against project() on hundreds of random cases. The globe
  only spins and tilts (no roll), so points near a pole can't reach far left/right.
  All motion is time-based (`frameDt`); never use per-frame constants.
- Recentre button (bottom left; above the panel on iPhone via `--panel-h`): shown once she
  drags/zooms away from a route (`interacted()` → `setOffFrame(true)`); `frameRoute` hides it.
- Zoom keeps the globe's circle fixed (`baseR`) and magnifies inside it (`R = baseR × zoom`,
  zoom 1–4). `project().vis` = near side AND inside the circle; drawGlobe clips to `baseR`.
  The panel slims (332 → 296px) in flight via `body.in-flight`.
- Land (countries merged, `COAST`) is cut exactly at the horizon and closed along the rim
  (`landPaths`). Never go back to pushing far-side points to the edge: big shapes then fill
  the sea instead (tests/behaviour.py checks land/sea colours from 600 random views).
  Borders (`BORDERS`, between countries only) are near side only. Shallow water = the
  coastline stroked in solid steps with 'lighten' (`SHALLOWS`), so overlaps never add up.
  Lakes (`LAKES`, geo/lakes.json, 16 big ones, built by tools/make_geo.py from Natural Earth)
  join the land paths and the even-odd fill leaves them as holes; a city must stay ≥6 km from
  a lake shore (tested).
  State lines (`STATES`, geo/states.json, fetched on first zoom past 1.6×) fade in per country
  from `STATES_FROM` (russia 3.0); US/India codes (`drawStateLabels`) show once a state is
  ~40–60px wide and never on a city's name. Country borders get a lavender band zoomed in.
  All of it is clipped to land (tested: no pixel over sea or lakes).
  The globe is painted to its own canvas (`globeLayer`) and only repainted when the view changes.

## Known limitations
- The globe needs jsdelivr, so the page doesn't fully work offline (data is safe).
- iOS suspends the page when locked/backgrounded: no chimes then; it catches up on return.
- Anyone with the link can delete flights (no auth). Known, parked.
