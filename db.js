// db.js — the ONLY file that talks to Firebase.
//
// index.html never imports Firebase; it calls the functions on window.DB below.
// This is an ES module, so it publishes its API as window.DB and fires a
// "db-ready" event once loaded.
//
// Firestore layout (see firestore.rules for who may write what):
//   flights/{id}   { seq, from, to, km, dur, realDur, date:"DD/MM/YYYY" }
//                  + optional { module, flightMin, realMin, startedAt, endedAt, pilot }
//   seq increases with each flight (oldest = 1), so newest-first = highest seq first.
//   modules/{name} { name }                                  (drish's)
//   modules/kathiir:{name} { name, pilot: "kathiir" }       (kathiir's)
//   progress/{flightId} { pilot, from, to, module?, startedAt, realMin, state, updatedAt }
//     kathiir's study time so far on a flight in the air (his dash reads it); kathiir's only.
//   live/{drish|kathiir} { flightId, from, to, startedAt, virtMs, lastT, speed, state, updatedAt }
//     each pilot's flight in the air (or their last one), so the other's app can draw their plane.
// Two pilots: `pilot` is only ever "kathiir"; no `pilot` = drish (all her data).
//
// Offline: Firestore keeps a copy of the data on the device (IndexedDB). A flight
// saved with no connection is stored locally straight away and uploaded
// automatically the next time the page is open online.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, getDoc, getDocs, getDocsFromCache, setDoc, deleteDoc, onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Public web config — safe to publish; access is controlled by firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyDCllDfQJLogV3sXLNos3QOYrVHR0yjofE",
  authDomain: "drish-flight-study-tracker.firebaseapp.com",
  projectId: "drish-flight-study-tracker",
  storageBucket: "drish-flight-study-tracker.firebasestorage.app",
  messagingSenderId: "396668577009",
  appId: "1:396668577009:web:75dbdfa6efeea2a42a7550",
};

