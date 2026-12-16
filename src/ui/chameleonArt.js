// Drawings of the chameleon's mini-game as SVG markup: the chameleon itself, the places
// it hides on and the things to find and paint. All markup here is constant and built
// only from ids and colours of this module, never from user input.

const INK = '#2b2d42';
let uid = 0;

// A darker variant of a hex colour, for outlines in the same colour family.
export function darken(hex, amount = 0.3) {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift) => Math.round(((n >> shift) & 255) * (1 - amount));
  return `rgb(${part(16)} ${part(8)} ${part(0)})`;
}

// The chameleon, facing right. Its skin takes the CSS variable --skin (and --skin-b for
// stripes when it shows two colours); see .cham-critter in chameleon.css.
export function chameleonSvg() {
  const clip = `cham-body-${++uid}`;
  const body = 'M58 104 C56 76 92 56 132 60 C156 62 168 78 166 96 C164 112 134 120 102 118 C80 117 60 114 58 104 Z';
  return `<svg class="cham-critter" viewBox="0 0 230 165" aria-hidden="true">
  <defs><clipPath id="${clip}"><path d="${body}"/></clipPath></defs>
  <path d="M0 146 Q60 138 120 146 T230 142" fill="none" stroke="#8a5a3b" stroke-width="9" stroke-linecap="round"/>
  <path d="M196 143 Q206 124 226 126 Q218 146 196 143 Z" fill="#5cbf6a" stroke="#2f9147" stroke-width="2.5"/>
  <g class="cham-wiggle">
    <path class="cham-line" d="M66 104 C40 112 20 98 24 76 C28 58 52 54 58 70 C62 82 50 90 43 80" fill="none" stroke-width="19" stroke-linecap="round"/>
    <path class="cham-skin-stroke" d="M66 104 C40 112 20 98 24 76 C28 58 52 54 58 70 C62 82 50 90 43 80" fill="none" stroke-width="13" stroke-linecap="round"/>
    <path class="cham-skin cham-leg" d="M84 110 L78 136 Q77 142 84 142 L96 142 Q99 138 94 136 L90 136 L96 112 Z"/>
    <path class="cham-skin cham-leg" d="M136 108 L140 136 Q141 142 147 142 L158 142 Q161 138 156 136 L151 136 L148 106 Z"/>
    <path class="cham-skin" d="${body}"/>
    <g clip-path="url(#${clip})" class="cham-stripes">
      <rect x="78" y="40" width="16" height="90" transform="rotate(12 86 85)"/>
      <rect x="106" y="40" width="16" height="90" transform="rotate(12 114 85)"/>
      <rect x="134" y="40" width="16" height="90" transform="rotate(12 142 85)"/>
    </g>
    <path d="M70 108 C92 118 132 118 160 104" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="7" stroke-linecap="round"/>
    <path class="cham-crest" d="M74 76 l6 -9 l6 7 l7 -10 l7 8 l8 -10 l7 9 l8 -9 l7 9 l8 -8 l6 9" fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="98" cy="92" r="6" fill="#fff" fill-opacity="0.3"/>
    <circle cx="122" cy="86" r="4.5" fill="#fff" fill-opacity="0.3"/>
    <circle cx="142" cy="96" r="5" fill="#fff" fill-opacity="0.3"/>
    <path class="cham-skin" d="M146 70 C156 48 196 44 212 74 C220 90 206 108 184 108 C168 108 154 100 150 90 Z"/>
    <path class="cham-skin" d="M152 66 C158 46 176 38 190 44 C178 46 166 56 160 70 Z"/>
    <ellipse class="cham-cheek" cx="196" cy="96" rx="8" ry="5" fill="#ff8fab" fill-opacity="0.75"/>
    <path d="M196 89 Q206 92 213 84" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <circle class="cham-skin" cx="178" cy="74" r="17"/>
    <g class="cham-eye">
      <circle cx="179" cy="74" r="11" fill="#fff"/>
      <circle cx="182" cy="74" r="6.5" fill="${INK}"/>
      <circle cx="184.5" cy="71" r="2.4" fill="#fff"/>
    </g>
    <path class="cham-happy-eye" d="M169 76 Q179 66 189 76" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;
}

// --- Places to hide on (viewBox 0 0 320 200) -------------------------------------

const BACKDROP = '<rect width="320" height="200" fill="#dff2d8"/><path d="M0 170 Q40 150 80 175 T160 170 T240 178 T320 165 V200 H0Z" fill="#c6e6bb"/>';

const PLACE_ART = {
  leaf: (c, d) => `${BACKDROP}
    <path d="M10 186 C30 40 230 -10 312 18 C300 140 170 210 10 186 Z" fill="${c}" stroke="${d}" stroke-width="4"/>
    <path d="M14 182 C100 140 220 70 306 22" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/>
    <path d="M90 132 L70 70 M150 98 L140 36 M210 66 L214 22 M110 122 L170 170 M180 84 L250 112 M240 50 L290 70" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`,
  grass: (c, d) => `<rect width="320" height="200" fill="${c}"/>
    ${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 15 - 4} 200 Q${i * 15 + 2} ${150 - (i % 3) * 14} ${i * 15 + 10} ${120 - (i % 4) * 16}" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`).join('')}
    ${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 21} 0 Q${i * 21 + 6} 22 ${i * 21 + 2} ${38 + (i % 3) * 8}" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity="0.4"/>`).join('')}`,
  apple: (c, d) => `${BACKDROP}
    <path d="M160 40 C110 10 20 30 24 110 C28 180 110 205 160 182 C210 205 292 180 296 110 C300 30 210 10 160 40 Z" fill="${c}" stroke="${d}" stroke-width="4"/>
    <path d="M160 42 C162 26 166 14 174 6" fill="none" stroke="#7a4b2e" stroke-width="7" stroke-linecap="round"/>
    <path d="M176 22 C196 2 230 6 238 14 C220 30 196 32 176 22 Z" fill="#4cb963" stroke="#2f9147" stroke-width="3"/>
    <ellipse cx="72" cy="80" rx="18" ry="30" fill="#fff" opacity="0.3" transform="rotate(20 72 80)"/>`,
  sky: (c) => `<rect width="320" height="200" fill="${c}"/>
    <g fill="#fff" opacity="0.95"><circle cx="40" cy="40" r="20"/><circle cx="66" cy="32" r="26"/><circle cx="94" cy="42" r="18"/><rect x="40" y="40" width="56" height="20" rx="10"/></g>
    <g fill="#fff" opacity="0.9"><circle cx="250" cy="60" r="16"/><circle cx="272" cy="50" r="22"/><circle cx="296" cy="62" r="15"/><rect x="250" y="60" width="48" height="16" rx="8"/></g>
    <path d="M200 26 q8 -8 16 0 q8 -8 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>`,
  water: (c, d) => `<rect width="320" height="200" fill="${c}"/>
    ${[30, 70, 110, 150, 185].map((y, i) => `<path d="M${-20 + (i % 2) * 20} ${y} q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.45"/>`).join('')}
    <g fill="none" stroke="#fff" stroke-width="3" opacity="0.7"><circle cx="40" cy="120" r="7"/><circle cx="52" cy="100" r="4"/><circle cx="282" cy="96" r="8"/><circle cx="296" cy="76" r="5"/></g>
    <path d="M0 200 V180 Q10 160 20 180 Q30 150 40 180 V200Z" fill="${d}" opacity="0.5"/>`,
  lemon: (c, d) => `${BACKDROP}
    <path d="M22 104 C10 96 14 86 30 82 C60 26 260 26 290 82 C306 86 310 96 298 104 C286 172 34 172 22 104 Z" fill="${c}" stroke="${d}" stroke-width="4"/>
    ${[[80, 60], [120, 50], [220, 56], [250, 130], [90, 140], [200, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${d}" opacity="0.5"/>`).join('')}
    <ellipse cx="90" cy="70" rx="40" ry="10" fill="#fff" opacity="0.4" transform="rotate(-12 90 70)"/>`,
  orangeFruit: (c, d) => `${BACKDROP}
    <circle cx="160" cy="112" r="96" fill="${c}" stroke="${d}" stroke-width="4"/>
    ${Array.from({ length: 26 }, (_, i) => `<circle cx="${100 + ((i * 47) % 130)}" cy="${50 + ((i * 31) % 120)}" r="2.6" fill="${d}" opacity="0.45"/>`).join('')}
    <path d="M160 18 C176 2 204 4 214 12 C200 26 176 28 160 18 Z" fill="#4cb963" stroke="#2f9147" stroke-width="3"/>
    <ellipse cx="104" cy="62" rx="22" ry="12" fill="#fff" opacity="0.35" transform="rotate(-30 104 62)"/>`,
  plum: (c, d) => `${BACKDROP}
    <ellipse cx="160" cy="110" rx="140" ry="88" fill="${c}" stroke="${d}" stroke-width="4"/>
    <path d="M160 24 C130 70 130 150 160 196" fill="none" stroke="${d}" stroke-width="4" opacity="0.6"/>
    <path d="M160 24 C160 12 166 4 172 0" fill="none" stroke="#7a4b2e" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="80" cy="76" rx="30" ry="12" fill="#fff" opacity="0.3" transform="rotate(-25 80 76)"/>`,
  blossom: (c, d) => `${BACKDROP}
    ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="160" cy="58" rx="62" ry="64" fill="${c}" stroke="${d}" stroke-width="4" transform="rotate(${a} 160 112)"/>`).join('')}
    <circle cx="160" cy="112" r="70" fill="${c}"/>
    ${[0, 72, 144, 216, 288].map((a) => `<path d="M160 112 L160 30" stroke="${d}" stroke-width="3" opacity="0.4" transform="rotate(${a + 36} 160 112)"/>`).join('')}`,
  trunk: (c, d) => `${BACKDROP}
    <rect x="30" y="0" width="260" height="200" fill="${c}" stroke="${d}" stroke-width="4"/>
    ${[60, 100, 140, 190, 230, 262].map((x, i) => `<path d="M${x} ${i % 2 ? 0 : 20} q-8 40 0 80 t0 90" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`).join('')}
    <ellipse cx="240" cy="40" rx="14" ry="20" fill="${d}" opacity="0.7"/>`,
  cave: (c, d) => `<rect width="320" height="200" fill="${c}"/>
    <path d="M0 0 H320 V18 L300 50 L286 18 L262 64 L240 18 L216 40 L196 18 L172 56 L150 18 L120 46 L100 18 L76 60 L56 18 L36 44 L18 18 L0 36 Z" fill="#45475e"/>
    <path d="M0 200 L20 176 L40 200 L250 200 L276 170 L300 200 Z" fill="#45475e"/>
    <g fill="#ffe27a"><circle cx="270" cy="100" r="3"/><circle cx="282" cy="100" r="3"/><circle cx="40" cy="130" r="2.5"/><circle cx="50" cy="130" r="2.5"/></g>`,
  snow: () => `<rect width="320" height="200" fill="#dbe8f6"/>
    <path d="M0 70 Q60 40 120 66 T240 60 T320 54 V200 H0 Z" fill="#ffffff" stroke="#c9d6e6" stroke-width="3"/>
    <g stroke="#a9c6ea" stroke-width="2.5" stroke-linecap="round">${[[40, 26], [120, 18], [220, 28], [290, 20], [30, 120], [280, 150], [80, 170], [240, 110]].map(([x, y]) => `<path d="M${x - 6} ${y} h12 M${x} ${y - 6} v12 M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8"/>`).join('')}</g>`,
  stone: (c, d) => `${BACKDROP}
    <path d="M14 170 C0 110 40 40 120 30 C200 18 300 40 310 120 C316 170 270 192 160 192 C80 192 24 190 14 170 Z" fill="${c}" stroke="${d}" stroke-width="4"/>
    ${[[70, 80], [110, 150], [230, 70], [270, 140], [180, 170], [150, 52], [60, 140]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${3 + (i % 3) * 2}" fill="${d}" opacity="0.45"/>`).join('')}
    <path d="M240 40 l-10 26 l14 12 l-6 20" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
};

