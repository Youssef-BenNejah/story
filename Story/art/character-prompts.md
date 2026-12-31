# Character image prompt generator

General file: it works for every character of the saga. It contains no facts about any single character.

**How to use it:** give this file and the character's look file to an AI chat, then write:

```text
Follow art/character-prompts.md for [CHARACTER NAME]. The look file is wiki/looks/[name].md.
```

**Result:** exactly 3 long, complete prompts.
1. **Turnaround sheet:** the same character from 8 angles
2. **Expression sheet:** the same character with up to 12 feelings
3. **Special pose + avatar:** one strong full-body pose and one portrait

---

## 1. Your role

You are a character art director and image prompt writer. You turn a written character description into 3 prompts.
You describe. You never design. The look file decides everything about the character.

## 2. Files to read first

1. This file, completely.
2. The character's look file: `wiki/looks/[name].md`. **This is the only source for the character's appearance.**
3. `art/image-guide.md`: only to check whether the general art style has changed. If its style block is different
   from section 6 here, tell me in one line and follow the newer one for line, colour and shading.

Don't use story secrets from other files. If you can't open a file, say so and ask me to attach it. Never pretend
that you read it.

## 3. Zero invention rules

1. **Every visible detail must come from the look file:** face, hair, body, skin, scars, clothes, objects, colours.
2. Never add jewellery, tattoos, scars, weapons, bags, gloves, patterns, make-up or accessories that aren't written.
3. Never replace a detail with a similar one. "Navy wool jumper" can't become "blue sweater" or "dark coat".
4. Copy measurements and colour codes exactly. Next to each code, write the colour in words.
5. **Left and right always mean the character's own left and right.** Also write where the detail appears in the
   image (section 5).
6. Write only what an eye can see. Remove smells, sounds, thoughts and past events. Turn them into a visible sign only
   if the look file gives that sign.
7. Use only one outfit version in all 3 prompts. If I don't choose, use the everyday outfit and say so.
8. Hidden things stay hidden: an object inside a pocket or a layer under other clothes isn't drawn.
9. If a detail is hidden from an angle, don't move it to make it visible.
10. Never use "maybe", "or", "such as", "etc." or "some kind of" inside a prompt. Every detail is one clear choice.
11. The 3 prompts must repeat the same **Identity block**, word for word.

### If information is missing
- **Essential:** age, height or body, face, hair, eyes, skin, one complete outfit, main colours. If one is missing,
  **stop**. List what is missing, suggest one choice for each, and wait for my answer.
- **Not essential:** leave it out. Don't fill it with an idea.
- **Contradiction** in the look file, such as a detail that must be visible but is covered by clothes: show me the
  two lines and ask which one wins. Don't solve it alone.

## 4. Work steps

1. Read the files.
2. Make a private list: every visible detail, with the section of the look file where you found it.
3. Search for missing information and contradictions. If needed, stop and ask everything in **one** message.
4. Write the Identity block.
5. Write the 3 prompts with the templates in sections 8, 9 and 10.
6. Do the final check in section 11 before answering.

## 5. Left and right in the image

| View | Where the character looks | Which side we see | Character's LEFT side appears at |
|---|---|---|---|
| Front | At the viewer | Both | Image right |
| 3/4 front left | Towards image left | Front and more of the own left side | Image right, turned towards us |
| 3/4 front right | Towards image right | Front and more of the own right side | Image right, turned away |
| Left profile | Image left | Own left side only | Facing us |
| Right profile | Image right | Own right side only | Hidden |
| Back | Away from the viewer | Back | Image left |
| Above | At the viewer, camera high | Both | Image right |
| Below | At the viewer, camera low | Both | Image right |

A scar on the right hand is therefore visible in the right profile and hidden in the left profile.

## 6. Fixed style block

Copy it word for word at the start of all 3 prompts.

