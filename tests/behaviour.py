# Behaviour tests in WebKit with a fake database (live data never touched).
import sys, json, re, inspect, subprocess, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from playwright.sync_api import sync_playwright
import quiet  # noqa: F401  (mutes the chimes)

BASE = "http://127.0.0.1:8765/"
FAKE_DB = """
const flights = [
  {id:'new1', seq:3, from:'london', to:'paris', km:343, dur:'42m 01s', realDur:null, date:'14/11/2026', flightMin:42, realMin:42,
   startedAt:'2026-11-14T09:00:00Z', endedAt:'2026-11-14T09:42:00Z', module:'cardiology'},
  {id:'evil', seq:2, from:'<img src=x onerror="window.__xss=1">', to:'<b>bold</b>', km:1, dur:'1m', realDur:null, date:'01/01/2026'},
  {id:'a1', seq:1, from:'jaffna', to:'singapore', km:2580, dur:'2h 52m', realDur:null, date:'02/11/2026', flightMin:172, realMin:172},
];
window.__saved = []; window.__deleted = [];
window.DB = {
  loadFlights: async () => window.__noFlights ? [] : [...flights, ...(window.__extra || [])],
  addFlight: async f => { window.__saved.push(f); return f.id; },
  deleteFlight: async id => { window.__deleted.push(id); const i = flights.findIndex(f=>f.id===id); if (i>=0) flights.splice(i,1); },
  loadModules: async () => [...(window.__modules || ['anatomy revision'])],
  addModule: async (n, p) => { (window.__added = window.__added || []).push(n); (window.__addedPilot = window.__addedPilot || []).push(p ?? null); return n; },
  saveProgress: async p => { (window.__progress = window.__progress || []).push(JSON.parse(JSON.stringify(p))); },
  saveLive: async (who, l) => { (window.__live = window.__live || []).push([who, JSON.parse(JSON.stringify(l))]); },
  watchFlights: cb => { window.__flightsNow = (list, fresh = true) => cb(list || [...flights, ...(window.__extra || [])], fresh); window.__flightsNow(); },
  watchLive: (who, cb) => { window.__watching = who; window.__push = (l, fresh = true) => cb(l && { ...l, startedAt: new Date(l.startedAt), lastT: new Date(l.lastT) }, fresh); window.__push(window.__liveNow || null); },
};
window.dispatchEvent(new Event('db-ready'));
"""
fails = 0
def ok(cond, msg):
    global fails
    print(("  PASS " if cond else "  FAIL ") + msg)
    if not cond: fails += 1

def new_page(browser, **opts):
    ctx = browser.new_context(**opts)
    ctx.route("**/db.js*", lambda r: r.fulfill(status=200, content_type="text/javascript", body=FAKE_DB))
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: m.type == "error" and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append(str(e)))
    return ctx, page, errs

def fly_click(page):
    """press fly; if the no-module warning appears, answer yes (fly uncategorised)"""
    page.click("#btn-fly")
    if page.is_visible("#confirm"):
        page.click("#confirm-yes")

def city_xy(page, name):
    return page.evaluate(f"(() => {{ const p = projectLL(findCity('{name}').lat, findCity('{name}').lng); return [p.sx, p.sy, p.vis]; }})()")

# ── two pilots ────────────────────────────────────────
# kathiir's flight (newest seq, a city she's never been to, this week) and modules mixed in:
# her view must never show them; his must show only his. tests/her_view.py compares her
# whole view with the app before two pilots.
KATHIIR_DATA = """
  window.__extra = [{id:'k1', seq:50, from:'tokyo', to:'seoul', km:1160, dur:'1h 30m', realDur:null,
    date:'05/12/2026', flightMin:90, realMin:90, startedAt:'2026-12-05T09:00:00Z', endedAt:'2026-12-05T10:30:00Z',
    module:'ethics', pilot:'kathiir'}];
  window.__modules = [{name:'anatomy revision', pilot:null}, {name:'fsa drills', pilot:'kathiir'}];
"""
def fly_route(page, a, z, module=None):
    page.evaluate(f"sel.from = findCity('{a}'); sel.to = findCity('{z}'); renderState(); chooseModule({json.dumps(module)})")
    page.click("[data-speed='1']")
    fly_click(page); page.wait_for_timeout(300)
def progress(page): return page.evaluate("window.__progress || []")

# ── groups: each has its own browser session, so they can run side by side ──
def test_basics(b):
    print("mac: choosing a route")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    page.evaluate("localStorage.clear()")
    x, y, vis = city_xy(page, "new york"); ok(vis, "new york faces the viewer at start")
    page.mouse.click(x, y)
    ok(page.evaluate("sel.from && sel.from.n") == "new york", "clicking a city on the globe sets from")
    ok(page.input_value("#inp-from") == "new york", "from field fills in")
    x, y, _ = city_xy(page, "mexico city"); page.mouse.click(x, y)
    ok(page.evaluate("sel.to && sel.to.n") == "mexico city", "second click sets to")
    ok("km" in page.inner_text("#route-preview") and "of study" in page.inner_text("#route-preview"), "preview shows distance and time: " + page.inner_text("#route-preview"))
    page.wait_for_timeout(2500)   # picking a full route glides the globe to frame it
    x, y, _ = city_xy(page, "mexico city")
    page.mouse.move(x + 1, y); page.wait_for_timeout(200)
    ok(page.evaluate("hoverCity && hoverCity.n") == "mexico city", "hover detects the city under the mouse")
    page.click("#btn-swap")
    ok(page.input_value("#inp-from") == "mexico city" and page.input_value("#inp-to") == "new york", "swap button swaps")

    page.fill("#inp-to", "atlantis"); fly_click(page)
    ok("atlantis" in page.inner_text("#plan-msg"), "unknown city gives a clear message: " + page.inner_text("#plan-msg"))
    page.fill("#inp-to", "mexico city"); fly_click(page)
    ok("different" in page.inner_text("#plan-msg"), "same city twice is caught")
    page.fill("#inp-to", "lond"); page.keyboard.press("ArrowDown"); page.keyboard.press("Enter")
    ok(page.input_value("#inp-to") == "london", "keyboard autocomplete: arrow + enter picks london")

    print("mac: custom pomodoro")
    page.check("#chk-pomo", force=True)
    page.fill("#pomo-focus", "0"); fly_click(page)
    ok("1 to 180" in page.inner_text("#plan-msg"), "invalid focus length rejected")
    page.fill("#pomo-focus", "25"); page.fill("#pomo-break", "5"); fly_click(page)
    ok(page.evaluate("uiState()") == "flying", "flight takes off")
    ok(page.evaluate("pomo.focus") == 25 * 60000 and page.evaluate("pomo.brk") == 5 * 60000, "flight uses 25 / 5")
    ok(page.evaluate("JSON.parse(localStorage.getItem('pomoPrefs')).focus") == 25, "25 remembered for next time")
    ok(page.is_disabled("#chk-pomo"), "pomodoro toggle locked in flight")
    page.evaluate("pomo.start = Date.now() - 26*60000; tick()")
    ok(page.evaluate("pomo.onBreak"), "26 min in: on break (custom length)")
    page.wait_for_timeout(400)
    ok(page.inner_text("#pomo-phase") == "break" and "break" in page.get_attribute("#pomo-ring", "class"), "ring shows break")
    page.evaluate("pomo.start = Date.now() - 31*60000; tick()")
    ok(not page.evaluate("pomo.onBreak"), "31 min in: back to focus")

    print("mac: refresh keeps the flight and its lengths")
    page.evaluate("pomo.start = Date.now() - 26*60000; persistFlight()")
    page.reload(); page.wait_for_timeout(1200)
    ok(page.evaluate("uiState()") == "flying", "still flying after refresh")
    ok(page.evaluate("pomo && pomo.focus") == 25 * 60000 and page.evaluate("pomo.onBreak"), "pomodoro restored, 25/5, on break")
    ok(not page.is_hidden("#card-flight") and page.is_hidden("#card-plan"), "flight card shown")

    print("mac: stop needs two clicks")
    page.click("#btn-stop")
    ok(page.evaluate("uiState()") == "flying" and "won" in page.inner_text("#btn-stop"), "first click only asks")
    page.click("#btn-stop")
    ok(page.evaluate("uiState()") == "plan", "second click stops")
    ok(page.evaluate("localStorage.getItem('activeFlight')") is None and page.evaluate("window.__saved.length") == 0, "stopped flight not saved")

    print("mac: landing")
    page.uncheck("#chk-pomo", force=True)
    page.fill("#inp-from", "paris"); page.fill("#inp-to", "rome"); fly_click(page)
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    ok(page.evaluate("uiState()") == "landed" and page.inner_text("#ld-title") == "landed in rome", "landed card")
    ok(page.evaluate("window.__saved.length") == 1 and page.evaluate("window.__saved[0].flightMin") > 0, "saved once with flightMin")
    page.click("#btn-onward")
    ok(page.input_value("#inp-from") == "rome" and page.input_value("#inp-to") == "", "fly onward: from = rome")

    print("mac: passes")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(500)
    ok(page.evaluate("window.__xss") is None, "malicious history entry did not run")
    ok('<img src=x' in page.inner_text("#hist-list"), "it shows as plain text")
    page.click(".hist-del >> nth=0")
    ok(page.evaluate("window.__deleted.length") == 0, "first ✕ only asks")
    page.click(".hist-del >> nth=0"); page.wait_for_timeout(300)
    ok(page.evaluate("window.__deleted") == ["new1"], "second ✕ deletes that one flight (the newest, listed first)")
    ok(page.evaluate("CX") > 372 + 16, "globe stays visible beside the sidebar on the passes tab")
    page.click(".tab[data-view=fly]")
    ok(not page.is_hidden("#card-plan"), "back to fly")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_camera(b):
    print("camera maths")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    ok(page.evaluate("!statesAsked && STATES === null"), "state lines aren't fetched when the app opens")
    worst = page.evaluate("""(() => {
      let worst = 0, n = 0;
      for (let i = 0; i < 400; i++) {
        rotX = (Math.random() * 2 - 1) * 1.2; rotY = Math.random() * 20 - 10; setZoom(1 + Math.random() * 3);
        const lat = Math.random() * 140 - 70, lng = Math.random() * 360 - 180, P = ll2xyz(lat, lng);
        const r = Math.random() * 0.8 / zoom, ang = Math.random() * 6.283;
        const qx = r * Math.cos(ang), qy = r * Math.sin(ang);
        if (Math.abs(qx) > Math.hypot(P[0], P[2]) * 0.98) continue;   // unreachable without rolling the globe
        const sol = solveRotation(P, qx, qy);
        if (Math.abs(sol.rotX) >= 1.399) continue;        // pole limit reached: allowed to be off
        rotX = sol.rotX; rotY = sol.rotY;
        const p = project(...P);
        worst = Math.max(worst, Math.hypot(p.sx - (CX + qx * R), p.sy - (CY - qy * R)), p.vis ? 0 : 999); n++;
      }
      return [worst, n];
    })()""")
    ok(worst[0] < 0.01 and worst[1] > 150, f"solveRotation lands the point exactly ({worst[1]} random cases, worst {worst[0]:.5f}px)")
    worst = page.evaluate("""(() => {
      let worst = 0;
      for (let i = 0; i < 300; i++) {
        rotX = (Math.random() * 2 - 1) * 1.3; rotY = Math.random() * 20 - 10; setZoom(1 + Math.random() * 3);
        const sx = CX + (Math.random() * 2 - 1) * baseR * 0.7, sy = CY + (Math.random() * 2 - 1) * baseR * 0.7;
        const P = unproject(sx, sy); if (!P) continue;
        const p = project(...P); worst = Math.max(worst, Math.hypot(p.sx - sx, p.sy - sy));
      }
      return worst;
    })()""")
    ok(worst < 0.01, f"unproject is the exact inverse of project (worst {worst:.5f}px)")
    # land is land and sea is sea from every angle: shapes reaching round the planet must be
    # cut at the horizon properly, or big ones (russia, a merged eurasia) fill the sea instead
    page.wait_for_function("COAST !== null && LAKES !== null", timeout=10000)
    # state lines: faded in from their country's start zoom (not fetched at the normal zoom: checked at start-up above)
    fade = page.evaluate("[1, 1.8, 2.1, 2.4, 4].map(z => { setZoom(z); const a = statesAlpha(1.8); setZoom(1); return +a.toFixed(2); })")
    ok(fade == [0, 0, 0.5, 1, 1], f"state lines fade in over 0.6 of zoom from their country's start (1.8 → 2.4) {fade}")
    ok(page.evaluate("STATES_FROM.russia > STATES_FROM['united states of america']"), "russia's many small regions only show further zoomed in")
    page.evaluate("setZoom(2); drawGlobe(); setZoom(1)")
    page.wait_for_function("STATES !== null", timeout=10000)
    n = page.evaluate("STATES.reduce((n, s) => n + s.lines.length, 0)")
    ok(n > 300 and page.evaluate("STATES.length") == 7, f"zooming in loads the state lines (7 countries, {n} lines)")
    # two-letter codes for US and Indian states: big states first, never over a city
    codes = page.evaluate("""(() => {
      const at = (la, lo, z) => { const v = viewCentredOn(ll2xyz(la, lo), z); rotX = v.rotX; rotY = v.rotY; setZoom(z);
        globeKey = ''; drawGlobe(); return stateLabelsDrawn.map(l => l[0]); };
      const r = { us17: at(39, -97, 1.7), us30: at(39, -92, 3), ne4: at(41, -73, 4), in4: at(25, 82, 4), in3: at(21, 80, 3) };
      // nothing drawn within a city's dot or name
      r.clash = [];
      for (const [la, lo] of [[39,-92],[41,-73],[25,82],[19,75]]) {
        at(la, lo, 4); ctx.font = FONT_LABEL;
        for (const [code, x, y] of stateLabelsDrawn) for (const c of CITIES) {
          const p = projectLL(c.lat, c.lng); if (!p.vis) continue;
          if (x > p.sx - 6 && x < p.sx + 10 + ctx.measureText(c.n).width && y > p.sy - 12 && y < p.sy + 8) r.clash.push(code + '/' + c.n);
        }
      }
      rotX = 0.3; rotY = 0; setZoom(1); globeKey = '';
      return r;
    })()""")
    ok(not codes["us17"], f"no state codes before the lines show {codes['us17']}")
    ok(len(codes["us30"]) > 25 and "TX" in codes["us30"] and "DC" not in codes["us30"], f"zoomed in on the US, the states get codes ({len(codes['us30'])})")
    ok("RI" not in codes["ne4"] and "DC" not in codes["ne4"], f"tiny states never get one, even fully zoomed in {codes['ne4']}")
    ok({"UP", "MP", "BR"} <= set(codes["in4"]) and "DL" not in codes["in4"], f"indian states get codes too {codes['in4']}")
    ok("OD" in codes["in3"] + codes["in4"] and "OR" not in codes["in3"] + codes["in4"], "india's codes are the 2023 ones (odisha = OD)")
    ok(not codes["clash"], f"no state code sits on a city's dot or name {codes['clash']}")
    # each code sits inside its state, not on a border (andhra pradesh's once sat on telangana's)
    crowded = page.evaluate("""(() => {
      const segKm = (P, A, B) => {   // P to the chord A→B, in km (close enough at these sizes)
        const d = [B[0]-A[0], B[1]-A[1], B[2]-A[2]], w = [P[0]-A[0], P[1]-A[1], P[2]-A[2]];
        const t = Math.max(0, Math.min(1, (w[0]*d[0] + w[1]*d[1] + w[2]*d[2]) / (d[0]*d[0] + d[1]*d[1] + d[2]*d[2] || 1)));
        return Math.hypot(w[0] - t*d[0], w[1] - t*d[1], w[2] - t*d[2]) * 6371; };
      const lines = STATES.flatMap(s => s.lines), out = [];
      for (const c of STATE_LABELS) for (const st of c.list) {
        if (st.km < 150) continue;   // small states: never labelled until well zoomed in, and tight anyway
        let best = Infinity;
        for (const a of lines) for (let i = 0; i + 5 < a.length; i += 3)
          best = Math.min(best, segKm(st.p, [a[i], a[i+1], a[i+2]], [a[i+3], a[i+4], a[i+5]]));
        if (best < 20) out.push(`${st.code} ${best.toFixed(0)} km`);
      }
      return out;
    })()""")
    ok(not crowded, f"every state's code sits inside it, at least 20 km from a state line {crowded}")
    ok(page.evaluate("LAKES.length") >= 16, f"the big lakes load ({page.evaluate('LAKES.length')} shapes)")
    # every city stays on dry land beside the lakes: not inside one, and its dot (about 6 km
    # across fully zoomed in) clear of the shore. Moving a city a few km inland is the fix.
    near = page.evaluate("""(async () => {
      const lakes = await (await fetch('geo/lakes.json')).json(), out = [];
      for (const c of CITIES) for (const l of lakes) for (const p of l.p) {
        const r = p[0], n = r.length / 2, k = Math.cos(c.lat * Math.PI / 180);
        let inside = false, best = Infinity;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, x1 = r[2*i], y1 = r[2*i+1], x2 = r[2*j], y2 = r[2*j+1];
          if ((y1 > c.lat) !== (y2 > c.lat) && c.lng < (x2 - x1) * (c.lat - y1) / (y2 - y1) + x1) inside = !inside;
          const ax = (x1 - c.lng) * k, ay = y1 - c.lat, dx = (x2 - x1) * k, dy = y2 - y1;
          const t = Math.max(0, Math.min(1, -(ax*dx + ay*dy) / (dx*dx + dy*dy || 1)));
          best = Math.min(best, Math.hypot(ax + t*dx, ay + t*dy) * 111.2);
        }
        if (inside || best < 6) out.push(`${c.n} ${inside ? 'is in' : best.toFixed(1) + ' km from'} ${l.n}`);
      }
      return out;
    })()""")
    ok(not near, f"no city is in a lake or within 6 km of its shore {near}")
    bad = page.evaluate("""(() => {
      const land = [[62,95],[60,60],[65,130],[60,-105],[23,10],[-80,0],[-80,120],[48,68],[-35,-65],[35,105],[55.7,37.6],[47,100],[5,22],[-25,134],[40,-100],[-10,-55],[75,-40]];
      const sea = [[0,-150],[-30,-15],[-30,80],[30,-40],[20,160],
        [47.4,-86.6],[42.8,-87.0],[-0.9,32.9],[66.0,-120.3],[60.8,31.6],[44.6,-82.4]];   // the last six: the middles (≥39 km from shore) of lake superior, michigan, victoria, great bear, ladoga, huron
      const bad = [];
      const pix = (lat, lng) => { const p = projectLL(lat, lng);
        if (!p.vis || Math.hypot(p.sx - CX, p.sy - CY) > 0.75 * baseR) return null;   // the rim is shaded dark
        return ctx.getImageData(Math.round(p.sx * DPR), Math.round(p.sy * DPR), 1, 1).data; };
      for (let i = 0; i < 600; i++) {
        rotY = Math.random() * 6.283; rotX = (Math.random() * 2 - 1) * 1.4; setZoom(1 + Math.random() * Math.random() * 3);
        ctx.clearRect(0, 0, W, H); drawGlobe();
        for (const [la, lo] of land) { const d = pix(la, lo); if (d && !(d[1] > d[2])) bad.push(['land', la, lo, rotX, rotY, zoom]); }
        for (const [la, lo] of sea) { const d = pix(la, lo); if (d && !(d[2] > d[1])) bad.push(['sea', la, lo, rotX, rotY, zoom]); }
      }
      rotX = 0.3; rotY = 0; setZoom(1);
      return bad;
    })()""")
    ok(not bad, f"land and sea look right from 600 random views ({len(bad)} wrong: {bad[:3]})")
    # state lines stay on land: zoomed in over the big countries, every pixel they change
    # must be inside the land shape or within 1.5px of its edge (the clip's anti-aliasing:
    # at a sharp cape, a pixel just off the tip is partly covered)
    res = page.evaluate("""(() => {
      const centres = [[39,-97],[22,79],[56,45],[60,100],[35,105],[-10,-52],[56,-100],[-27,134],[45,-80],[0,32]];
      const probe = document.createElement('canvas').getContext('2d'); probe.lineWidth = 3;
      let changed = 0, leaks = [];
      for (let i = 0; i < 40; i++) {
        const [la, lo] = centres[i % centres.length];
        const v = viewCentredOn(ll2xyz(la + (Math.random() - 0.5) * 10, lo + (Math.random() - 0.5) * 16), 2.4 + Math.random() * 1.6);
        rotX = v.rotX; rotY = v.rotY; setZoom(v.zoom);
        ctx.clearRect(0, 0, W, H); drawGlobe();
        const a = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const keep = STATES; STATES = null; globeKey = '';   // the same view without state lines
        ctx.clearRect(0, 0, W, H); drawGlobe();
        const b = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        STATES = keep; globeKey = '';
        const land = landPaths(COAST); landPaths(LAKES, land);
        const onLand = (x, y) => probe.isPointInPath(land.fill, x, y, 'evenodd') || probe.isPointInStroke(land.fill, x, y);
        for (let py = 0; py < canvas.height; py++) for (let px = 0; px < canvas.width; px++) {
          const k = (py * canvas.width + px) * 4;
          if (Math.abs(a[k] - b[k]) + Math.abs(a[k+1] - b[k+1]) + Math.abs(a[k+2] - b[k+2]) < 3) continue;
          changed++;
          const x = (px + 0.5) / DPR, y = (py + 0.5) / DPR;
          if (!onLand(x, y))
            leaks.length < 5 && leaks.push([Math.round(x), Math.round(y), la, lo]);
        }
      }
      rotX = 0.3; rotY = 0; setZoom(1); globeKey = '';
      return [changed, leaks];
    })()""")
    ok(res[0] > 1000 and not res[1], f"state lines are drawn ({res[0]} pixels over 40 zoomed views) and never over sea or lakes {res[1]}")

    print("mac: grabbing, zooming to the cursor, facing routes")
    page.evaluate("rotX = 0.3; rotY = 0; setZoom(1); cam.tZoom = 1; cam.auto = null")
    page.wait_for_timeout(100)
    sx, sy = page.evaluate("[CX + 60, CY - 40]")
    P = page.evaluate(f"unproject({sx}, {sy})")
    page.mouse.move(sx, sy); page.mouse.down()
    for i in range(1, 21): page.mouse.move(sx + i * 9, sy + i * 4)
    off = page.evaluate(f"(() => {{ const p = project(...{P}); return Math.hypot(p.sx - {sx + 180}, p.sy - {sy + 80}); }})()")
    page.mouse.up()
    ok(off < 1.5, f"the grabbed point stays under the cursor while dragging (off by {off:.2f}px)")
    page.evaluate("cam.vx = cam.vy = 0")
    ax, ay = page.evaluate("[CX - 120, CY + 90]")
    A = page.evaluate(f"unproject({ax}, {ay})")
    page.mouse.move(ax, ay)
    for _ in range(6): page.mouse.wheel(0, -120); page.wait_for_timeout(16)
    page.wait_for_timeout(1500)
    off = page.evaluate(f"(() => {{ const p = project(...{A}); return Math.hypot(p.sx - {ax}, p.sy - {ay}); }})()")
    ok(page.evaluate("zoom") > 2 and off < 1.5, f"zoom glides in towards the cursor, the point under it stays put (zoom {page.evaluate('zoom'):.2f}, off by {off:.2f}px)")
    steps = page.evaluate("""(async () => {
      cam.tZoom = 1; cam.anchor = null; const zs = [];
      for (let i = 0; i < 20; i++) { await new Promise(r => requestAnimationFrame(r)); zs.push(zoom); }
      return zs; })()""")
    moving = sum(1 for i in range(len(steps) - 1) if abs(steps[i+1] - steps[i]) > 1e-3)
    ok(moving >= 6 and steps[-1] < steps[0], f"zoom glides over many frames, not one jump ({moving} frames of movement)")

    for frm, to in [("london", "paris"), ("london", "tokyo"), ("sydney", "los angeles"), ("anchorage", "cape town")]:
        page.evaluate("stopFlight(); sel.from = sel.to = null; cam.auto = null")
        page.fill("#inp-from", frm); page.fill("#inp-to", to)
        page.wait_for_timeout(3500)
        res = page.evaluate(f"""(() => {{
          const a = ll2xyz(findCity('{frm}').lat, findCity('{frm}').lng), b = ll2xyz(findCity('{to}').lat, findCity('{to}').lng);
          const th = Math.acos(a[0]*b[0] + a[1]*b[1] + a[2]*b[2]);
          const m = project(...slerp(a, b, 0.5)), pa = project(...a), pb = project(...b);
          return {{ th, off: Math.hypot(m.sx - CX, m.sy - CY), ends: pa.vis && pb.vis, zoom, settled: !cam.auto }};
        }})()""")
        if res["th"] < 2.0:
            ok(res["settled"] and res["off"] < 2 and res["ends"], f"{frm} → {to}: route centred (off {res['off']:.1f}px), both ends visible, zoom {res['zoom']:.2f}")
        else:
            ok(res["settled"], f"{frm} → {to}: too long for one side; centred on the plane's position instead")
    page.evaluate("stopFlight(); sel.from = sel.to = null")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "paris")
    fly_click(page); page.wait_for_timeout(2500)
    page.evaluate("rotY += 1.2; cam.lastInteract = performance.now() - 13000")
    page.wait_for_timeout(3500)
    off = page.evaluate("(() => { const a = ll2xyz(findCity('london').lat, findCity('london').lng), b = ll2xyz(findCity('paris').lat, findCity('paris').lng); const m = project(...slerp(a, b, 0.5)); return Math.hypot(m.sx - CX, m.sy - CY); })()")
    ok(off < 3, f"in flight, left alone for 12 s, the globe drifts back to the route (off {off:.1f}px)")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_flight_and_pause(b):
    print("flight profile and pause")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1200)
    page.evaluate("localStorage.clear()")
    table = page.evaluate("""(() => [['london','paris'],['london','new york'],['new york','london'],['london','tokyo'],['london','sydney'],['dubai','singapore'],['los angeles','tokyo'],['jaffna','singapore']].map(([a, b]) => {
      const km = routeKm(findCity(a), findCity(b)), p = buildProfile(km);
      const peak = Math.max(...p.segs.map(g => g.v1));
      // sample: distance only ever increases, speed never jumps, ends at exactly 100%
      let last = -1, lastV = 0, mono = true, smooth = true;
      for (let i = 0; i <= 2000; i++) { const s = profileAt(p, p.totalMs * i / 2000); if (s.frac < last - 1e-12) mono = false;
        last = s.frac; }
      p.segs.forEach((g, i) => { if (i && Math.abs(g.v0 - p.segs[i-1].v1) > 1e-6) smooth = false; });
      return { route: a + ' → ' + b, km: Math.round(km), old: km / 900 * 60, now: p.totalMs / 60000, peak, mono, smooth, end: profileAt(p, p.totalMs).frac, startF: profileAt(p, 0).frac };
    }))()""")
    print("    route                     km     old (km/900)   new (airborne)   top speed")
    for r in table:
        o, n = round(r['old']), round(r['now'])
        print(f"    {r['route']:<24}{r['km']:>6}   {o//60:>5}h {o%60:02}m       {n//60:>5}h {n%60:02}m       {r['peak']:.0f} km/h")
    ok(all(r["mono"] and r["smooth"] and abs(r["end"] - 1) < 1e-9 and r["startF"] == 0 for r in table), "profiles: start at 0%, end at exactly 100%, never go backwards, no speed jumps")
    short = table[0]; ok(short["peak"] < 850 and short["now"] > short["old"], f"london → paris is too short to reach cruise (tops out at {short['peak']:.0f} km/h)")
    ok(all(abs(r["peak"] - 850) < 1 for r in table[1:]), "longer routes reach 850 km/h cruise")

    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(500)
    ok(page.evaluate("flight.model") == 2, "new flights use the realistic profile")
    ok("preparing for takeoff" in page.inner_text("#pill") or "preparing" in page.evaluate("pillTarget"), "on the runway: 'preparing for takeoff'")
    ok(page.inner_text("#fl-phase") == "on the runway", "phase readout: on the runway")
    page.evaluate("flight.virtMs = 10 * 60000; flight.lastT = Date.now(); tick()"); page.wait_for_timeout(400)
    ok(page.evaluate("pillTarget").startswith("wheels up") and "climbing" in page.inner_text("#fl-phase"), "climbing: 'wheels up', " + page.inner_text("#fl-phase"))
    page.evaluate("flight.virtMs = flight.totalMs * 0.6; flight.lastT = Date.now(); tick()"); page.wait_for_timeout(400)
    ok(page.inner_text("#fl-phase") == "cruising at 850 km/h" and page.evaluate("pillTarget").startswith("past halfway"), "cruising past halfway: 'past halfway', cruising at 850 km/h")
    tf, df = page.evaluate("(() => { const v = flight.virtMs; flight.virtMs = flight.totalMs * 0.03; const r = [flightProgress(Date.now()), flightState(Date.now()).frac]; flight.virtMs = v; return r; })()")
    ok(df < tf, f"early on, the climbing plane is behind the clock (time {tf:.3f}, distance {df:.3f})")
    page.evaluate("flight.virtMs = flight.totalMs - 15 * 60000; flight.lastT = Date.now(); tick()"); page.wait_for_timeout(400)
    ok(page.evaluate("pillTarget").startswith("starting our descent") and "descending" in page.inner_text("#fl-phase"), "descent: 'starting our descent', " + page.inner_text("#fl-phase"))

    print("pause")
    page.evaluate("flight.virtMs = flight.totalMs * 0.3; flight.lastT = Date.now(); pomo = null; tick()")
    page.click("#btn-pause"); page.wait_for_timeout(300)
    v1 = page.evaluate("flightVirt(Date.now())"); page.wait_for_timeout(1200); v2 = page.evaluate("flightVirt(Date.now())")
    ok(v1 == v2 and page.evaluate("flight.paused"), "paused: the flight clock stands still")
    ok(page.inner_text("#btn-pause") == "resume" and page.evaluate("document.body.classList.contains('paused')"), "button says resume; page shows paused")
    ok(page.evaluate("pillTarget").startswith("paused") and page.inner_text("#fl-phase") == "holding position", "message: 'paused. take your time'")
    page.reload(); page.wait_for_timeout(1200)
    ok(page.evaluate("flight && flight.paused") and abs(page.evaluate("flightVirt(Date.now())") - v1) < 1, "refresh: still paused at the same point")
    page.evaluate("flight.pausedAt -= 10 * 60000; flight.startT -= 40 * 60000; persistFlight()")   # 40 min flight, 10 of them paused
    page.click("#btn-pause")
    ok(not page.evaluate("flight.paused") and abs(page.evaluate("flight.pausedMs") - 10 * 60000) < 5000, "resume: carries on, 10 paused minutes recorded")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    saved = page.evaluate("window.__saved[window.__saved.length - 1]")
    active = page.evaluate("flight.activeMs")
    ok(saved["realMin"] == round(active / 60000) and 29 <= saved["realMin"] <= 31, f"real time leaves out the pause (40 min flight, 10 paused: realMin {saved['realMin']})")
    ok(saved["dur"] and saved["flightMin"] == round(page.evaluate("flight.totalMs") / 60000), f"saved with the profile's duration ({saved['dur']})")

    print("pause with pomodoro")
    page.click("#btn-new"); page.check("#chk-pomo", force=True); page.fill("#pomo-focus", "25"); page.fill("#pomo-break", "5")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(300)
    page.evaluate("pomo.start = Date.now() - 27 * 60000; tick()")
    ok(page.evaluate("pomo.onBreak"), "on a pomodoro break")
    page.click("#btn-pause"); page.wait_for_timeout(300)
    ok(page.inner_text("#pomo-phase") == "paused", "pomodoro ring shows paused")
    page.click("#btn-pause"); page.wait_for_timeout(300)
    ok(not page.evaluate("pomo.onBreak") and page.evaluate("Date.now() - pomo.start") < 2000, "resume starts a fresh focus period")
    page.evaluate("stopFlight()"); page.uncheck("#chk-pomo", force=True)

    print("old in-progress flight keeps its timing")
    page.evaluate("""localStorage.setItem('activeFlight', JSON.stringify({v:1, id:'old1', from:'london', to:'paris', startT:Date.now()-60000, virtMs:0, lastT:Date.now()-60000, speed:1, sped:false, pomoStart:null}))""")
    page.reload(); page.wait_for_timeout(1000)
    ok(page.evaluate("flight.model") == 1 and abs(page.evaluate("flight.totalMs") - page.evaluate("flight.km / 900 * 3600000")) < 1, "a flight from before this update keeps km/900 timing")
    ok(not errs, "no console errors: " + str(errs))
    page.evaluate("stopFlight()")
    ctx.close()

