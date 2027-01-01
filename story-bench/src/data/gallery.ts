// Which pictures belong to a chapter, and who is in them. The codex is already filtered by visibility.ts.
import { nameOf, type Person } from "./people.ts";
import type { Codex } from "./schema.ts";
import type { Fact } from "./selectors.ts";

type Picture = Codex["places"][number]["images"][number];
export type Scene = { place: Codex["places"][number]; image: Picture; people: { person: Person; how: Fact }[] };

/** "14, 17, 20-22" starts on page 14. A picture without pages comes first: it is the opening view. */
const firstPage = (s: Scene) => Number(/\d+/.exec(s.image.onPages ?? "")?.[0] ?? 0);

/** The pictures of one chapter in the order of its pages. `null`: pictures that no chapter uses yet. */
export function scenesOf(codex: Codex, chapter: number | null): Scene[] {
  const people = new Map(codex.characters.filter((c) => !c.sample).map((c) => [c.id, c]));
  return codex.places.filter((p) => !p.sample).flatMap((place) => place.images
    .filter((i) => (chapter === null ? i.chapters.length === 0 : i.chapters.includes(chapter)))
    .map((image) => ({ place, image, people: image.people.flatMap((x) => { const person = people.get(x.characterId); return person && x.how ? [{ person, how: x.how }] : []; }) })))
    .sort((a, b) => firstPage(a) - firstPage(b));
}

export const chaptersWithPictures = (codex: Codex): number[] => [...new Set(codex.places.flatMap((p) => (p.sample ? [] : p.images.flatMap((i) => i.chapters))))].sort((a, b) => a - b);

/** Everybody with a picture of their own who is in these scenes, in the order of the cast. */
export function facesOf(codex: Codex, scenes: Scene[]): Person[] {
  const here = new Set(scenes.flatMap((s) => s.people.map((p) => p.person.id)));
  return codex.characters.filter((c) => here.has(c.id) && c.images.length > 0);
}

export const pictureName = (s: Scene) => `${nameOf(s.place)}: ${s.image.alt}`;
