/* Footprint: albums of photographs, opened from a map of the world.
   The home page draws the map in its section and opens the albums over the whole window. The pages under /photography/
   hold the same views, so a link to an album or a photograph also works by itself, and without this script.
   scripts/build-footprint.mjs writes those pages with the functions under "Views", and albums.json with the photographs.

   In this file: the places, what to say about them, the map, the views, an open Footprint, the section on the home page,
   a page of its own. */
(self => {
/* ---------- Places ----------
   One row per country: name, last part of the address of its album, latitude, longitude, photographs, first and last year,
   cover. A country without an album stops after its longitude. A unit test compares these rows with the photographs. */
const PLACES = [
  ['Andorra', '', 42.55, 1.6], ['Austria', 'austria', 47.52, 14.13, 15, 2023, 2024, 'c40f4ec62530df6e'],
  ['Belgium', 'belgium', 50.79, 4.8, 1, 2024, 2024, 'dec65e7f6c290be5'], ['China', '', 35, 104],
  ['Croatia', 'croatia', 45.81, 16.37, 18, 2025, 2025, '1ad7d30ff110a8da'], ['Czech Republic', 'czech-republic', 49.88, 15.38, 4, 2023, 2023, '3b319301c43ea343'],
  ['Denmark', 'denmark', 55.97, 9.02, 2, 2024, 2024, 'b5c70f21266dc0a7'], ['Egypt', 'egypt', 26.19, 29.45, 13, 2024, 2024, 'e80d62bfcbc82af0'],
  ['Estonia', 'estonia', 58.72, 25.87, 7, 2024, 2024, '9d675ccf9775d574'], ['Finland', 'finland', 63.25, 27.28, 4, 2024, 2024, 'af0683827cf8b769'],
  ['France', 'france', 46.7, 2.55, 32, 2023, 2026, 'c1e524656396ca42'], ['Germany', 'germany', 50.96, 9.68, 28, 2023, 2024, 'b6c96dfbc297c587'],
  ['Greece', 'greece', 39.49, 21.73, 7, 2023, 2023, 'd23a8459f8463bb8'], ['Hungary', 'hungary', 47.09, 19.45, 1, 2023, 2023, 'c03cfa33406ce6c8'],
  ['Iceland', '', 65, -19], ['Ireland', '', 53.2, -8],
  ['Italy', 'italy', 44.73, 11.08, 44, 2023, 2026, '8f670445216a2cd4'], ['Japan', '', 36.5, 138],
  ['Kenya', '', 0.2, 37.9], ['Liechtenstein', '', 47.16, 9.55],
  ['Luxembourg', 'luxembourg', 49.73, 6.08, 5, 2023, 2025, '5da7ee104aead65d'], ['Malaysia', 'malaysia', 2.53, 113.84, 8, 2025, 2025, 'cd5892f8222b75a9'],
  ['Maldives', '', 3.2, 73.2], ['Monaco', 'monaco', 43.74, 7.4, 1, 2024, 2024, 'c34d8d2666db92cf'],
  ['Morocco', 'morocco', 31.65, -7.19, 6, 2024, 2024, '4fb44ad9b9700de6'], ['Netherlands', 'netherlands', 52.42, 5.61, 11, 2023, 2025, '85ae21e5765159e5'],
  ['Norway', 'norway', 61.36, 9.68, 10, 2024, 2024, 'b64f6b9418845472'], ['Poland', 'poland', 51.99, 19.49, 7, 2023, 2023, '7456f64e9e9e435b'],
  ['Portugal', 'portugal', 39.61, -8.27, 18, 2022, 2024, '2c01c4661e3d027c'], ['Russia', 'russia', 58.25, 44.69, 16, 2024, 2024, '53cbb8254f5d1f48'],
  ['San Marino', 'san-marino', 43.93, 12.44, 4, 2024, 2024, 'f91068987a43a218'], ['Serbia', 'serbia', 44.19, 20.79, 3, 2024, 2024, '396b8ad08b2aacfb'],
  ['Singapore', 'singapore', 1.37, 103.82, 7, 2025, 2025, '93c83e4f8b5ff035'], ['Slovakia', 'slovakia', 48.73, 19.05, 6, 2023, 2023, 'ecfa1c61cfbf518d'],
  ['South Korea', '', 36.4, 127.8], ['Spain', 'spain', 40.09, -3.46, 40, 2022, 2024, '988b67a011e7385b'],
  ['Sweden', 'sweden', 65.86, 19.02, 11, 2024, 2024, 'cab3604051ea5cb5'], ['Switzerland', 'switzerland', 46.72, 7.46, 14, 2024, 2024, '9e1c6b29191c9056'],
  ['Tanzania', 'tanzania', -6.05, 34.96, 16, 2026, 2026, 'e25a0e3def3eea6c'], ['Thailand', 'thailand', 15.46, 101.07, 4, 2025, 2025, 'da15e79c01cbdc0f'],
  ['Turkey', 'turkey', 39.35, 34.51, 4, 2024, 2024, 'd133280ed2c0376a'], ['United Arab Emirates', 'united-arab-emirates', 23.47, 54.55, 8, 2024, 2024, '798bb37e438d1473'],
  ['United Kingdom', '', 54, -2], ['Uzbekistan', 'uzbekistan', 41.69, 64.01, 4, 2024, 2024, '4a8f5ae287b0bad0'],
  ['Vatican City', 'vatican-city', 41.9, 12.45, 4, 2026, 2026, 'e04843928ce8959d']];
const PHOTOS = 'https://qtj-photos.evolandeco-github-io.workers.dev/', ROOT = '/photography/';
const thumb = id => `${PHOTOS}thumbnails/photo-${id}.webp`, large = id => `${PHOTOS}web/photo-${id}.webp`;
const TOTAL = PLACES.reduce((n, p) => n + (p[4] || 0), 0), ALBUMS = PLACES.filter(p => p[4]);

/* ---------- Words ---------- */
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const the = name => (/^(Czech R|Netherlands|United|Maldives)/.test(name) ? 'the ' : '') + name;
const count = n => n === 1 ? 'One photograph' : n + ' photographs';
const safe = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const each = a => [...new Set(a)];
const day = date => { const [y, m, d] = date.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
// the days, months or years of some dates, as short as they allow
function when(dates) {
  const a = dates[0], b = dates[dates.length - 1], years = each(dates.map(d => d.slice(0, 4))), months = each(dates.map(d => d.slice(5, 7)));
  return a === b ? day(a) : years.length > 1 ? list(years) : months.length > 1 ? list(months.map(m => MONTHS[m - 1])) + ' ' + years[0] : `${+a.slice(8)}–${day(b)}`;
}
const about = p => !p[4] ? `${p[0]}, no album yet` : `${p[0]}, ${count(p[4]).toLowerCase()} from ${p[5] === p[6] ? p[5] : `${p[5]} to ${p[6]}`}`;

/* ---------- The map ----------
   The world as seen from Wageningen. A direction on the disc is a direction on the ground, and distance from the middle
   runs on a log scale, so Europe gets the room it needs. Positions are thousandths of the radius of the disc. */
const HOME = [51.9692, 5.6645], EDGE = 12500, NEAR = 600, OPEN = 150; // km; the smaller the last two, the more room in the middle
const reach = (km, k) => 1000 * Math.log(1 + km / k) / Math.log(1 + EDGE / k);
const SPOTS = PLACES.map(p => {
  const q = Math.PI / 180, a = HOME[0] * q, b = p[2] * q, d = (p[3] - HOME[1]) * q, x = Math.cos(b) * Math.sin(d), y = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
  return { km: 6371 * Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(d)), x: x / Math.hypot(x, y), y: -y / Math.hypot(x, y) };
});
const spot = (i, k) => { const r = reach(SPOTS[i].km, k); return [SPOTS[i].x * r, SPOTS[i].y * r]; };
// coastlines from Natural Earth (public domain), drawn in this way with the scale of NEAR on a disc of radius 1000
const LAND = 'M280 -247l11 5-9 6-1 8 0-6-8-9zM69 -579l21 7-8 6 0-3-8 2 0-5-10-6zM366 361l28-13 1 3 8-7-3 6-21 13-18 5 0-5zM509 263l-6 10 1 4-16 19-3 1-2-5zM245 -225l-2 3 5 10-4 12-2 2 0-3-7-17 2-8 5-2zM160 -165l1 4-5 7 6 7-6 3 2 14-3 2-8-17-8-1-4-5-3-10-4-4 7-1 2-6 4 1 5 8-2-10 6-4 8 2zM122 -162l7 18-7 3-12-5-5-14zM-61 380l8 3-7 6-11-5-8-2 9-4 9-1zM185 -661l7 1-6-2 4-1 17 3-1 6-8 2zM174 -728l-8-1-7-8 10 1 2 2-5 1 3 1 4-3 19 8-2 3-10 0-7-1zM835 -483l11 6 9 12-5-2 1 2 12 15 3 13-8-9 1 7 12 25-7-10zM797 -482l-5-13 8 6 19 25 6 3-9-24 7 7 0 9 4 4-1 5 7 15-7-9 2 9-8-5-2-7zM896 -406l10 22 13 51 5 9 3-1-14-45 15 40 2-5 5 7 0-4 2 2 6 22-4-6-1 5-5-9 4 13 14 23 2 13-8-17-3-2 2 7-4-5-23-49-15-55-11-25zM965 -94l4-11-2-34 2-17 3 1-1-18 4 10-4 80-5 27zM917 -62l1-13 5 1 5-10 4 0 0-8 6-4 1-5 2 9-1-15 4 11 2-7 6 11 0-13 3 1 8 28 0 19-12 12-9-7-5 3-6-7-3 6-2-3-3 1-6 7-3-5zM893 -341l-3-8 2-1 3 6-3-19 18 44 4-2 3 6 2-8 2 14 12 22 20 62 1 61-7-13-2 5-5-8-8-24 1-15-11-40zM244 -593l5 19 23 27-7 4-9-4-6-10-11-9 2 0-9-18 4-5-6-10 7 1zM269 -544l4-1 19 17 27 11 1 3-5-1 3 3-15-1-10-7-5 3-9-5-2-6-13-13zM362 -764l19-4 11-8 11 9 14 2 0-5 3 1 15 8-2 1-39-3-7 3zM435 -771l-15-10 6 2-3-5 4 2 29 15 18 18 4 1-3-5 11 7-5 1-20-11-19-3zM477 -753l-2-2 11-2 46 17 18 13-3 0 16 16 22 13 0 4-7-4 12 12 19 18 6 10-46-45-24-13-5-4 6 2-12-9zM618 -659l-3-4 3 2 0-3 17 11 8 8-6-4 7 7-5-2-9-7-1 2 8 7-5-2zM769 -505l6 7-5 0-16-17-8-14zM829 -370l12 21 3 16-10-17zM861 95l4-4 9 7-2 23-2 9-4-3-2-34zM614 623l3 2 0 12-10 8-12 25-43 58-22 17-15 6-1-12 12-14 10-12 0-9 9-13 34-26 27-36zM-835 -192l-8 116-5-27-2-10 3 2 1-4 8-72-4-27 1 4 3-2zM55 -596l7 2-1-4 3 3 14 0 1 6-9 3-22-5-3-3 6 0-1-3zM42 -591l25 10-6 2-2 22-18-10 12-4-13 1-2-2 13-4-3-3-9 0 1 3-6 2-10-7 5 0-3-4-3 2-3-4 0-3 11-1-4 3 7 2 1-4 10 8-5-7 0-4zM97 355l4 7-4 5-4 21-12 0-2 6-8 1-5-4 4-11-3-2 2-8-7-6 1-5 9 0 16-10zM97 315l1 14-11 18-8-3 2-3-7-4 3-3-3-6 4-5 15-5 2-7zM223 376l-12 17 3 6-4 7-12 2-34-5-8-2 7-8 22-2zM-347 -520l-7 7-7-1 4-3 1-5 10-6 2 3zM-423 -743l-44 24 26-17 18-10 3-1-2 3 8-5zM-841 -45l5 53-2 0-7-26-3 1-3-43 5 22 2-24zM-749 411l11 14-3 5-4-5-12-17 0-8zM-167 -249l-20 17-2 3 2 1-7 7 14-4 23-2 3 7-24 30-15 7 8-1 2 4-14 9-7-2 12 4 9-3 7 4 6 11 0 32 10 7 9 16-3 4 4 17-8-5-8 1 7 1 10 15 1 8-8 12 4 4 8-7 11 0 14 10 1 14-5 17-10 7-1 8-11 3 4 2-1 5-11 4 11 6 13 2-1 8-9 6-2 5-15 4-25-3-13-9 1 4-4 2-10-1 0 5-19-9-8 2-6 14-9-8-9 1-9 8-7-7 13-11 14-22 19 3 15-20-17 12-8-8-8-3 3-3-5-4-9 3-5-11 21-15 4-8 0-15-10 3 9-13 16-6 5 3 2-6 2 5 3 0-5-9 9-26-6 2-4-14 5-11 9-7-9 0-9 7-4-3-5 4-4-4-3 6-2-11 13-18 1-13 5-2-3-4 2-4-9 10 7-12-6 5-15 26 9-25 15-23-10 8-6-6 8-5 7-12-2-6 5-3-1-4 4-6 7-1-1-5 3-5 5-1 3-9 29-4 3 0zM-267 -137l4-4 13-1 2 14-4 7 5-1 0 6-1 2-2-4-1 10-14 10-3 40-11 20 2 5-9 1-1-3-18 11-4-3 0 5-8 4-13 0 4-6-8 0 8-7-7 2-3-5 8-7-6-2 1-2 7 0 0-5 4-4 12-2-2-4-3 4-10 0 11-16 6-3-7-3-6-7 1-5 5-1-1-4 5-2 0-3-4 0 1-13 20 3 0-4 9-9-8-2 11-16 10-3-3 10 9-13 4 4zM33 -803l-27-8-2-5-6-2 3 4-5 1-26-5 20-2-4-3 5-2-5-1 6-1 35 6 3 3-3 2 21-8 28 4-24-4-1-4-6-5 4-1 14 3 58-4 6 4 25 2-3 3 22 3 23-2-8-4 7-2-1-3 11 2 6 0 1-4 65 8-14 14-13 2-81-8-10 4-10-1 14 4 7-3 26 3-8 4 23 7 31 3 3-1-5-4 30 12-9-2 13 9 10 2 40 23 85 32-7-8 7 1-10-5 10 2-23-12-3-8 49 7 78 37 21 15 5 9 34 22 29 23-1-5 5-4 18 8 25 27-14-8-5-1 1 3-6-8-5 0 9 15-16-11 2 7 29 32-22-17 3 8 38 41-1-9 6 1-14-16-7-15 41 44-1-8 10 3 1-6 9 18-4-7 2-6 15 20-8-17 7 5 38 46-1-4 4 3 33 50 14 30 0 3-3 0 6 6 16 42 8 9 1 5-4-2-4-7 1 13 21 50 4 7 5-2 1 3 6-9 6 1 12 13 8 16 20 77-8-15-1 14-3-6 1 8-5-5-2 18-4-8 0 3 15 48 5 8 0-7 9 12 1-11 7-7 2 1 8 18 6 3 0 12-7 14-13-18-5-3 0 3-5 0 1 5-15-40-23-30 0 4-4-1 8 33-2-3 0 10-2-6 2 10-7-19-9-10 2 5-3 1 0-6-2-1 0 7-3-4 1 4-2-2 1 2-2 1-8-10-3-1 1 9-5-6 8 21-3-3 3 12-2-4 2 21-4-5 9 44 4 80-3 32 13 61-2 18 2-2-6 34-6 3-2-8-25-30-13-32-7-28-2 7 2 14-4 19-12 2 4-26-7 19-3-2 1-7-6 13-4-6-2 4-4-5-24 60-26 35-4-11-5 3-9 26-8 8-10 2-8 6-14-16-3 7-5 1 1-3-10 30 3-3 7 14 12 0 0 10 7 7 1-17 4-4-1 22 7-4 15-24 13-52 2 18 5 4 12-11 7 2 2-2-6 39-4 9 1 14-20 52-21 33-9 22-28 45-48 58-9 7-3-17-3 0 2-17-10-3-8-10-12 3-4-3-1-17-6-7-10 2-4-3 0-6-20-17-7 5 6-24-12 32-11-2-8-11-2 5 3 7 10 6 4 12 13 16 6 1-4 4 2 9 13-1 4 7-1 23 13-2 6 16 4 3 2-4 3 2 11-6 13 3 7-3 2 4-10 14 7-7 11 0 8-6 44-49 18-25 4-3-3 16 3-3-28 64-27 47-71 87-19 20-25 34 0 3 7 0-7 11 2 8 10-2-11 30-24 21-64 44 1 11 4-2-10 14-35 19-14 17-68 38-41 15-63 15-20 2 1-3-6-2 7-2-1-3-37-15-5-8 1-7-36-15 1-10 14-12 19-8 3-6-12-8 7-4-16-9 13-3-14 1-6-6-35-9-9-5 7 1-13-4 10-2 2-4 11 0-12-2 5 0-3-3 7-5 3-7-6-4 2-2-12 1-13-5 1 3-39 2-10-3-2-3 3-1-6 0 4-1-30-7-99 3-21-7-72-8-28-12-57-34-15-12 6 1-4-2-11-13-29-21-1-3 6 2-7-5 6 1-13-4-14-12 5 2-5-3-2-7 21 9-16-6-19-20 13-2 4-17-10-18 3 0 0-7-12-14-3 1 1-10 7-3 7-9-2-1 14-3 4-14 13 1 8-10 24 6 14-2 11-6-4-21 7-6 0-6 12-5 28 0 8-8 6-14 12 3 2 5 13 10 25 7 8-1 3 5 20 5 66-9 80 0 12 4 28-7 10 2 7-3 16 3 15-2 26-10 4 0-1 3 9-2 4 7 15-8 1 3-16 14 2 4 9 2 2 6-24 18 4 6 14 0 5 4 22 2 21-5 37-2 5 8 6 2 38-6 19 2 21-14 3-5-3-9 5-7 28-22 24-6-1 4 3 0 25-9 5 3 11-7 45-16 29-30 10-6 3 0-5 4 5 0 2-4 11-6 17-20 18-61-2-15 3-26-7 12-7 3-12 20-10 11-19 1-7 5-3 12-10 9-6 2-3-5-20 14 11-13-14 10 4-6-5-5 2-7-12 2 2-8 3 4 7-7-3 2-2-3 3-6-2 0-2-5 4-7-11 8 1-11 8-13 30-20-3-1 2-4 11-10-9 3 1-7 24-16 22-38 16-15 4 4 7-5 4 5 3-5 16-6 18-24 7-23-6-15-14-1-12-8-5 2-4-3-2 2-9-3 1-8 3 1 3-6 0-15 4-7-8-6 5-6 2-19-23 39-4 18 0-9-2 8 3 10 5 6 9-11 0 9-8 7-12 28-5 0 0-13-11 1 8-25-10 9-7 0 1-5-4 0 7-4 2-5-5 3-5-12 3 13-3 3 0-3-7 11-4 21-6 8 1 22-5 7 0-6-2 1-3 38-5 7-8 26 7 6 2 8 11 0-2 6-18 13-18 30 8-16-9 6-3-3-11 4-20 17 1 6 5-1 2 2-9 2 3 5-8-1 4 4-5 2 0-4-7-1 1-4-5 5-1 10 10 11-3 3 0-3-3 1 1 4-8 7 21 0 0 9-1 2-6-3-8 7 2 4 4 0-6 5-6 0 4 16-6-2-5 8-5-7-4 7-2-1 0-9-8-5 13-14 16-2 5-6-11 1-22 12-5-7 6-6-5 3-8-2-6-11-8-3 8-32-7-1-8-7-29-2 13-1-14-7-18 4-14-11 6-5-9-5-1-12-6-4-5 0-11 17-5-15 6-6-3-3-9 2-23 16-2 6 7 5-8 9 2 12 25 9 7 19 10 6 12 3 20-6-6 11 37 3 8 5-3 9-5 0-3-5-17 3-10 17 11 3 0 7-12 8-2 8-11 11-7 3-1-4 14-18-8-17-15 0-2-8-9 4 2-3-8 1-6-7-14 3-9-2-21-13-11 0 1-3-15-7-6-22-30-7-10 3-15 13-20 6-18 13-12 3-54-13-20 7-5 8 7 13-4 0 3 7-28 10-25 1-7 4 5 3-7 1-19 17 4 9 10 7-16 5-5 8 2 3-19 0-9 8-47-12-15 0-8 3-8-5-9-12 4-1-14-11-17-3-21-9 2-6-3-19 4 2-10-5-1-4 7-5-6 4-6-4 1-10 7-11 1-18-6-18 0-8 3-2-3-10-4 0 2-4-6-7 1-5 15 1-1-3 9 0 12 10 22 7 27 15 18 4 36 15 10-2 3-24 3-2-2-3-2 2 1-23 14 18-7-14-10-10 4 1-5-18-15-10-7-11 0-7-4-6 4-2 6 3-17-8 1-4-7-4-1-4-30-17-7-9 6-2-5-6 6 1-9-5 0-6 28-1 11 14 5-3 10 6 2-4 11 5-4-7-8-36 13 4 3 12 23 9 13-3-7-4 1-8 26-7 8-10-1-22 5-9 18-4 28-14 25 2-20-4-4-5 8-3 13 9 4-1-8-7 5-1-7-11 2-6 16-21 10-34 10-2 16-15 17-7 23-1 12 8-4-4 0-9 5-5 21 0 5 7-1 4 4 1 1-7 6 10 0-22 16 1 16 15-14-14-9-4-3-15-7-1-1-5 7-2 0-3-9-11-5-24-13-7-4-35 12 4 4-7 3-2 4 3-1-9-3-2-6 10-6 2-5-3 6-11 17-1 9-12 12-4-3 4 4 11-3 7 3 13 13 4 2 5-5 5-5-2-1 13-7 1 4 3-8 9 3 8-3 9 6 2 2 7 8 6-2 8 6 0 15 8 6-3 1 9-3 4 3 3 11 3 7-8 6-1 7-12 10 3 10 11 5 0 7 14 13 6-2-7-12-3-4-9 12 8 28-15 4-10 20-11 11 5-5-2 10 13 7-1 4-10-1-9 5-2 2-5 1-17 0 21 8 1-22-60-1-22 9-5 21 21 5-8-12-31-3 3-5-3-14-22 5-3 1-4 11-2-1-3 27 4-4-9 4 2 3-8 11 1-8-6-12-4-5-7-16 8-2-5 1 4-5-1 1 5-2-1-9 8-10 1-3 4-1-5-5-5-3 4-3-8-16-6-10-24-19-26 2-6-4-3 8-2-2-7 6-8 0-14 6-2-9-12-9-6-13 2-8-3 1 5-5 3 3 3-3-1 4 4-1 6 8 6-2 12-17 13-1 8-5-2 4 8-6-1 6 6 3 12-4-1 1 4 11 20 11 4 23 21-9 10 8 0-1 7-13 11-12 0 13 5-4 1 10 28 4 25-2 18-18-2 1 5-4-1-3 5 5 13-2 5-15 1-9-3-2-12-14-20 6 1-4-6 3 0-1-5-11-11-31-44-4-1-6-18 4-1-11-4-8-15-3 19-6 1-6-5 2 4-25 22-24 2-3-3-6 1 1-5-20-7-4-5 1-7 11 3 5-3-5 1-5-4 2-5 8-6-24 9 2-10 18-6-9-1 11-12 4 0 0 5 8-9-15 4-19 17 2-11 8-1-9-4 0-4 9-5-10 1-1-9 30-2 5 4-1-3 10-2-5-2 2-3-4 6-10-3-4 3-21-1-2-6 6-1-6-3-1-5 29 0-23-1-2-5 12-5 10 0-7 0 4-4 18 1 0-2 8-1-21 0 12-8 17 6-8-7 6-3-4-3 4-3 7 1-1 3 8-3 5 4 11-1-1-3 8-3-4-2 3-2-16 9-7-6 10-11 11-6-3 0 1-4 7-3 5 1 4-4-9 1 3-11 3 0-3-3 13-3-10 1-2-7 8-2-4-2 3-3 13-1-10-2 3-4 8 3-6-6-4 1 1-4 5 0-4-2 6-2 6 5-5-7 12-1-10-2 10-9-2-5 7 2-4-2 3-4 4 0 3 5 1-8 3 9 4-2-5-6 12 1-9-6 9-2 10 6-3-4 2-11 10 2 2 11 2-12 6 7 2-1-3-9 7 2 0 4 7 6-3-9 19 6 0 4-11 0 12 6 12 0 0-4 10 3-5 1 4 3 8 0 3 6 0-4 15 1 51 19 15 14 2 10-5 6-34-5-26-9 36 19 7 11 18 17 25 9 0-6-20-11-4-7 27 7 1-4-16-14-1-19 18 6-33-35-13-7 16 0 13 8-4 3 3 6 17 8 2-5-10-16 2-15 5 2-5-4-1-8 2-1 8 13 6-3-4-6 6-3-3-10 13 7-7-11-12-6-3-5 13-3 27 4-9-10-14-1-26-17-8-10-20-15 3-4 6-1 61 38 11 3 27 27 2 4-4-2-3 4 8 2 5-5-21-25-19-13-1-5 20 10 4 0 0-4-3 3-19-12-6 1 1 5-2 2-23-16-16-5-11-11-12-7 28 13 8-5-19-2-1-3 3-2-8-5 13-2 0-4 19 12-5-5 13 7-26-14-15 0-19-9-4-16 13 6-6-1-6-6-16-3-23-24 1 3-4-2-2-5 4 0-8-6 7 0-11-2-2-5-9-1-15-8 3-3 7 5-1-6 9 3-10-10 8-1-5-2 12 1 57 28-31-20 4 0-4-4 16 2-14-4-10-10 5-1-5-8-14-3-10-10 1-3 9 1 0-2 5 4 3-3-3-1 8-1 0-4-20-3 2-3-11-6-2-5-12-4-8 1 3 3-12-3-17-11 10 3-11-5 12 2-23-7 7-1-9-9-33-11 4-4-5-3 2-3 5-1-15 2-30-7-6-6-9 0 3 3-4 2zM596 -86l-2 34-6 13 2 28 6 3 4 9-1-7 6 21 19 18 7 1-4 11 4 41 3 3 6-6 9 1 16-28-9-32-2-3-3 2 1-6-2-5-2 6-2-2-4-18 2 2 4-3 2-15-10-9-3 10 4 14-10-25-8 4-8-14-5 1 0-5 6-8-4-1-2-12 9-14-4-1-5-22-4-3-2 8-6 2zM-226 -415l10-3-8 5 3 2-5 5 5-1-4 4 7 1-6 9-17 12-46 19-14-3 2-5-3 1 0-4-13 1 3-5 5 0 8-5-5 1 8-6-5 1 1-5-10 0 0-2 18-2 3-3-5 0 7-6-5-2-9 3-2-3 4 0 2-4 5 1-2-2 7-6 3 6 5-10 3 0 1 8-6 5-2 9 18-15 1 7 11-8-1 9 5-8 3 4 18-10zM-217 -242l-18 19 4-6-2-2 3-6 4 1 10-10zM143 -134l9 4 0 6-4 1-11-6-1-7zM-341 -621l-1 5 16-8 4 0-4 4 12-8 3 0-3 3 6-4 7 2 0 4-30 13 8-1-10 7 14-3-3 6-15 5 7 0-3 3-12 4 9-1-6 1 3 0-5 4 6-2-5 7-9 0 4 4-16 6 13-2-6 7-8-1 3 3-4 2 6-2-5 5-4 3 0-2-5-2 0 7-4 4 0-5-7 5 1-5-6 12-6 3 4 0-8 4 4-1-6 6 6-2-7 8-3 2-1-2 0 6-7 3 5 2-6 8-1-3-5 5 1-4-12 9 3-6-15 10 12-15 9-3-6-1 10-11-5 2 2-4-8 8 4-7-5 3-32 39-7 4 8-8-17 14 15-24-5 4 4-8-26 32 17-36 27-30-5 2 1-4-3-1 2-6 16-7-10 13 7-6 2 7 10-9 17-3 29-23-5-3 8-1 24-21-10 5 4-9-7 4 21-29 10-5-4 7 11-10 25-6 9 1-1 6-16 1-25 13zM-131 -654l0 3-6 0 6 2-9 6-23-2 5 4-22 0 2-2-15 4 2-5-7 3 0-5-9 6 1-6-6 8-5-2-9 4-1-3-11 2 4-7-18 12-6-3 10-6-4 2 4-5-6 0 6-4-3 0 4-2-3-1 7-2-6 1 2-2 9 0 1 3 12-5-10 9 10 0-8 0 5-4 13-2-7 0 5-1-2-2 10-1-2 5 3 2 2-4 23-8-13 11 13-6 10 5 10-2-14-2-1-2 3 0-4-3 5-2 6 2-7-4 6-2 4 4-2-5 8 1-1-3 6-2 5 3-3 4 9-1-12 7 10-5 7 1-1 2 4-2-7 5 9-3-5 6 7-2-3 2zM-846 534l-4-26-16-50-16-99-27-72-11-41-15-144 2-19 6 4 2-3-3-18 2-11 3 3 4-12 4 11 4-8 2 5 4 0 6-22 5-38-1-21-4-5-2 12-2-7 3-86 15-55 6-58 17-59-2-14 21-66 16-39 20-37 9-6 51-73 81-87-17 12-29 29-39 40-13 19-1-3 26-34 13-10 28-35-7 10 6-4 21-22 40-31 33-33 35-22 6-1-6 6 11-11 12-8 39-13 24-1-6 5 8-6 22-7-15 13-5-2 2 3-6 1 2-3-3 4 5 0 43-19 7-8 15-8 2 1-5 4 8-6 3 2-7 4 7-1 0-6 9 0 13-6-11 6 10-3 1-5 10-3-1 3 7-4 3 5 3-1-3-2 7 1-6-3 14-2 3-5 2 3 21-7 5 0-4 2 3 0 26-6-11-1 14-3 5-3-11 3 3-3 31-8-3 3 4-1 32-14 33-6 3-4-6 1 1-3 20-10-2 3 6-1 1 4-16 5 9-1-3 3 20-12-4 0 8-7-8 1 18-13 21-11 30-8-11 6-13 2 2 2-20 9 4 3-3 4 15-4-1-2 14 0 13-4-3 3 9 4-2 2 11-6 15 2-15 2 23 3-9 7-23 5 5 3-3 2 28-5 22 4-24 7-16-1-4 2 10 2-15-1 46 4-16 5-8 8-11 2 1 2-14 6-5-2-23 3-97 24 8 1-3 4-5-1-11 13 4-10-4 0 1 3-5 2 1 3-5 3 0 4 4-1-22 4-1 2 5 2-10 0-4 7-38 20-9 4 1-4-4 0-16 17-29 13 20-6 3 6 2-7 7-1-4 6-15 8-14 11-6 9 4 0-9 6 13-7-1 3-7 6-23 8 19-5-1 3 5 1 5-4 8 0 17-12 15-4 8 2-33 17 3-2-8 0-7 9-19 7 14-2-7 6-28 13 21-1 18-9-6 10-9 8-9 4-2-3-22 13-8-2 11-10-13 10 9-14-7 6-9-1 16-19-19 22-14 1 4-7-6 2 0-2 15-16-22 19 1-6-9 3 5-4-21 3-28 14 5-1-3 5-23 13-2 11-37 47-6 18-23 18-24 27-6 14 10-8-5 7 11-7 29-31 5 7 10-2 18-15 15-19 12-5-2 3 38-28 3 1-8 16 4 1-19 24-4 10 2 0-13 10 0-5-10 15-6 3 1-2-2 0 1 6-4 7-9 3 8-1-6 7 10-2-4 6 26-17-15 21-2-1-5 10-4 1 2 3-6 2 2 2-3 6-6 3-5 12-4 4 1-8-11 26-9 8 4 1-6 7 6-2-5 19-8 0-7-5-4 6 12 3 1-4 1 6-8 10 5 1-3 8-8 13-2-2-3 10-10 1-4-8-12 4-6-44-9 4-2-5-10 1 3-13-3 12-4 4-9 1-5-7-5 1-1-5-2 5-3-3 4 5 5-3 5 3 4 7 16-1 7 12-3 14-4 5-5-2-1-11-1 19-7 3-7 17-4 40-8-13-2 2 0-6-10 3 8-17 8 3-2 6 2-2 2 4-2-12 5-1 1-4-3 3-5-4-1-10-4 6-2-9-3 2 3-5-5 3-2-6-13 9-5 17-1-9 2-5-3 3-1-11-5-4 4-5-11 14-7 2 7-14-11 18-9 4 12-19 6-4-2-4-9 14 7-14-15 25 3-12-4 16-8 16 6-13-4 7 1-10-3 13-3 1 1-10-5 13 0-9-6 3-1-7-7-1 0-6-2 3 1-4-10 8-26 54-9 10 11-39 12-19 9-26-2-9 7-17 6-41-12 20 18-65-4 3 2-13-3 4-1-6-36 35-29 51-7 23-3 33 3-3 1 4 10-9 0 33-4 8-7 2-7 10 3-7-2 0-10 16-3 0-3 73-18 31-4 21-3 24 8 31 0 43 2-7 5 7 4-9 8 19 8 7 1 11-4-5-2 13-3 3 0 14 2 3 1-3 2-18 6 15 2-10 2 39 12 40 7 12-2-8 12 27-6-10 9 37-3 2-2-4 13 33 4 16-2 7 2-1 2 5 5 22 2-2 28 51 25 72-6 1-4-2-5 4-5-6 13 14 6 15 9 9-2 5 3-2 7 5-1-5 2 0 7 8 26 37 4 8-2 4 3-2 8 8 36 37 34 43 20 17 13 27-3 6-18-2-4 4-9-6 9 34-3 0 2 9-8 3 2 5-7-4-1 2-27-20-33-15 10 25-6-2-4 6-7-1-1-3 6 3 2-3-8-9 3 6-4 0 1 9-7 2-34-31-12-21 6 16 28 35-2 5-4-2-33-28 11 20-22-21 23 31-55-64zM-274 -669l-7 7-11 0-11 7-9 1 3-4-6 1 1-2 28-14 4 1-7 6 11-5-2 2zM-431 -579l-27 30-3 0 12-16-11-1 9-6 0-5 30-10zM-303 -618l-3 7-11 7-1-8 11-7 7-2zM-238 -670l-22 3 3-5 7-2 2 3 3-7 5 1 8-1-11 5 11-3zM-164 -671l-37 15-10-2 6-2-13 1 8-3-8 1 17-8 5 3 2-6 12-3 4-1-1 4 4-3 7 0-5 2 14-1zM-235 -664l-9 2 2 4-8 5 0-4-15 9 3-1-7 7 6 2-1 4-7 7-15 4 2-7 5-2-6 0 3-9 6-2-4-1 4-5 30-9 2-5 10-4 4 1zM-191 -704l-8-1-2-3 9-1-7-3 8-5 5 0 3 8zM-225 -690l-9 3 5 0-4 2-11-2 6-4 1-8 7-3 0 6 4-5 5-1-3 0 3-3 8-4-2 5 5-4-2 5 5-3 2 1-4 2 6-1-28 12 15-2 3 2zM-281 -653l-10 8-15 0 4-5-10 3 0-3 26-7-1 2 6-2zM-257 -702l0 4-12 3 0 3 6-1-2 1-24 8 22-3-4 4-35 9-23 13-5 1 5-4-3 0 4-3-5 2-6 4-2-2 18-13-3-2 2-6 10-12 34-13-16 16 31-19-4 8 9-8 14 0-1 9zM-222 -714l-5 5-16 4-1-11-7-2 5-6 10-2 10-4 13 7 9-1zM-607 -274l-3-1-19 20 6-3 0 6-4 1 0 8-4 6 6-1 0 9-10 11 5 3-10 7 0 4 6-1-10 16-3 4 3-11-4 0 8-15-4 4-1-2-5 3-2-3 1-3 8-1-1-4-2 1-1-4 4-3-4-3-4-20 3-4 7-1-1-7 1 3 5-4-1 4 4-7 2 1 16-16 7-1zM-76 -632l4 4-16 0 16 2-2 2 4 3-25 2 10 2-2 3 12-2-19 11 19-6 4 3 12-3 6 4-26 10-14 1-5 8-13 4-13 10 6-2 3 3-6 0-1 3 6 2-5 5-19-1 0 5 6 2-3 5-7 7-13-1 5 1-5 6 9-4-2 5-12 5-5-2 4-4-5 3-3 4 7 2-5 5-12 2-3-7-5 1-1-3-1 4-9 3-4-3 1 3-6 0 20-1 5 7-12 11-5-6 5-8-15 3 12-1-9 7 3-1 6 11-8 5 5-1-11 13-6 1 5-6-11 6 4-12-2-6-6-1 5 2-4 5-9 2-8-2-3 5-9 3 14 1-12 7 16-4 15 6-45 18-34 6-1-8-6 7-36 22-6 2 0-5-3 6-18 5 13-11-2-3-11 11-10-2-6 7-5-2-6 13-6 2-2-3 1 5-6 7-13 9 0-5-7 9-3-3 0 5-10 12-22 20-3-4 0 7-6 6-1-4-1 4-2-4 5-5-4 3 0-6 8-6-5 2 1-6 9-9-9 3-4-2 5-9 4-10 8-6-3-2 5-9 10-7-5 1 10-15 5-6 6 1 1-2-5 0 6-5 5 0-3 5 4-4 6-10-6 7-11 3 16-16 10-2-8 0 0-4 8-7 17-5-17 3 15-6-1-5 6-5 9-1 0 7 4-4-3-4-7 0 12-7 2 6 5-4-5 1-1-4 8-4-1 5 4 0 24-16-4-4 6-12 4-1 1 3-1 9 10-10-2-4 11-3-5-2 13-10-16 10-3-1 2-4 24-12 20-16-2-1 9-2 17-15 7-13-6-2 0-4-4 3 1-4 5-4 6 0 5-5-3-1 6-2 5 3-1 4 5-2 2-2-3 0-1-4 15-9 17 5 19-4-3-3 6-3 18 2 14-4 2 1-7 6 9-6 11 1-11 6 12-4-4 4 2 1 9-4-4 9 14-8 7 3-6-4 4-1 12 1-1 4 8-4z';
let coast; // the same coastlines as directions and distances, for any other scale
function land(k) {
  if (k === NEAR) return LAND;
  if (!coast) {
    coast = []; let x = 0, y = 0;
    for (const [, c, numbers] of LAND.matchAll(/([Mlz])([^Mlz]*)/g)) {
      if (c === 'z') { coast.push(null); continue; }
      const n = numbers.match(/-?\d+/g).map(Number);
      for (let i = 0; i < n.length; i += 2) { if (c === 'M') { x = n[i]; y = n[i + 1]; } else { x += n[i]; y += n[i + 1]; }
        const r = Math.hypot(x, y) || 1; coast.push([x / r, y / r, NEAR * (Math.exp(r / 1000 * Math.log(1 + EDGE / NEAR)) - 1)]); }
    }
  }
  let d = '', pen = 'M';
  for (const p of coast) if (!p) { d += 'z'; pen = 'M'; } else { const r = reach(p[2], k); d += pen + Math.round(p[0] * r) + ' ' + Math.round(p[1] * r); pen = 'L'; }
  return d;
}
// closed, a country is a dot at its place; its size in pixels depends on the width of the map
const dot = (n, D) => (D < 520 ? n ? 2.6 + 1.15 * Math.sqrt(n) : 2.7 : n ? 3.4 + 1.8 * Math.sqrt(n) : 3.8) / (D / 2 - 1) * 1000;
const closed = D => PLACES.map((p, i) => { const [x, y] = spot(i, NEAR); return { x, y, r: dot(p[4], D) }; });
// open, a country is a round window on its cover; together the windows take a quarter of the disc, and they push each other apart
let windows;
function opened() {
  if (windows) return windows;
  let lo = 0, hi = 60; const base = 20, size = (n, c) => n ? base + c * Math.sqrt(n) : 11;
  for (let t = 0; t < 30; t++) { const c = (lo + hi) / 2; ALBUMS.reduce((s, p) => s + size(p[4], c) ** 2, 0) > .24e6 ? hi = c : lo = c; }
  const all = windows = PLACES.map((p, i) => { const [x, y] = spot(i, OPEN); return { x, y, r: size(p[4], lo), x0: x, y0: y }; });
  for (let t = 0; t < 700; t++) {
    if (t < 500) for (const a of all) { a.x += (a.x0 - a.x) * .03; a.y += (a.y0 - a.y) * .03; }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], x = b.x - a.x || .01, y = b.y - a.y || .01, h = Math.hypot(x, y), over = a.r + b.r + 10 - h; if (over <= 0) continue;
      const share = b.r ** 2 / (a.r ** 2 + b.r ** 2), u = x / h * over, v = y / h * over; a.x -= u * share; a.y -= v * share; b.x += u * (1 - share); b.y += v * (1 - share);
    }
    for (const a of all) { const h = Math.hypot(a.x, a.y), most = 984 - a.r; if (h > most) { a.x *= most / h; a.y *= most / h; } }
  }
  return windows;
}
const pc = v => (50 + v / 20.04).toFixed(3) + '%', RINGS = [[1000, 250], [3000, 285], [10000, 189]];
const ringAt = ([km, turn], k) => { const r = reach(km, k), t = turn * Math.PI / 180; return [r, r * Math.sin(t), -r * Math.cos(t)]; };
function drawMap(isOpen, withLand) {
  const k = isOpen ? OPEN : NEAR, at = isOpen ? opened() : null, order = PLACES.map((p, i) => i).sort((a, b) => (PLACES[b][4] || 0) - (PLACES[a][4] || 0));
  return `<svg class="disc" viewBox="-1002 -1002 2004 2004" aria-hidden="true"><circle r="1000" fill="var(--disc)"/>${RINGS.map(r => `<circle class="ring" r="${Math.round(ringAt(r, k)[0])}"/>`).join('')}<path class="land" d="${withLand ? land(k) : ''}"/></svg>`
    + RINGS.map(r => { const [, x, y] = ringAt(r, k); return `<span class="km" aria-hidden="true" style="left:${pc(x)};top:${pc(y)}">${r[0].toLocaleString('en')} km</span>`; }).join('')
    + order.map(i => { const p = PLACES[i], a = at && at[i], place = a ? ` style="left:${pc(a.x)};top:${pc(a.y)};width:${(a.r / 10.02).toFixed(3)}%"` : '';
      return p[4] ? `<a class="eye" data-i="${i}" href="${ROOT + p[1]}/" aria-label="${about(p)}"${place}>${a ? `<img src="${thumb(p[7])}" alt="" decoding="async">` : ''}</a>` : `<span class="eye bare" data-i="${i}" role="img" aria-label="${about(p)}"${place}></span>`; }).join('')
    + '<svg class="disc way" viewBox="-1002 -1002 2004 2004" aria-hidden="true"></svg><span class="flag" aria-hidden="true"></span>';
}
const bezier = (s, a, b) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3, EASE = 'cubic-bezier(.2,.7,.1,1)', TIME = 620;
const eased = t => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const s = (a + b) / 2; bezier(s, .2, .1) < t ? a = s : b = s; } return bezier(a, .7, 1); };

