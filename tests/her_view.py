# Drish's view, recorded: everything she sees and what a landing saves, as one JSON dump.
#
#   python3 tests/her_view.py old  out.json   # her flights only, modules as plain names (the app before two pilots)
#   python3 tests/her_view.py new  out.json   # the same + kathiir's flights and modules mixed into the database
#   python3 tests/her_view.py new  out.json --kathiir-pilot   # (sanity: run as kathiir, must DIFFER)
#
# The two dumps must be identical: kathiir's data must never leak into her passes, stats, map,
# suggestions, modules or "you're here", and her landing must save exactly the same fields.
# The only expected difference is `saved_seq`: seq counts ALL flights (kathiir's too).
# To record `old` from an earlier version, serve that version elsewhere, e.g.
#   git worktree add /tmp/old <commit> && (cd /tmp/old && python3 -m http.server 8766 --bind 127.0.0.1 &)
#   BASE=http://127.0.0.1:8766/ python3 tests/her_view.py old old.json
# Run both on the same day (stats depend on today's date).
# Uses the fake database (db.js swapped), so the live data is never touched.
#
# Since live planes (28 dec 2026) her globe shows kathiir's plane on purpose, so compare with:
#   python3 tests/her_view.py compare old.json new.json
# which allows only that (ALLOWED below) and `saved_seq`; anything else fails.
import sys, os, re, json, datetime
from playwright.sync_api import sync_playwright
import quiet  # noqa: F401  (mutes the chimes)

MODE, OUT = sys.argv[1], sys.argv[2]
if MODE == "compare":
    a, z = json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
    RIM = {"stats-who", "stats-title", "stats-range", "btn-mine", "btn-mine:hidden", "btn-other", "btn-other:hidden"}   # the two rim buttons, and the stats switcher
    OTHERS = ("otherSeen", "otherKnown:kathiir")   # what this device has told about the other pilot
    ALLOWED = {
        "saved_seq": lambda x, y: True,
        "ids_start": lambda x, y: [i for i in x if i not in RIM] == [i for i in y if i not in RIM],
        "ids_end": lambda x, y: [i for i in x if i not in RIM] == [i for i in y if i not in RIM],
        "elements_start": lambda x, y: y in (x + 4, x + 10),   # the switcher and its 3 buttons; + 6 from before the rim buttons
        "localStorage_keys": lambda x, y: [k for k in x if k not in OTHERS] == [k for k in y if k not in OTHERS],
    }
    for d in (a, z):   # the version line changes with every release
        for k in d:
            if k.startswith("stats_"): d[k] = re.sub(r"version \S+", "version", d[k])
            if k.startswith("stats_"): d[k] = re.sub(r"^(your stats)\s+you\s+kathiir\s+both\s+", r"\1\n", d[k]).replace("your stats\n\n", "your stats\n")   # the you / kathiir / both switcher
    bad = [k for k in sorted(a.keys() | z.keys()) if a.get(k) != z.get(k) and not (k in ALLOWED and ALLOWED[k](a[k], z[k]))]
    print("differs as expected:", [k for k in a if a[k] != z.get(k) and k not in bad])
    for k in bad: print("UNEXPECTED", k, "\n  old:", repr(a.get(k))[:400], "\n  new:", repr(z.get(k))[:400])
    sys.exit(print("HER VIEW CHANGED") or 1 if bad else print("her view is unchanged"))
AS_KATHIIR = "--kathiir-pilot" in sys.argv
BASE = os.environ.get("BASE", "http://127.0.0.1:8765/") + ("?pilot=kathiir" if AS_KATHIIR else "")

today = datetime.date.today()
def ago(n):
    d = today - datetime.timedelta(days=n)
    return d.strftime("%d/%m/%Y"), d.isoformat() + "T09:00:00Z", d.isoformat() + "T10:00:00Z"

def fl(id, seq, a, b, km, days, mins, module=None, pilot=None):
    date, s, e = ago(days)
    f = dict(id=id, seq=seq, **{"from": a}, to=b, km=km, dur="1h 00m", realDur=None, date=date,
             flightMin=mins, realMin=mins, startedAt=s, endedAt=e)
    if module: f["module"] = module
    if pilot: f["pilot"] = pilot
    return f

HERS = [
    fl("h6", 9, "paris", "rome", 1106, 0, 74, "cardiology"),
    fl("h5", 7, "london", "paris", 343, 1, 42, "akt"),
    fl("h4", 6, "jaffna", "chennai", 360, 3, 50, "osce"),
    fl("h3", 4, "mumbai", "jaffna", 1900, 9, 130, "anatomy revision"),
    fl("h2", 2, "singapore", "mumbai", 3900, 20, 250),
    {"id": "h1", "seq": 1, "from": "jaffna", "to": "singapore", "km": 2580, "dur": "2h 52m", "realDur": None, "date": "02/07/2026"},
]
# kathiir's: newest seqs, new cities, this week, his modules: any leak changes her dump
HIS = [
    fl("k3", 10, "tokyo", "seoul", 1160, 0, 90, "ethics", "kathiir"),
    fl("k2", 8, "new york", "boston", 300, 1, 600, "fixed income", "kathiir"),
    fl("k1", 5, "cairo", "athens", 1120, 2, 100, "quantitative methods", "kathiir"),
]
flights = HERS + (HIS if MODE == "new" else [])
if MODE == "old":
    modules = ["anatomy revision", "pharmacology"]
