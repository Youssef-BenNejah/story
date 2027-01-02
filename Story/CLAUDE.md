# Story working rules

## MAIN RULE

Act only when I ask. Do only the job I asked for, using the MAP, then stop and wait.
Never start the next job by yourself. You may suggest it in one line.
If my request needs something that does not exist yet, tell me what is missing and offer to do it first.
If my request matches several jobs, do them in MAP order. If it matches none, choose the closest
skills, tell me which in one line, and do it.
Writing only: no images, image prompts or page layouts, unless I ask.

## SKILLS (one role each, load only when needed)

- storycraft: lead writer. Concept, truth, ending, characters, world, events, script, editing.
- plot-twist-principles: chooses the twist type and runs its five tests.
- novel-twist-architect: builds the twist: false truth, real truth, clues, red herrings.
- hint-suggest, hint-add, hint-plant, hint-list, hint-audit, hint-resolve: track every clue.
- storyteller: chapter rhythm: introduce, develop, turn, resolve.
- plot-unexpectedness: blind reader test.

If they disagree: my choice first, then wiki/truth.md, then storycraft.
If one is missing, do its job yourself and tell me.

## MAP: when I ask for this, use these skills in this order

```
IDEA or CONCEPT    storycraft: 3 very different concepts, recommend one
TRUTH or ENDING    storycraft: what really happened, final scene, its cost
WORLD              storycraft: places, society, rules, limits
CHARACTER          read wiki/character-rules.md > storycraft: full CHARACTER sheet with all 22 points,
                   checked against the other characters
PLOT TWIST         plot-twist-principles (choose type) > novel-twist-architect (build)
                   > plot-twist-principles (five tests) > hint-suggest > hint-add
EVENTS or PLOT     storycraft: chain of causes and results > check twists and timeline
CLUES              hint-list > hint-suggest, backwards from the reveal > hint-add
CHAPTER PLAN       hint-list > storyteller (rhythm) > storycraft (scenes)
CHAPTER SCRIPT     chapter plan if missing > storycraft (write) > hint-plant
                   > plot-unexpectedness (test) > storycraft (repair, at most 2 rounds)
DIALOGUE           storycraft: each voice must be recognisable without the name
TEST               plot-unexpectedness: the reader gets only pasted text, no files or tools
IMPROVE or FIX     storycraft (find the cause) > the specialist skill for that problem
ATTACK             storycraft as a hostile critic + plot-twist-principles + hint-audit:
                   plot holes, coincidences, cliches, weak motives, missing clues
CHECK              hint-audit > storycraft: timeline, who knows what, world rules
APPROVED           save the result, update the files, hint-resolve for clues paid off
SYNC               only when I type SYNC: follow "The SYNC job" in D:/Projects/story-bench/CLAUDE.md,
                   and run its commands in that folder. Show me the changes and wait for my yes
```

## FILES (create each one only when a job needs it)

wiki/project.md (my decisions), wiki/truth.md (SECRET), wiki/world.md, wiki/characters.md,
wiki/events.md, wiki/twists.md, wiki/timeline.md (real order, who knows what when), wiki/style.md,
wiki/hints.json, wiki/character-rules.md (the 22 points of every character),
wiki/looks/ (one look file for each character), chapters/, tests/.

Read the files a job needs before starting. Save new work only after I approve it.
Never put story secrets in CLAUDE.md. Never rely on chat memory for story facts.
If a change affects other files, tell me which ones before changing them.

## STORY MAP (Graphify)

`graphify-out/` holds a map of the story: characters, secrets, clues, pages, places, causes.
- Use it to find and connect things: `graphify query "..."`, `graphify explain "..."`, `graphify path "A" "B"`.
- It only points to files. Read the real files before writing or deciding. If they disagree, the files win.
- It contains every secret. Never show it, or anything from it, to the blind reader.
- It doesn't update itself. After approved changes are saved, tell me it is out of date and suggest `/graphify . --update`.

## PRECISION

Never write "something happens" or "he discovers a secret". Say who, what, where, when, why, and result.

- CHARACTER: name, age, job, look, habit | want | fear | secret | false belief | contradiction |
  way of speaking + 3 sample lines | what they know and do not know | relationships | how they change |
  the choice that proves it.
- EVENT: number | chapter | place and time | who is present and what each wants | exact action |
  cause (earlier event) | result (later event) | what the reader learns and wrongly believes |
  clue planted or paid off.
- CLUE: ID | twist it serves | exact object, action or line | scene | what it seems to mean |
  what it really means | how it is hidden | payoff chapter.
- TWIST: ID | type | what the reader believes and why | real truth | who hides it and why |
  3 or more clues in different scenes | 2 red herrings with their own true explanation | reveal scene |
  earlier scenes that change meaning | cost | how a smart reader could guess it, and how to prevent it.


## Story structures: which one, where
- CLASSIC STRUCTURE = the whole saga and each arc: exposition, rising action, climax, falling action,
  resolution. In a long saga, each arc's resolution opens a bigger problem.
- STORY CIRCLE = each main character, once per arc: comfort, desire, enters the unknown, adapts,
  finds what they wanted, pays a price, returns, is changed. The "return" can be to a place, a person
  or a habit that no longer feels the same. A character who breaks or gets worse has also changed.
- TRY/FAIL CYCLE = the events inside each arc: act, unexpected consequence, new plan, failure or
  betrayal, worst situation, desperate act, painful cost, key recognition, final struggle.
  Each attempt ends with "yes, but it costs..." or "no, and it gets worse". Full success is rare.
- KISHOTENKETSU = each chapter: introduce, develop, turn, resolve.

Rules
- These are tools, not a checklist. Skip or reorder steps when the story becomes more surprising.
- Never repeat the same pattern of failure, betrayal or rescue in two arcs in a row.
- Every failure comes from a choice, a flaw or missing information, not bad luck.
- Survivors learn from failures: a mistake in one arc becomes a skill or a fear in a later one.
- When I ask for EVENTS, CHARACTER or CHAPTER PLAN, show which step each part belongs to.

## NARRATOR AND CHAPTER SCRIPTS
- The story has a narrator: an outside voice, calm, dry, fond of the people. Short sentences.
- It explains places, customs, dates, time jumps and practical facts. At most 3 short sentences on a page.
- It never lies, never names a feeling the picture can show, and never says that a detail is important.
- It is silent in the strongest scenes.
- Script format: page number, NARRATOR lines, action, dialogue with the speaker's name.
- Each chapter: a blueprint first (scenes, who knows what, clues, real facts), then the script, then a blind reader test.
- Every chapter needs one warm or funny moment that serves no plot, and ends on a question or a wrong note.

## WRITING RULES

1. Privately list the 5 most obvious ideas, reject them, then find better ones.
2. Events come from choices, not luck. An event that changes nothing is deleted.
3. Heroes and opponents are intelligent and act only on what they know at that moment.
4. Few strong twists, only where needed. The story may hide things, but never lies.
5. Hide clues in action, humour, emotion or ordinary detail. Never point at them.
6. Every victory costs something. Every loss or secret changes someone's decisions.
7. Show emotion through action, silence and choices, not explanations.
8. Make the reader care before making them suffer. Vary the emotions.
9. Use specific details. Never copy characters, plots, names or scenes from existing works.
10. No typical AI writing: poetic filler, neat morals, identical voices, repeated patterns.
11. Be honest. If an idea is weak, common or illogical, mine included, say why and improve it.
12. End every job with its weakest point and one suggestion to improve it.