// brings a drawn map to life; "choose" hears which country the pointer or the keyboard is on, "go" that one was pressed
function liveMap(el, { isOpen, choose = () => {}, go }) {
  const eyes = PLACES.map((p, i) => el.querySelector(`[data-i="${i}"]`)), flag = el.querySelector('.flag'), way = el.querySelector('.way'), coastline = el.querySelector('.land'), rings = [...el.querySelectorAll('.ring')], kms = [...el.querySelectorAll('.km')];
  const m = { el, at: -1, isOpen }, D = () => el.clientWidth, spots = () => m.isOpen ? opened() : m.closed;
  let frame = 0;
  const first = PLACES.reduce((n, p, i) => (p[4] || 0) > (PLACES[n][4] || 0) ? i : n, 0);
  // the window on the chosen country is at least this wide
  const wide = i => { const r = spots()[i].r, least = (D() < 520 ? 34 : 56) / (D() / 2 - 1) * 1000; return PLACES[i][4] ? Math.max(r * 1.1, Math.min(least, 190)) : r; };
  // a cover shows once it has arrived; on the closed map it goes again with its window
  const show = eye => { const img = eye.querySelector('img'), ready = () => { if (m.isOpen || eye.classList.contains('at')) eye.classList.add('in'); }; if (!img) return; if (img.complete && img.naturalWidth) return ready(); if (img.dataset.seen) return; img.dataset.seen = 1; img.addEventListener('load', ready); img.addEventListener('error', () => img.remove()); };
  function scale(k) {
    coastline.setAttribute('d', land(k));
    RINGS.forEach((r, i) => { const [w, x, y] = ringAt(r, k); rings[i].setAttribute('r', Math.round(w)); kms[i].style.left = pc(x); kms[i].style.top = pc(y); });
  }
  m.paint = () => {
    if (!D()) return;
    if (!coastline.getAttribute('d')) scale(m.isOpen ? OPEN : NEAR);
    if (!m.isOpen) { m.closed = closed(D()); eyes.forEach((e, i) => { const a = m.closed[i]; e.style.left = pc(a.x); e.style.top = pc(a.y); e.style.width = (a.r / 10.02).toFixed(3) + '%'; }); }
    else eyes.forEach(show);
    if (m.at >= 0) { const i = m.at; m.at = -1; m.choose(i); }
  };
  m.choose = (i, focus) => {
    if (i === m.at) return;
    if (m.at >= 0) { const e = eyes[m.at]; e.classList.remove('at'); if (!m.isOpen) e.classList.remove('in'); e.style.width = (spots()[m.at].r / 10.02).toFixed(3) + '%'; e.tabIndex = -1; }
    m.at = i; flag.textContent = i < 0 ? '' : PLACES[i][0]; (eyes[i] || eyes[first]).tabIndex = 0;
    if (i < 0) return choose(i);
    const e = eyes[i], p = PLACES[i], a = spots()[i], r = wide(i);
    if (p[4] && !e.firstChild) e.innerHTML = `<img src="${thumb(p[7])}" alt="" decoding="async">`;
    e.classList.add('at'); show(e); e.style.width = (r / 10.02).toFixed(3) + '%';
    // the name lies on the lower edge of the window, inside the disc's square
    const half = flag.offsetWidth / 2, W = D(), u = W / 2004, x = Math.max(half, Math.min(W - half, W / 2 + a.x * u)), y = Math.min(W - 15, W / 2 + (a.y + r) * u + (p[4] ? 2 : 20));
    flag.style.left = x + 'px'; flag.style.top = y + 'px';
    if (focus) e.focus({ preventScroll: true });
    choose(i);
  };
  // countries that belong together: their windows stay clear, the others fade, and a line joins them in order
  m.mark = (order, ring) => {
    const on = new Set(order); el.classList.toggle('some', !ring && on.size > 0);
    eyes.forEach((e, i) => { e.classList.toggle('on', on.has(i)); e.classList.toggle('here', !!ring && on.has(i)); });
    const a = spots(), at = i => Math.round(a[i].x) + ' ' + Math.round(a[i].y), d = 'M' + order.map(at).join('L');
    way.innerHTML = order.length > 1 && !ring ? `<path d="${d}"/><path d="${d}"/>${each(order).map(i => `<circle cx="${at(i).replace(' ', '" cy="')}" r="13"/>`).join('')}` : '';
  };
  // every window grows from its dot, or closes to it, while the middle of the map opens up; "small" is the width of the closed map
  m.turn = (small, from, back) => {
    cancelAnimationFrame(frame); const u = D() / 2004, a = closed(small), b = opened(), lead = from >= 0 && eyes[from].querySelector('img');
    if (lead) { lead.style.transition = 'none'; eyes[from].classList.add('in'); } // its picture is there already
    if (from >= 0) eyes[from].style.zIndex = 9;
    eyes.forEach((e, i) => { const r = i === from ? 56 / (small / 2 - 1) * 1000 : a[i].r, steps = [{ transform: `translate(${(a[i].x - b[i].x) * u}px,${(a[i].y - b[i].y) * u}px) scale(${r / b[i].r})` }, { transform: 'none' }]; e.animate(back ? steps.reverse() : steps, { duration: TIME, easing: EASE, fill: 'both' }).onfinish = ev => { if (!back) { ev.target.cancel(); e.style.zIndex = ''; } };
      if (back && i !== from && e.firstChild) e.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TIME / 2, delay: TIME / 4, fill: 'both' }); });
    const start = performance.now(), [k0, k1] = back ? [OPEN, NEAR] : [NEAR, OPEN];
    const step = now => { const t = Math.min(1, Math.max(0, (now - start) / TIME)); scale(k0 * (k1 / k0) ** eased(t)); if (t < 1) frame = requestAnimationFrame(step); };
    step(start); 
  };
  m.eye = i => eyes[i];
  // the country under a pointer: the closest one, and a finger may be further off than a mouse
  const near = (e, far) => { const b = el.getBoundingClientRect(), u = b.width / 2004, x = (e.clientX - b.left) / u - 1002, y = (e.clientY - b.top) / u - 1002, off = i => { const a = spots()[i]; return Math.hypot(a.x - x, a.y - y) - (i === m.at && !m.isOpen ? 0 : a.r); };
    const best = PLACES.map((p, i) => i).sort((p, q) => off(p) - off(q))[0]; return off(best) * u < far ? best : -1; };
  const inside = e => { if (m.at < 0) return false; const b = eyes[m.at].getBoundingClientRect(); return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width / 2; };
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const i = near(e, m.isOpen ? 3 : 14); if (i >= 0) m.choose(i); else if (m.isOpen && !inside(e)) m.choose(-1); });
  el.addEventListener('pointerleave', e => { if (m.isOpen && e.pointerType === 'mouse') m.choose(-1); });
  el.addEventListener('focusin', e => { const g = e.target.closest('.eye'); if (g && g.matches(':focus-visible')) m.choose(+g.dataset.i); });
  el.addEventListener('focusout', () => { if (m.isOpen) m.choose(-1); });
  let finger = false; el.addEventListener('pointerdown', e => finger = e.pointerType !== 'mouse');
  el.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    let i = m.at;
    if (e.detail) { // a press; on the closed map a finger first chooses, then opens
      const again = inside(e); i = again && !m.isOpen ? m.at : near(e, finger ? 26 : 14); if (i < 0) return void e.preventDefault();
      if (finger && !again && !m.isOpen) { e.preventDefault(); return m.choose(i); }
    } else { const g = e.target.closest('.eye'); if (!g) return; i = +g.dataset.i; }
    if (!go) { const a = eyes[i]; if (PLACES[i][4] && a !== e.target.closest('.eye')) { e.preventDefault(); location.href = a.href; } return; }
    e.preventDefault(); if (PLACES[i][4]) go(i);
  });
  // an arrow key goes to the closest country on that side
  el.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const all = spots(), i = m.at < 0 ? first : m.at, a = all[i];
    const best = all.map((q, j) => { const x = q.x - a.x, y = q.y - a.y, h = Math.hypot(x, y), on = x * d[0] + y * d[1]; return [j !== i && on > 0 ? h / (on / h) ** 2 : Infinity, j]; }).sort((p, q) => p[0] - q[0])[0]; if (best[0] < Infinity) m.choose(best[1], true); });
  eyes.forEach((e, i) => e.tabIndex = i === first ? 0 : -1);
  m.first = first; return m;
}

