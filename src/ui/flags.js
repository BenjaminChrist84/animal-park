// Flags drawn as SVG, because flag emojis do not show on Windows.
const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(width, height, rects) {
  const root = document.createElementNS(SVG_NS, 'svg');
  root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  root.setAttribute('aria-hidden', 'true');
  for (const [x, y, w, h, fill] of rects) {
    const rect = document.createElementNS(SVG_NS, 'rect');
    for (const [name, value] of Object.entries({ x, y, width: w, height: h, fill })) rect.setAttribute(name, value);
    root.append(rect);
  }
  return root;
}

const FLAGS = {
  de: () => svg(5, 3, [[0, 0, 5, 1, '#000'], [0, 1, 5, 1, '#dd0000'], [0, 2, 5, 1, '#ffce00']]),
  sv: () => svg(16, 10, [[0, 0, 16, 10, '#006aa7'], [5, 0, 2, 10, '#fecc00'], [0, 4, 16, 2, '#fecc00']]),
};

export function createFlag(language) {
  return FLAGS[language]();
}
