import { useEffect, useRef } from "react";
import type { Lesson } from "../data/lessons.ts";

/** An animated lesson, on the page it belongs to. The address can name a lesson and a step, so that other pages can point at one: `?lesson=missing-part.4`. */
export function LessonFrame({ lesson, changed, wanted, author }: { lesson: Lesson; changed: string[]; wanted: string | null; author: boolean }) {
  const box = useRef<HTMLElement>(null), [name, asked = "1"] = (wanted ?? "").split("."), here = name === lesson.id, at = here && /^[1-9]$/.test(asked) ? asked : "1";
  const show = () => { if (here) box.current?.scrollIntoView(); };
  useEffect(show, [here, at]); // and again when the lesson is there, because the 3D view above it may have changed its height
  return (
    <section ref={box} className="mt-14 scroll-mt-4" aria-labelledby={lesson.id}>
      <h3 id={lesson.id} className="sign">{lesson.title}</h3>
      <p className="mt-1 mb-5 text-xl">{lesson.question}</p>
      {author && changed.length > 0 && <p role="status" className="mb-4">The story changed after this lesson was made. Now it says: {changed.map((t) => `“${t}”`).join(", ")}</p>}
      <iframe key={at} className="lesson-frame" title={lesson.title} src={`/iso/${lesson.id}.html#/${lesson.id}/${at}`} loading="lazy" onLoad={show} sandbox="allow-scripts" />
      {author && <p className="mt-2 text-steel">{lesson.drawing}</p>}
    </section>
  );
}