/* ---------- The photographs ----------
   albums.json has a row per photograph under the name of its album: id, title, date, width, height.
   The photographs of one month are a set as well, with the countries in the order in which they were visited. */
function library(albums) {
  const sets = new Map(), all = [], months = [];
  PLACES.forEach((p, i) => { if (!p[4]) return; const photos = albums[p[1]].map(([id, title, date, w, h]) => ({ id, title, date, w, h, i })); sets.set(p[1], { key: p[1], name: p[0], order: [i], photos }); all.push(...photos); });
  for (const q of all.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) {
    const key = q.date.slice(0, 7); let s = sets.get(key);
    if (!s) { sets.set(key, s = { key, month: true, name: `${MONTHS[key.slice(5) - 1]} ${key.slice(0, 4)}`, order: [], photos: [] }); months.push(s); }
    if (s.order[s.order.length - 1] !== q.i) s.order.push(q.i); s.photos.push(q);
  }
  return { sets, months };
}

/* ---------- Views ----------
   The text of a page, as HTML. The pages under /photography/ are made of the same views. */
const album = i => ROOT + PLACES[i][1] + '/', sheet = q => `${album(q.i)}photo-${q.id}/`, seen = s => list(each(s.order).map(i => the(PLACES[i][0])));
const cross = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>', chevron = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8'}"/></svg>`;
const views = {
  // beside the whole map: the countries by name, and the photographs of every month
  world(lib) {
    const from = +lib.months[0].key.slice(0, 4), to = +lib.months[lib.months.length - 1].key.slice(0, 4), wide = (to - from + 1) * 12, most = Math.max(...lib.months.map(s => s.photos.length));
    return `<h1 tabindex="-1">${TOTAL} photographs from ${ALBUMS.length} countries</h1>`
      + '<p class="note">The world as seen from Wageningen, on a logarithmic scale. Circles grow with the number of photographs and make room for each other. Open ones have no album yet.</p>'
      + `<ul class="names">${PLACES.map((p, i) => p[4] ? `<li><a href="${album(i)}" data-i="${i}">${p[0]}</a> <span>${p[4]}</span></li>` : '').join('')}</ul>`
      + `<div class="time"><p id="permonth">Photographs per month</p><div class="months" role="group" aria-labelledby="permonth">${lib.months.map((s, n) => { const [y, m] = s.key.split('-').map(Number); return `<a href="${ROOT + s.key}/" data-key="${s.key}" aria-label="${s.name}, ${count(s.photos.length).toLowerCase()} from ${seen(s)}" style="left:${(((y - from) * 12 + m - 1) / wide * 100).toFixed(2)}%;width:${(100 / wide).toFixed(3)}%;--n:${(s.photos.length / most).toFixed(3)}"${n ? ' tabindex="-1"' : ''}></a>`; }).join('')}</div>`
      + `<div class="years" aria-hidden="true">${Array.from({ length: to - from + 1 }, (_, n) => `<span>${from + n}</span>`).join('')}</div><p class="tale" aria-hidden="true">From ${lib.months[0].name} to ${lib.months[lib.months.length - 1].name}</p></div>`;
  },
  // beside an album or a month
  side: s => `<a class="pill up" href="${ROOT}" data-up>All countries</a><h1 tabindex="-1">${s.name}</h1><p class="q">${count(s.photos.length)} from ${s.month ? seen(s) : `<span class="nb">${when(s.photos.map(q => q.date))}</span>`}</p>`,
  // the photographs in rows, an album by month and a month by country
  rows(s, lib) {
    const parts = [];
    for (const q of s.photos) { const by = s.month ? q.i : q.date.slice(0, 7), g = parts[parts.length - 1]; if (g && g.by === by) g.photos.push(q); else parts.push({ by, photos: [q] }); }
    const all = s.month ? lib.months : ALBUMS.map(p => lib.sets.get(p[1])), next = all[all.indexOf(s) + 1] || (s.month ? null : all[0]), few = s.photos.length < 3 ? ' few' : '';
    return parts.map(g => `<section>${parts.length > 1 ? `<h2>${s.month ? `${PLACES[g.by][0]}, ` : ''}${when(g.photos.map(q => q.date))}</h2>` : ''}<div class="row${few}">${g.photos.map(q => `<a class="tile" href="${sheet(q)}" style="--a:${(q.w / q.h).toFixed(4)}"><img src="${thumb(q.id)}" width="${q.w}" height="${q.h}" alt="${safe(q.title)}, ${PLACES[q.i][0]}" loading="lazy" decoding="async"></a>`).join('')}</div></section>`).join('')
      + (next ? `<a class="next" href="${ROOT + next.key}/"><img src="${thumb(PLACES[next.order[0]][7])}" width="96" height="96" alt="" loading="lazy" decoding="async"><span>${s.month ? 'Next month' : 'Next album'} <b>${next.name}</b></span></a>` : '');
  },
  // one photograph, with the way to the ones before and after it
  photo(s, n, tag = 'h2') {
    const q = s.photos[n], turn = (d, name, rel) => { const o = s.photos[n + d]; return o ? `<a class="arrow" rel="${rel}" href="${sheet(o)}" aria-label="${name}">${chevron(d)}</a>` : `<span class="arrow off">${chevron(d)}</span>`; };
    return `<a class="shut" href="${ROOT + s.key}/" data-up aria-label="Close, back to ${s.name}">${cross}</a>`
      + `<div class="frame"><img src="${large(q.id)}" width="${q.w}" height="${q.h}" alt="${safe(q.title)}, ${PLACES[q.i][0]}" style="--a:${(q.w / q.h).toFixed(4)};background-image:url(${thumb(q.id)})"></div>`
      + `<div class="tell"><div><${tag} tabindex="-1">${safe(q.title)}</${tag}><p>${PLACES[q.i][0]}, ${day(q.date)}</p></div><div class="steps">${turn(-1, 'Previous photograph', 'prev')}<div class="ticks" role="img" aria-label="${n + 1} of ${s.photos.length}">${s.photos.map((_, i) => i === n ? '<b></b>' : '<i></i>').join('')}</div>${turn(1, 'Next photograph', 'next')}</div></div>`;
  },
};

