// Night Signal — final science-fair presentation (school format, 7–10 min), Apple-keynote style.
// Rebuild after recording real nights:  node build_deck.js ../Night_Signal_Presentation.pptx
// Images are read from ./assets (regenerate the charts with the analysis scripts first;
// the black product shots come from the 3D model's presentation mode).
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");

const A = (f) => path.join(__dirname, "assets", f);
function dims(file) {                       // read width/height from PNG or JPEG headers
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString("ascii", 0, 4) === "GIF8") return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };   // animated GIFs play in PowerPoint, Keynote and Google Slides
  let i = 2; while (i < b.length) { const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + len; }
  throw new Error("unknown image " + file);
}
const ratio = (f) => { const d = dims(A(f)); return d.h / d.w; };

const LINKS = {
  app: "https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/app/",
  d3: "https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/app/3d.html",
  code: "https://github.com/gabrielamamanestudent-wq/teetomivV2/tree/claude/science-fair-medical-project-7k0wk4/science-fair/night-signal",
  build: "https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/build-kit.html",
};

const p = new pptxgen();
p.defineLayout({ name: "W", width: 13.333, height: 7.5 }); p.layout = "W";
p.title = "Night Signal — science fair presentation";

// Apple-style palette: black and white slides, one accent per idea.
const C = { BLACK: "000000", INK: "1D1D1F", GRAY: "6E6E73", GRAYD: "86868B", GRAYL: "A1A1A6", WHITE: "FFFFFF", OFF: "F5F5F7",
  CARD: "F5F5F7", CARDD: "1C1C1E", CARDD2: "2C2C2E", LINE: "D2D2D7", LINED: "38383A",
  BLUE: "0071E3", BLUED: "2997FF", PINK: "E3254B", PINKD: "FF375F", GREEN: "248A3D", GREEND: "30D158",
  ORANGE: "C45500", ORANGED: "FF9F0A", RED: "D70015", REDD: "FF453A", TEAL: "2BB3A6" };
const F = "Inter";                          // a Google Font: looks the same in Google Slides, PowerPoint and Keynote
const MONO = "Roboto Mono";                 // also a Google Font
const NOTES = [];                           // [title, seconds, script, cues, transition] — also written to speaker_script.md and cue_cards.json

// ---- results: slides/results.json, written by analysis/update_results.py ("demo" until real recordings exist) ----
const RES = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "results.json"), "utf8")); } catch (e) { return null; } })();
const REAL = !!RES && RES.mode === "real";
const pts = (x) => (Math.abs(x) < 0.05 ? "0.0" : (x > 0 ? "+" : "−") + Math.abs(x).toFixed(1));   // signed, one decimal
const SP = RES && RES.spo2, HR = RES && RES.hr, NI = RES && RES.nights;
const DATA_WORD = REAL ? "real recordings" : "practice (simulated) data";
// ---- cost per wearable, from parts.json (shared items left out) ----
const PARTS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "parts.json"), "utf8")).parts;
const PER_WEARABLE = Math.round(PARTS.reduce((t, q) => t + (q.kind === "unit" ? q.price / q.pack : q.kind === "wires" ? q.price / 5 : q.kind === "velcro" ? q.price / 100 : 0), 0));
const REF_PRICE = Math.round((PARTS.find((q) => q.id === "ref") || { price: 0 }).price);

// Cue cards: what to glance at while talking (the full script is in speaker_script.md).
// [cues, lead-in to the next slide] per presented slide, keyed by the notes() title. Also written to cue_cards.json.
const CUES = {
  "Title": [["Hi, I'm Gabriel. Project: Night Signal", "I built a wearable that reads blood oxygen", "I'm testing how accurate it is"], "First: why should anyone care?"],
  "Why it matters": [["Red blood cells = buses, oxygen = passengers", "SpO₂ = % of seats filled · healthy at rest: 95–100%", "Oximeters are everywhere (clips, watches)", "Cheap ones can be fooled: movement, cold hands, skin colour"], "So how does a sensor see oxygen?"],
  "How it works": [["Red + infrared light shine into the fingertip", "Blood full of oxygen soaks up less red light", "Compare the two → SpO₂; the pulse makes it beat → heart rate", "Same trick as the clip at the doctor's"], "Here's my question."],
  "My question": [["How close does my wearable get to a real oximeter?", "Can it spot short oxygen dips?", "Guess: 95% of readings within 3 points (1 point = 1%)", "Change the device · measure the gap · keep everything else the same"], "Here's what I built."],
  "What I built": [[`About $${PER_WEARABLE} of parts per wearable`, "Sensor on the finger, small computer on the arm", "One reading every second", "The animation = my 3D model of a later version"], "How the data gets out."],
  "From finger to file": [["Finger → ESP32 → Bluetooth or USB → app", "Self-check must say READY before every test", "Checked so far on a simulated device only"], "And this is the app."],
  "The app": [["Night tab: oxygen line + dips found", "Live tab: connects to the wearable", `Everything shown = ${DATA_WORD}`], "How I'll test it."],
  "How I'll test it": [["Permission first: teacher, ethics, signed consent", "Sit still 30 min: mine on one finger, real one on the other hand", "Write both down every 2 min · several days", "Optional, only if approved: nights, short breath-holds", "Safety: 20 s max, seated, stop if dizzy"], "Not every reading counts."],
  "Good readings only": [["4 checks: finger on · sensor OK · makes sense · not moving", "Bad readings get thrown out", "Dips per hour = dips ÷ hours of GOOD data"], "Now, what a dip does and doesn't mean."],
  "A dip is a clue": [["Sleep apnea = breathing stops again and again in sleep", "Diagnosed in a sleep lab: nose, chest, brain sensors", "My device only sees oxygen + pulse", "A dip can be movement; some apneas cause no dip", "So: no diagnosis, ever"], REAL ? "Here's what I measured." : "Here's what I'll measure."],
  "What I'll measure": [REAL ? [`${SP.pairs} pairs from ${SP.sessions} sessions`, `Average gap ${pts(SP.bias)} points`, `95% of gaps: ${pts(SP.loa_low)} to ${pts(SP.loa_high)} points`, NI ? `${NI.valid_pct.toFixed(0)}% good data · ${NI.rate.toFixed(1)} dips per good hour` : "No overnight recordings"]
                         : ["Average gap · 95% range · heart-rate gap · % good data · dips per good hour", "Numbers shown = practice data, NOT results", "Real numbers after testing"], "How I'll know if I'm right."],
  "Am I right?": [["Each dot = one pair of readings", "Green band = within 3 points", REAL ? (SP.within3 ? "95% inside the band → hypothesis supported (sitting still)" : "95% NOT inside the band → hypothesis not supported") : "If 95% of dots land in the band, I'm right", "Red stripes on the oxygen line = dips found"], "What could go wrong."],
  "What could go wrong": [["Fooled by: moving, tight cuff, cold hands, room light", "Oximeters can read too high on darker skin (Sjoding 2020)", "The real oximeter is only about ±2 points itself", "Only me · awake not asleep · breath-hold ≠ apnea"], "How the project changed."],
  "How the project changed": [["Started: “catch sleep apnea” + fake numbers as results", "Teacher asked: how do you tell a dip from apnea? I can't.", "Now: accuracy + dips, no diagnosis, fake data labelled"], "Where I am now."],
  "Where I am now": [REAL ? ["Done: design, code, app, parts, approvals, testing", "Next: explain the results, ideas for next steps"] : ["Done: design, code (compiles), app, parts checked", "Teacher agreed to the new plan (Oct 9)", "Next: approvals → build → test → real results by Jan 11"], "So what can I conclude?"],
  "Conclusion": [REAL ? [`Sitting still: 95% within ${pts(SP.loa_low)} to ${pts(SP.loa_high)} points`, SP.within3 ? "Hypothesis supported" : "Hypothesis not supported", "Can't tell if anyone has sleep apnea", "Thanks! Questions?"]
                     : ["No conclusion yet: no real tests", "Will show: how close · how much good data · dips spotted", "Can't show: whether anyone has sleep apnea", "Thanks! Questions?"], ""],
};
// Likely questions, with short answers in plain words (Q&A cards).
const QA = [
  ["Can your device tell if someone has sleep apnea?", "No. It only sees oxygen and pulse. To diagnose sleep apnea, a sleep lab also measures breathing, airflow and brain waves. My software just flags oxygen dips."],
  ["Why 3 points?", "It's a fair target for a cheap sensor. The real oximeter is itself usually only accurate to about 2 points, and the international standard for oximeters allows a typical error of up to 4 points."],
  ["What does your chart with the dots show?", "Each dot is one pair of readings taken at the same moment. Up or down shows how far apart they were. If 95% of the dots sit inside the ±3 band, my guess passes. Scientists call it a Bland–Altman plot."],
  ["Why not just check if the two numbers go up and down together?", "Two devices can move together and still disagree, for example if mine always read 3 points too high. So I measure the gap between them, not just whether they move together."],
  ["How do you know a reading is good?", "Four checks: a finger is on the sensor, the sensor says the reading is OK, the number makes sense (70–100%), and I wasn't moving. Everything else gets thrown out."],
  ["Why dips per hour of GOOD data?", "If the sensor slipped off for an hour, counting that hour would make it look like there were fewer dips than there really were. So only time with good data counts."],
  ["Is it safe? Who said you could test?", "Nobody gets tested, not even me, until my teacher, the ethics committee and a signed consent form all say yes. Breath-holds are optional, 20 seconds at most, sitting down, with an adult there."],
  ["Does skin colour matter?", "Yes. Research found oximeters can read too high on darker skin (Sjoding et al., 2020). I'm the only person tested, so I can't check that. It's a limit of my project."],
  ["What would you do next?", "Test more people (with permission), compare against a hospital-grade oximeter, and build the smaller sealed version from my 3D model."],
];


