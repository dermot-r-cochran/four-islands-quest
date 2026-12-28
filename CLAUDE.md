# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## What this is

A one-file browser quest engine with a small demo world aboard — the Kingdom
of the Four Sounds — plus a terminal player for the same world. Open
`index.html` in any browser: no server, no build, no dependencies, no
network, no framework. Progress saves to localStorage.

It is meant to be forked. The demo ends where somebody else's world begins,
and the repository is arranged so that the fastest path to a new world is
replacing data rather than writing code.

**A sample story engine, with no story arc to finish** (Dermot, 7 December
2026: *"written as a kind of sample story engine. I don't have a well defined
story arc for it."*). The engine is the point; the Four Sounds is a demo. No
chapter is owed, the held "The Third Island" is not a gap, and no review,
sweep or next-improvement pass should report the missing arc or chapters as
a flaw or propose an arc. A chapter is written only on his direction. Nor
is the demo set in Star Rangers' Kingdom of the Five Islands: his ruling of
2026-09-19 keeps the two *"completely disjoint"* (see *This is its own
world*, below).

## The prime directive

**Everything the player can meet lives in four data structures at the top of
`index.html`, and the engine below them never needs editing to add content.**
Preserve that. It is the whole design, and most of the rules below are just
consequences of it:

- **No dependencies, no build step, no network calls, no framework.** Not in
  the page, not in the tools. If a change would add any of these, it is the
  wrong change — say so rather than making it.
- **One reviewable file.** The world diffs cleanly in git because it is plain
  literals in one place. Don't split it, minify it, or move content into JSON
  the page fetches (that would need a server).
- **Never rewrite `index.html` programmatically.** Read it by all means —
  `teller/questfile.py` parses its literals without executing them — but
  round-tripping the file would lose formatting and comments and would put a
  program in a file a human edits. Author by hand or with an assistant.
- Don't propose porting this onto a framework, engine, or server, and don't
  propose an authoring or builder mode. The single-file shape is the point.
  The reason is worth knowing, because it is why the heavier prototypes this
  descends from were left behind: **when you author *through* a builder, the
  artifact stops being your content and becomes the system's state** — not
  diffable, not readable end to end, not reviewable as a story. And builders
  are excellent at structure and useless at voice. A world that is mostly
  structure earns one; this is a world of trivial structure and nothing but
  voice, so the builder would have almost nothing to do while the document
  still had everything.
- **Evennia is permitted where it helps, and only where it is not heavyweight
  or overkill** (Dermot's direction, 2026-09-06 — which narrows the bullet
  above rather than repealing it). The line it draws: `index.html` and the
  tools stay dependency-free, framework-free and server-free; CI still
  installs nothing; the one-file engine remains the canonical player and the
  only authoring surface, so the builder reasoning above stands whole. An
  Evennia runner may stand *beside* them the way `teller/` does — a separate
  player of the same world data, in its own directory, optional to install,
  reading `index.html` rather than replacing it — for what a single file
  cannot do: several players in one world at once, a world that persists on
  a server, presences that act between visits. The test is the direction's
  own words. If the one-file engine or `teller` can already do the thing,
  Evennia is overkill for it; if the thing needs Evennia's whole stack
  present for one reader to open one chapter, it is too heavyweight. Nothing
  has been built on this yet, and the first thing that is should be able to
  say which of those two tests it passed.

## Commands

```bash
python3 tools/validate.py            # the world data holds together
python3 -m compileall -q teller tools sandbox # everything parses
python3 teller/teller.py --quest     # play it in a terminal
python3 teller/teller.py --quest --list
python3 sandbox/ecosystem.py         # the Sounds, one tide-cycle
python3 sandbox/ecosystem.py --check # the sandbox's invariants hold
node tools/check_engine.js           # the page's own engine plays
```

Run `tools/validate.py` before committing — CI runs it too, along with the
parse gate, the sandbox's `--check`, `tools/check_engine.js` (the page's
`<script>` run in Node against a stub DOM: every route plays, the log
hides stages ahead, choices converge, variants follow their choice, saves
replay, a finished chapter can grow, keyless beats play; Node built-ins
only, added on Dermot's ruling of 2026-11-29 after three engine defects had
been visible only from JavaScript), a full scripted playthrough, a guard
that the shared tool stays world-agnostic, a check that no build
artifacts are tracked, and `tools/check_docs.py` (standard library only:
every relative link in a Markdown file resolves, no file carries two
front-matter blocks, and the counts the README states match what is on
disk). CI installs nothing, and should stay that way: Python and Node are
the two runtimes the runner ships, and both checks use their standard
libraries only. Run `node tools/check_engine.js` after any change to the
ENGINE section or the page shell; `--digest` prints a hash of what every
route showed, for a before-and-after comparison by hand (never a gate,
since prose edits change it).

