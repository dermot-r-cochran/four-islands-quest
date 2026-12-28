#!/usr/bin/env node
/* check_engine — the page's own engine, run in real JavaScript.
 *
 * tools/validate.py reads the world as data and teller/ plays it in
 * Python, so neither can see a defect that lives in the page's script:
 * a TypeError in a render function passes both and stops a reader at a
 * beat with no button to go on. This check runs the <script> of
 * index.html in Node, against a small stub of the DOM and of
 * localStorage, and clicks through it the way a reader would.
 *
 * Node built-ins only (node:fs, node:vm, node:crypto): nothing to
 * install, and the GitHub runner ships Node. It is this repository's
 * own tool and is not one of the shared ones. It reads the world from
 * the page rather than knowing it, so a fork's world is checked the
 * same way.
 *
 *     node tools/check_engine.js [--page PATH] [--digest]
 *
 * Named checks (the README cites them by these names):
 *
 *   every route plays      every route through the chapters, taking each
 *                          choice in turn, looking at every examinable and
 *                          company on the way, reaches the last endcard
 *                          with nothing thrown
 *   stages ahead stay hidden
 *                          at every step the quest log lists the stages
 *                          reached, in order, and none ahead of them,
 *                          then the held line
 *   every choice converges choosing any choice at a beat opens the next
 *                          beat in the chapter
 *   a variant only after its choice
 *                          in a placeholder world, a variant shows only
 *                          once the choice that sets its fact is taken,
 *                          a "+1" fact waits a chapter, and restarting the
 *                          chapter withdraws it
 *   a save replays         reloading the page from its saves shows the
 *                          same transcript, and the same saves against
 *                          edited prose show the new prose at the same
 *                          places
 *   a finished chapter grows
 *                          in a placeholder world, a reader who finished a
 *                          chapter before it gained a beat at its end meets
 *                          that beat's prose with its choices, once, and
 *                          the chapter still plays to its endcard
 *   keyless beats play     placeholder worlds whose beats leave out
 *                          `choices` (beside a `continueLabel`) or
 *                          `presences`, or give `choices: []`, play to
 *                          their endcard
 *
 * --digest prints a SHA-256 of everything the engine rendered on each
 * route, for comparing two versions of the page by hand. It is never a
 * gate: an edit to the prose changes it, as it should.
 *
 * Exit status is non-zero if anything failed.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const args = process.argv.slice(2);
const pageArg = args.indexOf("--page");
const PAGE = pageArg >= 0 ? args[pageArg + 1]
  : path.join(__dirname, "..", "index.html");
const DIGEST = args.includes("--digest");
const ROUTE_LIMIT = 4096; // beyond this, a stride through the routes

const fails = [];
function fail(check, msg) { fails.push(`${check}: ${msg}`); }

/* ---------- the page, split into shell, world data and engine ---------- */

const html = fs.readFileSync(PAGE, "utf8").replace(/\r\n/g, "\n");
const open = html.indexOf("<script>"), close = html.lastIndexOf("</script>");
if (open < 0 || close < open) {
  console.error("check_engine: no <script> in " + PAGE);
  process.exit(1);
}
const SHELL = html.slice(0, open);
const SCRIPT = html.slice(open + "<script>".length, close);
const engineAt = SCRIPT.search(/\/\*\s*=+\s*\n\s*ENGINE\b/);
if (engineAt < 0) {
  console.error("check_engine: no ENGINE banner in the page's script");
  process.exit(1);
}
const ENGINE = SCRIPT.slice(engineAt);

/* ---------- a stub DOM: only what the engine touches ---------- */