def test_offline_db(b):
    print("real db.js with no connection (nothing can reach the live database)")
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    ctx.route("**/firestore.googleapis.com/**", lambda r: r.abort())   # every server request fails
    page = ctx.new_page(); errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(BASE); page.wait_for_timeout(2500)
    page.evaluate("""DB.addFlight({id:'offline1', seq:1, from:'almaty', to:'dakar', km:1, dur:'1m', realDur:null, date:'01/01/2020'})""")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(5500)
    sel = ".hist-del[aria-label='delete almaty to dakar']"
    ok(page.locator(sel).count() == 1, "offline: the list still loads (from this device's copy)")
    page.locator(sel).click(); page.wait_for_timeout(200); page.locator(sel).click()
    page.wait_for_timeout(8000)
    ok(page.locator(sel).count() == 0, "offline: deleting removes the flight instead of freezing")
    ok(not errs, "no page errors: " + str(errs))
    ctx.close()

def test_modules(b):
    print("modules")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1200)
    page.evaluate("localStorage.clear()")
    ok(page.inner_text("#module-value") == "choose a module", "module row starts empty")
    page.click("#btn-module"); page.wait_for_timeout(500)
    ok(page.is_visible("#module-menu"), "the module picker opens")
    mt, pb = page.evaluate("[document.getElementById('module-menu').getBoundingClientRect().top, document.getElementById('panel').getBoundingClientRect().bottom]")
    ok(mt > pb, f"it opens below the sidebar ({mt:.0f} > {pb:.0f})")
    count = page.locator(".module-item:not(.none)").count()
    ok(count == 35, f"all 34 of her modules plus 1 she added are listed ({count})")
    page.fill("#module-search", "exam")
    ok([x.strip() for x in page.locator(".module-item").all_inner_texts()] == ["akt", "osce"], "exam prep group: akt, osce")
    page.fill("#module-search", "")
    ok(page.locator(".module-group", has_text="your modules").count() == 1, "her own modules have their own group")
    scrolls = page.evaluate("(() => { const l = document.getElementById('module-list'); return l.scrollHeight > l.clientHeight; })()")
    ok(scrolls, "the list scrolls")
    page.fill("#module-search", "cardio")
    ok(page.locator(".module-item").count() == 1 and page.inner_text(".module-item") == "cardiology", "search narrows to cardiology")
    page.fill("#module-search", "year 6")
    ok(page.locator(".module-item").count() == 2, "searching a group name shows that group")
    page.fill("#module-search", "cardio"); page.keyboard.press("Enter")
    ok(page.is_hidden("#module-menu") and page.inner_text("#module-value") == "cardiology", "enter picks it and closes the picker")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "paris"); page.click("#btn-fly"); page.wait_for_timeout(300)
    ok(page.is_hidden("#confirm") and page.evaluate("flight.module") == "cardiology", "with a module chosen: no warning, flight takes off")
    ok(page.inner_text("#fl-module") == "cardiology", "flight card shows the module")
    page.reload(); page.wait_for_timeout(1000)
    ok(page.evaluate("flight.module") == "cardiology", "module survives a refresh mid-flight")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    ok(page.evaluate("window.__saved[window.__saved.length-1].module") == "cardiology", "saved with module: cardiology")
    ok("of cardiology" in page.inner_text("#ld-sub"), "landed card: " + page.inner_text("#ld-sub"))

    print("modules: flying without one")
    page.click("#btn-new"); page.wait_for_timeout(200)
    page.evaluate("chooseModule(null)")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "rome"); page.click("#btn-fly"); page.wait_for_timeout(300)
    ok(page.is_visible("#confirm") and page.evaluate("uiState()") == "plan", "warning appears and nothing takes off yet")
    ok("no module selected" in page.inner_text("#confirm"), "warning says: no module selected")
    page.click("#confirm-no"); page.wait_for_timeout(400)
    ok(page.is_hidden("#confirm") and page.is_visible("#module-menu"), "no: goes straight to the module picker")
    page.click(".module-item >> text=ethics and law"); page.wait_for_timeout(400)
    ok(page.evaluate("uiState()") == "flying" and page.evaluate("flight.module") == "ethics and law", "picking a module there takes off straight away")
    page.evaluate("stopFlight()")
    page.evaluate("chooseModule(null)")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "rome"); page.click("#btn-fly"); page.wait_for_timeout(300)
    page.keyboard.press("Escape")
    ok(page.is_hidden("#confirm") and page.is_visible("#module-menu") and page.evaluate("uiState()") == "plan", "escape counts as no")
    page.keyboard.press("Escape")
    page.click("#btn-fly"); page.wait_for_timeout(300); page.click("#confirm-yes"); page.wait_for_timeout(300)
    ok(page.evaluate("uiState()") == "flying" and page.evaluate("flight.module") is None, "yes: flies with no module")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    last = page.evaluate("window.__saved[window.__saved.length-1]")
    ok(last.get("module") is None, "saved with no module (uncategorised)")

    print("modules: adding one")
    page.click("#btn-new"); page.click("#btn-module"); page.wait_for_timeout(300)
    page.fill("#module-new", "  Pharmacology   Revision "); page.click("#module-add button")
    page.wait_for_timeout(400)
    ok(page.evaluate("window.__added") == ["pharmacology revision"], "added as 'pharmacology revision' (tidied, lowercase)")
    ok(page.inner_text("#module-value") == "pharmacology revision" and page.is_hidden("#module-menu"), "and chosen")
    page.click("#btn-module"); page.fill("#module-new", "a/b"); page.click("#module-add button")
    ok("/" in page.inner_text("#module-msg") and page.is_visible("#module-menu"), "a name with / is refused with a message")
    page.mouse.click(1200, 450); page.wait_for_timeout(200)
    ok(page.is_hidden("#module-menu"), "clicking elsewhere closes the picker")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_modules_iphone(b):
    print("iphone: module picker")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1000)
    page.tap("#btn-module"); page.wait_for_timeout(400)
    mb, pt = page.evaluate("[document.getElementById('module-menu').getBoundingClientRect().bottom, document.getElementById('panel').getBoundingClientRect().top]")
    ok(mb <= pt, f"opens above the bottom panel ({mb:.0f} <= {pt:.0f})")
    ok(page.evaluate("document.activeElement.id") != "module-search", "doesn't pop the keyboard up on a touch screen")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_recentre(b):
    print("recentre")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1200)
    page.evaluate("localStorage.clear(); chooseModule('cardiology')")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(3500)
    ok(page.is_hidden("#btn-recentre"), "hidden while the route is framed")
    page.mouse.move(1000, 450); page.mouse.down()
    for i in range(1, 15): page.mouse.move(1000 + i * 20, 450 + i * 8)
    page.mouse.up(); page.wait_for_timeout(300)
    page.mouse.wheel(0, -400); page.wait_for_timeout(600)
    ok(page.is_visible("#btn-recentre"), "appears after dragging and zooming away")
    bx = page.evaluate("(() => { const r = document.getElementById('btn-recentre').getBoundingClientRect(); return [r.left, r.bottom]; })()")
    ok(bx[0] < 60 and bx[1] > 900 - 60, f"sits bottom left ({bx[0]:.0f}, {bx[1]:.0f})")
    page.click("#btn-recentre"); page.wait_for_timeout(3500)
    off = page.evaluate("(() => { const a = ll2xyz(findCity('london').lat, findCity('london').lng), b = ll2xyz(findCity('tokyo').lat, findCity('tokyo').lng); const m = project(...slerp(a, b, 0.5)); return Math.hypot(m.sx - CX, m.sy - CY); })()")
    ok(off < 2 and page.evaluate("Math.abs(zoom - 1.06) < 0.02"), f"glides back to the takeoff framing (off {off:.1f}px, zoom {page.evaluate('zoom'):.2f})")
    ok(page.is_hidden("#btn-recentre"), "and hides again")
    page.mouse.move(1000, 450); page.mouse.down(); page.mouse.move(1150, 500, steps=8); page.mouse.up()
    page.evaluate("cam.vx = cam.vy = 0; cam.lastInteract = performance.now() - 13000"); page.wait_for_timeout(3500)
    ok(page.is_hidden("#btn-recentre"), "also hides when the globe drifts back on its own after 12 s")
    page.evaluate("stopFlight(); sel.from = sel.to = null; updatePlan()")
    page.mouse.move(1000, 450); page.mouse.down(); page.mouse.move(1150, 500, steps=8); page.mouse.up()
    ok(page.is_hidden("#btn-recentre"), "no route chosen: no button")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_recentre_iphone(b):
    print("iphone: recentre")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1000)
    page.evaluate("localStorage.clear(); chooseModule('akt')")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(1000)
    page.evaluate("interacted()"); page.wait_for_timeout(200)
    bb, pt = page.evaluate("[document.getElementById('btn-recentre').getBoundingClientRect().bottom, document.getElementById('panel').getBoundingClientRect().top]")
    ok(page.is_visible("#btn-recentre") and bb <= pt, f"sits just above the bottom panel ({bb:.0f} <= {pt:.0f})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_passes(b):
    print("boarding passes: data")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    page.evaluate("localStorage.clear()")
    codes = page.evaluate("CITIES.map(c => c.a)")
    ok(len(codes) == 179 and all(isinstance(c, str) and len(c) == 3 and c.isupper() for c in codes) and len(set(codes)) == 179,
       "all 179 cities have their own 3-letter airport code")
    # every city has another within a 1h30 flight, except the island stepping-stones out in open ocean
    islands = ['honolulu', 'suva', 'papeete', 'nouméa', 'port vila', 'malé', 'port louis', 'victoria', 'praia',
               'ponta delgada', 'longyearbyen', 'easter island']
    stuck = page.evaluate("""islands => CITIES.filter(c => !islands.includes(c.n) &&
        !CITIES.some(o => o !== c && routeMs(routeKm(c, o)) <= 90 * 60000)).map(c => c.n)""", islands)
    ok(stuck == [], "every mainland city has a 1h30 flight somewhere: stuck = " + str(stuck))
    ok(page.evaluate("routeMs(routeKm(findCity('krasnoyarsk'), findCity('irkutsk'))) / 60000") < 90, "krasnoyarsk is no longer stuck (irkutsk under 1h30)")
    ok(page.evaluate("[findCity('london').a, findCity('tokyo').a, findCity('jaffna').a].join()") == "LHR,HND,JAF", "london LHR, tokyo HND, jaffna JAF")
    sg = page.evaluate("[seatGate('abc123'), seatGate('abc123'), seatGate('zzz999')]")
    ok(sg[0] == sg[1] and sg[0] != sg[2], f"seat and gate never change for a flight ({sg[0]['seat']}, gate {sg[0]['gate']})")
    ok(all(re.fullmatch(r"([1-9]|[1-3][0-9])[A-F]", x["seat"]) and re.fullmatch(r"[A-G]([1-9]|[1-3][0-9]|40)", x["gate"]) for x in sg), "seat like 14C, gate like B23")

    print("boarding passes: takeoff")
    page.evaluate("chooseModule('cardiology')")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(700)
    ok(page.locator("#pass-dock .pass.live").count() == 1 and page.is_visible("#pass-dock"), "pressing fly brings in a boarding pass")
    ok(page.evaluate("document.querySelector('#pass-dock .pass').classList.contains('printing')"), "it starts out filling itself in")
    dt, pb = page.evaluate("[document.getElementById('pass-dock').getBoundingClientRect().top, document.getElementById('panel').getBoundingClientRect().bottom]")
    ok(dt > pb, f"just below the sidebar ({dt:.0f} > {pb:.0f})")
    page.screenshot(path="/tmp/pass-1-printing.png")
    page.wait_for_timeout(2600); page.screenshot(path="/tmp/pass-2-filled.png")
    page.wait_for_timeout(5000)
    live = "#pass-dock .pass"
    ok(page.evaluate(f"document.querySelector('{live}').classList.contains('torn')") and page.locator(f"{live} .pass-stub").count() == 0,
       "after takeoff the stub has torn off and gone")
    ok(page.locator(f"{live} .pass-code").all_inner_texts() == ["LHR", "HND"], "pass reads LHR → HND")
    ok("cardiology" in page.inner_text(live) and page.inner_text(f"{live} .pass-status") == "in flight", "module shown; status 'in flight'")
    ok(page.is_visible(live), "the pass stays docked during the flight")
    page.evaluate("flight.virtMs = flight.totalMs * 0.5; flight.lastT = Date.now()"); page.wait_for_timeout(300)
    pl = page.evaluate("parseFloat(getComputedStyle(document.querySelector('#pass-dock .pass')).getPropertyValue('--p'))")
    ok(0.4 < pl < 0.6, f"the little plane on the pass follows the flight ({pl:.2f})")
    page.screenshot(path="/tmp/pass-3-docked.png")
    page.click("#btn-pause"); page.wait_for_timeout(200)
    ok(page.inner_text(f"{live} .pass-status") == "holding", "paused: status 'holding'")
    page.click("#btn-pause")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(300)
    ok(page.is_hidden("#pass-dock"), "the docked pass hides on other tabs")
    page.click(".tab[data-view=fly]"); page.wait_for_timeout(200)
    ok(page.is_visible("#pass-dock"), "and comes back on the fly tab")
    page.reload(); page.wait_for_timeout(1200)
    ok(page.evaluate("document.querySelector('#pass-dock .pass')?.classList.contains('torn')") and
       not page.evaluate("document.querySelector('#pass-dock .pass').classList.contains('printing')"), "refresh mid-flight: pass is just there, no replay")

    print("boarding passes: landing")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(500)
    ok(page.locator("#pass-dock .pass-stamp").count() == 1 and page.inner_text("#pass-dock .pass-status") == "landed", "landing: 'landed' stamp")
    page.screenshot(path="/tmp/pass-4-landed.png")
    page.wait_for_timeout(2800)
    ok(page.locator("#pass-dock .pass").count() == 0 and page.is_hidden("#pass-dock"), "then it flies off into the passes tab")
    nb = page.inner_text("#ld-badge") if page.is_visible("#ld-badge") else ""
    ok("the amazon" in nb and "long haul" in nb, "the landed card shows badges this flight earned: " + nb.replace("\n", " "))
    page.click("#ld-badge .badge-link:has-text('long haul')"); page.wait_for_timeout(900)
    ok(page.is_visible("#view-stats") and page.locator(".badge.flash[data-badge='long']").count() == 1, "tapping a new badge opens it in stats, glowing")
    bt, pt, pb = page.evaluate("[document.querySelector(\".badge[data-badge='long']\").getBoundingClientRect().top, ...(r => [r.top, r.bottom])(document.querySelector('.panel-body').getBoundingClientRect())]")
    ok(pt <= bt <= pb, f"and scrolled into view ({bt:.0f} within {pt:.0f}–{pb:.0f})")
    page.click(".tab[data-view=fly]"); page.wait_for_timeout(200)
    ok(page.evaluate("window.__saved.length") == 1, "and the flight is saved")

    print("boarding passes: stopping")
    page.click("#btn-new"); page.fill("#inp-from", "paris"); page.fill("#inp-to", "rome"); fly_click(page); page.wait_for_timeout(500)
    page.click("#btn-stop"); page.click("#btn-stop"); page.wait_for_timeout(700)
    ok(page.locator("#pass-dock .pass").count() == 0, "a stopped flight leaves no pass")
    ok(page.evaluate("window.__saved.length") == 1, "and nothing is saved")

    print("passes tab")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(700)
    n = page.evaluate("lastHistory.length")
    ok(page.locator("#hist-list .pass").count() == n, f"every flight is a boarding pass ({n})")
    first = "#hist-list .pass >> nth=0"
    ok(page.locator(first).locator(".pass-status").inner_text() == "landed", "newest first, marked landed")
    newp = page.locator("#hist-list .pass[data-id='new1']")
    ok(newp.locator(".pass-code").all_inner_texts() == ["LHR", "CDG"] and "cardiology" in newp.inner_text(), "a new flight's pass: LHR → CDG, cardiology")
    ok("14 november 2026" in newp.inner_text() and "departs" in newp.inner_text() and "arrives" in newp.inner_text(), "with its date and departure/arrival times")
    oldp = page.locator("#hist-list .pass[data-id='a1']")
    ok("uncategorised" in oldp.inner_text() and "before modules" not in oldp.inner_text() and "departs" not in oldp.inner_text() and "2 november 2026" in oldp.inner_text(), "a flight with no module or times: 'uncategorised', no times")
    total = page.evaluate("lastHistory.reduce((s, f) => s + (Number(f.km) || 0), 0)")
    ok(page.inner_text("#hist-total") == f"{total:,} km", f"total: {page.inner_text('#hist-total')}")
    page.click("[data-unit='mi']")
    mi = f"{round(total * 0.621371):,} mi"
    ok(page.inner_text("#hist-total") == mi and " mi" in newp.locator(".pass-field.dist dd").inner_text(), f"toggle to miles: {mi}, passes too")
    page.reload(); page.wait_for_timeout(800); page.click(".tab[data-view=passes]"); page.wait_for_timeout(600)
    ok(page.inner_text("#hist-total") == mi, "miles remembered after a refresh")
    page.click("[data-unit='km']")
    page.click("#hist-list .pass[data-id='new1']"); page.wait_for_timeout(3500)
    off = page.evaluate("(() => { const a = ll2xyz(findCity('london').lat, findCity('london').lng), b = ll2xyz(findCity('paris').lat, findCity('paris').lng); const m = project(...slerp(a, b, 0.5)); return Math.hypot(m.sx - CX, m.sy - CY); })()")
    ok(page.evaluate("viewRoute && viewRoute.id") == "new1" and off < 2, f"tapping a pass shows its route on the globe (centred, off {off:.1f}px)")
    ok("selected" in page.get_attribute("#hist-list .pass[data-id='new1']", "class"), "and highlights the pass")
    page.screenshot(path="/tmp/pass-5-list.png")
    page.click("#hist-list .pass[data-id='new1']")
    ok(page.evaluate("viewRoute") is None, "tapping it again lets go")
    page.click("#hist-list .pass[data-id='new1'] .hist-del")
    ok(page.evaluate("viewRoute") is None and page.evaluate("window.__deleted.length") == 0, "the ✕ doesn't select the pass, and only asks")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_passes_filters(b):
    print("passes tab: filters")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    # newest first, like the real db.js
    page.add_init_script("""window.__extra = [
      {id:'k1', seq:64, from:'cairo', to:'nairobi', km:3500, dur:'4h 00m', realDur:null, date:'05/01/2024', module:'zz ethics', pilot:'kathiir'},
      {id:'x4', seq:63, from:'paris', to:'rome', km:1106, dur:'1h 14m', realDur:null, date:'05/02/2027'},
      {id:'x3', seq:62, from:'tokyo', to:'paris', km:9700, dur:'11h 00m', realDur:null, date:'01/01/2026', module:'zz akt', startedAt:'2025-12-31T12:00:00Z', endedAt:'2026-01-01T01:00:00Z'},
      {id:'x2', seq:61, from:'tokyo', to:'seoul', km:1160, dur:'1h 30m', realDur:null, date:'04/08/2025', module:'zz osce'},
      {id:'x1', seq:60, from:'london', to:'tokyo', km:9560, dur:'10h 37m', realDur:null, date:'03/08/2025', module:'zz osce'}];""")
    page.goto(BASE); page.wait_for_timeout(1200)
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(700)
    ids = lambda: page.evaluate("[...document.querySelectorAll('#hist-list .pass')].map(p => p.dataset.id)")
    opts = lambda s: page.locator(f"#hist-{s} option").all_inner_texts()
    pick = lambda s, label: page.select_option(f"#hist-{s}", label=label)
    everything, n = ids(), page.evaluate("lastHistory.length")
    total = page.inner_text("#hist-total")
    ok(len(everything) == n and page.inner_text("#hist-count") == f"{n} flights" and page.is_hidden("#hist-clear"), f"opens on every pass ({n}), nothing to clear")
    ok(opts("year") == ["all time", "2027", "2026", "2025"], "years flown, newest first, none of the other pilot's")
    ok(opts("module") == ["all modules", "cardiology", "zz akt", "zz osce", "uncategorised"], "modules flown, then uncategorised, none of the other pilot's")
    pick("module", "zz osce")
    ok(ids() == ["x2", "x1"], "module: only its passes, newest first")
    ok(page.inner_text("#hist-count") == f"2 of {n} flights" and page.inner_text("#hist-total") == "10,720 km", "the count and total follow")
    page.click("[data-unit='mi']")
    ok(page.inner_text("#hist-total") == "6,661 mi", "in miles too")
    page.click("[data-unit='km']")
    page.click("#hist-clear")
    ok(ids() == everything and page.inner_text("#hist-total") == total and page.is_hidden("#hist-clear"), "clear brings everything back")
    pick("year", "2025")
    ok(ids() == ["x3", "x2", "x1"], "year goes by the date printed on the pass (took off 31 december, landed 1 january)")
    page.click("#hist-list .pass[data-id='x1']")
    ok(page.evaluate("viewRoute.id") == "x1", "tapping a filtered pass still shows its route")
    pick("module", "zz akt")
    ok(ids() == ["x3"], "year and module together")
    ok(page.evaluate("viewRoute") is None, "a route whose pass is filtered out goes from the globe")
    pick("year", "2027")
    ok(ids() == [] and "no passes match" in page.inner_text("#hist-list") and page.is_visible("#hist-clear"), "no match says so, with clear at hand")
    pick("module", "uncategorised")
    ok(ids() == ["x4"], "uncategorised: only flights without a module")
    page.click(".tab[data-view=fly]"); page.click(".tab[data-view=passes]"); page.wait_for_timeout(500)
    ok(ids() == everything, "leaving the tab clears the filters")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

PASSPORT_DATA = """window.__extra = [
  {id:'k2', seq:80, from:'tokyo', to:'seoul', km:1160, dur:'1h 30m', realDur:null, date:'05/12/2026', module:'ethics', pilot:'kathiir'},
  ...['rome','cairo','nairobi','sydney','são gabriel da cachoeira','rome','tokyo'].map((to, i) => ({id:'p' + i, seq:70 - i, from:'london', to, km:1000, dur:'2h 00m', realDur:null,
    date:`0${7 - i}/12/2026`, module:'akt'}))];"""
def test_passport(b):
    print("passport")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script(PASSPORT_DATA)
    page.goto(BASE); page.wait_for_timeout(1200)
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(700)
    cities = page.evaluate("new Set(lastHistory.map(f => f.to).filter(findCity)).size")
    ok(page.inner_text("#passport-sub") == f"{cities} stamps", f"the button counts cities landed in ({cities}), each once")
    page.click("#btn-passport"); page.wait_for_timeout(500)
    book = lambda js: page.evaluate("(() => { const P = passportBook.pages, all = P.map(p => p.textContent); return " + js + " })()")
    ok(page.is_visible("#passport") and page.evaluate("passportBook.page") == 0 and page.evaluate("getComputedStyle(document.querySelector('.pp-page.hard')).backgroundImage.includes('78, 15, 28')"), "opens closed, on a maroon cover")
    pilot_page = book("all[2]")
    ok(all(w in pilot_page for w in ["drish", "mumbai, india, BOM", "height", "4 ft 8", "flying since"]), "pilot page: name, home airport mumbai, height 4 ft 8")
    ok(book("P.length % 2") == 0 and book("P[P.length - 1].classList.contains('hard')"), "ends on the back cover")
    ok(book("P.flatMap(p => [...p.querySelectorAll('.pp-stamp')]).length") == cities, "one stamp per city")
    ok(book("P.flatMap(p => [...p.querySelectorAll('.pp-stamp')]).find(s => s.textContent.includes('rome')).textContent.includes('2 dec 2026')"), "a city landed in twice is stamped with the first date")
    ok(book("P.every(p => p.querySelectorAll('.pp-stamp').length <= 5 && p.querySelectorAll('.pp-pass').length <= 2)"), "five stamps or two passes to a page at most")
    n = page.evaluate("lastHistory.length")
    ok(book("P.flatMap(p => [...p.querySelectorAll('.pp-pass')]).length") == n, f"every flight's pass is in it ({n})")
    ok(book("!all.join().includes('seoul') && !all.join().includes('ethics')"), "nothing of the other pilot's")
    ok(book("P.every(p => !p.querySelector('img')) && !window.__xss && all.join().includes('<b>bold</b>')"), "database text stays text")
    ok(book("""P.every(p => { const old = p.style.cssText; p.style.cssText = 'display:block;position:absolute;width:' + passportBook.pages[0].offsetWidth + 'px;height:' + passportBook.pages[0].offsetHeight + 'px'; const r = p.getBoundingClientRect();
        const good = [...p.querySelectorAll('.pp-pass, .pp-totals, .pp-stamp-city')].every(k => { const q = k.getBoundingClientRect(); return q.left >= r.left - 1 && q.right <= r.right + 1 && q.bottom <= r.bottom + 1; }); p.style.cssText = old; return r.width > 200 && good; })"""), "nothing runs off a page")
    page.keyboard.press("ArrowRight"); page.wait_for_timeout(1900)
    ok(page.evaluate("passportBook.page") == 1, "→ opens it at the pilot page")
    r = page.evaluate("(r => [r.left, r.top, r.width, r.height])(document.querySelector('.pp-book').getBoundingClientRect())")
    page.mouse.move(r[0] + r[2] - 15, r[1] + r[3] - 15); page.mouse.down()
    page.mouse.move(r[0] + r[2] * .2, r[1] + r[3] - 40, steps=12); page.mouse.up(); page.wait_for_timeout(1300)
    ok(page.is_visible("#passport") and page.evaluate("passportBook.page") == 3, "dragging a corner over turns the page (and doesn't close the book)")
    page.click("#passport-prev"); page.wait_for_timeout(1300)
    ok(page.evaluate("passportBook.page") == 1, "‹ goes back")
    page.set_viewport_size({"width": 1100, "height": 800}); page.wait_for_timeout(600)
    ok(page.evaluate("passportBook.page") == 1, "resizing keeps the page")
    page.keyboard.press("Escape")
    ok(page.is_hidden("#passport") and page.evaluate("passportBook") is None and not page.evaluate("panelEl.inert"), "esc closes it, sidebar usable again")
    page.click("#btn-passport"); page.wait_for_timeout(300)
    frames = page.evaluate("""() => new Promise(res => { let n = 0; const r = passportBook.flip.getRender(), old = r.render.bind(r); r.render = t => { n++; old(t); };
        setTimeout(() => { closePassport(); const was = n; setTimeout(() => res([was, n - was]), 400); }, 400); })""")
    ok(frames[0] > 2 and frames[1] == 0, f"closed, its animation loop stops {frames}")
    page.click("#btn-passport"); page.wait_for_timeout(300); page.mouse.click(12, 450)
    ok(page.is_hidden("#passport"), "clicking beside it closes it")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

    print("passport: kathiir's, and when it can't load")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script(PASSPORT_DATA)
    ctx.route("**/vendor/*", lambda r: r.abort())
    page.goto(BASE + "?pilot=kathiir"); page.wait_for_timeout(1200)
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(700)
    page.click("#btn-passport"); page.wait_for_timeout(400)
    ok(page.is_hidden("#passport") and "couldn’t open the passport" in page.inner_text("#pill"), "no connection: says so instead of hanging")
    ctx.unroute("**/vendor/*"); page.click("#btn-passport"); page.wait_for_timeout(600)
    text = page.evaluate("passportBook.pages.map(p => p.textContent).join()")
    ok("kathiir" in text and "seoul" in text and "rome" not in text and "height" not in text and "mumbai" not in text, "tapping again works: kathiir's own flights, no home airport or height")
    ok(page.evaluate("getComputedStyle(document.querySelector('.pp-page.hard')).backgroundImage.includes('20, 37, 74')"), "navy cover")
    ctx.close()

    print("passport: iphone, no flights yet")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.add_init_script("window.__noFlights = true")
    page.goto(BASE); page.wait_for_timeout(1200)
    page.tap(".tab[data-view=passes]"); page.wait_for_timeout(700)
    ok(page.inner_text("#passport-sub") == "no stamps yet", "no flights: 'no stamps yet'")
    page.tap("#btn-passport"); page.wait_for_timeout(500)
    ok(page.evaluate("passportBook.single") and page.evaluate("(r => r.left >= 0 && r.right <= innerWidth)(document.querySelector('.pp-book').getBoundingClientRect())"), "one page at a time, fits the screen")
    page.tap("#passport-next"); page.wait_for_timeout(1900); page.tap("#passport-next"); page.wait_for_timeout(1900)
    ok(page.evaluate("passportBook.page") == 2 and "not yet" in page.evaluate("passportBook.pages[2].textContent"), "the pilot page still works")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

FINGER = """async ([from, to, ms, hold]) => {   // one finger, as pointer events: from and to are shares of the book's box
  const box = document.querySelector('.pp-book'), r = box.getBoundingClientRect(), n = Math.max(2, Math.round(ms / 16));
  const fire = (type, [x, y]) => { const px = r.left + r.width * x, py = r.top + r.height * y, t = type === 'pointerdown' ? document.elementFromPoint(px, py) : box;
    t.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: px, clientY: py })); };
  const wait = ms => new Promise(f => setTimeout(f, ms));
  fire('pointerdown', from);
  for (let i = 1; i <= n; i++) { await wait(ms / n); fire('pointermove', [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]); }
  const early = passportBook.flip.getState();
  await wait(hold); fire('pointerup', to);
  return early;
}"""
def test_passport_touch(b):
    for name, opts in [("ipad", dict(viewport={"width": 1180, "height": 820})), ("ipad upright", dict(viewport={"width": 820, "height": 1180})), ("iphone", dict(viewport={"width": 393, "height": 852}))]:
        print("passport by finger: " + name)
        ctx, page, errs = new_page(b, is_mobile=True, has_touch=True, device_scale_factor=2, **opts)
        page.add_init_script(PASSPORT_DATA)
        page.goto(BASE); page.wait_for_timeout(1200)
        page.tap(".tab[data-view=passes]"); page.wait_for_timeout(700)
        page.tap("#btn-passport"); page.wait_for_timeout(500)
        one = name == "iphone"; step = 1 if one else 2
        at = lambda: page.evaluate("passportBook && passportBook.page")
        def finger(a, z, ms, hold=0):
            s = page.evaluate(FINGER, [a, z, ms, hold]); page.wait_for_timeout(1900); return s
        r = page.evaluate("(r => [r.left, r.top, r.width, r.height])(document.querySelector('.pp-book').getBoundingClientRect())")
        page.touchscreen.tap(r[0] + r[2] * .8, r[1] + r[3] * .5); page.wait_for_timeout(1900)
        ok(at() == 1, "a quick tap opens the cover")
        s = finger([.9, .9], [.3 if one else .2, .8], 500, 150)
        ok(s == "user_fold" and at() == 1 + step, f"a slow drag from the corner turns the page ({s}, {at()})")
        s = finger([.7, .5], [.55, .5], 60)
        ok(s == "user_fold" and at() == 1 + 2 * step, f"a quick flick from the middle of the page turns it, following from the start ({s}, {at()})")
        finger([.9, .9], [.8, .9], 300, 150)
        ok(at() == 1 + 2 * step, "a small drag let go falls back")
        finger([.3, .5], [.45, .5], 60)
        ok(at() == 1 + step, "flicking the other way goes back")
        finger([.1, .9], [.8, .8], 500, 150)
        ok(at() == 1, "and so does a slow drag")
        r = page.evaluate("(r => [r.left, r.top, r.width, r.height])(document.querySelector('.pp-book').getBoundingClientRect())")   # it slid over when it opened
        page.touchscreen.tap(r[0] + r[2] * .1, r[1] + r[3] * .5); page.wait_for_timeout(1900)
        ok(at() == 0, "a tap on the left goes back")
        page.touchscreen.tap(opts["viewport"]["width"] / 2, 20); page.wait_for_timeout(300)
        ok(page.is_hidden("#passport"), "a tap beside it closes it")
        ok(not errs, "no console errors: " + str(errs))
        ctx.close()

def test_passes_iphone(b):
    print("iphone: boarding pass")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1000)
    page.evaluate("localStorage.clear(); chooseModule('akt')")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page); page.wait_for_timeout(2500)
    db_, pt = page.evaluate("[document.getElementById('pass-dock').getBoundingClientRect().bottom, document.getElementById('panel').getBoundingClientRect().top]")
    ok(page.is_visible("#pass-dock") and db_ <= pt, f"the pass prints just above the bottom panel ({db_:.0f} <= {pt:.0f})")
    page.screenshot(path="/tmp/pass-6-iphone.png")
    page.wait_for_timeout(7000)
    ok(page.is_hidden("#pass-dock"), "then tucks away, leaving the globe clear")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_touch_ipad(b):
    print("ipad: touch")
    ctx, page, errs = new_page(b, viewport={"width": 1180, "height": 820}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1500)
    x, y, _ = city_xy(page, "chicago")
    page.touchscreen.tap(x, y); page.wait_for_timeout(100)
    ok(page.evaluate("sel.from && sel.from.n") == "chicago", "tapping a city with a finger sets from")
    r0 = page.evaluate("rotY")
    page.evaluate("""(() => { const c = document.getElementById('globe');
      const ev = (t, x, y, id) => c.dispatchEvent(new PointerEvent(t, {pointerId:id, pointerType:'touch', clientX:x, clientY:y, bubbles:true, isPrimary:id===1}));
      ev('pointerdown', 300, 400, 1); for (let i = 1; i <= 10; i++) ev('pointermove', 300 + i*15, 400, 1); ev('pointerup', 450, 400, 1); })()""")
    ok(page.evaluate("rotY") > r0 + 0.3, "one-finger drag rotates the globe")
    ok(page.evaluate("sel.to") is None, "a drag doesn't count as a tap")
    z0 = page.evaluate("zoom")
    page.evaluate("""(() => { const c = document.getElementById('globe');
      const ev = (t, x, y, id) => c.dispatchEvent(new PointerEvent(t, {pointerId:id, pointerType:'touch', clientX:x, clientY:y, bubbles:true}));
      ev('pointerdown', 500, 400, 1); ev('pointerdown', 600, 400, 2);
      for (let i = 1; i <= 10; i++) { ev('pointermove', 500 - i*10, 400, 1); ev('pointermove', 600 + i*10, 400, 2); }
      ev('pointerup', 400, 400, 1); ev('pointerup', 700, 400, 2); })()""")
    ok(page.evaluate("zoom") > z0 * 1.5, f"pinch zooms in ({z0:.2f} -> {page.evaluate('zoom'):.2f})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_speed_and_zoom(b):
    print("speed control")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(800)
    page.evaluate("localStorage.clear()")
    ok(page.is_visible("[data-speed='10']"), "speed control visible without ?dev")
    page.click("[data-speed='10']")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "tokyo"); fly_click(page)
    ok(page.evaluate("flight.speed") == 10 and page.get_attribute("[data-speed='10']", "aria-pressed") == "true", "flight takes off at the chosen 10x")
    ok(page.is_visible("#speed-row") and page.is_visible("#fl-real"), "speed control and real time shown in flight")
    page.evaluate("flight.virtMs = flight.totalMs * 0.3; flight.lastT = Date.now()")
    p1 = page.evaluate("flightProgress(Date.now())")
    page.click("[data-speed='100']")
    p2 = page.evaluate("flightProgress(Date.now())")
    ok(abs(p2 - p1) < 0.001 and page.evaluate("flight.speed") == 100, "changing speed mid-flight: no jump")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()")
    ok(page.is_hidden("#speed-row"), "speed control hidden once landed")
    page.wait_for_timeout(1200)   # let the panel's width change and the globe's glide finish
    right = page.evaluate("document.getElementById('panel').getBoundingClientRect().right")
    ok(abs(page.evaluate("CX") - (right + (1440 - right) / 2)) < 3, "globe centred in the space right of the sidebar")

    print("mac: zoom keeps the outline fixed")
    page.click("#btn-new"); page.wait_for_timeout(1200)
    plan_w = page.evaluate("document.getElementById('panel').getBoundingClientRect().width")
    r0 = page.evaluate("baseR")
    for _ in range(12): page.mouse.move(1000, 450); page.mouse.wheel(0, -300)
    page.wait_for_timeout(300)
    ok(page.evaluate("zoom") > 3, f"wheel zooms in (zoom {page.evaluate('zoom'):.1f})")
    ok(abs(page.evaluate("baseR") - r0) < 1, "the globe's circle stays the same size")
    ok(page.evaluate("CX - baseR") > right, "zoomed globe never reaches the sidebar")
    hidden = page.evaluate("CITIES.filter(c => { const p = projectLL(c.lat, c.lng); return p.z > 0 && !p.vis; }).length")
    ok(hidden > 0, f"near-side cities outside the circle are hidden and untappable ({hidden})")
    page.screenshot(path="/tmp/zoomed.png")
    for _ in range(20): page.mouse.wheel(0, 400)
    page.wait_for_timeout(1500)
    ok(page.evaluate("zoom") == 1, "can't zoom out smaller than the circle")
    cx_plan = page.evaluate("CX")
    page.fill("#inp-from", "london"); page.fill("#inp-to", "paris"); fly_click(page); page.wait_for_timeout(1200)
    fly_w = page.evaluate("document.getElementById('panel').getBoundingClientRect().width")
    ok(fly_w < plan_w - 20, f"panel slims down in flight ({plan_w:.0f} -> {fly_w:.0f}px)")
    ok(page.evaluate("CX") < cx_plan - 10, f"and the globe moves into the space ({cx_plan:.0f} -> {page.evaluate('CX'):.0f})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_map_and_stats(b):
    print("flight map")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script("""window.__extra = [
      {id:'e1', seq:4, from:'london', to:'paris', km:343, dur:'42m 01s', realDur:null, date:'10/11/2026', flightMin:42, realMin:40, module:'cardiology'},
      {id:'e2', seq:5, from:'london', to:'tokyo', km:9558, dur:'11h 33m', realDur:null, date:'13/11/2026', flightMin:693, realMin:690, module:'anatomy'},
      {id:'e3', seq:6, from:'new york', to:'sydney', km:15990, dur:'18h 50m', realDur:null, date:'12/11/2026', flightMin:1130, realMin:900},
    ];""")
    page.goto(BASE); page.wait_for_timeout(1200)
    ok(page.evaluate("CITIES.every(c => c.ct && c.ct.color)"), "every city has a continent")
    page.click(".tab[data-view=map]"); page.wait_for_timeout(2500)
    summ = page.inner_text("#map-summary")
    ok(summ.startswith("5 flights") and "4 countries" in summ, "summary counts the drawable flights and countries landed in: " + summ)
    ok(page.evaluate("mapState.routes.length") == 4 and page.evaluate("mapState.routes.find(r => r.key === 'london>paris').n") == 2,
       "the same route flown twice is one arc, counted twice")
    ok(page.evaluate("mapState.cities.get('london').landed") == 0 and page.evaluate("mapState.cities.get('paris').landed") == 2,
       "a city only counts as visited once she's landed there")
    chips = page.evaluate("[...document.querySelectorAll('#map-conts .chip')].map(b => b.textContent + ':' + (b.disabled ? 'off' : 'on'))")
    ok(chips == ['all:on', 'europe:on', 'asia:on', 'africa:off', 'n. america:off', 's. america:off', 'oceania:on'], "continent chips: only ones she's landed in can be picked " + str(chips))
    page.click("#map-conts .chip:has-text('europe')")
    ok(page.inner_text("#map-summary").startswith("2 flights") and page.evaluate("mapState.routes.length") == 1, "continent filter: europe only")
    page.click("#map-conts .chip:has-text('all')")
    opts = page.evaluate("[...document.querySelectorAll('#map-module option')].map(o => o.textContent)")
    ok(opts == ['all modules', 'anatomy', 'cardiology', 'uncategorised'], "module filter lists her modules " + str(opts))
    page.select_option("#map-module", label="cardiology")
    ok(page.inner_text("#map-summary").startswith("2 flights"), "module filter: cardiology")
    page.select_option("#map-module", label="uncategorised")
    ok(page.inner_text("#map-summary").startswith("2 flights"), "module filter: uncategorised")
    page.select_option("#map-module", label="all modules")
    page.evaluate("const i = document.getElementById('map-d0'); i.value = dayNum(new Date(2026, 10, 11)); i.dispatchEvent(new Event('input'))")
    ok(page.inner_text("#map-summary").startswith("3 flights") and "11 nov" in page.inner_text("#map-dates"), "date slider: from 11 nov on " + page.inner_text("#map-dates"))
    page.click("#map-dates")
    ok(page.is_visible("#map-from") and page.is_visible("#map-to"), "tapping the dates opens exact date pickers")
    ok(page.input_value("#map-from") == "2026-11-11", "they show the slider's range " + page.input_value("#map-from"))
    page.fill("#map-to", "2026-11-13"); page.dispatch_event("#map-to", "change")
    ok(page.inner_text("#map-summary").startswith("2 flights") and page.inner_text("#map-dates") .replace(" 2026", "") == "11 nov – 13 nov", "custom range 11–13 nov: " + page.inner_text("#map-summary"))
    ok(page.evaluate("mapState.d1") == page.evaluate("dayNum(new Date(2026, 10, 13))") and page.evaluate("+document.getElementById('map-d1').value") == page.evaluate("mapState.d1"), "the slider follows the typed dates")
    page.fill("#map-from", "2026-11-20"); page.dispatch_event("#map-from", "change")
    ok(page.inner_text("#map-dates").replace(" 2026", "") == "13 nov", "a from-date after the to-date is held at the to-date")
    page.screenshot(path="/tmp/map-custom.png")
    page.click("#map-dates")
    ok(page.is_hidden("#map-custom"), "tapping the dates again closes the pickers")
    page.click("[data-preset=all]")
    ok(page.inner_text("#map-summary").startswith("5 flights"), "the 'all' preset brings everything back")
    page.screenshot(path="/tmp/map-all.png")

    page.evaluate("cam.auto = viewCentredOn(ll2xyz(48.86, 2.35), 3)"); page.wait_for_timeout(2500)
    x, y, _ = city_xy(page, "paris"); page.mouse.click(x, y); page.wait_for_timeout(300)
    det = page.inner_text("#map-detail") if page.is_visible("#map-detail") else ""
    ok("paris" in det and "2 times" in det and "france" in det, "tapping a city shows its details: " + det.replace("\n", " | "))
    page.screenshot(path="/tmp/map-city.png")
    page.mouse.click(x, y); page.wait_for_timeout(200)
    ok(page.is_hidden("#map-detail"), "tapping it again closes them")
    page.evaluate("cam.auto = viewCentredOn(slerp(ll2xyz(51.51,-0.13), ll2xyz(35.69,139.69), 0.5), 1)"); page.wait_for_timeout(2500)
    mx, my = page.evaluate("(() => { const p = project(...slerp(ll2xyz(51.51,-0.13), ll2xyz(35.69,139.69), 0.5)); return [p.sx, p.sy]; })()")
    page.mouse.click(mx, my + 3); page.wait_for_timeout(300)
    det = page.inner_text("#map-detail") if page.is_visible("#map-detail") else ""
    ok("london" in det and "tokyo" in det and "flight" in det and "11 h 30 min" in det, "tapping a route shows its details: " + det.replace("\n", " | "))
    page.screenshot(path="/tmp/map-route.png")
    page.mouse.click(1400, 60); page.wait_for_timeout(200)
    ok(page.is_hidden("#map-detail"), "tapping empty space closes them")
    ok(page.evaluate("window.__xss") is None, "junk from the database isn't drawn or run")

    print("stats")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(600)
    tiles = page.evaluate("[...document.querySelectorAll('.stat-tile')].map(t => t.innerText.replace(/\\n/g, ' '))")
    ok(tiles == ['30 h 44 min studied', '6 flights', '28,815 km flown', '4 countries'], "headline numbers, real study time " + str(tiles))
    bars = page.evaluate("[...document.querySelectorAll('.mod-bar .mod-name')].map(t => t.textContent)")
    ok(bars == ['anatomy', 'cardiology', 'uncategorised'] and "before modules" not in page.inner_text("#stats-body"), "time per module: biggest first, uncategorised last " + str(bars))
    recs = page.inner_text(".records")
    ok("new york → sydney" in recs and "12 nov" in recs and "15 h" in recs and "london → paris" in recs and "2 times" in recs, "records: longest flight, longest day, most flown, favourite " + recs.replace("\n", " | "))
    ok("on 3 of 6 continents" in page.inner_text("#stats-body") and page.locator(".chip.static.lit").count() == 3, "places: continents landed on are lit")
    ok("best 3" in page.inner_text("#stats-body") or "best streak: 3 days" in page.inner_text("#stats-body"), "best streak: 3 days")
    ok(page.locator(".cal-day").count() == 84 and page.locator(".cal-day.l4").count() >= 1, "12-week study calendar, shaded by time")
    earned = page.evaluate("[...document.querySelectorAll('.badge.earned .badge-name')].map(t => t.textContent)")
    ok(sorted(earned) == sorted(['first flight', 'ten hours', 'bookworm', 'the amazon', 'straight through', 'the great wall', 'around mars', 'on a roll', 'long haul', 'marathon day']),
       "badges earned " + str(earned))
    nxt = page.inner_text(".badge.next")
    ok("kangaroo" in nxt and "28,815 km of 33,980 km" in nxt and "next up" in nxt, "the closest badge comes next, with progress: " + nxt.replace("\n", " | "))
    ok("badges · 10 of 35" in page.inner_text("#stats-body"), "badge count in the heading")
    page.screenshot(path="/tmp/stats-top.png")
    page.evaluate("document.querySelector('.panel-body').scrollTop = 99999"); page.wait_for_timeout(200)
    page.screenshot(path="/tmp/stats-bottom.png")
    page.click("[data-srange='7']"); page.wait_for_timeout(200)
    ok(page.locator(".stat-tile").count() == 4 and "badges · 10 of 35" in page.inner_text("#stats-body"), "week view: numbers change, badges still count all time")
    page.click("[data-srange='all']")
    page.click(".mod-bar:has-text('cardiology')"); page.wait_for_timeout(800)
    ok(page.is_visible("#view-map") and page.input_value("#map-module") == "cardiology" and page.inner_text("#map-summary").startswith("2 flights"),
       "tapping a module bar opens the map filtered to it")
    page.select_option("#map-module", label="all modules")

    print("flight map: replay")
    page.click("#btn-replay"); page.wait_for_timeout(150)
    cap = page.inner_text("#replay-cap")
    ok(page.evaluate("document.body.classList.contains('replaying')") and "jaffna → singapore" in cap and "1 of 5" in cap,
       "replay starts with the oldest flight: " + cap)
    ok(page.inner_text("#map-summary").startswith("0 flights") and page.inner_text("#replay-label") == "stop", "summary starts from zero, button becomes stop")
    page.screenshot(path="/tmp/map-replay.png")
    page.wait_for_timeout(1300)
    ok(page.evaluate("replay && replay.i") == 1 and page.inner_text("#map-summary").startswith("1 flight "), "after 1.25 s the first has landed and counts")
    page.click("[data-rspeed='5']")
    ok(page.evaluate("replaySpeed") == 5 and page.evaluate("replay !== null"), "speed changes mid-replay")
    page.wait_for_timeout(1500)
    ok(page.evaluate("replay") is None and not page.evaluate("document.body.classList.contains('replaying')"), "at 5x the rest finish quickly, then it ends")
    ok(page.inner_text("#map-summary").startswith("5 flights") and page.evaluate("mapState.routes.length") == 4 and page.is_hidden("#replay-cap"),
       "the full map and real totals come back")
    page.click("#btn-replay"); page.wait_for_timeout(200); page.click("#btn-replay")
    ok(page.evaluate("replay") is None and page.inner_text("#replay-label") == "replay", "stop ends it straight away")
    page.click("#btn-replay"); page.wait_for_timeout(200)
    page.mouse.move(900, 450); page.mouse.down(); page.mouse.move(950, 470); page.mouse.up()
    ok(page.evaluate("replay") is None, "touching the globe stops it")
    page.click("#btn-replay"); page.wait_for_timeout(200)
    page.click("#map-conts .chip:has-text('asia')")
    ok(page.evaluate("replay") is None and page.inner_text("#map-summary").startswith("2 flights"), "changing a filter stops it")
    page.click("#map-conts .chip:has-text('all')")
    page.click("[data-rspeed='1']")
    page.evaluate("mapState.shown = Array(60).fill(mapState.shown[0])")
    page.click("#btn-replay"); page.wait_for_timeout(200)
    body = page.inner_text("#confirm-body") if page.is_visible("#confirm") else ""
    ok("60 flights will take 1 min 15 s at 1x" in body and "2x takes 38 s" in body and "5x takes 15 s" in body and "date range" in body,
       "over 60 s it asks first, with ways to shorten it: " + body)
    page.screenshot(path="/tmp/map-replay-warn.png")
    page.click("#confirm-no")
    ok(page.evaluate("replay") is None and page.is_hidden("#confirm"), "'change it' doesn't start it")
    page.click("#btn-replay"); page.wait_for_timeout(100); page.click("#confirm-yes"); page.wait_for_timeout(100)
    ok(page.evaluate("replay && replay.list.length") == 60, "'replay anyway' plays the lot")
    page.click("#btn-replay")
    ok(page.evaluate("replay") is None, "and it can still be stopped")
    ok(page.is_hidden("#btn-recentre"), "no recentre button on the map")
    page.click(".tab[data-view=fly]"); page.wait_for_timeout(300)
    ok(page.locator("#view-fly").is_visible(), "back to the fly tab")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_stats_both(b):
    print("stats: each other's, and both")
    def fl(id, seq, to, date, mins, pilot=None, module="secret topic"):
        f = dict(id=id, seq=seq, to=to, km=1000, dur="1h", realDur=None, date=date, flightMin=mins, realMin=mins, module=module, **{"from": "london"})
        if pilot: f["pilot"] = pilot
        return f
    HERS = [fl("a", 1, "rome", "03/01/2027", 600), fl("b", 2, "paris", "04/01/2027", 300), fl("c", 3, "rome", "10/01/2027", 480), fl("d", 4, "cairo", "11/01/2027", 120)]
    HIS = [fl("e", 5, "seoul", "28/12/2026", 60, "kathiir"), fl("f", 6, "tokyo", "06/01/2027", 400, "kathiir"), fl("g", 7, "lima", "17/01/2027", 720, "kathiir")]
    def open_as(query, rows, day="2027-01-13"):
        ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
        ctx.add_init_script(f"window.__noFlights = false; window.__rows = {json.dumps(rows)};")
        page.clock.install(time=day + "T12:00:00"); page.goto(BASE + query); page.wait_for_timeout(900)
        page.evaluate("DB.loadFlights = async () => window.__rows; window.__flightsNow(window.__rows)")
        page.click(".tab[data-view=stats]"); page.wait_for_timeout(300)
        return ctx, page, errs
    text = lambda p: p.inner_text("#stats-body")
    who = lambda p, w: (p.click(f"[data-swho={w}]"), p.wait_for_timeout(150))
    row = lambda p, w: p.evaluate(f"document.querySelector('.duel-row[data-pilot={w}]').innerText.split(/\\s+/).join(' ')")
    for query, me, them, mine, other in [("", "drish", "kathiir", "4 flights", "3 flights"), ("?pilot=kathiir", "kathiir", "drish", "3 flights", "4 flights")]:
        ctx, page, errs = open_as(query, HERS + HIS)
        ok(page.inner_text("#stats-who").split() == ["you", them, "both"] and page.inner_text("#stats-title") == "your stats", f"{me}: you / {them} / both, open on your own")
        ok(mine in text(page).replace("\n", " ") and "secret topic" in text(page), "your own flights, with your modules")
        who(page, "other"); t = text(page)
        ok(page.inner_text("#stats-title") == f"{them}’s stats" and other in t.replace("\n", " "), f"{them}'s flights on {them}'s page")
        ok("secret topic" not in t and "time per module" not in t and page.locator(".mod-bar").count() == 0, "never the modules")
        ok("your travels" not in t and "you’ve" not in t and f"from {them}’s travels" in t and f"{them} has landed" in t, "worded about them, not you")
        who(page, "both")
        ok(page.is_hidden("#stats-range") and "secret topic" not in text(page), "both: no time buttons, no modules")
        page.click(".tab[data-view=fly]"); page.click(".tab[data-view=stats]"); page.wait_for_timeout(200)
        ok(page.get_attribute("[data-swho=you]", "aria-pressed") == "true" and mine.split()[0] in text(page) and page.is_visible("#stats-range"), "opened again: back on your own")
        ok(not errs, "no console errors: " + str(errs)); ctx.close()

    ctx, page, errs = open_as("", HERS + HIS)
    who(page, "both")
    ok(row(page, "drish") == "drish 👑 2 h of 12 h", "monday 11th counts this week, sunday 10th was last week: " + row(page, "drish"))
    ok(row(page, "kathiir") == "kathiir 12 h of 12 h goal reached 🎉" and page.locator(".duel-row.reached").count() == 1, "sunday 17th still counts; 12 h reaches the goal: " + row(page, "kathiir"))
    ok("last week: drish 13 h, kathiir 6 h 40 min" in text(page), "last week's hours, and its winner has the crown")
    w = page.evaluate("[...document.querySelectorAll('.duel-row')].map(r => r.querySelector('.duel-fill').offsetWidth / r.querySelector('.duel-track').offsetWidth)")
    ok(abs(w[0] - 1 / 6) < .01 and abs(w[1] - 1) < .01, f"bars as long as the hours {w}")
    ok("lap 1 · 71% · 33 h 40 min together" in text(page), "the trip adds both up, from 4 january only: " + text(page).split("together")[1].strip()[:60])
    v = page.evaluate("[...document.querySelectorAll('.versus tr')].map(r => [...r.children].map(c => c.textContent))")
    ok(v[0] == ["", "drish", "kathiir"] and v[1] == ["studied", "25 h", "19 h 40 min"] and v[2] == ["flights", "4", "3"] and v[3] == ["countries", "3", "3"] and v[4][0] == "badges", f"side by side {v}")
    page.evaluate("setStatsWho('you'); drawStats()"); n = page.locator(".badge.earned").count(); who(page, "both")
    ok(v[4][1] == str(n), "the badge count is the one on the badge page")
    both = lambda rows, day="new Date(2027, 0, 13)": page.evaluate(f"(() => {{ setStats({json.dumps(rows)}); return bothStats(dayNum({day})); }})()")
    r = both([fl("x", 1, "rome", "05/01/2027", 90), fl("y", 2, "rome", "06/01/2027", 90, "kathiir")])
    ok(r["crown"] == [True, True], "a tie: a crown each")
    ok(both(HERS[3:])["crown"] == [False, False] and "last week" not in text(page), "nobody flew last week: no crown, no line")
    ok(row(page, "kathiir") == "kathiir 0 min of 12 h", "no flights yet: an empty bar")
    r = both([fl("x", 1, "rome", "04/01/2027", 2828), fl("y", 2, "rome", "03/01/2027", 9999)])
    ok((r["lap"], r["pct"]) == (1, 99), f"47 h 08 min: not quite round {r['lap']} {r['pct']}")
    r = both([fl("x", 1, "rome", "04/01/2027", 2830)])
    ok((r["lap"], r["pct"]) == (2, 0), f"two minutes later: lap 2 {r['lap']} {r['pct']}")
    page.evaluate(f"window.__flightsNow({json.dumps(HERS + HIS + [fl('z', 8, 'rome', '13/01/2027', 60)])})")
    ok(row(page, "drish").startswith("drish 👑 3 h"), "a landing shows while you're looking")
    ok(page.evaluate("document.querySelector('.panel-body').scrollWidth <= document.querySelector('.panel-body').clientWidth"), "nothing spills out sideways")
    who(page, "you"); page.evaluate("setStatsWho('both'); openBadge('first')"); page.wait_for_timeout(300)
    ok(page.locator(".badge.flash").count() == 1, "a new badge on the landed card opens your own page")
    ok(not errs, "no console errors: " + str(errs)); ctx.close()

    ctx, page, errs = open_as("?pilot=kathiir", HERS, "2027-01-02")
    ok("no flights yet" in text(page), "kathiir, before flying: as before")
    who(page, "both"); ok("sets off monday 4 january" in text(page) and "lap" not in text(page), "before the 4th: the trip hasn't left")
    ctx.close()
    ctx, page, errs = open_as("", HERS, "2027-01-02")
    who(page, "other"); ok(text(page) == "kathiir hasn’t landed a flight yet.", "the other hasn't flown: says so")
    ctx.close()

def test_panel_iphone(b):
    print("iphone: bottom panel")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1000)
    top = page.evaluate("document.getElementById('panel').getBoundingClientRect().top")
    ok(top > 852 * 0.4, f"panel docked at the bottom (top at {top:.0f}px)")
    ok(page.evaluate("CY + R") < top, "globe sits fully above the panel")
    page.click("#inp-from"); page.keyboard.type("lo"); page.wait_for_timeout(200)
    ac = page.evaluate("document.getElementById('ac').getBoundingClientRect().bottom")
    inp = page.evaluate("document.getElementById('inp-from').getBoundingClientRect().top")
    ok(ac <= inp, "suggestions open above the field")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_updates(b):
    print("updates")
    import re as _re, subprocess, pathlib
    root = pathlib.Path(__file__).resolve().parent.parent
    html = (root / "index.html").read_text()
    tags = _re.findall(r'(?:styles\.css|app\.js|db\.js)\?v=([\w.-]+)', html)
    ok(len(tags) == 3 and len(set(tags)) == 1, f"styles.css, app.js and db.js share one version tag: {tags}")
    ver = tags[0] if tags else ""
    try:   # a release must bump the tag: compare with what's live (origin/main)
        live_html = subprocess.run(["git", "-C", str(root), "show", "origin/main:index.html"], capture_output=True, text=True).stdout
        live_ver = (_re.findall(r'app\.js\?v=([\w.-]+)', live_html) or [""])[0]
        changed = subprocess.run(["git", "-C", str(root), "diff", "--quiet", "origin/main", "--", "app.js", "styles.css", "db.js", "vendor"]).returncode != 0
        ok(not changed or ver != live_ver, f"app files changed since the live version, so the version tag is bumped (live {live_ver or 'none'}, now {ver})")
    except Exception as e:
        print("  (skipped the version-bump check: " + str(e) + ")")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(2500)
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(300)
    ok(page.inner_text("#app-version") == "version " + ver, "the stats tab shows the version: " + page.inner_text("#app-version"))
    ok(page.url == BASE, "same version live: no reload")
    page.click(".tab[data-view=fly]")
    x, y, _ = city_xy(page, "london"); page.mouse.click(x, y)
    x, y, _ = city_xy(page, "paris"); page.mouse.click(x, y)
    fly_click(page); page.wait_for_timeout(500)
    fid = page.evaluate("flight && flight.id")
    newer = html.replace("?v=" + ver, "?v=zz-newer")
    ctx.route("**/?check=*", lambda r: r.fulfill(status=200, content_type="text/html", body=newer))
    page.evaluate("savesRunning = 1; updateCheckedAt = 0; checkForUpdate()")
    page.wait_for_timeout(1200)
    ok(page.url == BASE, "a newer version waits while a landing save is running")
    page.evaluate("savesRunning = 0"); page.wait_for_timeout(2500)
    ok(page.url.endswith("?v=zz-newer"), "then reloads onto the new version's address: " + page.url)
    ok(page.evaluate("flight && flight.id") == fid and not page.evaluate("flight.landed"), "the flight in the air carries on after the reload")
    page.wait_for_timeout(3000)
    ok(page.url.endswith("?v=zz-newer"), "a device still stuck on the old copy doesn't reload over and over")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_suggestions(b):
    print("suggestions: fly from where you are")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    page.evaluate("localStorage.clear()")
    ok(page.evaluate("here && here.n") == "paris", "where she is = her newest flight's destination")
    ok(page.is_visible("#btn-near") and "paris" in page.inner_text("#btn-near"), "the plan card offers flights from there: " + page.inner_text("#btn-near").replace("\n", " "))
    x, y, vis = city_xy(page, "paris")
    ok(vis and abs(x - page.evaluate("CX")) < 60 and abs(y - page.evaluate("CY")) < 60, "on opening, the globe turns to face her")
    g = page.evaluate("""(() => { const gs = suggestFrom(here, 1, landedIn); const all = gs.flatMap(g => g.items.map(i => i.c.n));
      return { n: all.length, uniq: new Set(all).size, hasHere: all.includes('paris'),
        inRange: gs.every((g, i) => g.items.every(it => it.ms / 60000 <= g.max && (i === 0 || it.ms / 60000 > gs[i-1].max))),
        sorted: gs.every(g => g.items.every((it, k) => !k || g.items[k-1].ms <= it.ms)),
        london: gs[0].items[0] && gs[0].items[0].c.n, newSingapore: gs.flatMap(g => g.items).find(i => i.c.n === 'singapore').isNew }; })()""")
    ok(g["n"] == page.evaluate("CITIES.length") - 1 and g["uniq"] == g["n"] and not g["hasHere"], "every other city appears exactly once")
    ok(g["inRange"] and g["sorted"], "each city sits in its time group, shortest first")
    ok(g["london"] == "london", "london is the quick hop from paris")
    ok(g["newSingapore"] is False, "a city she's landed in isn't marked new")
    half = page.evaluate("(() => { const a = suggestFrom(here, 1, landedIn).flatMap(g => g.items), b = suggestFrom(here, 2, landedIn).flatMap(g => g.items); return a.every(x => Math.abs(b.find(y => y.c === x.c).ms * 2 - x.ms) < 1); })()")
    ok(half, "at 2x every study time halves")
    page.click("#btn-near"); page.wait_for_timeout(400)
    ok(page.is_visible("#card-near") and page.is_hidden("#card-plan") and page.is_hidden("#btn-fly"), "the suggestions replace the plan card")
    ok(page.locator(".near-group-head[aria-expanded=true]").count() == 2, "a short first group opens the next one with it")
    n1 = page.locator(".near-row").count()
    page.click("[data-speed='2']"); page.wait_for_timeout(200)
    ok(page.locator(".near-group").first.inner_text().startswith("under 45 min") and page.locator(".near-row").count() >= n1, "changing speed regroups the list")
    page.click("[data-speed='1']"); page.wait_for_timeout(200)
    page.hover(".near-row >> nth=1"); page.wait_for_timeout(100)
    ok(page.evaluate("nearHover && hoverCity === nearHover"), "hovering a suggestion lights it up on the globe")
    page.click(".near-row >> nth=0"); page.wait_for_timeout(300)
    ok(page.is_visible("#card-plan") and page.input_value("#inp-from") == "paris" and page.input_value("#inp-to") == "london", "picking one fills in the route")
    fly_click(page)
    ok(page.evaluate("uiState()") == "flying" and page.evaluate("flight.from.n + '>' + flight.to.n") == "paris>london", "and it flies")
    ok(page.is_hidden("#btn-near"), "no suggestions button while flying")
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    ok(page.evaluate("here.n") == "london" and page.evaluate("landedIn.has('london')"), "landing moves where she is")
    page.click("#btn-new"); page.wait_for_timeout(200)
    ok("london" in page.inner_text("#btn-near"), "and the button follows")
    page.click("#btn-near"); page.wait_for_timeout(300)
    page.click("#btn-near-close"); page.wait_for_timeout(200)
    ok(page.is_visible("#card-plan") and page.input_value("#inp-from") == "london", "closing keeps her start and goes back to planning")
    page.click("#btn-near"); page.wait_for_timeout(2500)
    x, y, _ = city_xy(page, "amsterdam"); page.mouse.click(x, y); page.wait_for_timeout(200)
    ok(page.is_visible("#card-plan") and page.input_value("#inp-to") == "amsterdam", "with the list open, tapping a city on the globe picks it")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_suggestions_empty(b):
    print("suggestions: no flights yet")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script("window.__noFlights = true")
    page.goto(BASE); page.wait_for_timeout(1500)
    ok(page.evaluate("here") is None and page.is_hidden("#btn-near"), "no flights: no 'you're in' button")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_fun_facts(b):
    print("fun facts")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    page.evaluate("localStorage.clear()")
    chk = page.evaluate("""(() => ({ all: CITIES.every(c => c.fact), long: CITIES.filter(c => c.fact.length > 120).map(c => c.n),
      upper: CITIES.filter(c => c.fact !== c.fact.toLowerCase()).map(c => c.n),
      stray: Object.keys(CITY_FACTS).filter(k => !findCity(k)) }))()""")
    ok(chk["all"], "every city has a fun fact")
    ok(not chk["long"] and not chk["upper"], f"facts are lowercase and at most 120 characters: {chk['long']} {chk['upper']}")
    ok(not chk["stray"], "every fact belongs to a real city: " + str(chk["stray"]))
    ok(page.is_visible("#btn-facts") and page.get_attribute("#btn-facts", "aria-pressed") == "false", "the fun facts toggle starts off")
    page.wait_for_timeout(2000)   # the globe turns to face paris on opening
    x, y, _ = city_xy(page, "paris"); page.mouse.move(x, y); page.wait_for_timeout(200)
    ok(page.is_hidden("#fact-bubble"), "toggle off: hovering a city shows no fact")
    page.click("#btn-facts")
    x, y, _ = city_xy(page, "paris"); page.mouse.move(x + 1, y); page.wait_for_timeout(200)
    ok(page.is_visible("#fact-bubble") and "statue of liberty" in page.inner_text("#fact-bubble"), "toggle on: hovering paris shows its fact")
    bx = page.evaluate("document.getElementById('fact-bubble').getBoundingClientRect().left")
    px = page.evaluate("document.getElementById('panel').getBoundingClientRect().right")
    ok(bx >= px, "the bubble stays clear of the sidebar")
    ok(page.evaluate("localStorage.getItem('factsOn')") == "1", "the toggle is remembered on this device")
    page.mouse.move(5, 880); page.wait_for_timeout(200)
    ok(page.is_hidden("#fact-bubble"), "moving off the city hides it")
    page.click("#btn-facts")
    page.evaluate("sel.from = findCity('paris'); sel.to = findCity('london'); sel.module = 'x'; renderState()")
    fly_click(page); page.wait_for_timeout(200)
    page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
    ok(page.is_visible("#ld-fact") and "tube" in page.inner_text("#ld-fact"), "the landed card shows the destination's fact: " + page.inner_text("#ld-fact"))
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(800)
    page.click("#hist-list .pass >> nth=0"); page.wait_for_timeout(2500)
    ok(page.is_visible("#fact-bubble") and "paris" in page.inner_text("#fact-city"), "tapping a pass shows its destination's fact on the globe")
    page.click(".tab[data-view=map]"); page.wait_for_timeout(300)
    ok(page.is_hidden("#btn-facts") and page.is_hidden("#fact-bubble"), "the map tab hides the toggle and the bubble")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(800)
    t0 = page.inner_text(".stat-fact") if page.locator(".stat-fact").count() else ""
    ok("from your travels" in t0, "stats shows a fact from somewhere she's landed")
    page.click(".stat-fact"); page.wait_for_timeout(100)
    ok(page.inner_text(".stat-fact") != t0, "tapping it shows another one")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_fun_facts_iphone(b):
    print("iphone: fun facts by tapping")
    ctx, page, errs = new_page(b, viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(3500)
    page.evaluate("localStorage.setItem('factsOn', '1')"); page.reload(); page.wait_for_timeout(3500)
    x, y, vis = city_xy(page, "paris")
    page.touchscreen.tap(x, y); page.wait_for_timeout(300)
    ok(page.is_visible("#fact-bubble") and "paris" in page.inner_text("#fact-city"), "tapping a city shows its fact")
    ok(page.evaluate("sel.from && sel.from.n") == "paris", "and still picks it as usual")
    r = page.evaluate("(() => { const b = document.getElementById('fact-bubble').getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return [b.bottom, p.top]; })()")
    ok(r[0] <= r[1], f"the bubble stays above the bottom panel ({r[0]:.0f} ≤ {r[1]:.0f})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_recent_flights(b):
    print("recent flights glow and nearby from anywhere")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1500)
    page.evaluate("localStorage.clear()")
    legs = page.evaluate("recentLegs.map(([a, b]) => a.n + '>' + b.n)")
    ok(legs == ["jaffna>singapore", "london>paris"], "the glow is her last two real flights, oldest first: " + str(legs))
    ok(not page.evaluate("legsShown()"), "no glow on the plain globe")
    page.click("#btn-near"); page.wait_for_timeout(300)
    ok(page.evaluate("legsShown()"), "the glow shows with 'see flights from here' open")
    page.click("#btn-near-close"); page.wait_for_timeout(200)
    ok(not page.evaluate("legsShown()"), "and goes again when it closes")
    ok(page.is_hidden("#btn-near-any"), "no 'what's near' link from where she already is")
    page.evaluate("sel.from = sel.to = null; inpFrom.value = inpTo.value = ''; renderState(); onCityTap(findCity('sydney'))"); page.wait_for_timeout(200)
    ok(page.is_visible("#btn-near-any") and "sydney" in page.inner_text("#btn-near-any"), "picking sydney offers a look at what's near it: " + page.inner_text("#btn-near-any"))
    ok(page.evaluate("youHereNow()") is None, "and the you're-here marker steps aside")
    page.click("#btn-near-any"); page.wait_for_timeout(400)
    ok(page.is_visible("#card-near") and page.inner_text("#near-title") == "sydney", "it opens the suggestions for sydney")
    ok(page.is_visible("#near-note") and "paris" in page.inner_text("#near-note"), "with a note that she's really in paris")
    ok(not page.evaluate("legsShown()"), "no glow when looking from somewhere else")
    first = page.inner_text(".near-row >> nth=0")
    ok("canberra" in first or "melbourne" in first or "brisbane" in first or "km" in first, "times are from sydney: " + first.replace("\n", " "))
    page.click(".near-row >> nth=0"); page.wait_for_timeout(300)
    ok(page.input_value("#inp-from") == "sydney" and page.input_value("#inp-to") != "", "picking one fills sydney → it")
    ok(page.is_hidden("#btn-near-any"), "the link goes once a destination is chosen")
    page.click("#btn-near"); page.wait_for_timeout(300)
    ok(page.inner_text("#near-title") == "paris" and page.is_hidden("#near-note"), "the big button still opens where she is, no note")
    facts = page.evaluate("[findCity('mumbai').fact, findCity('jaffna').fact]")
    ok(facts == ["home to the world's biggest paj", "home to the world's 2nd biggest paj"], "mumbai and jaffna have their own facts")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_globe_ipad(b):
    print("ipad: globe never stays squished")
    ctx, page, errs = new_page(b, viewport={"width": 1180, "height": 820}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page.goto(BASE); page.wait_for_timeout(1000)
    def matches():
        return page.evaluate("""(() => { const r = canvas.getBoundingClientRect();
          return Math.abs(W - r.width) < 1 && Math.abs(H - r.height) < 1
            && canvas.width === Math.round(r.width * DPR) && canvas.height === Math.round(r.height * DPR); })()""")
    ok(matches(), "drawing size matches the screen at start")
    r0 = page.evaluate("baseR")
    # what stale iPad Safari leaves behind: sizes from the other orientation, no resize event
    page.evaluate("W = 820; H = 1180; canvas.width = 1640; canvas.height = 2360; ctx.setTransform(2,0,0,2,0,0)")
    page.wait_for_timeout(200)
    ok(matches(), "a stale size fixes itself on the next frame, no event needed")
    ok(abs(page.evaluate("baseR") - r0) < 1, "and the globe is back to its size")
    page.set_viewport_size({"width": 820, "height": 1180}); page.wait_for_timeout(500)
    ok(matches(), "rotating to portrait resizes the drawing")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); page.wait_for_timeout(400)
    ok(matches(), "coming back to the app keeps it right")
    ok(page.evaluate("skyLayer.width === canvas.width && skyLayer.height === canvas.height"), "the sky's backdrop is repainted for the new size")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_sky(b):
    print("sky: sun, comets and shooting stars")
    for name, opts in {"mac": dict(viewport={"width": 1440, "height": 900}),
                       "ipad": dict(viewport={"width": 1180, "height": 820}, is_mobile=True, has_touch=True),
                       "ipad portrait": dict(viewport={"width": 820, "height": 1180}, is_mobile=True, has_touch=True),
                       "iphone": dict(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True)}.items():
        ctx, page, errs = new_page(b, **opts)
        page.goto(BASE); page.wait_for_timeout(1200)
        sun = page.evaluate("""(() => { const p = panelEl.getBoundingClientRect(), m = 20;
          return { onScreen: sun.x > 0 && sun.x < W && sun.y > 0 && sun.y < H,
                   offGlobe: Math.hypot(sun.x - CX, sun.y - CY) > baseR * 1.2,
                   offPanel: sun.x < p.left - m || sun.x > p.right + m || sun.y < p.top - m || sun.y > p.bottom + m }; })()""")
        ok(all(sun.values()), f"{name}: the sun is on screen, beside the globe and clear of the panel {sun}")
        ok(not errs, f"{name}: no console errors: " + str(errs))
        ctx.close()
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1000)
    first = page.evaluate("[nextComet - performance.now(), nextShooting - performance.now()]")
    ok(0 < first[0] <= 30000 and 0 < first[1] <= 14000, f"the first comet and shooting star come soon after opening ({first[0]/1000:.0f} s, {first[1]/1000:.0f} s)")
    # 600 of each: where would they pass and fade out? (a comet starts fading 70% through its time)
    r = page.evaluate("""(() => {
      const inside = (x, y) => Math.hypot(x - CX, y - CY) < baseR, out = { behind: 0, lost: 0, stars: 0, starsHit: 0, slowest: 0, fastest: 0 };
      for (let i = 0; i < 600; i++) {
        for (const comet of [true, false]) {
          skyStreaks.length = 0; launchStreak(0, comet); const s = skyStreaks[0]; if (!s) continue;
          let hid = false; for (let q = 0; q <= 1; q += 0.01) hid = hid || inside(s.x + s.dx * q, s.y + s.dy * q);
          if (!comet) { out.stars++; if (hid) out.starsHit++; continue; }
          const v = Math.hypot(s.dx, s.dy) / Math.hypot(W, H) / s.dur * 1000;
          out.slowest = Math.min(out.slowest || v, v); out.fastest = Math.max(out.fastest, v);
          const e = 1 - 0.3 * 0.3;
          if (hid) { out.behind++; if (inside(s.x + s.dx * e, s.y + s.dy * e)) out.lost++; }
        } }
      skyStreaks.length = 0; return out; })()""")
    ok(r["behind"] > 50 and r["lost"] == 0, f"comets that pass behind the globe all come out the other side before fading ({r['behind']} of 600 went behind, {r['lost']} lost)")
    ok(r["stars"] > 550 and r["starsHit"] == 0, f"shooting stars keep clear of the globe ({r['starsHit']} of {r['stars']} touch it)")
    ok(r["slowest"] > 0.13 and r["fastest"] < 0.35, f"comets keep their usual speed ({r['slowest']:.2f} to {r['fastest']:.2f} screens a second)")
    life = page.evaluate("""(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      skyStreaks.length = 0; launchStreak(performance.now(), true); launchStreak(performance.now(), false);
      const started = skyStreaks.length; const longest = Math.max(...skyStreaks.map(s => s.dur));
      await wait(1200); const mid = skyStreaks.length; await wait(longest - 1200 + 600);
      return [started, mid, skyStreaks.length];
    })()""")
    ok(life == [2, 1, 0], f"a comet and a shooting star cross and are gone in a few seconds {life}")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page.goto(BASE); page.wait_for_timeout(800)
    calm = page.evaluate("""(async () => {
      launchStreak(performance.now(), true); nextComet = nextShooting = 1;   // overdue
      await new Promise(r => setTimeout(r, 300)); return skyStreaks.length; })()""")
    ok(calm == 0, f"reduced motion: no comets or shooting stars ({calm})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_pilots_drish(b):
    print("two pilots: drish's device sees none of kathiir's")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script(KATHIIR_DATA)
    page.goto(BASE); page.wait_for_timeout(1500)
    ok(page.evaluate("pilot()") == "drish" and page.evaluate("localStorage.getItem('pilot')") is None, "a device with no setting is drish's, and nothing is stored for it")
    ok(page.evaluate("here && here.n") == "paris" and "seoul" not in page.evaluate("[...landedIn]"), "you're here / visited come from her flights only (not kathiir's newer one)")
    ok(page.evaluate("recentLegs.some(l => l.some(c => c.n === 'tokyo' || c.n === 'seoul'))") is False, "her recent-flights glow never includes kathiir's")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(1200)
    ok(page.locator("#hist-list [data-id='k1']").count() == 0 and "seoul" not in page.inner_text("#view-passes"), "her passes: no kathiir flight")
    page.click(".tab[data-view=map]"); page.wait_for_timeout(800)
    ok(not any(f[1] == "seoul" for f in page.evaluate("mapState.all.map(f => [f.from.n, f.to.n])")), "her map: no kathiir route")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(800)
    st = page.inner_text("#view-stats")
    ok("ethics" not in st and "seoul" not in st and "tokyo" not in st, "her stats: no kathiir module, flight or city")
    ok(page.inner_text("#app-version").startswith("version ") and "kathiir" not in page.inner_text("#app-version"), "her version line is unchanged (no pilot shown)")
    page.click(".tab[data-view=fly]")
    page.evaluate("openModuleMenu(false)"); page.wait_for_timeout(400)
    ml = page.inner_text("#module-list")
    ok("cardiology" in ml and "anatomy revision" in ml and "fsa drills" not in ml and "quantitative methods" not in ml, "her module list: hers + her own added, none of kathiir's")
    page.evaluate("closeModuleMenu()")
    fly_route(page, "london", "tokyo", "cardiology")
    page.click("#btn-pause"); page.wait_for_timeout(200); page.click("#btn-pause")
    page.click("[data-speed='10000']"); page.wait_for_timeout(6000)
    saved = page.evaluate("window.__saved")
    ok(len(saved) == 1 and "pilot" not in saved[0], "her landed flight is saved with no pilot field " + str(saved and sorted(saved[0].keys())))
    ok(saved and saved[0]["seq"] == 51, f"seq still counts everyone's flights (kathiir's newest is 50 → {saved and saved[0]['seq']})")
    ok(progress(page) == [], "her flights never write study-time progress")
    # her device: the hidden switch needs 5 quick taps, and "no" changes nothing
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(500)
    quiet_taps = []
    for _ in range(4):   # tapped from script, so a box that wrongly opened can't block the next tap
        page.evaluate("document.getElementById('app-version').click()"); quiet_taps.append(page.is_hidden("#confirm"))
    ok(all(quiet_taps), f"1 to 4 taps on the version line: nothing happens after any of them {quiet_taps}")
    page.click("#app-version"); page.wait_for_timeout(200)
    ok(page.is_visible("#confirm") and "kathiir" in page.inner_text("#confirm"), "5 taps: asks to switch this device to kathiir")
    page.click("#confirm-no"); page.wait_for_timeout(200)
    ok(page.evaluate("pilot()") == "drish" and page.evaluate("localStorage.getItem('pilot')") is None, "answering no leaves her device as it was")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_pilots_old_flight(b):
    print("two pilots: an in-progress flight from before two pilots stays drish's")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script("""if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('activeFlight', JSON.stringify({v:1, model:2, id:'old1', from:'london', to:'paris', module:'akt',
        startT:Date.now()-60000, virtMs:60000, lastT:Date.now(), speed:1, sped:false, paused:false, pausedAt:null, pausedMs:0})); }""")
    page.goto(BASE); page.wait_for_timeout(1200)
    ok(page.evaluate("flight && flight.pilot") == "drish", "an old in-progress flight (no pilot saved) resumes as drish's")
    ok(progress(page) == [], "and writes no progress")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_pilots_kathiir(b):
    print("two pilots: kathiir's device")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script(KATHIIR_DATA)
    page.goto(BASE + "?pilot=kathiir"); page.wait_for_timeout(1500)
    ok(page.evaluate("pilot()") == "kathiir" and page.evaluate("localStorage.getItem('pilot')") == "kathiir", "?pilot=kathiir makes this device kathiir's and remembers it")
    ok(page.evaluate("location.search") == "", "the link is tidied out of the address bar")
    ok(page.evaluate("here && here.n") == "seoul", "his 'you're here' is his own last landing")
    page.click(".tab[data-view=passes]"); page.wait_for_timeout(1200)
    ok(page.locator("#hist-list [data-id]").count() == 1 and page.locator("#hist-list [data-id='k1']").count() == 1, "his passes: only his flight")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(800)
    ok("cardiology" not in page.inner_text("#view-stats") and "ethics" in page.inner_text("#view-stats"), "his stats: his modules only")
    ok(page.inner_text("#app-version").endswith("· kathiir"), "his version line says kathiir")
    page.click(".tab[data-view=fly]")
    page.evaluate("openModuleMenu(false)"); page.wait_for_timeout(400)
    ml = page.inner_text("#module-list")
    ok("quantitative methods" in ml and "mock exam" in ml and "fsa drills" in ml and "cardiology" not in ml and "anatomy revision" not in ml,
       "his module list: cfa topics, practice and his own added; none of hers")
    page.fill("#module-new", "Kaplan  QBank"); page.press("#module-new", "Enter"); page.wait_for_timeout(300)
    ok(page.evaluate("window.__addedPilot") == ["kathiir"] and page.evaluate("sel.module") == "kaplan qbank", "a module he adds is saved as his")

    # study time so far reaches the dash before landing (progress/{flightId})
    fly_route(page, "london", "tokyo", "economics")
    pr = progress(page)
    ok(len(pr) == 1 and pr[0]["state"] == "flying" and pr[0]["realMin"] == 0 and pr[0]["id"] == page.evaluate("flight.id"), "takeoff: progress written (flying, 0 min)")
    ok(pr and pr[0]["module"] == "economics" and pr[0]["from"] == "london" and pr[0]["to"] == "tokyo", "progress carries route and module")
    page.evaluate("flight.startT -= 11 * 60000; tick()")
    ok(progress(page)[-1]["state"] == "flying" and progress(page)[-1]["realMin"] == 11, "every 10 minutes of study: progress updated (11 min)")
    n = len(progress(page)); page.evaluate("tick()")
    ok(len(progress(page)) == n, "not again until another 10 minutes")
    page.evaluate("flight.startT -= 109 * 60000")    # 2 hours studied
    page.click("#btn-pause"); page.wait_for_timeout(200)
    ok(progress(page)[-1]["state"] == "paused" and progress(page)[-1]["realMin"] == 120, f"pause after 2 h: progress says paused, 120 min {progress(page)[-1]}")
    page.evaluate("flight.pausedAt -= 24 * 3600000; flight.startT -= 24 * 3600000")    # paused for a day (it all happened a day earlier)
    page.click("#btn-pause"); page.wait_for_timeout(200)
    ok(progress(page)[-1]["state"] == "flying" and progress(page)[-1]["realMin"] == 120, "resume a day later: still 120 min (the pause isn't study time)")
    page.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); flight.startT -= 5 * 60000; document.dispatchEvent(new Event('visibilitychange'))")
    ok(progress(page)[-1]["realMin"] == 125, "going to the background: progress updated (125 min)")
    page.evaluate("delete document.hidden")
    # a flight keeps its pilot over a refresh even if the device's setting went
    page.evaluate("localStorage.removeItem('pilot')")
    page.reload(); page.wait_for_timeout(1500)
    ok(page.evaluate("pilot()") == "drish" and page.evaluate("flight && flight.pilot") == "kathiir", "after a refresh the flight is still kathiir's (it took off as his)")
    page.evaluate("localStorage.setItem('pilot', 'kathiir')")
    page.reload(); page.wait_for_timeout(1500)
    page.wait_for_timeout(1700)
    ok("while you were away" not in page.evaluate("pillTarget"), "a device that switched pilot doesn't count all of drish's flights as missed")
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(300)
    for _ in range(5): page.click("#app-version")
    page.wait_for_timeout(200)
    ok(page.is_hidden("#confirm") and "land or stop" in page.evaluate("pillTarget"), "no switching pilot mid-flight")
    page.click(".tab[data-view=fly]")
    page.click("#btn-stop"); page.click("#btn-stop"); page.wait_for_timeout(300)
    ok(progress(page)[-1]["state"] == "stopped" and progress(page)[-1]["realMin"] == 120, "stop: his study time still counts (progress says stopped, 120 min: the 5 min above was only in memory, not saved, so the refresh dropped it)")
    ok(page.evaluate("window.__saved") == [], "stop still saves no flight")
    fly_route(page, "london", "paris", "ethics")
    page.click("[data-speed='10000']"); page.wait_for_timeout(3000)
    saved = page.evaluate("window.__saved")
    ok(len(saved) == 1 and saved[0].get("pilot") == "kathiir" and saved[0]["seq"] == 51 and saved[0]["module"] == "ethics", "his landed flight is saved with pilot kathiir and seq over everyone's")
    ok("realMin" in saved[0] and "startedAt" in saved[0], "and has realMin and startedAt (the dash needs them)")
    ok(progress(page)[-1]["state"] == "landed" and progress(page)[-1]["id"] == saved[0]["id"], "landing: progress says landed")
    # "landed" only once the flight is saved: the dash hides "landed, but no flight" as deleted
    LAND = "(() => { flight.startT -= 90 * 60000; flight.virtMs = flight.totalMs; tick(); })()"
    def mine(page): return page.evaluate("(window.__progress || []).filter(x => x.id === flight.id)")
    page.evaluate("DB.realAdd = DB.addFlight; DB.addFlight = f => new Promise(res => { window.__finishSave = () => res(DB.realAdd(f)); }); flight = null; renderState()")
    fly_route(page, "london", "paris", "ethics")
    page.evaluate(LAND); page.wait_for_timeout(300)
    m = mine(page)
    ok(m[-1]["state"] == "flying" and m[-1]["realMin"] >= 90, f"landing, save still running: final minutes sent, not 'landed' yet {m[-1]}")
    page.evaluate("window.__finishSave()"); page.wait_for_timeout(300)
    ok(mine(page)[-1]["state"] == "landed" and mine(page)[-1]["realMin"] == m[-1]["realMin"], "once saved: progress says landed, same minutes")
    page.evaluate("DB.addFlight = async () => { throw new Error('refused (test)'); }; flight = null; renderState()")
    fly_route(page, "london", "paris", "ethics")
    page.evaluate(LAND); page.wait_for_timeout(300)
    m = mine(page)
    ok(m[-1]["realMin"] >= 90 and all(x["state"] != "landed" for x in m), "a save that fails never says landed, so the dash keeps the hours")
    page.evaluate("DB.addFlight = async f => { (window.__extra = window.__extra || []).push(f); throw new Error('refused (test)'); }; flight = null; renderState()")
    fly_route(page, "london", "paris", "ethics")
    page.evaluate(LAND); page.wait_for_timeout(300)
    ok(mine(page)[-1]["state"] == "landed", "refused because another tab already saved it: still ends as landed")
    page.evaluate("DB.addFlight = DB.realAdd; null")
    errs[:] = [e for e in errs if "refused (test)" not in e]
    page.click(".tab[data-view=stats]"); page.wait_for_timeout(300)
    for _ in range(5): page.click("#app-version")
    page.wait_for_timeout(200)
    ok(page.is_visible("#confirm") and "drish" in page.inner_text("#confirm-yes"), "his device: 5 taps offers switching back to drish")
    page.click("#confirm-yes"); page.wait_for_timeout(1500)
    ok(page.evaluate("pilot()") == "drish" and page.evaluate("localStorage.getItem('pilot')") is None, "switching back to drish removes the setting")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_pilots_planes(b):
    print("two pilots: each pilot's plane colour")
    # the colour in the middle of the plane, mid-atlantic, read from the canvas itself
    PIXEL = """([x, y]) => { const k = ctx.getTransform().a; return [...ctx.canvas.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3); }"""
    SPY = """(() => { const real = drawPlane; drawPlane = (x, y, ...rest) => { real(x, y, ...rest);
      window.__px = (%s)([x, y]); window.__glow = rest[1]; }; })()""" % PIXEL
    def near(a, z): return a and max(abs(i - j) for i, j in zip(a, z)) <= 6
    for who, query, rgb in [("drish", "", (47, 143, 78)), ("kathiir", "?pilot=kathiir", (255, 64, 87))]:
        ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900}, device_scale_factor=3)
        page.add_init_script(KATHIIR_DATA)
        page.goto(BASE + query); page.wait_for_timeout(1500)
        page.evaluate(SPY)
        fly_route(page, "london", "new york", "ethics")
        page.evaluate("flight.virtMs = flight.totalMs / 2; flight.lastT = Date.now()"); page.wait_for_timeout(1500)
        px = page.evaluate("window.__px")
        ok(near(px, rgb), f"{who}'s plane in flight is {rgb} (drawn {px})")
        ok("255,189,90" in (page.evaluate("window.__glow") or ""), f"{who}'s plane keeps the gold glow")
        page.click("#btn-pause"); page.wait_for_timeout(400)
        px = page.evaluate("window.__px")
        ok(near(px, (168, 183, 207)), f"{who}'s plane is still grey while paused (drawn {px})")
        page.click("#btn-stop"); page.click("#btn-stop"); page.wait_for_timeout(300)
        page.evaluate("window.__px = null")
        page.click(".tab[data-view=map]"); page.wait_for_timeout(800)
        page.evaluate("replaySpeed = 0.5; startReplay()"); page.wait_for_timeout(1250)
        px = page.evaluate("window.__px")
        ok(near(px, rgb), f"{who}'s map replay plane matches (drawn {px})")
        ok(not errs, "no console errors: " + str(errs))
        ctx.close()

