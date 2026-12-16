// Every input device is translated into these generic commands; the avatar and the
// mini-games only ever see commands (docs/adr/0001-input-as-generic-commands.md).
//
//   direction  { x, z }  move in a direction (keyboard, gamepad; not used yet)
//   select     { target } pick something: { kind: 'ground', point } or { kind: 'stand', id }
//   confirm               accept the current choice
//   back                  leave or cancel

export const COMMANDS = Object.freeze({
  DIRECTION: 'direction',
  SELECT: 'select',
  CONFIRM: 'confirm',
  BACK: 'back',
});

export function createCommandBus() {
  const handlers = new Set();
  return {
    emit(command) {
      for (const handler of handlers) handler(command);
    },
    subscribe(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };
}
