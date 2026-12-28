# tests

browser tests in webkit (safari's engine) via playwright. **db.js is swapped for a fake
in-memory database**, so these never touch drish's real flights.

setup (once): `python3 -m pip install playwright && python3 -m playwright install webkit`

```
cd ~/code/drish-study-flight-tracker
python3 -m http.server 8765 --bind 127.0.0.1 &      # the tests expect this port
python3 tests/behaviour.py                          # all ~370 checks, 4 groups at a time (~2 min)
python3 tests/behaviour.py pilots map               # only groups with these words in their name (--list shows them)
python3 tests/screenshots.py /tmp/shots             # every state at mac / ipad / iphone sizes
```

## both pilots at once

```
python3 tests/preview.py      # try it by hand: drish and kathiir in two tabs (ctrl+c ends it)
python3 tests/live_two.py     # the same, automatic: takeoff to landing both ways, offline, and the rules
```

these run the real `db.js` and `firestore.rules` on google's local firestore emulator (needs the
`firebase` command and java), with made-up flights. they can't reach the live database.

`python3 tests/safari_delay.py` checks that live updates arrive straight away in safari's own engine (a
small window opens for about 2 minutes; needs apple's `swiftc`). playwright's webkit misses this.
`--streaming` runs it without the fix in db.js, which should fail.