/* ---------- An open Footprint ----------
   "root" holds a hall, with the text, the map and the rows of an album, and a viewer for one photograph on top of it.
   A view is { key, id }: an album or a month, and the photograph that is open in it. Without a key it is the whole map. */
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const box = el => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
const play = (el, steps, more) => still() || !el ? null : el.animate(steps, { duration: TIME, easing: EASE, fill: 'backwards', ...more });
const lift = (el, delay = 0) => play(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay });
// the steps of a photograph from where it was before: a round window on its middle, or a box of the same proportions
function flight(el, from) {
  const b = box(el), small = Math.min(b.w, b.h), s = from.round ? from.w / small : from.w / b.w, x = from.x + from.w / 2 - b.x - b.w / 2, y = from.y + from.h / 2 - b.y - b.h / 2;
  const cut = r => from.round ? { clipPath: `circle(${r}px)` } : {};
  return [{ transform: `translate(${x}px,${y}px) scale(${s})`, ...cut(small / 2) }, { transform: 'none', ...cut(Math.hypot(b.w, b.h) / 2) }];
}

function stage(root, { url }) {
  const part = name => root.querySelector('.' + name), hall = part('hall'), side = part('intro'), rows = part('photos'), viewer = part('viewer'), orb = part('orb');
  let lib = null, now = null, kept = 0, landing = null; // kept: how far the page beside the whole map was scrolled; landing: a photograph on its way back
  if (!orb.firstChild) orb.innerHTML = drawMap(true);
  const map = liveMap(orb, { isOpen: true, go: i => lib ? to({ key: PLACES[i][1] }) : location.href = album(i),
    choose: i => side.querySelectorAll('.names a').forEach(a => a.classList.toggle('at', +a.dataset.i === i)) });
  map.paint();
  const tile = id => id && rows.querySelector(`.tile[href$="photo-${id}/"]`), onScreen = b => b.y < innerHeight && b.y + b.h > 0;

  function show(v, from = {}) {
    const old = now, set = v.key ? lib.sets.get(v.key) : null; now = v;
    if (!old || old.key !== v.key) turnTo(set, old, from);
    if (v.id) openPhoto(set, set.photos.findIndex(q => q.id === v.id), old && old.id, from); else if (old && old.id) closePhoto(old.id);
  }
  // the whole map, an album or a month: the map moves to its new place and the rest follows
  function turnTo(set, old, from) {
    const seenMap = from.map || (old && orb.offsetWidth ? box(orb) : null), i = set && !set.month ? set.order[0] : -1;
    const eye = from.eye || (old && !old.key && i >= 0 ? { ...box(map.eye(i)), round: true } : null);
    if (old && !old.key) kept = hall.scrollTop;
    root.dataset.view = set ? 'set' : 'world';
    side.innerHTML = set ? views.side(set) : views.world(lib); rows.innerHTML = set ? views.rows(set, lib) : ''; hall.scrollTop = set ? 0 : kept;
    map.choose(-1); map.paint(); map.mark(set ? set.order : [], set && !set.month);
    if (still()) return;
    if (seenMap && orb.offsetWidth) {
      const b = box(orb); if (from.map) map.turn(seenMap.w, from.eye ? -1 : from.i);
      play(orb, [{ transformOrigin: '0 0', transform: `translate(${seenMap.x - b.x}px,${seenMap.y - b.y}px) scale(${seenMap.w / b.w})` }, { transformOrigin: '0 0', transform: 'none' }]);
    }
    [...side.children].forEach((el, n) => lift(el, 60 + n * 50));
    if (!set) return;
    const tiles = [...rows.querySelectorAll('.tile')].filter(t => onScreen(box(t))), lead = eye && tiles.find(t => t.href.endsWith(`photo-${PLACES[i][7]}/`) && box(t).y + box(t).h * .8 < innerHeight);
    if (lead) { lead.style.zIndex = 5; const run = play(lead, flight(lead, eye)); if (run) run.onfinish = () => lead.style.zIndex = ''; }
    tiles.filter(t => t !== lead).forEach((t, n) => lift(t, 120 + n * 35)); rows.querySelectorAll('h2,.next').forEach(el => lift(el, 120));
  }

  function openPhoto(set, n, before, from) {
    if (landing) landing();
    const fresh = viewer.hidden || !before, last = fresh ? null : viewer.querySelector('.frame img'), step = last ? n - set.photos.findIndex(q => q.id === before) : 0, b = fresh && tile(now.id) && box(tile(now.id));
    viewer.hidden = false; hall.inert = true; viewer.innerHTML = views.photo(set, n);
    const img = viewer.querySelector('.frame img'), tell = part('tell').firstChild;
    if (last && !still()) { // the one before gives way
      last.className = 'gone'; last.alt = ''; img.before(last); const x = Math.sign(step) * 40;
      play(last, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-x}px)` }], { duration: 260, fill: 'both' }).onfinish = () => last.remove();
      play(img, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 320 }); lift(tell);
    } else if (fresh) {
      play(viewer, [{ backgroundColor: 'rgb(21 15 69/0)' }, { backgroundColor: 'rgb(21 15 69)' }], { duration: 320 });
      if (b && onScreen(b)) play(img, flight(img, b), { duration: 480 }); else lift(img); lift(tell, 140); lift(part('steps'), 180); lift(part('shut'), 180);
    }
    for (const q of [set.photos[n + 1], set.photos[n - 1]]) if (q) new Image().src = large(q.id);
  }
  function closePhoto(id) {
    const img = viewer.querySelector('.frame img'), t = tile(id); hall.inert = false;
    if (t && !onScreen(box(t))) t.scrollIntoView({ block: 'center', behavior: 'instant' });
    landing = () => { landing = null; viewer.hidden = true; viewer.innerHTML = ''; };
    if (still() || !t || !img) landing();
    else {
      for (const el of [part('tell'), part('shut')]) play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'both' });
      play(viewer, [{ backgroundColor: 'rgb(21 15 69)' }, { backgroundColor: 'rgb(21 15 69/0)' }], { duration: 380, fill: 'both' });
      play(img, flight(img, box(t)).reverse(), { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => landing && landing();
    }
    if (t) t.focus({ preventScroll: true });
  }

  /* The address keeps the view. Going deeper adds an entry to the history of the browser, so its way back leads up again;
     an entry knows how many of them were added and whether the view above lies right before it. */
  const entry = () => history.state && history.state.foot >= 0 ? history.state : { foot: 0, up: false };
  const link = v => { const q = v.id && lib.sets.get(v.key).photos.find(q => q.id === v.id); return url(q ? { key: PLACES[q.i][1], id: v.id } : v); };
  function to(v) {
    const e = entry(), deeper = (v.key && !now.key) || (v.id && !now.id), old = now;
    if (deeper) history.pushState({ foot: e.foot + 1, up: true, set: v.key }, '', link(v)); else history.replaceState({ ...e, set: v.key }, '', link(v));
    show(v); if (!v.id || !old.id || v.key !== old.key) settle(old); else viewer.querySelector('h2,h1').focus({ preventScroll: true });
  }
  function up() {
    if (entry().up) return history.back();
    const old = now, v = now.id ? { key: now.key } : {}; history.replaceState(entry(), '', link(v)); show(v); settle(old);
  }
  // the keyboard and a screen reader go on from the heading, or from the link that led away
  function settle(old) {
    const from = !now.key && old && old.key ? side.querySelector(`[href="${ROOT + old.key}/"]`) : null;
    if (from) { if (from.dataset.key) hold(from.dataset.key); from.focus({ preventScroll: true }); } else if (now.id) viewer.querySelector('h2,h1').focus({ preventScroll: true }); else if (!(old && old.id)) side.querySelector('h1').focus({ preventScroll: true });
  }

  // a month under the pointer or the keyboard: its countries on the map, joined in the order of the photographs
  const bars = () => [...side.querySelectorAll('.months a')];
  function hold(key) {
    const s = key && lib && lib.sets.get(key), tale = side.querySelector('.tale'); if (!tale) return;
    bars().forEach(b => { b.classList.toggle('at', b.dataset.key === key); if (key) b.tabIndex = b.dataset.key === key ? 0 : -1; });
    tale.dataset.rest ||= tale.textContent; tale.textContent = s ? `${s.name}: ${seen(s)}` : tale.dataset.rest; map.mark(s ? s.order : []);
  }
  const barAt = e => { const m = e.target.closest('.months'); return m && bars().map(b => [Math.abs(box(b).x + box(b).w / 2 - e.clientX), b]).sort((p, q) => p[0] - q[0])[0][1]; };
  side.addEventListener('pointermove', e => { const b = barAt(e); if (b && !b.classList.contains('at')) hold(b.dataset.key); });
  side.addEventListener('pointerout', e => { const m = e.target.closest('.months'); if (m && !m.contains(e.relatedTarget)) hold(''); });
  side.addEventListener('pointerover', e => { const a = e.target.closest('.names a'); if (a && e.pointerType === 'mouse') map.choose(+a.dataset.i); });
  side.addEventListener('pointerout', e => { if (e.target.closest('.names a')) map.choose(-1); });
  side.addEventListener('focusin', e => { const a = e.target; if (!a.matches(':focus-visible')) return; if (a.dataset.key) hold(a.dataset.key); else if (a.dataset.i) map.choose(+a.dataset.i); });
  side.addEventListener('focusout', e => { if (e.target.dataset.key) hold(''); else if (e.target.dataset.i) map.choose(-1); });

  root.addEventListener('click', e => {
    if (e.defaultPrevented || !lib || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (e.target.closest('.ticks')) { const t = part('ticks'), b = box(t), s = lib.sets.get(now.key), n = Math.max(0, Math.min(s.photos.length - 1, Math.floor((e.clientX - b.x) / b.w * s.photos.length))); if (s.photos[n].id !== now.id) to({ key: now.key, id: s.photos[n].id }); return; }
    const a = barAt(e) || e.target.closest('a[href]'); if (!a || !a.getAttribute('href').startsWith(ROOT)) return;
    e.preventDefault(); if ('up' in a.dataset) return up();
    const v = view(a.getAttribute('href').slice(ROOT.length)); if (v.id) v.key = now.key; to(v);
  });
  // a finger pulls the next or the previous photograph in
  let start = null;
  viewer.addEventListener('pointerdown', e => start = e.pointerType !== 'mouse' && e.isPrimary && e.target.closest('.frame') ? [e.clientX, e.clientY] : null);
  viewer.addEventListener('pointerup', e => { if (!start) return; const x = e.clientX - start[0], y = e.clientY - start[1]; start = null; if (Math.abs(x) > 40 && Math.abs(x) > 1.5 * Math.abs(y)) turn(x < 0 ? 1 : -1); });
  viewer.addEventListener('pointercancel', () => start = null);
  function turn(d) { const s = lib.sets.get(now.key), q = s.photos[s.photos.findIndex(q => q.id === now.id) + d]; if (q) to({ key: now.key, id: q.id }); }
  // Escape goes up one view; it returns false on the whole map, where the page around Footprint may have a use for it
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !lib || !now) return true;
    if (e.key === 'Escape') { if (!now.key) return false; up(); }
    else if (now.id && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (e.key.startsWith('Arrow') && document.activeElement.dataset.key) { const all = bars(), b = all[all.indexOf(document.activeElement) + (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1)]; e.preventDefault(); if (b) b.focus({ preventScroll: true }); }
    return true;
  }
  return { map, orb, key, entry,
    get now() { return now; },
    start(l, v, from) { lib = l; if (from) { now = null; viewer.hidden = true; viewer.innerHTML = ''; hall.inert = false; show(v, from); } else { now = v; if (v.id && !rows.firstChild) { const set = lib.sets.get(v.key); root.dataset.view = 'set'; side.innerHTML = views.side(set); rows.innerHTML = views.rows(set, lib); map.paint(); map.mark(set.order, true); hall.inert = true; } else if (v.key) map.mark(lib.sets.get(v.key).order, !lib.sets.get(v.key).month); } },
    back(v) { const old = now; show(v); settle(old); }, settle };
}
// the view in the rest of an address: nothing, "norway/" or "norway/photo-0123456789abcdef/"
const view = rest => { const [, key, id] = rest.match(/^([a-z-]+|\d{4}-\d{2})?\/?(?:photo-([0-9a-f]{16}))?\/?$/) || []; return { key: key || '', id: id || '' }; };
const known = (lib, v) => !v.key || (lib.sets.has(v.key) && (!v.id || lib.sets.get(v.key).photos.some(q => q.id === v.id)));
let loading; const load = () => loading ||= fetch(ROOT + 'albums.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(library).catch(e => { loading = null; throw e; });

/* ---------- The section on the home page ----------
   The map with its windows closed to dots, but for the chosen country. "Open", a window or the line of text opens Footprint
   over the page as a dialog. The address becomes /#footprint/ with the view, and such a link opens it directly. */
function section(el, { lamp }) {
  const orb = el.querySelector('.orb'), line = el.querySelector('.read'), usable = /^https?:$/.test(location.protocol) && !('links' in el.dataset), page = document.documentElement;
  orb.innerHTML = drawMap(false);
  const map = liveMap(orb, { isOpen: false, go: usable ? i => open({ key: PLACES[i][1], id: '' }, true) : null,
    choose: i => { if (i >= 0) line.innerHTML = `${about(PLACES[i])}.` + (PLACES[i][4] ? ` <a class="nb" href="${album(i)}">Open the album</a>` : ''); } });
  const paint = () => { map.paint(); if (map.at < 0) map.choose(map.first); };
  if (!usable) return { paint };

  let on = false, going = false, finish = null, dialog = null, s = null; // finish: ends a closing that is still under way
  const read = lib => { if (!location.hash.startsWith('#footprint/')) return null; const rest = location.hash.slice(11), v = view(rest === 'world' ? '' : rest), set = history.state && history.state.set; if (v.id && lib.sets.has(set)) v.key = set; return known(lib, v) ? v : { key: '', id: '' }; };
  function build() {
    dialog = document.createElement('div'); dialog.className = 'foot'; dialog.hidden = true;
    for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Footprint']]) dialog.setAttribute(k, v);
    dialog.innerHTML = '<div class="leave"><button class="out" type="button"><img src="/home/portrait.webp" width="36" height="36" alt=""><b>Back<span> to the website</span></b></button><strong>Footprint</strong></div><div class="hall"><div class="left"><div class="intro"></div><div class="orb"></div></div><div class="photos"></div></div><div class="viewer" hidden></div>';
    dialog.querySelector('.leave').append(lamp()); dialog.querySelector('.out').addEventListener('click', leave); document.body.append(dialog); dialog.hidden = false;
    s = stage(dialog, { url: v => '#footprint/' + (v.key ? v.key + (v.id ? `/photo-${v.id}` : '') : 'world') });
  }
  const others = off => { for (const n of document.body.children) if (n !== dialog) n.inert = off; page.classList.toggle('playing', off); };
  // the part of the window that the section takes, as a clip of the dialog
  const band = () => { const b = box(el); return `inset(${Math.max(0, b.y)}px 0 ${Math.max(0, innerHeight - b.y - b.h)}px 0)`; };
  async function open(v, push, quiet) {
    let lib; try { lib = await load(); } catch { location.href = ROOT + (v.key ? v.key + '/' : ''); return; }
    if (on) return; if (finish) finish(); on = true;
    const from = quiet ? {} : { map: box(orb), i: map.at }, start = band(), i = map.at; if (!quiet && i >= 0 && v.key && PLACES[i][1] === v.key) from.eye = { ...box(map.eye(i)), round: true };
    if (push) history.pushState({ foot: 1, up: false, set: v.key }, '', '#footprint/' + (v.key || 'world'));
    if (dialog) dialog.hidden = false; else build();
    others(true); s.start(lib, v, from); dialog.querySelector('.out').focus({ preventScroll: true });
    if (!quiet) { play(dialog, [{ clipPath: start }, { clipPath: 'inset(0)' }]); play(dialog.querySelector('.leave'), [{ transform: 'translateY(-100%)' }, { transform: 'none' }]); }
  }
  function close() {
    on = false; const i = PLACES.findIndex(p => p[4] && p[1] === s.now.key), m = box(el); if (i >= 0) map.choose(i); if (m.y + m.h / 2 < 63 || m.y + m.h / 2 > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    finish = () => { finish = null; dialog.hidden = true; others(false); dialog.getAnimations({ subtree: true }).forEach(a => a.cancel()); dialog.querySelectorAll('.eye').forEach(e => e.style.zIndex = ''); el.querySelector('.knock').focus({ preventScroll: true }); };
    if (still()) return finish();
    const to = box(orb), b = box(s.orb);
    if (!s.now.key) { s.map.turn(to.w, map.at, true); play(s.orb, [{ transformOrigin: '0 0', transform: 'none' }, { transformOrigin: '0 0', transform: `translate(${to.x - b.x}px,${to.y - b.y}px) scale(${to.w / b.w})` }], { fill: 'both' }); }
    for (const part of dialog.querySelectorAll(s.now.key ? '.left,.photos,.frame,.tell,.shut' : '.intro')) play(part, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'both' });
    play(dialog.querySelector('.leave'), [{ transform: 'none' }, { transform: 'translateY(-100%)' }], { fill: 'both' });
    play(dialog, [{ clipPath: 'inset(0)' }, { clipPath: band() }], { fill: 'both' }).onfinish = () => finish && finish();
  }
  function leave() { const n = s.entry().foot; if (n) { going = true; history.go(-n); } else { history.replaceState(null, '', '#footprint'); close(); } }
  addEventListener('popstate', () => {
    if (going) { going = false; if (location.hash.startsWith('#footprint/')) history.replaceState(null, '', '#footprint'); return close(); }
    if (!on && !location.hash.startsWith('#footprint/')) return;
    load().then(lib => { const v = read(lib); if (v && on) s.back(v); else if (v) open(v, false); else if (on) close(); }, () => {});
  });
  document.addEventListener('keydown', e => { if (on && !s.key(e)) leave(); });
  el.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !a.getAttribute('href').startsWith(ROOT)) return; e.preventDefault(); open(view(a.getAttribute('href').slice(ROOT.length)), true); });
  // the list of photographs is fetched once the section comes near, the covers once somebody turns to it
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load().catch(() => {}); } }, { rootMargin: '1200px 0px' }); near.observe(el);
  el.addEventListener('pointerenter', () => { if (!(navigator.connection && navigator.connection.saveData)) for (const p of ALBUMS) new Image().src = thumb(p[7]); }, { once: true });
  if (location.hash.startsWith('#footprint/')) load().then(lib => open(read(lib), false, true), () => {});
  return { paint };
}

/* ---------- A page of its own ----------
   The page arrives with its text and pictures. From here on, links inside Footprint change the view without a new page. */
function alone(root) {
  const page = document.documentElement, night = matchMedia('(prefers-color-scheme:dark)'), lamp = root.querySelector('.theme'), dark = () => page.dataset.theme ? page.dataset.theme === 'dark' : night.matches, told = () => lamp.setAttribute('aria-pressed', String(dark()));
  lamp.addEventListener('click', () => {
    const flip = () => { page.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', page.dataset.theme); } catch { /* private window: the choice lasts until the page closes */ } told(); };
    if (still() || !document.startViewTransition) return flip();
    const b = box(lamp), x = b.x + b.w / 2, y = b.y + b.h / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), at = `at ${x / innerWidth * 100}% ${y / innerHeight * 100}%`, big = far / (Math.hypot(innerWidth, innerHeight) / Math.SQRT2) * 100;
    document.startViewTransition(flip).ready.then(() => page.animate({ clipPath: [`circle(0% ${at})`, `circle(${big}% ${at})`] }, { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }), () => {});
  });
  night.addEventListener('change', told); addEventListener('storage', e => { if (e.key === 'theme' && e.newValue) { page.dataset.theme = e.newValue; told(); } }); told();
  const s = stage(root, { url: v => ROOT + (v.key ? v.key + '/' + (v.id ? `photo-${v.id}/` : '') : '') });
  const read = lib => { const v = view(location.pathname.slice(ROOT.length)), set = history.state && history.state.set; if (v.id && lib.sets.has(set) && lib.sets.get(set).photos.some(q => q.id === v.id)) v.key = set; return v; };
  document.addEventListener('keydown', e => s.key(e));
  load().then(lib => { const v = read(lib); if (!known(lib, v)) return; s.start(lib, v); addEventListener('popstate', () => s.back(read(lib))); }, () => {}); // without the list, every link opens its page
}

self.Footprint = { section, make: { PLACES, ROOT, PHOTOS, library, views, drawMap, when, count, seen, large, day } };
const own = self.document && document.querySelector('.foot[data-page]'); if (own) alone(own);
})(globalThis);
