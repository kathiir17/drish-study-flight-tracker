# Try the app as both pilots at once, on this Mac only.
#
#   python3 tests/preview.py            opens drish and kathiir side by side in the browser; ctrl+c ends it
#   python3 tests/preview.py --no-open  just prints the two links
#   python3 tests/preview.py --trip-now  the stats tab's shared trip has already set off
#
# It runs the real app, the real db.js and the real firestore.rules, but against Google's local
# Firestore emulator, filled with made-up flights. Nothing here can reach the live database or
# kathiir's dash: db.js is pointed at a "demo-" project (never a real one) on this Mac, and if that
# can't be done the preview refuses to start. Every run starts from the same made-up flights.
# The browser keeps who's flying per address, which is why the two links differ.
# Needs the firebase command and java (both installed for ~/code/kdot-hub).
import datetime, functools, http.server, json, os, pathlib, signal, socket, subprocess, sys, tempfile, threading, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB, FIRE, HUB, LOG = 8002, 8085, 4415, 4515      # clear of 8000/8001/8765 and of kdot-hub's emulators

def stamp(d): return d.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")
def value(v):
    if isinstance(v, datetime.datetime): return {"timestampValue": stamp(v)}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    return {"nullValue": None} if v is None else {"stringValue": v}

class Preview:
    def __init__(self, web=WEB, fire=FIRE, hub=HUB, log=LOG):
        self.web, self.fire, self.hub, self.log = web, fire, hub, log
        self.project = f"demo-study-flight-{int(time.time())}"   # new each run, so no old copies in the browser
        self.drish, self.kathiir = f"http://127.0.0.1:{web}/", f"http://localhost:{web}/?pilot=kathiir"
        self.emulator = self.server = None

    def db_js(self):
        s = (ROOT / "db.js").read_text()
        for old, new in [
            ('projectId: "drish-flight-study-tracker"', f'projectId: "{self.project}"'),
            ("  initializeFirestore,", "  connectFirestoreEmulator, initializeFirestore,"),
            ('const flights = collection(db, "flights");',
             f'connectFirestoreEmulator(db, "127.0.0.1", {self.fire});\nconst flights = collection(db, "flights");'),
            # tell this script how long each change took to arrive, and whether the window could be seen
            ("    const d = snap.exists() ? snap.data() : null;\n    cb(", '''    const d = snap.exists() ? snap.data() : null;
    if (d && d.updatedAt.toMillis() > performance.timeOrigin && d.updatedAt.toMillis() !== window.__timed) {
      window.__timed = d.updatedAt.toMillis();
      fetch("/__lag?" + new URLSearchParams({ who, state: d.state, to: d.to, ms: Date.now() - window.__timed, hidden: document.hidden, focus: document.hasFocus(), open: Math.round(performance.now() / 1000) }));
    }
    cb('''),
        ]:
            if s.count(old) != 1: sys.exit(f"db.js changed: can't point it at the local database ({old!r}). not starting.")
            s = s.replace(old, new)
        return s

    def rest(self, method, path, fields=None, owner=False):
        """one request to the local database; owner=True skips the rules. returns the http status and body"""
        url = f"http://127.0.0.1:{self.fire}/v1/projects/{self.project}/databases/(default)/documents/{path}"
        body = None if fields is None else json.dumps({"fields": {k: value(v) for k, v in fields.items()}}).encode()
        req = urllib.request.Request(url, body, {"Content-Type": "application/json", **({"Authorization": "Bearer owner"} if owner else {})}, method=method)
        try:
            with urllib.request.urlopen(req, timeout=10) as r: return r.status, json.loads(r.read() or "{}")
        except urllib.error.HTTPError as e: return e.code, {}

    def seed(self):
        now = datetime.datetime.now().astimezone()
        rows = [("rome", "paris", 1106, 250, 10, "akt", None), ("london", "tokyo", 9560, 310, 9, "ethics", "kathiir"),
                ("paris", "rome", 1106, 190, 8, "osce", None), ("rome", "paris", 1106, 90, 7, "akt", None),
                ("paris", "london", 343, 42, 6, "akt", None), ("london", "new york", 5570, 425, 5, "cardiology", None),
                ("tokyo", "singapore", 5310, 407, 4, "ethics", "kathiir"), ("new york", "london", 5570, 425, 3, "osce", None),
                ("singapore", "mumbai", 3900, 307, 2, "economics", "kathiir"), ("london", "rome", 1434, 133, 1, "akt", None)]
        for i, (a, z, km, mins, ago, module, pilot) in enumerate(rows, 1):
            start = now - datetime.timedelta(days=ago)
            f = dict(seq=i, to=z, km=km, dur=f"{mins // 60}h {mins % 60:02d}m", realDur=None, date=start.strftime("%d/%m/%Y"),
                     flightMin=mins, realMin=mins, startedAt=start, endedAt=start + datetime.timedelta(minutes=mins), module=module)
            f["from"] = a
            if pilot: f["pilot"] = pilot
            status, _ = self.rest("PATCH", f"flights/made-up-{i}", f)   # through the rules, like the app
            if status != 200: sys.exit(f"the rules refused a made-up flight ({status})")

    def start(self):
        js = self.db_js().encode()
        trip = (ROOT / "app.js").read_text().replace("dayNum(new Date(2027, 0, 4))", "0").encode()   # --trip-now: the shared trip counts every made-up flight
        for port in (self.web, self.fire, self.hub, self.log):
            with socket.socket() as s:
                if s.connect_ex(("127.0.0.1", port)) == 0: sys.exit(f"port {port} is busy: is another preview running?")
        self.tmp = tempfile.TemporaryDirectory(prefix="study-flight-preview-")
        d = pathlib.Path(self.tmp.name)
        (d / "firestore.rules").write_text((ROOT / "firestore.rules").read_text())
        (d / "firebase.json").write_text(json.dumps({"firestore": {"rules": "firestore.rules"}, "emulators": {
            "firestore": {"host": "127.0.0.1", "port": self.fire}, "hub": {"port": self.hub}, "logging": {"port": self.log}, "ui": {"enabled": False}}}))
        self.out = open(d / "emulator.log", "w+")
        self.emulator = subprocess.Popen(["firebase", "emulators:start", "--only", "firestore", "--project", self.project],
                                         cwd=d, stdout=self.out, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, start_new_session=True)
        for _ in range(240):
            if "All emulators ready" in (d / "emulator.log").read_text(): break
            if self.emulator.poll() is not None: break
            time.sleep(0.25)
        else: self.emulator.poll()
        log = (d / "emulator.log").read_text()
        if "All emulators ready" not in log:
            self.stop(); sys.exit("the local database didn't start:\n" + log)

        class Handler(http.server.SimpleHTTPRequestHandler):
            def do_GET(h):
                path, _, q = h.path.partition("?")
                if path == "/__lag":
                    v = dict(urllib.parse.parse_qsl(q))
                    self.on_lag(v)
                    h.send_response(204); h.end_headers(); return
                if path == "/app.js" and "--trip-now" in sys.argv: body = trip
                elif path == "/db.js": body = js
                else: return super().do_GET()
                h.send_response(200); h.send_header("Content-Type", "text/javascript"); h.send_header("Content-Length", str(len(body))); h.end_headers(); h.wfile.write(body)
            def end_headers(h): h.send_header("Cache-Control", "no-store"); super().end_headers()
            def log_message(h, *a): pass
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", self.web), functools.partial(Handler, directory=str(ROOT)))
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.seed()
        return self

    def on_lag(self, v):
        window = "hidden behind another tab or window" if v["hidden"] == "true" else "in front" if v["focus"] == "true" else "visible, not in front"
        print(f"  {'drish' if v['who'] == 'kathiir' else 'kathiir'}'s window heard {v['who']}: {v['state']}, {v['to']} · {float(v['ms']) / 1000:.1f} s later · {window} · open for {v['open']} s", flush=True)

    def stop(self):
        if self.server: self.server.shutdown(); self.server.server_close()
        if self.emulator and self.emulator.poll() is None:   # only the emulator this started
            os.killpg(self.emulator.pid, signal.SIGINT)
            try: self.emulator.wait(15)
            except subprocess.TimeoutExpired: os.killpg(self.emulator.pid, signal.SIGKILL)
        self.out.close(); self.tmp.cleanup()

    def __enter__(self): return self.start()
    def __exit__(self, *a): self.stop()