function slide(dark, bg, glow) { const s = p.addSlide(); s.background = glow ? { path: A(glow) } : { color: bg || (dark ? C.BLACK : C.WHITE) }; s._dark = dark; s._bg = bg; return s; }
const fg = (s) => (s._dark ? C.WHITE : C.INK), soft = (s) => (s._dark ? C.GRAYD : C.GRAY), accent = (s) => (s._dark ? C.PINKD : C.PINK);
function T(s, text, o) { s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontFace: F, valign: "top" }, o)); }
function eyebrow(s, t, o) { T(s, t, Object.assign({ x: 0.75, y: 0.55, w: 11.8, h: 0.35, fontSize: 16, bold: true, color: accent(s) }, o || {})); }
function title(s, t, o) { T(s, t, Object.assign({ x: 0.75, y: 0.92, w: 11.8, h: 0.95, fontSize: 40, bold: true, color: fg(s), lineSpacingMultiple: 0.92 }, o || {})); }
function tag(s, text) { const x = 10.35, y = 0.55, w = 2.25, h = 0.36;
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.18, fill: { color: s._dark ? C.CARDD2 : s._bg === C.OFF ? C.WHITE : C.CARD }, line: { type: "none" } });
  T(s, text, { x, y, w, h, align: "center", valign: "middle", fontSize: 10.5, bold: true, color: soft(s) }); }
const prelim = (s) => tag(s, "Example data");
const appendix = (s) => tag(s, "Appendix · not presented");
function bullets(s, items, x, y, w, size, gap, color) { let yy = y; const sz = size || 16, lineH = sz * 1.22 / 72;
  items.forEach((it) => {
    s.addShape(p.ShapeType.ellipse, { x, y: yy + lineH * 0.42, w: 0.08, h: 0.08, fill: { color: s._dark ? C.GRAYD : C.GRAYL }, line: { type: "none" } });
    const lines = Math.ceil(it.length / Math.floor((w - 0.25) * 72 / (sz * 0.52)));
    T(s, it, { x: x + 0.25, y: yy, w: w - 0.25, h: lines * lineH + 0.08, fontSize: sz, color: color || fg(s) });
    yy += lines * lineH + (gap || 0.2); }); return yy; }
function card(s, x, y, w, h, fill) { const dark = !fill && s._dark;   // solid dark cards on the glow slides (no transparency: imports cleanly into Google Slides)
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.22, fill: { color: dark ? C.CARDD : fill || C.CARD },
    line: dark ? { color: C.LINED, width: 0.75 } : { type: "none" } }); }
function bar(s, x, y, color) { s.addShape(p.ShapeType.roundRect, { x, y, w: 0.5, h: 0.07, rectRadius: 0.035, fill: { color }, line: { type: "none" } }); }
// a chart picture sitting in a white rounded card (on the light-grey chart slides)
function chartCard(s, f, x, y, w, h) { card(s, x, y, w, h, C.WHITE); const pad = 0.22, iw = w - 2 * pad, ih = iw * ratio(f);
  const fh = Math.min(ih, h - 2 * pad), fw = fh / ratio(f); s.addImage({ path: A(f), x: x + (w - fw) / 2, y: y + (h - fh) / 2, w: fw, h: fh }); }
function tile(s, x, y, w, h, big, label, color) { card(s, x, y, w, h);
  T(s, big, { x: x + 0.3, y: y + 0.22, w: w - 0.5, h: 0.65, fontSize: 32, bold: true, color });
  T(s, label, { x: x + 0.3, y: y + 0.88, w: w - 0.5, h: 0.45, fontSize: 12.5, color: soft(s) }); }
function footer(s, n) { T(s, "Night Signal", { x: 0.75, y: 7.08, w: 4, h: 0.25, fontSize: 9.5, bold: true, color: s._dark ? C.GRAY : C.GRAYL });
  T(s, String(n), { x: 11.58, y: 7.08, w: 1.0, h: 0.25, fontSize: 9.5, align: "right", color: s._dark ? C.GRAY : C.GRAYL }); }
function img(s, f, x, y, w, opts) { const h = w * ratio(f); s.addImage(Object.assign({ path: A(f), x, y, w, h }, opts || {})); return h; }
function imgH(s, f, x, y, h) { const w = h / ratio(f); s.addImage({ path: A(f), x, y, w, h }); return w; }
function caption(s, t, x, y, w, align) { T(s, t, { x, y, w, h: 0.3, align: align || "center", fontSize: 12, color: soft(s) }); }
function link(s, label, url, x, y, w, size, align) { s.addText([{ text: label + " ›", options: { hyperlink: { url, tooltip: url }, color: s._dark ? C.BLUED : C.BLUE } }],
  { isTextBox: true, x, y, w, h: 0.34, margin: 0, fontFace: F, fontSize: size || 14, align: align || "left" }); }
function qr(s, f, url, x, y, w) { card(s, x - 0.08, y - 0.08, w + 0.16, w + 0.16, C.WHITE); s.addImage({ path: A(f), x, y, w, h: w, hyperlink: { url, tooltip: url } }); }
function notes(s, t, secs, script) { const cue = CUES[t] || [[], ""]; NOTES.push([t, secs, script, cue[0], cue[1]]); if (secs > 0 && NOTES.length > 1) footer(s, NOTES.length);
  const head = cue[0].length ? `CUE CARD ${NOTES.length}\n` + cue[0].map((c) => "• " + c).join("\n") + (cue[1] ? `\n→ ${cue[1]}` : "") + "\n\nFULL SCRIPT " : "";
  s.addNotes(`${head}[${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}] ${script}`); }
function phone(s, f, x, y, w) { const h = w * ratio(f); s.addShape(p.ShapeType.roundRect, { x: x - 0.09, y: y - 0.09, w: w + 0.18, h: h + 0.18, rectRadius: 0.28, fill: { color: C.INK }, line: { type: "none" } });
  s.addImage({ path: A(f), x, y, w, h }); return h; }
// hairline tables: no grid, a thin rule under every row
function table(s, rows, o) {
  const line = { type: "solid", pt: 0.75, color: s._dark ? C.LINED : C.LINE }, none = { type: "none" };
  const head = rows[0].map((h) => ({ text: h, options: { bold: true, color: soft(s), fontSize: (o.fontSize || 14) - 2,
    border: [none, none, { type: "solid", pt: 1.25, color: s._dark ? C.GRAYD : C.INK }, none] } }));
  const body = rows.slice(1).map((r) => r.map((c, i) => (typeof c === "object" && c.text !== undefined ? c :
    { text: String(c), options: { bold: i === 0 && o.boldFirst !== false, color: i === 0 ? fg(s) : (o.softCols || []).includes(i) ? soft(s) : fg(s) } }))
    .map((c) => { c.options = Object.assign({ border: [none, none, line, none] }, c.options || {}); return c; }));
  s.addTable([head].concat(body), Object.assign({ fontFace: F, color: fg(s), valign: "middle", margin: [0.06, 0.1, 0.06, 0.02] }, o));
}

