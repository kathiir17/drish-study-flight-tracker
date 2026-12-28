# Do live updates reach the page straight away in Safari's own engine (the Mac's WebKit)? Playwright's
# WebKit doesn't show the fault this guards against: Safari holding a small update back until the
# next one arrives. Opens a small window for about 2 minutes. Local database only (tests/preview.py).
#   python3 tests/safari_delay.py              must pass
#   python3 tests/safari_delay.py --streaming  without db.js's long polling: should fail
import datetime, pathlib, subprocess, sys, tempfile, time
from preview import Preview

SWIFT = """
import Cocoa
import WebKit
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent()
let w = NSWindow(contentRect: NSRect(x: 40, y: 40, width: 500, height: 400), styleMask: [.titled], backing: .buffered, defer: false)
let v = WKWebView(frame: w.contentView!.bounds, configuration: c); w.contentView!.addSubview(v); w.title = "safari delay test"
w.orderFrontRegardless(); v.load(URLRequest(url: URL(string: CommandLine.arguments[1])!)); app.run()
"""
FIX = "  experimentalForceLongPolling: true,\n"
GAPS = [3, 12, 7, 15, 4, 10, 18, 6, 13, 9]   # seconds between changes
LIMIT = 2

class Timed(Preview):
    heard = []
    def db_js(self):
        s = super().db_js()
        if "--streaming" in sys.argv:
            assert s.count(FIX) == 1
            s = s.replace(FIX, "")
        return s
    def on_lag(self, v): self.heard.append((v["to"], float(v["ms"]) / 1000))

with tempfile.TemporaryDirectory() as tmp, Timed(web=8022, fire=8105, hub=4435, log=4535) as pv:
    src, exe = pathlib.Path(tmp, "w.swift"), pathlib.Path(tmp, "w")
    src.write_text(SWIFT); subprocess.run(["swiftc", "-o", exe, src], check=True)
    window = subprocess.Popen([exe, pv.drish])
    try:
        time.sleep(7)
        towns = ["paris", "rome", "madrid", "cairo", "tokyo", "seoul", "delhi", "lima", "perth", "mumbai"]
        for i, gap in enumerate(GAPS):
            n = datetime.datetime.now(datetime.timezone.utc)
            pv.rest("PATCH", "live/kathiir", {"flightId": f"f{i}", "from": "london", "to": towns[i], "startedAt": n, "virtMs": 0,
                                              "lastT": n, "speed": 1, "state": "flying", "updatedAt": n})
            time.sleep(gap)
    finally: window.terminate()
got = dict(pv.heard)
bad = 0
for t in towns:
    good = t in got and got[t] < LIMIT
    bad += not good
    print("  PASS" if good else "  FAIL", t, f"{got[t]:.1f} s" if t in got else "never arrived")
print("ALL PASSED" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
