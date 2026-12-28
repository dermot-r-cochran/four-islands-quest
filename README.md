# The Kingdom of the Four Sounds

The kingdom is named for its waters; the repository keeps its
founding name, `four-islands-quest` — there are still four islands.

A one-file browser quest engine, with a small demo world aboard.
Open `index.html` in any browser — no server, no build, no
dependencies, no network — or play it as served from `main` at
https://dermot-r-cochran.github.io/four-islands-quest/ , which is the
same file and nothing else. Progress saves to that browser's
localStorage only, per chapter, and the page degrades to a fresh
start when storage is unavailable.

## What it is

Structured interactive fiction with a prose-first shape: chapters
made of **beats**, each with a quest-log stage, a presences panel,
examinable people and things, explicit choices, and a persistent
transcript. Two sidebar systems frame the story:

- **The quest log** shows the chapter's stages as they are reached,
  plus one held line for what comes next — stages ahead stay
  unspoiled. A chapter may give the card its own heading
  (`logTitle`); otherwise it keeps the shell's. Proof:
  `tools/validate.py`, `check_quest` (every beat has a `log` stage,
  every chapter a `heldLine`) and `ci.yml`, *The engine's literals
  parse* (a `logTitle`, if present, is a non-empty string and the
  shell has the heading to replace). That stages ahead stay hidden
  on the page: `tools/check_engine.js`, *stages ahead stay hidden*
  (at every step of every route, the log lists the stages reached
  and none ahead, then the held line).
- **Companies** is a light faction layer: factions nest (`sub` /
  `of`), keep a *seat*, carry a *quest*, and hold members. Chapters
  choose which companies stand behind them. The panel is
  descriptive — it tells the player who keeps what and why, and
  makes no rules of its own. Proof: `tools/validate.py`,
  `check_quest` (`of` and `sub` name companies that exist;
  `CHAPTER_FACTIONS` names real chapters and real companies).

The engine descends from the author's earlier Evennia-based
prototypes of factions and nested inner worlds, rebuilt as a single
reviewable file: the whole world — data and engine — lives in
`index.html` and diffs cleanly in git. An Evennia runner may yet
stand beside that file, for what one file cannot do; the condition
is in `CLAUDE.md`.

World governance is deliberately minimal and lives whole in
[`WORLD.md`](./WORLD.md): the repo is the record, six spine facts
bind, everything else is soft, and no hidden canon exists.

## The demo world

Chapter One crosses the First Sound by ferry: a fare paid in coin
or news, a tide-bell nobody counts aloud, three islands worth a
fare and a fourth that pays its own way. Its endcard offers the way
on: **Go up the hill**.

Chapter Two climbs to the High Keep, by the Crown's bridge, where a
keeper counts you, or round by the wood, where nobody writes anything
down, to a gate with four islands cut over its arch and only three of
them named. Its endcard offers the way on: **Cross to the Second
Island**.

Chapter Three goes west across the water, by the Guild ferry or a
herring boat that asks no fare, past the skerries and the narrows,
to a quay where the Crown keeps its ledger on a post and lets you do
the counting yourself. Its endcard holds **The Third Island** open —
the demo ends where your world begins.

## Playing in a terminal

`teller/` is a second player for the same world: a dependency-free Python
CLI that reads the chapters straight out of `index.html` and runs them in
a terminal, choices, examinables, companies and all.

```bash
python3 teller/teller.py --quest
```

No browser, no JavaScript runtime, nothing to install — it parses the
world's object literals rather than executing them. See
[`teller/README.md`](./teller/README.md). Proof: `ci.yml`, *Play the
quest end to end* (a scripted run reaches an endcard).

## A sandbox

`sandbox/` is a third thing beside the engine and the player: a mini
ecosystem of the waters the kingdom is named for, ticking one tide at
a time. The bloom the tide stirs up, the herring that feed on it, the
shellfish on three shores, the gulls that eat both, the seals on the
skerries and the puffins beside them, and on the hills above them the
grazing, the deer, goats and rabbits that eat it, the wolves and foxes
that hunt them, the harriers over the moor and the sparrowhawks in the
wood, the squirrels, the small birds on the worms and the berries, the
bees in the blossom and the fruit they set, the fishing eagles, the
dragonflies over the pools, and the Keep's cats, ponies and alpacas —
and, every tide, the ferry crossing and the Warden
writing down what the Guild will not say aloud.

```bash
python3 sandbox/ecosystem.py                  # one tide-cycle
python3 sandbox/ecosystem.py --state .ecosystem-state.json   # keeps going between visits
```