/* ---------------- 1. TITLE ---------------- */
let s = slide(true, null, "bg_glow_center.jpg");
T(s, "Health and Medical Sciences · Experimental project", { x: 0.75, y: 0.5, w: 11.83, h: 0.32, align: "center", fontSize: 14, bold: true, color: C.GRAYD });
T(s, "Night Signal.", { x: 0.75, y: 0.88, w: 11.83, h: 1.1, align: "center", fontSize: 66, bold: true, color: C.WHITE });
T(s, "Can a homemade wearable read your blood oxygen?", { x: 0.75, y: 1.98, w: 11.83, h: 0.5, align: "center", fontSize: 24, color: C.GRAYD });
{ const h = 3.85, w = h / ratio("hero_alpha.png"); s.addImage({ path: A("hero_alpha.png"), x: (13.333 - w) / 2, y: 2.62, w, h }); }
T(s, [{ text: "Gabriel Mamane", options: { bold: true, color: C.WHITE } }, { text: "   ·   Grade ___", options: { color: C.GRAYD } }],
  { x: 0.75, y: 6.62, w: 11.83, h: 0.35, align: "center", fontSize: 15 });
T(s, "A student prototype. It measures oxygen and pulse. It can’t diagnose anything.", { x: 0.75, y: 6.98, w: 11.83, h: 0.28, align: "center", fontSize: 10.5, color: C.GRAY });
notes(s, "Title", 15, "Hi, I'm Gabriel. My project is called Night Signal. I built a wearable that reads how much oxygen is in your blood, and I'm testing how accurate it really is.");

/* ---------------- 2. WHY IT MATTERS ---------------- */
s = slide(false); eyebrow(s, "Why it matters"); title(s, "Your blood carries oxygen. How much?");
card(s, 0.75, 2.05, 11.83, 1.2);
T(s, [{ text: "Think of red blood cells as buses. ", options: { bold: true, color: C.INK } }, { text: "SpO₂ is the percentage of seats filled with oxygen. A healthy person sitting still is usually at 95–100%.", options: { color: C.INK } }],
  { x: 1.1, y: 2.3, w: 11.2, h: 0.8, fontSize: 19 });
[["95–100%", "normal SpO₂ for a healthy person at rest", C.BLUE], ["Everywhere", "finger clips, smartwatches and fitness bands all claim to measure it", C.GREEN], ["How accurate?", "a cheap sensor can be fooled by moving, cold hands, even skin colour", C.PINK]].forEach((k, i) => {
  const x = 0.75 + i * 4.0; card(s, x, 3.5, 3.83, 1.85);
  T(s, k[0], { x: x + 0.3, y: 3.72, w: 3.3, h: 0.6, fontSize: 28, bold: true, color: k[2] });
  T(s, k[1], { x: x + 0.3, y: 4.38, w: 3.3, h: 0.85, fontSize: 14, color: C.GRAY }); });
T(s, "So I built my own oxygen sensor, and I’m testing how close it gets to a real one.", { x: 0.75, y: 5.75, w: 11.83, h: 0.5, fontSize: 21, bold: true, color: C.INK });
notes(s, "Why it matters", 40, "Quick question: how does your body get oxygen to your muscles? Your red blood cells carry it, kind of like buses carrying passengers. SpO2 is the percentage of seats that are filled. When you're healthy and sitting still, it's usually 95 to 100 percent. You can measure it with a clip on your finger, and now even smartwatches claim to. But cheap sensors can be fooled, by moving, by cold hands, even by skin colour. So I built my own and I'm testing how close it gets to a real one.");

/* ---------------- 3. HOW IT WORKS (THE SCIENCE) ---------------- */
s = slide(false, C.OFF); eyebrow(s, "The science"); title(s, "It works with light.");
card(s, 0.75, 2.05, 5.3, 4.7, C.BLACK);
{ const r = ratio("finger_black.jpg"), w = Math.min(5.0, 4.4 / r), h = w * r; s.addImage({ path: A("finger_black.jpg"), x: 0.75 + (5.3 - w) / 2, y: 2.05 + (4.7 - h) / 2, w, h }); }
[["Two lights shine into your fingertip", "one red, one infrared (invisible to us)"],
 ["Oxygen changes how blood soaks up light", "blood full of oxygen soaks up less red light than blood without it"],
 ["The sensor compares the two", "that gives SpO₂; every heartbeat makes the signal pulse, which gives heart rate"]].forEach((st, i) => {
  const y = 2.2 + i * 1.35;
  s.addShape(p.ShapeType.ellipse, { x: 6.5, y, w: 0.55, h: 0.55, fill: { color: C.BLUE }, line: { type: "none" } });
  T(s, String(i + 1), { x: 6.5, y, w: 0.55, h: 0.55, align: "center", valign: "middle", fontSize: 18, bold: true, color: C.WHITE });
  T(s, st[0], { x: 7.3, y: y - 0.02, w: 5.3, h: 0.4, fontSize: 18, bold: true, color: C.INK });
  T(s, st[1], { x: 7.3, y: y + 0.42, w: 5.3, h: 0.7, fontSize: 14.5, color: C.GRAY }); });
T(s, "It’s the same trick as the clip a nurse puts on your finger.", { x: 6.5, y: 6.25, w: 6.1, h: 0.4, fontSize: 15, bold: true, color: C.BLUE });
notes(s, "How it works", 35, "So how can a sensor see oxygen? It shines two lights into your fingertip, a red one and an infrared one you can't see. Blood that's full of oxygen soaks up less red light than blood that isn't. The sensor compares the two lights and works out the SpO2. And every heartbeat makes the signal pulse, so it gets your heart rate too. It's the same trick as the clip a nurse puts on your finger.");

/* ---------------- 4. MY QUESTION ---------------- */
s = slide(false); eyebrow(s, "My question"); title(s, "How close can a homemade sensor get?");
card(s, 0.75, 2.05, 7.0, 2.45);
bar(s, 1.1, 2.33, C.PINK); T(s, "Question", { x: 1.1, y: 2.47, w: 6.3, h: 0.35, fontSize: 15, bold: true, color: C.PINK });
T(s, "How close do my wearable’s oxygen and pulse readings get to a real, Health Canada-authorized finger oximeter? And can it spot short oxygen dips?",
  { x: 1.1, y: 2.88, w: 6.35, h: 1.5, fontSize: 17, color: C.INK });
card(s, 7.95, 2.05, 4.63, 2.45);
bar(s, 8.3, 2.33, C.BLUE); T(s, "My guess (hypothesis)", { x: 8.3, y: 2.47, w: 4.0, h: 0.35, fontSize: 15, bold: true, color: C.BLUE });
T(s, "If I wear it properly and only use good readings, 95% of them will be within 3 points of the real oximeter, because both use the same light trick.",
  { x: 8.3, y: 2.88, w: 4.0, h: 1.55, fontSize: 15, color: C.INK });
[["I change", "which device is measuring: mine or the real one", C.ORANGE], ["I measure", "the gap between them, the dips found, and % of good readings", C.GREEN], ["I keep the same", "person, finger, room, light and settings", C.GRAYL]].forEach((v, i) => {
  const x = 0.75 + i * 4.0; card(s, x, 4.75, 3.83, 1.55); bar(s, x + 0.3, 4.98, v[2]);
  T(s, v[0], { x: x + 0.3, y: 5.12, w: 3.3, h: 0.35, fontSize: 16, bold: true, color: C.INK });
  T(s, v[1], { x: x + 0.3, y: 5.5, w: 3.3, h: 0.7, fontSize: 13.5, color: C.GRAY }); });
T(s, "1 point = 1% on the oxygen scale: 97% vs 95% is a gap of 2 points.", { x: 0.75, y: 6.5, w: 11.83, h: 0.3, fontSize: 12.5, color: C.GRAY });
notes(s, "My question", 40, "Here's my question: how close do my wearable's readings get to a real finger oximeter, one that's authorized by Health Canada? And can my software spot short oxygen dips? My guess is that if I wear it properly and only keep the good readings, 95 percent of them will be within 3 points of the real one. A point is just one percent on the oxygen scale. What I change is which device is measuring. What I measure is the gap between them. And I keep everything else the same: same person, same finger, same room.");

/* ---------------- 5. WHAT I BUILT ---------------- */
s = slide(true, null, "bg_glow_low.jpg"); eyebrow(s, "What I built", { align: "center" }); title(s, "The wearable.", { align: "center", fontSize: 48, y: 0.9 });
{ const h = 3.4, w = h / ratio("model_3d.gif"), x = (13.333 - w) / 2, y = 1.95;   // animated: recorded from the interactive 3D model
  s.addShape(p.ShapeType.roundRect, { x: x - 0.1, y: y - 0.1, w: w + 0.2, h: h + 0.2, rectRadius: 0.2, fill: { color: C.BLACK }, line: { color: C.LINED, width: 0.75 } });
  s.addImage({ path: A("model_3d.gif"), x, y, w, h });
  caption(s, "My 3D model of a later, sealed version (it plays by itself). Version 1 uses the same sensors in an armband.", 1.5, 5.5, 10.33); }
