# Two pilots and live planes

Read before touching pilots, db.js, the rules, live planes or anything that reads flights.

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