def open_side_by_side(*urls):
    """two safari windows next to each other (two tabs of one window can't both be on show); plain links if safari can't be asked"""
    script = 'tell application "Finder" to set b to bounds of window of desktop\nset w to (item 3 of b) / 2\ntell application "Safari"\nactivate\n'
    for i, u in enumerate(urls):
        script += f'make new document with properties {{URL:"{u}"}}\nset bounds of front window to {{{i} * w, 40, {i + 1} * w, (item 4 of b) - 80}}\n'
    r = subprocess.run(["osascript", "-e", script + "end tell"], capture_output=True, text=True)
    if r.returncode: [subprocess.run(["open", u]) for u in urls]

if __name__ == "__main__":
    signal.signal(signal.SIGTERM, lambda *a: sys.exit())
    print("starting the local database (a few seconds)…", flush=True)
    with Preview() as pv:
        print(f"\n  drish  {pv.drish}\n  kathiir   {pv.kathiir}\n\nmade-up flights only: nothing here reaches the live app or your dash. ctrl+c to end.\nhow long each change takes to reach the other window:", flush=True)
        if "--no-open" not in sys.argv: open_side_by_side(pv.drish, pv.kathiir)
        try:
            while pv.emulator.poll() is None: time.sleep(1)
            print("the local database stopped.")
        except KeyboardInterrupt: print("\nended.")
