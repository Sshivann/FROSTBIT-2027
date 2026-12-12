/**
 * Crisp 16-bit pixel art sprite definitions rendered via integer pixel rectangles.
 * Each character maps to a curated holiday palette color ('.' is transparent).
 */

export type PixelPalette = Record<string, string>;

export const SLEIGH_PALETTE: PixelPalette = {
  R: '#D93036', // Santa suit & sleigh crimson
  r: '#9C1C23', // Deep crimson shadow
  H: '#FF6B6B', // Crimson highlight
  W: '#F8FAFF', // Fur trim & beard white
  w: '#CBD8EE', // Beard shadow
  S: '#FFCCA3', // Warm skin tone
  K: '#1B1F33', // Boots, belt & eyes
  G: '#F7C948', // Gold trim, buckles & sleigh runners
  g: '#B8841E', // Gold shadow
  B: '#7A4424', // Reindeer fur / sack brown
  b: '#522B14', // Reindeer dark shadow
  L: '#B97A4E', // Reindeer light belly / snout
  A: '#D8B78E', // Antlers
  N: '#FF2E43', // Rudolph glowing red nose
  n: '#FF9EAA', // Nose glow highlight
  E: '#25A86B', // Green gift box
  C: '#49A6FF', // Ice blue gift box
  P: '#F7C948', // Gift ribbon gold
  M: '#D65DB1', // Berry gift box
  Y: '#FFE787', // Banner parchment
};

/**
 * Detailed Pixel Santa riding in his ornate sleigh packed with colorful gifts.
 * Dimensions: 28 cols x 15 rows (facing right).
 */
export const SANTA_SLEIGH_SPRITE: string[] = [
  '.............WW.............',
  '............WRRR............',
  '...........RRRRWW...........',
  '....CC....WSSSSWW...........',
  '...CPPC..WWKSKWWW...........',
  '..EEPPCC.WWWWWWW....G.......',
  '..EPPEEM.RWRWRWW....GG......',
  '..EEEEEM.RRKKKRR....GG......',
  '..rrrrrrrRRRRRRRrrrrGGG.....',
  '.rRRRRRRRRRRRRRRRRRRRRGG....',
  '.rRRGGGRRRRRRRRGGGRRRRGG....',
  '..rRRRRRRRRRRRRRRRRRRrG.....',
  '...rrrrrGrrrrrrrGrrrrr......',
  '........G.......G......GG...',
  '....GGGGGGGGGGGGGGGGGGGG....',
];

/**
 * 4-frame animated galloping pixel reindeer (facing right).
 * Dimensions: 17 cols x 13 rows.
 * Note: 'N' is replaced with brown 'b' on non-Rudolph reindeer, and kept bright red on Rudolph!
 */
export const REINDEER_FRAMES: string[][] = [
  // Frame 0: Full stride extended
  [
    '..........A.A....',
    '...........AA....',
    '..........AA.....',
    '..........BBLL...',
    '.........BBKLLN..',
    '..B......BBBB....',
    '..BBBBBBBBBB.....',
    '...BBBBBBBB......',
    '...bLLLLLb.......',
    '..bB....bB.......',
    '.bB......bB......',
    'b.........b......',
    '.................',
  ],
  // Frame 1: Mid-air gather
  [
    '..........A.A....',
    '...........AA....',
    '..........AA.....',
    '..........BBLL...',
    '.........BBKLLN..',
    '.........BBBB....',
    '..BBBBBBBBBB.....',
    '...BBBBBBBB......',
    '...bLLLLLb.......',
    '....bB..bB.......',
    '....b....b.......',
    '.................',
    '.................',
  ],
  // Frame 2: Forelegs reaching up
  [
    '...........A.A...',
    '............AA...',
    '...........AA....',
    '..........BBLL...',
    '.........BBKLLN..',
    '..B......BBBB....',
    '..BBBBBBBBBB.....',
    '...BBBBBBBB......',
    '...bLLLLLb.......',
    '...bB....bB......',
    '..bB......bB.....',
    '...........b.....',
    '.................',
  ],
  // Frame 3: Push-off glide
  [
    '..........A.A....',
    '...........AA....',
    '..........AA.....',
    '..........BBLL...',
    '.........BBKLLN..',
    '.........BBBB....',
    '..BBBBBBBBBB.....',
    '...BBBBBBBB......',
    '...bLLLLLb.......',
    '...bB...bB.......',
    '....bB...b.......',
    '.....b...........',
    '.................',
  ],
];

