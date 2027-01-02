# Cities, suggestions and fun facts

Read before adding or changing a city, the "near" suggestions or the fun facts.

- Cities (`CITIES`, 179): every city has another within a 1h30 flight (~1,015 km), except
  the open-ocean island stepping-stones (honolulu, suva, papeete, …); tests/behaviour.py
  checks this, so a new city must keep it true. Each needs a real airport code
  (`AIRPORTS`) and a continent. Zoomed in, a name that would overlap one already drawn is
  skipped (list order = priority, so the original big cities come first).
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
