# BUILD.md: The Workbench

The complete blueprint for a React app that shows my zombie saga as a living, visual encyclopedia.
Read this file completely before writing any code. It is long, so read it in parts if your tool stops early. Appendix A is data: copy it with a script, never by retyping it.

---

## 0. How to work with this file

You are the lead designer and engineer. This file is the specification.

1. Work in **phases** (section 18). Do one phase, show me the result, then wait for my yes at every **STOP**.
2. **Never invent story.** Names, dates, weapons, places, relations: if my story files do not say it, the app shows "Not decided yet". This is the most important rule in this file.
3. If two parts of this file disagree, the lower section number wins. If this file and my story files disagree about the story, my story files win.
4. Ask before installing a new skill, using a paid service, deleting files, or writing outside `story-bench` and `story\codex`.
5. Read the documentation of the installed library version before using it. Several libraries here have new major versions, and older examples may be wrong.
6. A phase is finished only when its checks pass in a real browser, not when the code compiles.

**Folders**

| Folder | What it is | Who writes there |
|---|---|---|
| `D:\Projects\story` | My story. `wiki/`, `chapters/`, `wiki/hints.json` | The writer session only |
| `D:\Projects\story\codex` | The structured data this app reads | This app, and the SYNC job (section 6) |
| `D:\Projects\story-bench` | This app. The code lives here | You |

The app is a **separate project** from the story, with its own `CLAUDE.md`. The story folder has writing rules, and this folder has building rules. They must never mix.

If my story folder has another path, ask me once and save it in `.env.local` as `STORY_DIR`.

---

## 1. What we are building

**The Workbench** is my private tool for writing a long manga saga: around 100 chapters, 6 or 7 arcs, many characters, hidden clues and secrets. I need to *see* the whole story, not read files.

**One sentence:** a detective's wall in a boat mechanic's workshop, where every photo, weapon, date and red thread is real data from my story.

**It must let me**
- open any character and see everything about them on one designed card
- see who loves, hates, betrays, protects or kills whom, and why
- follow a clue from the page where it is hidden to the page where it explodes
- take a weapon apart in 3D and see its strengths and weaknesses against each zombie type
- walk through events by real date or by reading order
- see every rule of the world in one place
- see what is decided, what is "for now", and what is still open
- see exactly **what the reader knows at chapter N**

**It is not** a public website, a marketing page, a sales CRM, or a place that writes the story for me.

**User:** one person, me, on Windows, mostly at 1920 x 1080. It must also work on a tablet about 13 inches wide and stay readable on a phone.

---

## 2. Five principles

1. **The board is the product.** Every other screen is an object you pick up from the wall.
2. **Every object is true.** No decoration that looks like information. A thread means a relation. A photo means a character. A stamp means a status.
3. **Unknown is visible.** Empty places are designed, not hidden. They show me what to decide next.
4. **Secrets are safe.** One switch changes the whole app from Author to Reader at chapter N. Nothing leaks.
5. **Clear before clever.** Three.js, motion and textures serve reading. If an effect makes something harder to read, remove it.

---

## 3. Design direction

### 3.1 The idea

Dario repairs boat engines. So this is not the usual brown cork board. It is **the back wall of his workshop**: painted boat plywood, sailcloth labels, engine tags, a marine chart, workshop drawings, and thread held by pins. A detective board made by a mechanic.

Avoid the two easy versions: a brown cork texture with fake grunge, and a generic dark dashboard with glowing cards.

### 3.2 Colour tokens

Contrast was calculated for the pairs in the last column. Keep these uses.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--hull` | `#17363C` | Main wall | |
| `--hull-deep` | `#0E2429` | Navigation, behind the wall, 3D stage | |
| `--sail` | `#E4E9E3` | Cards, paper, labels. Text on the wall | 10.5 on hull, 13.1 on hull-deep |
| `--ink` | `#12201F` | Text on cards | 13.6 on sail |
| `--ink-soft` | `#42534F` | Secondary text on cards | 6.6 on sail |
| `--steel` | `#93A9AD` | Secondary text on the wall, family thread | 5.2 on hull |
| `--signal` | `#F2B632` | Focus, active state, warnings. One use per view | 7.1 on hull |
| `--rust` | `#F0654A` | Blood thread on the wall. Not for small text on hull | 4.1 on hull, 5.1 on hull-deep |
| `--rust-ink` | `#A8321F` | Red text and stamps on cards | 5.4 on sail |
| `--foam` | `#8FC1B5` | Care, protection, friendship | 6.4 on hull |
| `--coral` | `#F59AA8` | Love | 6.2 on hull |
| `--violet` | `#B3A4F0` | Secrets on the wall | 5.8 on hull |
| `--violet-ink` | `#5140A3` | Secrets on cards | 6.5 on sail |
| `--orange` | `#F08A3C` | Hate, conflict between groups | 5.2 on hull |

Rust red belongs only to death, loss and betrayal. If everything is red, nothing is.

### 3.3 Type

Self-host with Fontsource. No font requests to the internet.

| Role | Font | Package |
|---|---|---|
| Titles, tags, numbers | Big Shoulders | `@fontsource-variable/big-shoulders` |
| Stencilled signs only (section names on the wall) | Big Shoulders Stencil | `@fontsource-variable/big-shoulders-stencil` |
| Reading text | Atkinson Hyperlegible Next | `@fontsource-variable/atkinson-hyperlegible-next` |
| Dario's notes | Kalam | `@fontsource/kalam` |
| Viola's comments | Patrick Hand | `@fontsource/patrick-hand` |

Handwriting is only for notes, comments and quotes, never for data. Reading text is at least 16 px, and labels at least 13 px. On the board, hide small text when zoomed out instead of shrinking it.

### 3.4 Materials

- **Wall:** `--hull` with very faint plywood grain and a few old screw holes. Contrast under 4 percent. SVG or CSS, not a photo.
- **Card:** flat sailcloth, square corners, one torn or folded edge by type. One soft shadow. Rotation up to 1.5 degrees, fixed by the entity ID, so it never changes. Rotation becomes 0 when a card is focused.
- **Pin:** a small round head. Its colour shows the entity type.
- **Thread:** a real sagging curve with a tiny shadow. Not a straight line, not a glowing line.
- **Stamp:** status, printed at a slight angle on the card.
- **Tape, grease marks:** at most one per screen.

### 3.5 Status stamps

| Status | Stamp | Look |
|---|---|---|
| `confirmed` | none | Solid card. Confirmed is the normal state, so it needs no stamp |
| `for-now` | FOR NOW | Pencil outline, dashed card edge |
| `proposed` | PROPOSED | Tracing paper, 80 percent opacity background, full opacity text |
| `open` | NOT DECIDED | Empty outline with a question mark and one "Decide this" link |
| `to-check` | CHECK | Yellow engine tag |

### 3.6 Motion

- Opening a card: it lifts from the wall and grows into the dossier. 280 ms, one shared movement.
- Threads draw once when a view changes. 400 ms.
- The chapter slider moves the board state in 200 ms.
- Nothing moves in a loop, except the 3D model being touched.
- With `prefers-reduced-motion`, use simple fades.

### 3.7 Do not

No glass effect, neon glow, gradient text, emoji icons, floating particles, fake terminal text, cards inside cards, or badges on everything. No sound unless I turn it on.

Do not copy the look, logos, characters or symbols of The Walking Dead, One Piece, Attack on Titan or any other work.

---

## 4. Skills: what each one does here

Load a skill only in the phase that needs it. **Read its `SKILL.md` first.** Then follow this file if they disagree about design.

### 4.1 Use these

| Skill | Job in this project | Phase |
|---|---|---|
| `senior-architect` | Check the data flow and folder structure | 1 |
| `ui-ux-pro-max` | Search for accessibility, layout and React advice. Do not let it replace the palette and fonts in section 3 | 1, 9 |
| `frontend-design` | Final art direction of the wall, cards and dossier | 1, 2, 3 |
| `design-system` or `ui-design-system` | Tokens and component states. Choose one, not both | 1 |
| `ui-styling` | Accessible dialogs, menus, tabs, sliders | 1 onwards |
| `senior-frontend` | React structure, performance, tests | All |
| `senior-backend` | The small local file API (section 7.3) | 1 |
| `threejs-react-three-fiber` | All 3D in React. The base for every 3D screen | 5 |
| `exploded-view` | Weapons taken apart, x-ray, section cut, part labels | 5 |
| `threejs-geometry`, `threejs-materials`, `threejs-lighting` | Build weapon and creature models from code | 5 |
| `threejs-interaction`, `threejs-labels` | Rotate, pick parts, labels | 5 |
| `threejs-animation` | Creature posture and movement | 5 |
| `threejs-performance` | Frame rate and memory | 5, 9 |
| `threejs-fundamentals` | Reference if something basic is wrong | 5 |
| `iso-explainer` | Animated isometric explanations of rules and event chains | 7 |
| `interactive-primer` | Step-by-step walkthrough of a chapter or arc | 7 |
| `site-check` | Real browser checks, screenshots, frame time | End of each phase |

### 4.2 Read first, then decide

| Skill | Question to answer |
|---|---|
| `3d-lesson`, `machine` | I have these installed, but their exact job is not described here. Read them and tell me in one line each whether they are better than `exploded-view` for the weapon screen |
| `threejs-textures`, `threejs-loaders`, `threejs-asset-pipeline` | Only if I add real images or GLB models |
| `threejs-postprocessing` | At most a light ambient occlusion. No bloom |
| `threejs-exporters` | Only if I ask to export a weapon model or picture |
| `frame-capture`, `render-reel` | Later, for a video of the app or a weapon |
| `visual-brief-pdf` | Later, for a printed summary of an arc |
| `comic-artist` | Later, when chapters become manga pages |

### 4.3 Do not use

- `motion-assets`, `scroll-film`, `cursor-rig`, `alpha-cutout`: they are made for generated clips and images, which can cost money and are not needed.
- `threejs-physics`, `threejs-audio`, `threejs-webxr`, `threejs-shaders`: no need in this app.
- `banner-design`, `brand`, `slides`, `design`: marketing work.
- `pet`, `ultra-config`: not related.
- `storycraft`, `storyteller`, `plot-twist-principles`, `novel-twist-architect`, `plot-unexpectedness`, and all `hint-*` skills: they belong to the **writer** session. This app only reads their results.

### 4.4 Missing skill

`iso-explainer` is not in my `.claude\skills` folder. Before phase 7, ask me, then run:

```powershell
npx iso-explainer install
```

If I say no, build section 13 with normal SVG components.

---

## 5. Words used in this file

| Word | Meaning |
|---|---|
| **Entity** | One thing in the story: character, group, event, weapon, place, rule, and so on |
| **Fact** | One piece of information with its own status and its own reveal |
| **Reveal** | When the reader may know a fact |
| **Codex** | The structured copy of my story that the app reads |
| **Board** | The detective wall |
| **Dossier** | The full page of one entity |
| **Thread** | A visible relation |
| **Lens** | A filter that shows one kind of truth on the board |

---

## 6. Where the truth lives

### 6.1 One owner

My **wiki files are the truth**. The codex is a structured copy for the app.

```
wiki/*.md, wiki/hints.json, chapters/      (truth, written by the writer session)
        |
        |  SYNC, with my approval
        v
codex/codex.json                           (structured copy, validated)
        |
        v
The Workbench                              (reads, displays, small edits)
        |
        v
codex/changes.json                         (my edits, waiting to return to the wiki)
```

