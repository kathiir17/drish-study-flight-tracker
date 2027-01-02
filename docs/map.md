# Map tab and replay

Read before touching the map tab.

- Map tab (app.js "Flight map tab"): `mapState` holds the filters and the grouped
  `routes`/`cities`; `drawMap()` replaces the route + city drawing while it's open, and taps
  go to `mapTap`/`mapHit` instead of `onCityTap`. Colour = destination continent (`c.ct`,
  from `CONTINENTS`, every city has one). "Visited" = landed in. Dates come from the
  `date` field (all flights have it). No recentre button or drift-back on this tab.
  Replay (`replay`, `startReplay`/`stopReplay`): draws from its own growing `routes`/`cities`
  via `addToMap`; 1.25 s per flight ÷ speed; any interaction or filter change stops it
  (`interacted()` and `applyMapFilters()` both end it). The yes/no box is `askConfirm()`,
  shared with the no-module warning.