/**
 * Little parachuting pixel gift dropped from Santa's sleigh!
 * Dimensions: 9 cols x 11 rows.
 */
export const PARACHUTE_GIFT_SPRITE: string[] = [
  '..WWWWW..',
  '.WWRRRWW.',
  'WWRRRRRWW',
  '.w..w..w.',
  '..w.w.w..',
  '...www...',
  '..EEPEE..',
  '..EEPEE..',
  '..PPPPP..',
  '..EEPEE..',
  '..EEPEE..',
];

/**
 * Crisp 12x12 pixel stamps for the Holiday Wish Wall postcards.
 */
export const WISH_STAMPS: Record<'sleigh' | 'tree' | 'snowman' | 'fireworks', string[]> = {
  sleigh: [
    '............',
    '......WW....',
    '.....WRR....',
    '....WSSW....',
    '....WWWW..G.',
    '..E.RRRR..G.',
    '.rRRRRRRRRG.',
    '.rRGGGRRRRG.',
    '..rrrrrrrr..',
    '....G..G..G.',
    '..GGGGGGGG..',
    '............',
  ],
  tree: [
    '.....GG.....',
    '.....GG.....',
    '....EEEE....',
    '...EEREEE...',
    '..EEEEEEEE..',
    '...EECEEE...',
    '..EEEEEGEE..',
    '.EEREEEEEEE.',
    'EEEEEEEEEEEE',
    '.....BB.....',
    '.....BB.....',
    '....BBBB....',
  ],
  snowman: [
    '....KKKK....',
    '....KKKK....',
    '...RRRRRR...',
    '....WWWW....',
    '...WKWKWW...',
    '...WWGGWW...',
    '...RRRRRR...',
    '..WWWKWWWW..',
    '..WWWKWWWW..',
    '.WWWWKWWWWW.',
    '..WWWWWWWW..',
    '............',
  ],
  fireworks: [
    '.....G......',
    '..R..G..C...',
    '...R.G.C....',
    '....GGG.....',
    '.GGG.W.GGG..',
    '....GGG.....',
    '...C.G.R....',
    '..C..G..R...',
    '.....G......',
    '..G.....G...',
    '....R.C.....',
    '............',
  ],
};

/**
 * Draws any string-matrix sprite onto a 2D canvas context using crisp integer pixel blocks.
 */
export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprite: string[],
  x: number,
  y: number,
  scale: number,
  palette: PixelPalette = SLEIGH_PALETTE,
  overrides?: Record<string, string>
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  for (let row = 0; row < sprite.length; row++) {
    const line = sprite[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.' || ch === ' ') continue;
      const color = (overrides && overrides[ch]) || palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(px + col * scale, py + row * scale, scale, scale);
    }
  }
}

/**
 * Builds a crisp inline SVG element via DOM APIs (createElementNS) without innerHTML parsing.
 */
export function createSpriteSvgElement(
  sprite: string[],
  palette: PixelPalette = SLEIGH_PALETTE,
  className = ''
): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const rows = sprite.length;
  const cols = sprite[0]?.length || 0;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${cols} ${rows}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);

  for (let r = 0; r < rows; r++) {
    const line = sprite[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '.' || ch === ' ') continue;
      if (!Object.prototype.hasOwnProperty.call(palette, ch)) continue;
      const fill = palette[ch];
      if (!fill) continue;
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(c));
      rect.setAttribute('y', String(r));
      rect.setAttribute('width', '1');
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', fill);
      svg.appendChild(rect);
    }
  }
  return svg;
}

/**
 * Renders a pixel sprite to an inline SVG string for non-DOM contexts/tests.
 */
export function spriteToSvg(
  sprite: string[],
  palette: PixelPalette = SLEIGH_PALETTE,
  className = ''
): string {
  const rows = sprite.length;
  const cols = sprite[0]?.length || 0;
  const rects: string[] = [];
  for (let r = 0; r < rows; r++) {
    const line = sprite[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch === '.' || ch === ' ') continue;
      if (!Object.prototype.hasOwnProperty.call(palette, ch)) continue;
      const fill = palette[ch];
      if (!fill) continue;
      rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="${fill}"/>`);
    }
  }
  return `<svg viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges" aria-hidden="true" class="${className}">${rects.join('')}</svg>`;
}