### 6.2 Files in `story\codex`

| File | Content |
|---|---|
| `codex.json` | All entities. Must match `schema.ts` |
| `board.json` | Card positions, saved views, thread shapes. Never story facts |
| `changes.json` | Edits I made in the app that are not in the wiki yet |
| `images/<entity-id>/` | Portraits, weapon drawings, sketches |
| `backups/` | The last 30 versions of `codex.json` |

### 6.3 The SYNC job

When I type **SYNC** in Claude Code:

1. Read `changes.json`. List my app edits, and tell me which wiki lines they change. Wait for my yes. Then write only those lines in the wiki and mark the edits as applied.
2. Read all wiki files and `hints.json`. Compare them with `codex.json`.
3. Show a short table: added, changed, removed, contradictions. Wait for my yes.
4. Write `codex.json`, make a backup, and run `npm run check:codex`.
5. Report what is still "Not decided yet".

**Rules for SYNC**
- Copy facts. Do not improve, complete or guess them.
- "For now" in my text becomes `for-now`. "Proposed" becomes `proposed`. "Not decided" becomes `open`. `[CHECK]` becomes `to-check`.
- "Contradictions solved" wins over older lines.
- If you do not know when the reader learns something, use `"unset"`. Never guess a chapter.
- Keep an ID forever, even when a character receives a real name.
- `hints.json` belongs to the hint skills. Read it, never write it.

### 6.4 Edits in the app

I can edit text facts, status, reveal, images, relations and board positions. Every story edit is saved to `codex.json` **and** added to `changes.json` with the old value, new value and date. A small label shows "3 edits not in the wiki yet". Ctrl+Z works for the last 50 edits in a session.

---

## 7. Technology

### 7.1 Stack

These versions were current on 27 December 2026. Check them once with `npm view`, then lock them.

| Package | Version | Why |
|---|---|---|
| `react`, `react-dom` | 19.3.x | React Three Fiber 9.8 needs React below 19.4. Do not go higher |
| `vite` | 8.x | App and local file API |
| `typescript` | 7.x, strict | |
| `react-router` | 8.x | Every view has a URL |
| `tailwindcss` | 4.x | With the tokens in section 3 |
| `@xyflow/react` | 13.x | The board. Many tutorials and skills describe version 12, so read the current documentation at https://reactflow.dev/llms.txt first |
| `elkjs` | 0.12.x | First layout of cards, in a web worker |
| `three` | 0.18x | 3D |
| `@react-three/fiber`, `@react-three/drei` | 9.x, 10.x | 3D in React |
| `motion` | 15.x | Card and layout movement |
| `zustand` | 5.x | View state |
| `zod` | 4.x | Data validation |
| `minisearch` | 7.x | Search |
| `cmdk` | 1.x | Command menu |
| `react-markdown` | 10.x | Reading wiki text |
| `chokidar` | 6.x | Watch the codex folder |
| `vitest`, `@playwright/test` | current | Tests |

If two packages refuse to work together, choose the newest pair that works and tell me. No paid packages.

### 7.2 Folder structure

```
story-bench/
  CLAUDE.md                  building rules (section 19)
  BUILD.md                   this file
  .env.local                 STORY_DIR=D:/Projects/story
  server/codex-plugin.ts     local file API
  scripts/check-codex.ts     validation and link checks
  src/
    data/schema.ts           section 8
    data/visibility.ts       the only place that decides what is visible
    data/selectors.ts
    app/                     router, layout, command menu
    board/                   nodes, threads, lenses, layout worker
    dossiers/                character, group, weapon, creature, place, event
    timeline/  chapters/  clues/  rules/  questions/  notebook/
    three/stage/             shared 3D stage
    three/weapons/           one file per weapon model
    three/creatures/         one file per creature model
    ui/                      Card, Stamp, Pin, Thread, FactLine, EmptyFact
  public/iso/                iso-explainer pages
  tests/
```

### 7.3 Local file API

A Vite plugin, for development use only. It listens only on `127.0.0.1`.

| Route | Job |
|---|---|
| `GET /api/codex` | Read, validate, return |
| `PATCH /api/codex/:id` | Change one entity: validate, backup, write, log to `changes.json` |
| `GET /api/hints` | Read `wiki/hints.json` |
| `GET /api/wiki?file=` | Read one wiki or chapter file |
| `GET /api/board`, `PUT /api/board` | Positions and saved views |
| `POST /api/images/:id` | Add an image. PNG, JPG or WebP, up to 15 MB |
| `GET /api/events` | Tell the browser when a file changed |

**Safety**
- Accept only paths inside `STORY_DIR`. Resolve the real path, then compare.
- Write to a temporary file, then rename it, so a crash never destroys `codex.json`.
- If the file changed since the app loaded it, refuse the write and show both versions.
- If validation fails, keep the last good data on screen and show the exact broken field.
- No accounts, no cloud, no analytics. Nothing leaves my PC.

### 7.4 Live update

When the writer session changes the codex, the open app updates within one second. Changed cards show a yellow pin until I open them.

---

## 8. Data model

Use this file as `src/data/schema.ts`. It was tested: it compiles in strict mode, and the first data in Appendix A passes it.

**The key idea is `Fact`.** Each piece of information has its own status and reveal. So one card can show a public job, a "for now" habit, and a secret that only the author sees.

```ts
import { z } from "zod";

export const Status = z.enum(["confirmed", "for-now", "proposed", "open", "to-check"]);
// When may the reader know this? A number is a chapter. "unset" = not decided yet: treat it as hidden.
export const Reveal = z.union([z.literal("public"), z.literal("author"), z.literal("unset"), z.number().int().positive()]);
export const Fact = z.object({ text: z.string().min(1), status: Status, reveal: Reveal });
const F = Fact.nullable();                    // null = nobody has decided this yet
const Facts = z.array(Fact);
const Id = z.string().regex(/^[a-z]+_[a-z0-9_]+$/);
const Ids = z.array(Id);
const Chapter = z.number().int().positive().nullable();
const Image = z.object({ src: z.string(), alt: z.string(), kind: z.enum(["portrait", "full-body", "expression", "item", "scene", "sketch"]) });

const Base = z.object({
  id: Id,
  label: z.string(),                          // always present, e.g. "Dario Ravecca"
  name: z.string().nullable(),                // real name, null until chosen
  status: Status,
  reveal: Reveal,
  source: z.string(),                         // heading in wiki/project.md or another wiki file
  images: z.array(Image).default([]),
  sample: z.boolean().default(false),         // true = demo content, never story truth
});

export const Character = Base.extend({
  kind: z.enum(["human", "animal"]),
  tier: z.enum(["lead", "main", "secondary", "minor"]),
  age: F, job: F, look: F, background: F,
  habits: Facts, likes: Facts, dislikes: Facts, favouriteFood: F,
  want: F, fear: F, secret: F, falseBelief: F, contradiction: F, wound: F,
  skills: Facts, weaknesses: Facts, neverDoes: Facts,
  voice: z.object({ style: F, sampleLines: Facts }),
  knows: Facts, doesNotKnow: Facts,
  change: z.object({ start: F, turningPoint: F, end: F, proofChoice: F }),
  groups: z.array(z.object({ groupId: Id, from: Chapter, to: Chapter, role: z.string().nullable() })),
  states: z.array(z.object({ from: Chapter, state: z.enum(["alive", "missing", "bitten", "turned", "came-back", "dead", "unknown"]), note: F })),
  storyCircle: z.array(z.object({ arcId: Id, steps: z.array(F).length(8) })),
  weaponIds: Ids,
  lossAndGain: z.object({ loss: F, gain: F, price: F }).nullable(),   // hidden people only
});

export const Group = Base.extend({
  kind: z.enum(["survivors", "enemy", "community", "hidden", "distant"]),
  belief: F, goal: F, rule: F, weaponStyle: F, danger: F, placeId: Id.nullable(), leaderId: Id.nullable(),
  facts: Facts,
});

export const RelationType = z.enum(["family", "love", "friend", "protects", "distrusts", "hates", "betrays",
  "kills", "causes-loss", "saves", "hides-from", "owes", "leads", "belongs", "unknown"]);
export const Relation = z.object({
  id: Id, from: Id, to: Id, type: RelationType, text: Fact, mutual: z.boolean(),
  eventId: Id.nullable(), fromChapter: Chapter, toChapter: Chapter, source: z.string(), sample: z.boolean().default(false),
});

export const Event = Base.extend({
  order: z.number().nullable(),               // real order in the world. null = position not decided
  dateText: F,                                // "Day 12", "three weeks before", ...
  arcId: Id.nullable(), chapters: z.array(z.number().int().positive()), placeId: Id.nullable(),
  storyLineId: Id.nullable(),                 // null = Dario's line
  people: z.array(z.object({ characterId: Id, role: z.enum(["acts", "target", "witness", "affected"]), want: F })),
  action: Fact, causeIds: Ids, resultIds: Ids,
  readerLearns: F, readerBelieves: F, clueIds: z.array(z.string()),
  structure: z.object({
    classic: z.enum(["exposition", "rising", "climax", "falling", "resolution"]).nullable(),
    tryFail: z.enum(["act", "unexpected", "plan", "failure", "betrayal", "worst", "desperate", "cost", "recognition", "final"]).nullable(),
  }),
});

export const Arc = Base.extend({ number: z.number().int(), question: F, centre: F, creatureId: Id.nullable(), enemyGroupId: Id.nullable(), darkness: F, chapterFrom: Chapter, chapterTo: Chapter });
export const ChapterCard = Base.extend({ number: z.number().int().positive(), arcId: Id.nullable(), goal: F, obstacle: F, change: F, readerFeels: F, hook: F, tension: z.number().min(0).max(10).nullable(), state: z.enum(["idea", "planned", "scripted", "tested", "approved"]) });
export const Place = Base.extend({ kind: z.enum(["home", "city", "nature", "road", "sea", "enemy", "unknown"]), facts: Facts, x: z.number().nullable(), y: z.number().nullable() });

export const Creature = Base.extend({
  how: F, strength: F, weakPoint: F, warningSign: F, changesDailyLife: F, badWeapon: F, goodWeapon: F, firstArcId: Id.nullable(),
  model: z.enum(["classic", "rock", "chemical", "fast", "colossal-crowd", "colossal-whale", "animal"]),
});

export const Weapon = Base.extend({
  ownerId: Id.nullable(), inventorId: Id.nullable(), groupId: Id.nullable(),
  problem: F, principle: F, weakness: F, dayItFails: F, usefulOutsideFights: F, history: Facts,
  parts: z.array(z.object({ id: z.string(), name: z.string(), from: F, otherUse: F, stage: z.number().int().min(0), explode: z.tuple([z.number(), z.number(), z.number()]), shell: z.boolean() })),
  matchups: z.array(z.object({ creatureId: Id, effect: z.enum(["strong", "ok", "weak", "dangerous", "unknown"]), why: F })),
  model: z.string().nullable(),               // file in src/three/weapons/, null until designed
});

export const Twist = Base.extend({ type: F, readerBelieves: F, truth: F, whoHidesIt: F, clueIds: z.array(z.string()), redHerrings: Facts, revealChapter: Chapter, scenesThatChange: Ids, cost: F, tests: z.array(z.object({ name: z.string(), passed: z.boolean().nullable(), note: z.string().nullable() })) });
export const Rule = Base.extend({ area: z.enum(["story", "infection", "zombies", "hordes", "animals", "weapons", "hidden-people", "characters", "love", "death", "format", "limits", "structure"]), rule: Fact });
export const Question = Base.extend({ kind: z.enum(["author", "reader"]), question: Fact, options: Facts, blocks: z.array(z.string()), answer: F });
export const LoveStory = Base.extend({ people: Ids, nature: F, obstacle: F, consequence: F });
export const StoryLine = Base.extend({ people: Ids, truthPiece: F, connectsBy: F, crossesInChapter: Chapter });
export const Tip = Base.extend({ area: z.enum(["water", "food", "shelter", "fire", "navigation", "hygiene", "first-aid", "silence", "group"]), tip: Fact, sources: z.array(z.object({ title: z.string(), url: z.string() })), shownInEventId: Id.nullable(), invented: z.literal(false) });

export const Codex = z.object({
  version: z.literal(1),
  characters: z.array(Character), groups: z.array(Group), relations: z.array(Relation), events: z.array(Event),
  arcs: z.array(Arc), chapters: z.array(ChapterCard), places: z.array(Place), creatures: z.array(Creature),
  weapons: z.array(Weapon), twists: z.array(Twist), rules: z.array(Rule), questions: z.array(Question),
  loveStories: z.array(LoveStory), storyLines: z.array(StoryLine), tips: z.array(Tip),
});
export type Codex = z.infer<typeof Codex>;
```

