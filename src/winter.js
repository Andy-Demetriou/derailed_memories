// Winter theme: a bleak, overcast, freezing landscape. Thin wind-driven snow,
// dirty grey ground and lifeless, frost-dulled trees.
// Pure helpers only: nothing here touches the DOM at import time, so the
// module is safe to load from tests and from landscape.js.
const KEY = 'derailed.winter';

export function winterUnlocked(runs) {
  return Number.isSafeInteger(runs) && runs > 0;
}
export function loadWinter(runs) {
  if (!winterUnlocked(runs)) return false;
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
// Queue the first snowy journey without changing the scene behind the ending.
export function nextWinter(runs, current) {
  return winterUnlocked(runs) && (runs === 1 || current);
}
export function saveWinter(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage unavailable */ }
}

// Twilight sky per chapter: [horizon, middle, zenith]. Cold blue, no warmth.
export const winterPalettes = [
  ['#a9b8cf', '#5f7292', '#1a2236'],
  ['#b3b9cc', '#68708f', '#20233a'],
  ['#a6b9cc', '#566f8a', '#17263a'],
  ['#b2b4c8', '#656a8a', '#1f2237'],
];
// Fog, haze and mist share the horizon's blue-grey so distance melts into the sky.
export const WINTER_FOG = [158, 172, 194];
export const WINTER_GROUND = [[152, 160, 172], [158, 162, 173], [147, 158, 170], [155, 158, 170]];
export const WINTER_HAZE = '148,162,188';
export const WINTER_HAZE_RGB = '178,192,214';
export const WINTER_MIST = '178,190,210';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

// Dulls a sprite and lays thin, patchy, dirty snow on its upward-facing edges.
// A pixel is "top" when the opaque run above it in its column is shorter than
// the snow depth. Everything else is drained of colour so foliage looks
// frozen and lifeless rather than green.
export function snowify(src, { depth = 6, seed = 1 } = {}) {
  const w = src.width, h = src.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  let s = seed >>> 0;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const wobble = Array.from({ length: w }, () => rnd());
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const lum = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    d[i] = mix(d[i], lum * .92, .62);
    d[i + 1] = mix(d[i + 1], lum * .97, .62);
    d[i + 2] = mix(d[i + 2], lum * 1.06, .62);
  }
  for (let x = 0; x < w; x++) {
    let run = 9999;
    const local = depth * (.45 + .9 * wobble[x]) * (.75 + .5 * Math.sin(x * .11));
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 96) { run = 0; continue; }
      run++;
      if (run > local * 1.4) continue;
      if (rnd() < .22) continue;                       // patchy: gaps where it has blown off
      const k = clamp(run / local), fade = k < 1 ? 1 : 1 - (run - local) / (local * .4);
      if (fade <= 0) continue;
      const cover = clamp(fade * (.92 - .35 * k));
      const r = mix(212, 150, k), gg = mix(217, 157, k), b = mix(222, 165, k);
      d[i] = Math.round(mix(d[i], r, cover));
      d[i + 1] = Math.round(mix(d[i + 1], gg, cover));
      d[i + 2] = Math.round(mix(d[i + 2], b, cover));
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

// Gentle, quiet snow: small flakes drifting slowly down with a slight sway. The
// nearest layer gets a soft halo so it reads as out-of-focus depth. "Heavy"
// weather is only a little denser, never a storm.
export function drawSnowfall(g, W, H, t, { reduced = false, heavy = false } = {}) {
  const layers = heavy
    ? [[58, .7, .18, .30], [38, 1.2, .30, .42], [16, 2.0, .46, .50]]
    : [[34, .7, .15, .26], [20, 1.2, .26, .38], [8, 2.0, .40, .46]];
  const k = clamp(Math.min(W, H) / 700, .7, 1.6), time = reduced ? 0 : t;
  g.save();
  layers.forEach(([count, radius, speed, alpha], li) => {
    for (let i = 0; i < count; i++) {
      const sx = ((i * 127.1 + li * 311.7) % 1000) / 1000, sy = ((i * 269.5 + li * 183.3) % 1000) / 1000;
      const sway = Math.sin(time * .00045 * (.6 + sx) + i * 1.7 + li) * 16 * radius
        + Math.sin(time * .0013 + i * 2.9) * 2.5 * radius;
      const x = (((sx * W + sway + time * speed * .006 * W * .02) % W) + W) % W;
      const y = (sy * H + time * speed * .07 * (H / 800)) % H;
      const r = radius * k;
      if (li === 2) { g.fillStyle = `rgba(226,233,245,${alpha * .22})`; g.beginPath(); g.arc(x, y, r * 2.6, 0, 6.283); g.fill(); }
      g.fillStyle = `rgba(226,233,245,${alpha})`;
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
  });
  g.restore();
}
