// Every element of the app is made here. In Arabic, its words are translated on the way to the page. In English this file does nothing.
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from "react/jsx-runtime";
import type { ElementType, Key, ReactNode } from "react";
import { arabic, say } from "./say.ts";

type Props = Record<string, unknown> & { children?: ReactNode };
const SPOKEN = ["aria-label", "title", "alt", "placeholder", "aria-valuetext", "aria-description", "aria-roledescription", "label"], plain = (x: unknown): x is string | number => typeof x === "string" || typeof x === "number";
export function inArabic(type: ElementType, props: Props): Props {
  if (type === "style" || type === "script" || type === "textarea" || props.translate === "no") return props;
  const next = { ...props }, kids = props.children;
  if (type === "option" && props.value === undefined && plain(kids)) next.value = kids;
  // My own components may still compare what they get. Only the page itself, and a name that is only read aloud, is translated.
  for (const k of typeof type === "string" ? SPOKEN : ["aria-label"]) if (typeof props[k] === "string") next[k] = say(props[k]);
  if (typeof kids === "string") next.children = say(kids);
  else if (Array.isArray(kids)) {
    // "Chapter {n}" arrives in pieces. The pieces between two elements are one sentence.
    const out: ReactNode[] = []; let run = "", some = false;
    const flush = () => { if (some) out.push(say(run)); run = ""; some = false; };
    if (kids.every((k) => plain(k) || k === null || k === undefined || typeof k === "boolean")) next.children = say(kids.filter(plain).join(""));
    else {
      for (const k of kids as ReactNode[]) { if (plain(k)) { run += k; some = true; } else if (typeof k !== "boolean" && k !== null && k !== undefined) { flush(); out.push(k); } else { flush(); out.push(k); } }
      flush(); next.children = out;
    }
  }
  return next;
}
const single = (type: ElementType, props: Props, key?: Key) => reactJsx(type, arabic ? inArabic(type, props) : props, key as string);
const many = (type: ElementType, props: Props, key?: Key) => {
  if (!arabic) return reactJsxs(type, props, key as string);
  const next = inArabic(type, props);
  return Array.isArray(next.children) ? reactJsxs(type, next, key as string) : reactJsx(type, next, key as string);
};
export { Fragment, single as jsx, many as jsxs };