class El {
  constructor(tag, id) {
    this.tagName = tag; this.id = id || "";
    this.children = []; this.parent = null; this.listeners = {};
    this.className = ""; this.hidden = false; this.type = "";
    this.src = ""; this.alt = ""; this.loading = "";
    this._text = "";
  }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  remove() {
    if (!this.parent) return;
    this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  set innerHTML(v) { this.children = []; this._text = String(v); }
  get innerHTML() { return this._text; }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join("");
  }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  addEventListener(kind, fn) { (this.listeners[kind] ||= []).push(fn); }
  click() { for (const fn of this.listeners.click || []) fn(); }
  scrollIntoView() {}
  /* what a reader sees here, as one string */
  shown() {
    if (this.hidden) return "";
    const kids = this.children.map((c) => c.shown()).join("");
    return `<${this.tagName}${this.className ? "." + this.className : ""}` +
      `${this.src ? " src=" + this.src : ""}${this.alt ? " alt=" + this.alt : ""}>` +
      this._text + kids + `</${this.tagName}>`;
  }
  all(pred, out = []) {
    for (const c of this.children) { if (pred(c)) out.push(c); c.all(pred, out); }
    return out;
  }
}

/* Every element of the shell that carries an id, with its own text. */
function shellElements() {
  const byId = {};
  const re = /<([a-z0-9]+)\b[^>]*\bid="([^"]+)"[^>]*>([^<]*)/gi;
  let m;
  while ((m = re.exec(SHELL + "</body>"))) {
    const el = new El(m[1].toLowerCase(), m[2]);
    if (/\bhidden\b/.test(m[0].slice(0, m[0].indexOf(">")))) el.hidden = true;
    el._text = m[3].replace(/\s+/g, " ").trim();
    byId[m[2]] = el;
  }
  return byId;
}

/* ---------- loading the page ---------- */

/* One page load: a fresh DOM over the given storage, the world data
   (the page's own unless `data` is given) and the page's engine. */
function load(storage, data) {
  const byId = shellElements();
  const sandbox = {
    document: {
      getElementById: (id) => byId[id] || null,
      createElement: (tag) => new El(tag),
    },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: (k) => { storage.delete(k); },
    },
    window: { scrollTo() {} },
    confirm: () => true,
    console,
  };
  vm.createContext(sandbox);
  const source = data === undefined ? SCRIPT
    : '"use strict";\n' + data + "\n" + ENGINE;
  vm.runInContext(source, sandbox, { filename: PAGE });
  const peek = (expr) => vm.runInContext(expr, sandbox);
  return { byId, peek };
}

function worldSource(w) {
  return Object.entries(w)
    .map(([k, v]) => `const ${k} = ${JSON.stringify(v, null, 1)};`).join("\n");
}

/* ---------- reading the page as a reader would ---------- */

const ENGINE_PARTS = ["chapter-line", "chapters", "questlog-title", "questlog",
  "presences", "companies", "transcript", "actions", "endcard"];
const view = (p) => ENGINE_PARTS.map((id) => p.byId[id] ? p.byId[id].shown() : "").join("\n");

function choiceButtons(p) {
  const box = p.byId.actions;
  return box.children[0] ? box.children[0].children : [];
}
function examineButtons(p) {
  const row = p.byId.actions.children.find((c) => c.className === "examine-row");
  return row ? row.children.filter((c) => c.tagName === "button") : [];
}
function endcardButton(p) {
  if (p.byId.endcard.hidden) return null;
  return p.byId.endcard.children.find((c) => c.tagName === "button") || null;
}
function beatTitles(p) {
  return p.byId.transcript.children.filter((c) => c.className === "beat-title");
}

function checkQuestLog(p, where) {
  const ch = p.peek("CHAPTERS[currentChapter]");
  const beat = p.peek("state.beat");
  const items = p.byId.questlog.children;
  const reached = ch.beats.slice(0, beat + 1).map((b) => b.log);
  const listed = items.slice(0, -1).map((li) => li.textContent);
  const last = items[items.length - 1];
  if (JSON.stringify(listed) !== JSON.stringify(reached)) {
    fail("stages ahead stay hidden",
      `${where}: the log lists ${JSON.stringify(listed)}, reached ${JSON.stringify(reached)}`);
  } else if (!last || last.className !== "locked" || last.textContent !== ch.heldLine) {
    fail("stages ahead stay hidden", `${where}: the held line is not last`);
  }
}

/* ---------- every route through the page's own world ---------- */

