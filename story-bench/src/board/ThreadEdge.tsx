import { EdgeLabelRenderer, type Edge, type EdgeProps } from "@xyflow/react";
import { memo } from "react";
import type { Thread } from "./graph.ts";
import type { Box } from "./layout.ts";
import { DASH, hang, LOOK, type Hang } from "./threads.ts";

export type ThreadData = { thread: Thread; fan: number; faded: boolean; named: boolean; /** Sizes of the cards that lie over the ends. A tarp lies under its threads, so it has none. */ over: [Size, Size]; tarps: boolean; avoid: Box[]; /** Not drawn when nobody can read it: that keeps a very large wall quick. */ label: boolean };
type Size = { w: number; h: number } | null;
export type ThreadEdgeType = Edge<ThreadData, "thread">;

const covering = (x: number, y: number, size: Size): Box | null => size && { x: x - size.w / 2, y, ...size };

/** A thread that comes back into view hangs as before. Without this, a large wall works out every curve again and again. */
const known = new WeakMap<Box[], Map<string, ReturnType<typeof hang>>>();
function hangOnce(h: Hang & { avoid: Box[] }, pattern: Parameters<typeof hang>[1]) {
  let mine = known.get(h.avoid);
  if (!mine) known.set(h.avoid, (mine = new Map()));
  const key = [h.a.x, h.a.y, h.b.x, h.b.y, h.from?.w, h.from?.h, h.to?.w, h.to?.h, h.fan, h.loose, pattern].join();
  let done = mine.get(key);
  if (!done) { if (mine.size > 4000) mine.clear(); mine.set(key, (done = hang(h, pattern))); }
  return done;
}

const ThreadEdge = memo(({ id, sourceX, sourceY, targetX, targetY, data }: EdgeProps<ThreadEdgeType>) => {
  if (!data) return null;
  const { thread, fan, faded, named, over, tarps, avoid, label } = data;
  const look = LOOK[thread.kind];
  const color = `var(--color-${thread.blood ? "rust" : look.color})`;
  const width = (thread.blood ? 4 : look.width) * (thread.status === "for-now" ? 0.6 : 1);
  const { paths, middle, tip } = hangOnce({
    a: { x: sourceX, y: sourceY }, b: { x: targetX, y: targetY }, from: covering(sourceX, sourceY, over[0]), to: covering(targetX, targetY, over[1]),
    avoid, fan, loose: thread.status === "open" || thread.kind === "unknown",
  }, look.pattern);
  const d = paths.join("");
  const arrow = !thread.mutual && thread.kind !== "unknown" && thread.status !== "open";
  return (
    <>
      <g className="thread" data-faded={faded} data-tarps={tarps} data-kind={thread.kind} data-id={id} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke="black" strokeOpacity={0.3} strokeWidth={width} transform="translate(2 5)" strokeDasharray={DASH[look.pattern]} />
        <path className={look.pattern === "solid" ? "string drawn" : "string"} pathLength={look.pattern === "solid" ? 1 : undefined} d={d} stroke={color} strokeWidth={width} strokeDasharray={DASH[look.pattern]} />
        {arrow && <path d="M-17-8 0 0-17 8Z" fill={color} transform={`translate(${tip.x} ${tip.y}) rotate(${tip.angle})`} />}
        {look.symbol && (
          <g className="symbol" transform={`translate(${middle.x} ${middle.y})`}>
            <circle r="17" fill="var(--color-hull-deep)" stroke={color} strokeWidth="2" />
            <path d={look.symbol} stroke={color} strokeWidth="1.5" transform="translate(-11 -11) scale(1.375)" />
          </g>
        )}
        <path className="react-flow__edge-interaction" d={d} stroke="transparent" strokeWidth={26} />
      </g>
      {label && <EdgeLabelRenderer>
        <span className="strip" data-named={named} data-faded={faded} data-tarps={tarps} aria-hidden="true" style={{ transform: `translate(-50%, 0) translate(${middle.x}px, ${middle.y + (look.symbol ? 22 : 9)}px)` }}>{thread.label}</span>
      </EdgeLabelRenderer>}
    </>
  );
});
export const edgeTypes = { thread: ThreadEdge };
