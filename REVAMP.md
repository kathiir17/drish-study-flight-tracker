# study flight tracker — revamp plan

read alongside `CLAUDE.md` (stack, firestore layout, rules, data rules). this covers what
we're building next, in what order, and the decisions already made.

## ground rules (non-negotiable)

- **never lose drish's saved flights.** add or delete single documents only; never
  rewrite the whole collection. old flights must keep displaying correctly.
- **pushing to main deploys live.** no branch: check locally
  (`python3 -m http.server 8001`, which uses the LIVE database), then commit and push to
  main together.
- test in safari (incl. iphone/ipad) as well as chrome. she is fully on apple devices.
- any new or changed field means updating `firestore.rules` and re-publishing it in the
  firebase console **before** the code that writes it goes live. the rules whitelist
  exact fields, so unpublished changes make saves fail.
- new fields are **optional** in the rules, never required: an old tab still open on her
  device saves flights without them, and requiring them would lose that flight.
- voice: everything lowercase, warm and encouraging.
- one phase at a time; check the browser console after each change.

## decisions made

- **modules:** a pre-existing list she can add to. the seed list is being compiled by
  kathiir; ask for it when we reach module selection. don't invent one.
- **pausing** doesn't feed into anything: no effect on streaks, stats or achievements.
  paused time is simply excluded and the flight clock stops while paused.
- **pomodoro after a pause:** it resets to a fresh focus period on resume (the pause was
  a break in itself).
- **pomodoro lengths are customisable:** she can type her own focus and break minutes
  (default 50 / 10). stored per device; a flight in the air keeps the lengths it started with.
- **boarding passes** exist only for completed flights. the pass is shown at takeoff
  (with the rip animation) but only saved to her collection on landing. a stopped flight
  leaves no pass.
- **order:** data model first, then the ui shell, then features slot into the new ui.
  don't build new screens in the old style.
- **navigation pattern:** apple maps-style floating sidebar with the tabs across its top;
  the globe always stays in view beside it (docks to the bottom on iphone). passes →
  history with boarding passes, map → its own globe lit with every past route, stats →
  its own page, all inside this panel in later phases.
- **custom pomodoro lengths** came forward into phase 1 (with the new route card).
- **home-screen / dock app** set up in phase 1 (manifest, icon, apple meta tags).

## phase 0 — data model (one rules change for everything)

new **optional** fields on `flights/{id}`:

| field | type | meaning |
|---|---|---|
| `module` | string, 1–40 chars | the module studied |
| `flightMin` | int, 0–3000 | in-world flight duration in minutes (summable; `dur` is display-only) |
| `realMin` | int, 0–3000 | active real minutes spent, excluding pauses |
| `startedAt` | timestamp | real time the flight took off |
| `endedAt` | timestamp | real time it landed (≥ `startedAt`) |

`seq, from, to, km, dur, realDur, date` stay required, for display and compatibility.

new collection `modules/{name}` = `{ name }`: the document id **is** the name, so a
duplicate can't be created (a second create counts as an edit and is refused). anyone
can read or create one; none can be edited or deleted.

**not stored in flights (derived in code instead):** city codes, countries and continents
(they live in the city list, so old flights get them for free), and seat/gate flavour
(derived from the flight id).

**backward compatibility:** old flights have none of the new fields. stats and views use
`flightMin` when present, otherwise derive from `km / 900`, and treat a missing `module`
as "untagged". never backfill by rewriting the list. any backfill is a one-off admin-key
script updating individual documents, and only with kathiir's sign-off.

## phase 1 — ui shell and look (done, november 2026)

built: star field, shaded globe with atmosphere and full retina sharpness, frosted
panels, sf pro rounded numerals, sidebar panel with tabs, plan / flying / landed cards, passes
tab (history), map and stats placeholders, tap-a-city picking with hover/press bulge,
touch drag + pinch + trackpad pinch, autocomplete with countries and keyboard support,
custom pomodoro lengths, two-tap stop and delete, a visible speed control, app icon and
manifest, split into index.html / styles.css / app.js. original brief below.

- apple maps feel: clean, light-touch panels, a proper type scale, generous spacing.
- move hud elements out of hardcoded canvas pixel offsets into a responsive layout; most
  of the hud becomes dom overlays rather than canvas drawing.