function routesOf(chapters) {
  /* A route is one choice index per beat, across every chapter in turn;
     a beat with no choices contributes nothing. */
  const sizes = [];
  for (const ch of chapters) for (const b of ch.beats) {
    const n = (b.choices || []).length;
    if (n > 0) sizes.push(n);
  }
  const total = sizes.reduce((a, n) => a * n, 1);
  const stride = total > ROUTE_LIMIT ? Math.ceil(total / ROUTE_LIMIT) : 1;
  const routes = [];
  for (let r = 0; r < total; r += stride) {
    let rest = r;
    const route = [];
    for (let i = sizes.length - 1; i >= 0; i--) {
      route[i] = rest % sizes[i];
      rest = Math.floor(rest / sizes[i]);
    }
    routes.push(route);
  }
  return { routes, total };
}

/* Play one route from a fresh browser. Returns the digest of everything
   shown, or null if the route failed. */
function playRoute(route, data, label) {
  const storage = new Map();
  const p = load(storage, data);
  const chapters = p.peek("CHAPTERS");
  const hash = crypto.createHash("sha256");
  const snap = () => hash.update(view(p) + "\n\u0000");
  let step = 0;
  let clicks = 0;
  snap();
  for (let ci = 0; ci < chapters.length; ci++) {
    if (p.peek("currentChapter") !== ci) {
      fail("every route plays", `${label}: chapter ${ci + 1} did not open`);
      return null;
    }
    for (const btn of p.byId.companies.children) { btn.click(); clicks++; snap(); }
    const beats = chapters[ci].beats;
    for (let guard = 0; p.peek("state.beat") < beats.length; guard++) {
      if (guard > beats.length + 1) {
        fail("every route plays", `${label}: chapter ${ci + 1} never reaches its endcard`);
        return null;
      }
      const k = p.peek("state.beat");
      const where = `${label}, chapter ${ci + 1}, beat ${k + 1}`;
      checkQuestLog(p, where);
      for (const btn of examineButtons(p)) { btn.click(); clicks++; snap(); }
      const offered = choiceButtons(p);
      const n = (beats[k].choices || []).length;
      const pickI = n > 0 ? route[step++] : 0;
      if (!offered[pickI]) {
        fail("every route plays", `${where}: no button to go on`);
        return null;
      }
      offered[pickI].click(); clicks++; snap();
      if (p.peek("state.beat") !== k + 1) {
        fail("every choice converges", `${where}: choice ${pickI + 1} did not open beat ${k + 2}`);
        return null;
      }
      if (k + 1 < beats.length) {
        const titles = beatTitles(p);
        const shownLog = titles.length ? titles[titles.length - 1].textContent : "";
        if (shownLog !== beats[k + 1].log) {
          fail("every choice converges",
            `${where}: choice ${pickI + 1} showed ${JSON.stringify(shownLog)}, not the next beat`);
          return null;
        }
      }
    }
    checkQuestLog(p, `${label}, chapter ${ci + 1}, endcard`);
    const next = endcardButton(p);
    if (ci + 1 < chapters.length) {
      if (!next) {
        fail("every route plays", `${label}: chapter ${ci + 1}'s endcard offers no way on`);
        return null;
      }
      next.click(); clicks++; snap();
    } else if (p.byId.endcard.hidden) {
      fail("every route plays", `${label}: the last endcard is not shown`);
      return null;
    }
  }
  return { digest: hash.digest("hex"), clicks };
}

function guarded(check, label, fn) {
  try { return fn(); } catch (e) {
    fail(check, `${label}: ${e && e.stack ? e.stack.split("\n").slice(0, 2).join(" ") : e}`);
    return null;
  }
}

/* ---------- placeholder worlds, for what the page's world may not hold ---------- */

