// Card positions live in codex/board.json. Never story facts.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Positions } from "./layout.ts";

export type Board = { positions: Positions; folded: string[] };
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

  const load = useCallback(async () => {
    const before = saves.current;
    try {
      const res = await fetch("/api/board").catch(() => null);
      if (!res) { setTrouble("The Workbench server does not answer, so the card positions could not be read. Start it again with npm run dev. Then load this page again."); return; }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      if (saving.current || next.current || saves.current !== before) return; // my newer positions are on their way
      file.current = body;
      setBoard(read(body));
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

  return { board, trouble, save };
}
