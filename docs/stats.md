# Stats tab and shared stats

Read before touching stats, badges, streaks or the shared stats.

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