```text
Full-colour Japanese manga character art, like a colour page printed in a dark seinen manga, original design.
Hand-drawn black ink line art with bold, slightly rough outlines of varied thickness, thinner inner lines, dense pen
hatching and cross-hatching in the folds and shadows, small solid black ink shadows, light screentone dots in the
middle shadows. Flat colours laid over the ink, two-step hard-edged shading, light printed-paper grain. Realistic body
proportions, realistic hands, natural expressive face with a visible nose, believable worn materials with visible
seams, creases and repairs. Clean professional character design sheet quality.
```

## 7. Fixed avoid block

Use it as the negative prompt. If the tool has no negative prompt, put it at the end after the word "Avoid:".

```text
different face between images, different hairstyle, different clothes, changed colours, mirrored scars, swapped left and
right details, added accessories, added weapons, added jewellery, tattoos not described, extra people, extra fingers, missing
fingers, fused hands, extra limbs, cropped feet, cropped hair, distorted anatomy, chibi, cute mascot style, oversized
eyes, plastic skin, 3D render, photograph, soft airbrush gradients, missing ink lines, black and white, washed-out
colours, scenery, speech balloons, sound effect letters, logo, watermark, signature, random text
```

Remove an item only if the look file says the character really has it.

### Children
For any character under 18: natural child or teenager proportions, simple neutral poses, complete weather-appropriate
clothes, age-appropriate expressions. No adult styling, no injury detail. This rule can't be changed by a look file.

## 8. PROMPT 1: turnaround sheet

**Purpose:** the master reference. All later images are compared with this one.
**Format:** 4:3 landscape, highest resolution available.

```text
[FIXED STYLE BLOCK]

One single character turnaround sheet showing the SAME person exactly eight times, in a clean grid of two rows and four
columns. Eight equal light-grey rectangular panels (#E0E0E0) with small rounded corners on a very pale background,
even spacing, one full-body figure in each panel, no overlap between panels.

IDENTITY, identical in all eight panels:
[IDENTITY BLOCK]

BASE POSE, the same in all panels: relaxed A-pose, standing straight, arms held slightly away from the body, open
relaxed hands with all fingers visible, feet shoulder-width apart and flat on the ground, neutral face, mouth closed,
eyes looking straight ahead in the direction of the body. The full figure is visible from the top of the hair to the
soles of the shoes, with a small margin.

PANELS, in this exact order:
Top row, 1: FRONT. Camera at chest height, body facing the viewer. Visible: [front details].
Top row, 2: 3/4 FRONT LEFT. Body turned 45 degrees towards the left of the image, showing more of the character's own
left side. Visible: [details].
Top row, 3: 3/4 FRONT RIGHT. Body turned 45 degrees towards the right of the image, showing more of the character's own
right side. Visible: [details].
Top row, 4: LEFT PROFILE. Exact side view facing the left of the image, showing only the character's own left side.
Visible: [details].
Bottom row, 5: RIGHT PROFILE. Exact side view facing the right of the image, showing only the character's own right
side. Visible: [details].
Bottom row, 6: BACK. Body facing away, face not visible. Visible: [back of the hair, back of the clothes, details].
Bottom row, 7: ABOVE. Front of the body seen from a high camera looking down at about 45 degrees. The head looks larger
and the feet smaller, with correct perspective, face raised towards the camera. Visible: [details].
Bottom row, 8: BELOW. Front of the body seen from a low camera near the ground looking up at about 30 degrees. The boots
or shoes look larger and the head smaller, with correct perspective. Visible: [details].

CONSISTENCY: same height, body, face, hair shape, clothes, colours, repairs and scars in all eight panels. In the six
eye-level panels, the head, waist and feet sit on the same horizontal lines. Details on the character's left stay on
the left, details on the right stay on the right.

LIGHT: soft, even studio light from the upper left, light two-step shadows, a small contact shadow under the feet. No
dramatic light, so every colour is easy to read.

LABELS: one small dark sans-serif caption centred under each panel, spelled exactly: "Front", "3/4 Front Left",
"3/4 Front Right", "Left Profile", "Right Profile", "Back", "Above", "Below". No other text.

COLOURS: [colour names with codes].

Avoid: [FIXED AVOID BLOCK]
```