function chapter(saveId, beats, nextLabel) {
  return {
    saveId, title: "Chapter " + saveId, sub: "a placeholder",
    heldLine: "Nothing further is written.",
    end: { title: "End of " + saveId, text: ["The end of " + saveId + "."], nextLabel },
    beats,
  };
}
function world(chapters) {
  return { CHAPTERS: chapters, EXAMINE: { thing: { label: "a thing", text: "It is a thing." } },
    FACTIONS: {}, CHAPTER_FACTIONS: {} };
}
const plainBeat = (id, extra) => Object.assign({
  id, log: "Stage " + id, presences: ["someone"], examine: ["thing"],
  enter: ["You are at " + id + "."],
  choices: [{ label: "Go on from " + id + ".", text: ["You go on."] }],
}, extra);

const KEYLESS = {
  "choices: [] beside a continueLabel": world([chapter("k1", [
    plainBeat("a"), plainBeat("b", { choices: [], continueLabel: "Onward." }), plainBeat("c"),
  ], null)]),
  "no choices key beside a continueLabel": world([chapter("k2", [
    plainBeat("a"), (() => { const b = plainBeat("b", { continueLabel: "Onward." }); delete b.choices; return b; })(),
    plainBeat("c"),
  ], null)]),
  "no presences key": world([chapter("k3", [
    plainBeat("a"), (() => { const b = plainBeat("b"); delete b.presences; return b; })(), plainBeat("c"),
  ], null)]),
};

function variantWorld(prose) {
  const t = (s) => prose + s;
  return world([
    chapter("v1", [
      plainBeat("tell", { enter: [t("Someone waits for news.")], choices: [
        { label: "Tell them.", text: [t("You tell them.")], sets: ["they.knows.news", "they.saw.ship+1"] },
        { label: "Say nothing.", text: [t("You say nothing.")] },
      ] }),
      plainBeat("after", { enter: [t("PLAIN-AFTER")], variants: [
        /* first, so a "+1" fact held too soon would win over the next */
        { when: ["they.saw.ship"], enter: [t("TOO-SOON")] },
        { when: ["they.knows.news"], enter: [t("TOLD-AFTER")] },
      ] }),
    ], "On."),
    chapter("v2", [
      plainBeat("later", { enter: [t("PLAIN-LATER")], variants: [
        { when: ["they.saw.ship"], enter: [t("SHIP-LATER")] },
      ] }),
    ], null),
  ]);
}

function transcriptText(p) { return p.byId.transcript.textContent; }

function checkVariants() {
  const C = "a variant only after its choice";
  const data = worldSource(variantWorld(""));
  for (const [ci, told] of [[0, true], [1, false]]) {
    const label = told ? "after telling" : "after saying nothing";
    const storage = new Map();
    const p = load(storage, data);
    if (/TOLD-AFTER|TOO-SOON/.test(transcriptText(p))) fail(C, `${label}: a variant shows before any choice`);
    choiceButtons(p)[ci].click();
    const t = transcriptText(p);
    if (told && !t.includes("TOLD-AFTER")) fail(C, `${label}: the variant does not show`);
    if (!told && !t.includes("PLAIN-AFTER")) fail(C, `${label}: the default does not show`);
    if (t.includes("TOO-SOON")) fail(C, `${label}: a "+1" fact is held in its own chapter`);
    choiceButtons(p)[0].click();
    endcardButton(p).click();
    const later = transcriptText(p);
    if (told && !later.includes("SHIP-LATER")) fail(C, `${label}: a "+1" fact is not held a chapter on`);
    if (!told && later.includes("SHIP-LATER")) fail(C, `${label}: a fact nobody set is held`);
    if (told) {
      /* back to the first chapter, restart it: what it set is withdrawn */
      p.byId.chapters.children[0].click();
      p.byId.restart.click();
      p.byId.chapters.children[1].click();
      if (transcriptText(p).includes("SHIP-LATER")) fail(C, "restarting the chapter does not withdraw its fact");
    }
  }
}

