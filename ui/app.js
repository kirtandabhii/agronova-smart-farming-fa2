// Krishi Mitra interface. Streamlit runs the Python (Gemini, weather, checks); this file draws the screen.
// Python sends `data`; this sends actions back with setTriggerValue("action", {...}).

const S = window.__km || (window.__km = {
  view: "ask", persona: null, profile: null, feature: "weather", question: "", lang: "en",
  pending: null, photo: null, note: "", rated: {}, open: {}, shown: null, caseIdx: 0, speaking: null,
  booted: false, farmOpen: false, dayIdx: 0, factIdx: -1, told: null, scene: null,
});

// Soil colours, top to deep: the page under the field takes the farm's own soil colour.
const SOIL_COLOR = {
  "Black (clay)": ["#5b463a", "#3d2e26", "#2a1f1a"], "Clay loam": ["#7d5a42", "#5c4130", "#3f2c21"],
  "Loam": ["#8a6444", "#664830", "#463122"], "Red (laterite)": ["#b1563a", "#8a3f28", "#5f2a1b"],
  "Sandy": ["#c89f64", "#9a7546", "#6a4f2e"], "Not sure": ["#8a6444", "#664830", "#463122"],
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, el = S.root) => el.querySelector(sel);
const $$ = (sel, el = S.root) => Array.from(el.querySelectorAll(sel));
const day = (iso, o = { weekday: "short", day: "numeric", month: "short" }) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", o);
const cropShort = (c) => (c || "").split(" (")[0].toLowerCase();

const ICON = {
  mark: `<svg viewBox="0 0 26 26" aria-hidden="true"><circle class="m-ground" cx="13" cy="13" r="13"/><path class="m-stem" d="M13 20.5v-8" stroke-width="1.8" stroke-linecap="round" fill="none"/><path class="m-leaf" d="M13 13.4c0-3.4-2.3-5.3-6-5.3 0 3.5 2.4 5.3 6 5.3Z"/><path class="m-leaf" d="M13 15.3c0-2.9 2-4.7 5.3-4.7 0 3-2 4.7-5.3 4.7Z"/><path class="m-drop" d="M19.3 4.6c1.2 1.6 1.9 2.7 1.9 3.6a1.9 1.9 0 0 1-3.8 0c0-.9.7-2 1.9-3.6Z"/></svg>`,
  tick: `<svg class="tick" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>`,
  check: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>`,
  alert: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 2.5 1.8 13.5h12.4Z"/><path d="M8 6.5v3.2M8 11.6v.1"/></svg>`,
  speak: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8v4h3l4 3.5v-11L6.5 8Z"/><path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.6 5.4a6.5 6.5 0 0 1 0 9.2"/></svg>`,
  copy: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="9.5" height="9.5" rx="1.5"/><path d="M13 7V4.5a1 1 0 0 0-1-1H4.5a1 1 0 0 0-1 1V12a1 1 0 0 0 1 1H7"/></svg>`,
  up: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9v8H3.5V9Z"/><path d="m6 9 3.2-6.2a2 2 0 0 1 2 2V8h4.3a1.7 1.7 0 0 1 1.7 2l-1.2 5.6A1.8 1.8 0 0 1 14.2 17H6"/></svg>`,
  down: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(180deg)"><path d="M6 9v8H3.5V9Z"/><path d="m6 9 3.2-6.2a2 2 0 0 1 2 2V8h4.3a1.7 1.7 0 0 1 1.7 2l-1.2 5.6A1.8 1.8 0 0 1 14.2 17H6"/></svg>`,
  camera: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 13h6l3-4h10l3 4h6v18H6Z"/><circle cx="20" cy="21.5" r="5.5"/></svg>`,
};
Object.assign(ICON, {
  chevron: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.500 6"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.500v13a1 1 0 0 0 1.500.86l10.500-6.500a1 1 0 0 0 0-1.720L9.500 4.640A1 1 0 0 0 8 5.500Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.500" height="14" rx="1.500"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500"/></svg>`,
  crop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-9M12 12c0-4-2.500-6.500-7-6.500 0 4.300 2.700 6.500 7 6.500ZM12 14.500c0-3.400 2.300-5.500 6.500-5.500 0 3.600-2.400 5.500-6.500 5.500Z"/></svg>`,
  pest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><ellipse cx="12" cy="14" rx="4.500" ry="6"/><circle cx="12" cy="6" r="2.200"/><path d="M7.500 11 4 9.500M7.500 15H4M16.500 11 20 9.500M16.500 15H20M12 8v12"/></svg>`,
  weather: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 15.500a4.500 4.500 0 1 1 1-8.900A5.500 5.500 0 0 1 18.600 9a3.300 3.300 0 0 1-.6 6.500ZM8 18.500 7 21M12 18.500 11 21M16 18.500 15 21"/></svg>`,
  soil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M3 10h18M3 15h18M3 20h18M12 10V4M12 6c-1.500-1.900-3.600-2-4.800-1.300"/></svg>`,
  green: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19c0-8 5-13 15-14-.5 9.500-5.500 14-13 14ZM5 19c3-4 6-6.500 9.500-8.500"/></svg>`,
  d_day: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="i-sun" cx="12" cy="12" r="5"/><path class="i-ray" d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"/></svg>`,
  d_night: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-sun" d="M19 14.500A8 8 0 1 1 10.500 4a6.500 6.500 0 0 0 8.500 10.500Z"/></svg>`,
  d_cloud: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="i-sun" cx="16" cy="9" r="5"/><path class="i-cloud" d="M7 19a4 4 0 1 1 .8-7.900A5 5 0 0 1 17.400 13 3 3 0 0 1 17 19Z"/></svg>`,
  d_rain: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-drop" d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/></svg>`,
  d_snow: `<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path class="i-snow" d="M12 4v16M5 8l14 8M19 8 5 16"/></svg>`,
});
const BASIS = {
  forecast: ["Forecast", "data"], past_rain: ["Past rain", "data"], soil_moisture: ["Soil moisture", "data"], temperature: ["Temperature", "data"],
  crop_stage: ["Crop stage", ""], soil_type: ["Soil type", ""], water_source: ["Water source", ""], preference: ["Your priority", ""],
  local_practice: ["Local practice", ""], photo: ["Your photo", ""],
};

// ------------------------------------------------------------------ boot
export default function (component) {
  const { data, setTriggerValue, parentElement } = component;
  S.data = data || {};
  S.trigger = setTriggerValue;
  if (S.pending && S.data.done_nonce === S.pending.nonce) S.pending = null;
  let root = parentElement.querySelector(".km");
  if (!root) {
    loadFonts();
    root = document.createElement("div");
    root.className = "km";
    parentElement.appendChild(root);
    S.root = root;
    shell();
  }
  S.root = root;
  if (!S.booted && S.data.config) {
    S.booted = true;
    applyPersona(S.data.config.personas.find((p) => p.id === S.data.persona) || S.data.config.personas[0], false);
  }
  render();
}

function loadFonts() {
  if (document.getElementById("km-fonts")) return;
  const l = document.createElement("link");
  l.id = "km-fonts"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Baloo+Bhai+2:wght@600;700;800&family=Mukta:wght@400;500;600;700&family=Mukta+Vaani:wght@400;500;600;700&display=swap";
  document.head.append(l);
}

function send(action, quiet = false) {
  action.nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (!quiet) S.pending = { type: action.type, nonce: action.nonce, t: Date.now(), relocate: !!action.relocate };
  S.trigger("action", action);
  render();
}

