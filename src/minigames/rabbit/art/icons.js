// Small pictures for the map and the counters, made from the game's own pixel art.
import { buildCourse } from '../courses.js';
import { createRun } from '../run.js';
import { createRenderer } from './renderer.js';
import { sprites } from './sprites.js';

const THUMB_W = 96;
const THUMB_H = 60;

// A look at the beginning of course `number`.
export function courseThumbnail(number) {
  const canvas = document.createElement('canvas');
  const course = buildCourse(number, 1);
  const renderer = createRenderer(canvas, course, { reducedMotion: true });
  renderer.fixedSize(THUMB_W, THUMB_H);
  const run = createRun(course, { speed: 0 });
  run.body.x = 150;
  run.body.y = course.segments.find((s) => s.x0 <= 150 && 150 < s.x1)?.top ?? 0;
  renderer.draw(run, 0, { rabbit: false });
  return canvas;
}

// A copy of a sprite as its own canvas, to put into the page.
export function spriteIcon(name) {
  const art = sprites();
  const source = name === 'golden' ? art.goldenCarrot : name === 'carrot' ? art.carrot : art.rabbit[name];
  const canvas = document.createElement('canvas');
  canvas.width = source.w;
  canvas.height = source.h;
  canvas.getContext('2d').drawImage(source.canvas, 0, 0);
  return canvas;
}
