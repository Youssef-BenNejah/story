# Workbench: building rules

- Read BUILD.md for the full specification. Current phase: none. Phases 0 to 9 are approved (28 December 2026).
- Never invent story facts. Unknown stays "Not decided yet".
- The story folder belongs to the writer session. Write only in `codex/`, except during SYNC after my yes.
- `wiki/hints.json` is read-only.
- All visibility goes through `src/data/visibility.ts`. Never check `reveal` in a component.
- Use the tokens in BUILD.md section 3. No new colours or fonts without asking.
- Run `npm run check`, then look at the screen in a browser, before saying "done".
- Do not use generated images or paid services.
- At each STOP, show screenshots, list known problems honestly, and wait.
- Update "Current phase" when I approve.

## Notes from phase 1

- Start the app: `npm run dev`, then http://127.0.0.1:5180. Unit tests: `npm test`. Browser tests: `npm run test:browser` (uses the installed Chrome).
- Tests never use the real story folder. They make their own copy of Appendix A.
- `src/data/schema.ts` has more fields than BUILD.md section 8. Each one is marked "added in phase 1".
- Appendix A in BUILD.md is the original. `scripts/import-appendix.ts` holds the fixes the author approved. Do not import it again.
- Screens receive the result of `visibleCodex()`, never the full codex.

## Notes from phase 2

- `/` is the wall, `/list` is the list from phase 1. The view is in the address: `?lens=`, `?depth=`, `?focus=`.
- `src/board/graph.ts` decides what hangs on the wall and what each lens shows. `layout.ts` decides where. `threads.ts` decides how a thread looks. All three are pure and have unit tests.
- Card positions are saved in `codex/board.json`. The first layout runs only when that file has no positions. Never move a card the author placed.
- React Flow is version 13: read https://reactflow.dev/learn/troubleshooting/migrate-to-v13 before changing the wall. Most examples online are for older versions.

## Notes from phase 3

- `/people` is the cast, `/people/:id` one person, `/people/compare?a=&b=` two people. Code in `src/people/`, pure rules in `src/data/people.ts`.
- Every edit goes through `save()` in `src/data/useCodex.ts`. It works from what is in the file now, so newer work is never lost. Do not call the API from a component.
- A picture has its own `reveal`, and starts hidden. The first picture is the main one. Files stay in `codex/images`, also when a picture is taken off a card.
- In Reader mode, an empty field is left out completely, because a gap is a hint.
- Side by side test runs: `TEST_PORT=5197 npx playwright test --project=files --no-deps`.
- Only facts, names, status, reveal, pictures and story circles can be edited. New relations, groups, states and weapons come from the writer session.

## Notes from phase 4
- `src/data/time.ts` holds every rule about time. `storyFor` gives the story to a screen: reader `?as=reader&chapter=N`, author at a chapter `?at=N`, no `at` = whole story.
- The wall can compare (`?compare=on`): two `Hanging` parts share one `pair` ref. The left half never saves and never answers keys pressed in the right half.
- At a chapter, events without a chapter leave the author's wall and wait in the drawer. Cards never move.
- Readers never get `for-now`, `proposed` or `to-check`: `visibility.ts` turns them into `confirmed`.
- A new field needs a default in `schema.ts`; the server writes the missing default into the file at the first edit.
- Scene pictures live in `src/time/Pictures.tsx`. Draw only what the story says; say in the caption what is open.
- "Twists and clues" stays visible for the author even when it is empty.
- Run tests in parts: `--project=reading`, and at the same time `TEST_PORT=5197 ... --project=files --no-deps`; then `--project=alone --no-deps` by itself.

## Notes from phase 5
- `/weapons` is the tool wall, `/weapons/:id` a weapon, `/creatures` the size line, `/creatures/:id` a type. Pages in `src/objects/`, pure rules in `src/data/objects.ts`, 3D in `src/three/`.
- 3D is loaded only by these pages (`lazy`). Never import `three` from a normal screen. The map is the one approved exception: `World.tsx` is loaded with `lazy`, and the list and the panel work without it.
- `Stage.tsx` is the only canvas. It draws on demand: after a change outside React, call `invalidate()`. Names beside the model are plain HTML placed by `Pins`.
- A weapon needs: `parts` in the data, `model` = a name in `SKETCHES` (flat drawing) and in `MODELS` (`src/three/weapons/`). Same part ids in all three.
- `lostInEventId` was added to a weapon: from the chapters of that event, only its painted outline hangs on the wall.
- The demo lamp: `node scripts/add-demo.ts` adds it, "Delete the demo" removes it. `DELETE /api/codex/:id` refuses everything that is not `sample: true`.
- Figures: `src/three/rig.ts` describes the wooden person as data; `Mannequin` moves it, `StillFigure` and the crowd bake it. The two colossal ones are in `src/three/creatures/`. Animals have a table. What the story does not say (posture, movement, size, places of wounds), the page calls "only a drawing".
- Style sheets reach the reader too: no names of types, people or events in CSS.