export function placeSvg(place, hex) {
  const art = PLACE_ART[place](hex, darken(hex, 0.22));
  return `<svg class="cham-place-art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg>`;
}

// --- Things to find and paint (viewBox 0 0 100 100) ------------------------------
// The parts with class "paint" take the thing's colour; the rest is fixed.

const LINE = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const P = `class="paint" ${LINE}`;

const THING_ART = {
  ball: `<circle cx="50" cy="52" r="36" ${P}/><path d="M16 46 Q50 66 84 46 M50 16 Q34 52 50 88" fill="none" ${LINE}/><ellipse cx="36" cy="34" rx="9" ry="5" fill="#fff" opacity="0.6" transform="rotate(-30 36 34)"/>`,
  balloon: `<path d="M50 76 Q54 86 46 96" fill="none" ${LINE}/><path d="M50 72 L44 80 L56 80 Z" ${P}/><ellipse cx="50" cy="40" rx="27" ry="32" ${P}/><ellipse cx="40" cy="28" rx="6" ry="10" fill="#fff" opacity="0.6" transform="rotate(25 40 28)"/>`,
  house: `<path d="M20 50 H80 V88 H20 Z" ${P}/><path d="M10 52 L50 14 L90 52 Z" ${P}/><path d="M43 64 H57 V88 H43 Z" fill="#fff" ${LINE}/><path d="M26 58 H38 V70 H26 Z M62 58 H74 V70 H62 Z" fill="#fff" ${LINE}/>`,
  flower: `<path d="M50 62 Q48 80 54 96 M52 82 Q64 72 72 76" fill="none" ${LINE}/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="22" rx="12" ry="16" ${P} transform="rotate(${a} 50 40)"/>`).join('')}<circle cx="50" cy="40" r="10" fill="#fff3b0" ${LINE}/>`,
  butterfly: `<path d="M48 48 C30 14 4 20 10 42 C14 56 34 54 48 50 Z M52 48 C70 14 96 20 90 42 C86 56 66 54 52 50 Z" ${P}/><path d="M48 52 C30 58 18 76 30 84 C40 88 46 70 48 56 Z M52 52 C70 58 82 76 70 84 C60 88 54 70 52 56 Z" ${P}/><ellipse cx="50" cy="54" rx="5" ry="22" fill="${INK}"/><path d="M48 34 Q42 20 36 16 M52 34 Q58 20 64 16" fill="none" ${LINE}/>`,
  kite: `<path d="M50 60 Q40 72 52 80 Q64 88 54 98" fill="none" ${LINE}/><path d="M48 76 l-8 -4 v8 z M56 90 l8 -4 v8 z" fill="${INK}"/><path d="M50 6 L80 36 L50 66 L20 36 Z" ${P}/><path d="M50 6 V66 M20 36 H80" fill="none" ${LINE}/>`,
  car: `<path d="M8 64 L16 46 Q20 40 28 40 L64 40 Q70 40 76 48 L88 54 Q94 56 94 64 V74 H8 Z" ${P}/><path d="M26 46 H46 V56 H22 Z M52 46 H64 L70 56 H52 Z" fill="#fff" ${LINE}/><circle cx="28" cy="76" r="10" fill="${INK}"/><circle cx="74" cy="76" r="10" fill="${INK}"/><circle cx="28" cy="76" r="4" fill="#ddd"/><circle cx="74" cy="76" r="4" fill="#ddd"/>`,
  hat: `<ellipse cx="50" cy="74" rx="44" ry="12" ${P}/><path d="M26 74 L30 32 Q50 22 70 32 L74 74 Z" ${P}/><path d="M28 62 Q50 68 72 62 L73 70 Q50 76 27 70 Z" fill="#fff" ${LINE}/>`,
  fish: `<path d="M66 50 L92 30 L88 50 L92 70 Z" ${P}/><path d="M8 50 Q34 18 70 50 Q34 82 8 50 Z" ${P}/><circle cx="26" cy="46" r="5" fill="#fff" ${LINE}/><circle cx="27" cy="46" r="2" fill="${INK}"/><path d="M42 38 Q48 50 42 62" fill="none" ${LINE}/>`,
  umbrella: `<path d="M50 52 V84 Q50 94 40 92" fill="none" ${LINE} stroke-width="4"/><path d="M8 54 Q50 -6 92 54 Q82 44 71 54 Q60 44 50 54 Q40 44 29 54 Q18 44 8 54 Z" ${P}/><path d="M50 16 Q40 30 29 54 M50 16 Q60 30 71 54" fill="none" ${LINE}/>`,
  star: `<path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z" ${P}/><circle cx="42" cy="52" r="3" fill="${INK}"/><circle cx="58" cy="52" r="3" fill="${INK}"/><path d="M44 62 Q50 67 56 62" fill="none" ${LINE}/>`,
  heart: `<path d="M50 88 C20 68 6 50 10 32 C14 14 38 10 50 30 C62 10 86 14 90 32 C94 50 80 68 50 88 Z" ${P}/><ellipse cx="28" cy="30" rx="7" ry="4" fill="#fff" opacity="0.6" transform="rotate(-40 28 30)"/>`,
  boat: `<path d="M50 10 V64" fill="none" ${LINE}/><path d="M54 14 L84 58 H54 Z" ${P}/><path d="M46 24 L22 58 H46 Z" ${P}/><path d="M8 64 H92 L78 86 H22 Z" ${P}/>`,
  cup: `<path d="M72 46 Q92 46 88 62 Q84 74 70 72" fill="none" ${LINE} stroke-width="6"/><path d="M20 36 H76 L70 82 Q68 88 62 88 H34 Q28 88 26 82 Z" ${P}/><path d="M38 26 q-6 -8 0 -16 M50 26 q-6 -8 0 -16 M62 26 q-6 -8 0 -16" fill="none" stroke="#b8bdc2" stroke-width="3" stroke-linecap="round"/>`,
};

// A thing as a standalone SVG, coloured with `hex` (see-through when not painted yet).
export function thingSvg(thing, hex = 'transparent') {
  return `<svg class="cham-thing-art" viewBox="0 0 100 100" style="--paint:${hex}" aria-hidden="true">${THING_ART[thing]}</svg>`;
}