The README names its proof: every bullet there that claims a capability
names the check that proves it (file and check name) or says the test is
not yet implemented (the convention since 2026-10-10, Dermot's decision).
Never cite a check that does not exist; `tools/check_docs.py` is this
repository's own and is not shared.

`.github/workflows/pages.yml` publishes `index.html` to GitHub Pages on
every push to `main` and once a day
(https://dermot-r-cochran.github.io/four-islands-quest/). It stages that
one file and the pictures in `reference/` beside it, has the sandbox write the day's chronicle beside it at
`/sounds/`, Fourth Island's account at `/fourth/`, the open sea at
`/sea/` and Odonata at `/odonata/` (`--html`, seeded by the date, so the
same day gives the same Sounds, the same island, the same sea and the same
Odonata to everyone), and installs nothing. The tools and the docs stay in
the repository. Saves on the site live in that origin's localStorage, under
the same `four-islands-` keys as anywhere else. The chronicle page is
generated, never hand-edited, and never `index.html`.

## The world data

`index.html`, between the `WORLD DATA` and `ENGINE` banners.

- **`CHAPTERS`** — an array of
  `{saveId, title, sub, end, heldLine, beats}`, plus an optional `logTitle`.
  - `logTitle`, when present, is the quest-log card's heading while that
    chapter is open; absent, the heading is the page shell's own ("The
    Crossing"). It is display only — saves never hold it (added 2026-10-10,
    Dermot's decision, after Chapter Two's log kept the kingdom's title).
  - `end` is `{title, text: [paragraphs], nextLabel}`. Set `nextLabel` only
    when a next chapter exists; the last chapter's is `null`.
  - `heldLine` names what has not been reached yet — it shows at the foot of
    the quest log, and on the last chapter it names what is not yet written.
- **A beat** is `{id, log, presences, examine, enter, choices}`.
  - `log` is the quest-log stage; `presences` is the who-and-what-is-here
    list; `examine` is an array of `EXAMINE` keys; `enter` is the beat's prose
    as plain-text paragraphs.
  - `choices` is `[{label, text}]`, and **every choice converges on the same
    next beat**. Choices are texture, not branching: different ways to arrive
    where the story arrives. A beat with no choices takes an optional
    `continueLabel`.
  - A choice may carry an optional `sets: [facts]`, and a beat or a choice
    an optional `variants: [{when: [facts], ...}]` (added 2026-10-27,
    Dermot's approval of `design/tracked-consequence-sketch.md`). A fact
    is `holder.verb.thing`, verbs `knows`, `saw` and `owes`, with `+N` on a
    set fact to hold it back N chapters. Facts are derived each render by
    replaying the saved histories of the chapters up to the open one and
    are never saved, so the save shape is unchanged. The first variant
    whose `when` is all held replaces a beat's `enter`/`presences` or a
    choice's `label`/`text`, and nothing else: no fact ever adds, removes
    or reorders a beat or a choice, so positions in saves stay valid.
    `teller/` ignores both keys and plays the defaults. The sketch's
    three open choices were settled on its own recommendations and the
    one chain it names is on `main`, with the gate's third paragraph
    approved by Dermot as it stands (27 October 2026, PR #33; the outcome
    note at the top of the sketch has the detail). Chapter Three reads
    `marren.knows.carrow` (the western ferryman has had Carrow already,
    and the margin of Second Island's ledger carries it, grown), so
    `tools/validate.py` no longer warns that nothing reads it; a
    variant on Chapter One's sound beat is still his pen.
  - A beat or a choice may carry an optional `picture: {src, alt, credit}`,
    shown after its prose. `src` is a path beside `index.html`, normally in
    `reference/`; the picture is shown whole and unaltered (scaled to fit,
    never cropped, as its CC BY-NC-ND licence requires) and drops out
    quietly if the file is absent. CI fails on a named picture that is
    missing or has no alt text; that check lives in `ci.yml` because
    `tools/validate.py` is shared. `teller` does not show quest pictures
    (the author's decision, 2026-09-23: leave the terminal player alone).
- **`EXAMINE`** — `{key: {label, text}}`, shared across chapters.
- **`FACTIONS`** — `{key: {name, seat, quest, members, of, sub}}`. Companies
  nest via `of` (parent key) and `sub` (child keys).
- **`CHAPTER_FACTIONS`** — `{saveId: [faction keys]}`, choosing which
  companies stand behind each chapter.

### saveId is an identity, not a number

`saveId` keys a chapter's saved progress. It must be **stable and unique**,
and it is deliberately not the chapter's position: that is what makes
inserting a chapter mid-sequence safe, because nobody's save is orphaned.
Never renumber, reuse, or "tidy" a `saveId` — changing one silently discards
the progress of everyone who has played that chapter. Adding one is free.

Inside a chapter it is the other way round. A save records beats and
choices by position — `state.beat` and each history entry's `beat` and
`choice` are array indices into `beats` and `choices` — so once a chapter
is published it only grows at its end: a new beat after the last one, a
new choice after a beat's last choice. Inserting, removing or reordering
beats or choices in a chapter people have played replays their saves
against the wrong beats. Editing the prose in place is safe, because saves
hold structure, not text; a chapter that needs restructuring is a new
chapter with a new `saveId`.

### Adding a chapter

Append to `CHAPTERS` (and any new examinables to `EXAMINE`), give the
previous chapter's `end.nextLabel` a value so it flows on, add a
`CHAPTER_FACTIONS` row if companies stand behind it, then run
`tools/validate.py`. Strings are written as `"…" + "…"` concatenation across
lines to keep the file readable — follow that.

## Governance

**`WORLD.md` is the entire canon apparatus** and is deliberately minimal: the
repo is the record, six spine facts bind, everything else is soft, no hidden
canon exists, and the register is the **young-adult reading tier** (Dermot's
placement, 2026-09-22). Read it before writing world content, and keep it
accurate if the spine changes.

**On that word.** This line read "the register stays general-audience" until
2026-09-22, meaning *suitable for any reader of any age* — which is still
true and still the rule. It was rewritten because the sibling `star-rangers`
repo now names a rung **general**, one above young adult, so the old phrasing
would read to a future session as a licence to write two rungs deeper than
this world wants. The tier ladder there is children / young adult / general /
contemplative, and it orders reading level, protagonists and depth only: no
rung is a content rating, and nothing here is unsuitable for anyone. Dermot
placed the Four Sounds at young adult on the evidence of what is already
written — the quay-at-first-light opening runs long sentences and lands a
joke by implication, which is past the children's rung's plain words, and its
subject is exploration and adventure, which is exactly that rung's register.
A tier is a floor and not a ceiling, so an older reader is not being sent
elsewhere.

**Time travel is in the spine** (Dermot's direction, 2026-09-06): it exists,
and it never alters an established past event. To the engine that costs
nothing — a chapter set in the past is an ordinary chapter with its own
`saveId`, its choices still converge, and nothing branches, which is exactly
why a past that cannot be altered fits this engine and a past that could
would not. To the content it binds: a past-set chapter may add what the
record never wrote and may not contradict a spine fact or a chapter that
stands on `main`. `tools/validate.py` cannot check it; it is a judgement the
author makes before committing.

**Fourth Island's ground is written** (Dermot's direction, 2026-09-06: *no
major settlements except a few human hermits*, then *write the fourth
island ground in WORLD.md*), in `WORLD.md`'s own section, outside the
spine — soft, and the whole of what is written: south of the three and
alone, the Sounds ending on its northern shore and open sea beyond; one
hill, a stony shore, cliffs, a wood and pools; gulls, goats, rabbits,
harriers, squirrels, sparrowhawks, dragonflies, shellfish and the Sounds'
herring; no deer, wolves, foxes or kept beasts; the gulls that leave the
three islands go there and come back, and the record follows them that
far. The hermits are sailors — some came ashore by choice, some the sea
put there, and now and then one more arrives or is stranded (Dermot's
direction, same day: *hermits as sailors who arrive or are stranded*) —
who gather and take a goat now and then, keep no ledger and count no
tide. Everything else is still absent, not hidden: **the hermits have no
names and no number, the record never says which of them chose it, and
nobody has written why** — never count them, name them or sort them — and
the ferrymen still do not point at the island.

**Beyond the kingdom is open sea** (Dermot's direction, 2026-09-06, *the
rest of the known world is open sea*, with *dolphins and whales*, *plankton
and fish*, *coral reefs*), written in `WORLD.md`'s section *The open sea, so
far*: beyond the mainland shore and the four islands no other land is
charted by the kingdom — the record itself holds one other land since
2026-10-02, Odonata, in the paragraph below; the sea holds the plankton and
the shoals, dolphins on the shoals, whales on the plankton for the summer
and autumn and gone the rest of the year; and south of Fourth Island a
coral reef with its own fish. Nobody keeps an account of the sea — the
sandbox's third edition, `--edition sea`, is what might be seen from a
deck. Where the whales go is absent, not hidden: don't write it. The same
section, and a new one, *The islands and the shore, so far*, carry the
rest of that evening's directions (*bees and flowers, trees and fruits*;
*floating sea trees in rafts*; *sea ostriches*; *fishing eagles*; *sea
caves and coves*): blossom and bees setting the fruit, fishing eagles,
coves and sea caves on the islands; rafts of sea trees and the sea
ostriches that ride them on the open sea — big flightless birds that
cannot land on the islands, which is their limit. The ferry starts from
the old quay on the mainland shore and lands at First Island's
water-stairs, as Chapter One has it.

**Odonata is written** (Dermot's direction, 2026-10-02: *Four Islands Quest
… now includes* the world of Odonata, given whole), in `WORLD.md`'s section
*Odonata, so far* — the first land the record holds beyond the kingdom and
the sea, soft, outside the spine, and the whole of what is written: giant
thinking dragonflies, the Prism-Weavers, horse-sized to airship-sized, that
speak in colour and wing-beat and whose wants the civilisation is built
around; the Crystal Fen, the Glass-Wing Spires and the Mist-Veiled
Canopies; three peoples, the Chitin-Binders (the Shimmersmiths), the
Naiad-Kin and the Needle-Mages; lumen-moss; a refraction magic that bends
light, alters momentum and moves the air a wing-beat stirs, with no *how*
given, since the register forbids one; and its own count of time by the
Great Migration of the Ancient Monarch Dragonfly, which is Odonata's
reckoning and not the Crown's one tide-calendar, so the spine stands. The
brochure framing his text arrived in (*step into a vibrant realm*) was
dropped and every name and fact kept. Where Odonata lies from the Sounds,
whether anyone of the kingdom has reached it, and whether the Sounds' own
dragonflies have anything to do with the Prism-Weavers are absent, not
hidden — don't write them. It has no chapter and no company. It has a
sandbox edition, `--edition odonata` (his word the next day, 2026-10-02:
*Sandbox edition*), built the way `--edition fourth` and `--edition sea`
were and described under *The sandbox* below. Three files are its so far,
all filed in `reference/README.md`: the song
`media/odonata-raise-your-banners.mp4`, sent the same day (its maker,
MyTunes, his word the day after), and a still and clip of three
Prism-Weavers over a stream, `reference/prism-weavers-over-a-stream.webp`
and its `media/` clip, both Grok's, placed as Odonata's by his ruling the
same day (*the first option*) — so the Prism-Weavers glow and trail light,
which `WORLD.md`'s section now says. The picture is named on no beat yet;
placing it on one is a story change and his.

**This is its own world, and the mainland shore is unnamed** (Dermot's
ruling, 2026-09-06, choosing *separate worlds, mainland unnamed* over naming
the shore or joining the two records). The Kingdom of the Four Sounds is
not the Kingdom of the Five Islands in the `star-rangers` repository (first
filed there as the Four Islands; re-filed 2026-09-19, the count varying by
record), and
the two never cross: *Difenland* and *Kalenjar* are regions of that other
kingdom's islands, not this mainland, and that world has no mainland at
all. Here, Carrow — the bridge that is down again in Chapter One — is the
one place named on the shore, and the shore itself has no name, which is
an absence in the record and not a gap to fill. The licences are part of
the reason: the demo world is CC BY 4.0 and the other record is not, so a
join would put one record's facts under the other's terms.

The demo world is the author's pen. **Code contributions are welcome; story
changes belong in a fork** — see `CONTENT-LICENSE.md`.

## Licensing is split by section

- **Engine — MIT** (`LICENSE`): everything outside the `WORLD DATA` section,
  plus `teller/` and `tools/`.
- **Demo world content — CC BY 4.0** (`CONTENT-LICENSE.md`): the prose and
  data inside `WORLD DATA`.
- **Pictures and clips — CC BY-NC-ND 4.0** (`CONTENT-LICENSE.md`): the files
  in `reference/` and `media/`. Stricter than the prose on purpose — shared
  unchanged, with credit, non-commercially, and never adapted — so a fork
  replaces them as it replaces the world data. What the record *says* about
  a picture is world content under the CC BY 4.0 section, not under this
  one.

Know which side a change falls on. A forker who replaces the world data owns
what they write, under the MIT engine terms alone.

## The shared tools

`teller/teller.py`, `teller/questfile.py`, `teller/images.py` and
`tools/validate.py` are kept **byte-identical with a copy in another
repository**. Two consequences:

- **Never put world-specific content into them.** They are written against
  the *shape* — fragment files, quest literals — not against this world. CI
  fails if they pick up this world's vocabulary.
- Change one and the same change must land in the sibling. If you are only
  working here, keep changes to these files minimal and general.

`teller` also has a reading mode for `scenes/fragment-NNN.md` stories, which
this repository does not have. That is not dead code; it is the other shape
the tool supports.

## The sandbox

`sandbox/ecosystem.py` is a mini ecosystem of the Four Sounds (Dermot's
direction, 2026-09-06: *ecosystem mini sandbox*) — a third thing beside the
engine and `teller/`, standing beside them the way the Evennia bullet says a
second player may: its own directory, optional, reading `index.html` (the
companies it names come from `FACTIONS` through `questfile`) rather than
replacing it. One file, standard library only, the same shape as
`index.html`: a WORLD DATA section on top — places, species, the weather,
and every line the chronicle can say — and an engine below it that adds no
words. Re-voice or re-stock the sandbox by editing the data; the engine
should not need touching for that.

It runs **four editions** on one engine (`EDITIONS` in the data): the
**Sounds** — the three islands, the skerries, the ferry and the Warden, in
the ferryman's voice; **Fourth Island** (`--edition fourth`) — one island
facing open sea, no ferry, no ledger, no counted hermit, in an account a
hermit might have noticed, with its own words for the same events and a
pool of ways a quiet tide can be quiet; and **the open sea** (`--edition
sea`) — plankton and shoals, dolphins and whales that come and go with
the seasons, and the reef south of Fourth Island with its fish, and the rafts of sea
trees with the sea ostriches on them, as seen from a deck. On the
islands, blossom, bees and the fruit they set, fishing eagles, and the
coves and sea caves. The Sounds edition lists Fourth Island and does not simulate
it, because ferrymen do not point at it. The fourth is **Odonata**
(`--edition odonata`, Dermot's direction, 2026-10-02: *Sandbox edition*) —
the Crystal Fen, the Glass-Wing Spires and the Mist-Veiled Canopies from
`WORLD.md`'s *Odonata, so far* and nothing beyond it, in an account somebody
on a silk gondola might have given: the lumen-moss as a level, the
Prism-Weavers holding territories they dispute in colour and move between
and leave cast shells from, the bottom-dwellers up in still water, and the
peoples as a presence never counted. Nothing in it is born or dies, since
where a Prism-Weaver comes from is unwritten; nothing in it is fed, since
what any of them eats is unwritten; and no kingdom word is in it.

It keeps **a year of 730 tides with four seasons** (Dermot's direction,
2026-09-06: *seasons and weather*): each season sets the weather's odds,
the bloom's level, how fast the plants grow and how hard hunger bites, and
every species breeds in its own seasons; small birds live on the worms in
the turf and the berries the wood sets in autumn, and are what the
sparrowhawks and the cats hunt (same day: *small birds eat worms and
berries*) — the tide words are *springs*,
*neaps* and *middling* so a season called spring is never a tide.
`--date` starts a run on that day of the year, which is what the daily
pages use. Every species carries **a biosphere role** (the same
direction: *biosphere roles*) — grows, feeds, hunts, picks up after, is
kept — listed on each page, and carrion from the wolves' kills feeds the
scavengers, so the roles do work as well as name things.

What it does: ticks one tide at a time on a 28-tide spring-and-neap cycle,
grows a bloom, herring, shellfish, gulls, seals and puffins against each
other on the water and, on the hills, the grazing (`browse` in the data,
*grazing* on the page — on a page *browse* reads as a verb), fallow deer,
wild goats,
rabbits, squirrels, dragonflies, wolves, foxes, hen harriers, sparrowhawks
and the Keep's cats, ponies and alpacas against each other (wolves on
Second and Third, which have narrows between them, and foxes cross them
too; harriers over the moor on those two; First Island's deer answer to
the Keep's huntsmen instead, and its cats, ponies and alpacas are kept
rather than wild — Dermot's directions, 2026-09-06: *add wolves and fallow
deer*; *add foxes, rabbits, cats and squirrels*; *wild goats, hen
harriers, sparrowhawks, dragonflies, puffins, ponies and alpacas*), and
every tide has the ferry cross (on any tide, and owed for it — an empty
crossing is logged as owed) and the Warden write a ledger line the
chronicle never speaks: the bell's rings. `--state PATH` keeps a world
going between visits; `--history` shows its chronicle; `--ledger` shows
the Warden's; `--html PATH` writes the chronicle and summary as a page in
the quest's palette, without the ledger, which is what Pages publishes
daily. `--check` is its test and runs in CI.

Three rules it lives under, all consequences of `WORLD.md`:

- **Its data is soft world content.** It sits on `main`, so it is part of
  the record, but nothing in it is spine: no chapter owes the sandbox its
  numbers or its species, and a later chapter may contradict it freely.
  It is bounded the other way — nothing in it may contradict a spine fact,
  and `--check` pins the two it could: the ferry crosses every tide, and
  the bell is never counted aloud in the chronicle.
- **Fourth Island keeps its own account.** In the Sounds edition it is
  listed and not simulated, and `--check` fails if that run ever puts
  anything on it or names it in a chronicle line; in its own edition it
  carries exactly what `WORLD.md` wrote of it and no more, and `--check`
  fails if its account ever mentions the ferry, a fare, the Guild, the
  Warden, a ledger or a quay, counts the bell, or counts the hermits.
  Gulls that go south leave the ferryman's record; on Fourth Island they
  come in off the sea, and neither account ties the two.
- **Odonata is in the record and not in the kingdom's knowledge.**
  `WORLD.md` has the sea as the whole of what the kingdom knows, so
  `--check` fails if the Sounds, Fourth Island or the sea ever name
  Odonata or anything in it, and fails if Odonata's account ever
  mentions the ferry, a fare, the Guild, the Warden, a ledger, a quay,
  the Crown, the Keep, the Sounds, an island, a gull or a herring,
  counts the bell, gives Odonata the kingdom's tide words or seasons
  (its own are unwritten), counts a people or a spirit, or lets a
  Prism-Weaver be born or die. The numbering is the kingdom's
  tide-calendar, borrowed as Fourth Island borrows it, and the page says
  which count it is keeping, as `WORLD.md`'s Odonata section asks; the
  Great Migration is never on the chronicle. The pages link to each
  other as navigation, not as knowledge.
- **The written past stays written.** One random stream per tide, keyed
  on seed and tide number, so a run continued from a save is the run
  played straight through, and revisiting a saved chronicle never changes
  a line of it. `--check` proves both. This is the spine's time-travel
  fact in the smallest form the sandbox can carry.

Which of the Evennia tests it passed: neither, because it is not the
Evennia runner and does not use Evennia. It is *mini* on purpose — one
reader, one file, nothing that needs several players at once or a server
— so Evennia would have been too heavyweight for it by the direction's own
test, and the bullet above still says nothing has been built on Evennia
yet. If a runner is ever built, this is the kind of thing it would drive
between visits; until then the sandbox proves the model without the stack.

`sandbox/` is this world's own, not a shared tool: it is world-specific by
design, is not kept byte-identical with anything, and is not covered by the
world-agnostic guard.

## Before committing

Run `python3 tools/validate.py` (and `python3 sandbox/ecosystem.py --check`
if you touched the sandbox). It fails on what is always wrong — a beat
looking at an examinable that does not exist, two chapters sharing a
`saveId`, a company referencing an absent company, an endcard offering a
chapter that follows nothing — and warns on judgement calls, like an
examinable nothing looks at. Warnings are for a human to weigh, not to
silence.

## Work that needs the desktop

A Claude Code cloud session has this repository in a fresh container and
nothing else of Dermot's. It cannot read `F:\` (his photographs, the working
folder and its TODO lists), the local memory store, or a key that lives only
on his Windows machine, and the GitHub path it pushes through cannot publish
tags. **When a piece of work stops at one of those limits, the step that is
left gets an issue here labelled `needs-desktop`**, saying what is owed, the
exact command or file where it is known, and anything it waits on. A sentence
in a pull request body or in a session's closing report is not a record,
because nothing reads those again (added 2026-10-05 at Dermot's direction,
after a release tag in `star-rangers` sat unpushed for three days with a
sentence in a merged pull request as the only note that it was owed).

A desktop session lists the whole queue, across every repository, with
`gh search issues --owner dermot-r-cochran --label needs-desktop --state open`.
It checks the queue when it starts work, does what it can, and closes each
issue with a line saying what was done.

Two limits on what goes in. Issues here are publicly readable, so nothing
personal goes in one. And a decision that is Dermot's (the story is his pen)
is not a desktop step: it stays in the pull request that names it and does
not take this label.

In this repository the usual case is **a picture for `reference/`**: a
photograph of his is on `F:\`, and a generated one needs a key that exists
only on his machine. Name the file a beat is waiting for.

## Related repositories

The map of Dermot's public repositories and what crosses between them is
`RELATED-REPOSITORIES.md` in `dermot-r-cochran/star-rangers`; this section
names only this repository's own neighbours (added 2026-09-29 at his
direction, after a session had to discover a sibling by listing his
repositories).

- **`dermot-r-cochran/photo-safari-tutorial-game`**, **`dermot-r-cochran/photo-safari-range`**
  and **`dermot-r-cochran/applied-statistics-for-AI-engineers`** each state that
  they inherit this repository's prime directive whole: one `index.html`, data
  on top and engine below, no dependencies, never rewritten programmatically, a
  check CI runs that installs nothing, engine MIT and content CC BY 4.0. What
  crosses is the shape and its reasons, not files: each has its own engine and
  its own `tools/check.js`. A change to the rules above is therefore a change
  three other repositories say they follow; say so in the pull request, and
  expect it to land in their `CLAUDE.md` files as their own decision.
- **`dermot-r-cochran/star-rangers`** is a separate world and the two never
  cross (Dermot's ruling, 2026-09-06, under *Governance* above). The one thing
  taken from it is a word: the young-adult register, borrowed from that
  record's reading-tier ladder on 2026-09-22, as *Governance* explains.
- The repository that `teller/` and `tools/validate.py` are kept byte-identical
  with is not public and is deliberately not named here; the rule under *The
  shared tools* is the whole of what a session here needs to know about it.
