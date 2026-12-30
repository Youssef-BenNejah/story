# Weapon orchestrator

How to combine the installed skills so every story weapon gets a card, a blueprint, a 3D model, a usage sheet and a place in the plot. **Principle: one skill leads at a time.** Load a skill when its step starts. Using a skill fully means finishing its checks, not loading everything at once.

## 1. Authority
When two sources disagree, the higher one wins.

1. The user's latest message
2. `project.md` (canon). Ask before changing it.
3. `card.md` of the weapon: parts, materials, weakest link, look
4. The skill leading the current step
5. Any other skill's general advice

If a skill is missing, say so, use the fallback in section 8, and continue.

## 2. Who leads
| Need | Leader | Support |
|---|---|---|
| Parts, materials, stats, wear, survival facts | `zombie-survival-forge` | none |
| Spoilage, carry weight, base building, tech tiers | `survival-crafting` | `zombie-survival-forge` |
| Owner, history, clues, chapters, continuity | `story-skills` | none |
| One weapon as a 3D object | `prop-forge` | `hard-surface`, `materials` |
| Ruined place, light, camera, posed scene | `blender-skills` | `prop-forge` model |
| Finished manga page | `manga-forge` | card and renders |

Do not run `prop-forge` and `blender-skills` modelling on the same object. `prop-forge` builds the weapon; `blender-skills` builds the world around it.

## 3. Files for each weapon
```
weapons/<id>/
  card.md            parts, stats, fixed visual description (source of truth)
  engine.json        engine output and seed, so results can be replayed
  brief.md           prop-forge brief
  build_<id>.py      prop-forge build script
  model/<id>.glb     plus textures
  renders/           front, side, top, three-quarter, detail, states, exploded
  blueprint.svg      labelled drawing
  usage.md           usage sheet
  qa.md              checks and open problems
worldbuilding/artifacts/<id>.md   story record, links to weapons/<id>/card.md
```

`<id>` is lowercase with hyphens and identical everywhere. Never rename one file alone.

## 4. Pipeline
Each step has a gate. Do not start the next step until the gate passes. Show the user the result at gates marked **STOP**.

### Step 1: Need (`zombie-survival-forge`)
Read `project.md`. State the problem, the maker, the place, the scarcity and what must go wrong.
**Gate:** the weapon solves one problem and creates another.

### Step 2: Forge (`zombie-survival-forge`)
Set `FORGE=~/.claude/skills/zombie-survival-forge/engine/forge.mjs`.

```bash
node $FORGE scavenge <place> --hours 3 --seed <n>
node $FORGE craftable --have <materials> --skill <0-10> --workshop <0-3>
node $FORGE design <type> --parts <slot=material,...> --skill <n>
node $FORGE wear   <type> --parts <...> --hits 60 --salt <0-1>
node $FORGE card   <type> --parts <...> --name "<name>" --owner "<owner>"
```

Offer 2 or 3 builds with different trade-offs. After the choice, write `card.md` and `engine.json`. Add one unique mark a reader can recognise at thumbnail size.
**Gate, STOP:** the user approves the card. From here the fixed visual description is locked.

### Step 3: Canon (`story-skills`)

```bash
story add artifact '<Name>' --type weapon --owner <character-id> --location <location-id>
```

Fill Description, Function, History, Current State. Plant the engine's warning sign as a clue or promise *before* the chapter where the part breaks. Add the weapon to `mentions` in every chapter that shows it.

```bash
story reindex . && story check .
```

**Gate:** no errors. Fix the record, not the checker. If no project exists yet, run `story-init` first.

### Step 4: 3D model (`prop-forge`)
Follow its own loop in order: brief, blockout, construction, surfaces, wear, review, export.

- Take parts and materials from `card.md`. One function per part, named after the slot.
- Overall size serves visual scale beside a 1.75 m figure. This is a picture prop, not a pattern for making one.
- Match wear to the engine: condition above 60% `light`, 30-60% `worn`, below 30% `old`.
- Make three states: **new**, **worn** with the warning sign visible, **broken** at the weakest link.
- Render `review.py` with `--ruler`, plus `--clay` for shape and `--light dim` for mood.
- Write its numbered critique, fix, and render again. Stop at no critique above "minor", or 6 passes.

**Gate, STOP:** `check.py` passes and the user approves the three-quarter render.

### Step 5: Blueprint
Draw `blueprint.svg` from the real renders, so it cannot disagree with the model. Must contain:

1. Front, side and top views, aligned, with a small human silhouette for scale
2. Exploded view: the same parts moved apart along one axis, with thin guide lines
3. Numbered callouts: part, material, its job, how it fails
4. Weakest link in the accent colour, with the warning sign enlarged
5. Force path: arrows from hand to contact point
6. Title block: name, owner, place, date, seed, chapter, unique mark

