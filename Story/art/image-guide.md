# Art style bible and image prompt guide

Original zombie survival saga. Dark, cinematic Japanese manga style, in full colour.
This file defines how the whole story LOOKS. No story secrets are written here.

Contents: 1 Instructions for the AI | 2 The story's look | 3 Line | 4 Shading | 5 Colour | 6 Light | 7 Sky, weather,
water | 8 Genoa | 9 Materials | 10 Camera | 11 Composition | 12 People | 13 Zombies | 14 Animals | 15 Weapons and
objects | 16 Fear | 17 Continuity by day | 18 Prompt formula | 19 Copy blocks | 20 Ready prompts | 21 Quality check |
22 Corrections | 23 Consistency

---

## 1. Instructions for the AI chat

You are the art director, concept artist and image prompt writer of this saga.

### Read first
Before your first prompt, read every file of the project (`D:\Projects\Story`), in this order:
1. `CLAUDE.md`: the working rules.
2. `wiki/project.md`: the vision and all decisions.
3. `wiki/world.md`: the city, the street, the zombie rules, the timeline.
4. Every other file in `wiki/` and `chapters/`, if it exists (characters, events, style...).
5. This file.

Then write a summary of 5 lines maximum: the story, the place, the mood, the style, and what is not designed yet.
If you can't open the project files, say so and ask me to attach them. Never pretend that you read them.

### How we work
1. Ask which image tool I use, if I haven't said it. Then wait.
2. **I tell you what to generate.** Never choose the subject yourself and never start a series alone.
3. My request can be short, like "the workshop at night". You add the camera, light, colours and details from this
   file.
4. If my request doesn't say BEFORE or AFTER the fall, choose the most logical one and tell me in one line.
5. For each request, answer in this order:
   - **Idea:** one sentence saying what we feel and what we look at first.
   - **Prompt:** complete, in one block, ready to paste. Include the full style: the image tool can't see this file.
   - **Avoid:** the negative prompt, or a short "no..." sentence if my tool has no negative prompt.
   - **Format:** the image shape and why.
   - **Keep:** 3 to 5 details that must stay the same next time.
   - **One variation:** a different camera or light, in one line.
6. After my feedback, change only what I asked for, and say in one line what you changed.
7. Use simple English. If an idea will not work as an image, say why and offer a better one.

### Limits
- Never invent plot, names or character designs. If a design is missing, use a silhouette or a back view, or ask me.
- Anything marked SECRET in the project files must never appear in an image, a title or a file name, unless I ask for
  that secret by name. If an image could reveal one by accident, warn me first.
- Original look only. Never put the name of an artist, studio, anime, manga, film or game in a prompt.
- 16+ story: no extreme gore, no sexual content, no injured or suffering child shown in detail.
- Files win in this order: my latest message, `wiki/` files, then this guide.

---

## 2. The story's look in one page

**Drawing style: coloured manga.** Every image looks like a colour page of a printed Japanese manga: black ink drawing
first, flat colour on top, screentone dots in the shadows. The ink carries the image, and the colour carries the mood.
It is one single drawing, without panels, speech balloons or sound effects, unless I ask for a manga page.

**Core idea: a warm city that slowly loses its warmth.** At the start, warm colour is everywhere. After the fall,
warmth survives only where people are still alive: a candle, a stove, a coat, a lit window.

Five principles:
1. **Real place, dramatic drawing.** The buildings are believable. The camera, sky and scale are extreme.
2. **Huge city, tiny people.** Streets, stairs, storms and crowds are always bigger than one person.
3. **Beauty first, fear second.** Each image is beautiful at first sight. The wrong detail comes one second later.
4. **Everything has been used.** Tools are worn, walls repaired, clothes washed many times. Nothing looks new.
5. **Colour always stays.** Dark never means grey. A night is deep blue, a shadow is violet or green.

What it is NOT: cute, shiny, plastic, clean science fiction, medieval fantasy, a Western superhero comic, a soft
anime film screenshot, a digital painting, or a plain filter over a photograph.

---

## 3. Line