### 8.1 Rules the schema cannot check

`npm run check:codex` must also verify:

1. Every ID is unique, and every referenced ID exists.
2. If event A lists B as a result, B lists A as a cause.
3. A cause never happens after its result, when both have an `order`.
4. Nobody acts in an event after they are dead, unless they turned or came back.
5. A weapon is not used before it is invented.
6. A clue is planted before it is paid off.
7. A twist has at least 3 clues in different scenes and 2 red herrings.
8. `sample: true` entities never appear in counts, searches or exports.

Break rule 1: error. Break the others: warning, shown on the Desk.

### 8.2 Visibility: one function

```ts
type Viewer = { mode: "author" } | { mode: "reader"; chapter: number };
canSee(reveal, viewer):
  author            -> true
  "public"          -> true
  number            -> viewer.chapter >= number
  "author", "unset" -> false
```

All screens, search results, counts, tooltips, page titles, URLs and exports use this function. In Reader mode, a hidden fact does not leave a "secret" mark, an empty gap or a different number, because that would also be a leak. A hidden relation removes its thread. A hidden character removes the card.

Write tests for this function before building any screen.

---

## 9. The Board (main screen)

This is the reason the app exists. Spend the most time here.

```
+------------------------------------------------------------------------------+
| WORKBENCH   Search (Ctrl K)          [ Author | Reader ]  Chapter ---o--- 12 |
+------+-----------------------------------------------------------------------+
| Desk |                                                                       |
| Board|     [photo]~~~~~~~~~~~~~[photo]                                       |
| Cast |      Dario  ~protects~   Viola         +-------------+                |
| Arms |        \                  |            | HER GROUP   |                |
| Dead |         \  caused loss    | daughter   |  [photo]    |                |
| Time |          \               |             |  [photo]    |                |
| Chap |         (THE BOAT)-----[photo]         +-------------+                |
| Clues|          event tag      Father ?              |  hates                |
| Rules|                                       +-------+-----+                 |
| Open |                                       | NEIGHBOURS  |                 |
|      |                                       +-------------+                 |
+------+-----------------------------------------------------------------------+
| Lens:  All  Love  Blood  Family  Secrets  Groups  Mystery     Depth 1 2 3    |
+------------------------------------------------------------------------------+
```

### 9.1 Objects on the wall

| Object | Entity | Look |
|---|---|---|
| Photo | Character | Instant photo, label, one line, status stamp |
| Tag | Event | Engine tag with a hole and wire, short title, date |
| Tarp | Group | A large sailcloth area with a stencilled name. Members sit on it |
| Drawing | Weapon | Small blueprint |
| Chart piece | Place | Cut piece of a marine chart |
| Folded note | Clue | Closed. Opens to show "seems to mean" and "really means" |
| Bottle label | Creature | Silhouette and weak point |
| Empty frame | Open question | Outline with the question |

### 9.2 Relations are events, not only lines

"A kills the mother of B" is not one line. It is one **event tag** in the middle with threads to three people:

```
  [A] ----acts----> ( THE KILLING ) ----target----> [B's mother]
                          |
                       affects
                          v
                         [B] ----hates----> [A]
```

So I can click the event and see when, where, why, who saw it, and what it caused. Use a direct thread only for lasting relations such as love, family or trust.

### 9.3 Threads

Each type has a colour **and** a pattern **and** a small symbol, so colour is never the only signal.

| Type | Colour | Pattern | Symbol |
|---|---|---|---|
| kills, causes-loss, betrays | rust | Thick, solid | cut mark |
| love | coral | Double | ring |
| family | steel | Solid | house |
| friend, protects, saves | foam | Solid | open hand |
| hates | orange | Zigzag | crossed lines |
| distrusts, owes | steel | Dashed | scale |
| hides-from | violet | Dotted | closed eye |
| leads, belongs | steel | Thin | small flag |
| unknown | sail | Dotted, loose end | question mark |

- A thread sags a little. More distance gives more sag.
- One-way relations have a small arrowhead near the target. Mutual relations have none.
- Labels appear on hover, on focus, or at close zoom. They sit on a small paper strip, never directly on the thread.
- Several threads between the same two cards spread like a fan.
- A `for-now` thread is thinner. An `open` thread is loose at one end.
- When a relation ends, the thread is cut and hangs down from its pin.

### 9.4 Never a spaghetti board

A board with 80 characters and 300 threads is unreadable. So:

1. **First view:** Dario, Viola, and direct relations only.
2. **Focus:** click a card. Its relations stay, and everything else fades to 15 percent.
3. **Depth:** 1, 2 or 3 steps from the focused card.
4. **Lens:** show one kind of relation at a time.
5. **Folded groups:** a group can fold into one tarp with a member count. Threads then go to the tarp.
6. **Zoom levels:** far = groups and names. Middle = photos and threads. Near = labels and details.
7. **Path finder:** choose two cards, and the board shows the shortest chain between them.

If more than 60 threads would be visible, the app suggests a lens.

### 9.5 Lenses

| Lens | Shows |
|---|---|
| All | Everything visible at the current depth |
| Love | Love stories, obstacles, who stands between them |
| Blood | Deaths, losses, betrayals, and who was affected |
| Family | Family trees, across groups |
| Secrets | Who hides what from whom. Author mode only |
| Groups | Alliances and conflicts |
| Mystery | Open questions connected to clues and twists |
| Causes | The chain "this happened because of that" |

### 9.6 The chapter slider

It changes the wall to the state of that chapter: who is alive, who is in which group, which relations exist, which facts the reader knows.

- **Author mode:** the real state of the world at chapter N. Secrets are visible, in violet.
- **Reader mode:** only what the reader has seen by chapter N.
- **Compare:** the wall is divided. Left is what the reader believes. Right is the truth. This is the best tool for planning twists.

A dead character's photo turns grey with one corner cut. A turned character's photo is replaced by a dark print. A missing one has a dashed frame with the name, and the picture in it when there is one.

Until chapters exist, entities with no chapter are shown on a shelf called "Not placed yet". They are not forced into chapter 1.

### 9.7 Layout

- First layout with `elkjs` in a web worker. Groups stay together, and causes flow from left to right.
- After that, **my positions win**. Never move a card that I placed.
- New cards arrive on the shelf at the bottom. I pin them on the wall.
- "Tidy up" arranges the whole wall again and can be undone. No arrow is ever left out to make it clearer.
- Each arrow has its own place on the edge of a card, and a word that says what it means. A click on a card lights only its own arrows.
- Save named views, for example "Arc 1" or "The betrayal".

### 9.8 Actions

Drag, pan, zoom, box select, double click to open. Draw a thread from pin to pin to create a relation, then a small form asks for type, text, status and reveal. Add a private note. Export the current view as PNG or SVG.

**Keyboard:** arrow keys move between connected cards, Enter opens, F focuses, 1 to 8 change lens, Esc goes back. There is also a **list view** of the same relations as a table, for screen readers and for quick reading.

---

## 10. Characters

### 10.1 The cast wall

Photos sorted by group, importance, first chapter, or how complete they are. Filters: group, state, status. Each card has a small ring that shows how much is decided. The ring is information for me, not a score.

### 10.2 The dossier

```
+--------------------+-----------------------------------------------------------+
|                    |  DARIO RAVECCA                                            |
|     portrait       |  about 32 . repairs boat engines . The Neighbours         |
|                    |-----------------------------------------------------------|
|                    |  WANT        To protect the people he loves               |
|  [front][side][+]  |  FEAR        Not decided yet                  Decide this |
+--------------------+  SECRET      He never said that...            author only |
|  LIKES             |  WOUND       He left an engine repair...                  |
|  DISLIKES          |-----------------------------------------------------------|
|  FAVOURITE FOOD    |  HOW HE SPEAKS                                            |
|  HABITS            |  Cold, dry, few words.       sample lines: none yet       |
|--------------------|-----------------------------------------------------------|
|  WEAPON  drawing   |  HOW HE CHANGES     8-step circle, one per arc            |
+--------------------+-----------------------------------------------------------+
|  People around him (mini board)   |  His life (events in real order)           |
|  What he knows | What he does not |  Clues and twists connected to him         |
+-----------------------------------+--------------------------------------------+
```

**Always show these fields,** even when empty: age, job, group, look, habits, likes, dislikes, favourite food, partner, family, want, fear, secret, false belief, contradiction, wound, skills, weaknesses, what they never do, voice, weapon, current state.

- **Partner and family** come from relations. Do not store them twice.
- **Voice:** the style in one line, then sample lines in quotes.
- **Knows / does not know:** two columns. When the chapter slider moves, a fact travels from the right column to the left.
- **Story circle:** a ring with 8 parts for each arc: comfort, desire, enters the unknown, adapts, finds, pays, returns, changed. Empty parts stay empty.
- **Notebook corner:** if Viola or Dario wrote about this person, show it in their handwriting.
- **Compare:** open two characters side by side, to check that their voices and wants are different.

### 10.3 Portraits

There are no portraits yet. **Do not generate faces.** Use a simple paper silhouette made from known facts only, for example adult, child, or dog. Same style for everyone. Let me drop an image on the frame to replace it. Keep every version and let me choose the main one.

### 10.4 Hidden people

Same dossier, plus one special block: **what the infection took, what it gave, and the price.** Visible only in Author mode.

---

## 11. Weapons

### 11.1 The tool wall

Weapons hang on a tool wall with painted outlines behind them, like in a real workshop. A lost weapon leaves only its painted outline. Filters: owner, group, still in use, best against.

### 11.2 The weapon page

```
+-----------------------------------------------+------------------------------+
|                                               |  NAME                        |
|              3D weapon                        |  Made by ... for ...         |
|        drag to rotate                         |  THE PROBLEM IT SOLVES       |
|                                               |  ONE SIMPLE PRINCIPLE        |
|   part labels with leader lines               |  WEAKNESS                    |
|                                               |  THE DAY IT FAILS            |
|  Together ----o--------------- Taken apart    |  USEFUL OUTSIDE FIGHTS       |
|  [x-ray] [section] [scale: hand] [notebook]   |                              |
+-----------------------------------------------+------------------------------+
|  AGAINST       Classic   Rock    Chemical   Fast    Crowd    Whale           |
|                 ok       weak    DANGER      ?        ?        ?             |
+------------------------------------------------------------------------------+
|  PARTS    where it came from   |  what it can no longer power or do          |
+------------------------------------------------------------------------------+
```

