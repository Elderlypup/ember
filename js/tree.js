// The Grow tab's tree: an SVG string built from level progress and recent misses. No DOM, so it can be tested.
// Every branch's shape comes from its position in the tree, never from a running random sequence,
// so the same tree keeps its shape and just gets bigger as XP comes in.

export const STAGES = [[50, 'Sprout'], [55, 'Seedling'], [60, 'Sapling'], [65, 'Young tree'], [70, 'Tree'], [80, 'Old tree'], [90, 'Great tree'], [99, 'Ancient tree']];
export const BLOSSOM_AT = 65, EMBER_AT = 80;
export const stageOf = (level) => STAGES.filter(([min]) => level >= min).length - 1;

const rnd = (id, k) => { const x = Math.sin(id * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v) => Math.max(0, Math.min(1, v || 0));
const n1 = (v) => Math.round(v * 10) / 10;

// growth 0..1 (level 50 -> 99), wilt 0..1 (share of this week's XP lost to misses)
export function treeSvg({ growth, wilt = 0, blossoms = false, embers = false, label = '' }) {
  const G = clamp(growth), W = clamp(wilt), depth = 2 + G * 6, ground = 296;
  const wood = [], leaves = [], flowers = [], fruit = [], fallen = [];
  const leafR = 6 + 3 * G;

  function grow(x, y, a, len, w, i, id) {
    const f = clamp(depth - i), x2 = x + Math.cos(a) * len * f, y2 = y + Math.sin(a) * len * f;
    wood.push(`<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke-width="${n1(w)}"/>`);
    if (f === 1 && i + 1 < depth) {
      const n = rnd(id, 1) > 0.7 ? 3 : 2;
      for (let c = 0; c < n; c++) {
        const side = n === 2 ? (c ? 1 : -1) : c - 1;
        const turn = a + side * (0.32 + 0.28 * rnd(id, c + 2)) + (rnd(id, 9) - 0.5) * 0.25;
        grow(x2, y2, turn * 0.85 - Math.PI / 2 * 0.15, // lean back toward the sky so the crown doesn't droop
          len * (0.7 + 0.12 * rnd(id, c + 5)), w * 0.68, i + 1, id * 4 + c + 1);
      }
      return;
    }
    const r = n1(leafR * (0.6 + 0.4 * f));
    if (W > 0 && rnd(id, 20) < W * 0.7) { fallen.push(`<circle cx="${n1(x2 + (rnd(id, 21) - 0.5) * 70)}" cy="${ground - 2}" r="${n1(r * 0.6)}"/>`); return; }
    for (let j = 0; j < 3; j++) { // a small clump per tip reads as foliage, not dots
      const t = rnd(id, 30 + j) * Math.PI * 2;
      leaves.push(`<circle cx="${n1(x2 + Math.cos(t) * r * 0.7)}" cy="${n1(y2 + Math.sin(t) * r * 0.7)}" r="${n1(r * (0.7 + 0.3 * rnd(id, 40 + j)))}"/>`);
    }
    if (blossoms && W < 0.5 && rnd(id, 22) < 0.3) flowers.push(`<circle cx="${n1(x2 + r * 0.4)}" cy="${n1(y2 - r * 0.4)}" r="${n1(r * 0.45)}"/>`);
    if (embers && W < 0.5 && rnd(id, 23) < 0.15) fruit.push(`<circle cx="${n1(x2)}" cy="${n1(y2 + r * 0.6)}" r="${n1(r * 0.5)}"/>`);
  }
  grow(200, ground, -Math.PI / 2, 36 + 30 * G, 3 + 11 * G, 0, 1);

  const leaf = `hsl(${Math.round(125 - 90 * W)} ${Math.round(48 - 10 * W)}% ${Math.round(40 + 6 * W)}%)`;
  return `<svg class="tree" viewBox="0 0 400 320" role="img" aria-label="${label.replace(/[<>&"]/g, '')}">
    <ellipse class="ground" cx="200" cy="${ground + 4}" rx="${n1(60 + 110 * G)}" ry="10"/>
    <g class="fallen">${fallen.join('')}</g>
    <g class="wood" stroke-linecap="round">${wood.join('')}</g>
    <g class="leaves" fill="${leaf}">${leaves.join('')}</g>
    <g class="blossom">${flowers.join('')}</g><g class="ember">${fruit.join('')}</g></svg>`;
}