It keeps a year with four seasons, each species breeding in its own,
and every species carries a role in the biosphere — what grows, what
feeds, what hunts, what picks up after — which the pages list. Proof:
`sandbox/ecosystem.py --check` (its invariants, listed under *Checks*
below). It is not a chapter and not a player. Fourth Island, which the ferrymen
do not point at, is its own edition — `--edition fourth` — running the
ground `WORLD.md` wrote for it in an account a hermit might have
noticed: no ferry, no ledger, and the hermits never counted. See
[`sandbox/README.md`](./sandbox/README.md).

Beyond them all is the open sea — plankton
and shoals, dolphins and whales, the reef south of Fourth Island, and
rafts of floating sea trees with sea ostriches riding them — in a third
edition, `--edition sea`, seen from a deck.

And Odonata, which the record holds and the kingdom does not know of —
the Crystal Fen, the Glass-Wing Spires and the Mist-Veiled Canopies, the
Prism-Weavers holding their territories and the peoples at their work —
in a fourth, `--edition odonata`, from a silk gondola, numbered in the
kingdom's borrowed tide-calendar and saying so.

On the site each has a page: the Pages workflow runs one tide-cycle of
each, seeded by the date, and publishes the Sounds at
https://dermot-r-cochran.github.io/four-islands-quest/sounds/ , Fourth
Island at https://dermot-r-cochran.github.io/four-islands-quest/fourth/ ,
the open sea at https://dermot-r-cochran.github.io/four-islands-quest/sea/
and Odonata at https://dermot-r-cochran.github.io/four-islands-quest/odonata/ ,
ticking all four over once a day. The Warden's ledger is on none of
them — the bell is not counted aloud.

## Forking it

The demo ends where your world begins: replace the four data structures at
the top of `index.html` and the engine below them needs no edits at all.
[`CLAUDE.md`](./CLAUDE.md) is the house guide — the schema, the `saveId`
rule, what not to add, and what to run before committing. It is written for
Claude Code and reads perfectly well as documentation for a person.

Five strings in the page shell, outside the data, still belong to the demo
world, and a fork replaces them by hand: the page's `<title>` and its `<h1>`, both "The
Kingdom of the Four Sounds" (lines 6 and 91 of `index.html`); the quest-log
card's heading, "The Crossing" (line 106), which a chapter's `logTitle`
replaces while that chapter is open; the About card's link "The
Sounds, today", which points at `sounds/`, the sandbox's daily page (line
121); and its link "The repository", which points at this repository on
GitHub (line 124). The saves sit under the `four-islands-` localStorage prefix (the
`CURRENT_KEY` and `saveKey` lines in the engine); a fork served from the
same origin as another world, or as this one, keeps its saves apart by
giving that prefix a name of its own.

## Checks

CI runs on every push and pull request, and installs nothing — the engine
has no build and the tools have no dependencies:

```bash
python3 -m compileall -q teller tools sandbox   # everything parses
python3 tools/validate.py                       # the world data holds together
python3 sandbox/ecosystem.py --check            # the sandbox's invariants hold
python3 tools/check_docs.py                     # the docs hold together
node tools/check_engine.js                      # the page's own engine plays
```

`tools/check_docs.py` reads the Markdown files: every relative link
resolves to something in the repository, no file carries two
front-matter blocks, and the counts this README states — four data
structures, four editions, six spine facts, the five shell strings at
the lines named above — match what is on disk.

`tools/check_engine.js` runs the page's own `<script>` in Node, the
runtime the GitHub runner ships, against a small stub of the DOM and of
localStorage, using Node's built-in modules only. The Python checks read
the world as data, so a fault in the page's JavaScript (a render that
throws at one beat) passed them all until now. It plays every route
through the chapters, looking at every examinable and company on the
way, and checks the five things in this README that only the page can show,
plus placeholder worlds whose beats leave out `choices` or `presences`.
It reads the world from the page rather than knowing it, so a fork's
world is checked the same way. `--digest` prints a hash of what each
route showed, for comparing two versions of the page by hand; it is
never a gate.

A second workflow, `pages.yml`, publishes `index.html` to GitHub Pages on
every push to `main` and once a day: it copies that one file into a staging
directory, has the sandbox write the day's four chronicles beside it,
and hands all five to Pages, with the pictures in `reference/` that a
chapter can name. It installs nothing either.

`tools/validate.py` is the useful one. It reads the world out of
`index.html` and fails on what is always wrong — a beat looking at an
examinable that does not exist, two chapters sharing a `saveId`, a company
referencing a company that isn't there, an endcard offering a chapter that
follows nothing — and warns on judgement calls, like an examinable nothing
looks at. The sandbox's `--check` proves its own small set: no count goes
negative, the ferry misses no tide, the chronicle never counts the bell
aloud or speaks of Fourth Island, and a run continued from a save is the
run played straight through. CI also plays the quest end to end and checks
that no build artifacts are tracked.

## Extending