- navigation that new screens slot into: fly (the globe), passes, map, stats, later
  to-do. tabs or side panel: propose options first.
- star field behind the globe.
- click a city on the globe to set from/to (first click = from, second = to), hit-tested
  with the existing `project()`. cities bulge on hover (laptop) and press (touch).
  typing with autocomplete still works.
- works well on iphone, ipad and laptop, including touch drag on the globe.

## phase 2 — core flight upgrades

- **smooth globe motion** (done). zoom and drag feel jumpy ("comical"): make zoom glide to its
  target instead of stepping per scroll event, zoom towards the point under the
  cursor/fingers, keep the point under the finger under it while dragging, frame-rate
  independent momentum, a soft stop at the poles, and a faster draw (precompute country
  points) so nothing drops frames. measure frame rate with playwright before and after.
- **turn the globe to face the route** (done; moved here from parked, same maths as above):
  derive the target rotation from `project()`, glide to it, verify the route's midpoint
  lands at the centre automatically.

- **module selection** (done): her list is built into app.js (`MODULE_GROUPS`), her
  additions go to `modules`; flying with none asks first and counts as uncategorised.
- **pause and resume** (done). elapsed time becomes accumulated active time. a paused flight
  survives refresh (same on-device persistence as the active flight). show the paused
  state clearly on the globe and hud. pomodoro resets to fresh focus on resume.