[[`≈ $${PER_WEARABLE}`, "of parts per wearable"], ["Finger + arm", "sensor on the finger, computer on the arm"], ["1 / second", "oxygen + pulse readings"], ["Plug-in wires", "only 4 pins to solder"]].forEach((k, i) => {
  const x = 0.75 + i * 2.45; T(s, k[0], { x, y: 6.0, w: 2.35, h: 0.45, fontSize: 22, bold: true, color: C.WHITE });
  T(s, k[1], { x, y: 6.47, w: 2.35, h: 0.3, fontSize: 12, color: C.GRAYD }); });
qr(s, "qr_3d.png", LINKS.d3, 11.62, 5.95, 0.95); link(s, "Interactive 3D", LINKS.d3, 10.1, 6.25, 1.4, 13, "right");
notes(s, "What I built", 35, `This is what I built. A light sensor sits on your fingertip in a little velcro cuff, and wires run to a small computer, an ESP32, in an armband. It takes one reading every second. The parts cost about ${PER_WEARABLE} dollars per wearable, and almost everything just plugs together. The animation is my 3D model of a smaller, sealed version I'd like to build later.`);

/* ---------------- 6. FROM FINGER TO FILE ---------------- */
s = slide(false); eyebrow(s, "How the data travels"); title(s, "From finger to file.");
[["01", "Finger sensor", "red + infrared light"], ["02", "ESP32 on the arm", "works out oxygen + pulse every second"], ["03", "Bluetooth or USB", "sends one line of data per second"], ["04", "App + analysis", "charts, good-data checks, dips found"]].forEach((f, i) => {
  const x = 0.75 + i * 3.0; card(s, x, 2.1, 2.78, 1.55);
  T(s, f[0], { x: x + 0.28, y: 2.3, w: 2.3, h: 0.3, fontSize: 13, bold: true, color: C.BLUE });
  T(s, f[1], { x: x + 0.28, y: 2.62, w: 2.3, h: 0.4, fontSize: 17, bold: true, color: C.INK });
  T(s, f[2], { x: x + 0.28, y: 3.03, w: 2.3, h: 0.55, fontSize: 12.5, color: C.GRAY }); });
T(s, "Before every test, it checks itself. It has to say READY.", { x: 0.75, y: 4.0, w: 11.8, h: 0.4, fontSize: 18, bold: true, color: C.INK });
card(s, 0.75, 4.52, 7.0, 2.4, C.BLACK);
s.addText([
  { text: "$ python check_device.py   (simulated device)", options: { color: C.GRAYD, breakLine: true } },
  { text: "[PASS] Data arriving        1 reading/s", options: { color: C.GREEND, breakLine: true } },
  { text: "[PASS] Self-test            oxygen OK · motion OK", options: { color: C.GREEND, breakLine: true } },
  { text: "[PASS] Finger on sensor     100%", options: { color: C.GREEND, breakLine: true } },
  { text: "[PASS] Believable values    SpO2 97–98%, HR 60–64", options: { color: C.GREEND, breakLine: true } },
  { text: "RESULT: READY", options: { color: C.WHITE, bold: true } }],
  { isTextBox: true, x: 1.05, y: 4.72, w: 6.5, h: 2.1, margin: 0, fontFace: MONO, fontSize: 12.5, valign: "top", paraSpaceAfter: 3 });
bullets(s, ["No finger? Readings are marked bad and thrown out.", "A broken sensor makes it say NOT READY.", "So far I’ve only tested this on a simulated device."], 8.15, 4.6, 4.45, 15, 0.2);
notes(s, "From finger to file", 30, "Here's how the data travels. The finger sensor sends its light readings to the ESP32, which works out oxygen and pulse every second and sends them over Bluetooth or USB to my app. Before every test, the device checks itself and has to say READY. If there's no finger, or a sensor is broken, it tells me. So far I've only tested that on a simulated device.");

/* ---------------- 7. THE APP ---------------- */
s = slide(false, C.OFF); eyebrow(s, "The app"); title(s, "The companion app.");
const ph = phone(s, "app_tour.gif", 1.05, 2.05, 2.15); phone(s, "phone_live.png", 3.75, 2.05, 2.15);   // left phone plays a tour of the app
caption(s, "App tour, plays by itself", 0.7, 2.05 + ph + 0.15, 2.85); caption(s, "Live: connected to the wearable", 3.45, 2.05 + ph + 0.15, 2.75);
bullets(s, ["Night: the oxygen line through the night, with every dip it found marked in red.",
  "Live: connects to the wearable and shows readings every second.",
  "Saves the same file my analysis uses, so every number can be checked.",
  REAL ? "Charts now come from my real recordings." : "Everything you see here is practice (simulated) data, clearly labelled."], 6.95, 2.15, 5.65, 16, 0.24);
qr(s, "qr_app.png", LINKS.app, 7.05, 5.6, 1.05);
link(s, "Open the app", LINKS.app, 8.4, 5.78, 3, 16);
T(s, "Scan to try it. It has a demo device built in.", { x: 8.4, y: 6.18, w: 4.2, h: 0.3, fontSize: 12.5, color: C.GRAY });
notes(s, "The app", 30, `This is my app. The Night screen shows the oxygen line through the night, with every dip marked in red. The Live screen connects to the wearable and shows readings every second. It saves the same file my analysis uses, so every number can be checked. ${REAL ? "These charts come from my real recordings." : "Right now everything you see is practice data, and it's labelled that way."} You can scan the code and try it.`);

/* ---------------- 8. HOW I'LL TEST IT ---------------- */
s = slide(false); eyebrow(s, REAL ? "How I tested it" : "How I’ll test it"); title(s, REAL ? "How I tested it." : "How I’ll test it.");
[["Permission first", "my teacher, the ethics committee and a signed consent form. Nothing before that, not even on me."],
 ["Sit still for 30 minutes", "my wearable on one finger, the real oximeter on the other hand"],
 ["Write both down every 2 minutes", "15 pairs per session, on several different days"],
 ["Throw out bad readings", "4 automatic checks (next slide)"],
 ["Optional, only if approved", "wear it at night; a few short breath-holds while sitting, to see if dips get spotted"]].forEach((st, i) => {
  const y = 2.05 + i * 0.93; s.addShape(p.ShapeType.ellipse, { x: 0.75, y, w: 0.52, h: 0.52, fill: { color: i === 0 ? C.RED : i === 4 ? C.GRAYL : C.BLUE }, line: { type: "none" } });
  T(s, String(i + 1), { x: 0.75, y, w: 0.52, h: 0.52, align: "center", valign: "middle", fontSize: 17, bold: true, color: C.WHITE });
  T(s, st[0], { x: 1.5, y: y - 0.02, w: 6.95, h: 0.36, fontSize: 16, bold: true, color: C.INK });
  T(s, st[1], { x: 1.5, y: y + 0.33, w: 6.95, h: 0.5, fontSize: 13.5, color: C.GRAY }); });
card(s, 8.75, 2.05, 3.83, 4.55);
T(s, "Safety", { x: 9.05, y: 2.3, w: 3.3, h: 0.35, fontSize: 18, bold: true, color: C.RED });
bullets(s, ["Breath-holds: 20 seconds max, sitting down, an adult watching", "Stop right away if dizzy", "Never while asleep", "Not a medical device: no diagnosis"], 9.05, 2.85, 3.3, 14.5, 0.22);
notes(s, "How I'll test it", 45, "Here's how I'll test it. First, permission: my teacher, the ethics committee and a signed consent form, and nothing happens before that, not even on me. Then I sit still for thirty minutes with my wearable on one finger and the real oximeter on the other hand, and I write down both readings every two minutes. That's fifteen pairs per session, over several days. Bad readings get thrown out automatically. If it's approved, I'll also wear it at night and try a few short breath-holds while sitting, twenty seconds at most, with an adult watching.");

/* ---------------- 9. GOOD READINGS ONLY ---------------- */
s = slide(false); eyebrow(s, "Good readings only"); title(s, "Not every reading counts.");
[["Finger on?", "If the sensor can’t see a finger, the reading is thrown out.", C.BLUE],
 ["Sensor says OK?", "The sensor marks each reading good or bad.", C.GREEN],
 ["Makes sense?", "Anything outside 70–100% is an error.", C.ORANGE],
 ["Not moving?", "Moving fools the light, so 5 seconds around any jolt are skipped.", C.PINK]].forEach((k, i) => {
  const x = 0.75 + (i % 2) * 6.02, y = 2.05 + Math.floor(i / 2) * 1.62; card(s, x, y, 5.81, 1.45); bar(s, x + 0.3, y + 0.25, k[2]);
  T(s, k[0], { x: x + 0.3, y: y + 0.4, w: 5.2, h: 0.4, fontSize: 18, bold: true, color: C.INK });
  T(s, k[1], { x: x + 0.3, y: y + 0.84, w: 5.2, h: 0.5, fontSize: 14, color: C.GRAY }); });
