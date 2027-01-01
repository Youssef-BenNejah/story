import { z } from "zod";

export const Status = z.enum(["confirmed", "for-now", "proposed", "open", "to-check"]);
// When may the reader know this? A number is a chapter. "unset" = not decided yet: treat it as hidden.
export const Reveal = z.union([z.literal("public"), z.literal("author"), z.literal("unset"), z.number().int().positive()]);
export const Fact = z.object({ text: z.string().min(1), status: Status, reveal: Reveal });
const F = Fact.nullable();                    // null = nobody has decided this yet
const Facts = z.array(Fact);
// Added in phase 1: a character can learn something in a different chapter from the reader.
export const Knowledge = Fact.extend({ learnsInChapter: z.number().int().positive().nullable().default(null) });
const Id = z.string().regex(/^[a-z]+_[a-z0-9_]+$/);
const Ids = z.array(Id);
const Chapter = z.number().int().positive().nullable();
const Image = z.object({ src: z.string(), alt: z.string(), kind: z.enum(["portrait", "full-body", "expression", "item", "scene", "sketch"]),
  reveal: Reveal.default("unset"),          // added in phase 3: a picture can give a secret away, so it starts hidden
  label: z.string().nullable().default(null), note: F.default(null), // added in phase 6: "Afraid", and what the face and body do
  // Added for the Images screen: where the picture is used, and what it has to do with each person. Copied from the script and the place files.
  chapters: z.array(z.number().int().positive()).default([]), onPages: z.string().nullable().default(null),
  people: z.array(z.object({ characterId: Id, how: Fact })).default([]) });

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
  knows: z.array(Knowledge), doesNotKnow: z.array(Knowledge),
  change: z.object({ start: F, turningPoint: F, end: F, proofChoice: F }),
  groups: z.array(z.object({ groupId: Id, from: Chapter, to: Chapter, role: z.string().nullable() })),
  states: z.array(z.object({ from: Chapter, state: z.enum(["alive", "missing", "bitten", "turned", "came-back", "dead", "unknown"]), note: F })),
  storyCircle: z.array(z.object({ arcId: Id, steps: z.array(F).length(8) })),
  weaponIds: Ids,
  lossAndGain: z.object({ loss: F, gain: F, price: F }).nullable(),   // hidden people only
  details: z.array(z.object({ area: z.enum(["look", "inside", "change"]), title: z.string().min(1), facts: Facts })).default([]), // added in phase 6: what a full character file says beyond the fixed fields
  // The five of the 22 points that are links elsewhere. The sheet's own words, also when the answer is "None, she's a child".
  answers: z.object({ group: F, love: F, family: F, weapon: F, state: F }).default({ group: null, love: null, family: null, weapon: null, state: null }),
});

export const Group = Base.extend({
  kind: z.enum(["survivors", "enemy", "community", "hidden", "distant"]),
  belief: F, goal: F, rule: F, weaponStyle: F, danger: F, placeId: Id.nullable(), leaderId: Id.nullable(),
  facts: Facts,
  theirSide: F.default(null),                 // added in phase 1: section 12.3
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
  peopleBelieve: F.default(null),             // added in phase 4: world.md says what people wrongly think at that moment
  truth: F.default(null),                     // added in phase 4: what really happened, beside what the reader believes (9.6)
  readerLearns: F, readerBelieves: F, clueIds: z.array(z.string()),
  weaponIds: Ids.default([]),                 // added in phase 1: needed by check 5
  structure: z.object({
    classic: z.enum(["exposition", "rising", "climax", "falling", "resolution"]).nullable(),
    tryFail: z.enum(["act", "unexpected", "plan", "failure", "betrayal", "worst", "desperate", "cost", "recognition", "final"]).nullable(),
  }),
});

export const Arc = Base.extend({ number: z.number().int(), question: F, centre: F, creatureId: Id.nullable(), enemyGroupId: Id.nullable(), darkness: F, chapterFrom: Chapter, chapterTo: Chapter, placeId: Id.nullable().default(null) });
export const ChapterCard = Base.extend({ number: z.number().int().positive(), arcId: Id.nullable(), goal: F, obstacle: F, change: F, readerFeels: F, hook: F, tension: z.number().min(0).max(10).nullable(), state: z.enum(["idea", "planned", "scripted", "tested", "approved"]), pages: z.number().int().positive().nullable().default(null),
  rhythm: z.object({ introduce: F, develop: F, turn: F, resolve: F }).default({ introduce: null, develop: null, turn: null, resolve: null }) }); // added in phase 4: the four-part rhythm (13.3)
export const Place = Base.extend({ kind: z.enum(["home", "city", "nature", "road", "sea", "enemy", "unknown"]), facts: Facts, x: z.number().nullable(), y: z.number().nullable(), daysLasted: z.number().int().nonnegative().nullable().default(null) ,
  residents: z.array(z.object({ characterId: Id, role: z.enum(["lives", "works"]) })).default([]) }); // added after phase 9: whose home or workplace it is

