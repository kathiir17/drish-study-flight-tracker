# Globe, camera and screen layout

Read before touching the globe drawing, camera, dragging, zoom, sky or the sidebar layout.

- UI: full-screen globe + sky (app.js `drawSky`: tiling backdrop `skyLayer` painted once per
  size, live `STARS`, a sun placed by `placeSun()` that the globe's lighting follows, comets /
  shooting stars `skyStreaks`, off with reduced motion), with an Apple Maps-style floating sidebar panel
  (`#panel`): tabs (fly, passes, map, stats) across its top, content below, sized to its
  content. ≥700px wide it sits top-left and the globe centres in the space to its right;
  narrower it docks at the bottom and the globe sits above. app.js measures the panel
  (`computeLayout`, ResizeObserver) and eases the globe into place; `--globe-cx` centres
  the top message pill over the globe. Fly tab: plan → flying → landed blocks, plus a
  speed segmented control (1x–10000x) shown before takeoff and in flight.
- Pick from/to by tapping cities on the globe (1st = from, 2nd = to) or typing
  (autocomplete with country, arrow keys). Pointer events handle mouse, touch drag and
  pinch; Safari trackpad pinch comes as gesture events.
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
