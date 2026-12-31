/* Writes Footprint into the finished build: a page for the map, for every album, every month and every photograph, and the
   list of photographs that these pages and the home page fetch. The views come from public/home/footprint.js, so a page
   shows without a script what the script shows later on. Runs after "next build". */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const app = path.resolve(import.meta.dirname, "..");
const photography = JSON.parse(fs.readFileSync(path.join(app, "src/content-data/photography-public.json"), "utf8"));
const origin = process.env.SITE_ORIGIN || "https://qtj.me";
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(app, "public/home/footprint.js"), "utf8"), context);
const { PLACES, ROOT, library, views, drawMap, count, when, seen, large, day } = context.Footprint.make;

// only what the pages need; the addresses of the pictures follow from the id of a photograph
const albums = {};
for (const album of photography.albums) {
  albums[album.countrySlug] = album.photos.map(photo => {
    const id = photo.id.replace("photo-", "");
    if (photo.image.src !== large(id) || photo.alt !== `${photo.caption}, ${album.title}`) throw new Error(`Unexpected data for ${photo.href}`);
    return [id, photo.caption, photo.takenOn, photo.image.width, photo.image.height];
  });
}
const lib = library(albums);

// Home and the map state their numbers in their own text, so they are compared with the data here
for (const country of photography.countries) {
  const row = PLACES.find(place => place[0] === country.name), album = photography.albums.find(entry => entry.countryCode === country.code);
  const years = album?.photos.map(photo => +photo.takenOn.slice(0, 4)) ?? [];
  const expected = album ? [album.countrySlug, album.photos.length, Math.min(...years), Math.max(...years), album.cover.id.replace("photo-", "")] : ["", undefined, undefined, undefined, undefined];
  if (!row || [row[1], ...row.slice(4, 8), undefined, undefined, undefined, undefined].slice(0, 5).some((value, index) => value !== expected[index]))
    throw new Error(`Change the row of ${country.name} in public/home/footprint.js to: ${JSON.stringify([country.name, expected[0], ...(row ? row.slice(2, 4) : Object.values(country.mapMarker)), ...expected.slice(1).filter(value => value !== undefined)])}`);
}
if (PLACES.length !== photography.countries.length) throw new Error("public/home/footprint.js has a country that is not in the data");

const home = fs.readFileSync(path.join(app, "public/index.html"), "utf8");
const pick = pattern => home.match(pattern)?.[0] ?? (() => { throw new Error(`Not found on Home: ${pattern}`); })();
const lamp = pick(/<button class="theme"[\s\S]*?<\/button>/).replace(/ id="[^"]*"/, "");
const visits = pick(/<script defer src="\/analytics\.js"[^\n]*<\/script>/);
const text = value => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function page({ address, title, about, picture, view, hall, viewer = "" }) {
  const main = viewer ? ["div", "main"] : ["main", "div"];
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(title)} · Tianjian Qin</title>
<meta name="description" content="${text(about)}">
${process.env.SITE_INDEXABLE === "true" ? "" : '<meta name="robots" content="noindex">\n'}<meta name="theme-color" content="#f9c4c8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#2c1236" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${origin}${address}">
<meta property="og:url" content="${origin}${address}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tianjian Qin">
<meta property="og:title" content="${text(title)}">
<meta property="og:description" content="${text(about)}">
<meta property="og:image" content="${picture}">
<meta name="twitter:card" content="summary_large_image">
<script>try{const t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="icon" href="/home/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/home/touch.png">
<link rel="preload" href="/home/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/home/fonts/funnel-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/home/style.css">
<noscript><style>.theme{display:none!important}.eye img{opacity:1}</style></noscript>
</head>
<body>
<div class="foot" data-page data-view="${view}">
<header class="leave"><a class="out" href="/#footprint"><img src="/home/portrait.webp" width="36" height="36" alt=""><b>Back<span> to the website</span></b></a><strong>Footprint</strong>${lamp}</header>
<${main[0]} class="hall"><div class="left"><div class="intro">${hall.side ?? ""}</div><div class="orb">${hall.map ?? ""}</div></div><div class="photos">${hall.rows ?? ""}</div></${main[0]}>
<${main[1]} class="viewer"${viewer ? "" : " hidden"}>${viewer}</${main[1]}>
</div>
<script src="/home/footprint.js"></script>
${visits}
</body>
</html>
`;
  const target = path.join(app, "out", address);
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(path.join(target, "index.html"), html);
}

const place = key => PLACES.find(row => row[1] === key);
const total = photography.albums.reduce((sum, album) => sum + album.photos.length, 0);
page({ address: ROOT, title: "Footprint", about: `${total} photographs from ${photography.albums.length} countries, opened from a map of the world as seen from Wageningen.`,
  picture: `${origin}/home/share.png`, view: "world", hall: { side: views.world(lib), map: drawMap(true, true) } });
for (const set of lib.sets.values()) {
  const cover = set.month ? set.photos[0].id : place(set.key)[7];
  page({ address: `${ROOT}${set.key}/`, title: set.name, about: `${count(set.photos.length)} from ${set.month ? seen(set) : when(set.photos.map(photo => photo.date))}`,
    picture: large(cover), view: "set", hall: { side: views.side(set), map: drawMap(true), rows: views.rows(set, lib) } });
  if (set.month) continue;
  set.photos.forEach((photo, index) => page({ address: `${ROOT}${set.key}/photo-${photo.id}/`, title: photo.title, about: `${photo.title}. ${set.name}, ${day(photo.date)}`,
    picture: large(photo.id), view: "set", hall: {}, viewer: views.photo(set, index, "h1") }));
}
fs.writeFileSync(path.join(app, "out", ROOT, "albums.json"), JSON.stringify(albums));
console.log(`Footprint: ${total} photographs, ${lib.sets.size} albums and months`);