const db = initializeFirestore(initializeApp(firebaseConfig), {
  // Safari can hold back a small live update until the next one arrives (seen: 14 to 30 s late).
  // With long polling every update ends its own request, so nothing is held back. Checked with
  // Safari's own engine by tests/safari_delay.py (Playwright's WebKit doesn't show the fault).
  experimentalForceLongPolling: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
const flights = collection(db, "flights");
const modules = collection(db, "modules");
const progress = collection(db, "progress");
const live = collection(db, "live");
const OPTIONAL_FIELDS = ["module", "flightMin", "realMin", "startedAt", "endedAt", "pilot"];

// Firestore's write promises only resolve once the SERVER confirms. With no connection
// (or a stalled one) they can wait forever, so we never make the page wait on them:
// the change is already in this device's copy, and the upload carries on by itself.
const wait = ms => new Promise(r => setTimeout(r, ms));
function settle(promise, label) {
  promise.catch(e => console.error(label, e));
  return Promise.race([promise, wait(3000)]);   // the server's answer if quick, else carry on
}

// All flights, newest first: from the server if it answers within 4 s, otherwise this
// device's copy (offline, or a stalled connection).
async function loadFlights() {
  let snap;
  try {
    snap = await Promise.race([getDocs(flights), wait(4000).then(() => { throw new Error("server slow"); })]);
  } catch (e) {
    snap = await getDocsFromCache(flights);
  }
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.seq - a.seq);
}

// Save a new flight. Resolves within 3 s even with a slow or missing connection; it's
// already stored on the device and the upload continues in the background.
// Pass f.id to choose the document id (so a repeat save of the same flight is refused
// by the rules rather than duplicated); otherwise a random one is made.
// Returns the flight's id.
async function addFlight(f) {
  const ref = f.id ? doc(flights, f.id) : doc(flights);
  const data = { seq: f.seq, from: f.from, to: f.to, km: f.km, dur: f.dur, realDur: f.realDur ?? null, date: f.date };
  // Optional revamp fields: only sent when set (old flights simply don't have them).
  // startedAt/endedAt are JS Dates; Firestore stores them as timestamps.
  for (const k of OPTIONAL_FIELDS) if (f[k] != null) data[k] = f[k];
  await settle(setDoc(ref, data), "Flight upload failed");
  return ref.id;
}

// Gone from this device's copy at once; the server catches up in the background.
async function deleteFlight(id) {
  await settle(deleteDoc(doc(flights, id)), "Flight delete failed");
}

// ── Modules ───────────────────────────────────────────────
// drish's: modules/{name} = { name }. kathiir's: modules/kathiir:{name} = { name, pilot }.
// The id comes from the name, so the rules refuse a duplicate.

// Every module as { name, pilot } (pilot null = drish's), alphabetical.
async function loadModules() {
  const snap = await getDocs(modules);
  return snap.docs.map(d => ({ name: d.data().name, pilot: d.data().pilot || null }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Add a module (lowercased, trimmed) for `pilot` ("kathiir", or null/undefined = drish).
// Resolves to the stored name; adding one that already exists just returns it.
// Throws on an invalid name.
async function addModule(name, pilot) {
  const n = String(name).trim().toLowerCase().replace(/\s+/g, " ");
  // "/" can't be in a document id; "." / ".." and "__x__" are reserved by Firestore.
  if (!n || n.length > 40 || n.includes("/") || n === "." || n === ".." || /^__.*__$/.test(n)) {
    throw new Error("invalid module name");
  }
  const kathiir = pilot === "kathiir";
  const ref = doc(modules, kathiir ? "kathiir:" + n : n);
  if ((await getDoc(ref)).exists()) return n;
  await settle(setDoc(ref, kathiir ? { name: n, pilot: "kathiir" } : { name: n }), "Module upload failed");
  return n;
}

// ── Progress (kathiir's flights only) ────────────────────────
// p = { id, from, to, module, startedAt (Date), realMin, state }. One doc per flight, replaced
// on each write (the rules keep its pilot, route and start fixed). Never waits more than 3 s.
async function saveProgress(p) {
  const data = { pilot: "kathiir", from: p.from, to: p.to, startedAt: p.startedAt,
                 realMin: p.realMin, state: p.state, updatedAt: new Date() };
  if (p.module) data.module = p.module;
  await settle(setDoc(doc(progress, p.id), data), "Progress upload failed");
}

// ── Live planes ───────────────────────────────────────────
// who = "drish" | "kathiir": one doc each, replaced on every change of their flight.
// l = { flightId, from, to, startedAt (Date), virtMs, lastT (Date), speed, state }.
async function saveLive(who, l) {
  await settle(setDoc(doc(live, who), { ...l, updatedAt: new Date() }), "Live flight upload failed");
}

// Calls cb(data or null, fresh) now and on every change; dates come back as JS Dates. fresh = the
// server's answer, not this device's copy. Returns a function that stops listening.
function watchLive(who, cb) {
  return onSnapshot(doc(live, who), { includeMetadataChanges: true }, snap => {
    const d = snap.exists() ? snap.data() : null;
    cb(d && { ...d, startedAt: d.startedAt.toDate(), lastT: d.lastT.toDate() }, !snap.metadata.fromCache);
  }, e => console.warn("Live flight:", e.code));   // e.g. rules not published: no other plane, nothing else changes
}

// Calls cb(every flight, fresh) now and whenever one is saved or deleted, on any device.
// fresh = confirmed by the server, not just this device's own copy.
function watchFlights(cb) {
  return onSnapshot(flights, { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache && snap.empty) return;   // this device has no copy yet: wait for the server
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })), !snap.metadata.fromCache);
  }, e => console.warn("Flights:", e.code));
}

window.DB = { loadFlights, addFlight, deleteFlight, loadModules, addModule, saveProgress, saveLive, watchLive, watchFlights };
window.dispatchEvent(new Event("db-ready"));
