import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import type { PublicPhotography } from "../scripts/photography-model";

const photography: PublicPhotography = JSON.parse(fs.readFileSync("src/content-data/photography-public.json", "utf8"));
const home = fs.readFileSync("public/index.html", "utf8");
const context = vm.createContext({});
vm.runInContext(fs.readFileSync("public/home/footprint.js", "utf8"), context);
type Photo = { id: string; date: string; i: number };
type PhotoSet = { key: string; name: string; month?: boolean; order: number[]; photos: Photo[] };
const { PLACES, library, views, when, drawMap } = (context as unknown as { Footprint: { make: {
  PLACES: [string, string, number, number, number?, number?, number?, string?][];
  library: (albums: Record<string, unknown[]>) => { sets: Map<string, PhotoSet>; months: PhotoSet[] };
  views: { side: (set: PhotoSet) => string; rows: (set: PhotoSet, lib: unknown) => string };
  when: (dates: string[]) => string; drawMap: (open: boolean) => string;
} } }).Footprint.make;
const lib = library(Object.fromEntries(photography.albums.map(album => [album.countrySlug,
  album.photos.map(photo => [photo.id.replace("photo-", ""), photo.caption, photo.takenOn, photo.image.width, photo.image.height])])));

test("The rows of the Footprint map agree with the photographs", () => {
  assert.deepEqual(Array.from(PLACES, row => row[0]).sort(), photography.countries.map(country => country.name).sort());
  for (const [name, slug, lat, lng, count, first, last, cover] of PLACES) {
    const country = photography.countries.find(entry => entry.name === name)!, album = photography.albums.find(entry => entry.countryCode === country.code);
    assert(country.mapMarker && Math.abs(lat - country.mapMarker.lat) < .01 && Math.abs(lng - country.mapMarker.lng) < .01, name);
    assert.equal(slug, album?.countrySlug ?? "", name);
    if (!album) { assert.equal(count, undefined, name); continue; }
    const years = album.photos.map(photo => Number(photo.takenOn!.slice(0, 4)));
    assert.deepEqual([count, first, last, `photo-${cover}`], [album.photos.length, Math.min(...years), Math.max(...years), album.cover.id], name);
  }
});

test("Home states the numbers of Footprint", () => {
  const section = home.slice(home.indexOf('id="footprint"'), home.indexOf("</section>", home.indexOf('id="footprint"')));
  const years = photography.albums.flatMap(album => album.photos.map(photo => photo.takenOn!.slice(0, 4))).sort();
  assert(section.includes(`I have been to ${photography.countries.length} countries so far, and ${photography.albums.length} of them have a photo album.`));
  assert(section.includes(`${photography.summary.photoCount} photographs, taken from ${years[0]} to ${years.at(-1)}.`));
});

test("Every photograph belongs to its album and to one month, in order of date", () => {
  const albums = [...lib.sets.values()].filter(set => !set.month);
  assert.equal(albums.length, photography.albums.length);
  for (const sets of [albums, lib.months]) assert.equal(sets.reduce((sum, set) => sum + set.photos.length, 0), photography.summary.photoCount);
  for (const set of lib.months) {
    assert(set.photos.every(photo => photo.date.startsWith(set.key)), set.key);
    assert.deepEqual(set.photos.map(photo => photo.date), set.photos.map(photo => photo.date).sort());
    assert.deepEqual([...new Set(set.order)].sort(), [...new Set(set.photos.map(photo => photo.i))].sort());
    assert(set.order.every((place, index) => place !== set.order[index - 1]), set.key);
  }
  const august = lib.sets.get("2023-08")!;
  assert.deepEqual([...august.order].map(place => PLACES[place][0]), ["Germany", "Czech Republic", "Austria", "Slovakia", "Hungary", "Slovakia", "Poland"]);
  assert.match(views.side(august), /25 photographs from Germany, the Czech Republic, Austria, Slovakia, Hungary and Poland/);
});

test("Dates are as short as they can be", () => {
  assert.equal(when(["2024-05-26"]), "26 May 2024");
  assert.equal(when(["2024-04-25", "2024-04-26", "2024-04-28"]), "25–28 April 2024");
  assert.equal(when(["2024-04-22", "2024-10-11"]), "April and October 2024");
  assert.equal(when(["2023-07-01", "2024-01-10", "2026-05-22"]), "2023, 2024 and 2026");
});

test("The windows of the open map stay apart and inside the disc", () => {
  const windows = [...drawMap(true).matchAll(/left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%/g)].map(([, x, y, width]) => [Number(x) - 50, Number(y) - 50, Number(width) / 2]);
  assert.equal(windows.length, PLACES.length);
  windows.forEach(([x, y, r], index) => {
    assert(Math.hypot(x, y) + r < 50, String(index));
    for (const [u, v, s] of windows.slice(index + 1)) assert(Math.hypot(x - u, y - v) > r + s, String(index));
  });
});
