import { EdgeLabelRenderer, type Edge, type EdgeProps } from "@xyflow/react";
import { memo, useMemo, type CSSProperties } from "react";
import type { Thread } from "./graph.ts";
import { along, type Route, type Spot } from "./routes.ts";
import { DASH, draw, LOOK } from "./threads.ts";

export type ThreadData = {
  thread: Thread; route: Route; spot: Spot; /** Size of the words on the wall. */ size: number; faded: boolean; named: boolean; tarps: boolean;
  /** Not drawn when nobody can read it: that keeps a very large wall quick. */ label: boolean;
};
export type ThreadEdgeType = Edge<ThreadData, "thread">;

const flat = ({ a, b, c, d }: Route) => [a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y];
/** Nothing that can be seen is different. */
export const sameThread = (p: ThreadData, q: ThreadData): boolean =>
  p.thread === q.thread && p.size === q.size && p.faded === q.faded && p.named === q.named && p.tarps === q.tarps && p.label === q.label
  && p.spot.t === q.spot.t && p.spot.dx === q.spot.dx && p.spot.dy === q.spot.dy && p.spot.free === q.spot.free
  && (p.route === q.route || flat(p.route).every((v, i) => v === flat(q.route)[i]));

const ThreadEdge = memo(({ id, data }: EdgeProps<ThreadEdgeType>) => {
  const shape = useMemo(() => data && draw(data.route, LOOK[data.thread.kind].pattern), [data?.route, data?.thread.kind]);
  if (!data || !shape) return null;
  const { thread, route, spot, size, faded, named, tarps, label } = data;
  const look = LOOK[thread.kind], color = `var(--color-${thread.blood ? "rust" : look.color})`, width = thread.blood ? 4 : look.width;
  const { paths, tip } = shape, d = paths.join(""), p = along(route, spot.t);
  return (
    <>
      <g className="thread" data-faded={faded} data-named={named} data-tarps={tarps} data-kind={thread.kind} data-id={id} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ "--thick": `${width}px` } as CSSProperties}>
        <path className="string" d={d} stroke={color} strokeDasharray={DASH[look.pattern]} />
        {!thread.mutual && thread.kind !== "unknown" && <g transform={`translate(${tip.x} ${tip.y}) rotate(${tip.angle})`}><path className="head" d="M-22-11 0 0-22 11Z" fill={color} /></g>}
        <path className="react-flow__edge-interaction" d={d} stroke="transparent" strokeWidth={26} />
      </g>
      {label && <EdgeLabelRenderer>
        <span className="strip" data-named={named} data-free={spot.free} data-faded={faded} data-tarps={tarps} aria-hidden="true" style={{ "--line": color, fontSize: size, transform: `translate(-50%, -50%) translate(${p.x + spot.dx}px, ${p.y + spot.dy}px)` } as CSSProperties}>
          {look.symbol && <svg viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={look.symbol} /></svg>}{thread.label}
        </span>
      </EdgeLabelRenderer>}
    </>
  );
});
export const edgeTypes = { thread: ThreadEdge };
