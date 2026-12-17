// Tiny DOM helper. Text always goes in through textContent, never innerHTML,
// because names come from user input.
export function el(tag, { className, text, attrs = {}, onClick } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (onClick) node.addEventListener('click', onClick);
  for (const child of children) if (child) node.append(child);
  return node;
}

export const AVATAR_ICONS = { girl: '👧', boy: '👦', cat: '🐱', fox: '🦊' };
export const ANIMAL_ICONS = { fox: '🦊', owl: '🦉', octopus: '🐙', bear: '🐻', rooster: '🐓', chameleon: '🦎', bee: '🐝', rabbit: '🐰', elephant: '🐘', frog: '🐸', parrot: '🦜', squirrel: '🐿️', beaver: '🦫', penguin: '🐧', dog: '🐶' };