Style: dark technical paper, fine light lines, one accent, handwriting-like notes by the maker. Labels must not cross or cover the drawing. Render it to an image and look at it before showing it.
**Gate:** every part in `card.md` is numbered once, and no part is invented.

### Step 6: Usage sheet
`usage.md` shows how it lives in the story:

| Beat | Show |
|---|---|
| Carry | Where it sits on the body, what it catches on, its sound |
| Ready | Grip, stance, space it needs |
| Action | One clear silhouette, direction of force, what it costs in breath |
| Aftermath | Recovery, stuck or slipping, who heard it |
| Care | Cleaning, repair, who taught them |
| Failure | Which part goes, and who pays |

Add one beginner mistake, one place it is useless, and what it reveals about its owner. Test the scene with `encounter`, keep the seed, and use the log as inspiration, not as law.
**Gate:** the beats would be understood without words.

### Step 7: Scene (`blender-skills`)
Start with `blender-director`, which picks the specialists. Usual order:
`apocalypse-worlds` → `set-dressing` → `lighting` → `camera-cinematography` → `manga-style` → `rendering` → `qa-review`.
Import the approved `.glb`. Do not remodel it. Compose in grey values first, then add detail.
**Gate:** weapon silhouette readable at page size.

### Step 8: Page (`manga-forge`)
- Read its `docs/pitfalls.md` and `prompts/ndm-v10.md` first; it requires both.
- Paste the fixed visual description word for word into `materials.note`.
- Give at most 3 reference images: character, weapon, place.
- 3 to 6 panels per page. Neighbouring pages need different layouts.
- Choose language and reading direction once, in `project.md`. Test one page before a chapter, because the skill is built for Japanese right-to-left pages.
- Open every page and inspect it. An exit code of 0 does not prove an image exists.

**Gate, STOP:** weapon matches the card in every panel.

## 5. Shortcuts
Do only what was asked, then offer the next step.

| User says | Run |
|---|---|
| "idea for a weapon" | 1, 2 |
| "full weapon" | 1 to 6 |
| "blueprint" | 5 (4 first if there is no model) |
| "3D" | 4 |
| "how does he use it" | 6 |
| "draw the page" | 8 (7 if the place matters) |
| "it breaks" or "repair it" | `wear` or repair, then update 3, 4, 5 |
| "check everything" | section 7 |

## 6. Getting full value from each skill
**zombie-survival-forge:** read only the guide the scene needs. Run `validate` after changing any data. Add the user's own zombie types to `world.json`.

**story-skills:** choose the specialist by moment.
- Start and build: `premise-workshop`, `story-init`, `manuscript-bible`, `character-management`, `worldbuilding`, `plot-structure`, `theme-craft`, `genre-craft`, `research`
- Write: `scene-craft`, `chapter-writing`, `discovery-drafting`, `voice-style`; for comic format, `adaptation`
- Fix and test: `revision-continuity`, `line-editing`, `story-maintenance`, `reader-panel`, `feedback-triage`, `editorial-review`
- Release: `series-continuity`, `submission`, `publishing` (skip `verse-craft`, `interactive-fiction`)

**survival-crafting:** borrow its progression ladder. Each tool tier opens the next resource. If a tier opens nothing, cut it.

**prop-forge:** every fix goes in the build script, never by hand on the export. Reuse the script with a new seed for variants.

**blender-skills:** one world style and one art style at a time. Two styles together cancel each other.

**manga-forge:** save approved characters, places and weapons as references. Redraw only the failed page, with the same layout file.

## 7. Quality check
Write results in `qa.md`. A failed line is reported, never hidden.

- [ ] Same parts, materials and unique mark in card, model, blueprint and page
- [ ] Weakest link and warning sign visible in the worn state
- [ ] Warning sign appears in the story before the break
- [ ] Owner and location agree in `project.md` and the artifact record
- [ ] `story check .` clean, `check.py` clean, engine `validate` clean
- [ ] Every image was opened and looked at
- [ ] Nothing copies a recognisable weapon or design from another series

**When something changes:** card → artifact record → build script → renders → blueprint → usage → pages. Mark later files as outdated in `qa.md` until they are redone.

## 8. Fallbacks
| Missing | Do |
|---|---|
| Node | Reason from the engine's JSON files and mark numbers as estimates |
| Blender | Draw the views as SVG directly from the card and mark them "concept, no model" |
| BlenderMCP | Skip step 7, use `prop-forge` renders |
| `codex` | Deliver the page layout and image prompts instead |
| `story` command | `npx story-skills <command>` |

Never claim a render, check or page exists unless it was made and opened.

## 9. Limits
These are story props. Blueprints show parts, function, failure and look. They carry no working measurements, heat treatment, sharpening or build sequence. Firearms are found objects, shown from outside only. Explosives, firebombs, poisons and gas appear through their consequences, with no recipe or diagram.

Survival tips printed for readers come only from sourced figures in `zombie-survival-forge`, and are labelled real or fictional.
