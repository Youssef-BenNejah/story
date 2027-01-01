import { create } from "zustand";
/** What the mouse or the keyboard is on. It lives apart, so that only one house and one name are drawn again. */
export const useHover = create<{ id: string | null }>(() => ({ id: null }));
export const hover = (id: string | null) => { if (useHover.getState().id !== id) useHover.setState({ id }); };
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
