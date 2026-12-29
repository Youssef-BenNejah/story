// Card positions live in codex/board.json. Never story facts.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Positions } from "./layout.ts";

export type Board = { positions: Positions; folded: string[] };
/** What one step changed, as it was before. A card without a place had none: it waited on the shelf. */
type Step = { places: [string, Positions[string] | undefined][]; folded: string[] | null; tidied: boolean };
export type Undone = { ids: string[]; tidied: boolean };
type Saved = { positions?: Record<string, [number, number]>; folded?: string[]; [other: string]: unknown };

function read(saved: Saved): Board {
  const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  return {
    positions: Object.fromEntries(Object.entries(saved.positions ?? {}).filter(([, v]) => isPair(v)).map(([id, [x, y]]) => [id, { x, y }])),
    folded: Array.isArray(saved.folded) ? saved.folded.filter((id) => typeof id === "string") : [],
  };
}

export function useBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const file = useRef<Saved>({});
  const next = useRef<Board | null>(null);
  const saving = useRef(false);
  const saves = useRef(0);
  const now = useRef<Board | null>(null); // the newest board, also before the next drawing
  const steps = useRef<Step[]>([]), moved = useRef(false);

  const load = useCallback(async () => {
    const before = saves.current;
    try {
      const res = await fetch("/api/board").catch(() => null);
      if (!res) { setTrouble("The Workbench server does not answer, so the card positions could not be read. Start it again with npm run dev. Then load this page again."); return; }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      if (saving.current || next.current || saves.current !== before) return; // my newer positions are on their way
      file.current = body;
      now.current = read(body);
      setBoard(now.current);
      setTrouble(null);
    } catch {
      // Without the saved positions, a new save would replace them. So nothing is saved.
      setTrouble("The card positions in board.json could not be read. Nothing will be saved until that file is repaired. Then load this page again.");
    }
  }, []);

  useEffect(() => {
    void load();
    const events = new EventSource("/api/events");
    events.onmessage = (e) => { if (JSON.parse(e.data).file === "board.json") void load(); };
    return () => events.close();
  }, [load]);

  const save = useCallback(async (changed: Board) => {
    saves.current++;
    now.current = changed;
    setBoard(changed);
    next.current = changed;
    if (saving.current) return;
    saving.current = true;
    try {
      while (next.current) {
        const { positions, folded } = next.current;
        next.current = null;
        const whole: Saved = { ...file.current, positions: Object.fromEntries(Object.entries(positions).map(([id, p]) => [id, [Math.round(p.x), Math.round(p.y)]])), folded };
        const res = await fetch("/api/board", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(whole), keepalive: true });
        if (!res.ok) throw new Error();
        file.current = whole;
      }
      setTrouble(null);
    } catch {
      setTrouble("The new card positions could not be saved. Check that the Workbench is still running, then move a card again.");
    } finally { saving.current = false; }
  }, []);

  /** Saves what I moved or folded, and remembers how it was. */
  const change = useCallback((changed: Board, tidied = false) => {
    const old = now.current;
    if (old) {
      const at = (b: Board, id: string) => { const p = b.positions[id]; return p && `${Math.round(p.x)} ${Math.round(p.y)}`; };
      const places = [...new Set([...Object.keys(old.positions), ...Object.keys(changed.positions)])].filter((id) => at(old, id) !== at(changed, id)).map((id): Step["places"][number] => [id, old.positions[id]]);
      const folded = old.folded.join() === changed.folded.join() ? null : old.folded;
      if (places.length > 0 || folded) { steps.current.push({ places, folded, tidied }); moved.current = true; if (steps.current.length > 100) steps.current.shift(); }
    }
    void save(changed);
  }, [save]);
  /** Takes the last step back. Null: nothing was moved here. "empty": every step is taken back already. No ids: a group was folded or opened. */
  const undo = useCallback((): Undone | "empty" | null => {
    const step = steps.current.pop(), old = now.current;
    if (!step || !old) return moved.current ? "empty" : null;
    const positions = { ...old.positions };
    for (const [id, p] of step.places) if (p) positions[id] = p; else delete positions[id];
    void save({ positions, folded: step.folded ?? old.folded });
    return { ids: step.places.map(([id]) => id), tidied: step.tidied };
  }, [save]);

  return { board, trouble, save, change, undo };
}