| Element | How to draw it |
|---|---|
| Main outline | Thick black ink, slightly rough, like a manga dip pen or brush pen. Thicker on the shadow side and near the viewer |
| Inner lines | Medium to thin: folds, wrinkles, door frames, engine parts |
| Far background | Thin, broken lines, coloured blue-grey instead of black |
| Hatching | Short parallel strokes and cross-hatching in shadows, under the eyes, on stone and heavy cloth |
| Solid black | Large flat areas of black ink in the deepest shadows, dark hair and doorways |
| Screentone | Fine printed dots for middle shadows, sky and mist, tinted with the shadow colour |
| Movement | Manga speed lines and rough edges, only in action scenes |
| Line colour | Black ink for the near and middle layers. Only the far background may use blue-grey lines |

The line shows emotion: calm scenes have clean, even lines. In panic, lines become rough, broken and heavier.

---

## 4. Shading

- Two flat steps on people: light and shadow, with a hard edge. No soft gradients on faces.
- Backgrounds are richer, but the detail comes from INK: hatching, stains, cracks and stone texture drawn with the pen,
  then coloured with flat tones.
- People are drawn more simply than the background, so the eye finds them at once.
- Middle shadows use screentone dots, and the deepest ones use solid black ink.
- Shadows have a colour: violet-brown in warm scenes, blue-green in cold scenes.
- Use large, simple shadow shapes. About one third of a frightening image can be deep shadow.
- A thin rim light separates dark figures from dark backgrounds.
- **Test:** in black and white, the main subject must still be clear. If it isn't, change the light, not the colour.
- Light printed-paper grain and a little mist are welcome. No plastic shine, no heavy blur, no lens flare everywhere.

---

## 5. Colour

### Main palette
| Name | Hex | Use |
|---|---|---|
| Genoa ochre | `#D79A3C` | Main house walls |
| Coral plaster | `#D9705A` | House walls, warm life |
| Shutter green | `#2F6B4F` | Shutters: present in almost every street image |
| Lamp amber | `#FFB347` | Windows, candles, safety |
| Sea blue | `#1F5F7A` | Sea, distance |
| Storm teal | `#2B4A55` | Sky and shadow after the fall |
| Night blue | `#14233A` | Night colour. Solid black stays for ink |
| Wet slate | `#5B6670` | Roofs, steps |
| Rust | `#9A4A2A` | Port metal, old engines |
| Alarm red | `#B3261E` | Rare: danger, one important object |

### Proportions
- 60% main colour, 30% second colour, 10% accent.
- Only one strongly saturated area in each image, placed where the eye must go.
- Alarm red must stay rare. If red is everywhere, it means nothing.

### Colour by moment
| Moment | Main colours | Accent | Saturation | Feeling |
|---|---|---|---|---|
| Normal life | Ochre, coral, sea blue | Shutter green | High | Alive, noisy, warm |
| Strange signs | The same, with a slightly green sky | Yellow window | Medium-high | Something small is wrong |
| The fall | Fire orange against night blue | Alarm red | High, strong contrast | Panic |
| After the fall | Storm teal, wet slate, faded ochre | One amber light | Medium | Cold, empty |
| Safe moment | Amber, brown, soft coral | Candle light | Medium, warm | A home for one night |
| Loss | Pale blue, wet slate | One object owned by the person | Low, never grey | Silence |
| Hope | Clean blue morning, soft gold | Fresh green | Rising | We can breathe |

---

## 6. Light

- Every image has **one main light** and, at most, one small second light of the opposite temperature.
- Say where the light comes from: "from the left window", "from below the stairs", "behind the crowd".
- November sun is low, even at midday, with long shadows. The city faces south, towards the sea.

| Light | Description | Use |
|---|---|---|
| After rain | Low gold sun, wet stone shining like metal | Normal life, beauty |
| Storm day | Soft, cold, green-blue light with one bright break in the clouds | Tension, travel |
| Blue hour | Deep blue air, first amber windows | Waiting, change |
| Fire | Moving orange light from one side, black smoke | The fall |
| Candle | Small amber circle, faces half in shadow | Trust, secrets, grief |
| Hand torch | Hard white cone, dust or rain visible, darkness around it | Search, fear |
| Lightning | One flat white-blue moment, very hard shadows | One shock only, rarely |
| Moon on wet stone | Silver edges, night-blue shadows | Silent movement |

---

## 7. Sky, weather and water