def test_pilots_messages(b):
    print("two pilots: messages, stop button and you're here")
    # the message halfway through a phase (the flight's clock is put back afterwards)
    AT = """phase => { const g = flight.prof.segs.find(x => x.phase === phase), now = Date.now(), { virtMs, lastT } = flight;
      flight.virtMs = (g.t0 + g.T / 2) * 3600000; flight.lastT = now;
      const msg = bannerFor(now); flight.virtMs = virtMs; flight.lastT = lastT; return msg; }"""
    for who, query, stop, rgb in [("drish", "", "stop? it won’t be saved", (77, 181, 108)),
                                  ("kathiir", "?pilot=kathiir", "stop? will still save minutes in dash", (255, 64, 87))]:
        ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900}, device_scale_factor=3)
        page.add_init_script(KATHIIR_DATA)
        page.goto(BASE + query); page.wait_for_timeout(2500)
        dot = page.evaluate("""() => { const p = projectLL(here.lat, here.lng), k = ctx.getTransform().a;
          return [...ctx.getImageData(Math.round(p.sx * k), Math.round(p.sy * k), 1, 1).data].slice(0, 3); }""")
        ok(max(abs(i - j) for i, j in zip(dot, rgb)) <= 6, f"{who}'s you're-here dot is {rgb} (drawn {dot})")
        fly_route(page, "london", "new york", "ethics")
        ok(page.evaluate(AT, "landing") == page.evaluate("LANDED_MSG"), "touchdown already shows the landed message, so it never changes on landing")
        ok(page.evaluate(AT, "descent") == "starting our descent. almost there", "descent message")
        page.click("#btn-stop")
        ok(page.inner_text("#btn-stop") == stop, f"{who}'s stop button asks: {page.inner_text('#btn-stop')}")
        ok(page.evaluate("(b => b.scrollWidth <= b.clientWidth && b.scrollHeight <= b.clientHeight)(document.getElementById('btn-stop'))"), "and the words fit the button")
        ok(not errs, "no console errors: " + str(errs))
        ctx.close()

