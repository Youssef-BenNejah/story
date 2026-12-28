import { lazy, type ComponentType, type ReactNode } from "react";

/** Loads a 3D view only when a page needs it. If it cannot be loaded, the drawing stands in, and the page stays. */
export function load3D<P extends { fallback: ReactNode }>(get: () => Promise<ComponentType<P>>) {
  return lazy(async (): Promise<{ default: ComponentType<P> }> => {
    try { return { default: await get() }; }
    catch { return { default: ({ fallback }: P) => <div className="stage-flat"><p role="status">The 3D view could not be loaded, so this is the drawing. Reload the page to try again.</p>{fallback}</div> }; }
  });
}