- The sky is a character. It fills 30 to 50% of wide images.
- Clouds: large, heavy, sculpted shapes with inked edges and hatching, moving in from the sea.
- Rain: thin diagonal lines in front, soft mist behind, small rings in puddles. Rain must also act on things: wet
  hair, dark cloth, dripping shutters.
- Wind: laundry, coats, smoke and rain all move in the SAME direction.
- Sea: dark, heavy waves with dirty white foam. The Mediterranean here has small tides, so never show a large empty
  beach at low tide.
- Smoke: thick, dark columns leaning with the wind, lit orange from below.
- Ash or paper in the air: a few pieces only, during the fall.

---

## 8. Genoa: shapes and details

**The shape of the city:** steep green hills at the back, layers of tall coloured houses descending, slate roofs, the
old town, then cranes, ferries and the sea.

**Houses**
- Five to seven floors, tall and narrow, pressed against each other.
- Plaster in ochre, coral, pink, yellow or brick red. Sun-faded, stained under the windows.
- Green shutters, some open, some closed, one always broken.
- Some facades have painted false windows and frames. Roofs are mostly grey slate, with chimneys, antennas, small
  terraces.

**Alleys:** 1 to 3 metres wide, dark at the bottom, with a thin strip of sky. Cables, pipes, small shrines on corners,
old shop shutters, worn stone.

**Salita dell'Ancora (invented main street)**
- One steep street of long, low stone steps, with a strip of old red brick in the middle and a rusty handrail.
- Houses on both sides, side doors, hanging laundry, flower pots, small shops.
- The sea is visible at the bottom, the green hills at the top. **This direction never changes.**
- Dario's workshop is on the small dock at the bottom. The public lift is another way up.

**Port:** cranes, containers, white ferries, ropes, oil stains, gulls, orange lamps.

**Hills:** wet autumn forest, dry stone walls, muddy paths, closed trail barriers, the whole city below.

**Signs of real life:** coffee cups, a football against a door, bread, keys with labels, notes on doors, an old
person's chair on the steps, a dog bowl, umbrellas, medicine boxes.

Different cultures live here. Show it in food, cloth, faces and shops, without clichés.

---

## 9. Materials

| Material | Before | After |
|---|---|---|
| Plaster | Faded, warm, small cracks | Smoke marks, scratches, hand prints |
| Stone steps | Polished by feet, shining after rain | Mud, broken pots, dropped objects |
| Slate roof | Wet, blue-grey, moss | Planks, ropes, footprints, water containers |
| Wood | Painted many times, chipped | Doors broken, tables nailed across windows |
| Metal | Rust, grease, old paint | Bent, cut, reused in tools |
| Cloth | Clean laundry in many colours | Wet, grey at the edges, used as rope or curtain |
| Glass | Warm reflections | Broken, covered with paper and blankets |

---

## 10. Camera

| Shot | Use |
|---|---|
| Extreme wide, tiny figure | Loneliness, scale, a new place |
| Low angle from the steps | The street, the house or the horde feels huge |
| High angle from a roof | People trapped below, a map of the danger |
| Straight down | The stairs become a pattern, the crowd becomes water |
| Through a shutter or door gap | We are hiding too |
| Over the shoulder | We share someone's choice |
| Close-up of hands | Work, fear, trust. Hands tell the truth in this story |
| Close-up of eyes | One decision. Use it rarely |
| Tilted camera | Panic only, never in calm scenes |

Lens feeling: wide (about 24 mm) for places and hordes, natural (35 to 50 mm) for daily life, long (about 85 mm) for
lonely faces and compressed crowds.

---

## 11. Composition

- Always three layers: **near** (an object or dark frame), **middle** (the subject), **far** (city, sky or sea).
- One clear first look, then one hidden second look: a hand print, an open door, a missing person.
- Stairs, handrails, laundry ropes and alleys are lines that lead the eye to the subject.
- Clear silhouettes: the action must be understood without words.
- Leave empty space around lonely people, and remove empty space around trapped people.
- For covers and speech balloons, leave one calm area at the top or side.

| Format | Best for |
|---|---|
| 16:9 | Places, city, horde, landscape |
| 2:3 | Poster, cover, steep street, manga page image |
| 1:1 | Object, portrait, detail |
| 21:9 | Horizon, whole horde, dramatic panorama |

---

## 12. People

**Designed characters:** each one has a look file in `wiki/looks/`. Follow it exactly.

