import { Fragment, jsxDEV as reactDev } from "react/jsx-dev-runtime";
import type { ElementType } from "react";
import { inArabic } from "./jsx-runtime.ts";
import { arabic } from "./say.ts";

type Dev = (type: ElementType, props: Parameters<typeof inArabic>[1], key: string | undefined, many: boolean, source: unknown, self: unknown) => unknown;
export const jsxDEV: Dev = (type, props, key, many, source, self) => {
  const next = arabic ? inArabic(type, props) : props;
  return (reactDev as unknown as Dev)(type, next, key, many && Array.isArray(next.children), source, self);
};
export { Fragment };