function toast(msg, ms = 2600) {
  const t = $(".toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(S.toastT); S.toastT = setTimeout(() => t.classList.remove("on"), ms);
}

// ------------------------------------------------------------------ shell
const VIEWS = [["ask", "Ask"], ["map", "Map"], ["leaf", "Leaf check"], ["testing", "Testing"], ["usage", "Usage"], ["about", "About"]];

function shell() {
  S.root.innerHTML = `
  <header class="bar"><div class="bar-in">
    <button class="mark" data-view="ask">${ICON.mark}Krishi Mitra</button>
    <button class="farm-key" data-act="farm" id="farm-key" aria-controls="farm-panel"></button>
    <nav class="tabs" aria-label="Sections">${VIEWS.map(([v, t]) => `<button data-view="${v}">${t}</button>`).join("")}</nav>
  </div><div class="farm-panel" id="farm-panel" hidden></div></header>
  <main>
    <section class="view" id="v-ask" aria-label="Ask">
      <div class="scene" id="scene"><canvas aria-hidden="true"></canvas><div class="say"><div class="bubble" id="bubble" aria-live="polite"></div></div></div>
      <div class="under">
        <div class="days" id="days"></div>
        <div class="ask" id="ask"></div>
        <div class="answer-area" id="answer" aria-live="polite"></div>
        <div id="earlier"></div>
        <div id="field"></div>
      </div>
    </section>
    <section class="view" id="v-map" aria-label="Map"><div class="map-page"><div id="map" aria-label="Satellite map with live weather"></div><aside class="map-card" id="map-card"></aside></div></section>
    <section class="view" id="v-leaf" aria-label="Leaf check">
      <div class="page-head"><h1>Show me the leaf</h1>
        <p>Take a photo of the damaged leaf or plant. Gemini looks at it together with your farm and its weather, then suggests the likely cause and what to do first.</p></div>
      <div class="work">
        <div><div id="leaf-form"></div><div class="answer-area" id="leaf-answer" aria-live="polite"></div></div>
        <aside class="side" id="leaf-side"></aside>
      </div>
    </section>
    <section class="view" id="v-testing" aria-label="Testing"><div id="testing"></div></section>
    <section class="view" id="v-usage" aria-label="Usage"><div id="usage"></div></section>
    <section class="view" id="v-about" aria-label="About"><div id="about"></div></section>
  </main>
  <footer class="foot">
    <span>Krishi Mitra is an AgroNova pilot, built for the FA-2 Generative AI assessment.</span>
    <span>Weather and soil data from Open-Meteo. Advice is a guide; check with your local extension officer.</span>
  </footer>
  <div class="toast" role="status" aria-live="polite"></div>`;
  S.root.addEventListener("click", onClick);
  S.root.addEventListener("input", onInput);
  S.root.addEventListener("change", onInput);
  window.addEventListener("hashchange", () => setView(location.hash.slice(1)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.farmOpen) { S.farmOpen = false; renderFarm(); $("#farm-key").focus(); } });
  if (location.hash) S.view = location.hash.slice(1);
}

function setView(v) {
  if (!VIEWS.some(([k]) => k === v)) v = "ask";
  S.view = v;
  if (location.hash.slice(1) !== v) history.replaceState(null, "", "#" + v);
  renderViews();
  renderMap();
  window.scrollTo({ top: 0 });
  document.querySelector('[data-testid="stMain"]')?.scrollTo({ top: 0 });
}

// ------------------------------------------------------------------ events
function onClick(e) {
  const b = e.target.closest("button, [data-act]");
  if (S.farmOpen && !e.target.closest(".farm-panel, #farm-key, #leaf-farm")) { S.farmOpen = false; renderFarm(); }
  if (!b || !S.root.contains(b)) return;
  const d = b.dataset;
  if (d.view) return setView(d.view);
  if (d.persona) { applyPersona(S.data.config.personas.find((x) => x.id === d.persona), true); S.farmOpen = false; return render(); }
  if (d.topic) return pickTopic(d.topic);
  if (d.day != null) { stopDays(); return pickDay(+d.day); }
  switch (d.act) {
    case "farm": S.farmOpen = !S.farmOpen; render(); if (S.farmOpen) $("#farm-panel button, #farm-panel input")?.focus(); return;
    case "find": return useOwnFarm();
    case "here": return useMyLocation();
    case "map-find": return findOnMap();
    case "ask": return ask();
    case "more": return tellMore();
    case "now": stopDays(); return pickDay(0);
    case "read": return showAnswer();
    case "play": return playDays();
    case "mic": return dictate();
    case "photo-pick": return $("#photo-input").click();
    case "photo-go": return askPhoto();
    case "listen": return listen(d.id);
    case "fb": return feedback(d.id, +d.v);
    case "fb-send": return feedback(d.id, S.rated[d.id], $(`#fbc-${d.id}`).value);
    case "prompt": S.open[d.id] = !S.open[d.id]; return renderAnswers();
    case "copy": return copyAnswer(d.id);
    case "show": S.shown = d.id; renderAnswers(); return showAnswer();
    case "facts": S.open.facts = !S.open.facts; return renderField();
    case "case": S.caseIdx = +d.i; S.dirtyTesting = true; return renderTesting();
    case "csv": return downloadCSV();
  }
}

function onInput(e) {
  const t = e.target;
  if (!t.id) return;
  const own = { "o-place": "place", "o-crop": "crop", "o-stage": "stage", "o-soil": "soil", "o-water": "water", "o-size": "size", "o-pref": "pref" };
  if (own[t.id]) { S.draft = S.draft || { ...S.profile }; S.draft[own[t.id]] = t.value; return; }
  if (t.id === "q") { S.question = t.value; S.questionTouched = true; return; }
  if (t.id === "lang" || t.id === "lang2") { S.lang = t.value; $$("#lang, #lang2").forEach((s) => (s.value = S.lang)); return; }
  if (t.id === "map-state" && e.type === "change") return loadState(t.value);
  if (t.id === "note") { S.note = t.value; return; }
  if (t.id === "photo-input" && e.type === "change" && t.files?.[0]) return readPhoto(t.files[0]);
}

function applyPersona(p, fetch) {
  S.persona = p.id; resetVoice();
  S.profile = { place: `${p.place}, ${p.admin}`, crop: p.crop, stage: p.stage, soil: p.soil, water: p.water, size: p.size, pref: p.pref };
  S.draft = null;
  S.feature = p.feature; S.question = p.question; S.lang = p.lang; S.questionTouched = false;
  S.built = {};
  if (fetch) send({ type: "locate", persona: p.id, place: S.profile.place, soil: p.soil });
}

function useOwnFarm() {
  const d = { ...S.profile, ...(S.draft || {}) };
  ["place", "crop", "size"].forEach((k) => { const el = $(`#o-${k}`); if (el) d[k] = el.value.trim(); });
  if (!d.place) { toast("Type your village, town or district"); return $("#o-place")?.focus(); }
  if (!d.crop) { toast("Type your crop"); return $("#o-crop")?.focus(); }
  resetVoice(); S.persona = "own"; S.profile = d; S.draft = null; S.farmOpen = false; S.built = {};
  if (!S.questionTouched) S.question = starter(S.feature);
  send({ type: "locate", place: d.place, soil: d.soil });
}

function starter(t) {
  return ((S.data.config?.starters || {})[t] || "").replace("{crop}", cropShort(S.profile?.crop) || "crop");
}

function pickTopic(t) {
  const old = starter(S.feature);
  S.feature = t;
  if (!S.questionTouched || !S.question.trim() || S.question === old) { S.question = starter(t); S.questionTouched = false; }
  S.built.ask = false; renderAsk();
}

function ask() {
  if (S.pending) return;
  const q = ($("#q")?.value || "").trim() || starter(S.feature);
  S.question = q; S.shown = null; resetVoice(); S.scene?.wave();
  send({ type: "ask", profile: S.profile, persona: S.persona, feature: S.feature, question: q, lang: S.lang, self_check: true });
}

function readPhoto(file) {
  if (!file.type.startsWith("image/")) return toast("That file isn't a photo");
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL("image/jpeg", 0.85);
      S.photo = { url, b64: url.split(",")[1], mime: "image/jpeg" };
      S.built.leaf = false; renderLeaf();
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

function askPhoto() {
  if (S.pending) return;
  if (!S.photo) return toast("Add a photo first");
  S.shown = null;
  send({ type: "photo", profile: S.profile, persona: S.persona, image: S.photo.b64, mime: S.photo.mime, note: S.note, lang: S.lang });
}

function feedback(id, v, comment = "") {
  S.rated[id] = v;
  send({ type: "feedback", id, rating: v, comment }, true);
  S.open["fb" + id] = !comment;
  toast(comment ? "Thanks, your note is saved" : v > 0 ? "Marked as helpful" : "Thanks. What was wrong?");
  renderAnswers();
}

function listen(id) {
  const a = (S.data.answers || []).find((x) => x.id === id);
  if (!a || !("speechSynthesis" in window)) return toast("This browser can't read aloud");
  const synth = window.speechSynthesis;
  if (S.speaking === id) { synth.cancel(); S.speaking = null; return renderAnswers(); }
  synth.cancel();
  const tag = (S.data.config.speech || {})[a.lang] || "en-IN";
  const u = new SpeechSynthesisUtterance(a.text);
  u.lang = tag; u.rate = 0.92;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(tag.slice(0, 2)));
  if (voice) u.voice = voice; else if (a.lang !== "en") toast("This device has no voice for that language; trying anyway");
  u.onend = u.onerror = () => { S.speaking = null; renderAnswers(); };
  S.speaking = id; synth.speak(u); renderAnswers();
}

function copyAnswer(id) {
  const a = (S.data.answers || []).find((x) => x.id === id);
  if (a) navigator.clipboard?.writeText(a.text).then(() => toast("Copied. Paste it into WhatsApp or a text"), () => toast("Couldn't copy"));
}

