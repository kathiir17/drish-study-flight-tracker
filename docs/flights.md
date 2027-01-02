# Flights: timing, pausing, pomodoro, modules, chimes

Read before touching the flight clock, speed, pause, pomodoro, modules or sounds.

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
- Every flight has `flightMin`/`realMin`: the 23 pre-module flights (june–july 2026) were
  given modules (akt/osce alternating) and minutes from their `dur` on 2026-11-15 with the
  admin key (backup: ~/code/backups/flights-before-modules-2026-11-15.json). There is no "before modules" case any more;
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