else:
    modules = [{"name": "anatomy revision", "pilot": None}, {"name": "pharmacology", "pilot": None},
               {"name": "fsa drills", "pilot": "kathiir"}, {"name": "kaplan qbank", "pilot": "kathiir"}]

FAKE_DB = """
const flights = %s.sort((a,b)=>b.seq-a.seq);
window.__saved = []; window.__progress = []; window.__addedModules = [];
window.DB = {
  loadFlights: async () => [...window.__saved, ...flights].sort((a,b)=>b.seq-a.seq),
  addFlight: async f => { window.__saved.push(JSON.parse(JSON.stringify(f))); return f.id; },
  deleteFlight: async id => {},
  loadModules: async () => %s,
  addModule: async (n, p) => { window.__addedModules.push([n, p]); return n; },
  saveProgress: async p => { window.__progress.push(JSON.parse(JSON.stringify(p))); },
  saveLive: async () => {},
  watchFlights: cb => cb(flights, true),
  watchLive: (who, cb) => cb({ flightId: 'k9', from: 'tokyo', to: 'sydney', startedAt: new Date(Date.now() - 3600000), virtMs: 0,
                               lastT: new Date(Date.now() - 3600000), speed: 1, state: 'flying' }, true),
};
window.dispatchEvent(new Event('db-ready'));
""" % (json.dumps(flights), json.dumps(modules))

dump = {}
with sync_playwright() as p:
    browser = p.webkit.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.route("**/db.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body=FAKE_DB))
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.goto(BASE)
    page.wait_for_timeout(2500)
    ids = "[...document.querySelectorAll('[id]')].map(e => e.id + (e.hidden ? ':hidden' : '')).sort()"
    txt = lambda sel: page.evaluate(f"document.querySelector({json.dumps(sel)}).innerText")

    dump["url"] = page.evaluate("location.search")
    dump["ids_start"] = page.evaluate(ids)
    dump["elements_start"] = page.evaluate("document.querySelectorAll('*').length")
    dump["here"] = page.evaluate("here && here.n")
    dump["landedIn"] = page.evaluate("[...landedIn].sort()")
    dump["recentLegs"] = page.evaluate("recentLegs.map(l => l.map(c => c.n))")
    dump["fly_plan"] = txt("#view-fly")
    page.evaluate("openNear(here)"); page.wait_for_timeout(400)
    dump["near"] = txt("#card-near")
    page.evaluate("closeNear ? closeNear() : null") if page.evaluate("typeof closeNear === 'function'") else None
    page.evaluate("openModuleMenu(false)"); page.wait_for_timeout(400)
    dump["modules"] = txt("#module-list")
    page.evaluate("closeModuleMenu()")

    page.click(".tab[data-view=passes]"); page.wait_for_timeout(1500)
    dump["passes"] = txt("#view-passes")
    page.click(".tab[data-view=map]"); page.wait_for_timeout(1200)
    dump["map"] = txt("#view-map")
    dump["map_routes"] = page.evaluate("JSON.stringify(mapState.routes.map(r => [r.from && r.from.n, r.to && r.to.n, r.n || r.count || null]))")
    dump["map_all"] = page.evaluate("JSON.stringify(mapState.all.map(f => [f.seq, f.from.n, f.to.n, f.day, f.mins, f.module]))")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(1200)
    for r in ["7", "30", "all"]:
        b = page.query_selector(f"[data-srange=\"{r}\"]")
        if b: b.click(); page.wait_for_timeout(300)
        dump["stats_" + r] = txt("#view-stats")

    # a landing: london -> paris at 10000x with a module
    page.click(".tab[data-view=fly]"); page.wait_for_timeout(300)
    page.evaluate("sel.from = findCity('london'); sel.to = findCity('paris'); renderState(); chooseModule('cardiology')")
    page.click("[data-speed='1']")
    page.click("#btn-fly"); page.wait_for_timeout(500)
    page.click("#btn-pause"); page.wait_for_timeout(300); page.click("#btn-pause")
    page.click("[data-speed='10000']")
    page.wait_for_timeout(6000)
    dump["landed_card"] = txt("#card-landed")
    saved = page.evaluate("window.__saved")
    rec = dict(saved[0]) if saved else {}
    dump["saved_seq"] = rec.pop("seq", None)
    for k in ["id", "startedAt", "endedAt", "date", "realDur", "realMin"]:
        rec.pop(k, None) if k in ("id", "startedAt", "endedAt", "date") else None
    dump["saved_keys"] = sorted(saved[0].keys()) if saved else []
    dump["saved"] = {k: v for k, v in rec.items() if k not in ("realDur",)}
    dump["progress_writes"] = page.evaluate("window.__progress.length")
    dump["here_after"] = page.evaluate("here && here.n")
    dump["localStorage_keys"] = page.evaluate("Object.keys(localStorage).sort()")
    dump["ids_end"] = page.evaluate(ids)
    dump["errors"] = errs
    browser.close()

json.dump(dump, open(OUT, "w"), indent=1, sort_keys=True, ensure_ascii=False)
print("wrote", OUT, "| saved seq", dump["saved_seq"], "| errors", errs or "none")