function checkSaves() {
  const C = "a save replays";
  const storage = new Map();
  const first = load(storage, worldSource(variantWorld("")));
  choiceButtons(first)[0].click();
  examineButtons(first)[0].click();
  const before = view(first);
  const beat = first.peek("state.beat");
  const again = load(storage, worldSource(variantWorld("")));
  if (view(again) !== before) fail(C, "a reload does not show the same page");
  const edited = load(storage, worldSource(variantWorld("EDITED ")));
  const paras = edited.byId.transcript.all((c) => c.tagName === "p" && c.parent.className === "prose");
  if (edited.peek("state.beat") !== beat) fail(C, "edited prose moves the reader to another beat");
  if (beatTitles(edited).length !== beatTitles(again).length) fail(C, "edited prose changes the transcript's shape");
  if (!paras.length || !paras.every((el) => el.textContent.startsWith("EDITED "))) {
    fail(C, "the transcript does not re-render from the edited prose");
  }
  if (!transcriptText(edited).includes("TOLD-AFTER")) fail(C, "the saved choice is not replayed against edited prose");
}

/* CLAUDE.md lets a published chapter grow at its end. A finished save
   then stands at a beat its history never opened. */
function checkGrowth() {
  const C = "a finished chapter grows";
  const short = [plainBeat("a"), plainBeat("b")];
  const next = chapter("g2", [plainBeat("z")], null);
  const before = worldSource(world([chapter("g1", short, "On."), next]));
  const grown = worldSource(world([chapter("g1", [...short, plainBeat("c")], "On."), next]));
  const logs = (p) => beatTitles(p).map((el) => el.textContent).join(", ");
  /* the reader comes back to the chapter itself, or by the picker */
  for (const byPicker of [false, true]) {
    const label = byPicker ? "reopened from the picker" : "reloaded";
    const storage = new Map();
    const p = load(storage, before);
    choiceButtons(p)[0].click();
    choiceButtons(p)[0].click();
    if (byPicker) endcardButton(p).click();
    const back = load(storage, grown);
    if (byPicker) back.byId.chapters.children[0].click();
    if (logs(back) !== "Stage a, Stage b, Stage c" ||
        !transcriptText(back).endsWith("You are at c.")) {
      fail(C, `${label}: the new beat's choices show without its prose (transcript: ${logs(back)})`);
    }
    const again = load(storage, grown);
    if (view(again) !== view(back)) fail(C, `${label}: a second visit does not show the same page`);
    choiceButtons(again)[0].click();
    if (again.byId.endcard.hidden) fail(C, `${label}: the grown chapter does not reach its endcard`);
    const done = load(storage, grown);
    if (view(done) !== view(again)) fail(C, `${label}: the finished chapter does not replay`);
  }
}

function checkKeyless() {
  for (const [name, w] of Object.entries(KEYLESS)) {
    const label = "keyless beats play";
    guarded(label, name, () => {
      const firstChoices = routesOf(w.CHAPTERS).routes[0];
      const r = playRoute(firstChoices, worldSource(w), name);
      if (!r) fail(label, `${name}: does not play to its endcard`);
    });
  }
}

/* ---------- run ---------- */

const chapters = load(new Map()).peek("CHAPTERS");
const { routes, total } = routesOf(chapters);
const digests = [];
let clicks = 0;
routes.forEach((route, r) => {
  const label = `route ${r + 1} [${route.map((c) => c + 1).join("")}]`;
  const res = guarded("every route plays", label, () => playRoute(route, undefined, label));
  if (res) { digests.push(res.digest); clicks += res.clicks; }
});
guarded("a variant only after its choice", "placeholder world", checkVariants);
guarded("a save replays", "placeholder world", checkSaves);
guarded("a finished chapter grows", "placeholder world", checkGrowth);
checkKeyless();

if (DIGEST) {
  digests.forEach((d, i) => console.log(`route ${i + 1}: ${d}`));
  console.log("all routes: " + crypto.createHash("sha256").update(digests.join("\n")).digest("hex"));
}
const SHOWN = 20; // a broken render fails every route; the first few say why
for (const f of fails.slice(0, SHOWN)) console.log("  FAIL: " + f);
if (fails.length > SHOWN) console.log(`  ... and ${fails.length - SHOWN} more`);
console.log(`engine: ${routes.length} of ${total} route(s) played (${clicks} clicks), ` +
  `${Object.keys(KEYLESS).length} keyless world(s), ${fails.length} failure(s)`);
process.exit(fails.length ? 1 : 0);