- Use `exploded-view` for stages, labels, x-ray and section.
- **The story rule must be visible:** every part has another use. When I select a battery, show what lost its power because of this weapon.
- **Matchups** say why, not only good or bad: "Electric: sets a chemical zombie on fire".
- **History:** versions, repairs, the day it was lost.
- **Notebook view:** the same weapon as a hand-drawn workshop page, with Dario's explanation and Viola's comments. Made as SVG from the same parts data.

### 11.3 3D models

- Built from code, one file per weapon in `src/three/weapons/`, from the `parts` list.
- Style: clean workshop model with painted metal, rubber, wood and tape. Slightly simplified, correct proportions, visible bolts and cables. Not toy-like, not photorealistic.
- One key light, one soft fill, contact shadow, `--hull-deep` background.
- Render only when something moves (`frameloop="demand"`).
- If WebGL fails, show the SVG drawing.

**My only weapon today has no design.** Show its page with an empty painted outline and the 5 rules as a checklist. To test the 3D page, build **one demo object with `sample: true`**, a simple hand lamp, not a weapon. It appears only under a "Demo" switch, and I can delete it with one click.

**Limit:** weapon pages explain a story idea: the problem, the principle and the weakness. They are not real construction instructions. No measurements, chemical mixtures or wiring for making a real dangerous device.

---

## 12. Creatures, places and groups

### 12.1 Creatures

One page per zombie type. The rule of the world is the headline: **the body becomes what it goes through.**

- **3D figure:** realistic people built from code look bad. So use a jointed wooden artist's mannequin, changed by what happened to it: bone plates for Rock, stained and dripping for Chemical, thin and stretched for Fast. This gives one strong, original style. No gore.
- **Weak point:** a button lights the exact place on the body.
- **Before and after slider:** from a normal mannequin to this type.
- **Movement:** a short loop that shows how it walks. Only when I press play.
- **How it changes daily life:** as important as how to fight it.
- **Size comparison:** all types in one line next to a human. For the two colossal types, zoom out.
- **Animals:** a clear table of what can turn, what cannot, and what is still safe to eat.

### 12.2 Places

An illustrated map in 3D, drawn from code: the sea, the dock, the 212 steps with their houses, green hills with terraces and trees, the port, the lighthouse and the old town. Every house and every place stands on its exact point from `wiki/places/gps.json`, which the app only reads. No map service, no satellite pictures, no generated images. It works offline.

Every place is a round sign with its real picture, its name and the faces of the people who live there. A click flies to it and opens the panel: pictures, GPS point, step, height, people, facts, events, dangers, neighbours, and how exact the point is. The map can be dragged, turned, tilted and zoomed from one door to the whole city. The view stays in the address.

Tools: the step ruler (the climb from the side), night, one year before, cameras (from where each picture is seen), ways, lift shaft, names, measure, "What can be seen from here?", search by person, place, step or GPS, and a flat map for a browser without 3D. "Who lives where" lists everybody, and says "House not decided yet" when the wiki does not say it. Places without a position wait in a list.

The chapter slider moves groups and hordes; a horde is a slow stain. A home shows how many days it has lasted. In reader mode a hidden place leaves no sign, no name, no camera and no search result.

### 12.3 Groups

One page per group: what it believes, its rule, its danger, its weapon style, members over time, and its conflicts. Include a "**their side of the story**" block, because enemies must have good reasons.

---

## 13. Time, events and chapters

### 13.1 Timeline

Two tracks, one under the other:

```
REAL ORDER      call --- boat --- silence ------- signs -- birds -- dog -- mother ...
                             \                            /
READING ORDER   ch.1 ----- ch.2 ----- ch.3 ----- ch.4 ----- ch.5
```

Threads connect the same event on both tracks, so I see flashbacks and hidden time at once. Zoom from hours to years. Each story line has its own lane: Dario, then each distant story.

Filters: person, group, place, arc, structure step. Events without a date stay on the shelf "Not placed yet".

### 13.2 Event page

What happened, when, where, who was there and what each person wanted. Then three strips:

1. **Cause and result:** what led here, what it caused. Click to walk through the chain.
2. **Reader:** what the reader learns, and what the reader wrongly believes.
3. **Picture:** a small illustration of the scene.

**Event illustrations:** a schematic top view or side view in SVG, made from the known facts: positions, doors, movement arrows. For example, the dog at the door. It is a diagram, not a drawing of people, and it never adds a detail that is not in my story.

### 13.3 Arcs and chapters

- **Saga view:** arcs as a row of engine sections. Each shows its question, enemy, zombie type, darkness and place.
- **Tension line:** one curve for the whole saga, with the climax of each arc. Only for chapters that have a value.
- **Chapter card:** goal, obstacle, change, hook, clues planted, clues paid off, pages, state.
- **Structure layers,** each with its own switch: classic structure for the arc, try and fail cycle for events, story circle for characters, four-part rhythm for the chapter.
- **Balance check:** share of chapters with Dario's group (target: about two thirds), number of distant stories open at the same time (maximum: 2), days since each character last appeared.

### 13.4 Isometric explanations (iso-explainer)

Build these only from **confirmed** facts, one lesson at a time. Show me the script before building.

| Lesson | Question it answers | Ready now? |
|---|---|---|
| How a horde finds a home | Why can no home last forever? | Yes, in general terms |
| How a body becomes a type | Why does a bad fighter create a worse enemy? | Yes |
| The part that is missing | What does the group lose when it builds a weapon? | Yes |
| The closed door | How did fear create an enemy group? | Partly |
| What a bite does | From bite to turning | No. The infection rules are not decided |
| The full saga | How does everything connect? | No. The events do not exist yet |

Save each page in `public/iso/` and show it in a frame inside the related page. Use the author's language, English. Author-only lessons are never listed in Reader mode.

### 13.5 Chapter walkthrough (interactive-primer)

When a chapter is approved, I can ask for a walkthrough: one stage that changes step by step, showing who is where, what each person knows, and where the clue is hidden.

---

## 14. Clues, twists and mysteries

### 14.1 The clue line

```
        ch.1        ch.8        ch.20              ch.61
C-01     o-----------o-----------o------------------X     TWIST: ...
C-02           o-----------------o------------------X
herring        o---------x  (true explanation in ch.9)
```

- A closed circle is a planted clue, an X is the payoff, and a hollow circle is planned.
- Each clue shows two sides: **what it seems to mean** and **what it really means**.
- Data comes from `wiki/hints.json`. Join it with twists by hint ID.
- Warnings: forgotten clue, payoff before planting, a twist with fewer than 3 clues, a long silence of more than 15 chapters.

### 14.2 Twist page

What the reader believes, the truth, who hides it, the clues, the red herrings, the cost, the scenes that change meaning, and the results of the five tests. A **"read it again"** view lists the earlier scenes with their first meaning and their new meaning side by side.

### 14.3 Reader questions

A wall of questions the reader is asking at chapter N: opened, still open, answered. If too few questions are open, the story may feel flat. If too many are open for too long, it may feel lost. Show the numbers and let me decide.

---

## 15. Rules, open questions and the notebook

### 15.1 The rule book

All rules by area: infection, zombies, hordes, animals, weapons, hidden people, death, love, format, limits. Search and filter by status. Each rule shows where it is used and which event may break it.

### 15.2 Not decided yet

My to-do list, and one of the most useful screens. Each open question shows what it **blocks**. Sort by how many jobs it blocks. "Copy as prompt" creates a ready question for the writer session.

### 15.3 Decisions and contradictions

A history of decisions, with the newest first and older ideas crossed out. Contradictions show both sentences and their source.

### 15.4 The survival notebook

A notebook with real survival tips: water, food, shelter, fire, navigation, hygiene, first aid, silence, group decisions.

- **Real tips and invented rules never share a page.**
- A tip needs at least one reliable source before it can be `confirmed`. Without one, it carries the CHECK tag.
- First aid tips show their source on the page itself.
- Each tip links to the event where a character uses it, or fails to.
- The notebook is empty now. Leave it empty and explain in one line how it fills.

### 15.5 Love stories and distant stories

- **Love:** one page per couple: nature, obstacle, consequence, and a line of their important moments. A comparison table makes sure no two love stories are the same.
- **Distant stories:** lanes that run beside Dario's story and show where they touch before they meet. Each one shows which piece of the truth it holds.

---

## 16. The Desk, search and export

**The Desk** is the first screen after the board. It answers one question: *what should I do next?*

- What changed since my last visit
- The 5 open questions that block the most work
- Warnings from the check script
- Edits not in the wiki yet
- The last cards I opened

No charts for decoration and no large numbers without a reason.

**Search (Ctrl K):** names, facts, rules, events, clues. It also runs commands: "go to chapter 12", "show love lens", "path from Teo to Viola". It respects Reader mode.

**Export:** current board as PNG or SVG, one dossier as PDF through the print view, and a "safe to share" export that uses Reader mode at a chosen chapter. Before a safe export, show the list of what will be included.

---

## 17. Quality

### 17.1 Writing in the interface

Simple, natural English. Buttons say what happens: "Save", "Pin to the wall", "Copy as prompt". An error says what went wrong and what to do. An empty screen says how to fill it.

### 17.2 Accessibility

Everything works with the keyboard. Visible focus in `--signal`. Text contrast at least 4.5 to 1, and large text and graphics at least 3 to 1. Touch targets of at least 44 px on a tablet. Every 3D view has a text version of the same information.

### 17.3 Speed

Measure on my PC with a generated test codex of 120 characters, 400 relations, 300 events and 100 chapters. Keep this test data in `tests/`, never in my story folder.

| Check | Target |
|---|---|
| Open the app | Under 2 seconds |
| Move and zoom the board | 50 frames per second or more |
| Change the chapter slider | Under 200 ms |
| Search | Under 50 ms |
| 3D page | 50 frames per second or more on a GTX 1070 Ti, under 150 draw calls |
| JavaScript for the first screen | Under 400 KB compressed. Load 3D only when needed |

If a target is not realistic, show me the measured number and a suggestion. Do not hide it.

### 17.4 Tests that must exist

1. `canSee` for every reveal value in both modes.
2. **Leak test:** in Reader mode at chapter 1, collect all text, titles, URLs and search results from every screen. No `author` or `unset` text may appear.
3. The codex in Appendix A loads without errors.
4. A broken `codex.json` does not destroy the screen or the file.
5. Paths outside `STORY_DIR` are refused.
6. My card positions are the same after a restart and after a SYNC.
7. Screenshots of each main screen at 1920, 1280 and 390 px wide.

---

## 18. Phases

Do them in order. After each phase: run the tests, use `site-check`, open the screenshots yourself, fix what is wrong, then show me.

### Phase 0: Understand
Read this file, `wiki/project.md`, and the `SKILL.md` files in section 4.1. Check the versions. Tell me: what you understood in 10 lines, conflicts you found, skills missing, and your opinion on `3d-lesson` and `machine`. No code. **STOP**

### Phase 1: Foundation
Project, tokens, fonts, schema, file API, visibility function, tests, check script, first codex from Appendix A. One simple page that lists all entities with their stamps. Create `CLAUDE.md` (section 19). **STOP**