# ── live planes: the other pilot ──────────────────────
# the fake database keeps what this device writes in __live, and __push(doc) is the other
# pilot's flight changing. tests/live_two.py does the same with the real database code and rules.
def live(page): return page.evaluate("window.__live || []")
def push(page, state="flying", frm="london", to="new york", fid="o1", ago=0, virt=0, speed=1, start=None, fresh=True):
    """their flight, last changed `ago` ms ago (and taken off then, unless `start` ms ago is given)"""
    page.evaluate(f"""window.__push({{ flightId: '{fid}', from: '{frm}', to: '{to}', startedAt: Date.now() - {ago if start is None else start},
      virtMs: {virt}, lastT: Date.now() - {ago}, speed: {speed}, state: '{state}' }}, {json.dumps(fresh)})""")
def place(page):
    return page.evaluate("""(() => { const p = otherPlace(Date.now());
      return p && { from: p.from && p.from.n, to: p.to && p.to.n, city: p.city && p.city.n, frac: p.frac, paused: p.paused }; })()""")
HOUR = 3600000
SPY_OTHER = """(() => { window.__planes = []; const real = drawPlane; drawPlane = (x, y, ang, glow, fill) => { real(x, y, ang, glow, fill); window.__planes.push(fill); window.__at = [x, y]; };
  window.__tags = []; const label = drawLabel; drawLabel = (text, ...r) => { label(text, ...r); window.__tags.push(text); };
  window.__chimes = []; playChime = type => { window.__chimes.push(type); };
  const sky = drawSky; drawSky = t => { window.__frame = [window.__planes, window.__tags]; window.__planes = []; window.__tags = []; sky(t); }; })()"""