card(s, 0.75, 5.4, 11.83, 1.4, C.BLACK);
T(s, [{ text: "Dips per hour  =  ", options: { color: C.WHITE, bold: true } }, { text: "dips found  ÷  hours of GOOD data", options: { color: C.BLUED, bold: true } }],
  { x: 1.1, y: 5.58, w: 11.2, h: 0.5, fontSize: 22 });
T(s, "Not hours in bed: if the sensor slipped off for an hour, that hour doesn’t count. A dip = oxygen at least 3 points lower for at least 10 seconds.",
  { x: 1.1, y: 6.15, w: 11.2, h: 0.55, fontSize: 13.5, color: C.GRAYD });
notes(s, "Good readings only", 35, "Not every reading counts. Each one has to pass four checks: is a finger on the sensor, does the sensor say the reading is OK, does the number make sense, and was I sitting still? If not, it's thrown out. Then, to count oxygen dips fairly, I divide by the hours of good data, not hours in bed. If the sensor slipped off for an hour, that hour shouldn't count.");

/* ---------------- 10. A DIP IS A CLUE ---------------- */
s = slide(false); eyebrow(s, "What a dip means"); title(s, "An oxygen dip is a clue, not a diagnosis.");
bullets(s, ["Sleep apnea: your breathing stops again and again while you sleep.",
  "Doctors diagnose it in a sleep lab, with sensors on your nose, chest and head.",
  "My device only sees oxygen and pulse. A dip can come from moving or a loose sensor, and some apneas cause no dip at all.",
  "So my project never says whether someone has sleep apnea."], 0.75, 2.15, 7.3, 16, 0.22);
card(s, 8.45, 2.1, 4.13, 2.75, C.BLACK);
T(s, "936 million", { x: 8.75, y: 2.4, w: 3.6, h: 0.75, fontSize: 40, bold: true, color: C.WHITE });
T(s, "adults worldwide are estimated to have sleep apnea, and most don’t know it (Benjafield et al., 2019). That’s why it matters not to over-claim.", { x: 8.75, y: 3.25, w: 3.6, h: 1.5, fontSize: 13.5, color: C.GRAYD });
[["Oxygen", "my device sees it ✓", C.BLUE], ["Pulse", "my device sees it ✓", C.PINK], ["Breathing + sleep", "my device can’t see them ✗", C.GRAY]].forEach((b, i) => {
  const x = 0.75 + i * 4.0; card(s, x, 5.45, 3.83, 1.35);
  T(s, b[0], { x: x + 0.3, y: 5.62, w: 3.3, h: 0.5, fontSize: 22, bold: true, color: b[2] });
  T(s, b[1], { x: x + 0.3, y: 6.2, w: 3.3, h: 0.4, fontSize: 14, color: C.GRAY }); });
notes(s, "A dip is a clue", 35, "Now, an important point. Sleep apnea is when your breathing stops again and again while you sleep. Doctors diagnose it in a sleep lab with sensors on your nose, chest and head. My device only sees oxygen and pulse. A dip could just be me moving, and some apneas don't cause a dip at all. So a dip is a clue, not a diagnosis, and my project never says whether someone has sleep apnea.");

/* ---------------- 11. WHAT I'LL MEASURE / WHAT I MEASURED ---------------- */
s = slide(false); eyebrow(s, REAL ? "Results" : "Results · not collected yet"); title(s, REAL ? "What I measured." : "What I’ll measure.");
tag(s, REAL ? "Real recordings" : "Practice data");
{ const v = SP ? [
    ["Average gap", "does mine read high or low on average?", `${pts(SP.bias)} points`],
    ["95% range", "how far apart the two usually are", `${pts(SP.loa_low)} to ${pts(SP.loa_high)} points`],
    ["Heart-rate gap", "the same thing, for pulse", HR ? `${pts(HR.loa_low)} to ${pts(HR.loa_high)} bpm` : "not measured"],
    ["Good data", "% of readings that passed the 4 checks", NI ? `${NI.valid_pct.toFixed(0)}% (${NI.valid_hours.toFixed(1)} of ${NI.total_hours.toFixed(1)} h)` : "see sessions"],
    ["Oxygen dips", "dips per hour of good data (not a diagnosis)", NI ? `${NI.rate.toFixed(1)} per hour (${NI.events} dips)` : "no night recordings"]] : [];
  const head = REAL ? ["What", "In plain words", "My result"] : ["What", "In plain words", "Practice data", "Real result"];
  table(s, [head].concat(v.map((r) => REAL ? r : r.concat(["coming"]))),
    { x: 0.75, y: 2.05, w: 11.83, colW: REAL ? [2.6, 5.6, 3.63] : [2.4, 5.0, 2.93, 1.5], fontSize: 14, rowH: 0.56, softCols: [1] }); }
card(s, 0.75, 5.75, 11.83, 1.0, REAL ? C.CARD : "FFF4E5");
T(s, REAL ? [{ text: `From ${SP.pairs} pairs of readings in ${SP.sessions} sessions. `, options: { bold: true, color: C.INK } }, { text: "The dip count is not a sleep-apnea score: it only counts oxygen dips.", options: { color: C.INK } }]
          : [{ text: "These numbers come from fake (simulated) data. ", options: { bold: true, color: "B25000" } }, { text: "They only prove my code works. The real numbers come after testing. The dip count is not a sleep-apnea score.", options: { color: C.INK } }],
  { x: 1.05, y: 5.92, w: 11.3, h: 0.7, fontSize: 14 });
notes(s, "What I'll measure", 40, REAL
  ? `Here's what I measured, from ${SP.pairs} pairs of readings over ${SP.sessions} sessions. On average my wearable read ${pts(SP.bias)} points compared with the real oximeter, and 95 percent of the gaps were between ${pts(SP.loa_low)} and ${pts(SP.loa_high)} points.${NI ? ` At night, ${NI.valid_pct.toFixed(0)} percent of the data was good, and it found ${NI.rate.toFixed(1)} dips per hour of good data, which is not a sleep-apnea score.` : ""}`
  : "This is what I'll measure. The average gap tells me if my wearable reads high or low. The 95 percent range tells me how far apart the two usually are. I'll also check heart rate, how much of the data is good, and how many oxygen dips it finds per hour of good data. The numbers you see now are from fake, simulated data. They only prove my code works. The real ones come after testing.");

/* ---------------- 12. AM I RIGHT? ---------------- */
s = slide(false, C.OFF); eyebrow(s, REAL ? "Results" : "Results · how they’ll look"); title(s, REAL ? "Was I right?" : "How I’ll know if I’m right.");
tag(s, REAL ? "Real recordings" : "Practice data");
chartCard(s, "validation.png", 0.75, 2.05, 5.6, 4.15); chartCard(s, "oxygen.png", 6.55, 2.05, 6.03, 4.15);
caption(s, "Each dot = one pair of readings. Green band = within 3 points.", 0.75, 6.28, 5.6);
caption(s, NI ? "Oxygen through the night. Red stripes = dips found." : "Oxygen through the night (no real night recordings).", 6.55, 6.28, 6.03);
T(s, REAL ? (SP.within3 ? `95% of the gaps were between ${pts(SP.loa_low)} and ${pts(SP.loa_high)} points: inside ±3, so my guess held up, for sitting still.`
                        : `95% of the gaps were between ${pts(SP.loa_low)} and ${pts(SP.loa_high)} points: wider than ±3, so my guess did not hold up.`)
          : "I’m right if 95% of the dots land inside the green band. With practice data they do, but that proves nothing yet.",
  { x: 0.75, y: 6.65, w: 11.83, h: 0.4, fontSize: 15, bold: true, color: C.INK });
notes(s, "Am I right?", 35, REAL
  ? `Here's how I check my guess. Each dot is one pair of readings, and the green band is plus or minus three points. ${SP.within3 ? "Ninety-five percent of the gaps fell inside the band, so my guess held up, at least for sitting still." : "Ninety-five percent of the gaps did not fit inside the band, so my guess did not hold up."} On the right is the oxygen line through a night, with each dip marked in red.`
  : "Here's how I'll know if I'm right. In this chart, each dot is one pair of readings taken at the same moment, and the green band is plus or minus three points. If 95 percent of the dots land inside the band, my guess passes. With practice data they do, but that proves nothing yet. On the right is the oxygen line through a night, with each dip in red.");

