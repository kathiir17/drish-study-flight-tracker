# Two pilots, two browser windows, one database: the real db.js and firestore.rules on the local
# emulator (tests/preview.py). The live database is never touched. Run: python3 tests/live_two.py
import datetime, sys
from playwright.sync_api import sync_playwright
import quiet  # noqa: F401  (mutes the chimes)
from preview import Preview

fails = 0
def ok(cond, msg):
    global fails
    print(("  PASS " if cond else "  FAIL ") + msg, flush=True)
    if not cond: fails += 1

now = datetime.datetime.now(datetime.timezone.utc)
GOOD = {"flightId": "x1", "from": "london", "to": "paris", "startedAt": now, "virtMs": 0, "lastT": now, "speed": 1, "state": "flying", "updatedAt": now}
PLACE = "(() => { const p = otherPlace(Date.now()); return p && { from: p.from && p.from.n, to: p.to && p.to.n, city: p.city && p.city.n, frac: p.frac, paused: p.paused }; })()"

with Preview(web=8012, fire=8095, hub=4425, log=4525) as pv, sync_playwright() as p:
    print("rules")
    put = lambda path, **ch: pv.rest("PATCH", path, {k: v for k, v in {**GOOD, **ch}.items() if v is not ...})[0]
    ok(put("live/drish") == 200, "a good live flight is accepted")
    ok(put("live/drish", virtMs=123.5, state="paused") == 200, "and can be updated")
    for what, ch in {"a module": {"module": "ethics"}, "a missing field": {"speed": ...}, "an unknown state": {"state": "crashed"}, "speed 0": {"speed": 0},
                     "a speed over 10000": {"speed": 20000}, "negative flight time": {"virtMs": -1}, "a text clock": {"lastT": "now"},
                     "the same city twice": {"to": "london"}, "a very long city": {"to": "x" * 41}}.items():
        ok(put("live/drish", **ch) == 403, f"refused: {what}")
    ok(put("live/someone") == 403, "refused: a third pilot")
    ok(pv.rest("DELETE", "live/drish")[0] == 403, "refused: deleting")
    ok(pv.rest("GET", "live/drish")[0] == 200, "anyone can read")
    ok(pv.rest("PATCH", "flights/made-up-1", {"seq": 9})[0] == 403, "saved flights still can't be edited")
    pv.rest("DELETE", "live/drish", owner=True)

    b = p.webkit.launch()
    errs = []
    def window(url):
        page = b.new_context(viewport={"width": 1200, "height": 800}).new_page()
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.goto(url); return page
    def until(page, js, what):
        try: page.wait_for_function(js, timeout=10000); ok(True, what)
        except Exception: ok(False, f"{what} (place {page.evaluate(PLACE)}, live {page.evaluate('JSON.stringify(other.live)')})")
    def fly(page, a, z):
        page.evaluate(f"flight && stopFlight(); sel.from = findCity('{a}'); sel.to = findCity('{z}'); renderState(); chooseModule('ethics')")
        page.click("[data-speed='1']"); page.click("#btn-fly")
    d, k = window(pv.drish), window(pv.kathiir)
    print("both windows")
    ok(d.evaluate("pilot()") == "drish", "127.0.0.1 is drish")
    until(k, "pilot() === 'kathiir'", "localhost is kathiir")
    until(d, f"{PLACE}?.city === 'mumbai'", "drish sees kathiir parked in mumbai")
    until(k, f"{PLACE}?.city === 'rome'", "kathiir sees drish parked in rome")

    for me, them, name, who in [(k, d, "kathiir", "kathiir"), (d, k, "drish", "drish")]:
        print(f"{name} flies")
        fly(me, "london", "tokyo")
        until(them, f"{PLACE}?.to === 'tokyo'", "takeoff arrives")
        until(them, f"pillEl.textContent === '{name} took off for tokyo ✈'", "with the message")
        me.click("[data-speed='100']")
        until(them, "other.live.speed === 100", "speed change arrives")
        them.wait_for_timeout(1500)
        mine, theirs = me.evaluate("flightState(Date.now()).frac"), them.evaluate(PLACE)["frac"]
        ok(abs(mine - theirs) < 0.002, f"both windows put the plane in the same place ({mine:.4f} / {theirs:.4f})")
        me.click("#btn-pause")
        until(them, f"{PLACE}?.paused === true", "pause arrives")
        ok(abs(me.evaluate("flightState(Date.now()).frac") - them.evaluate(PLACE)["frac"]) < 1e-9, "held at exactly the same spot")
        me.click("#btn-pause")
        until(them, f"{PLACE}?.paused === false", "resume arrives")
        me.click("#btn-stop"); me.click("#btn-stop")
        until(them, f"{PLACE}?.city === '{'mumbai' if name == 'kathiir' else 'rome'}'", "stop: back to where they were parked")
        fly(me, "london", "paris")
        until(them, f"{PLACE}?.to === 'paris'", "a second flight arrives")
        me.click("[data-speed='10000']")
        until(them, f"other.live.state === 'landed' && {PLACE}?.city === 'paris'", "landing: parked in paris")
        until(them, f"pillEl.textContent === '{name} landed in paris 🎉'", "with the landing message")
        fields = pv.rest("GET", f"live/{who}")[1]["fields"]
        ok("module" not in fields and set(fields) == set(GOOD), f"the database holds the route only, no module {sorted(fields)}")
        me.click(".tab[data-view=passes]"); me.wait_for_selector("#hist-list .hist-del")
        me.click(".hist-del >> nth=0"); me.click(".hist-del >> nth=0"); me.wait_for_timeout(1500)
        until(them, f"{PLACE}?.city === '{'mumbai' if name == 'kathiir' else 'rome'}'", "flight deleted: parked back at the one before, by itself")
        me.click(".tab[data-view=fly]")

    print("app closed during the other's takeoff")
    d.goto("about:blank")
    fly(k, "paris", "seoul"); k.wait_for_timeout(1500)
    pv_ctx = d; pv_ctx.goto(pv.drish)
    until(d, "/seoul/.test(pillEl.textContent)", "drish hears about it on opening")
    d.reload(); d.wait_for_timeout(3000)
    ok("seoul" not in d.inner_text("#pill"), "but only once")
    # (a database connection dropped by closing the page above is expected)
    real = [e for e in errs if "google.firestore.v1.Firestore/" not in e]
    ok(not real, f"no errors in either window so far {real[:3]}")
    print("offline")
    d.context.set_offline(True); d.wait_for_timeout(500)
    ok(d.evaluate(PLACE)["to"] == "seoul", "no connection: kathiir's plane keeps flying")
    fly(d, "rome", "london"); d.wait_for_timeout(500); d.context.set_offline(False)
    until(k, f"{PLACE}?.to === 'london'", "drish's offline takeoff arrives once she's back online")
    real = [e for e in errs if "google.firestore.v1.Firestore/" not in e and "Failed to load resource" not in e and "Load failed" not in e]
    ok(not real, f"nothing but failed connections while offline {real[:3]}")
    b.close()
print("ALL PASSED" if not fails else f"{fails} FAILED")
sys.exit(1 if fails else 0)
