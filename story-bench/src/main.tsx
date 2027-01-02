import "./online.ts";
import "@fontsource-variable/big-shoulders/wght.css";
import "@fontsource-variable/big-shoulders-stencil/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/patrick-hand/latin-400.css";
import "./main.css";
// The looks of all screens come at once and always in this order, so that no screen can change another.
import "./people/people.css";
import "./knowledge/knowledge.css";
import "@xyflow/react/base.css";
import "./board/wall.css";
import "./images/images.css";
import "./map/map.css";
import "./drafts/book.css";
import "./drafts/drafts.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Crash } from "./app/Crash.tsx";
import { NotFound } from "./app/NotFound.tsx";
import { openLanguage } from "./i18n/say.ts";

/** Every screen is its own file. A phone loads only the one that I open, and the others quietly afterwards. */
const load = {
  Wall: () => import("./board/Wall.tsx"),
  Desk: () => import("./desk/Desk.tsx"),
  Changes: () => import("./desk/Changes.tsx"),
  Share: () => import("./desk/Share.tsx"),
  Cast: () => import("./people/Cast.tsx"),
  Compare: () => import("./people/Compare.tsx"),
  Dossier: () => import("./people/Dossier.tsx"),
  Timeline: () => import("./time/Timeline.tsx"),
  EventPage: () => import("./time/EventPage.tsx"),
  Arcs: () => import("./time/Arcs.tsx"),
  Drafts: () => import("./drafts/Drafts.tsx"),
  ToolWall: () => import("./objects/ToolWall.tsx"),
  WeaponPage: () => import("./objects/WeaponPage.tsx"),
  Creatures: () => import("./objects/Creatures.tsx"),
  CreaturePage: () => import("./objects/CreaturePage.tsx"),
  Gallery: () => import("./images/Gallery.tsx"),
  Atlas: () => import("./map/Atlas.tsx"),
  Groups: () => import("./knowledge/Groups.tsx"),
  Rules: () => import("./knowledge/Rules.tsx"),
  Clues: () => import("./knowledge/Clues.tsx"),
  Questions: () => import("./knowledge/Questions.tsx"),
  Papers: () => import("./knowledge/Papers.tsx"),
  EntityList: () => import("./app/EntityList.tsx"),
};
const router = createBrowserRouter([{ errorElement: <Crash />, hydrateFallbackElement: <p role="status" className="p-8">Opening the story data…</p>, children: [
  { path: "/", lazy: async () => ({ Component: (await load.Wall()).Wall }) },
  { path: "/desk", lazy: async () => ({ Component: (await load.Desk()).Desk }) },
  { path: "/changes", lazy: async () => ({ Component: (await load.Changes()).Changes }) },
  { path: "/share", lazy: async () => ({ Component: (await load.Share()).Share }) },
  { path: "/people", lazy: async () => ({ Component: (await load.Cast()).Cast }) },
  { path: "/people/compare", lazy: async () => ({ Component: (await load.Compare()).Compare }) },
  { path: "/people/:id", lazy: async () => ({ Component: (await load.Dossier()).Dossier }) },
  { path: "/time", lazy: async () => ({ Component: (await load.Timeline()).Timeline }) },
  { path: "/events/:id", lazy: async () => ({ Component: (await load.EventPage()).EventPage }) },
  { path: "/arcs", lazy: async () => ({ Component: (await load.Arcs()).Arcs }) },
  { path: "/chapters", lazy: async () => ({ Component: (await load.Arcs()).OldChapters }) },
  { path: "/drafts", lazy: async () => ({ Component: (await load.Drafts()).Drafts }) },
  { path: "/drafts/:n", lazy: async () => ({ Component: (await load.Drafts()).Drafts }) },
  { path: "/drafts/:n/:view", lazy: async () => ({ Component: (await load.Drafts()).Drafts }) },
  { path: "/weapons", lazy: async () => ({ Component: (await load.ToolWall()).ToolWall }) },
  { path: "/weapons/:id", lazy: async () => ({ Component: (await load.WeaponPage()).WeaponPage }) },
  { path: "/creatures", lazy: async () => ({ Component: (await load.Creatures()).Creatures }) },
  { path: "/creatures/:id", lazy: async () => ({ Component: (await load.CreaturePage()).CreaturePage }) },
  { path: "/images", lazy: async () => ({ Component: (await load.Gallery()).Gallery }) },
  { path: "/map", lazy: async () => ({ Component: (await load.Atlas()).Atlas }) },
  { path: "/groups", lazy: async () => ({ Component: (await load.Groups()).Groups }) },
  { path: "/groups/:id", lazy: async () => ({ Component: (await load.Groups()).GroupPage }) },
  { path: "/rules", lazy: async () => ({ Component: (await load.Rules()).Rules }) },
  { path: "/clues", lazy: async () => ({ Component: (await load.Clues()).Clues }) },
  { path: "/twists/:id", lazy: async () => ({ Component: (await load.Clues()).TwistPage }) },
  { path: "/questions", lazy: async () => ({ Component: (await load.Questions()).ReaderQuestions }) },
  { path: "/undecided", lazy: async () => ({ Component: (await load.Questions()).Undecided }) },
  { path: "/decisions", lazy: async () => ({ Component: (await load.Papers()).Decisions }) },
  { path: "/love", lazy: async () => ({ Component: (await load.Papers()).LoveStories }) },
  { path: "/love/:id", lazy: async () => ({ Component: (await load.Papers()).LovePage }) },
  { path: "/distant", lazy: async () => ({ Component: (await load.Papers()).Distant }) },
  { path: "/notebook", lazy: async () => ({ Component: (await load.Papers()).Notebook }) },
  { path: "/list", lazy: async () => ({ Component: (await load.EntityList()).EntityList }) },
  { path: "*", element: <NotFound /> },
] }]);
await openLanguage();
createRoot(document.getElementById("root")!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);
// When the first screen stands, the others follow one by one. Not on a connection that should save data.
const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
if (!saves) addEventListener("load", () => { const rest = Object.values(load), next = () => { const one = rest.shift(); if (one) void one().catch(() => undefined).then(() => setTimeout(next, 150)); }; setTimeout(next, 2500); });
