// Tap to read aloud: every child-facing text that is not a button reads itself
// aloud when tapped, such as a task bubble, a hint or the result message. Such
// texts stay plain text for screen readers (no fake buttons); the 🔊 button next
// to a prompt stays the accessible control. Reading aloud is UI, not a game
// command (docs/adr/0001-input-as-generic-commands.md), so it never emits one.
// One delegated listener (attachReadAloud) serves all texts marked with `readable`.

// Taps on these are their own action and never read aloud.
const CONTROLS = 'button, a[href], input, select, textarea, [role="button"]';

// Texts with their own way of reading, such as a task bubble that repeats the
// task in two languages: node -> function.
const speakers = new WeakMap();

// Marks `node` as readable and returns it. `speak` is the text to read, a function
// that reads it, or left out to read the node's text at the time of the tap.
export function readable(node, speak) {
  if (!node) return node;
  node.setAttribute('data-say', typeof speak === 'string' ? speak : '');
  if (typeof speak === 'function') speakers.set(node, speak);
  return node;
}

// What a tap on `target` reads: { speak } or { text }, or null when the tap hit a
// control or no readable text.
export function readAloudFor(target) {
  if (typeof target?.closest !== 'function' || target.closest(CONTROLS)) return null;
  const node = target.closest('[data-say]');
  if (!node) return null;
  const speak = speakers.get(node);
  if (speak) return { speak };
  const text = (node.getAttribute('data-say') || node.textContent || '').trim();
  return text ? { text } : null;
}

// Listens for taps on readable texts below `root`; `say(text)` reads a text in the
// current language. A new tap stops what is being read and starts the new text,
// as speech.speak cancels first.
export function attachReadAloud(root, say) {
  root.addEventListener('click', (event) => {
    const found = readAloudFor(event.target);
    if (!found) return;
    if (found.speak) found.speak();
    else say(found.text);
  });
}
