// Every input device is translated into these generic commands; the avatar and the
// mini-games only ever see commands (docs/adr/0001-input-as-generic-commands.md).
//
//   direction  { x, z }  move in a direction (keyboard; later gamepad)
//   select     { target } pick something: { kind: 'ground', point } or { kind: 'stand', id }
//                         (a stand picked by its picture on a signpost also has `signpost`, its index)
//   confirm               accept the current choice
//   back                  leave or cancel
//   undo                  take back the last step (the penguin's last arrow card)
//   release   { of }      the key or finger behind a `confirm` or `direction` was let go
//                         (`of` names that command). Only games that care about holding,
//                         such as the rabbit's higher jump, listen to it.

export const COMMANDS = Object.freeze({
  DIRECTION: 'direction',
  SELECT: 'select',
  CONFIRM: 'confirm',
  BACK: 'back',
  UNDO: 'undo',
  RELEASE: 'release',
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