def drawn(page):   # one whole, fresh frame: the planes in drawing order, and the words on the globe
    return page.evaluate("""new Promise(done => { let n = 4; const next = () => --n ? requestAnimationFrame(next) : done(window.__frame || [[], []]); next(); })""")

def test_live_writes(b):
    print("live planes: what each device writes")
    for who, query in [("drish", ""), ("kathiir", "?pilot=kathiir")]:
        ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
        page.goto(BASE + query); page.wait_for_timeout(1200)
        ok(live(page) == [], f"{who}: nothing written before takeoff")
        fly_route(page, "london", "tokyo", "economics")
        w = live(page)
        ok(len(w) == 1 and w[0][0] == who and w[0][1]["state"] == "flying" and w[0][1]["flightId"] == page.evaluate("flight.id"), f"{who}: takeoff writes live/{who} once")
        ok(set(w[0][1]) == {"flightId", "from", "to", "startedAt", "virtMs", "lastT", "speed", "state"}, "the route and the clock only, never the module")
        page.click("[data-speed='100']")
        ok(len(live(page)) == 2 and live(page)[-1][1]["speed"] == 100, "speed change written")
        page.click("#btn-pause"); page.wait_for_timeout(150)
        ok(live(page)[-1][1]["state"] == "paused", "pause written")
        page.click("[data-speed='1']")
        ok(live(page)[-1][1]["state"] == "paused" and live(page)[-1][1]["speed"] == 1, "a speed change while paused stays paused")
        page.click("#btn-pause"); page.wait_for_timeout(150)
        ok(live(page)[-1][1]["state"] == "flying", "resume written")
        n = len(live(page)); page.wait_for_timeout(1500)
        ok(len(live(page)) == n, "nothing written just because time passes")
        page.reload(); page.wait_for_timeout(1200)
        ok([x[1]["state"] for x in live(page)] == ["flying"], "a refresh mid-flight writes it once more")
        page.click("#btn-stop"); page.click("#btn-stop")
        ok(live(page)[-1][1]["state"] == "stopped", "stop written")
        page.evaluate("DB.realAdd = DB.addFlight; DB.addFlight = f => new Promise(res => { window.__finishSave = () => res(DB.realAdd(f)); }); null")
        fly_route(page, "london", "paris", "economics")
        page.evaluate("flight.virtMs = flight.totalMs + 1; tick()"); page.wait_for_timeout(300)
        ok(live(page)[-1][1]["state"] == "flying", "landing, save still running: not 'landed' yet")
        page.evaluate("window.__finishSave()"); page.wait_for_timeout(300)
        ok(live(page)[-1][1]["state"] == "landed" and live(page)[-1][0] == who, "'landed' once it's saved")
        ok(bool(progress(page)) == (who == "kathiir"), "only kathiir's flights write study time for the dash")
        ok(not errs, "no console errors: " + str(errs))
        ctx.close()