/* ---------------- 13. WHAT COULD GO WRONG ---------------- */
s = slide(true, null, "bg_glow_corner.jpg"); eyebrow(s, "Limits"); title(s, "What could go wrong.");
T(s, "Things that fool the sensor", { x: 0.75, y: 2.05, w: 5.6, h: 0.4, fontSize: 19, bold: true, color: C.BLUED });
bullets(s, ["Moving, a cuff that’s too tight, cold hands, room light", "Oximeters can read too high on darker skin (Sjoding et al., 2020)", "Even the real oximeter is only about ±2 points accurate"], 0.75, 2.6, 5.7, 15, 0.18, C.GRAYL);
T(s, "Limits of my test", { x: 6.77, y: 2.05, w: 5.6, h: 0.4, fontSize: 19, bold: true, color: C.PINKD });
bullets(s, ["Only one person: me", "Sitting awake isn’t the same as sleeping", "Holding your breath isn’t sleep apnea", "Nobody checks the overnight dips"], 6.77, 2.6, 5.8, 15, 0.18, C.GRAYL);
card(s, 0.75, 5.45, 11.83, 1.3);
s.addText([{ text: "Estimate, still to measure:  ", options: { bold: true, color: C.ORANGED } }, { text: "Bluetooth uses a lot of power, so a small battery might last only 4–5 hours. That’s why version 1 plugs into a phone charger.", options: { color: C.WHITE } }],
  { isTextBox: true, x: 1.1, y: 5.65, w: 11.15, h: 0.95, margin: 0, fontFace: F, fontSize: 15, valign: "top" });
notes(s, "What could go wrong", 40, "What could go wrong? Lots of things can fool the sensor: moving, a cuff that's too tight, cold hands, even room light. Research has found that oximeters can read too high on darker skin. And even the real oximeter is only accurate to about two points. My test has limits too: there's only one person, me; sitting awake isn't sleeping; holding your breath isn't sleep apnea; and nobody can check the dips at night.");

/* ---------------- 14. HOW THE PROJECT CHANGED ---------------- */
s = slide(false); eyebrow(s, "Project history · Sept → now"); title(s, "How the project changed.");
table(s, [["", "My first version (September)", "Now"],
  ["The question", "Can a cheap wearable catch sleep apnea?", "How accurate is it, and can it spot oxygen dips?"],
  ["What it counted", "“Apnea events” and a sleep-apnea score", "Oxygen dips per hour of good data, with no diagnosis"],
  ["Results", "Fake numbers shown as if they were real", "Fake numbers clearly labelled; real ones after testing"],
  ["Good data", "Only 2 checks; bad stretches still counted", "4 checks; only good data counts"],
  ["Breath-holds", "Said to prove it finds apnea", "Optional; only checks whether dips get spotted"],
  ["Permission", "Ethics form drafted", "Teacher agreed Oct 9; nothing tested before approval"],
  ["Parts", "List not checked", "Rechecked, code compiles, every piece fits"]],
  { x: 0.75, y: 1.85, w: 11.83, colW: [2.0, 4.65, 5.18], fontSize: 13, rowH: 0.5, softCols: [1] });
card(s, 0.75, 6.42, 11.83, 0.52, "FFF4E5");
T(s, [{ text: "Why it changed: ", options: { bold: true, color: "B25000" } }, { text: "my teacher asked how I’d tell an oxygen dip from a real apnea. With just oxygen and pulse, I can’t.", options: { color: C.INK } }],
  { x: 1.05, y: 6.53, w: 11.3, h: 0.32, fontSize: 13 });
notes(s, "How the project changed", 30, "My project changed a lot. In September, I said my wearable could catch sleep apnea, and I showed fake numbers as if they were real results. Then my teacher asked a great question: how would I tell an oxygen dip from a real apnea? Honestly, with just oxygen and pulse, I can't. So now I test how accurate the wearable is and count oxygen dips, and every fake number is labelled.");

/* ---------------- 15. WHERE I AM NOW ---------------- */
s = slide(false); eyebrow(s, "Where I am now"); title(s, REAL ? "What’s done." : "What’s done, and what’s next.");
card(s, 0.75, 2.05, 5.81, 4.7); card(s, 6.77, 2.05, 5.81, 4.7);
T(s, "Done ✓", { x: 1.1, y: 2.28, w: 5.1, h: 0.4, fontSize: 20, bold: true, color: C.GREEN });
bullets(s, (REAL ? ["Designed it, and built the 3D model", "Wrote the code and the app", "Got approval and signed consent", `Tested it: ${SP.pairs} pairs in ${SP.sessions} sessions`, "Analysed the results"]
                 : ["Designed it, and built the 3D model", "Wrote the code (it compiles for the real board)", "Built the app and the analysis", "Checked every part and how they fit", "Teacher agreed to the new plan (Oct 9)"]), 1.1, 2.85, 5.2, 15, 0.2);
T(s, "Next →", { x: 7.12, y: 2.28, w: 5.1, h: 0.4, fontSize: 20, bold: true, color: C.ORANGE });
bullets(s, (REAL ? ["Test more people (with permission)", "Compare with a hospital-grade oximeter", "Build the smaller sealed version"]
                 : ["Teacher’s OK on the revised proposal", "Ethics approval + signed consent", "Build it and pass the self-check", "Accuracy tests on several days", "Real results by January 11"]), 7.12, 2.85, 5.2, 15, 0.2);
notes(s, "Where I am now", 25, REAL ? "Here's where I am. The design, code and app are done, I got approval, and I've tested it and analysed the results. Next, I'd like to test more people, compare it with a hospital-grade oximeter, and build the smaller version."
  : "Here's where I am. The design, the code, the app and the parts check are done, and my teacher agreed to the new plan. Next: the approvals, building it, testing it over several days, and having real results by January eleventh.");

/* ---------------- 16. CONCLUSION ---------------- */
s = slide(true, null, "bg_glow_low.jpg"); eyebrow(s, "Conclusion"); title(s, REAL ? "What I found." : "No conclusion yet.", { fontSize: 54, h: 1.1 });
T(s, REAL ? `Sitting still, 95% of my wearable’s readings were within ${pts(SP.loa_low)} to ${pts(SP.loa_high)} points of the real oximeter. ${SP.within3 ? "My hypothesis was supported, for sitting still." : "My hypothesis was not supported."}`
          : "I haven’t tested it on a real person yet, so I don’t know if my guess is right.",
  { x: 0.75, y: 2.15, w: 11.8, h: 0.8, fontSize: 19, color: C.GRAYL });
T(s, REAL ? "What this shows" : "What I’ll be able to say", { x: 0.75, y: 3.2, w: 7.6, h: 0.4, fontSize: 17, bold: true, color: C.WHITE });
bullets(s, ["How close a homemade sensor gets to a real oximeter, sitting still", "How much of the data is good", "Whether it spots dips at the right times (if approved)"], 0.75, 3.7, 7.5, 15, 0.12, C.GRAYL);
T(s, "What it can’t say", { x: 0.75, y: 5.05, w: 7.6, h: 0.4, fontSize: 17, bold: true, color: C.WHITE });
bullets(s, ["Whether anyone has, or doesn’t have, sleep apnea"], 0.75, 5.55, 7.5, 15, 0.12, C.GRAYL);
qr(s, "qr_app.png", LINKS.app, 8.95, 3.4, 1.45); qr(s, "qr_3d.png", LINKS.d3, 10.98, 3.4, 1.45);
T(s, "App", { x: 8.95, y: 5.0, w: 1.45, h: 0.3, align: "center", fontSize: 13, color: C.GRAYD });
T(s, "3D model", { x: 10.98, y: 5.0, w: 1.45, h: 0.3, align: "center", fontSize: 13, color: C.GRAYD });
T(s, "Thanks! Questions?", { x: 0.75, y: 6.3, w: 11.8, h: 0.6, fontSize: 28, bold: true, color: C.WHITE });
notes(s, "Conclusion", 25, REAL
  ? `So what did I find? Sitting still, 95 percent of my wearable's readings were within ${pts(SP.loa_low)} to ${pts(SP.loa_high)} points of the real oximeter, so ${SP.within3 ? "my hypothesis was supported, at least for sitting still" : "my hypothesis was not supported"}. What it can't tell you is whether anyone has sleep apnea. Thanks for listening! Any questions?`
  : "So, no conclusion yet, because I haven't tested it on a real person. When I do, I'll be able to say how close a homemade sensor gets to a real one and how much of the data is good. What it will never tell you is whether someone has sleep apnea. Thanks for listening! Any questions?");

