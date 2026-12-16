// A tiny pixel painter for the rabbit's 16-bit look: shapes are set pixel by pixel
// (no smoothing), then turned into a canvas once and drawn as an image afterwards.
// Colours are '#rrggbb' strings; null is transparent.

export function createGrid(w, h) {
  return { w, h, px: new Array(w * h).fill(null) };
}

export function set(grid, x, y, colour) {
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return;
  grid.px[y * grid.w + x] = colour;
}

export function get(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return null;
  return grid.px[y * grid.w + x];
}

export function rect(grid, x, y, w, h, colour) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(grid, x + i, y + j, colour);
}

// Fills the pixels whose middle lies in the ellipse, turned by `angle` (radians).
export function ellipse(grid, cx, cy, rx, ry, colour, angle = 0) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const reach = Math.ceil(Math.max(rx, ry)) + 1;
  for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
    for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) set(grid, x, y, colour);
    }
  }
}

// An ellipse with a darker rim at the bottom, the usual 16-bit roundness.
export function shaded(grid, cx, cy, rx, ry, base, shade, angle = 0) {
  ellipse(grid, cx, cy, rx, ry, shade, angle);
  ellipse(grid, cx - 0.4, cy - 0.9, Math.max(0.6, rx - 0.7), Math.max(0.6, ry - 1), base, angle);
}

export function line(grid, x0, y0, x1, y1, colour) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) set(grid, x0 + ((x1 - x0) * i) / steps + 0.5, y0 + ((y1 - y0) * i) / steps + 0.5, colour);
}

// Polygon fill (even-odd), for triangles, spikes and mountains.
export function polygon(grid, points, colour) {
  const ys = points.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const cy = y + 0.5;
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) set(grid, x, y, colour);
    }
  }
}

// Draws a dark line around everything that is not transparent.
export function outline(grid, colour) {
  const edge = [];
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (get(grid, x, y) !== null) continue;
      if (get(grid, x - 1, y) || get(grid, x + 1, y) || get(grid, x, y - 1) || get(grid, x, y + 1)) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) set(grid, x, y, colour);
}

// Replaces colours, e.g. for a golden carrot.
export function recolour(grid, map) {
  const copy = createGrid(grid.w, grid.h);
  copy.px = grid.px.map((c) => (c && map[c]) || c);
  return copy;
}

export function mirror(grid) {
  const copy = createGrid(grid.w, grid.h);
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) copy.px[y * grid.w + x] = grid.px[y * grid.w + (grid.w - 1 - x)];
  return copy;
}

const rgbaCache = new Map();
function rgba(colour) {
  let value = rgbaCache.get(colour);
  if (value === undefined) {
    const n = parseInt(colour.slice(1), 16);
    value = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
    rgbaCache.set(colour, value);
  }
  return value;
}

export function toCanvas(grid) {
  const canvas = document.createElement('canvas');
  canvas.width = grid.w;
  canvas.height = grid.h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(grid.w, grid.h);
  grid.px.forEach((colour, i) => {
    if (!colour) return;
    image.data.set(rgba(colour), i * 4);
  });
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// Small seeded random numbers, so every course always looks the same.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