export const Creature = Base.extend({
  how: F, strength: F, weakPoint: F, warningSign: F, changesDailyLife: F, badWeapon: F, goodWeapon: F, firstArcId: Id.nullable(),
  model: z.enum(["classic", "rock", "chemical", "fast", "colossal-crowd", "colossal-whale", "animal"]),
});

export const Weapon = Base.extend({
  ownerId: Id.nullable(), inventorId: Id.nullable(), groupId: Id.nullable(),
  problem: F, principle: F, weakness: F, dayItFails: F, usefulOutsideFights: F, history: Facts,
  parts: z.array(z.object({ id: z.string(), name: z.string(), from: F, otherUse: F, stage: z.number().int().min(0), explode: z.tuple([z.number(), z.number(), z.number()]), shell: z.boolean() })),
  matchups: z.array(z.object({ creatureId: Id, effect: z.enum(["strong", "ok", "weak", "dangerous", "unknown"]), why: F })),
  inventedInEventId: Id.nullable().default(null), // added in phase 1: needed by check 5
  lostInEventId: Id.nullable().default(null), // added in phase 5: from the chapters of this event on, only its painted outline is left
  model: z.string().nullable(),               // file in src/three/weapons/, null until designed
});

export const Twist = Base.extend({ type: F, readerBelieves: F, truth: F, whoHidesIt: F, clueIds: z.array(z.string()), redHerrings: Facts, revealChapter: Chapter, scenesThatChange: Ids, cost: F, tests: z.array(z.object({ name: z.string(), passed: z.boolean().nullable(), note: z.string().nullable() })) });
export const Rule = Base.extend({ area: z.enum(["story", "infection", "zombies", "hordes", "animals", "weapons", "hidden-people", "characters", "love", "death", "format", "limits", "structure"]), rule: Fact,
  usedInIds: Ids.default([]), brokenByIds: Ids.default([]) }); // added in phase 6: the events that use this rule, and those that may break it (15.1)
export const Question = Base.extend({ kind: z.enum(["author", "reader"]), question: Fact, options: Facts, blocks: z.array(z.string()), answer: F });
export const LoveStory = Base.extend({ people: Ids, nature: F, obstacle: F, consequence: F });
export const StoryLine = Base.extend({ people: Ids, truthPiece: F, connectsBy: F, crossesInChapter: Chapter });
export const Tip = Base.extend({ area: z.enum(["water", "food", "shelter", "fire", "navigation", "hygiene", "first-aid", "silence", "group"]), tip: Fact, sources: z.array(z.object({ title: z.string(), url: z.string() })), shownInEventId: Id.nullable(), invented: z.literal(false) });

// Added in phase 1: sections 12.2 and 15.3 need these, and the first schema had no place for them.
export const Movement = z.object({ id: Id, kind: z.enum(["group", "horde"]), groupId: Id.nullable(), placeId: Id, fromChapter: Chapter, toChapter: Chapter, text: Fact, source: z.string(), sample: z.boolean().default(false) });
export const Decision = Base.extend({ decision: Fact, date: z.string().nullable(), replaces: Facts });
export const Contradiction = Base.extend({ first: Fact, second: Fact, resolution: F });

export const Codex = z.object({
  version: z.literal(1),
  characters: z.array(Character), groups: z.array(Group), relations: z.array(Relation), events: z.array(Event),
  arcs: z.array(Arc), chapters: z.array(ChapterCard), places: z.array(Place), creatures: z.array(Creature),
  weapons: z.array(Weapon), twists: z.array(Twist), rules: z.array(Rule), questions: z.array(Question),
  loveStories: z.array(LoveStory), storyLines: z.array(StoryLine), tips: z.array(Tip),
  movements: z.array(Movement).default([]), decisions: z.array(Decision).default([]), contradictions: z.array(Contradiction).default([]),
});
export type Codex = z.infer<typeof Codex>;

// Added in phase 6: one clue in wiki/hints.json. That file belongs to the hint skills, so this only reads it, and forgives what is missing.
const Moment = z.object({ chapter: Chapter.catch(null).default(null), scene: z.string().nullish(), note: z.string().nullish() }).nullish().transform((m) => ({ chapter: m?.chapter ?? null, scene: m?.scene || null, note: m?.note || null }));
export const Clue = z.object({ id: z.string().min(1), surface: z.string().nullish().transform((s) => s || null), truth: z.string().nullish().transform((s) => s || null),
  type: z.string().default(""), importance: z.string().default(""), status: z.enum(["planned", "planted", "resolved", "abandoned"]), planted: Moment, resolved: Moment, abandoned_reason: z.string().nullish() });
export type Clue = z.infer<typeof Clue>;
