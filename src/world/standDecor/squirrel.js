// The decoration of the squirrel's stand, in its own file so that it can grow
// without touching standDecor.js. standDecor.js calls both functions and hands
// over a kit of its helpers (see CANVAS_KIT and DECOR_KIT there).

// Paints this stand's pictures onto the shared atlas canvas, inside the
// 512 x 512 area starting at (x, y), and names each with kit.region(name, x, y,
// width, height). Names start with "squirrel-".
export function paintAtlas(context, { x, y }, kit) {
  kit.signBoard(context, x, y);
  context.font = kit.EMOJI_FONT(150);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('🐿️', x + 256, y + 134);
  kit.region('squirrel-sign', x, y, 512, 256);
}

// Adds the stand's decoration to `group` (stand space, front = +z) and returns
// its moving parts and lights: { strings, movers, halos, lanterns }.
// Not built yet: the sign, fairy lights and a lantern.
export function decorate(group, kit) {
  kit.signOnRoof(group, 'squirrel-sign');
  const halos = kit.fairyLights(group, [0xff5a5a, 0xffd23f, 0x5ad66b, 0x4ab0ff, 0xff7ad0]);
  return { halos, lanterns: [kit.hangingLantern(group, [-1.25, 2.38, 1.08])] };
}
