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