### Phase 2: The wall
The board with photos, event tags, tarps, threads, focus, depth, lenses, saved positions. Use only my real data. This is the most important design moment, so show me screenshots at 3 zoom levels. **STOP**

### Phase 3: People
Cast wall, dossier, empty facts, editing, image upload, compare view. **STOP**

### Phase 4: Time
Chapter slider, Reader mode, compare "believes and truth", timeline, event page, arcs and chapters. Run the leak test. **STOP**

### Phase 5: Objects in 3D
Shared stage, weapon page with the demo lamp, tool wall, creature pages with the mannequin. Start with Classic and Rock only and show me. After my yes, make the others. **STOP**

### Phase 6: Knowledge
Clues, twists, reader questions, rules, open questions, decisions, groups, map, love stories, distant stories, notebook. **STOP**

### Phase 7: Explanations
Ask about `iso-explainer`. Make one lesson, "How a body becomes a type". After my yes, make the other ready lessons. **STOP**

### Phase 8: Work together
SYNC job, change log, live update, undo, export, Desk. Test the full loop: writer changes a fact, app updates, I edit in the app, SYNC returns it to the wiki. **STOP**

### Phase 9: Finish
Speed, accessibility, tablet, phone, empty states, error states. Then look at every screen and remove one thing that is not needed. **STOP**

**If time or usage is short,** phases 1 to 4 already make a complete, useful tool.

---

## 19. CLAUDE.md for the app folder

Create this file in phase 1:

```markdown
# Workbench: building rules

- Read BUILD.md for the full specification. Current phase: 1.
- Never invent story facts. Unknown stays "Not decided yet".
- The story folder belongs to the writer session. Write only in `codex/`, except during SYNC after my yes.
- `wiki/hints.json` is read-only.
- All visibility goes through `src/data/visibility.ts`. Never check `reveal` in a component.
- Use the tokens in BUILD.md section 3. No new colours or fonts without asking.
- Run `npm run check`, then look at the screen in a browser, before saying "done".
- Do not use generated images or paid services.
- At each STOP, show screenshots, list known problems honestly, and wait.
- Update "Current phase" when I approve.
```

`npm run check` runs types, tests and `check:codex`.

---

## 20. The app is done when

1. In 10 seconds, I can find why Her Group hates The Neighbours.
2. I can open Dario and see at once what is decided and what is missing.
3. I can move to Reader mode at chapter 1, and no secret appears anywhere.
4. I can take an object apart in 3D, select a part, and see what the group lost to build it.
5. I can follow one clue from the scene where it is hidden to its payoff.
6. I can see which open question blocks the most work.
7. After the writer session changes a fact, I see it on the wall without a restart.
8. The wall looks like it belongs to this story and to no other.

---

## Appendix A: first codex

Made from my `wiki/project.md` on 27 December 2026. Save it as `story/codex/codex.json` in phase 1. Before you save it, compare it with the current `wiki/project.md`, because I may have changed something since.

**Contents:** 11 characters, 6 groups, 15 relations, 13 events, 7 arcs, 1 chapter, 6 places, 7 creatures, 1 weapon, 39 rules, 14 questions, 2 love stories. No twists, distant stories or survival tips yet.

**How it was made**
- Nobody has a name yet, so labels are descriptions such as "The Hero".
- `null` means not decided. Do not fill it.
- `"unset"` means that the chapter where the reader learns it is not decided. It stays hidden in Reader mode.
- Two things do not come from my story file, so check them with me: arcs 1 to 7 are only empty places to fill, and the map positions are not real geography.
- The boat happens before the virus. Its two scenes are in real order, but the chapter where the reader sees them is not decided.

