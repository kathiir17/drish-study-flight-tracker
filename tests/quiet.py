# Silence: imported by every test script so the chimes never play through the speakers
# (kathiir may be listening to music while tests run). The app's sound still runs (so the audio
# code is exercised), but its output goes through a volume-zero node instead of the speakers.
from playwright.sync_api import Browser

MUTE_JS = """
(() => {
  for (const k of ['AudioContext', 'webkitAudioContext']) {
    const AC = window[k];
    if (!AC) continue;
    window[k] = class extends AC {
      constructor(...a) {
        super(...a);
        const g = this.createGain();
        g.gain.value = 0;
        g.connect(super.destination);
        Object.defineProperty(this, 'destination', { get: () => g });
      }
    };
  }
})();
"""

_new_context = Browser.new_context
def _quiet_context(self, *a, **kw):
    ctx = _new_context(self, *a, **kw)
    ctx.add_init_script(MUTE_JS)
    return ctx
Browser.new_context = _quiet_context