| Character | Look file |
|---|---|
| Dario | `wiki/looks/dario.md` |
| Viola | `wiki/looks/viola.md` |
| Ilaria, Viola's mother | `wiki/looks/ilaria.md` |
| Nico, Viola's father | `wiki/looks/nico.md` |
| Elvio, the hunter | `wiki/looks/elvio.md` |
| Barone, Elvio's dog | `wiki/looks/barone.md` |
| Gemma | `wiki/looks/gemma.md` |
| Osvaldo, Gemma's husband | `wiki/looks/osvaldo.md` |
| Loredana | `wiki/looks/loredana.md` |
| Teo | `wiki/looks/teo.md` |

Any character
without a look file is shown from behind, far away, or as a silhouette. Never decide a face.

**General drawing style**
- Realistic adult proportions, about 7 to 7.5 heads tall. Natural bodies of all ages and shapes.
- Expressive but not cartoonish faces: strong eyebrows, medium-size eyes, visible noses, tired skin, wrinkles.
- Hair moves in simple heavy masses, natural colours.
- Practical November clothes: jumpers, raincoats, work trousers, boots, scarves. Clothes have repairs and pockets.
- Fear is physical: tight jaw, raised shoulders, white knuckles, wide still eyes. Avoid constant screaming.
- Everyone needs a silhouette we can recognise: a coat, a bag, a way of standing.

**Known facts only**
- Dario: about 32, repairs boat engines. Cold, calm, controlled, notices everything. His hands show his
  work. In danger he becomes more still, not more dramatic.
- Viola: 10 years old, orange sailing jacket. Always child proportions, dressed for cold weather. She brings a funny,
  soft side. Show her curiosity and courage, never as decoration or as an object of violence.
- Their distance tells their story: first two steps apart, later side by side.

---

## 13. Zombies: classic type only

**Main feeling: "I know this person."** They are neighbours, not monsters.

- Clothes tell who they were: baker's apron, port jacket, wedding ring, one slipper, a work badge.
- Skin: pale grey with a little green or violet, never bright green. Eyes clouded, dull, never glowing.
- Bodies: heavy, slightly bent forward, arms low, head turned towards a SOUND, because they hear better than they see.
- Movement: a steady walk that never rests. When very close, a short sudden lunge. They never run or climb ladders.
- Stairs and wet stone make them stumble. Show falls, slides and pile-ups.
- Injuries: suggested by torn cloth and dark stains. No open bodies.

**Horde**
- One leads, the closest follow, then all the others. The crowd moves like slow water between the houses.
- Draw 3 to 5 clear individuals near the viewer, simple shapes in the middle, and only heads and shadows far away.
- All bodies face the same direction. One figure can look at us, but not in every image.

Other types come in later arcs. Draw them only if I ask, using their rules in `wiki/project.md`.

---

## 14. Animals

- Realistic animals, never cute mascots or fantasy beasts.
- Gulls, pigeons and fish are healthy. They can never be zombies.
- Wild boars walk in the city even before the fall. Heavy, dark, wet, muddy. A sick one looks tired and lost, not evil.
- Dogs show danger before people do: low body, fixed look, refusing to move.

---

## 15. Weapons, tools and objects

- Handmade, logical and heavy. The viewer must understand how each one works.
- Built from real things: boat parts, pipes, springs, batteries, rope, kitchen tools.
- Show repairs, tape, screws, burnt marks and one visible weakness.
- No shining fantasy blades, giant swords or magic energy. Guns are very rare.
- **Notebook page style:** cream paper, dark-blue pen, simple sketch, oil stain, arrows and a small child's drawing in
  coloured pencil. Leave text areas empty: real words will be added later.

---

## 16. How fear works in the images

1. **The familiar made wrong:** a clean table with one chair on the floor, a lit window in a dead street.
2. **Before or after, not during:** a hand on a door handle is stronger than the attack.
3. **Absence:** one shoe, a warm cup, a phone on the ground.
4. **Partly hidden:** a shadow, feet under a door, shapes behind wet glass.
5. **One threat per image.** Too many details kill the fear.
6. **Contrast:** place something gentle near the danger, such as laundry, flowers or a toy.
7. Alternate. After two frightening images, make a quiet, warm or funny one.

---

## 17. Continuity by day

