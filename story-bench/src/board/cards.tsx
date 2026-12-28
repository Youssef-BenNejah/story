import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { memo, type CSSProperties } from "react";
import type { Viewer } from "../data/visibility.ts";
import { tiltOf } from "../ui/Card.tsx";
import { FactLine, SecrecyNote } from "../ui/FactLine.tsx";
import { Print } from "../ui/Print.tsx";
import { Stamp } from "../ui/Stamp.tsx";
import type { Card } from "./graph.ts";

export type CardData = { card: Card; viewer: Viewer; faded: boolean; focused: boolean; /** Compare: the reader does not know this. */ unseen?: boolean; /** Tarps: how many members, and whether they are folded away. */ members: number; folded: boolean; /** The writer changed it, and I have not opened it yet. */ fresh?: boolean };
export type CardNode = Node<CardData, "photo" | "tag" | "tarp">;
export type SignNode = Node<Record<string, never>, "sign">;

/** Threads are tied here. Both ends of a thread can use the same pin. */
const Pin = ({ color, fresh = false }: { color?: string; fresh?: boolean }) => (
  <>
    <Handle type="source" position={Position.Top} isConnectable={false} className="tie" />
    <Handle type="target" position={Position.Top} isConnectable={false} className="tie" />
    {color && <span className="pin" data-fresh={fresh} aria-hidden="true" style={{ "--pin": `var(--color-${color})` } as CSSProperties} />}
  </>
);

const Photo = memo(({ data: { card, viewer, faded, focused, unseen, fresh } }: NodeProps<CardNode>) => (
  <div className="photo hung" data-unseen={unseen} data-status={card.status} data-life={card.life} data-faded={faded} data-focused={focused} style={{ "--tilt": `${tiltOf(card.id)}deg` } as CSSProperties}>
    <Print life={card.life} figure={card.figure} image={card.image} />
    <h3 className="title">{card.title}</h3>
    <div className="near line"><FactLine fact={card.line} viewer={viewer} /></div>
    <div className="marks"><Stamp status={card.status} /><span className="near"><SecrecyNote reveal={card.reveal} viewer={viewer} /></span></div>
    <Pin color="coral" fresh={fresh} />
  </div>
));

const Tag = memo(({ data: { card, viewer, faded, focused, unseen, fresh } }: NodeProps<CardNode>) => (
  <div className="tag hung" data-unseen={unseen} data-status={card.status} data-faded={faded} data-focused={focused} style={{ "--tilt": `${tiltOf(card.id)}deg` } as CSSProperties}>
    <div className="tag-face">
      <h3 className="title">{card.title}</h3>
      {card.date && <p className="date">{card.date}</p>}
      <div className="near line"><FactLine fact={card.line} viewer={viewer} /></div>
      <div className="marks"><Stamp status={card.status} /></div>
    </div>
    <Pin color="orange" fresh={fresh} />
  </div>
));

const Tarp = memo(({ data: { card, faded, focused, folded, fresh } }: NodeProps<CardNode>) => (
  <div className="tarp" data-status={card.status} data-faded={faded} data-focused={focused} data-folded={folded}>
    <Pin color="foam" fresh={fresh} />
  </div>
));

/** The name is painted over the threads, so that a thread never makes it unreadable. */
export const TarpSign = memo(({ data: { card, viewer, faded, members, folded }, x, y, width }: { data: CardData; x: number; y: number; width: number }) => (
  <div className="tarp-sign" data-faded={faded} style={{ transform: `translate(${x}px, ${y}px)`, width }}>
    <h3 className="tarp-name">{card.title}</h3>
    <div className="marks">
      <Stamp status={card.status} />
      {folded && <span className="count">{members === 1 ? "1 member" : `${members} members`}</span>}
      {members === 0 && <span className="near line"><FactLine fact={card.line} viewer={viewer} /></span>}
    </div>
  </div>
));

const Sign = () => <p className="shelf-sign">New: drag these to the wall</p>;

export const nodeTypes = { photo: Photo, tag: Tag, tarp: Tarp, sign: Sign };