## Notes from phase 6
- "Knowledge" is `/map`, with a second row of links: `/groups`, `/rules`, `/clues`, `/twists/:id`, `/questions`, `/undecided`, `/decisions`, `/love`, `/distant`, `/notebook`. Screens in `src/knowledge/`, pure rules in `src/data/knowledge.ts`.
- Clues, twists, undecided and decisions are working papers: `canOpenPapers()` in `visibility.ts` sends a reader to the map.
- `wiki/hints.json` is only read (`useClues`). Its form is `{ "hints": [...] }`, written by the hint skills.
- Clues, twists, movements, decisions and distant stories are empty in the story. `tests/knowledge-sample.ts` holds invented ones for the tests only.
- The map is in `src/map/`: `Atlas.tsx` (screen), `World.tsx` (3D), `FlatMap.tsx` (the same map without 3D), `StepRuler.tsx`, `PlacePanel.tsx`, `map.css`. Pure rules: `src/data/atlas.ts` (positions, distances, what can be seen, search) and `src/map/land.ts` (the drawn land).
- Every position comes from `wiki/places/gps.json`, read live and only read. Never place anything by eye. Metres from step 0: `e` east, `n` north, `h` above the dock. `x` and `y` of a place card are not used by the map.
- `HOUSE_CARD` and `PICTURE` in `atlas.ts` join a house and a picture number of gps.json to the cards. A new house or picture needs a line there.
- A place without a point waits in the list under the map. A house whose card is hidden from the reader looks like every other house.
- The road to the port and the funicular are the lines `lane` and `funicular` of `gps.json`. `Ribbon` and `Funicular` in `World.tsx` draw them, wider from far away. The other lines are white dots.
- Moving the map is my own code: `src/map/move.ts` (`listen` counts the mouse and every finger and forgets a lost one; `pan`, `zoom`, `spin`, `lean` only calculate). `goal` in `Hand` is where the map should be, and the camera follows. No drei controls: they kept lost fingers, and then the map stood still. Mouse: drag moves, right button, middle button, Ctrl or Shift turns and tilts, the wheel zooms to the pointer. Fingers: one moves, two zoom, turn and tilt, two quick taps go closer. A drag may begin on a picture.
- `LIGHT` in `src/map/land.ts` is a phone or a tablet: fewer triangles and trees, a smaller shadow, and the sea rests.
- `tests/gps-sample.json` is a copy of `gps.json`. Copy it again after every change.
- The colours of the drawing (`INKS` in `shapes.ts`) belong to the map only. Trees, lamps, chimneys, laundry, clouds and the coast are decoration, and the legend says so. Lit windows at night only where a place file says so.
- `residents` on a place says who `lives` or `works` there. Copy it from the wiki only. A member of a group on the map without a house shows "House not decided yet".
- The Images screen (`/images`, `src/data/gallery.ts`) is built from the pictures of the place cards: `chapters` (empty: no chapter yet, author only), `onPages` (manga pages), `note` (one short description) and `people` (who is in it, and what they do there). Copy these from the script and the place files. The characters of a chapter are the people of its pictures.
- Place pictures are copies of `art/` without paper borders, in `codex/images/<place id>/`, with kind `scene`. The first one is the pin. They keep their background; only pictures of people must be transparent.
- A rule can name the events that use it or may break it (`usedInIds`, `brokenByIds`). Only the author ticks them.
- A picture can have a `label` and a `note`. Labelled pictures hang in the "Model sheet" (`src/people/Looks.tsx`), the others stay under the portrait. Pictures must have a transparent background.
- `details` on a character holds what a full character file says beyond the fixed fields. A title without a visible fact is hidden from readers.
- Class names are shared by all style sheets: search before you use a new one (`.loose` and `.notebook` collided).

## Notes from phase 7
- A lesson has its source in `lessons/<name>/` (script and drawings), made with the `iso-explainer` skill. Each has a `course.json` (words) and a `drawing.js`; `lessons/figure.js` is the first half of every drawing. `node scripts/build-lesson.mjs <skill folder> [name]` builds them, and `scripts/lesson.mjs` gives them the colours and fonts of the wall, in `public/iso/`.
- `src/data/lessons.ts` lists the facts each lesson is built from, word for word. A reader sees a lesson only when all of them are visible. When a fact changes in the story, the author sees that the lesson is out of date.
- Rock is drawn with hard places, not with bone: that fact is still `[CHECK]` in the story.
- Show me the script of a new lesson before you build it.