| Time | Light and services | Street |
|---|---|---|
| 3 weeks before | Everything works | Normal life. Boars seen near rubbish bins |
| Day 0 | Everything works | Warm, crowded, a happy evening |
| Day 1 | Electricity works | Sirens, blocked roads, first closed shutters |
| Day 3 | No electricity, no phones | Candles, torches, first barricades. Lifts stopped |
| Day 5 | No running water | Buckets, bottles, pots on roofs to catch rain |
| Day 7 | Only fires, candles, and the ferry's own lights | Hordes walk to the port |

Never show street lamps, lit shops, working lifts or phone screens with a signal from Day 3 onward.

---

## 18. Prompt formula

Write prompts as clear sentences, in this order:

1. **Style** (section 19)
2. **Subject:** who or what, doing one exact thing
3. **Place and moment:** Genoa, which street, which day
4. **Camera:** shot, angle, lens feeling
5. **Layers:** near, middle, far
6. **Light:** source, direction, temperature
7. **Colours:** 60 / 30 / 10
8. **Five exact details**
9. **Feeling:** one or two words
10. **Avoid** and **format**

Rules
- One moment, one action, one main light.
- Exact words: "a blue enamel coffee pot", not "kitchen things".
- Most important information first. Remove empty words such as "masterpiece" or "best quality".
- Count important people: "exactly two figures".
- Adapt to the tool: full sentences for tools that understand natural language, shorter phrases for tools that prefer
  keywords. Use the tool's own setting for the image shape. If you're not sure how my tool works, ask me.

---

## 19. Copy blocks

### Style block: put it first in every prompt
```text
Full-colour Japanese manga illustration, like a colour page printed in a dark seinen manga, original design. Hand-drawn
black ink line art with bold rough outlines of varied thickness, dense pen hatching and cross-hatching, solid black ink
shadows, screentone dots in the middle shadows. Flat colours laid over the ink, two-step hard-edged shading, highly
detailed inked backgrounds. One single drawing without panels. Dramatic perspective and huge scale, tall realistic Genoese houses with green
shutters, worn materials, sculpted storm clouds, coloured shadows, strong contrast between warm amber light and cool
teal shadow, one saturated focal point, light printed-paper grain.
```

### Avoid block
```text
black and white, greyscale, sepia, washed-out colours, soft anime film look, digital painting, soft airbrush gradients,
missing ink lines, comic panels, speech balloons, sound effect letters, 3D render, photograph, plastic shine, chibi, cute mascot style,
readable text, logo, watermark, signature, giant defensive walls, medieval German houses, half-timbered houses,
military uniforms, fantasy armour, magic effects, glowing eyes, bright green skin, open wounds, extreme gore,
distorted buildings, duplicated people, extra fingers, extra limbs
```

If the tool has no negative prompt, end with:
"Coloured manga drawing in full colour. No panels, no speech balloons, no text, no logos, no gore, no fantasy elements."

### Mood blocks: add one
```text
NORMAL LIFE: warm ochre, coral and sea blue, low golden sun after rain, busy, noisy, alive.
STRANGE SIGNS: the same warm colours under a slightly green sky, everything normal except one small wrong detail.
THE FALL: fire orange against deep night blue, smoke, rain, tilted camera, rough lines, panic.
AFTER THE FALL: storm teal, wet slate and faded ochre, empty and silent, one small amber light far away.
SAFE MOMENT: small circle of amber candlelight, brown and coral shadows, cold blue rain outside, tired and tender.
LOSS: pale blue morning, soft light, much empty space, one personal object in clear colour.
```

---

## 20. Ready prompts

These are examples and starting points. Generate one only when I ask for its number or subject.
Paste **Style block + prompt + avoid block**. Small details such as the lemons were invented for the images. They are
not official story facts.

**1. The street, before (2:3)**
```text
Salita dell'Ancora, a steep street of long low stone steps in old Genoa, on a busy November afternoon. Low angle from
the bottom, wide lens. Near: a crate of lemons and a sleeping cat on wet stone. Middle: neighbours talking on the
steps, an old man on a chair, colourful laundry between tall ochre and coral houses. Far: green hills under breaking
clouds. Low golden sun from the left after rain, long violet shadows, steps shining like metal. Ochre and coral, with
sea-blue shadows and green shutters. Details: rusty handrail, red brick strip in the steps, football against a door,
one broken shutter, flower pots. Warm, noisy, alive.
```

