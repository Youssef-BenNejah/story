// Puts a lesson in the clothes of the wall: its colours, its fonts, and none of the course furniture around it.
//   node scripts/lesson.mjs <index.html made by iso-explainer> <lesson name>   ->  public/iso/<lesson name>.html
import fs from "node:fs";
const [input, name] = process.argv.slice(2);
if (!input || !/^[a-z0-9-]+$/.test(name ?? "")) { console.error("usage: node scripts/lesson.mjs <index.html> <lesson-name>"); process.exit(2); }
const token = Object.fromEntries([...fs.readFileSync("src/tokens.css", "utf8").matchAll(/--color-([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const font = (pkg, file, family) => `@font-face{font-family:"${family}";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${file}`).toString("base64")}) format("woff2")}`;
const { sail, ink, hull, steel, foam, signal } = token, soft = token["ink-soft"], deep = token["hull-deep"], line = `color-mix(in srgb, ${steel} 75%, ${sail})`;
const css = `
${font("atkinson-hyperlegible-next", "atkinson-hyperlegible-next-latin-wght-normal.woff2", "Read")}
${font("big-shoulders", "big-shoulders-latin-wght-normal.woff2", "Title")}
:root{--paper:${sail};--paper-2:${sail};--sheet:${sail};--card:${sail};--stage:${sail};--raised:${sail};--line:${line};--line-soft:${line};--line-strong:${steel};--field:${steel};
--ink:${ink};--ink-2:${ink};--muted:${soft};--muted-2:${soft};--green:${hull};--green-ink:${sail};--green-dot:${hull};--mint:${foam};--done:${steel};--violet:${foam};--violet-ink:${ink};--sand:${steel};
--amber:${signal};--amber-ink:${ink};--red:${signal};--red-ink:${ink};--blue:${foam};--blue-ink:${ink};--drop:transparent;--drop-2:transparent;--pop-shadow:none;--card-shadow:none;--radius:0;--font:"Read",Verdana,sans-serif;color-scheme:light}
:root *{border-radius:0!important;box-shadow:none!important}
body{font-size:17px;line-height:1.5}
.spot,.moved,.window:after,.topbar,.sidebar,.drawer-backdrop,.lesson-head,.stage__hud,.stage__legend,.goals,.guide__hint,.speak,.tool--expand,.stage-grid,.palette,.toast,.callout__icon,.timeline__head{display:none!important}
.window{grid-template-rows:minmax(0,1fr)!important;background:${sail}}
.body{grid-template-columns:minmax(0,1fr) minmax(20rem,26rem)!important}
.sheet{margin:0!important;padding:0!important;border:0;background:${sail}}
.stage{margin:0;border:0}.stage__canvas{inset:12px 12px 12px!important}
.stage__tools{top:auto!important;bottom:8px;inset-inline-end:8px}.tool{height:44px;font:700 19px/1 "Title";border:0;background:none}.tool span{display:inline!important}
.timeline{border:0;border-top:1px solid ${line};padding:12px 8px 10px}.timeline__label{font:700 19px/1.2 "Title"!important;color:${ink}!important}.timeline__steps button{min-height:44px}
.timeline__steps li.is-current .timeline__label{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:5px}
.rail{padding:0!important;border-inline-start:1px solid ${line}}.rail .card{border:0;padding:24px 28px}
.guide__meta .eyebrow{font:400 15px/1.4 "Read";letter-spacing:0;text-transform:none;color:${soft}}
.chapter{font:700 18px/1.3 "Title"!important;letter-spacing:0!important;text-transform:none!important;border:0!important;padding:0!important;background:none!important;color:${soft}!important}
.guide__title{font:850 clamp(34px,3.4vw,46px)/1 "Title"!important;margin-top:10px;text-wrap:balance}
.guide__body,.guide__body p{font-size:18px!important;line-height:1.55!important;color:${ink}!important}
.callout{display:block!important;border:0!important;padding:14px 16px!important;background:${hull}!important;color:${sail}!important}
.callout--warn{background:${signal}!important;color:${ink}!important}
.callout *{color:inherit!important}.callout__title{font:400 15px/1.4 "Read"!important;letter-spacing:0!important;text-transform:none!important}
.callout p,.callout__text,.callout div div{font:700 25px/1.2 "Title"!important}.callout .callout__title{font:400 15px/1.4 "Read"!important}
.btn-pop,.btn-ghost{min-height:44px;height:auto!important;font:700 20px/1.1 "Title"!important;border:1px solid ${ink}!important}.btn-pop{background:${hull}!important;color:${sail}!important}.btn-ghost{background:none!important;color:${ink}!important}.btn-ghost:disabled{visibility:hidden}
.btn-next *{color:inherit!important}
.body:has(.timeline__steps li:last-child.is-current) .btn-next,.window:has(.timeline__steps li:last-child.is-current) .mobile-nav .btn-next{visibility:hidden}
:focus-visible{outline:3px solid ${deep}!important;outline-offset:2px}
.stage-svg .pill rect,.stage-svg [filter]{display:none}.stage-svg .pill text{font:750 17px "Title";fill:${ink}}
.timeline__dot{font:700 15px "Title"!important}li.is-current .timeline__dot{color:${sail}!important;transform:none!important}
:root[data-layout="tablet"] .body{grid-template-columns:minmax(0,1fr) 20rem!important}
:root[data-layout="stack"] .window{display:block!important}:root[data-layout="stack"] .body{display:block!important;padding:0 0 76px}
:root[data-layout="stack"] .stage{height:310px!important}:root[data-layout="stack"] .stage__canvas{inset:8px 8px 44px!important}:root[data-layout="stack"] .tool{width:auto!important;padding:0 10px!important}:root[data-layout="stack"] .timeline__steps li:first-child .timeline__label{margin-left:14px}:root[data-layout="stack"] .timeline__steps li:last-child .timeline__label{margin-right:18px}:root[data-layout="stack"] .rail{border:0}:root[data-layout="stack"] .rail .card{padding:12px 20px 20px}
`;
let html = fs.readFileSync(input, "utf8");
const put = (from, to) => { if (!html.includes(from)) throw new Error(`The lesson page has changed: "${from}" is not in it.`); html = html.replace(from, () => to); };
put("</head>", `<style>${css}</style></head>`);
html = html.replaceAll("matchMedia('(prefers-color-scheme: dark)').matches", "false"); // the wall has one look
if (/https?:\/\/(?!www\.w3\.org|github\.com|lucide)[^"'\s)]*\.(js|css|woff2?)/.test(html)) throw new Error("The lesson would load something from the internet.");
fs.mkdirSync("public/iso", { recursive: true });
fs.writeFileSync(`public/iso/${name}.html`, html);
console.log(`public/iso/${name}.html, ${Math.round(html.length / 1024)} KB`);