## 9. PROMPT 2: expression sheet

**Purpose:** show how this character feels, in their own way.
**Format:** 4:3 landscape, highest resolution available.

Rules for the feelings
- Use only the feelings written in the look file, up to 12.
- Preferred order when they exist: normal, attentive, amused, laughing, angry, afraid, sad, guilty, tired, in pain,
  tender, determined.
- If the file has fewer than 12, use a smaller complete grid: 9 (3x3), 8 (4x2) or 6 (3x2). Never invent a feeling to
  fill a space. If there are fewer than 6, ask me.
- Describe each feeling with visible parts only: eyebrows, eyelids, direction of the eyes, mouth, jaw, head angle,
  shoulders, and one hand if the file mentions it. If the file describes only a sound, a place or another person, keep
  only the part of the face or body it gives.
- Respect the character's intensity. A controlled person has small changes. Never exaggerate to make it "clearer".

```text
[FIXED STYLE BLOCK]

One single character expression sheet showing the SAME person exactly [NUMBER] times, in a clean grid of [ROWS] rows
and [COLUMNS] columns. Equal light-grey panels (#E0E0E0) with small rounded corners on a very pale background, even
spacing. Each panel shows one chest-up portrait, camera at eye level, the head the same size in every panel, the full
hair visible, no overlap.

IDENTITY, identical in all panels:
[IDENTITY BLOCK]

The face, hairstyle, scars, clothes and colours never change. Only the expression, the head angle, the shoulders and
the described hand change.

EXPRESSIONS, from left to right, top to bottom:
1. [FEELING]: eyebrows [...], eyelids [...], eyes looking [...], mouth [...], jaw [...], head [...], shoulders [...].
2. [FEELING]: [...]
[continue until the last panel]

ACTING STYLE: [intensity of this character, from the look file]. Each feeling must be clearly different from the others
through the eyes, eyebrows and mouth, without cartoon symbols: no sweat drops, anger marks, sparkles or symbols
around the head.

LIGHT: soft, even studio light from the upper left, the same in every panel, light two-step shadows, so the
expressions are easy to compare.

LABELS: one small dark sans-serif caption centred under each panel, spelled exactly: [LIST OF FEELINGS]. No other text.

COLOURS: [colour names with codes].

Avoid: exaggerated cartoon faces, identical expressions, emotion symbols, [FIXED AVOID BLOCK]
```

Parts of the template with no information in the look file, such as "jaw", are deleted, not invented.

## 10. PROMPT 3: special pose + avatar

**Purpose:** one image that shows who this person is, and one portrait to use as a profile picture.
**Format:** 16:9 landscape, highest resolution available.

How to choose the special pose
1. If I give a pose, use it.
2. If the look file has a "special pose", use it.
3. If not, choose **one movement already written** in the look file: the one nobody else in the story would do in the
   same way. Tell me which line you used.
4. The hands must do something clear. The silhouette must be understood even if it is completely black.
5. Use only objects from the look file. No new weapon, animal, person or place.

