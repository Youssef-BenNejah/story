// The address of a picture. A small place on the screen gets a small copy; the full picture is for looking at it large.
/** The shorter side of each copy, in points. */
export const SIZES = [120, 300, 600] as const;
export type Size = (typeof SIZES)[number];
export const full = (src: string) => `/api/images/${src}`;
export const small = (src: string, size: Size) => `/api/small/${size}/${src}.webp`;