/* ================= APPENDIX (in slides, not presented) ================= */
const atitle = (s, t) => title(s, t, { fontSize: 30, h: 0.7 });
s = slide(false); appendix(s); eyebrow(s, "Appendix A · Materials"); atitle(s, "Parts, exact sizes and where to buy.");
const L = (t, u) => ({ text: t, options: { hyperlink: { url: u, tooltip: u }, color: C.BLUE } });
// parts:start (generated by update_parts.py from parts.json)
const parts = [
  ["AITRIP ESP32 ESP-WROOM-32 board, USB-C, CP2102, 30-pin (1 pc)", "≈ 52 × 28 mm · header pins pre-soldered (check photos) · ≈ $32.68", "Processor + Bluetooth Classic", "https://www.amazon.ca/AITRIP-ESP-WROOM-32-Development-Microcontroller-Compatible/dp/B0DF2YJSHN"],
  ["HiLetgo MAX30102 breakout (model 3-01-1506, 1 pc)", "14 × 14 mm · header pins loose: solder 4 · ≈ $12.99", "SpO₂ + heart rate (finger cuff)", "https://www.amazon.ca/HiLetgo-MAX30102-Breakout-Oximetry-Solution/dp/B07QC67KMQ"],
  ["SHILLEHTEK MPU-6050 GY-521, pre-soldered (2-pack)", "≈ 21 × 16 mm · 3–5 V · I²C · ≈ $13.00", "Movement check + position (exploratory)", "https://www.amazon.ca/Pre-Soldered-Accelerometer-Raspberry-Compatible-Arduino/dp/B0BMY15TC4"],
  ["ELEGOO 120 Dupont wires (EL-CP-004): 40 M-F, 40 M-M, 40 F-F", "20 cm each · ≈ $12.99", "Plug-in wiring, no soldering", "https://www.amazon.ca/Elegoo-120pcs-Multicolored-Breadboard-arduino/dp/B01EV70C78"],
  ["GUZACK running armband with zipper pouch, size M (phones up to 6.9″)", "pouch holds a 6.9″ phone, far bigger than the 52 × 28 mm board · ≈ $16.99", "Holds the ESP32 on the forearm", "https://www.amazon.ca/Running-Zipper-Black-Up-6-9/dp/B09ST4HGYS"],
  ["Anker USB-A to USB-C cable, 10 ft (3 m), 2-pack, 480 Mbps data", "3 m · charging + data (480 Mbps), so it also uploads the code · ≈ $20.79", "All-night power + code upload", "https://www.amazon.ca/Anker-2-Pack-Premium-Samsung-Galaxy/dp/B0CLXZ5XK4"],
  ["Anker USB-C to USB 3.0 female adapter (2-pack)", "USB-C plug → USB-A socket · ≈ $17.99", "Plug the cable into a MacBook", "https://www.amazon.ca/Adapter-Anker-High-Speed-Transfer-Notebook/dp/B08HZ6PS61"],
  ["VELCRO Brand Wide Straps VEL-30768-AMS, black", "1 in (25 mm) × 30 ft · self-gripping · cut ≈ 80 mm · ≈ $17.97", "Finger cuff", "https://www.amazon.ca/VELCRO-Brand-VEL-30768-AMS-Self-Gripping-Organization/dp/B09QH2NVM1"],
  ["Elite Medica Premium Fingertip Pulse Oximeter EM-PO2 (black)", "listed as Health Canada authorized · 70–100% · 2 AAA included · licence no. not shown: check the box · ≈ $31.99", "Reference for the accuracy test", "https://www.amazon.ca/Elite-Medica-Fingertip-Saturation-Batteries/dp/B0DSGP91PB"]];
// parts:end
table(s, [["Part", "Size", "Purpose", "Buy"]].concat(parts.map((r) => [r[0], r[1], r[2], { text: [L("Amazon.ca ›", r[3])] }])),
  { x: 0.75, y: 1.7, w: 11.83, colW: [4.25, 3.85, 2.53, 1.2], fontSize: 10.5, rowH: 0.4, softCols: [1, 2] });
// parts-note:start (generated by update_parts.py from parts.json)
T(s, "Checked Nov 29, 2026 from Amazon.ca search results; prices change, check at checkout. One wearable ≈ $177.39 before tax. Shared items are bought once. Only the MAX30102 needs soldering (4 pins).", { x: 0.75, y: 6.62, w: 11.8, h: 0.45, fontSize: 10.5, color: C.GRAY });
// parts-note:end
notes(s, "Appendix A — materials", 0, "Appendix — not presented. Full parts list with exact dimensions and links.");

s = slide(false); appendix(s); eyebrow(s, "Appendix A · Fit check"); atitle(s, "How the parts fit together.");
table(s, [["Connection", "Plug → socket · power / signal", "Check"],
  ["ESP32 pins → jumper wires", "2.54 mm male pins → female plugs", "✅"],
  ["MAX30102 → wires", "solder 4 pins, then female plugs · VIN on 3V3, data at 3.3 V", "✅ (1.8 V pull-up fix if not detected)"],
  ["GY-521 → wires", "pre-soldered pins · VCC on VIN (board takes 3–5 V) · address 0x68, AD0 empty", "✅"],
  ["ESP32 → cable → charger / Mac", "USB-C ↔ USB-A (adapter on a MacBook) · 480 Mbps data, so it uploads code", "✅"],
  ["Firmware → board", "ESP32 Dev Module · Arduino-ESP32 3.3.x · SparkFun MAX3010x 1.1.2", "✅ compiled Nov 29, 2026"],
  ["Bluetooth", "ESP32-WROOM-32 has Bluetooth Classic · the USB cable is the backup", "✅"]],
  { x: 0.75, y: 1.65, w: 11.83, colW: [2.9, 6.53, 2.4], fontSize: 11, rowH: 0.4, softCols: [1] });
T(s, "Physical fit", { x: 0.75, y: 5.3, w: 5.6, h: 0.35, fontSize: 15, bold: true, color: C.INK });
bullets(s, ["14 mm sensor on 25 mm-wide VELCRO", "80 mm cuff around a 55–70 mm finger (10–25 mm overlap)", "40 cm wires for a 25–35 cm forearm-to-fingertip run", "Board + GY-521 in a pouch made for a 6.9″ phone", "3 m cable from armband to bedside charger"], 0.75, 5.7, 5.8, 11.5, 0.04);
T(s, "Don’t substitute", { x: 6.95, y: 5.3, w: 5.6, h: 0.35, fontSize: 15, bold: true, color: C.RED });
bullets(s, ["ESP32-S3 / C3 / C6 boards: no Bluetooth Classic", "MAX30100 (a different chip)", "Charge-only USB cables (can’t upload code)", "Arduino-ESP32 version 4.x (drops Bluetooth Serial)"], 6.95, 5.7, 5.6, 11.5, 0.04);
notes(s, "Appendix A — fit check", 0, "Appendix — not presented. How every purchased part connects and fits, and what not to substitute. The firmware was compile-checked for the ESP32 Dev Module on Nov 29, 2026.");

s = slide(false); appendix(s); eyebrow(s, "Appendix B · Full protocol (planned)"); atitle(s, "Full experimental protocol (planned, not yet started).");
const proto = [
  ["Approvals first.", "Ms. Ireland accepts the revised proposal, the ethics committee approves, and informed consent is signed (participant and parent/guardian). No data is collected from anyone, including me, before all three."],
  ["Build and device check.", "MAX30102 → 3V3 / GND / GPIO 21 / 22; GY-521 → VIN / GND / SDA→GPIO 33 / SCL→GPIO 32 (two separate I²C buses); USB power. check_device.py must report READY before every session."],
  ["Accuracy sessions (main test).", "Seated, awake, at rest, warm hands. Wearable on one index finger, reference oximeter on the other hand. Every 2 min: time, reference SpO₂ and heart rate (15 pairs per 30-min session); several sessions on different days. validate.py: bias, 95% limits of agreement, mean absolute difference."],
  ["Signal-quality checks.", "Each 1-s reading counts only if a finger is present, the sensor marks it valid, SpO₂ is 70–100%, and there is no sudden movement within 5 s. Every report states the % of valid signal."],
  ["Overnight recordings (only if approved).", "% valid signal and desaturation events per hour of valid recording. The reference cannot record overnight, so these events cannot be verified. The rate is not an apnea–hypopnea index."],
  ["Breath-hold test (optional, only if approved).", "Awake, seated, adult-supervised, holds of at most 20 s, stop at any discomfort; start and end times logged. Tests only whether induced dips are flagged; it does not validate detecting sleep apnea during sleep."],
  ["Analysis.", "analyze.py (events, valid hours) and validate.py (agreement). Position, heart-rate and breathing-rate scripts are exploratory (Appendix D) and are not used to test the hypothesis."],
  ["Controls.", "Same participant, finger and cuff tightness, room and lighting, firmware, reference oximeter and detection settings (3-point drop, ≥ 10 s, 120-s baseline)."]];