## The SYNC job
Only when I type SYNC. The two "wait" steps are never skipped. Rules: BUILD.md 6.3. Read all of `wiki/` and `<story>/CLAUDE.md` first.
1. `node scripts/sync.ts edits`: my edits that the wiki does not have. Show me each one with the exact wiki line it changes, old and new. **Wait for my yes.** Write only those lines, then `node scripts/sync.ts applied <ids>`.
2. Read all wiki files and `wiki/hints.json` (never write it). Copy `codex.json` to a temporary file outside the story folder and bring the facts of the wiki into that copy. Copy, never improve or guess. IDs stay forever. A chapter that is not said is `"unset"`.
3. `node scripts/sync.ts compare <copy>`: show me a short table of added, changed, removed, and contradictions. **Wait for my yes.**
4. `node scripts/sync.ts write <copy> <version from step 3>`: backup, write, check. It refuses to remove a card (`--remove <ids>` only after my yes) and to undo an edit that is not in the wiki.
5. `node scripts/sync.ts open`: tell me what is still "Not decided yet".

## Notes from phase 8
- `/desk`, `/changes` and `/share` are working papers: a reader goes to the wall. Code in `src/desk/`, pure rules in `src/data/{changes,seen,facts,search,share}.ts`.
- Yellow pins: `seen.ts` keeps fingerprints and IDs in this browser, never story text. My own edits are not news. The first visit counts everything as seen.
- The search box and the notes about saving live in `TopBar`, so every screen has them. Search gets the filtered story, clues only for the author.
- `src/board/picture.ts` draws the wall again as SVG. When a card changes its look in `wall.css` or `cards.tsx`, change it there too.
- The safe file: my papers are never in it. Rules, arcs, chapters and possible leaks stay out until I tick them.
- Path on the wall: `?path=<id>~<id>`. A PDF of a person is the print view (end of `desk.css`).
- Not built: named views, box select, drawing a new thread, private notes.