```json
{
"version": 1,
"characters": [
  {"id":"char_hero","label":"The Hero","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"human","tier":"lead","age":{"text":"About 32","status":"confirmed","reveal":"public"},"job":{"text":"Repairs boat engines","status":"confirmed","reveal":"public"},"look":null,"background":null,"habits":[{"text":"Hides his fear behind dry jokes. The more afraid he is, the shorter and flatter the joke. When he is truly broken, he stops joking.","status":"confirmed","reveal":"public"}],"likes":[],"dislikes":[],"favouriteFood":null,"want":{"text":"To protect the people he loves","status":"confirmed","reveal":"public"},"fear":null,"secret":{"text":"He raised the alarm about the boat, but never said that he had forgotten to finish the repair. Nobody knows.","status":"confirmed","reveal":"unset"},"falseBelief":null,"contradiction":null,"wound":{"text":"He left an engine repair to answer a call for help, then believed it was finished. The boat sailed into a storm and never came back.","status":"confirmed","reveal":"unset"},"skills":[{"text":"Engines and repairs","status":"confirmed","reveal":"public"},{"text":"Can invent weapons from salvaged parts","status":"confirmed","reveal":"public"}],"weaknesses":[{"text":"Others learn too late that he is in trouble, because he jokes","status":"confirmed","reveal":"public"},{"text":"Careless with his words, his health and himself, never with a person in his care","status":"confirmed","reveal":"public"}],"neverDoes":[{"text":"Never breaks his word, so he almost never promises anything","status":"confirmed","reveal":"public"},{"text":"Never abandons someone in his care","status":"confirmed","reveal":"public"}],"voice":{"style":{"text":"Cold, dry, few words, little visible emotion","status":"confirmed","reveal":"public"},"sampleLines":[]},"knows":[],"doesNotKnow":[{"text":"That a very small number of bitten people come back","status":"confirmed","reveal":"author"}],"change":{"start":{"text":"Cold and careless. He protects the girl out of guilt.","status":"confirmed","reveal":"public"},"turningPoint":{"text":"The story must show the moment when guilt stops being the reason. Scene not decided.","status":"open","reveal":"unset"},"end":{"text":"More than a father to her. He adores her.","status":"confirmed","reveal":"unset"},"proofChoice":null},"groups":[{"groupId":"group_neighbours","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"alive","note":{"text":"Cannot die before the final arc","status":"confirmed","reveal":"author"}}],"storyCircle":[],"weaponIds":["weapon_signature"],"lossAndGain":null},
  {"id":"char_girl","label":"The Girl","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"human","tier":"lead","age":{"text":"8 or 9 years old","status":"confirmed","reveal":"public"},"job":null,"look":null,"background":{"text":"Her father was lost with the boat before the virus. Her mother turns.","status":"confirmed","reveal":"public"},"habits":[{"text":"Writes comments on the notebook pages","status":"confirmed","reveal":"public"}],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[{"text":"Brings a funny, soft side to the group","status":"confirmed","reveal":"public"}],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[{"text":"The only person she sees turn is her mother.","status":"confirmed","reveal":"public"}],"doesNotKnow":[{"text":"That the hero's unfinished repair is linked to her father's boat","status":"confirmed","reveal":"unset"}],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[{"groupId":"group_neighbours","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"alive","note":{"text":"Cannot die before the final arc","status":"confirmed","reveal":"author"}}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_father","label":"The Girl's Father","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"human","tier":"secondary","age":null,"job":null,"look":null,"background":{"text":"Lost at sea with his boat before the virus. No body was found.","status":"confirmed","reveal":"public"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[],"states":[{"from":null,"state":"missing","note":{"text":"He may come back later. Not decided. Readers will expect it, so how, when and in what state must not be the obvious version.","status":"open","reveal":"author"}}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_mother","label":"The Girl's Mother","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"human","tier":"minor","age":null,"job":null,"look":null,"background":null,"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[],"states":[{"from":null,"state":"alive","note":null},{"from":null,"state":"turned","note":{"text":"The girl sees it","status":"confirmed","reveal":"unset"}}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_sibling","label":"The Hero's Brother or Sister","name":null,"status":"confirmed","reveal":"public","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"human","tier":"secondary","age":null,"job":null,"look":null,"background":{"text":"They no longer speak. Lives in another city. The cause of the quarrel is not decided.","status":"confirmed","reveal":"public"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[],"states":[{"from":null,"state":"unknown","note":null}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_love","label":"His True Love","name":null,"status":"confirmed","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"human","tier":"main","age":null,"job":null,"look":null,"background":{"text":"An adult. Her group has two good reasons to hate his.","status":"confirmed","reveal":"unset"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[{"groupId":"group_love","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"alive","note":null}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_friend","label":"The Friend","name":null,"status":"for-now","reveal":"public","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"human","tier":"main","age":null,"job":null,"look":null,"background":{"text":"Part of the hero's own group from the beginning","status":"for-now","reveal":"public"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":{"text":"A true friend in the first group","status":"for-now","reveal":"public"},"turningPoint":{"text":"Changes slowly through every arc","status":"for-now","reveal":"unset"},"end":{"text":"Becomes an enemy, only at the end","status":"for-now","reveal":"author"},"proofChoice":null},"groups":[{"groupId":"group_neighbours","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"alive","note":null}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_spouse_infected","label":"Old Couple: the infected one","name":null,"status":"for-now","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"human","tier":"secondary","age":null,"job":null,"look":null,"background":null,"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[{"groupId":"group_neighbours","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"bitten","note":{"text":"Hidden from the group","status":"for-now","reveal":"unset"}}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_spouse_hiding","label":"Old Couple: the one who hides it","name":null,"status":"for-now","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"human","tier":"secondary","age":null,"job":null,"look":null,"background":null,"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":{"text":"Hides that their partner is infected","status":"for-now","reveal":"unset"},"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[{"groupId":"group_neighbours","from":null,"to":null,"role":null}],"states":[{"from":null,"state":"alive","note":null}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_neighbour_hills","label":"The Neighbour from the Hills","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"human","tier":"minor","age":null,"job":null,"look":null,"background":{"text":"Went missing in the hills, then comes home at the end of chapter 1","status":"confirmed","reveal":"public"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[],"states":[{"from":null,"state":"missing","note":null},{"from":null,"state":"unknown","note":{"text":"Comes home in chapter 1. What he is now is not shown yet.","status":"confirmed","reveal":"unset"}}],"storyCircle":[],"weaponIds":[],"lossAndGain":null},
  {"id":"char_dog","label":"The Old Dog","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"kind":"animal","tier":"minor","age":null,"job":null,"look":null,"background":{"text":"The neighbour's loving old dog. It blocks the door when he comes home.","status":"confirmed","reveal":"public"},"habits":[],"likes":[],"dislikes":[],"favouriteFood":null,"want":null,"fear":null,"secret":null,"falseBelief":null,"contradiction":null,"wound":null,"skills":[],"weaknesses":[],"neverDoes":[],"voice":{"style":null,"sampleLines":[]},"knows":[],"doesNotKnow":[],"change":{"start":null,"turningPoint":null,"end":null,"proofChoice":null},"groups":[],"states":[{"from":null,"state":"alive","note":null}],"storyCircle":[],"weaponIds":[],"lossAndGain":null}
],
"groups": [
  {"id":"group_neighbours","label":"The Neighbours","name":null,"status":"confirmed","reveal":"public","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"survivors","belief":null,"goal":null,"rule":null,"weaponStyle":null,"danger":null,"placeId":"place_neighbourhood","leaderId":null,"facts":[{"text":"Neighbours who did not choose each other","status":"confirmed","reveal":"public"},{"text":"They know each other's debts, quarrels and bad habits, and who each walker used to be","status":"confirmed","reveal":"public"},{"text":"One night they refused to let the other group in, out of fear. Some of those people died outside.","status":"confirmed","reveal":"unset"}]},
  {"id":"group_love","label":"Her Group","name":null,"status":"confirmed","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"survivors","belief":null,"goal":null,"rule":null,"weaponStyle":null,"danger":null,"placeId":null,"leaderId":null,"facts":[{"text":"A horde following the hero's group reached their shelter","status":"confirmed","reveal":"unset"},{"text":"The hero's group refused to let them in one night. Some of them died outside.","status":"confirmed","reveal":"unset"}]},
  {"id":"group_bait","label":"The Bait Group","name":null,"status":"for-now","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"enemy","belief":null,"goal":null,"rule":{"text":"Uses any living person as bait","status":"for-now","reveal":"unset"},"weaponStyle":null,"danger":{"text":"First human enemy","status":"for-now","reveal":"author"},"placeId":null,"leaderId":null,"facts":[]},
  {"id":"group_fair","label":"The Fair Community","name":null,"status":"for-now","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"kind":"community","belief":{"text":"Safe and fair","status":"for-now","reveal":"unset"},"goal":null,"rule":{"text":"Sends away anyone it suspects of being bitten or of attracting hordes","status":"for-now","reveal":"unset"},"weaponStyle":null,"danger":{"text":"Second human enemy","status":"for-now","reveal":"author"},"placeId":null,"leaderId":null,"facts":[]},
  {"id":"group_infectors","label":"The Ones Who Infect on Purpose","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"kind":"enemy","belief":null,"goal":{"text":"Infect people on purpose to create survivors","status":"confirmed","reveal":"author"},"rule":null,"weaponStyle":null,"danger":{"text":"They almost always fail, because they misunderstand the hidden cause","status":"confirmed","reveal":"author"},"placeId":null,"leaderId":null,"facts":[]},
  {"id":"group_hidden","label":"The Hidden People","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"kind":"hidden","belief":null,"goal":{"text":"Who they are and what they want is not decided","status":"open","reveal":"author"},"rule":null,"weaponStyle":null,"danger":null,"placeId":null,"leaderId":null,"facts":[{"text":"Fewer than ten, each one unforgettable","status":"confirmed","reveal":"author"},{"text":"They survived the infection. It took one thing from them forever and gave them another.","status":"confirmed","reveal":"author"},{"text":"They influence the closest few zombies, and the movement spreads through the horde","status":"confirmed","reveal":"author"},{"text":"When they are discovered, the reader should feel anger first, then fear","status":"confirmed","reveal":"author"}]}
],
"relations": [
  {"id":"rel_001","from":"char_hero","to":"char_girl","type":"protects","text":{"text":"Starts as guilt. He becomes more than a father to her.","status":"confirmed","reveal":"public"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_002","from":"char_hero","to":"char_father","type":"causes-loss","text":{"text":"His unfinished repair: the father's boat never came back","status":"confirmed","reveal":"unset"},"mutual":false,"eventId":"event_boat","fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_003","from":"char_hero","to":"char_girl","type":"hides-from","text":{"text":"She does not know about the repair","status":"confirmed","reveal":"unset"},"mutual":false,"eventId":"event_silence","fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_004","from":"char_father","to":"char_girl","type":"family","text":{"text":"Her father","status":"confirmed","reveal":"public"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_005","from":"char_mother","to":"char_girl","type":"family","text":{"text":"Her mother","status":"confirmed","reveal":"public"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_006","from":"char_mother","to":"char_father","type":"family","text":{"text":"The girl's parents","status":"confirmed","reveal":"public"},"mutual":true,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_007","from":"char_hero","to":"char_sibling","type":"family","text":{"text":"Brother or sister. They no longer speak. Cause not decided.","status":"confirmed","reveal":"public"},"mutual":true,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_008","from":"char_hero","to":"char_love","type":"love","text":{"text":"He finds true love later in the series","status":"confirmed","reveal":"unset"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_009","from":"group_love","to":"group_neighbours","type":"hates","text":{"text":"A horde following the neighbours reached their shelter, and the neighbours refused to let them in","status":"confirmed","reveal":"unset"},"mutual":false,"eventId":"event_refusal","fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_010","from":"char_friend","to":"char_hero","type":"friend","text":{"text":"There from the beginning","status":"for-now","reveal":"public"},"mutual":true,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_011","from":"char_friend","to":"char_hero","type":"betrays","text":{"text":"Becomes an enemy at the end","status":"for-now","reveal":"author"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_012","from":"char_spouse_infected","to":"char_spouse_hiding","type":"love","text":{"text":"Old married couple","status":"for-now","reveal":"unset"},"mutual":true,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_013","from":"char_spouse_hiding","to":"group_neighbours","type":"hides-from","text":{"text":"Hides the infection from the group","status":"for-now","reveal":"unset"},"mutual":false,"eventId":null,"fromChapter":null,"toChapter":null,"source":"Round 4: PEOPLE","sample":false},
  {"id":"rel_014","from":"char_dog","to":"char_neighbour_hills","type":"distrusts","text":{"text":"Loves him, but blocks the door when he comes home","status":"confirmed","reveal":"public"},"mutual":false,"eventId":"event_dog","fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false},
  {"id":"rel_015","from":"char_hero","to":"char_dog","type":"unknown","text":{"text":"Holds the dog back as a simple favour, so the neighbour can go inside","status":"confirmed","reveal":"public"},"mutual":false,"eventId":"event_dog","fromChapter":null,"toChapter":null,"source":"Round 3: PROTAGONIST","sample":false}
],
"events": [
  {"id":"event_call","label":"The call for help","name":null,"status":"confirmed","reveal":"unset","source":"Round 3: PROTAGONIST","images":[],"sample":false,"order":10,"dateText":null,"arcId":null,"chapters":[],"placeId":"place_port","storyLineId":null,"people":[{"characterId":"char_hero","role":"acts","want":null}],"action":{"text":"While repairing the engine of the girl's father's boat, the hero is interrupted by a call for help and goes to help. Later he believes the repair was finished.","status":"confirmed","reveal":"unset"},"causeIds":[],"resultIds":["event_boat"],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_boat","label":"The boat never comes back","name":null,"status":"confirmed","reveal":"unset","source":"Round 3: PROTAGONIST","images":[],"sample":false,"order":20,"dateText":null,"arcId":null,"chapters":[],"placeId":"place_sea","storyLineId":null,"people":[{"characterId":"char_hero","role":"acts","want":null},{"characterId":"char_father","role":"target","want":null},{"characterId":"char_girl","role":"affected","want":null},{"characterId":"char_mother","role":"affected","want":null}],"action":{"text":"The boat has already left when he remembers. He tries phone and radio, too late: it is in the storm, with no signal.","status":"confirmed","reveal":"unset"},"causeIds":["event_call"],"resultIds":["event_silence"],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_silence","label":"He stays silent","name":null,"status":"confirmed","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"order":30,"dateText":null,"arcId":null,"chapters":[],"placeId":"place_port","storyLineId":null,"people":[{"characterId":"char_hero","role":"acts","want":null},{"characterId":"char_girl","role":"affected","want":null}],"action":{"text":"He raised the alarm, but never says that he forgot to finish the repair.","status":"confirmed","reveal":"unset"},"causeIds":["event_boat"],"resultIds":[],"readerLearns":{"text":"The reader learns about the boat early, long before the girl","status":"for-now","reveal":"unset"},"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_signs","label":"Odd signs explained away","name":null,"status":"for-now","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"order":40,"dateText":null,"arcId":null,"chapters":[],"placeId":"place_neighbourhood","storyLineId":null,"people":[],"action":{"text":"Strange local signs are explained away while distant news grows, then everything collapses suddenly. This reading may be corrected.","status":"confirmed","reveal":"public"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_birds","label":"The birds on one roof","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"order":50,"dateText":null,"arcId":null,"chapters":[1],"placeId":"place_neighbourhood","storyLineId":null,"people":[],"action":{"text":"The neighbourhood birds gather silently on one roof, all facing the same window.","status":"confirmed","reveal":"public"},"causeIds":[],"resultIds":["event_dog"],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_dog","label":"The dog blocks the door","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"order":60,"dateText":null,"arcId":null,"chapters":[1],"placeId":"place_neighbourhood","storyLineId":null,"people":[{"characterId":"char_dog","role":"acts","want":null},{"characterId":"char_hero","role":"acts","want":null},{"characterId":"char_neighbour_hills","role":"target","want":null}],"action":{"text":"The missing neighbour comes home. His old dog blocks the door. The hero holds the dog back with a dry joke, so the neighbour can go inside.","status":"confirmed","reveal":"public"},"causeIds":["event_birds"],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_mother","label":"The mother turns","name":null,"status":"confirmed","reveal":"unset","source":"Round 3: PROTAGONIST","images":[],"sample":false,"order":70,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[{"characterId":"char_mother","role":"acts","want":null},{"characterId":"char_girl","role":"witness","want":null},{"characterId":"char_hero","role":"acts","want":null}],"action":{"text":"The girl's mother turns. The girl sees it. The hero saves her.","status":"confirmed","reveal":"unset"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_strange_zombie","label":"The zombie that walks away","name":null,"status":"confirmed","reveal":"unset","source":"SECRET: the hidden people","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[],"action":{"text":"A zombie stops in front of someone, does not attack and walks away. The survivors find a logical but false explanation.","status":"confirmed","reveal":"unset"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":{"text":"The survivors' logical but false explanation. Text not decided.","status":"open","reveal":"unset"},"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_horde_shelter","label":"The horde reaches her shelter","name":null,"status":"confirmed","reveal":"unset","source":"Contradictions solved","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[{"characterId":"char_love","role":"affected","want":null}],"action":{"text":"A horde following the hero's group reaches the shelter of his true love's group.","status":"confirmed","reveal":"unset"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_refusal","label":"The closed door","name":null,"status":"confirmed","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[{"characterId":"char_love","role":"affected","want":null},{"characterId":"char_hero","role":"witness","want":null}],"action":{"text":"One night the hero's group refuses to let her people in, out of fear. Some of them die outside.","status":"confirmed","reveal":"unset"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_signature_lost","label":"He loses his weapon","name":null,"status":"for-now","reveal":"author","source":"Weapons","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[{"characterId":"char_hero","role":"affected","want":null}],"action":{"text":"The hero loses his signature weapon at an important moment.","status":"for-now","reveal":"author"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_discovery","label":"Some people come back","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[],"action":{"text":"The survivors discover that a very small number of bitten people come back.","status":"confirmed","reveal":"author"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}},
  {"id":"event_friend_enemy","label":"The friend becomes the enemy","name":null,"status":"for-now","reveal":"author","source":"Round 4: PEOPLE","images":[],"sample":false,"order":null,"dateText":null,"arcId":null,"chapters":[],"placeId":null,"storyLineId":null,"people":[{"characterId":"char_friend","role":"acts","want":null},{"characterId":"char_hero","role":"target","want":null}],"action":{"text":"After changing slowly through every arc, the friend becomes an enemy at the end.","status":"for-now","reveal":"author"},"causeIds":[],"resultIds":[],"readerLearns":null,"readerBelieves":null,"clueIds":[],"structure":{"classic":null,"tryFail":null}}
],
"arcs": [
  {"id":"arc_1","label":"Arc 1","name":null,"status":"for-now","reveal":"public","source":"Structure of the saga","images":[],"sample":false,"number":1,"question":{"text":"How do we stay alive?","status":"confirmed","reveal":"public"},"centre":{"text":"Only survival: finding shelter, a home, warmth, away from the zombies","status":"confirmed","reveal":"public"},"creatureId":"creature_classic","enemyGroupId":null,"darkness":{"text":"Physical","status":"confirmed","reveal":"public"},"chapterFrom":1,"chapterTo":null},
  {"id":"arc_2","label":"Arc 2","name":null,"status":"for-now","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":2,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null},
  {"id":"arc_3","label":"Arc 3","name":null,"status":"for-now","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":3,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null},
  {"id":"arc_4","label":"Arc 4","name":null,"status":"for-now","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":4,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null},
  {"id":"arc_5","label":"Arc 5","name":null,"status":"for-now","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":5,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null},
  {"id":"arc_6","label":"Arc 6","name":null,"status":"for-now","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":6,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null},
  {"id":"arc_7","label":"Arc 7","name":null,"status":"open","reveal":"unset","source":"Structure of the saga","images":[],"sample":false,"number":7,"question":null,"centre":null,"creatureId":null,"enemyGroupId":null,"darkness":null,"chapterFrom":null,"chapterTo":null}
],
"chapters": [
  {"id":"chapter_001","label":"Chapter 1","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"number":1,"arcId":"arc_1","goal":null,"obstacle":null,"change":null,"readerFeels":null,"hook":{"text":"The birds, the dog at the door, and the hero holding it back","status":"confirmed","reveal":"public"},"tension":null,"state":"idea"}
],
"places": [
  {"id":"place_city","label":"The Port City","name":null,"status":"open","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"city","facts":[{"text":"A Mediterranean port city, present day. Several languages, crowded old streets. Exact city not chosen.","status":"confirmed","reveal":"public"}],"x":50,"y":50},
  {"id":"place_neighbourhood","label":"The Neighbourhood","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"home","facts":[{"text":"Normal life is discovered through one neighbourhood and its habits","status":"confirmed","reveal":"public"}],"x":46,"y":44},
  {"id":"place_port","label":"The Port","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"sea","facts":[{"text":"Fuel and toxic products are stored here. This is where the chemical type comes from.","status":"confirmed","reveal":"public"}],"x":62,"y":60},
  {"id":"place_sea","label":"The Sea","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"sea","facts":[{"text":"Within reach of the city","status":"confirmed","reveal":"public"}],"x":80,"y":70},
  {"id":"place_mountains","label":"The Mountains and Hills","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"nature","facts":[{"text":"Within reach of the city","status":"confirmed","reveal":"public"}],"x":25,"y":20},
  {"id":"place_dry","label":"The Dry Land","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"kind":"nature","facts":[{"text":"Within reach of the city","status":"confirmed","reveal":"public"}],"x":20,"y":75}
],
"creatures": [
  {"id":"creature_classic","label":"Classic","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"The infection keeps repairing the body, but badly","status":"confirmed","reveal":"public"},"strength":{"text":"Moves in slow hordes that always follow the survivors","status":"confirmed","reveal":"public"},"weakPoint":null,"warningSign":null,"changesDailyLife":{"text":"A home can last weeks or months, never forever","status":"confirmed","reveal":"public"},"badWeapon":null,"goodWeapon":null,"firstArcId":"arc_1","model":"classic"},
  {"id":"creature_rock","label":"Rock","name":null,"status":"confirmed","reveal":"unset","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"Its wounds healed into bone","status":"to-check","reveal":"unset"},"strength":{"text":"Breaks a machete","status":"confirmed","reveal":"unset"},"weakPoint":{"text":"Stiff joints, falls easily","status":"confirmed","reveal":"unset"},"warningSign":null,"changesDailyLife":null,"badWeapon":{"text":"A machete","status":"confirmed","reveal":"unset"},"goodWeapon":null,"firstArcId":null,"model":"rock"},
  {"id":"creature_chemical","label":"Chemical","name":null,"status":"confirmed","reveal":"unset","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"Soaked in fuel or toxic products from the port","status":"confirmed","reveal":"unset"},"strength":null,"weakPoint":{"text":"Its smell gives it away","status":"confirmed","reveal":"unset"},"warningSign":{"text":"The smell","status":"confirmed","reveal":"unset"},"changesDailyLife":null,"badWeapon":{"text":"An electric weapon can set everything on fire","status":"confirmed","reveal":"unset"},"goodWeapon":null,"firstArcId":null,"model":"chemical"},
  {"id":"creature_fast","label":"Fast","name":null,"status":"confirmed","reveal":"unset","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"Ran after prey for weeks, for example along a highway, until only tendon and lean muscle were left","status":"confirmed","reveal":"unset"},"strength":{"text":"Very fast","status":"confirmed","reveal":"unset"},"weakPoint":{"text":"Light and fragile","status":"confirmed","reveal":"unset"},"warningSign":null,"changesDailyLife":null,"badWeapon":null,"goodWeapon":null,"firstArcId":null,"model":"fast"},
  {"id":"creature_crowd","label":"Colossal: the Crowd","name":null,"status":"confirmed","reveal":"author","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"A crowd crushed together whose wounds healed into one body. Appears only once.","status":"confirmed","reveal":"author"},"strength":null,"weakPoint":null,"warningSign":null,"changesDailyLife":null,"badWeapon":null,"goodWeapon":null,"firstArcId":null,"model":"colossal-crowd"},
  {"id":"creature_whale","label":"Colossal: the Whale","name":null,"status":"confirmed","reveal":"author","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"A turned whale or another huge animal. Appears only once, in a different arc.","status":"confirmed","reveal":"author"},"strength":null,"weakPoint":null,"warningSign":null,"changesDailyLife":null,"badWeapon":null,"goodWeapon":null,"firstArcId":null,"model":"colossal-whale"},
  {"id":"creature_animals","label":"Turned Animals","name":null,"status":"confirmed","reveal":"unset","source":"Zombie types and turned animals","images":[],"sample":false,"how":{"text":"Only medium and large mammals can turn: dogs, boars, horses, whales","status":"confirmed","reveal":"public"},"strength":null,"weakPoint":null,"warningSign":null,"changesDailyLife":{"text":"Meat from mammals becomes dangerous. Fish and birds remain food.","status":"confirmed","reveal":"public"},"badWeapon":null,"goodWeapon":null,"firstArcId":null,"model":"animal"}
],
"weapons": [
  {"id":"weapon_signature","label":"The Hero's Signature Weapon","name":null,"status":"for-now","reveal":"public","source":"Weapons","images":[],"sample":false,"ownerId":"char_hero","inventorId":"char_hero","groupId":"group_neighbours","problem":null,"principle":null,"weakness":null,"dayItFails":{"text":"He loses it at an important moment","status":"for-now","reveal":"author"},"usefulOutsideFights":{"text":"It must also be useful outside fights. How is not decided.","status":"confirmed","reveal":"public"},"history":[{"text":"He improves it over time","status":"for-now","reveal":"public"}],"parts":[],"matchups":[],"model":null}
],
"twists": [],
"rules": [
  {"id":"rule_001","label":"It starts completely normal: daily life, real people, small ","name":null,"status":"confirmed","reveal":"public","source":"MY VISION","images":[],"sample":false,"area":"story","rule":{"text":"It starts completely normal: daily life, real people, small problems. Then the virus arrives.","status":"confirmed","reveal":"public"}},
  {"id":"rule_002","label":"Everyone is in danger","name":null,"status":"confirmed","reveal":"public","source":"MY VISION","images":[],"sample":false,"area":"story","rule":{"text":"Everyone is in danger. Humans against walkers, and humans against humans.","status":"confirmed","reveal":"public"}},
  {"id":"rule_003","label":"Every question the reader asks has a planned answer","name":null,"status":"confirmed","reveal":"public","source":"MY VISION","images":[],"sample":false,"area":"story","rule":{"text":"Every question the reader asks has a planned answer.","status":"confirmed","reveal":"public"}},
  {"id":"rule_004","label":"Everything a character does has a reason and a solid base bu","name":null,"status":"confirmed","reveal":"public","source":"MY VISION","images":[],"sample":false,"area":"story","rule":{"text":"Everything a character does has a reason and a solid base built earlier.","status":"confirmed","reveal":"public"}},
  {"id":"rule_005","label":"Main question: what do we owe to someone who is no longer th","name":null,"status":"confirmed","reveal":"public","source":"Round 1: HEART","images":[],"sample":false,"area":"story","rule":{"text":"Main question: what do we owe to someone who is no longer the person we loved?","status":"confirmed","reveal":"public"}},
  {"id":"rule_006","label":"Final feeling: costly peace mixed with guilty understanding","name":null,"status":"confirmed","reveal":"author","source":"Round 1: HEART","images":[],"sample":false,"area":"story","rule":{"text":"Final feeling: costly peace mixed with guilty understanding.","status":"confirmed","reveal":"author"}},
  {"id":"rule_007","label":"Leading darkness shifts: physical, then moral, then intimate","name":null,"status":"confirmed","reveal":"author","source":"Round 2: WORLD","images":[],"sample":false,"area":"story","rule":{"text":"Leading darkness shifts: physical, then moral, then intimate.","status":"confirmed","reveal":"author"}},
  {"id":"rule_008","label":"Relief comes from humour, rebuilding and rituals","name":null,"status":"confirmed","reveal":"public","source":"Round 1: HEART","images":[],"sample":false,"area":"story","rule":{"text":"Relief comes from humour, rebuilding and rituals.","status":"confirmed","reveal":"public"}},
  {"id":"rule_009","label":"99","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"area":"infection","rule":{"text":"99.9% of bitten people turn. About 0.1% come back: they lose one thing forever and gain another.","status":"confirmed","reveal":"author"}},
  {"id":"rule_010","label":"At the beginning, everyone believes that all bitten people t","name":null,"status":"confirmed","reveal":"public","source":"SECRET: the hidden people","images":[],"sample":false,"area":"infection","rule":{"text":"At the beginning, everyone believes that all bitten people turn.","status":"confirmed","reveal":"public"}},
  {"id":"rule_011","label":"The origin of the virus is explained with a few simple facts","name":null,"status":"confirmed","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"area":"infection","rule":{"text":"The origin of the virus is explained with a few simple facts that make it believable.","status":"confirmed","reveal":"public"}},
  {"id":"rule_012","label":"Proposed cause of survival: extreme cold, a stopped heart, t","name":null,"status":"proposed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"area":"infection","rule":{"text":"Proposed cause of survival: extreme cold, a stopped heart, then a restart with a massive dose of adrenaline.","status":"proposed","reveal":"author"}},
  {"id":"rule_013","label":"The body becomes what it goes through","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"area":"zombies","rule":{"text":"The body becomes what it goes through. The infection keeps repairing the body, but badly. No supernatural powers.","status":"confirmed","reveal":"public"}},
  {"id":"rule_014","label":"A wound that does not kill makes a zombie harder in that pla","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"area":"zombies","rule":{"text":"A wound that does not kill makes a zombie harder in that place. A bad fighter creates a worse enemy.","status":"confirmed","reveal":"public"}},
  {"id":"rule_015","label":"Only classic zombies in the first arc","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"area":"zombies","rule":{"text":"Only classic zombies in the first arc. Then one new type per arc, four or five in the whole saga.","status":"confirmed","reveal":"public"}},
  {"id":"rule_016","label":"Each type changes how people live, not only how they fight","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"area":"zombies","rule":{"text":"Each type changes how people live, not only how they fight.","status":"confirmed","reveal":"public"}},
  {"id":"rule_017","label":"Walker speed, senses and exact infection rules are not decid","name":null,"status":"open","reveal":"public","source":"Round 2: WORLD","images":[],"sample":false,"area":"zombies","rule":{"text":"Walker speed, senses and exact infection rules are not decided.","status":"open","reveal":"public"}},
  {"id":"rule_018","label":"Hordes always follow, but they are slow","name":null,"status":"confirmed","reveal":"public","source":"Contradictions solved","images":[],"sample":false,"area":"hordes","rule":{"text":"Hordes always follow, but they are slow. A home can last weeks or months, never forever.","status":"confirmed","reveal":"public"}},
  {"id":"rule_019","label":"Only medium and large mammals can turn","name":null,"status":"confirmed","reveal":"public","source":"Zombie types and turned animals","images":[],"sample":false,"area":"animals","rule":{"text":"Only medium and large mammals can turn. Birds, fish and very small animals cannot.","status":"confirmed","reveal":"public"}},
  {"id":"rule_020","label":"Every weapon can be a plus or a minus, depending on the zomb","name":null,"status":"confirmed","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Every weapon can be a plus or a minus, depending on the zombie type.","status":"confirmed","reveal":"public"}},
  {"id":"rule_021","label":"Five rules: a problem, salvaged parts, one simple principle,","name":null,"status":"confirmed","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Five rules: a problem, salvaged parts, one simple principle, a weakness, a day it fails.","status":"confirmed","reveal":"public"}},
  {"id":"rule_022","label":"Every part has another use","name":null,"status":"confirmed","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Every part has another use. Each invention is a group decision.","status":"confirmed","reveal":"public"}},
  {"id":"rule_023","label":"Weapons buy time","name":null,"status":"confirmed","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Weapons buy time. They open a path or save one person, but never solve everything.","status":"confirmed","reveal":"public"}},
  {"id":"rule_024","label":"Guns are very rare, with few bullets, and their noise attrac","name":null,"status":"for-now","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Guns are very rare, with few bullets, and their noise attracts hordes.","status":"for-now","reveal":"public"}},
  {"id":"rule_025","label":"Each human enemy group has its own style of weapons","name":null,"status":"confirmed","reveal":"public","source":"Weapons","images":[],"sample":false,"area":"weapons","rule":{"text":"Each human enemy group has its own style of weapons.","status":"confirmed","reveal":"public"}},
  {"id":"rule_026","label":"No fantasy","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"area":"hidden-people","rule":{"text":"No fantasy. The power must feel realistic and never pull the story away from survival.","status":"confirmed","reveal":"author"}},
  {"id":"rule_027","label":"The power is between influence and real orders","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"area":"hidden-people","rule":{"text":"The power is between influence and real orders. It can fail, and it must stay limited.","status":"confirmed","reveal":"author"}},
  {"id":"rule_028","label":"Zombies smell them as almost one of their own","name":null,"status":"confirmed","reveal":"author","source":"SECRET: the hidden people","images":[],"sample":false,"area":"hidden-people","rule":{"text":"Zombies smell them as almost one of their own.","status":"confirmed","reveal":"author"}},
  {"id":"rule_029","label":"He never breaks his word and never abandons someone in his c","name":null,"status":"confirmed","reveal":"public","source":"Round 3: PROTAGONIST","images":[],"sample":false,"area":"characters","rule":{"text":"He never breaks his word and never abandons someone in his care.","status":"confirmed","reveal":"public"}},
  {"id":"rule_030","label":"Each love story has its own nature, obstacle and consequence","name":null,"status":"confirmed","reveal":"public","source":"MY VISION","images":[],"sample":false,"area":"love","rule":{"text":"Each love story has its own nature, obstacle and consequence for the plot. People of similar age.","status":"confirmed","reveal":"public"}},
  {"id":"rule_031","label":"Anyone can die except the hero and the girl until the final ","name":null,"status":"confirmed","reveal":"author","source":"Round 4: PEOPLE","images":[],"sample":false,"area":"death","rule":{"text":"Anyone can die except the hero and the girl until the final arc.","status":"confirmed","reveal":"author"}},
  {"id":"rule_032","label":"Every death changes a survivor's choices","name":null,"status":"confirmed","reveal":"public","source":"Round 4: PEOPLE","images":[],"sample":false,"area":"death","rule":{"text":"Every death changes a survivor's choices. Some important characters leave alive.","status":"confirmed","reveal":"public"}},
  {"id":"rule_033","label":"About 100 chapters in 6 or 7 arcs","name":null,"status":"for-now","reveal":"public","source":"Round 6: FORMAT","images":[],"sample":false,"area":"format","rule":{"text":"About 100 chapters in 6 or 7 arcs. May be too short: decide again when the events are built.","status":"for-now","reveal":"public"}},
  {"id":"rule_034","label":"Simple, natural English","name":null,"status":"confirmed","reveal":"public","source":"Round 6: FORMAT","images":[],"sample":false,"area":"format","rule":{"text":"Simple, natural English. Age 16 and over.","status":"confirmed","reveal":"public"}},
  {"id":"rule_035","label":"Notebook pages between chapters keep real survival tips clea","name":null,"status":"confirmed","reveal":"public","source":"Contradictions solved","images":[],"sample":false,"area":"format","rule":{"text":"Notebook pages between chapters keep real survival tips clearly separate from invented rules.","status":"confirmed","reveal":"public"}},
  {"id":"rule_036","label":"No sexual violence shown","name":null,"status":"confirmed","reveal":"public","source":"Round 6: FORMAT","images":[],"sample":false,"area":"limits","rule":{"text":"No sexual violence shown. No detailed violence against children. Nothing sexual involving anyone under 18.","status":"confirmed","reveal":"public"}},
  {"id":"rule_037","label":"One fixed desire never changes, from beginning to end","name":null,"status":"open","reveal":"public","source":"Structure of the saga","images":[],"sample":false,"area":"structure","rule":{"text":"One fixed desire never changes, from beginning to end. It is not decided yet.","status":"open","reveal":"public"}},
  {"id":"rule_038","label":"The centre changes: humans against zombies, humans against h","name":null,"status":"confirmed","reveal":"author","source":"Structure of the saga","images":[],"sample":false,"area":"structure","rule":{"text":"The centre changes: humans against zombies, humans against humans, humans against the truth.","status":"confirmed","reveal":"author"}},
  {"id":"rule_039","label":"About two thirds of the chapters stay with the hero's group","name":null,"status":"confirmed","reveal":"public","source":"Structure of the saga","images":[],"sample":false,"area":"structure","rule":{"text":"About two thirds of the chapters stay with the hero's group. Never more than two distant stories at the same time.","status":"confirmed","reveal":"public"}}
],
"questions": [
  {"id":"question_001","label":"What is the one fixed desire of the saga?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"What is the one fixed desire of the saga?","status":"open","reveal":"author"},"options":[{"text":"Example only: the hero promises the girl, \"I'll find you a home where you can sleep with the door open.\"","status":"proposed","reveal":"author"}],"blocks":["CONCEPT","TRUTH","PLOT TWIST"],"answer":null},
  {"id":"question_002","label":"Who is responsible for the virus?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"Who is responsible for the virus?","status":"open","reveal":"author"},"options":[],"blocks":["TRUTH"],"answer":null},
  {"id":"question_003","label":"Why do some people survive the bite?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"Why do some people survive the bite?","status":"open","reveal":"author"},"options":[{"text":"Extreme cold, a stopped heart, then a restart with adrenaline","status":"proposed","reveal":"author"}],"blocks":["TRUTH"],"answer":null},
  {"id":"question_004","label":"Who are the hidden people, and what do they want?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"Who are the hidden people, and what do they want?","status":"open","reveal":"author"},"options":[],"blocks":["TRUTH","CHARACTER"],"answer":null},
  {"id":"question_005","label":"Which exact city?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"Which exact city?","status":"open","reveal":"author"},"options":[],"blocks":["WORLD"],"answer":null},
  {"id":"question_006","label":"Does the girl's father return? How, when and in what state?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"Does the girl's father return? How, when and in what state?","status":"open","reveal":"author"},"options":[],"blocks":["PLOT TWIST"],"answer":null},
  {"id":"question_007","label":"What caused the quarrel between the hero and his brother or ","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"What caused the quarrel between the hero and his brother or sister?","status":"open","reveal":"author"},"options":[],"blocks":["CHARACTER"],"answer":null},
  {"id":"question_008","label":"What are the other love stories?","name":null,"status":"open","reveal":"author","source":"Left open on purpose","images":[],"sample":false,"kind":"author","question":{"text":"What are the other love stories?","status":"open","reveal":"author"},"options":[],"blocks":["CHARACTER","EVENTS"],"answer":null},
  {"id":"question_009","label":"Walker speed, senses and infection rules","name":null,"status":"open","reveal":"author","source":"Round 2: WORLD","images":[],"sample":false,"kind":"author","question":{"text":"Walker speed, senses and infection rules","status":"open","reveal":"author"},"options":[],"blocks":["WORLD"],"answer":null},
  {"id":"question_010","label":"What did the characters do many times, believing it was righ","name":null,"status":"open","reveal":"author","source":"Round 5: MYSTERY","images":[],"sample":false,"kind":"author","question":{"text":"What did the characters do many times, believing it was right, that meant something else?","status":"open","reveal":"author"},"options":[],"blocks":["PLOT TWIST"],"answer":null},
  {"id":"question_011","label":"Is 100 chapters enough for the distant stories?","name":null,"status":"open","reveal":"author","source":"Structure of the saga","images":[],"sample":false,"kind":"author","question":{"text":"Is 100 chapters enough for the distant stories?","status":"open","reveal":"author"},"options":[],"blocks":["EVENTS"],"answer":null},
  {"id":"question_012","label":"Why didn't that zombie attack?","name":null,"status":"open","reveal":"unset","source":"Round 5: MYSTERY","images":[],"sample":false,"kind":"reader","question":{"text":"Why didn't that zombie attack?","status":"open","reveal":"unset"},"options":[],"blocks":[],"answer":null},
  {"id":"question_013","label":"Is someone watching them?","name":null,"status":"open","reveal":"unset","source":"Round 5: MYSTERY","images":[],"sample":false,"kind":"reader","question":{"text":"Is someone watching them?","status":"open","reveal":"unset"},"options":[],"blocks":[],"answer":null},
  {"id":"question_014","label":"Is a bitten person really lost?","name":null,"status":"open","reveal":"unset","source":"Round 5: MYSTERY","images":[],"sample":false,"kind":"reader","question":{"text":"Is a bitten person really lost?","status":"open","reveal":"unset"},"options":[],"blocks":[],"answer":null}
],
"loveStories": [
  {"id":"love_hero","label":"The Hero's True Love","name":null,"status":"confirmed","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"people":["char_hero","char_love"],"nature":{"text":"Found late in the series, between adults","status":"confirmed","reveal":"unset"},"obstacle":{"text":"Her group has two good reasons to hate his","status":"confirmed","reveal":"unset"},"consequence":null},
  {"id":"love_old_couple","label":"The Old Married Couple","name":null,"status":"for-now","reveal":"unset","source":"Round 4: PEOPLE","images":[],"sample":false,"people":["char_spouse_infected","char_spouse_hiding"],"nature":{"text":"A long marriage","status":"for-now","reveal":"unset"},"obstacle":{"text":"One is infected, the other hides it","status":"for-now","reveal":"unset"},"consequence":null}
],
"storyLines": [],
"tips": []
}
```