- **custom pomodoro lengths** (focus / break minutes).
- **more realistic flight times** (done, simplified: airborne-only speed profile, no
  jet stream, no real-route calibration, at kathiir's request). replace `km / 900` with an approximation of real block
  time: ~30–40 min fixed overhead plus cruise at ~800–850 km/h, eastbound faster than
  westbound (jet stream). calibrate against 8–10 real routes (london–paris, london–new
  york both ways, london–tokyo, london–sydney, dubai–singapore, la–tokyo, …). show kathiir
  the comparison table before shipping.

## phase 3 — boarding passes and miles (done)

built as planned, plus: tapping a pass shows its route on the globe; km/miles toggle (one
unit at a time, per device). stats rule agreed with kathiir: flights without `flightMin`
(saved before phase 0) get passes but are left out of phase 4 stats; flights since then
with no module count as uncategorised.


- at takeoff, show a generated boarding pass (from/to with city codes, module, date,
  duration, seat/gate flavour), then the stub-rip animation.
- on landing, it joins her collection. passes are derived from flight documents, not
  stored separately.
- a passes screen to browse them all, newest first, with a cumulative miles/km total.

## phase 4 — data views

split into 4a (map) and 4b (stats), pushed separately.

- **4a flight map tab (built):** every landed route on the globe, coloured by destination
  continent; repeat routes merge into one thicker, brighter arc; landed-in cities get a dot
  sized by landings, departure-only cities a ring. filters: destination continent, module
  (incl. uncategorised), date range slider with
  week/month/all and exact from/to pickers (tap the dates) (every flight has `date`, so old ones count). summary line (flights ·
  distance · countries landed in). tap a route or city for a details card. agreed rule:
  she has only "been" somewhere if she landed there. replay (built): plays the filtered flights oldest first, 1.25 s per whizz at 1x
  (2x/5x), caption + counting-up summary; over 60 s it asks first with suggestions (no
  length cap, no "new country" moments, by agreement). later ideas: colour-by switch (#5, low priority); short/long-haul filter not wanted for now.
- **4b stats and achievements (built):** see README "stats tab". decisions: study time =
  realMin (real time, pauses out). her 23 older flights (all pre-phase-0) were given
  modules (akt/osce alternating, kathiir's call) and minutes from their durations on
  2026-11-15, so the "before modules" case is gone everywhere. badges count all time and
  open from the landed card. distance badges picked around her 29,572 km at the time (next: kangaroo route 33,980, satellite height 35,786, around the world 40,075).

## phase 5 — two pilots (planned 30 nov 2026; in progress)

kathiir joins as a second pilot alongside drish: own flights, stats, modules and plane, and
each sees the other. drish has agreed.

### decisions made

- **honour system, no sign-in.** each device remembers who's flying. kathiir and drish never
  share a device, so no quick switcher is needed.
- **her data stays put.** her flights and modules are never moved or rewritten. new optional
  field `pilot` ("drish" | "kathiir") on `flights` and `modules`; a doc without it is
  drish's. rules updated and published first, as always.
- **her app looks unchanged.** ~~a fresh device asks~~ (changed 6 dec 2026: the app only saves
  prefs when pomodoro settings change, so one of her devices could look fresh). **no picker at
  all**: every device is drish's unless switched with the link `?pilot=kathiir` or 5 taps on the
  stats version line (for home-screen apps, which keep their own storage). kathiir's devices show
  "· kathiir" on that line. tests/her_view.py proves her whole view is the same as before.
- **planes** (built 28 dec 2026): drish forest `#2f8f4e`, kathiir crimson `#ff4057`, gold glow and
  trail on both; grey while paused; the map replay's plane matches.
- **see each other:** each other's stats, passes and map (drish / kathiir / both).
- **the other plane is always visible:** flying along its route, or parked at their last
  landed city when not flying; a marker on the globe's rim when it's round the back (tap
  to turn there). a clear sign when the other takes off (pill + own chime + "while you
  were away" note). she's agreed to this despite the clean-globe rule.
- **mild competition**, scored on real study minutes only (never km: speed is a setting).
  apple-watch-style weekly duel with a daily cap, so one huge cram day can't win the week.
  warm nudges, never shaming; shared goals to balance it; a way to hide the scoreboard.
- **a crash never ends a flight.** near misses / crashes are a fun moment and a badge only,
  and are saved when they happen (saved flights don't record speed changes, so positions
  can't be rebuilt later).
- **not doing:** real sign-in, app blocking / live activities (native only), leagues.

**order from 28 dec 2026 (kathiir's call):** live planes (4) next, then the 2026 passport (2) for
drish only (kathiir has no 2026 flights), then each other's stats (3). to discuss: what kathiir uses the
app for after the cfa exam (may 2027), when kathiir probably won't be studying much.

**small changes (built 28 dec 2026, version 2026-12-28b):** one landing message from touchdown
on; "past halfway. keep going ⏳"; descent without 🥰; kathiir's stop button says "stop? will still
save minutes in dash" (drish's unchanged); "you're here" in the pilot's colour.

**live planes: done** (28 dec 2026; 2026-12-28d, landing message added in 2026-12-28e). tested live
with drish. how it works: CLAUDE.md "Live planes". route only, never the module; takeoff and landing
messages, no chime while the viewer is mid-flight.

**testing on the live app without leaving anything in kathiir's dash:** dash closed on every device;
kathiir always LANDS test flights, then deletes the pass (a stopped one of 30 s+ stays in the dash for
good); drish tests the stop; then check `flights`/`progress` for leftovers before opening the dash.
better: use `python3 tests/preview.py`, which never touches the live data.

**order from kathiir, 28 dec 2026:** passes filters (year and module only: keep it simple; live as
2026-12-28f), then the passport (live as 2026-12-28g; kathiir checked it on mac, **not yet tried by hand on a real ipad**), **next: shared stats** (session 3; cute tone, the
scoreboard doesn't need a way to hide it). no 2026 "wrapped": the stats tab already covers it. the fun
layer (session 5) waits; "studying now" gets done next time kathiir works on the dash.

**passport decisions:** corner fold (page-flip) chosen over a curling page kathiir tried in a demo
(`~/code/drish-passport-demo`, throwaway); deep maroon for drish (drish's favourite colour, like the old uk
passport), navy and plain for kathiir; one passport for all years.

**count missed flights: done** (1 jan 2027, version 2027-01-01a; `tellMissed` in app.js). changed from
the note below: no 24 h limit (everything since this device last looked), and a stopped flight no longer
hides landings before it. original note: "flew to …
while you were away" only knows the other pilot's latest flight, so 2 or 8 flights read as one. wanted:
1 = as now; 2 = "flew to seoul and tokyo while you were away"; 3+ = "flew 8 times while you were away,
now in tokyo"; still flying = "flew 7 times while you were away, now on the way to tokyo ✈". count from
the last flight this device announced (`otherSeen`), last 24 h only. no rules change: `DB.watchFlights`
already brings both pilots' flights (app.js `announceOther`, `onFlights`).

- later, and separate from live planes: a "studying now" line on kathiir's dash (`~/code/kdot-hub`).
  small: the dash already listens to `progress` live, which has state, module and startedAt. it
  only needs to read `updatedAt` too, so an old "flying" doc (app closed) stops counting as now.

### sessions (session = build → check locally → fix → push; times from past commits)

1. **two pilots** — push 1 built 6 dec 2026 (pilot field, link + hidden switch, every view
   filtered, kathiir's modules, progress docs). push 2: red plane (variants side by side), tidy-ups.
   was: (1.5–2.5 h, likely 2 pushes). rules (`pilot` field) → picker / device
   default → every view filtered by pilot (stats, badges, streaks, passes, map, replay,
   here, suggestions, landed-badge check, modules) → plane colour → tests proving her view
   is unchanged and each filter test fails when broken. trap: `seq` must still be counted
   across ALL flights. delete shows only on your own passes. kathiir's module list and what kathiir's
   dash needs: see "kathiir's dash reads kathiir's flights" below.
2. **2026 study passport / year in review** (next; plan first). kathiir's idea (28 dec 2026): a
   passport she can open and flick through page by page, with her boarding passes inside.
   original notes (1–1.5 h): flighty-style: hours, top module,
   furthest flight, most-visited city, both of you side by side, replay of the year,
   country stamps. wanted before new year.
3. **each other's stats** (1–1.5 h). drish / kathiir / both switcher, weekly duel with
   daily cap + crown for last week's winner, shared streak (both studied that day).
4. **live planes: done 28 dec 2026** (original note:). `live/{pilot}` doc = route, start, speed, paused (written
   only on takeoff / speed / pause / land / stop; the other device computes the position
   from the clock). rules: the one editable doc. listener, parked plane, rim marker,
   takeoff alert, hide after expected landing if a stop never arrived. final check needs
   both flying at once.
5. **fun layer** (3–5 h, split up): near misses (~100 km) and crashes (a few km) + formation
   flying (~1 h); flying together: one starts, the other joins, shared pass in seats
   14a/14b, if one stops the other flies on (~1.5–2 h); kudos 👏 / short notes on passes,
   textContent only, rules change (~45 min); claiming cities, strava "local legend" style:
   most landings owns it, map tab only (~45 min). optional: cabin sound (also unblocks the
   parked lock-screen idea), breaks as "meal service", frequent-flyer tiers, weekly joint
   quests and a nudge button (duolingo).

### shared stats: done (2 jan 2027, version 2027-01-02a). decisions (1 jan 2027; replaces the older duel / cap / shared streak notes above)

for curiosity and for showing people how the app works, with a hint of encouragement. stats tab only;
passes and map get the switcher later. no rules change.

- **switcher** in both apps, always opening on your own: "you / drish / both" on kathiir's, "you / kathiir /
  both" on drish's.
- **the other person's page:** same layout and week / month / all time, without "time per module" (modules
  stay private); nothing on it opens their map or passes yet. no flights: "kathiir hasn't landed a flight yet".
- **"both"**, top to bottom: this week's race, the trip around the world, a short side-by-side (hours,
  flights, countries, badges).
- **race:** landed flights only, monday to sunday, two bars (green / crimson) to **12 h flat for both**. no
  daily cap. at 12 h: gold glow and "goal reached 🎉", hours keep counting; no chime, no message. 0 h shows
  as 0 h. **revisit the 12 h in mid-march 2027** (kathiir's own plan rises to 18 h in april).
- **last week's winner:** most hours, goal or not: a small 👑 by the name until next monday and "last week:
  drish 9 h, kathiir 7 h". a tie = both, no flights = none. no popup.
- **around the world together:** both pilots' real study time added up, at cruise speed (850 km/h, ~47 h a
  lap), from monday 4 january 2027. a slim line with a little plane: "lap 1 · 34% · 16 h together". never
  resets, then lap 2. nothing on the globe.
- **maybe later:** double weeks (both hit the goal). **not doing:** demo mode.
- **order:** the missed flights message (own push), then switcher + "both" in one push after kathiir has
  tried them locally.

### kathiir's dash reads kathiir's flights (agreed 6 dec 2026)

kathiir's personal dash (`~/code/kdot-hub`, see its `docs/cfa-brief.md`) will track kathiir's
cfa level 1 study hours by reading kathiir's flights from this database, live and read-only, and
keeping its own copy. nothing in this app needs to know about the dash, but session 1 must
leave these true:

- **every flight kathiir flies carries `pilot: "kathiir"`.** the dash only reads those; a flight
  with no `pilot` is drish's and must stay that way (her data is never touched).
- **study time counts before landing** (agreed 6 dec 2026): a 3 h flight paused after 2 h shows
  2 h in the dash; a stopped flight's minutes count too (stop still saves no flight).
  `progress/{flightId}` = `{pilot:"kathiir", from, to, module?, startedAt, realMin, state
  ("flying" | "paused" | "stopped" | "landed"), updatedAt}`, kathiir's flights only, written at
  takeoff, pause, resume, stop and landing, every 10 min of study and when the app goes to the
  background. at landing the final minutes go first (still "flying"); "landed" is written only
  once the flight is saved, because the dash hides "landed, but no flight" as deleted.
  realMin leaves pauses out (same as the landed flight's). the dash keeps one
  session per flight id: it's made from `progress` and its minutes are updated as they grow
  (topic and note kept). the landed flight's `realMin` is final. it's the only doc the rules let
  anyone update (pilot, route and start fixed); never deleted.
- **keep `realMin` and `startedAt` on every new flight** (real minutes studied, and takeoff
  time). the dash counts hours from `realMin` and puts them in weeks by `startedAt`.
- **`module` is the subject**, free text as now. the dash matches module names to its own
  topics with a lookup table, so names don't have to match anything exactly, and kathiir can add
  or rename modules later.
- **don't rename or remove fields** on `flights` without checking the dash brief; adding is fine.

**kathiir's starting module list** (cfa level 1, 2027 syllabus; kathiir may change it, so keep it as
easy to edit as drish's list):

quantitative methods · economics · corporate finance · financial statement analysis ·
equities · fixed income · derivatives · alternatives · portfolio management · ethics ·
mixed questions · mock exam

"mixed questions" is practice across earlier topics, "mock exam" is a timed mock. like drish,
kathiir can add more modules in the app.

## parked (don't start without kathiir's go-ahead)

- **plane-down view.** the "centre the globe on a lat/lng" maths is now solved and tested
  (`solveRotation`), so this is unblocked when kathiir wants it.
- **layovers and transits.** turns a flight into multiple legs, a real data-model change.
  pause covers most of the long-haul need for now.
- **to-do list.** fully separate: its own collection, rules and screen.
- **lock screen progress.** real live activities need a native ios app (not possible for a
  web app). workable alternative: play a soft cabin hum in flight and set
  `navigator.mediaSession` metadata + `setPositionState`, so the lock screen / control
  centre "now playing" shows "london → paris · akt" with a progress bar ios moves by
  itself. it clashes with her own music (one now-playing slot), and drish sometimes
  studies with music, so it would be an opt-in toggle. needs testing on a real iphone/ipad.
- **later ideas (nov 2026 list):** changing module mid-flight (optional `segments` field,
  rules change), nicer water + state lines (zoomed-in only; no roads), plane-down follow cam.
  done from that list (29 nov 2026): flight suggestions + "you're here", fun facts for every
  city, recent-flights glow, "what's near {city}". **in progress: globe design** (29 nov 2026).
  done: grid lines gone, deeper ocean, shallow water along coasts (distance to the nearest
  shore, so enclosed seas aren't brighter), exact horizon clipping (fixed land/sea flipping).
  big lakes (16, geo/lakes.json from tools/make_geo.py; coloured like the seas; toronto and
  chicago moved ~7 km inland so their dots stay on land), state lines zoomed in (7 big
  countries, each from its own zoom: russia last; us + india get faint 2-letter codes; country
  borders gain a soft lavender band zoomed in so they read apart from states), sky (painted
  backdrop: milky way, 3 nebulae, faint stars; 170 live stars by brightness/colour; a softly
  breathing sun beside the globe that also lights it; a comet every 40–90 s and a shooting star
  every 20–45 s, none with reduced motion). **globe design done** (29 nov 2026).
- **anyone with the link can delete flights.** known; ignored for now.

## open questions