def test_live_place(b):
    print("live planes: where the other plane is")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.add_init_script(KATHIIR_DATA)
    page.goto(BASE); page.wait_for_timeout(1500)
    ok(page.evaluate("window.__watching") == "kathiir", "drish's device follows kathiir")
    ok(place(page)["city"] == "seoul", "not flying: parked where kathiir last landed")
    total = page.evaluate("routeMs(routeKm(findCity('london'), findCity('new york')))")
    want = page.evaluate("profileAt(buildProfile(routeKm(findCity('london'), findCity('new york'))), 2 * 3600000).frac")
    push(page, ago=2 * HOUR)
    ok(abs(place(page)["frac"] - want) < 1e-4, "2 h after takeoff at 1x: the same spot as the flight's own profile gives")
    push(page, ago=HOUR, virt=HOUR)
    ok(abs(place(page)["frac"] - want) < 1e-4, "1 h flown before the last change + 1 h since: the same")
    push(page, ago=72000, speed=100)
    ok(abs(place(page)["frac"] - want) < 1e-3, "72 s at 100x: the same")
    push(page, state="paused", ago=30 * HOUR, virt=2 * HOUR)
    p = place(page); ok(abs(p["frac"] - want) < 1e-4 and p["paused"], "paused since yesterday: still there")
    push(page, ago=-5 * 60000, virt=2 * HOUR)
    ok(place(page)["frac"] >= want - 1e-9, "their clock 5 minutes ahead: never drawn behind where they said they were")
    push(page, ago=total + HOUR)
    ok(place(page)["city"] == "new york", "landing never reported: parked where it was going")
    push(page, ago=total + 25 * HOUR)
    ok(place(page)["city"] == "seoul", "a day after that: back to the last saved landing")
    push(page); push(page, state="stopped", virt=HOUR)
    ok(place(page)["city"] == "seoul", "stopped: back where kathiir was")
    push(page, fid="o2"); push(page, state="landed", fid="o2", virt=total)
    ok(place(page)["city"] == "new york", "landed: parked there at once, even if the flight list is a moment behind")
    page.evaluate("window.__flightsNow([...window.__extra, {id:'k2', seq:60, from:'seoul', to:'lima', pilot:'kathiir'}, {id:'h9', seq:70, from:'rome', to:'cairo'}])")
    ok(place(page)["city"] == "lima", "a flight saved on any device moves them at once (and hers are ignored)")
    page.evaluate("window.__flightsNow()")
    ok(place(page)["city"] == "seoul", "deleted again: straight back, no refresh needed")
    push(page, to="atlantis")
    ok(place(page)["city"] == "seoul", "an unknown city is ignored")
    page.evaluate("other.last = null; window.__push(null)")
    ok(place(page) is None, "never flown: no plane")
    page.wait_for_timeout(100)
    ok(page.is_hidden("#btn-other"), "and no rim button")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_live_draw(b):
    print("live planes: drawing and the rim button")
    for who, query, name, rgb, lands in [("drish", "", "kathiir", "#ff4057", "seoul"), ("kathiir", "?pilot=kathiir", "drish", "#2f8f4e", "paris")]:
        ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
        page.add_init_script(KATHIIR_DATA)
        page.goto(BASE + query); page.wait_for_timeout(1800)
        page.evaluate(SPY_OTHER)
        page.evaluate(f"cam.auto = null; const s_ = viewCentredOn(ll2xyz(findCity('{lands}').lat, findCity('{lands}').lng), 1); rotX = s_.rotX; rotY = s_.rotY")
        planes, tags = drawn(page)
        ok(planes == [rgb] and f"{name}’s here" in tags and lands in tags, f"{who} sees {name} parked in {lands}, in {name}'s colour {planes}")
        spot = page.evaluate(f"(() => {{ const p = projectLL(findCity('{lands}').lat, findCity('{lands}').lng); return Math.hypot(p.sx - window.__at[0], p.sy - window.__at[1]); }})()")
        ok(spot < 0.01, f"standing exactly on the city, not beside it ({spot:.3f}px)")
        ok(page.is_hidden("#btn-other"), "in view: no rim button")
        page.evaluate("rotY += Math.PI; rotX = -rotX"); planes, tags = drawn(page)
        ok(planes == [] and f"{name}’s here" not in tags and page.is_visible("#btn-other"), "round the back: no plane, a rim button instead")
        home = page.evaluate("here.n")
        page.evaluate("cam.auto = null; const h_ = viewCentredOn(ll2xyz(here.lat, here.lng), 1); rotX = h_.rotX; rotY = h_.rotY"); drawn(page)
        ok(page.is_hidden("#btn-mine"), f"{who} parked in {home}, in view: no button for yourself")
        page.evaluate("rotY += Math.PI; rotX = -rotX"); drawn(page)
        ok(page.is_visible("#btn-mine"), "parked round the back: a button for yourself too")
        page.click("#btn-mine"); page.wait_for_timeout(2500)
        off = page.evaluate("(() => { const p = projectLL(here.lat, here.lng); return Math.hypot(p.sx - CX, p.sy - CY); })()")
        ok(off < 5 and page.is_hidden("#btn-mine"), f"tapping it turns the globe to {home} ({off:.1f}px from the centre)")
        page.evaluate(f"cam.auto = null; const b_ = viewCentredOn(ll2xyz(findCity('{lands}').lat, findCity('{lands}').lng), 1); rotX = -b_.rotX; rotY = b_.rotY + Math.PI")
        page.evaluate("rotY += 0.6"); drawn(page)
        r = page.evaluate("(() => { const r = document.getElementById('btn-other').getBoundingClientRect(); return [Math.hypot(r.x + r.width / 2 - CX, r.y + r.height / 2 - CY) / baseR, r.width]; })()")
        ok(0.99 < r[0] < 1.05 and r[1] >= 44, f"it sits on the globe's rim and is big enough to tap {r}")
        side = page.evaluate(f"(() => {{ const r = document.getElementById('btn-other').getBoundingClientRect(), p = projectLL(findCity('{lands}').lat, findCity('{lands}').lng); return Math.cos(Math.atan2(r.y + 22 - CY, r.x + 22 - CX) - Math.atan2(p.sy - CY, p.sx - CX)); }})()")
        ok(side > 0.999, f"on the side {name} is nearest to ({side:.4f})")
        page.click("#btn-other"); page.wait_for_timeout(2500)
        planes, _ = drawn(page)
        off = page.evaluate(f"(() => {{ const p = projectLL(findCity('{lands}').lat, findCity('{lands}').lng); return Math.hypot(p.sx - CX, p.sy - CY); }})()")
        ok(planes == [rgb] and off < 5 and page.is_hidden("#btn-other"), f"tapping it turns the globe to {name} ({off:.1f}px from the centre)")
        push(page, ago=3 * HOUR); page.evaluate("cam.auto = null; const v_ = viewCentredOn(ll2xyz(50, -40), 1); rotX = v_.rotX; rotY = v_.rotY")
        planes, tags = drawn(page)
        ok(planes == [rgb] and f"{name} → new york" in tags, "in the air: plane and where it's going")
        push(page, state="stopped", virt=3 * HOUR); planes, tags = drawn(page)
        ok(planes[:1] == [rgb] and page.evaluate("!!other.ghost && other.ghost.moved"), "stopped: the plane fades from where it was, rather than jumping")
        page.wait_for_timeout(1100); planes, tags = drawn(page)
        ok(not page.evaluate("other.ghost") and f"{name} → new york" not in tags, "and is gone from there a second later")
        push(page, state="paused", virt=3 * HOUR); page.wait_for_timeout(100); planes, tags = drawn(page)
        ok(planes == ["#a8b7cf"] and f"{name} · paused" in tags, "paused: grey, and says so")
        push(page, ago=3 * HOUR)
        fly_route(page, "paris", "toronto", "ethics"); page.evaluate("flight.virtMs = 3 * 3600000; flight.lastT = Date.now()"); page.wait_for_timeout(2500)
        planes, _ = drawn(page)
        ok(planes == [rgb, page.evaluate("PLANE_COLOURS[pilot()]")], f"both in the air: {name}'s first, so {who}'s own is on top {planes}")
        # her own plane round the back: a button too, clear of the other one
        page.evaluate("cam.auto = null; cam.lastInteract = performance.now(); setZoom(1); cam.tZoom = 1; rotY += Math.PI; rotX = -rotX"); drawn(page)
        gap = page.evaluate("(() => { const [a, b] = ['btn-mine', 'btn-other'].map(i => document.getElementById(i).getBoundingClientRect()); return Math.hypot(a.x - b.x, a.y - b.y); })()")
        ok(page.is_visible("#btn-mine") and page.is_visible("#btn-other") and gap > 30, f"both round the back: a button each, side by side ({gap:.0f}px apart)")
        push(page, frm="paris", to="toronto", state="paused", virt=3 * HOUR); page.wait_for_timeout(1100)   # the very same spot
        page.evaluate("cam.auto = null; const w_ = viewCentredOn(placeOf(ownPlace(Date.now())).map(v => -v), 1); rotX = w_.rotX + 0.4; rotY = w_.rotY + 0.4"); drawn(page)
        gap = page.evaluate("(() => { const [a, b] = ['btn-mine', 'btn-other'].map(i => document.getElementById(i).getBoundingClientRect()); return Math.hypot(a.x - b.x, a.y - b.y); })()")
        ok(page.is_visible("#btn-mine") and gap > 30, f"flying together, still a button each ({gap:.0f}px apart)")
        push(page, ago=3 * HOUR)
        ok(page.evaluate("getComputedStyle(document.getElementById('btn-mine')).color") == page.evaluate("(() => { const e = document.createElement('i'); e.style.color = HERE_COLOURS[pilot()]; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })()"), f"{who}'s own in {who}'s colour")
        page.click("#btn-mine"); page.wait_for_timeout(2500)
        off = page.evaluate("(() => { const p = project(...placeOf(ownPlace(Date.now()))); return Math.hypot(p.sx - CX, p.sy - CY); })()")
        ok(off < 5 and page.is_hidden("#btn-mine"), f"tapping it turns the globe to your own plane ({off:.1f}px from the centre)")
        page.click(".tab[data-view=map]"); page.wait_for_timeout(600)
        planes, _ = drawn(page)
        ok(planes == [] and page.is_hidden("#btn-mine") and page.is_hidden("#btn-other"), "the map tab stays clear of it")
        ok(not errs, "no console errors: " + str(errs))
        ctx.close()