All content lives in four structures at the top of the script; the
engine below them never needs editing to add content.

- `CHAPTERS` — an array of `{saveId, title, sub, end, heldLine,
  beats}`, plus an optional `logTitle`. `saveId` keys the chapter's
  save and must be stable and unique; inserting chapters never
  orphans a save. `end` is `{title, text: [paragraphs], nextLabel}`
  — set `nextLabel` on a chapter when the next one exists and the
  endcard offers the way on. `heldLine` names what is not yet
  written. `logTitle`, when present, heads the quest-log card while
  the chapter is open; absent, the card keeps the shell's heading.
  Proof: `tools/validate.py`, `check_quest` (a `saveId` on every
  chapter, none reused; a title; a complete endcard; no `nextLabel`
  on the last chapter) and `ci.yml`, *The engine's literals parse*
  (`logTitle`).
- A **beat** is `{id, log, presences, examine, enter, choices}`:
  `log` is the quest-log stage; `presences` the who's-here list;
  `examine` an array of `EXAMINE` keys; `enter` the beat's prose as
  plain-text paragraphs; `choices` an array of `{label, text}`
  where every choice converges on the same next beat — texture,
  not branching. A beat with no choices takes an optional
  `continueLabel`. Proof: `tools/validate.py`, `check_quest` (an
  `id`, a `log` and `enter` text on every beat; every `examine` key
  in `EXAMINE`; a label and text on every choice; a way onward from
  every beat). That every choice converges: `tools/check_engine.js`,
  *every choice converges* (on the page, any choice at a beat opens
  the next beat). That a beat may leave out `choices` or `presences`:
  `tools/check_engine.js`, *keyless beats play*.
- `EXAMINE` — `{key: {label, text}}` lookables, shared across
  chapters. Proof: `tools/validate.py`, `check_quest` (warns on an
  examinable nothing looks at).
- `FACTIONS` — `{key: {name, seat, quest, members, sub, of}}`, and
  `CHAPTER_FACTIONS` maps `saveId` to the faction keys shown for
  that chapter. Proof: `tools/validate.py`, `check_quest` (a name on
  every company; `of` and `sub` name companies; `CHAPTER_FACTIONS`
  names real chapters and companies; warns on a company behind no
  chapter).
- A choice may carry `sets: [facts]`, and a beat or a choice
  `variants: [{when: [facts], ...}]` — an experiment in tracked
  consequence (`design/tracked-consequence-sketch.md`). A fact is
  `holder.verb.thing` (verbs `knows`, `saw`, `owes`), with an
  optional `+N` on a set fact to hold it back N chapters. Facts are
  derived from the saved histories on every render, never saved. The
  first variant whose `when` is all held rewords a beat's `enter`
  and `presences` or a choice's `label` and `text`; it never adds,
  removes or reorders a beat or a choice. Proof: `tools/validate.py`,
  `check_consequence` (fact grammar and verbs; every `when` set
  somewhere, early enough counting its delay; a variant names only
  those fields, ones its node has, and never `choices`; warns on a
  fact nothing reads). That the page shows a variant only after its
  choice: `tools/check_engine.js`, *a variant only after its choice*
  (in a placeholder world; a `+1` fact waits a chapter, and
  restarting the chapter withdraws it).
- A beat or a choice may carry a `picture: {src, alt, credit}`.
  Proof: `ci.yml`, *Every picture a chapter names is in the
  repository* (the file exists and has alt text).

Saves hold structure, not prose (`{kind, beat, choice, key}`
history entries replayed against the data), so editing text never
corrupts a save — the transcript simply re-renders from the
current data. Proof: `tools/check_engine.js`, *a save replays* (a
reload shows the same transcript, and the same saves against edited
prose show the new prose at the same places). A chapter that gains a
beat at its end shows that beat, prose and choices, to a reader who had
already finished it. Proof: `tools/check_engine.js`, *a finished chapter
grows*.

## License

Licensed by section — see `CONTENT-LICENSE.md` for the full
statement:

- **Engine** (everything outside `index.html`'s WORLD DATA section)
  — MIT, see `LICENSE`. Fork it freely.
- **Demo world content** (the prose and data in the WORLD DATA
  section) — CC BY 4.0. Build on it with attribution, or replace it
  with your own world, which is then yours alone.
- **Pictures and clips** (`reference/`, `media/`) — CC BY-NC-ND 4.0.
  Share them unchanged, with credit, non-commercially; a fork replaces
  them the way it replaces the world data.

`provenance.json` lists how each picture and clip here was made
(generated, photograph, composite and so on), with its IPTC digital source
type and the record that says so. It covers the files as they stood on 21
November 2026, which are not re-tagged; a generated or altered file added
from now on also carries the tag in the file itself, where the format
allows.