// ------------------------------------------------------------------ render
function render() {
  if (!S.data.config || !S.profile) return;
  S.built = S.built || {};
  renderViews();
  if (S.wantSuggest && !S.pending) takeSuggestion();
  if (S.lastAsk && !S.pending) { const a = (S.data.answers || []).find((x) => !x.photo); S.lastAsk = false; if (a && !S.data.error) { S.told = a.id; setTimeout(showAnswer, 60); } }
  if (S.pending?.type === "ask") S.lastAsk = true;
  renderFarm();
  renderScene();
  renderDays();
  renderBubble();
  renderAsk();
  renderField();
  renderMap();
  renderAnswers();
  renderLeaf();
  renderTesting();
  renderUsage();
  renderAbout();
  if (S.pending) tick();
}

function renderViews() {
  $$(".view").forEach((v) => v.classList.toggle("on", v.id === "v-" + S.view));
  $$(".tabs button").forEach((b) => (b.dataset.view === S.view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
}

function farmTitle() {
  const p = S.data.config.personas.find((x) => x.id === S.persona);
  const crop = cropShort(S.profile.crop);
  return p ? `${p.name.split(" ")[0]}'s ${crop} field` : crop ? `Your ${crop} field` : "Your farm";
}

function renderFarm() {
  const C = S.data.config, pl = S.data.place;
  const k = $("#farm-key");
  k.setAttribute("aria-expanded", S.farmOpen);
  k.innerHTML = `<span>${esc(farmTitle())}${pl ? `, ${esc(pl.place.split(",")[0])}` : ""}</span>${ICON.chevron}`;
  const panel = $("#farm-panel");
  panel.hidden = !S.farmOpen;
  if (!S.farmOpen) return;
  const d = { ...S.profile, ...(S.draft || {}) };
  const own = (k) => (S.draft && S.draft[k] != null ? S.draft[k] : S.persona === "own" ? S.profile[k] : "");
  const opt = (list, v) => list.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("");
  const busy = S.pending?.type === "locate";
  panel.innerHTML = `<div class="farm-panel-in">
    <div><h2>Where is your farm?</h2>
      <div class="own-actions" style="margin: 0 0 var(--space-md)"><button class="btn btn--primary" data-act="here">Use my location</button><button class="btn" data-view="map">Pick on the map</button></div>
      <h3>Or look around a pilot farm</h3>
      ${[C.personas.filter((p) => p.country === "IN").sort((a, b) => (b.admin === "Gujarat") - (a.admin === "Gujarat")), C.personas.filter((p) => p.country !== "IN")].map((list, k) => `${k ? `<details class="abroad"${list.some((p) => p.id === S.persona) ? " open" : ""}><summary>Pilot farms in Ghana, Canada and Kenya</summary>` : ""}<ul class="pilots">${list.map((p) => `<li><button class="pilot" data-persona="${p.id}" aria-pressed="${S.persona === p.id}">
        <span class="who"><b>${esc(p.name)}</b><span class="sub">${esc(p.place)}, ${esc(C.countries[p.country])}. ${esc(p.crop.split(" (")[0])}, ${esc(p.stage.toLowerCase())}.</span></span>${ICON.tick}</button></li>`).join("")}</ul>${k ? "</details>" : ""}`).join("")}</div>
    <div><h2>Describe your own farm</h2>
      <div class="own-grid">
        <label class="fld wide"><span>Village, town or district</span><input id="o-place" value="${esc(own("place"))}" placeholder="e.g. Anand, Gujarat" autocomplete="off"></label>
        <label class="fld"><span>Crop</span><input id="o-crop" list="crops" value="${esc(own("crop"))}" placeholder="e.g. Soybean"><datalist id="crops">${C.crops.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
        <label class="fld"><span>Stage</span><select id="o-stage">${opt(C.stages, d.stage)}</select></label>
        <label class="fld"><span>Soil</span><select id="o-soil">${opt(C.soils, d.soil)}</select></label>
        <label class="fld"><span>Water</span><select id="o-water">${opt(C.water, d.water)}</select></label>
        <label class="fld"><span>Farm size</span><input id="o-size" value="${esc(own("size"))}" placeholder="e.g. 3 acres"></label>
        <label class="fld"><span>What matters most</span><select id="o-pref">${opt(C.prefs, d.pref)}</select></label>
      </div>
      <div class="own-actions"><button class="btn btn--primary" data-act="find" ${busy ? "disabled" : ""}>${busy ? "Finding the farm" : "Use this farm"}</button></div>
      <p class="small muted" style="margin-top: var(--space-xs)">Only the place and farm details are sent, never your name.</p>
    </div></div>`;
}

function renderAsk() {
  const C = S.data.config, el = $("#ask");
  const busy = !!S.pending && S.pending.type !== "feedback";
  if (S.built.ask) {
    const b = $("[data-act=ask]", el); b.disabled = busy; b.textContent = busy && S.pending.type === "ask" ? "Thinking" : "Get advice";
    return;
  }
  S.built.ask = true;
  const mic = window.SpeechRecognition || window.webkitSpeechRecognition;
  el.innerHTML = `
    <div class="ask-line">
      <label class="fld"><span>Ask me anything</span><textarea id="q" placeholder="${esc(starter(S.feature))}">${esc(S.question)}</textarea>${mic ? `<button class="mic" type="button" data-act="mic" aria-label="Speak your question">${ICON.mic}</button>` : ""}</label>
      <button class="btn btn--primary" data-act="ask" ${busy ? "disabled" : ""}>${busy && S.pending.type === "ask" ? "Thinking" : "Get advice"}</button>
    </div>
    <div class="ask-foot">
      <div class="topics" role="radiogroup" aria-label="Topic">${Object.entries(C.features).map(([k, v]) => `<button role="radio" class="t-${k}" data-topic="${k}" aria-checked="${k === S.feature}">${ICON[k]}${esc(v)}</button>`).join("")}</div>
      <label class="lang-pick">Answer in<select id="lang">${Object.entries(C.languages).map(([k, v]) => `<option value="${k}" ${k === S.lang ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
    </div>`;
}

function dictate() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $(".mic");
  if (S.rec) { S.rec.stop(); return; }
  const r = new SR(); S.rec = r; b.classList.add("on");
  r.lang = (S.data.config.speech || {})[S.lang] || "en-IN"; r.interimResults = true;
  r.onresult = (e) => { S.question = Array.from(e.results).map((x) => x[0].transcript).join(" "); S.questionTouched = true; const q = $("#q"); if (q) q.value = S.question; };
  r.onerror = (e) => toast(e.error === "not-allowed" ? "Allow the microphone to speak your question" : "I didn't catch that. Try again");
  r.onend = () => { S.rec = null; b.classList.remove("on"); };
  r.start();
}

// ---------- the living field: scene, voice and days
async function loadField() {
  // Streamlit serves .js from static/ as plain text, so fetch it and import it as a module.
  const t = await (await fetch(new URL("app/static/field3d.js", location.href.split("#")[0]))).text();
  if (t.length < 1e5 || t.startsWith("<")) throw new Error("field3d.js not served");
  return import(URL.createObjectURL(new Blob([t], { type: "text/javascript" })));
}

const localHour = (f) => { const d = new Date(Date.now() + (f.utc_offset || 0) * 1000); return d.getUTCHours() + d.getUTCMinutes() / 60; };
const aheadDays = () => (S.data.field?.days || []).filter((d) => !d.past).slice(0, 16);

function dayKind(d, i, f) {
  const n = f.now || {}, code = i === 0 && n.code != null ? n.code : d.code || 0, hour = localHour(f);
  const wet = i === 0 ? (n.rain || 0) > 0.05 || (code >= 51 && code <= 99) : d.rain >= 1;
  if (wet) return d.tmax != null && d.tmax <= 2 ? "snow" : "rain";
  if (i === 0 && n.is_day === 0) return "night";
  if (d.tmax >= 37) return "hot";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  return i === 0 && (hour < 7.6 || hour > 16.4) ? "golden" : "day";
}

function renderScene() {
  const f = S.data.field, pl = S.data.place, host = $("#scene");
  const soil = SOIL_COLOR[S.profile.soil] || SOIL_COLOR.Loam;
  soil.forEach((c, i) => S.root.style.setProperty(`--soil-${i + 1}`, c));
  if (!S.sceneAsked) {
    S.sceneAsked = true;
    loadField().then((m) => { S.scene = m.createFieldScene(host, $("canvas", host), poke, new URL("app/static/", location.href.split("#")[0]).href); S.sceneKey = ""; renderScene(); })
      .catch((e) => { console.warn("3D field unavailable:", e); host.classList.add("no-3d"); });
  }
  if (!S.scene || !f || !pl) return;
  const p = S.profile, key = JSON.stringify([p.crop, p.stage, p.soil, pl.lat, pl.lon, f.updated]);
  if (key !== S.sceneKey) {
    S.sceneKey = key;
    S.scene.set({ crop: p.crop, stage: p.stage, soil: p.soil, country: pl.country, frozen: !!f.frozen, layers: f.layers, cracked: !f.frozen && (f.root_available ?? 100) < 40,
      temp: f.coldest?.t ?? 20, wind: f.now?.wind ?? 8, seed: Math.round(Math.abs(pl.lat * 731 + pl.lon * 97)), ...dayWeather(S.dayIdx) });
  }
}

function dayWeather(i) {
  const f = S.data.field, d = aheadDays()[i]; if (!d) return {};
  return { kind: dayKind(d, i, f), wet: Math.min(1, d.rain / 20), hour: i === 0 ? localHour(f) : 11 };
}

function renderDays() {
  const el = $("#days"), f = S.data.field, ds = f ? aheadDays() : [];
  const key = JSON.stringify([f?.updated, S.data.place?.lat, S.dayIdx, !!S.playing]);
  if (key === S.daysKey) return; S.daysKey = key;
  if (!ds.length) { el.innerHTML = ""; return; }
  const left = $(".day-row", el)?.scrollLeft || 0;
  el.innerHTML = `<button class="btn btn--primary play" data-act="play" aria-label="${S.playing ? "Stop" : "Play the next 16 days"}">${S.playing ? ICON.pause : ICON.play}</button>
    <div class="day-row" role="radiogroup" aria-label="Choose a day">${ds.map((d, i) => { const k = dayKind(d, i, f), ic = k === "night" ? ICON.d_night : k === "rain" ? ICON.d_rain : k === "snow" ? ICON.d_snow : k === "cloud" ? ICON.d_cloud : ICON.d_day;
      return `<button class="day" role="radio" data-day="${i}" aria-checked="${i === S.dayIdx}" aria-label="${i === 0 ? "Now" : esc(day(d.date, { weekday: "long", day: "numeric", month: "long" }))}: ${d.rain} mm, up to ${d.tmax} degrees">${ic}<span>${i === 0 ? "Now" : esc(day(d.date, { weekday: "short" }))}</span><span>${d.rain >= 1 ? `${Math.round(d.rain)} mm` : `${Math.round(i === 0 && f.now?.temp != null ? f.now.temp : d.tmax)}°`}</span></button>`; }).join("")}</div>`;
  const row = $(".day-row", el); row.scrollLeft = left;
}

function pickDay(i) {
  S.dayIdx = i; S.factIdx = -1; S.told = null;
  S.scene?.weather(dayWeather(i));
  renderDays(); renderBubble();
}
function stopDays() { clearInterval(S.playing); S.playing = null; S.daysKey = ""; }
function playDays() {
  if (S.playing) { stopDays(); return renderDays(); }
  const n = aheadDays().length; let i = S.dayIdx >= n - 1 ? -1 : S.dayIdx;
  S.playing = setInterval(() => { i += 1; if (i >= n || S.view !== "ask") { stopDays(); pickDay(0); return; } pickDay(i); }, 1300);
  pickDay(Math.max(0, i));
}

// ---------- the farmer's own place
function goTo(where) { // {lat, lon} from the map or the phone, or {place} typed in
  if (S.pending) return;
  S.before = { persona: S.persona, profile: S.profile, lang: S.lang, feature: S.feature, question: S.question }; // put back if the place can't be found
  resetVoice(); S.persona = "own"; S.farmOpen = false; S.wantSuggest = true; S.built = {};
  S.profile = { ...S.profile, place: where.place || "" };
  send({ type: "locate", soil: "Not sure", suggest: true, ...where });
}
function takeSuggestion() {
  const g = S.data.suggest, pl = S.data.place; S.wantSuggest = false;
  if (!pl || S.data.error) { S.quietErr = S.data.done_nonce; Object.assign(S, S.before); S.built = {}; return toast(S.data.error || "That place could not be found", 5000); }
  S.profile = { ...S.profile, place: [pl.place, pl.admin].filter(Boolean).join(", "), size: "" };
  if (g) { Object.assign(S.profile, { crop: g.crop, soil: g.soil, stage: "Growing" }); S.lang = g.lang; } else S.profile.soil = "Not sure";
  S.feature = "weather"; S.question = starter("weather"); S.questionTouched = false; S.built = {};
  toast(`Now at ${pl.place}.${g ? ` I guessed ${cropShort(g.crop)}; tap the farm name to change it.` : ""}`, 6000);
}
function useMyLocation() {
  if (!navigator.geolocation) { toast("This browser can't share its location. Search on the map instead"); return setView("map"); }
  toast("Finding you");
  navigator.geolocation.getCurrentPosition((p) => goTo({ lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4) }),
    () => { toast("Location is off. Tap your village on the map instead"); setView("map"); }, { timeout: 12000, maximumAge: 600000 });
}

// ---------- the map: satellite view with live weather in every district town
const SKY_WORD = (c) => c == null ? "" : c <= 1 ? "Clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Cloudy" : c <= 48 ? "Foggy" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm";
const skyIcon = (c, isDay) => c >= 71 && c <= 77 ? ICON.d_snow : c >= 51 ? ICON.d_rain : c >= 3 ? (isDay === 0 ? ICON.d_cloud.replace("<svg", `<svg data-night`) : ICON.d_cloud) : isDay === 0 ? ICON.d_night : ICON.d_day;
function loadLeaflet() {
  return S.leaflet || (S.leaflet = (async () => {
    const t = await (await fetch(new URL("app/static/leaflet.js", location.href.split("#")[0]))).text();
    await new Promise((ok, no) => { const s = document.createElement("script"); s.src = URL.createObjectURL(new Blob([t], { type: "text/javascript" })); s.onload = ok; s.onerror = no; document.head.append(s); });
    return window.L;
  })());
}
function loadState(name) { S.state = name; S.stateFit = true; send({ type: "state", state: name }, true); renderMap(); }
function findOnMap() { const v = ($("#map-q")?.value || "").trim(); if (!v) return $("#map-q")?.focus(); S.mapZoom = true; goTo({ place: v }); }

function renderMap() {
  if (S.view !== "map" || !S.data.config) return;
  const D = S.data, C = D.config, pl = D.place, home = C.states.includes(pl?.admin) ? pl.admin : "Gujarat";
  if (!S.state) return loadState(home);
  if (S.mapAt && pl && pl.admin !== S.mapAt && C.states.includes(pl.admin) && pl.admin !== S.state) { S.mapAt = pl.admin; return loadState(pl.admin); }
  S.mapAt = pl?.admin;
  mapCard();
  loadLeaflet().then((L) => {
    if (!S.map) {
      S.map = L.map($("#map"), { zoomControl: false, minZoom: 4, maxZoom: 17, zoomSnap: 0.5, worldCopyJump: true }).setView([22.6, 71.6], 7);
      S.map.attributionControl.setPrefix("Leaflet");
      L.control.zoom({ position: "bottomright" }).addTo(S.map);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 17, attribution: `Powered by Esri: Maxar, Earthstar Geographics. <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Weather <a href="https://open-meteo.com/">Open-Meteo</a>` }).addTo(S.map);
      S.pins = L.layerGroup().addTo(S.map);
      S.map.on("click", (e) => { if (!S.pending) goTo({ lat: +e.latlng.lat.toFixed(4), lon: +e.latlng.lng.toFixed(4) }); });
      const near = () => { $("#map").classList.toggle("named", S.map.getZoom() >= 7); thinPins(); }; S.map.on("zoomend", near); near();
    }
    S.map.invalidateSize();
    const m = S.data.map, key = JSON.stringify([m?.state, m?.updated, pl?.lat, pl?.lon, D.field?.now?.temp]);
    if (key === S.pinKey) return; S.pinKey = key;
    S.pins.clearLayers();
    const side = innerWidth > 960 ? $("#map-card").getBoundingClientRect().right : 0; // the card covers this much of the map
    if (m?.state === S.state) m.pins.filter((p) => p.temp != null && !(pl && Math.hypot(p.lat - pl.lat, p.lon - pl.lon) < 0.06)).forEach((p) => L.marker([p.lat, p.lon], { title: `${p.name}: ${Math.round(p.temp)} °C, ${SKY_WORD(p.code).toLowerCase()}`, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<span class="pin">${skyIcon(p.code, p.is_day)}<b>${Math.round(p.temp)}°</b><i>${esc(p.name)}</i></span>` }) }).on("click", () => !S.pending && goTo({ lat: p.lat, lon: p.lon })).addTo(S.pins));
    if (pl) L.marker([pl.lat, pl.lon], { zIndexOffset: 1000, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<span class="pin here">${ICON.mark}<b>${esc(pl.place.split(",")[0])}</b></span>` }) }).addTo(S.pins);
    thinPins();
    if (S.stateFit && m?.state === S.state && m.pins.length) { S.stateFit = false; S.map.fitBounds(m.pins.map((p) => [p.lat, p.lon]), { paddingTopLeft: [side ? side + 60 : 44, 32], paddingBottomRight: [side ? 60 : 44, side ? 40 : 60] }); S.mapSpot = pl && `${pl.lat},${pl.lon}`; thinPins(); }
    else if (pl && S.mapSpot && S.mapSpot !== `${pl.lat},${pl.lon}`) { S.mapSpot = `${pl.lat},${pl.lon}`; const z = Math.max(S.map.getZoom(), 12), off = side / 2, pt = S.map.project([pl.lat, pl.lon], z).subtract([off, 0]); S.map.flyTo(S.map.unproject(pt, z), z, { duration: 1.4 }); }
  }).catch(() => { $("#map").innerHTML = `<p class="empty" style="padding: var(--space-lg)">The map couldn't load. Check the connection and reload.</p>`; });
}

// Pins that would cover each other shrink to a dot you can still tap; zooming in opens them up.
function thinPins() {
  if (!S.pins) return;
  const taken = [], named = $("#map").classList.contains("named"), list = [];
  S.pins.eachLayer((l) => list.push(l));
  list.sort((a, b) => (b.options.zIndexOffset || 0) - (a.options.zIndexOffset || 0)).forEach((l) => {
    const el = l.getElement()?.querySelector(".pin"); if (!el) return;
    el.classList.remove("dot");
    if (el.classList.contains("here")) { const q = S.map.latLngToLayerPoint(l.getLatLng()); return taken.push([q.x, q.y, el.offsetWidth / 2, 22]); }
    const p = S.map.latLngToLayerPoint(l.getLatLng()), w = (named ? el.offsetWidth : Math.min(el.offsetWidth, 76)) / 2 + 2, h = 18;
    if (taken.some(([x, y, w2, h2]) => Math.abs(x - p.x) < w + w2 && Math.abs(y - p.y) < h + h2)) el.classList.add("dot");
    else taken.push([p.x, p.y, w, h]);
  });
}

function mapCard() {
  const D = S.data, C = D.config, f = D.field, pl = D.place, i = D.details || {}, r = D.region, el = $("#map-card"), busy = S.pending?.type === "locate";
  const key = JSON.stringify([pl, f?.updated, i, busy, S.state, D.error_for, D.error, D.field_error]); if (key === S.cardKey) return; S.cardKey = key;
  const q = $("#map-q")?.value || "", n = f?.now || {};
  const line = [i.pin && `PIN ${i.pin}`, pl?.taluka && `${pl.taluka} taluka`, pl?.district && `${pl.district} district`, pl?.admin].filter(Boolean).join(", ");
  el.innerHTML = `
    <div class="map-tools">
      <div class="map-search"><label class="fld"><span>Find a village or town</span><input id="map-q" value="${esc(q)}" placeholder="e.g. Dharampur, Gujarat"></label><button class="btn" data-act="map-find">Find</button></div>
      <div class="map-search"><label class="fld"><span>State</span><select id="map-state">${C.states.map((s) => `<option ${s === S.state ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label><button class="btn" data-act="here">Use my location</button></div>
      ${D.error && D.error_for === "state" ? `<p class="small">The weather pins for ${esc(S.state)} didn't load. Pick the state again to retry.</p>` : ""}
    </div>
    ${busy ? `<div class="skeleton"><i class="h"></i><i></i><i class="s"></i></div><p class="working-line">Looking this place up</p>` : D.error && D.error_for === "locate" ? `<p class="error"><b>That didn't work.</b> ${esc(D.error)}</p>` : pl ? `
    <h2>${esc(pl.place)}</h2><p class="small muted">${esc(line)}</p>
    ${f ? `<div class="map-now">${skyIcon(n.code, n.is_day)}<b>${n.temp != null ? `${Math.round(n.temp)}°` : "-"}</b><span>${esc(SKY_WORD(n.code))}, wind ${n.wind != null ? Math.round(n.wind) : "-"} km/h<br>${f.rain_next7} mm of rain in the next 7 days</span></div>` : `<p class="error">${esc(D.field_error || "No weather for this spot.")}</p>`}
    <button class="btn btn--primary" data-view="ask">Talk to this field</button>
    <dl class="map-facts">
      ${r ? `<div><dt>Season</dt><dd>${esc(r.season_word)}</dd></div><div><dt>Grown here now</dt><dd>${esc(r.crops)}</dd></div><div><dt>Usual soil</dt><dd>${esc(r.soil)}</dd></div>` : ""}
      ${f?.elevation != null ? `<div><dt>Height</dt><dd>${Math.round(f.elevation)} m above the sea</dd></div>` : ""}
    </dl>
    ${i.wiki ? `<p class="small">${esc(i.wiki.text)} <a href="${esc(i.wiki.url)}" target="_blank" rel="noopener">Wikipedia</a></p>` : ""}
    ${r ? `<p class="small muted">Crops and soil are typical for ${esc(r.name)}, not a reading of one field.</p>` : ""}` : ""}
    <p class="small muted">Tap any pin, or anywhere on the map.</p>`;
}

function resetVoice() { stopDays(); S.dayIdx = 0; S.factIdx = -1; S.told = null; }
function poke(what) { if (what === "bird") return; tellMore(); }
function tellMore() {
  const n = S.data.voice?.facts?.length || 0; if (!n) return;
  if (S.dayIdx) { stopDays(); S.dayIdx = 0; S.scene?.weather(dayWeather(0)); renderDays(); }
  S.told = null; S.factIdx = S.factIdx + 1 >= n ? -1 : S.factIdx + 1; renderBubble();
}
function showAnswer() { $("#answer")?.scrollIntoView({ behavior: "smooth", block: "start" }); }

function line() {
  const D = S.data, v = D.voice, f = D.field;
  if (S.pending?.type === "locate") return { say: "Hold on.", sub: "Reading the weather at this farm." };
  if (S.pending?.type === "ask") return { say: "Let me think.", sub: workingStep("ask") + "." };
  if (D.error && D.error_for === "ask") return { say: "I lost my words.", sub: D.error };
  if (!v || !f) return { say: "Where am I?", sub: D.field_error || "Choose a farm and I'll tell you how I feel." };
  if (S.told) { const a = (D.answers || []).find((x) => x.id === S.told); if (a) return { say: "Here's what to do.", sub: a.advice.headline, act: ["read", "Read the steps"] }; }
  if (S.dayIdx > 0) {
    const d = aheadDays()[S.dayIdx], w = day(d.date, { weekday: "long" }), k = dayKind(d, S.dayIdx, f), range = `${d.tmin} to ${d.tmax} °C`;
    const say = k === "rain" ? (d.rain >= 15 ? `${w} will pour.` : `${w} will be wet.`) : k === "snow" ? `${w} brings snow.` : d.tmax <= 0 ? `${w} stays frozen.` : k === "hot" ? `${w} will roast me.` : k === "cloud" ? `${w} looks grey.` : d.tmin <= 2 ? `${w} starts cold.` : `${w} looks dry.`;
    return { say, sub: `${day(d.date, { day: "numeric", month: "long" })}: ${d.rain >= 0.5 ? `${d.rain} mm of ${d.tmax <= 2 ? "snow, as water" : "rain"}` : "no rain"}, ${range}.`, act: ["more", "Back to now"], back: true };
  }
  if (S.factIdx >= 0 && v.facts[S.factIdx]) return { ...v.facts[S.factIdx], act: ["more", S.factIdx + 1 < v.facts.length ? "And then?" : "That's all"] };
  return { ...(v.headline[S.profile.stage] || v.headline.Growing), act: ["more", "Tell me more"], here: S.persona !== "own" };
}

function renderBubble() {
  const el = $("#bubble"), l = line(), key = JSON.stringify(l);
  if (key === S.bubbleKey) return;
  const fresh = l.say !== S.lastSay; S.bubbleKey = key; S.lastSay = l.say;
  el.innerHTML = `<h1>${esc(l.say)}</h1><p>${esc(l.sub || "")}</p>${l.act ? `<div class="bubble-row"><button class="btn btn--small" data-act="${l.back ? "now" : l.act[0]}">${esc(l.act[1])}</button>${l.here ? `<button class="btn btn--small" data-act="here">Use my location</button>` : ""}</div>` : ""}`;
  if (fresh) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); S.scene?.speak(); }
}

// ---------- all the readings, folded under the question
function renderField() {
  const el = $("#field"), D = S.data, f = D.field;
  if (!f || (S.pending && S.pending.type === "locate")) { el.innerHTML = ""; return; }
  const word = f.precip_word || "Rain", open = $(".readings", el)?.open;
  const cells = [
    [`${word}, last 30 days`, `${f.rain_past30} mm`], [`${word}, next 7 days`, `${f.rain_next7} mm`],
    ["Dry spell", f.dry_streak ? `${f.dry_streak} day${f.dry_streak === 1 ? "" : "s"}` : "None"],
    f.frost_days ? ["Coldest this week", `${f.coldest.t} °C`] : ["Hottest this week", `${f.hottest?.t ?? "-"} °C`],
    ["Wind now", f.now?.wind != null ? `${Math.round(f.now.wind)} km/h` : "-"], ["Height", f.elevation != null ? `${Math.round(f.elevation)} m` : "-"],
  ];
  el.innerHTML = `<details class="readings" ${open ? "open" : ""}><summary>All my readings</summary><article class="entry">
    <div class="cells">${cells.map(([k, v]) => `<div class="cell"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>
    <div class="soil"><h3>Water plants can use, by depth</h3>${f.layers.map((l) => `<div class="soil-row ${l.state === "frozen" ? "frozen" : ""}"><span class="num">${esc(l.depth)}</span><span class="meter"><b style="transform:scaleX(${l.state === "frozen" ? 1 : Math.max(0.03, l.available / 100)})"></b></span><span class="val">${l.state === "frozen" ? "frozen" : `${l.available}%, ${esc(l.state)}`}</span></div>`).join("")}</div>
    <div class="entry-foot"><span>Open-Meteo, updated ${esc(f.updated)} local time. Soil water is a model estimate for a 10 km grid; check by hand.</span><button class="btn btn--quiet btn--small" data-act="facts" aria-expanded="${!!S.open.facts}">${S.open.facts ? "Hide" : "What Gemini sees"}</button></div>
    ${S.open.facts ? `<pre class="facts-text">${esc(D.facts || "")}</pre>` : ""}
  </article></details>`;
}

// ---------- answers
function status(a) {
  if (a.score == null) return `<span class="status off">Self-check unavailable</span>`;
  const seeds = `<span class="seeds" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= a.score ? "on" : ""}"></i>`).join("")}</span>`;
  return `<span class="status ${a.score === 6 ? "pass" : "part"}">${seeds}${a.score === 6 ? "Passed all 6 checks" : `Passed ${a.score} of 6 checks`}</span>`;
}

function answerCard(a) {
  const C = S.data.config, A = a.advice, lang = (C.languages[a.lang] || a.lang).split(" (")[0];
  const conf = { high: "High", medium: "Medium", low: "Low" }[A.confidence] || A.confidence;
  const first = a.attempts?.[0]?.failed || [];
  const diag = A.diagnosis ? A.diagnosis.split(/(?<=[.;])\s/) : [];
  return `<article class="answer" lang="${esc(a.lang)}" id="ans-${a.id}">
    <header class="answer-head"><h2>${esc(A.headline)}</h2>${status(a)}</header>
    <p class="situation">${esc(A.situation)}</p>
    ${A.diagnosis ? `<div class="diagnosis"><b>${esc(diag[0])}</b>${esc(diag.slice(1).join(" "))}</div>` : ""}
    <ol class="steps">${A.steps.map((s, i) => `<li class="step"><span class="n">${i + 1}</span><div>
      <p class="act">${esc(s.action)}</p><p class="why">${esc(s.why)}</p>
      <p class="tags"><span class="tag when">${esc(s.when)}</span>${s.based_on.map((b) => `<span class="tag ${(BASIS[b] || [])[1] || ""}">${esc((BASIS[b] || [b])[0])}</span>`).join("")}</p></div></li>`).join("")}</ol>
    <dl class="notes">
      <div class="dont"><dt>Don't</dt><dd>${esc(A.avoid)}</dd></div>
      <div class="help"><dt>Get help if</dt><dd>${esc(A.get_help_if)}</dd></div>
      <div class="conf"><dt>How sure I am</dt><dd>${esc(conf)}. ${esc(A.confidence_reason)}</dd></div>
    </dl>
    ${a.retried ? `<p class="retry small">${a.score > a.first_score
      ? `The first draft failed ${esc(first.join(" and "))}, so Gemini rewrote it. It went from ${a.first_score} to ${a.score} of 6 checks.`
      : `The first draft failed ${esc(first.join(" and "))}. A rewrite didn't do better, so read those points with care.`}</p>` : ""}
    ${a.checks?.length ? `<details class="checks"${S.open["c" + a.id] ? " open" : ""}><summary>The six checks${a.judge_model ? "" : " (reviewer busy, rules only)"}</summary>
      <table><thead><tr><th>Check</th><th>Result</th><th>Note</th></tr></thead><tbody>
      ${a.checks.map((k) => `<tr><td>${esc(k.label)}</td><td class="${k.passed ? "ok" : "no"}">${k.passed ? "Pass" : "Fail"}</td><td>${esc(k.note)}</td></tr>`).join("")}
      </tbody></table></details>` : ""}
    <div class="answer-actions">
      <button class="btn btn--small" data-act="listen" data-id="${a.id}">${ICON.speak}${S.speaking === a.id ? "Stop" : "Listen"}</button>
      <button class="btn btn--small" data-act="copy" data-id="${a.id}">${ICON.copy}Copy</button>
      <button class="btn btn--small btn--quiet" data-act="prompt" data-id="${a.id}" aria-expanded="${!!S.open[a.id]}">${S.open[a.id] ? "Hide the prompt" : "Show the prompt"}</button>
      <span class="spacer"></span>
      <span class="rate"><span class="small muted">Helpful?</span>
        <button class="btn btn--small" data-act="fb" data-v="1" data-id="${a.id}" aria-pressed="${S.rated[a.id] === 1}" aria-label="Yes, helpful">${ICON.up}</button>
        <button class="btn btn--small" data-act="fb" data-v="-1" data-id="${a.id}" aria-pressed="${S.rated[a.id] === -1}" aria-label="No, not helpful">${ICON.down}</button></span>
    </div>
    ${S.open["fb" + a.id] ? `<div class="fb-note"><label class="fld"><span>${S.rated[a.id] === -1 ? "What was wrong or missing?" : "Anything to add? (optional)"}</span><input id="fbc-${a.id}"></label><button class="btn btn--small" data-act="fb-send" data-id="${a.id}">Send note</button></div>` : ""}
    ${S.open[a.id] ? `<pre class="prompt-text">${esc(a.system)}\n\n${esc(a.prompt)}</pre>` : ""}
    <p class="answer-foot">In ${esc(lang)}. Written by ${esc(a.model)} in ${a.seconds} s at temperature ${S.data.config.temperature}${a.judge_model ? `, checked by ${esc(a.judge_model)}` : ""}.</p>
  </article>`;
}

function workingStep(kind) {
  const secs = Math.floor((Date.now() - (S.pending?.t || Date.now())) / 1000);
  return kind === "photo"
    ? (secs < 8 ? "Gemini is looking at the photo" : secs < 14 ? "Checking the answer six ways" : "Fixing anything that failed")
    : (secs < 2 ? "Feeling my roots and the sky" : secs < 9 ? "Gemini is writing the advice" : secs < 14 ? "Checking the answer six ways" : "Fixing anything that failed");
}

function working(kind) {
  return `<div class="answer" aria-busy="true"><div class="skeleton"><i class="h"></i><i></i><i></i><i class="s"></i></div>
    <p class="working-line">${esc(workingStep(kind))}. Usually 10 to 25 seconds.</p></div>`;
}

function renderAnswers() {
  const D = S.data, all = D.answers || [];
  // ask
  const list = all.filter((a) => !a.photo), shown = list.find((a) => a.id === S.shown) || list[0];
  let html = "";
  if (S.pending?.type === "ask") html = working("ask");
  else {
    if (D.error && D.error_for !== "photo" && D.error_for !== "feedback" && D.error_for !== "state" && S.quietErr !== D.done_nonce) html += `<div class="error"><b>That didn't work.</b> ${esc(D.error)}</div>`;
    html += shown ? answerCard(shown) : `<p class="empty">You'll get what to do, when and why. Every answer is checked six ways first.</p>`;
  }
  $("#answer").innerHTML = html;
  const rest = list.filter((a) => a !== shown);
  $("#earlier").innerHTML = rest.length ? `<details class="earlier"><summary>Earlier answers this visit (${rest.length})</summary><ul>
    ${rest.map((a) => `<li><button data-act="show" data-id="${a.id}"><span>${esc(a.advice.headline)}</span><span class="small muted">${esc(a.feature_label)}</span></button></li>`).join("")}</ul></details>` : "";
  // leaf
  const ph = all.filter((a) => a.photo);
  const la = $("#leaf-answer");
  if (S.pending?.type === "photo") la.innerHTML = working("photo");
  else la.innerHTML = (D.error && D.error_for === "photo" ? `<div class="error"><b>That didn't work.</b> ${esc(D.error)}</div>` : "") + (ph[0] ? answerCard(ph[0]) : "");
  renderAsk(); renderLeaf();
}

function tick() {
  clearTimeout(S.tickT);
  S.tickT = setTimeout(() => {
    if (!S.pending) return;
    const w = $(S.pending.type === "photo" ? "#leaf-answer .working-line" : "#answer .working-line");
    if (w) { const tmp = document.createElement("div"); tmp.innerHTML = working(S.pending.type === "photo" ? "photo" : "ask"); w.textContent = tmp.querySelector(".working-line").textContent; }
    renderBubble();
    tick();
  }, 1000);
}

// ---------- leaf check
function renderLeaf() {
  const C = S.data.config, el = $("#leaf-form");
  const busy = S.pending?.type === "photo";
  if (S.built.leaf) { const b = $("[data-act=photo-go]", el); if (b) { b.disabled = busy; b.textContent = busy ? "Looking at the photo" : "Check this photo"; } return; }
  S.built.leaf = true;
  el.innerHTML = `
    <input type="file" id="photo-input" accept="image/*" capture="environment" hidden>
    <button class="drop" data-act="photo-pick" aria-label="${S.photo ? "Change the photo" : "Take or choose a photo"}">
      ${S.photo ? `<img src="${S.photo.url}" alt="Your crop photo"><span class="btn btn--small">Change photo</span>` : `<span>${ICON.camera}<b style="display:block;font-weight:500">Take or choose a photo</b><span class="small muted">Opens the camera on a phone</span></span>`}
    </button>
    <div class="leaf-ask">
      <label class="fld"><span>What do you see? (optional)</span><textarea id="note" style="min-height:88px" placeholder="e.g. Yellow patches on older leaves, small holes, some wilting">${esc(S.note)}</textarea></label>
      <div class="ask-row">
        <label class="fld"><span>Answer in</span><select id="lang2">${Object.entries(C.languages).map(([k, v]) => `<option value="${k}" ${k === S.lang ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        <button class="btn btn--primary" data-act="photo-go" ${busy ? "disabled" : ""}>${busy ? "Looking at the photo" : "Check this photo"}</button>
      </div>
    </div>`;
  const pl = S.data.place;
  $("#leaf-side").innerHTML = `
    <div class="using"><span><b style="font-weight:500">${esc(farmTitle())}</b><br><span class="small muted">${esc(pl ? pl.place : "No place yet")}</span></span><button class="btn btn--small" data-act="farm" id="leaf-farm">Change</button></div>
    <h2 style="font-size: var(--text-lg); margin: var(--space-lg) 0 var(--space-xs)">For a clear answer</h2>
    <ul class="ruled-list small">
      <li><b>One leaf or plant</b> filling most of the photo.</li>
      <li><b>Daylight</b>, no flash, out of harsh midday shadow.</li>
      <li><b>The damage up close</b>, and the whole plant if you can.</li>
      <li><b>Under the leaf too.</b> Many pests hide there.</li>
      <li><b>A short note</b> on spots, holes, insects or wilting.</li>
    </ul>`;
}

// ---------- testing
function cells(checks) {
  const by = Object.fromEntries((checks || []).map((k) => [k.id, k]));
  return ["local", "reasoned", "plain", "actionable", "safe", "grounded"].map((id) => {
    const k = by[id];
    return `<td class="c ${k ? (k.passed ? "ok" : "no") : ""}" title="${esc(k ? k.note : "")}">${k ? (k.passed ? "Pass" : "Fail") : "-"}</td>`;
  }).join("");
}

function renderTesting() {
  const el = $("#testing"), C = S.data.config, L = S.data.lab;
  if (S.built.testing === !!L && el.innerHTML && !S.dirtyTesting) return;
  S.built.testing = !!L; S.dirtyTesting = false;
  const checklist = `<section><h2>The checklist</h2><p>Every answer in the app is scored on these six checks before you see it. A Python rule and a second Gemini call, at temperature 0, must both agree for a check to pass.</p>
    <div class="table-wrap"><table class="table"><thead><tr><th>Check</th><th>The question</th><th>How the rule measures it</th></tr></thead><tbody>
    ${C.checklist.map((k) => `<tr><td><b style="font-weight:500">${esc(k.label)}</b></td><td>${esc(k.question)}</td><td>${esc(k.rule)}</td></tr>`).join("")}</tbody></table></div></section>`;
  const head = `<div class="page-head"><h1>How the advice was tested</h1><p>Six questions from six farms in India, Ghana, Canada and Kenya, asked twice: once with the FA-1 prompt and once with the FA-2 pipeline. Both answers were scored on the same checklist and compared with a trusted farming source.</p></div>`;
  if (!L?.cases?.length) {
    el.innerHTML = `${head}<div class="doc">${checklist}<section><h2>Test results</h2><p class="empty">No test run is saved yet. It needs about 60 Gemini calls, more than one day of the free quota allows, so it runs with <code>python scripts/run_validation.py</code> when the quota resets. Nothing here is filled in by hand.</p></section></div>`;
    return;
  }
  const cs = L.cases, n = cs.length, avg = (k) => (cs.reduce((s, c) => s + (c[k]?.score || 0), 0) / n).toFixed(1);
  const cur = cs[Math.min(S.caseIdx, n - 1)], src = cur.source || {};
  const verdict = { match: "Matches the source", partial: "Partly matches", miss: "Does not match" };
  el.innerHTML = `${head}<div class="doc">
    <section><div class="figures">
      <div><b>${avg("v1")} of 6</b><span>average checks passed with the FA-1 prompt</span></div>
      <div><b>${avg("v2")} of 6</b><span>with the FA-2 pipeline</span></div>
      <div><b>${n}</b><span>farms in ${new Set(cs.map((c) => c.country)).size} countries</span></div>
      <div><b>${cs.filter((c) => c.source?.verdict === "match").length} of ${n}</b><span>FA-2 answers that match the trusted source</span></div>
    </div></section>
    ${checklist}
    <section><h2>Scores by farm</h2><p>Hover a result to read the reviewer's note. The FA-1 prompt had no live data, so the reviewer judged it against the real data for that day.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th>Farm</th><th>Prompt</th>${C.checklist.map((k) => `<th class="c">${esc(k.label)}</th>`).join("")}<th class="c">Score</th></tr></thead><tbody>
      ${cs.map((c) => `<tr><td rowspan="2"><b style="font-weight:500">${esc(c.farmer)}</b><br><span class="muted">${esc(c.place)}</span></td><td>FA-1</td>${cells(c.v1?.checks)}<td class="c">${c.v1?.score ?? "-"}</td></tr>
        <tr><td>FA-2</td>${cells(c.v2?.checks)}<td class="c"><b style="font-weight:600">${c.v2?.score ?? "-"}</b></td></tr>`).join("")}</tbody></table></div></section>
    <section><h2>One farm at a time</h2>
      <div class="case-pick" role="radiogroup" aria-label="Farm">${cs.map((c, i) => `<button class="btn btn--small" role="radio" data-act="case" data-i="${i}" aria-checked="${i === S.caseIdx}" aria-pressed="${i === S.caseIdx}">${esc(c.farmer.split(" ")[0])}, ${esc(c.place.split(",")[0])}</button>`).join("")}</div>
      <p style="margin-bottom: var(--space-md)">${esc(cur.question)}</p>
      <div class="compare">
        <div><h3>FA-1 prompt, ${cur.v1?.score ?? "-"} of 6</h3><div class="raw">${esc(cur.v1?.text || "")}</div></div>
        <div><h3>FA-2 pipeline, ${cur.v2?.score ?? "-"} of 6</h3>${cur.v2?.advice ? `<p style="font-weight:500;margin-bottom: var(--space-xs)">${esc(cur.v2.advice.headline)}</p><ol class="steps-mini">${cur.v2.advice.steps.map((s) => `<li>${esc(s.action)}<span>${esc(s.why)}</span></li>`).join("")}</ol>` : ""}</div>
      </div>
      <dl class="kv" style="margin-top: var(--space-lg)">
        <dt>Trusted source</dt><dd>${src.url ? `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a>` : esc(src.name || "Not reviewed yet")}</dd>
        <dt>What it says</dt><dd>${esc(src.says || "-")}</dd>
        <dt>FA-1 answer</dt><dd>${esc(verdict[src.v1_verdict] || "-")}</dd>
        <dt>FA-2 answer</dt><dd>${esc(verdict[src.verdict] || "-")}</dd>
        <dt>What we found</dt><dd>${esc(src.notes || "-")}</dd>
        <dt>What we changed</dt><dd>${esc(src.changed || "-")}</dd>
      </dl></section>
    ${L.params ? `<section><h2>Temperature and length</h2><p>${esc(L.params.note || "")}</p>
      <div class="compare">
        <div class="table-wrap"><table class="table"><thead><tr><th>Temperature</th><th>Two runs agree</th><th>Checks passed</th></tr></thead><tbody>${(L.params.temperature || []).map((t) => `<tr><td class="num">${t.t}</td><td>${Math.round(t.overlap * 100)}%</td><td>${t.avg_score} of 6</td></tr>`).join("")}</tbody></table><p class="small muted" style="margin-top: var(--space-xs)">${esc(L.params.temperature_finding || "")}</p></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Token limit</th><th>Language</th><th>Result</th></tr></thead><tbody>${(L.params.tokens || []).map((k) => `<tr><td class="num">${k.max}</td><td>${esc((C.languages[k.lang] || k.lang).split(" (")[0])}</td><td class="${k.complete ? "ok" : "no"}">${k.complete ? "Complete" : esc(k.error || "Cut off")}</td></tr>`).join("")}</tbody></table><p class="small muted" style="margin-top: var(--space-xs)">${esc(L.params.tokens_finding || "")}</p></div>
      </div></section>` : ""}
    <section><h2>What changed from FA-1</h2><div class="table-wrap"><table class="table"><thead><tr><th>Change</th><th>Why</th><th>Targets</th></tr></thead><tbody>
      ${(L.changes || []).map((c) => `<tr><td><b style="font-weight:500">${esc(c.title)}</b></td><td>${esc(c.detail)}</td><td>${esc(c.fixes)}</td></tr>`).join("")}</tbody></table></div></section>
    <p class="small muted">Run on ${esc(L.generated || "")} by scripts/run_validation.py. Source notes compare each answer with its trusted source by reading both.</p>
  </div>`;
}

// ---------- usage
function renderUsage() {
  const el = $("#usage"), C = S.data.config, st = S.data.stats || { total: 0 };
  const sig = JSON.stringify([st.total, st.rated, st.comments?.length]);
  if (S.built.usage === sig) return;
  S.built.usage = sig;
  const head = `<div class="page-head"><h1>Pilot usage</h1><p>What the pilot team watches: how often the assistant is used, where and for what, how the answers score, and what farmers think of them. No names, typed places or photos are stored.</p></div>`;
  if (!st.total) { el.innerHTML = `${head}<div class="doc"><section><p class="empty">No questions have been asked on this server yet. Ask one on the Ask tab and it appears here. The log starts again whenever Streamlit Cloud restarts the app.</p><button class="btn" data-view="ask">Go to Ask</button></section></div>`; return; }
  const group = (rows, labels) => `<div class="table-wrap"><table class="table"><tbody>${rows.map((r) => `<tr><td>${esc(labels[r.key] || r.key)}</td><td style="width:55%"><span class="bar-cell"><i style="transform:scaleX(${r.n / Math.max(...rows.map((x) => x.n))})"></i><span class="num">${r.n}</span></span></td></tr>`).join("")}</tbody></table></div>`;
  el.innerHTML = `${head}<div class="doc">
    <section><div class="figures">
      <div><b>${st.answered}</b><span>answers given${st.errors ? `, ${st.errors} failed` : ""}</span></div>
      <div><b>${st.avg_score ?? "-"} of 6</b><span>average checks passed</span></div>
      <div><b>${st.first_try_full ?? "-"}%</b><span>passed all six first time; ${st.fixed_by_retry} fixed by a rewrite</span></div>
      <div><b>${st.rated ? Math.round((st.thumbs_up / st.rated) * 100) + "%" : "-"}</b><span>rated helpful, from ${st.rated} rating${st.rated === 1 ? "" : "s"}</span></div>
    </div></section>
    <section class="compare trio">
      <div><h2>Country</h2>${group(st.by_country, C.countries)}</div>
      <div><h2>Topic</h2>${group(st.by_feature, { ...C.features, photo: "Leaf check" })}</div>
      <div><h2>Language</h2>${group(st.by_lang, Object.fromEntries(Object.entries(C.languages).map(([k, v]) => [k, v.split(" (")[0]])))}</div>
    </section>
    <section><h2>Farmer notes</h2>${st.comments?.length ? `<ul class="ruled-list">${st.comments.map((c) => `<li><b>${c.rating > 0 ? "Helpful" : "Not helpful"}.</b> ${esc(c.comment)}</li>`).join("")}</ul>` : `<p class="empty">No written notes yet. They come from the Helpful buttons under each answer.</p>`}</section>
    <section><h2>Recent answers</h2><p><button class="btn btn--small" data-act="csv">Download as CSV</button></p>
      <div class="table-wrap"><table class="table"><thead><tr><th>Time</th><th>Country</th><th>Topic</th><th>Language</th><th>Checks</th><th>First draft</th><th>Seconds</th><th>Model</th></tr></thead><tbody>
      ${st.rows.slice(0, 25).map((r) => `<tr><td class="num">${new Date(r.ts * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td><td>${esc(C.countries[r.country] || r.country)}</td><td>${esc(r.photo ? "Leaf check" : C.features[r.feature] || r.feature)}</td><td>${esc((C.languages[r.lang] || r.lang).split(" (")[0])}</td><td>${r.ok ? `${r.score} of 6` : `<span class="no">Failed</span>`}</td><td>${r.ok ? `${r.first_score} of 6` : "-"}</td><td class="num">${r.seconds || "-"}</td><td>${esc(r.model || r.error)}</td></tr>`).join("")}</tbody></table></div></section>
  </div>`;
}

function downloadCSV() {
  const rows = S.data.stats?.rows || [];
  if (!rows.length) return toast("Nothing to download yet");
  const cols = Object.keys(rows[0]);
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "krishi-mitra-pilot-log.csv"; a.click();
}

// ---------- about
function renderAbout() {
  const el = $("#about"); if (S.built.about) return; S.built.about = true;
  const C = S.data.config;
  el.innerHTML = `<div class="page-head"><h1>How Krishi Mitra works</h1><p>What happens between pressing Get advice and reading the answer, and the limits we know about.</p></div>
  <div class="doc">
    <section><h2>Five steps</h2><ol class="flow">
      <li><b>The farm</b><p>Place, crop, stage, soil, water and what matters most. Your name is never sent.</p></li>
      <li><b>The field's weather</b><p>Open-Meteo gives 30 days of rain, a 16-day forecast, heat, frost and soil moisture at five depths for that exact spot. In India, the district, season and usual crops are added too.</p></li>
      <li><b>The prompt</b><p>The farm, the live data, a focus for the topic and your question go to Gemini with six rules.</p></li>
      <li><b>A fixed shape</b><p>Gemini must answer as a headline, three to five timed steps with a reason each, one thing to avoid and when to get help.</p></li>
      <li><b>Six checks</b><p>Python rules and a second Gemini call score the answer. If a check fails, Gemini rewrites it once and the better version is kept.</p></li>
    </ol></section>
    <section><h2>Settings</h2><dl class="kv">
      <dt>Models</dt><dd>${esc(C.models.join(", "))}, tried in that order. Gemini 1.5, named in the brief, is retired. The free tier allows about 20 requests a day per model, so the app moves down the list when one is busy or used up.</dd>
      <dt>Temperature ${C.temperature}</dt><dd>Kept low to be cautious. In our test it made no clear difference: at every setting from 0 to 1.2, two runs shared only a quarter to two fifths of their wording.</dd>
      <dt>Token limit ${C.max_tokens}</dt><dd>A Marathi answer was cut off at 400. If a model still runs past the limit, the question goes to the next model.</dd>
      <dt>Reviewer</dt><dd>${esc(C.judge_models.join(", "))} at temperature 0, plus rules for reading ease, banned pesticides, step count and use of the data.</dd>
      <dt>Languages</dt><dd>${esc(Object.values(C.languages).map((v) => v.split(" (")[0]).join(", "))}. Twi and Swahili answers still need checking by native speakers.</dd>
    </dl></section>
    <section><h2>Limits</h2><ul class="ruled-list">
      <li>Soil moisture is a weather-model estimate for a grid about 10 km wide, not a sensor in your field.</li>
      <li>The field you see is a drawing of your data: the crop, stage, soil and weather are real, but it is not a picture of your land. What the scarecrow says comes from fixed rules on that data, not from Gemini.</li>
      <li>Gemini can still be wrong. Every answer shows its reasons, its data, a confidence level and who to call.</li>
      <li>The crops and soils listed for a state or region are general knowledge. Use my location only sends your position, rounded to about 100 m, to look up the village and its weather.</li>
      <li>Listen uses the phone's own voices, so some languages may not be read aloud on every device.</li>
      <li>The usage log lives on the server and starts again when Streamlit Cloud restarts the app.</li>
    </ul></section>
    <section><h2>Built with</h2><dl class="kv">
      <dt>Python and Streamlit</dt><dd>app.py runs the app on Streamlit Community Cloud. The screen is a custom Streamlit component.</dd>
      <dt>Google Gemini API</dt><dd>The google-genai library, for advice, photo checks and the reviewer.</dd>
      <dt>Open-Meteo</dt><dd>Free weather and soil-moisture data, called with requests.</dd>
      <dt>Map and places</dt><dd>Satellite pictures from Esri, shown with Leaflet. Village names from OpenStreetMap, PIN codes from India Post, descriptions from Wikipedia.</dd>
      <dt>Field photos</dt><dd>Skies, soil and building textures from Poly Haven (CC0).</dd>
      <dt>pandas and matplotlib</dt><dd>Usage figures here, and the test charts in the project's documents.</dd>
    </dl></section>
  </div>`;
}