def test_live_tilt(b):
    print("planes lie flat on the globe")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1200)
    r = page.evaluate("""(() => { cam.auto = null; const out = { nose: 0, face: 0, thin: 9, wide: 0 };
      let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 400; i++) {
        const c = CITIES[Math.floor(rnd() * CITIES.length)], d = CITIES[Math.floor(rnd() * CITIES.length)];
        if (c === d || routeKm(c, d) > 15000) continue;
        const a = ll2xyz(c.lat, c.lng), b = ll2xyz(d.lat, d.lng), prog = 0.05 + 0.9 * rnd(), P = slerp(a, b, prog);
        const face = viewCentredOn(P, 1); rotX = face.rotX; rotY = face.rotY;
        const flat = planePose(a, b, prog), size = m => { const [p, q, u, v] = m, t = p*p+q*q+u*u+v*v, det = p*v - q*u, k = Math.sqrt(Math.max(0, t*t/4 - det*det)); return [Math.sqrt(Math.max(0, t/2 - k)), Math.sqrt(t/2 + k)]; };
        if (project(...P).z > 0.9999) out.face = Math.max(out.face, 1 - size(flat)[0], size(flat)[1] - 1);     // straight above: undistorted
        rotX = clamp(rotX + (rnd() - 0.5) * 2, -1.4, 1.4); rotY += (rnd() - 0.5) * 2.6;
        const z = project(...P).z; if (z < 0.02) continue;
        const m = planePose(a, b, prog), [lo, hi] = size(m); out.thin = Math.min(out.thin, lo); out.wide = Math.max(out.wide, hi);
        if (z > 0.55) { const p = project(...P), q = project(...slerp(a, b, prog + 0.002)); out.nose = Math.max(out.nose, Math.abs(wrapAngle(Math.atan2(m[1], m[0]) - Math.atan2(q.sy - p.sy, q.sx - p.sx)))); }
      } return out; })()""")
    ok(r["face"] < 0.01, f"seen from straight above, the plane keeps its shape ({r['face']:.4f})")
    ok(r["nose"] < 0.05, f"its nose points along the route ({r['nose']:.4f} rad at worst)")
    ok(r["thin"] > 0.49 and r["wide"] < 1.01, f"near the edge it flattens, but never past half ({r['thin']:.2f}) or bigger than normal ({r['wide']:.2f})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_live_news(b):
    print("live planes: takeoff message and chime")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(1200)
    page.evaluate(SPY_OTHER)
    pill = lambda: page.evaluate("pillTarget")
    chimes = lambda: page.evaluate("window.__chimes.splice(0)")
    base = pill()
    push(page, fresh=False)
    ok(pill() == base and chimes() == [], "an old copy from this device isn't news")
    push(page)
    ok(pill() == "kathiir took off for new york ✈" and chimes() == ["other"], "takeoff: message and chime")
    x, y, _ = city_xy(page, "madrid"); page.evaluate("onCityTap(findCity('madrid'))")
    ok(pill() == "kathiir took off for new york ✈", "it stays up while she picks a city")
    page.wait_for_timeout(8300)
    ok(pill() == "now pick where you’re flying to" and not page.evaluate("document.body.classList.contains('has-note')"), "then the usual message is back, up to date")
    push(page, state="paused", virt=1000); push(page, virt=1000)
    ok("kathiir" not in pill() and chimes() == [], "pause and resume say nothing")
    page.click(".tab[data-view=stats]"); push(page, fid="o2", to="seoul"); page.wait_for_timeout(700)
    ok(pill() == "kathiir took off for seoul ✈" and page.evaluate("getComputedStyle(pillEl).opacity") == "1", "shows on the stats tab too")
    chimes(); page.click(".tab[data-view=fly]")
    fly_route(page, "london", "tokyo", "cardiology"); chimes()
    push(page, fid="o3", to="rome")
    ok(pill() == "kathiir took off for rome ✈" and chimes() == [], "she's mid-flight: message, no chime")
    page.click("#btn-pause"); push(page, fid="o4", to="madrid")
    ok(pill() == "kathiir took off for madrid ✈" and chimes() == [], "or paused: the same")
    page.click("#btn-stop"); page.click("#btn-stop"); chimes()
    push(page, state="stopped", fid="o4", to="madrid"); push(page, state="stopped", fid="o5", to="cairo")
    ok("cairo" not in pill() and chimes() == [], "a stopped flight is never announced")
    HIDE = "Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); null"
    page.evaluate(HIDE); push(page, fid="o6", to="delhi", ago=10 * 60000)
    ok("delhi" not in pill(), "app in the background: waits")
    page.evaluate("delete document.hidden; onReturn()")
    page.wait_for_timeout(1700)
    ok(pill() == "kathiir is on the way to delhi ✈" and chimes() == [], "on coming back: on the way, no chime")
    page.evaluate(HIDE); push(page, state="landed", fid="o7", to="lima", ago=HOUR, start=5 * HOUR); theirs(page, ("o7", "lima")); page.evaluate("delete document.hidden; onReturn()"); page.wait_for_timeout(1700)
    ok(pill() == "kathiir flew to lima while you were away", "landed meanwhile: flew there while you were away")
    push(page, state="landed", fid="o8", to="cairo", ago=26 * HOUR, start=30 * HOUR)
    ok("cairo" not in pill(), "older than a day: not mentioned")
    push(page, state="landed", fid="o9", to="perth", ago=0, start=5000)
    ok(pill() == "kathiir landed in perth 🎉" and chimes() == ["other"], "a whole flight in seconds (test speeds): just the landing")
    # landings
    push(page, fid="p1", to="cairo", ago=0, start=HOUR); chimes(); page.wait_for_timeout(1700)
    ok("cairo" in pill(), "(in the air)")
    push(page, state="landed", fid="p1", to="cairo", ago=1000, start=HOUR)
    ok(pill() == "kathiir landed in cairo 🎉" and chimes() == ["other"], "landing: message and chime")
    page.evaluate("showNote('x')"); push(page, state="landed", fid="p1", to="cairo", ago=2000, start=HOUR)
    ok(pill() == "x" and chimes() == [], "once per landing")
    fly_route(page, "london", "tokyo", "cardiology"); push(page, fid="p2", to="lima"); chimes()
    push(page, state="landed", fid="p2", to="lima", ago=0, start=HOUR)
    ok(pill() == "kathiir landed in lima 🎉" and chimes() == [], "landing while she's mid-flight: message, no chime")
    page.click("#btn-stop"); page.click("#btn-stop"); chimes()
    push(page, fid="p3", to="delhi"); page.evaluate(HIDE); push(page, state="landed", fid="p3", to="delhi", ago=HOUR, start=3 * HOUR); theirs(page, ("o7", "lima"), ("p3", "delhi"))
    ok("landed" not in pill(), "landed while her app is in the background: waits")
    chimes(); page.evaluate("delete document.hidden; onReturn()"); page.wait_for_timeout(1700)
    ok(pill() == "kathiir has landed in delhi" and chimes() == [], "then says so when she's back, no chime")
    push(page, fid="p4", to="rome"); push(page, state="stopped", fid="p4", to="rome")
    ok(pill() == "kathiir took off for rome ✈", "a stop after takeoff says nothing")
    ctx.add_init_script("window.__liveNow = window.__liveNow || { flightId: 'p4', from: 'london', to: 'rome', startedAt: Date.now() - 7200000, virtMs: 1, lastT: Date.now() - 3600000, speed: 1, state: 'landed' };")
    page.reload(); page.wait_for_timeout(1500)
    ok("rome" not in pill(), "after a reload, an old landing whose takeoff was told isn't brought up again")
    ctx.add_init_script("localStorage.setItem('otherSeen', 'o9');")
    ctx.add_init_script("window.__liveNow = { flightId: 'o9', from: 'london', to: 'perth', startedAt: Date.now() - 5000, virtMs: 0, lastT: Date.now(), speed: 1, state: 'flying' };")
    page.reload(); page.wait_for_timeout(1500)
    ok("perth" not in pill(), "once per flight, even after a refresh")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def theirs(page, *fl, mins_ago=60, fresh=True):   # kathiir's saved flights, oldest first: (id, destination)
    rows = [{"id": i, "seq": 100 + n, "from": "london", "to": to, "km": 1, "pilot": "kathiir", "date": "01/01/2027"} for n, (i, to) in enumerate(fl)]
    page.evaluate(f"(() => {{ const e = new Date(Date.now() - {mins_ago} * 60000).toISOString(); window.__flightsNow({json.dumps(rows)}.map(f => ({{ ...f, endedAt: e }})), {json.dumps(fresh)}); }})()")

def test_live_missed(b):
    print("live planes: what you missed")
    ctx, page, errs = new_page(b, viewport={"width": 1440, "height": 900})
    page.goto(BASE); page.wait_for_timeout(2900)
    page.evaluate(SPY_OTHER)
    pill = lambda: page.evaluate("pillTarget")
    chimes = lambda: page.evaluate("window.__chimes.splice(0)")
    def away(*fl, live=None):   # the app goes to the back, things happen, it comes to the front
        page.evaluate("showNote('x'); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); null")
        if live: push(page, **live)
        theirs(page, *fl); page.wait_for_timeout(1700)
        early = pill()
        page.evaluate("delete document.hidden; onReturn()"); page.wait_for_timeout(1700)
        ok(early == "x" and chimes() == [], "(silent, and nothing until the app is looked at)")
        return pill()
    F = [("a", "seoul"), ("b", "tokyo"), ("c", "lima"), ("d", "rome"), ("e", "cairo")]
    down = lambda i, **k: dict(state="landed", fid=F[i][0], to=F[i][1], ago=HOUR, start=3 * HOUR, **k)
    page.evaluate("localStorage.removeItem('otherKnown:kathiir'); other.known = null")
    ok(away(*F[:2], live=down(1)) == "kathiir flew to tokyo while you were away", "first time on this version: just the latest, as before")
    ok(away(*F[:2]) == "x", "looking again: nothing new")
    ok(away(*F[:3], live=down(2)) == "kathiir flew to lima while you were away", "one flight")
    ok(away(*F[:5], live=down(4)) == "kathiir flew to rome and cairo while you were away", "two flights: both named")
    ok(away(live=dict(state="stopped", fid="s0", to="madrid")) == "x", "flights deleted: nothing")
    ok(away(*F[:4], live=down(3)) == "kathiir flew 4 times while you were away, now in rome", "three or more: how many, and where now")
    ok(away(*F[:5], live=dict(fid="f", to="delhi", ago=HOUR)) == "kathiir flew to cairo while you were away, now on the way to delhi ✈", "one, and in the air again")
    ok(away(live=dict(fid="f", to="delhi", ago=HOUR)) == "x", "the one in the air was told: not again")
    ok(away(*F[:2], live=dict(fid="g", to="delhi", ago=HOUR)) == "kathiir flew twice while you were away, now on the way to delhi ✈", "two, and in the air")
    ok(away(*F, live=dict(fid="g", to="delhi", ago=HOUR)) == "kathiir flew 3 times while you were away, now on the way to delhi ✈", "three, and in the air")
    ok(away(*F, ("h", "perth"), live=dict(state="stopped", fid="i", to="madrid", ago=60000)) == "kathiir flew to perth while you were away", "then a stopped one: the landing is told, the stop isn't")
    ok(away(*F, ("h", "perth"), ("j", "bangkok"), ("k", "bangkok")) == "kathiir flew to bangkok twice while you were away", "the same city twice")
    ok(away(*F, ("h", "perth"), ("j", "bangkok"), ("new", "lisbon")) == "kathiir flew to lisbon while you were away", "one deleted, and the next took its number: still counted")
    # with the app open
    page.evaluate("showNote('x')"); push(page, fid="m", to="cairo", ago=0, start=HOUR); chimes()
    theirs(page, *F, ("h", "perth"), ("m", "cairo"), mins_ago=0); page.wait_for_timeout(2500)
    ok(pill() == "x", "saved, but its landing news is a moment behind: waits for it")
    push(page, state="landed", fid="m", to="cairo", ago=0, start=HOUR)
    ok(pill() == "kathiir landed in cairo 🎉" and chimes() == ["other"], "then the usual landing message")
    page.evaluate("showNote('x')"); page.wait_for_timeout(3200)
    ok(pill() == "x", "and it isn't counted as missed as well")
    theirs(page, *F, ("h", "perth"), ("m", "cairo"), ("n", "toronto"), fresh=False); page.wait_for_timeout(1700)
    ok(pill() == "x", "this device's own old copy isn't news")
    # closed and opened again, days later
    known = page.evaluate("localStorage.getItem('otherKnown:kathiir')")
    ok(json.loads(known) == [f[0] for f in F] + ["h", "m"], f"what this device knows is kept {known}")
    rows = [dict(id=i, seq=s, pilot="kathiir", to=t, endedAt="2026-11-01T10:00:00Z", date="01/11/2026", km=1, **{"from": "london"}) for s, (i, t) in enumerate([*F, ("h", "perth"), ("m", "cairo"), ("n", "toronto"), ("o", "seoul"), ("p", "tokyo")], 100)]
    ctx.add_init_script(f"window.__extra = {json.dumps(rows)};")
    page.reload(); page.wait_for_timeout(3200)
    ok(pill() == "kathiir flew 3 times while you were away, now in tokyo", "closed for weeks: everything since, however long ago")
    page.reload(); page.wait_for_timeout(3200)
    ok("while you were away" not in pill(), "opened again: told once")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

def test_live_iphone(b):
    print("live planes: iphone")
    ctx, page, errs = new_page(b, viewport={"width": 393, "height": 852}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page.add_init_script(KATHIIR_DATA)
    page.goto(BASE); page.wait_for_timeout(1800)
    page.evaluate("cam.auto = null; const s_ = viewCentredOn(ll2xyz(findCity('seoul').lat, findCity('seoul').lng), 2); rotX = s_.rotX; rotY = s_.rotY; setZoom(2); cam.tZoom = 2")
    page.wait_for_timeout(300)
    push(page, frm="tokyo", to="beijing", ago=HOUR)   # flying among the names
    page.wait_for_timeout(1300)
    hit = page.evaluate("labelBoxes.filter(b => otherBoxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)).map(b => b.c.n)")
    ok(page.evaluate("otherBoxes.length") == 2 and page.evaluate("labelBoxes.length") > 3 and hit == [], f"no city name is written over the plane or its tag {hit}")
    page.evaluate("setZoom(1); cam.tZoom = 1")
    worst = 0
    page.evaluate("cam.auto = null; rotY += Math.PI")
    for _ in range(12):   # all the way round: the button never leaves the screen or gets under the panel
        page.evaluate("rotY += 0.26; cam.auto = null"); drawn(page)
        if page.is_hidden("#btn-other"): continue
        worst = max(worst, page.evaluate("(() => { const r = document.getElementById('btn-other').getBoundingClientRect(), d = 9; return Math.max(-(r.x + d), r.right - d - innerWidth, r.bottom - d - panelEl.getBoundingClientRect().top); })()"))
    ok(worst <= 0, f"the rim button stays on screen and off the panel ({worst})")
    ok(not errs, "no console errors: " + str(errs))
    ctx.close()

# ── running them ──────────────────────────────────────────
#   behaviour.py                  every group, WORKERS at a time, slowest first
#   behaviour.py pilots map       only the groups with "pilots" or "map" in their name
#   behaviour.py --list           the group names
# Each group runs in its own process (this file again, with --one). A group that crashes, or
# stops before its last line, counts as a failure.
# Some checks are about timing, so a group that fails on a busy Mac is run once more on its own;
# it's named at the end either way. A real fault fails both times.
WORKERS = 4
DONE = "[group finished]"
GROUPS = {n[5:]: f for n, f in list(globals().items()) if n.startswith("test_")}

def run_one(name):
    with sync_playwright() as p:
        b = p.webkit.launch()
        GROUPS[name](b)
        b.close()
    print(DONE)

def run_group(name):
    t0 = time.time()
    r = subprocess.run([sys.executable, __file__, "--one", name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return r.stdout, r.returncode == 0 and DONE in r.stdout, time.time() - t0

def waits(name):   # its fixed waits add up to roughly how long it takes
    return sum(int(ms) for ms in re.findall(r"wait_for_timeout\((\d+)\)", inspect.getsource(GROUPS[name])))

def main(args):
    if args[:1] == ["--one"]: return run_one(args[1])
    if args == ["--list"]: return print("\n".join(GROUPS))
    unknown = [a for a in args if not any(a in n for n in GROUPS)]
    if unknown: sys.exit(f"no group matches {', '.join(unknown)}. groups: {', '.join(GROUPS)}")
    names = sorted((n for n in GROUPS if not args or any(a in n for a in args)), key=waits, reverse=True)
    t0, passed, bad, retry, slips = time.time(), 0, [], [], []
    with ThreadPoolExecutor(WORKERS) as pool:
        for job in as_completed(jobs := {pool.submit(run_group, n): n for n in names}):
            name, (text, finished, secs) = jobs[job], job.result()
            n_fail = text.count("  FAIL ")
            if n_fail or not finished: retry.append(name)
            else: passed += text.count("  PASS ")
            print(f"\n━━ {name} · {secs:.0f} s\n" + text.replace(DONE + "\n", ""), end="", flush=True)
    for name in retry:
        text, finished, secs = run_group(name)
        n_fail = text.count("  FAIL ")
        passed += text.count("  PASS ")
        if n_fail or not finished: bad.append(f"{name} ({n_fail} failed{'' if finished else ', CRASHED'})")
        else: slips.append(name)
        print(f"\n━━ {name}, again on its own · {secs:.0f} s\n" + text.replace(DONE + "\n", ""), end="", flush=True)
    if slips: print(f"\nfailed at first, passed on their own (timing): {', '.join(slips)}")
    print(f"\n{len(names)} of {len(GROUPS)} groups · {passed} checks passed · {time.time() - t0:.0f} s")
    print("ALL PASSED" if not bad else "FAILED: " + "; ".join(bad))
    sys.exit(1 if bad else 0)

if __name__ == "__main__": main(sys.argv[1:])