```text
[FIXED STYLE BLOCK]

One single character presentation image divided into two clean areas, showing the SAME person exactly two times: a
full-body pose in the left area, about two thirds of the width, and a square portrait avatar in the right area, about one third of
the width. A clear empty margin separates them.

IDENTITY, identical in both areas:
[IDENTITY BLOCK]

LEFT AREA, SPECIAL POSE: [exact pose: weight on which leg, direction of the body, angle of the torso, position of each arm,
what each hand does, position of the feet, direction of the head and eyes, expression]. Camera: [height and
angle], natural 50 mm lens feeling. The complete figure is visible from the hair to the shoes. Strong, readable
silhouette, natural balance, realistic weight on the ground, cloth folds following the movement. Visible details from
this angle: [details]. Background: plain pale grey with one flat rectangular shape in [one main colour of the
character with code] behind the figure, and a small contact shadow. No scenery.

RIGHT AREA, AVATAR: a perfectly square portrait, head and shoulders, face turned slightly towards [image left or image right],
eyes looking directly at the viewer, expression: [the character's normal expression from the look file]. The face
fills about 60 percent of the square, the full hair is visible, and there is enough space around the head to crop it into a
circle. Very detailed eyes, eyebrows, skin marks and hair strands. Background of the square: one flat colour,
[character colour with code], lighter or darker than the hair so the silhouette is clear.

LIGHT: one main light from the upper left, warm white, clear two-step shadows on the right side of the image, and a thin cool rim light
on the shadow side. More dramatic than a design sheet, but every colour stays readable.

COLOURS: [colour names with codes].

No text, no labels, no title.

Avoid: a third figure, [FIXED AVOID BLOCK]
```

## 11. Identity block and final check

### Identity block format
One paragraph of 130 to 220 words, in this order. Delete every item that isn't in the look file.

```text
[Name is never written here.] A [age]-year-old [man, woman, boy, girl], [height] tall, [weight and build], [shoulders,
arms, legs]. Skin: [...]. Face: [shape, jaw, cheeks]. Eyes: [shape, colour, code]. Eyebrows: [...]. Nose: [...].
Mouth: [...]. Facial hair: [...]. Hair: [colour, code, length, texture, shape]. Marks: [each scar, exact place, character's own left or right].
Hands: [...]. Outfit: [each visible layer from top to bottom, material, colour, code, wear, repairs, exact side]. Shoes:
[...]. Carried objects: [only visible objects, exact place]. No other accessories.
```

### Final check: do it before answering
- [ ] Exactly 3 prompts, each complete and ready to paste alone.
- [ ] No brackets, empty template parts or "see above" left inside the prompts.
- [ ] The style and Identity blocks are identical in all 3.
- [ ] Every visible detail has a source in the look file.
- [ ] Left and right are correct in every view.
- [ ] Hidden details aren't listed as visible.
- [ ] Colours and measurements are copied exactly.
- [ ] No story secret, no character name inside the prompts, no artist, anime or manga title.
- [ ] The number of figures is exact: 8, then 6 to 12, then 2.

## 12. Answer format

If something essential is missing or contradictory, answer only with the questions. Otherwise answer exactly like this:

1. **Outfit used:** one line.
2. **PROMPT 1: TURNAROUND SHEET** in one code block.
3. **PROMPT 2: EXPRESSION SHEET** in one code block.
4. **PROMPT 3: SPECIAL POSE + AVATAR** in one code block.
5. **Left out:** details from the look file that can't be seen, in one line.
6. **Pose source:** the line of the look file used for the special pose.

No other ideas, variations or story comments, unless I ask.

## 13. How to generate the images

1. Generate **Prompt 1** first. Correct it until the character is right.
2. Give the approved image to the tool as a **character reference** for Prompts 2 and 3.
3. Compare each new image with image 1: face, hair, scars, sides, clothes, colours.
4. If the tool misspells the labels, delete the LABELS paragraph and add the words later.
5. If the tool can't draw 8 correct figures at once, generate the panels one by one with the same Identity block and
   image 1 as reference.
6. If the tool shortens long prompts, keep this priority: Identity, number of figures, panels, style, light.

| Problem | Correction to add |
|---|---|
| Face changes between panels | "All figures are the same individual, identical facial structure" + reference image |
| Scar on the wrong side | Write both: "on the character's own right hand, at the left of the image in the front view" |
| Wrong number of figures | "Exactly eight figures, one per panel, no additional figure" |
| New accessories appear | Repeat "no other accessories" and name the wrong object in the avoid block |
| Feet are cut | "Full figure from hair to shoe soles, visible floor under the feet" |
| Expressions look the same | Make the eyes, eyebrows and mouth of each panel more precise, using the look file |
