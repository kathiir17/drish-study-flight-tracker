# Boarding passes and passport

Read before touching passes or the passport.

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