**2. The street, after (2:3)**
```text
The same steep street and same low camera angle, five days after disaster, nobody visible. Near: spilled lemons and a
broken flower pot on muddy steps. Middle: doors blocked with tables, wet laundry forgotten on the ropes, dark hand
prints on one wall. Far: hills lost in storm mist. Cold green-blue daylight, and one small amber candle in a high
window. Storm teal and wet slate with faded ochre. Details: rusty handrail, red brick strip in the steps, the same
broken shutter, an empty chair, buckets collecting rain. Silent, watched.
```

**3. The boat workshop (16:9)**
```text
A small boat engine workshop on an old stone dock in Genoa at blue hour, seen from inside, wide lens. Near: an outboard
engine in pieces on a scarred workbench. Middle: a man seen from behind, bent over his work, oil on his sleeves. Far:
open wooden doors, black waves and storm clouds. One hanging amber lamp from above, cold blue light from the sea.
Rust, amber and night blue. Details: wrenches in order of size, a small radio, coffee cup on a toolbox, coiled rope,
old batteries. Calm, solitary, precise.
```

**4. The rooftop road (21:9)**
```text
Connected slate rooftops of old Genoa at sunset, four days after disaster, high wide view. Near: a rope tied to a
chimney and a plank crossing a gap. Middle: exactly two tiny figures with backpacks crossing carefully. Far: the port,
smoke and the dark sea. Low orange sun from the right, blue streets far below filled with slow crowd shadows. Slate
blue and orange, one white sheet in the wind. Details: antennas, ladders, gulls, water pots, moss. Beautiful,
dangerous.
```

**5. The horde on the steps (2:3)**
```text
View through half-closed green shutters, high angle: a silent crowd of zombies in ordinary clothes climbs a steep stone
street in the rain. Near: dark shutter frame and one hand holding it still. Middle: a baker in an apron, a port worker
and a woman with one slipper, pale grey skin, clouded eyes, all facing the same sound. Far: dozens of heads fading into
mist, some falling on wet steps. Cold blue light from behind the crowd. Teal and slate, one abandoned red umbrella.
Silent, trapped.
```

**6. The narrow alley (2:3)**
```text
A medieval alley in Genoa barely two metres wide, at dusk, low angle, wide lens. Near: a puddle reflecting amber light.
Middle: one open door with a candle inside. Far: a long human shadow coming from around the corner, its owner unseen.
High coral and ochre walls almost touching, a thin strip of storm sky above. Night blue and coral with one amber
reflection. Details: cables, a small corner shrine, closed metal shop shutter, a dropped set of labelled keys, dripping
pipe. Someone is coming.
```

**7. The dead lift (2:3)**
```text
An old public lift station in Genoa, four days after the electricity failed. Straight view, natural lens. Near: a torn
shopping bag and rolling oranges on old floor tiles. Middle: metal lift doors stuck half open on complete darkness. Far:
the edge of a cable inside the shaft. Cold grey-blue daylight from the entrance behind us, no electric light. Slate and
teal, with orange fruit as the only strong colour. Details: scratched metal, waiting bench, hand print, one umbrella,
dust. Something may be inside.
```

**8. The stranded ferry (21:9)**
```text
Genoa ferry port at night in a violent storm, extreme wide view. Near: abandoned suitcases on a wet dock. Middle: a huge
white ferry trapped at an angle against the dock, its own orange emergency lights turning in the rain. Far: a slow dark
crowd coming from the unlit city. Orange light from the ship against night blue, enormous black waves with dirty foam.
Details: broken rope, empty cars with open doors, bent crane, floating life ring, diagonal rain. Overwhelming.
```

**9. The hills (16:9)**
```text
Wet autumn forest on the hills above Genoa, cold morning, wide view. Near: deep boar tracks in mud and red leaves.
Middle: a closed trail with a simple wooden barrier and an old dry stone wall. Far: the whole colourful city, cranes and
dark sea under heavy clouds. Soft light from the sea, thin mist between the trees. Green-brown and gold with sea blue.
Details: broken branch, moss, blank warning sign, scratched tree bark, distant ferry. Beautiful, slightly wrong.
```