## Notes from phase 9
- A page that breaks shows `src/app/Crash.tsx` (the router's errorElement). A reader never sees the technical message.
- `useCodex` notices when the server stops or returns (EventSource onerror and onopen), so the message comes and goes by itself.
- A very large wall (more than 80 cards) leaves out threads and labels that nobody can see. `threads` in `Wall.tsx` is the full list and feeds the saved picture; `edges` is what is drawn.
- Threads of cards on the shelf appear when the card is focused or pinned. The first view leaves the shelf out; a button shows it.
- Touch sizes: one `pointer: coarse` rule at the end of `main.css`.
- Run the `files` tests by themselves. They wait one second for the app, and two copies share one story folder.
- Measured limit: zooming "Everything" in the invented story of 120 people runs at about 30 fps, not 50.
- Git: `.git` here covers both `Story` and `story-bench`. Never put patterns in `.git/info/exclude`: Tailwind reads it and drops the styles. The list is in `.git/only-two-folders`.

## Notes on the clear wall and the drafts

- `src/board/tidy.ts` arranges the wall (up to 70 cards): few crossings, no arrow behind a card, always the same result. Causes prefer left to right, but clear arrows win. Larger walls use ELK. It runs once for a new wall, and when I press "Tidy up". After "Tidy up", "Put the cards back" undoes it.
- Ctrl Z on the wall takes back moves, folds and "Tidy up", up to 100 steps, until I leave the wall (`change` and `undo` in `useBoard.ts`). Once something was moved, it never reaches the edits of the story.
- `src/board/routes.ts` gives each arrow its own place on the edge of a card, bends it around other cards, and finds a free place for its word. A word never hides the head of its own arrow. With 14 arrows or fewer (every "Show" button of the real story except All) all words are shown; on a fuller wall, a word without a free place shows when its card is chosen. Never remove arrows to make the wall clearer.
- A click lights only the arrows of that card (`own` in `graph.ts`). Two or three steps still reach further.
- When the wall cannot fit in a small window without becoming unreadable, a chosen card stands in the middle instead.
- `/drafts/:n/(draft|blueprint|test)` shows `chapters/NN-draft.md`, `chapters/NN-blueprint.md` and `tests/NN-*.md` of the story folder, live and read only (`GET /api/papers`, `usePapers`). For the author only. Rules in `src/data/drafts.ts`, screens in `src/drafts/`.
- The papers may have two layouts: with or without a place column in the scene table. `NARRATOR:` becomes a caption, a line in `*italics*` a date, `*(...)*` a remark. The newest reader test (`-v2`, `-v3`) comes first, older ones are folded. `chapters/old/` is not shown.
- `/drafts/:n/(manga|book)` shows the two final versions, `final/chapter-NN-manga.md` and `final/chapter-NN-book.md`. The manga uses the same screen as the draft. The book is `src/drafts/BookView.tsx` (screen) and `src/data/book.ts` (pure rules: parts, sides, bookmark). A missing version says so, nothing is made up.
- The book measures the text in a hidden copy and cuts it into pages. It has as many pages as the manga version (61 in chapter 1): `printFor` finds the letters, and then the space between words, that give this number. Letters never go under 12.5 pixels: then the book gets longer. The bookmark is therefore a place in the text, not a page number. Every word must be on exactly one page: a test checks it.
- The frames on a draft page only group lines. They are not the page layout of the manga. A part of a file with an unknown shape is shown as plain text, never dropped.
- Names: a card shows `name`, or `label` when there is no name yet. When a character gets a name, the label becomes the same name, or a tie such as "Viola's Father" (shown small under the name). Never write "the hero" or "the girl" in the app, in the data or in the md files: Dario, Viola. Appendix A of BUILD.md and the tests keep the first invented labels.
- `char_spouse_infected` is Osvaldo and `char_spouse_hiding` is Gemma. The ids are older than the decision and say the opposite of the story (Gemma isn't bitten, and nobody hides anything): never read the story from an id. `char_bruna` is Loredana: Bruna was her working name.
- The 22 points of `wiki/character-rules.md` are the 22 of "decided" (`decidedOf`). Seventeen are fields. Group, love, family, weapon and state are links, and `answers` holds the words of the sheet beside them, so "None, she's a child" counts as decided.
- `tests/papers.ts` has invented papers for the tests. Do not put real story text there.

## Notes on the Arabic

- The story is written in English. Arabic is only what the screen shows. The button in the top bar changes the language (`src/i18n/say.ts`, kept in this browser). Every element passes through `src/i18n/jsx-runtime.ts`, so a component never asks for a translation, and never compares a translated word.
- Screen texts: `src/i18n/ar.txt`, `English => Arabic`. `{n}` is a number, `{}` is anything, `{1| يحمي| تحمي}` chooses the verb for a man or a woman (names of women in `SHE`). Story texts: `<story>/codex/arabic/words.json`. Papers: the same path inside `codex/arabic/`.
- After a SYNC, or when a paper changes: `node scripts/arabic.ts missing` lists what has no Arabic yet. Translate with the skill `fusha-translator`, with the names already used in `words.json`. After a paper, `node scripts/arabic.ts stamp`. Stamp only a paper that was really translated again.
- A text without Arabic stays in English. `notTranslated()` in the console of the browser lists them for the open screen.
- Editing, the safe file and everything that is saved stay in English.
- In Arabic the pages read from right to left (`arabic.css`), but the wall, the map and the time line keep their places.

## Notes on the arcs

- `/arcs` (`src/time/Arcs.tsx`) replaced the Chapters screen: each arc opens and holds its own chapters (`arcId`). `/chapters` still leads there. Only the newest arc with chapters is open at first, and closed arcs draw nothing.

## Notes on the PDF of a chapter

- "Save as PDF" (or Ctrl P) on every screen of `/drafts/:n` opens the print window of the browser (`src/drafts/pdf.ts`). Nothing leaves the PC. The name of the file is title, chapter, version, in the language of the screen.
- The book is laid out again for paper by `PaperBook` in `BookView.tsx`: 148 by 210 mm, one page on each sheet, as many pages as the manga. `SideOf` draws a page for the screen and for paper. The other versions print on A4, and a page of the script is never cut in two (end of `drafts.css`).

## The online copy
- Phone and tablet (under 64rem): one low bar and everything else behind "Menu" (`TopBar.tsx`, end of `wall.css`). Rows that are too long slide sideways, never the page. `tests/e2e/phone.spec.ts` checks 320, 390, 768 and a phone held sideways.
- A new screen goes into `load` in `src/main.tsx`, so that it is its own file. Its CSS is imported there too, always in the same order.
- Pictures on a screen use `small(src, 120 | 300 | 600)` from `src/data/picture.ts`. Only the large view uses `full`. `npm run small` makes the copies in `node_modules/.small`, and `npm run online` does it by itself. Without a copy the server gives the picture itself.
- `npm run online` builds a read-only copy in `dist`: the app and the story as plain files (`scripts/online.ts`, `src/online.ts`). It goes to Netlify only when I ask. It is not updated by itself.
- `online` is true only in that copy. Every button that saves something must be hidden when it is true.
- The copy holds the whole story, secrets too. The Author and Reader switch is a view, not a lock.
