import { describe, expect, it, vi } from 'vitest';
import { attachReadAloud, readable, readAloudFor } from './readAloud.js';

// A tiny stand-in for DOM elements: tag, attributes, text and a parent.
function node(tag, { parent = null, text = '', attrs = {} } = {}) {
  const attributes = new Map(Object.entries(attrs));
  const self = {
    tagName: tag.toUpperCase(),
    parent,
    textContent: text,
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: (name) => attributes.get(name) ?? null,
    matches(selector) {
      return selector.split(',').map((part) => part.trim()).some((part) => {
        if (part === '[data-say]') return attributes.has('data-say');
        if (part === 'button') return self.tagName === 'BUTTON';
        if (part === '[role="button"]') return attributes.get('role') === 'button';
        return false;
      });
    },
    closest(selector) {
      for (let at = self; at; at = at.parent) if (at.matches(selector)) return at;
      return null;
    },
  };
  return self;
}

describe('read aloud', () => {
  it('reads a readable text, or the text it was given', () => {
    const text = readable(node('p', { text: ' Wie viele Äpfel? ' }));
    expect(readAloudFor(text)).toEqual({ text: 'Wie viele Äpfel?' });
    const hint = readable(node('p', { text: '🔇 Ton ist aus' }), 'Ton ist aus');
    expect(readAloudFor(hint)).toEqual({ text: 'Ton ist aus' });
  });

  it('reads a whole bubble with its own speak function, also when its text is tapped', () => {
    const speak = vi.fn();
    const bubble = readable(node('div'), speak);
    const words = node('p', { parent: bubble, text: 'Zähle!' });
    expect(readAloudFor(words)).toEqual({ speak });
  });

  it('leaves buttons alone, also inside a readable bubble', () => {
    const bubble = readable(node('div'), () => {});
    expect(readAloudFor(node('button', { parent: bubble, text: '🔊' }))).toBeNull();
    const card = node('button');
    expect(readAloudFor(readable(node('span', { parent: card, text: 'Fuchs' })))).toBeNull();
    expect(readAloudFor(node('p', { text: 'not marked' }))).toBeNull();
  });

  it('reads on a tap and never emits anything else', () => {
    let listener = null;
    const root = { addEventListener: (type, fn) => type === 'click' && (listener = fn) };
    const say = vi.fn();
    attachReadAloud(root, say);
    listener({ target: readable(node('p', { text: 'Super!' })) });
    listener({ target: node('button', { text: 'Fertig' }) });
    expect(say).toHaveBeenCalledTimes(1);
    expect(say).toHaveBeenCalledWith('Super!');
  });
});