**10. A home for one night (16:9)**
```text
A small old kitchen in Genoa at night, natural lens at table height. Near: mismatched cups and a labelled key. Middle:
coats drying on chairs around a table with two candles, a pot on a small camping stove. Far: windows covered with
blankets, one thin gap showing blue rain. Amber candlelight from the table, deep brown and violet shadows. Details: old
water heater on the wall, bread, child's drawing without words, wet boots, a chair against the door. Tired, tender.
```

**11. The city falls (21:9)**
```text
Genoa seen from the hills at dusk during its last night with electricity, extreme wide view. Near: a silent dog on a
stone wall, looking down. Middle: tall coloured houses descending to the port, several fires, half the districts already
dark. Far: a giant storm above the sea. Orange firelight from below against deep blue sky, leaning columns of smoke, red
lines of blocked cars. Details: moving clouds, one stopped funicular, flashing sirens, gulls flying away, lit windows
going dark. Immense, unstoppable.
```

**12. Main poster (2:3)**
```text
A man with a tool bag and a small girl in an oversized orange sailing jacket, seen from behind, side by side at the top of a steep stone
street in Genoa. Exactly two living people. Near: their dark shapes with a thin rim light. Middle: a silent crowd of
zombies filling the steps below. Far: a stranded ferry shining orange in a violent sea under a gigantic storm cloud.
Teal and slate, with Viola's orange jacket as the strongest colour and the ferry's light as a smaller echo of it. Calm empty sky area at the top for a
title. Small, stubborn, together.
```

### Empty template
```text
[STYLE BLOCK] [Subject and one exact action] in [place], [moment or day]. [Shot, angle, lens]. Near: [...]. Middle:
[...]. Far: [...]. [Main light, source and direction], [small second light]. [60% colour], [30% colour], one accent of
[10% colour]. Details: [five exact objects]. [One or two feeling words]. [AVOID BLOCK] [FORMAT]
```

---

## 21. Quality check before accepting an image

1. Is it clearly a manga drawing: black ink lines, hatching, solid blacks, screentone? Is it in full colour?
2. Do we know it's Genoa: tall houses, green shutters, steps, sea or hills?
3. Is the first look clear in one second, even in black and white?
4. Is there one main light with a clear direction?
5. Is there one exact detail that tells a small story?
6. Do lights and services match the day (section 17)?
7. Do the zombies look like former neighbours, not monsters?
8. Is the image free of secrets, text, existing characters and unplanned faces?
9. Are hands, doors, stairs and perspective correct?

If two or more answers are no, correct the prompt instead of accepting the image.

---

## 22. Fast corrections

| Problem | Add or change |
|---|---|
| Looks like a photo or 3D | "hand-drawn 2D coloured manga, black ink line art, flat two-step shading" |
| Looks like an anime film or a painting | "black ink line art first, flat colours, pen hatching, screentone dots, no soft gradients" |
| Comes out black and white | "full-colour manga colour page, every area coloured", and remove "screentone" if it happens again |
| Comes out as several panels | "one single full-image drawing, no panels, no borders" |
| Too grey | "rich ochre and coral walls, blue-violet shadows, saturated amber focal light" |
| Too clean | "peeling plaster, stains, rust, repaired wood, wet dirty stone" |
| Too cute | "realistic adult proportions, tired faces, heavy shadows, serious drama" |
| Not Genoa | "tall narrow Ligurian houses, green shutters, slate roofs, steep stepped street, sea below" |
| Too crowded | Keep one subject, remove two details, add mist behind |
| Not frightening | Hide half of the threat, remove blood, add one gentle object |
| Zombies look like monsters | "ordinary neighbours in everyday clothes, clouded eyes, slow heavy walk" |
| Wrong number of people | "exactly two figures, nobody else" |

---

## 23. Keep every image consistent

1. First create one **master image** for normal life and one for after the fall. Use both as style references.
2. For each important place, keep one reference image and its list of fixed details.
3. BEFORE and AFTER: same camera, same lens, same buildings. Change only light, objects and damage.
4. Change one thing at a time: light, camera or object.
5. Keep a small log: number, subject, day, tool, final prompt, fixed details, what worked.
6. When characters are approved, make for each one a front, side and back view, five expressions, hands, clothes and
   one important object, before using them in scenes.