proto.forEach((t, i) => { const y = 1.68 + i * 0.67;
  T(s, String(i + 1), { x: 0.75, y, w: 0.4, h: 0.4, fontSize: 14, bold: true, color: i === 0 ? C.RED : C.BLUE });
  s.addText([{ text: t[0] + "  ", options: { bold: true, color: C.INK } }, { text: t[1], options: { color: C.GRAY } }],
    { isTextBox: true, x: 1.2, y, w: 11.4, h: 0.6, margin: 0, fontFace: F, fontSize: 12, valign: "top" }); });
notes(s, "Appendix B — protocol", 0, "Appendix — not presented. Planned step-by-step protocol, including approvals, signal-quality checks and controls. None of these steps has been carried out yet.");

s = slide(false); appendix(s); eyebrow(s, "Appendix C · Design plans"); atitle(s, "Wiring (v1) and case layout (v2).");
table(s, [["From", "To (ESP32)", "Notes"],
  ["MAX30102 VIN / GND", "3V3 / GND", "never 5 V"], ["MAX30102 SDA / SCL", "GPIO 21 / 22", "I²C bus 0"],
  ["GY-521 VCC / GND", "VIN / GND", "5 V from USB"], ["GY-521 SDA / SCL", "GPIO 33 / 32", "I²C bus 1, 100 kHz"],
  ["Power", "USB-C port", "3 m cable to charger"], ["Status LED", "GPIO 2", "blinks each reading"]],
  { x: 0.75, y: 1.75, w: 6.6, colW: [2.7, 1.9, 2.0], fontSize: 12, rowH: 0.4, softCols: [2] });
img(s, "wiring_v1.png", 1.6, 4.75, 4.0);
card(s, 7.7, 1.75, 4.88, 3.6, C.BLACK);
{ const h = 3.2, w = h / ratio("exploded_black.jpg"); s.addImage({ path: A("exploded_black.jpg"), x: 7.7 + (4.88 - w) / 2, y: 1.95, w, h }); }
caption(s, "v2: the stack inside the 25 mm-tall case", 7.7, 5.45, 4.88);
T(s, "Planned v2: a 70 × 45 × 29 mm box with its own battery. Layer heights: battery 6 mm + ESP32 with pins ≈ 13 mm + GY-521 ≈ 3 mm ≈ 22 mm, inside the box’s 25 mm. v1 uses each sensor’s own pins, so nothing needs splicing.",
  { x: 7.7, y: 5.85, w: 4.88, h: 1.2, fontSize: 12, color: C.GRAY });
notes(s, "Appendix C — design plans", 0, "Appendix — not presented. Prototype v1 wiring table, and the planned v2 case layout with layer heights. Neither has been built yet.");

s = slide(false); appendix(s); eyebrow(s, "Appendix D · Exploratory ideas"); atitle(s, "Exploratory ideas (simulated data only).");
table(s, [["Idea (script)", "Demonstration output (simulated)", "Why it is not a finding"],
  ["Body position (position.py)", "events per valid hour: back 3.8, stomach 3.2, left 1.3, right 1.1", "simulated; few hours per position; not an apnea measure"],
  ["Machine-learning flagger (train_model.py)", "recall 0.63 vs rule-based 0.63, on simulated labels", "labels are invented; breath-hold labels would not validate apnea detection"],
  ["Heart-rate patterns (heart.py)", "1 fast stretch (> 100 bpm), 1 very slow, 1 unsteady", "per-second optical heart rate cannot identify arrhythmias"],
  ["Breathing-rate estimate (signals.py, asthma.py)", "13.5 breaths/min; higher late in the simulated night", "estimated from heart-rate rhythm, never measured; cannot detect asthma"],
  ["Device check (check_device.py)", "simulated device: healthy → READY; broken motion sensor → NOT READY", "not yet run on real hardware"]],
  { x: 0.75, y: 1.75, w: 11.83, colW: [3.4, 4.4, 4.03], fontSize: 12, rowH: 0.6, softCols: [2] });
card(s, 0.75, 5.5, 11.83, 0.62, "FFF4E5");
T(s, [{ text: "Demonstration data only. ", options: { bold: true, color: "B25000" } }, { text: "These ideas are outside the revised scope and are not used to test the hypothesis.", options: { color: C.INK } }],
  { x: 1.05, y: 5.66, w: 11.3, h: 0.35, fontSize: 12.5 });
link(s, "All code, data tools and raw CSV format on GitHub", LINKS.code, 0.75, 6.32, 8, 13.5);
link(s, "Build guide: buy, build, connect", LINKS.build, 0.75, 6.68, 8, 13.5);
notes(s, "Appendix D — exploratory ideas", 0, "Appendix — not presented. Exploratory analyses shown only on simulated demonstration data. None of these numbers is a finding, and none of these ideas is part of the revised research question.");

s = slide(false); appendix(s); eyebrow(s, "Bibliography · APA"); atitle(s, "References.");
["American Academy of Sleep Medicine. (2014). International classification of sleep disorders (3rd ed.).",
 "Benjafield, A. V., et al. (2019). Estimation of the global prevalence and burden of obstructive sleep apnoea: A literature-based analysis. The Lancet Respiratory Medicine, 7(8), 687–698.",
 "Berry, R. B., et al. (2012). Rules for scoring respiratory events in sleep. Journal of Clinical Sleep Medicine, 8(5), 597–619.",
 "Bland, J. M., & Altman, D. G. (1986). Statistical methods for assessing agreement between two methods of clinical measurement. The Lancet, 327(8476), 307–310.",
 "International Organization for Standardization. (2017). Medical electrical equipment — Part 2-61: Particular requirements for basic safety and essential performance of pulse oximeter equipment (ISO 80601-2-61:2017).",
 "Jubran, A. (2015). Pulse oximetry. Critical Care, 19, 272.",
 "Kapur, V. K., et al. (2017). Clinical practice guideline for diagnostic testing for adult obstructive sleep apnea. Journal of Clinical Sleep Medicine, 13(3), 479–504.",
 "Maxim Integrated. (2020). MAX30102 high-sensitivity pulse oximeter and heart-rate sensor [Datasheet].",
 "Sjoding, M. W., Dickson, R. P., Iwashyna, T. J., Gay, S. E., & Valley, T. S. (2020). Racial bias in pulse oximetry measurement. New England Journal of Medicine, 383(25), 2477–2478.",
 "Task Force of the European Society of Cardiology and NASPE. (1996). Heart rate variability: Standards of measurement, physiological interpretation, and clinical use. Circulation, 93(5), 1043–1065."]
  .forEach((r, i) => T(s, r, { x: 0.75, y: 1.75 + i * 0.52, w: 11.8, h: 0.5, fontSize: 12, color: C.GRAY }));
notes(s, "Bibliography", 0, "Appendix — not presented. References in APA style.");

/* ---------------- write deck + speaker script ---------------- */
const out = process.argv[2] || path.join(__dirname, "..", "Night_Signal_Presentation.pptx");
p.writeFile({ fileName: out }).then((f) => {
  const oral = NOTES.filter((n) => n[1] > 0), total = oral.reduce((a, n) => a + n[1], 0);
  let md = `# Night Signal — speaker script\n\nTarget: ${Math.floor(total / 60)} min ${total % 60} s spoken (limit 7–10 min) + 3 min questions.\n\n| # | Slide | Time | Running |\n|---|---|---|---|\n`;
  let run = 0; oral.forEach((n, i) => { run += n[1]; md += `| ${i + 1} | ${n[0]} | ${n[1]} s | ${Math.floor(run / 60)}:${String(run % 60).padStart(2, "0")} |\n`; });
  md += "\n";
  oral.forEach((n, i) => { md += `## ${i + 1}. ${n[0]}  (${n[1]} s)\n\n${n[2]}\n\n`; });
  md += "## Appendix slides (A–D) and bibliography are in the deck but not presented.\n";
  fs.writeFileSync(path.join(__dirname, "speaker_script.md"), md);
  let r = 0; const cards = oral.map((n, i) => { r += n[1]; return { n: i + 1, title: n[0], secs: n[1], running: `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`, cues: n[3], next: n[4], script: n[2] }; });
  fs.writeFileSync(path.join(__dirname, "cue_cards.json"), JSON.stringify({ total: total, cards, qa: QA }, null, 1));
  console.log("wrote", f, `| ${oral.length} presented slides, ${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")} spoken`);
});
