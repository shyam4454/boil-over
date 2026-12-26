// Draws the things that only decorate the kitchen. Kettles fly past them.
import { GROUND } from './movement.js';
import {
  drawBox, drawLine, fillCircle, fillShape,
  CREAM, DARK_METAL, FULL_CIRCLE, GREEN, OUTLINE, RED, WOOD, WOOD_HIGHLIGHT, YELLOW,
} from './draw.js';

const LEAF = '#5E9B57';
const DARK_LEAF = '#3F7A4A';

// y is the top of the shelf that the jar stands on.
const JARS = [
  { x: 84, y: 306, colour: RED },
  { x: 136, y: 306, colour: CREAM },
  { x: 318, y: 306, colour: GREEN },
  { x: 1404, y: 306, colour: YELLOW },
  { x: 1620, y: 306, colour: RED },
  { x: 2176, y: 262, colour: GREEN },
  { x: 2228, y: 262, colour: CREAM },
  { x: 3200, y: 330, colour: YELLOW },
  { x: 3252, y: 330, colour: GREEN },
  { x: 3580, y: 250, colour: RED },
];


// y is what the pot stands on.
const PLANTS = [
  { x: 226, y: 306 },
  { x: 930, y: 262 },
  { x: 1500, y: 306 },
  { x: 2420, y: 262 },
  { x: 3390, y: 170 },
  { x: 3730, y: 250 },
];

const LAMPS = [424, 1440, 2460, 3080, 3520];
const LAMP_BOTTOM = 96;
const LIGHT_REACH = 380;

function drawJar(context, { x, y, colour }) {
  drawBox(context, {
    x, y: y - 60, width: 44, height: 58, radius: 9, fill: '#CFE5E070', outline: OUTLINE, lineWidth: 3,
  });
  drawBox(context, { x: x + 4, y: y - 40, width: 36, height: 34, radius: 6, fill: colour });
  drawBox(context, {
    x: x + 4, y: y - 72, width: 36, height: 14, radius: 4, fill: WOOD, outline: OUTLINE, lineWidth: 3,
  });
}

function drawMug(context) {
  drawBox(context, { x: 1112, y: 214, width: 42, height: 46, radius: 7, fill: RED, outline: OUTLINE });
  context.beginPath();
  context.arc(1160, 237, 12, -1.5, 1.5);
  context.lineWidth = 6;
  context.strokeStyle = OUTLINE;
  context.stroke();
}

function drawToaster(context) {
  drawBox(context, {
    x: 1010, y: GROUND - 84, width: 128, height: 84, radius: 16, fill: '#7CC8EE', outline: OUTLINE,
  });
  drawBox(context, { x: 1026, y: GROUND - 91, width: 96, height: 12, radius: 5, fill: DARK_METAL });
  drawBox(context, { x: 1134, y: GROUND - 60, width: 16, height: 10, radius: 4, fill: DARK_METAL });
}

function drawPlant(context, { x, y }) {
  // Pairs of leaves, from the lowest to the highest
  for (const [reach, height] of [[26, 38], [20, 54], [10, 66]]) {
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(x, y - 22);
      context.quadraticCurveTo(x + side * reach * 1.3, y - height + 6, x + side * reach, y - height);
      context.quadraticCurveTo(x + side * 2, y - height + 8, x, y - 22);
      context.fillStyle = side === 1 ? LEAF : DARK_LEAF;
      context.fill();
    }
  }
  const pot = [[-17, -26], [17, -26], [12, 0], [-12, 0]];
  fillShape(context, pot, x, y, RED);
  drawBox(context, { x: x - 20, y: y - 32, width: 40, height: 10, radius: 3, fill: RED, outline: OUTLINE, lineWidth: 3 });
}

// Each pool of warm light belongs to a lamp above it.
function drawLamp(context, x) {
  const light = context.createRadialGradient(x, LAMP_BOTTOM, 10, x, LAMP_BOTTOM, LIGHT_REACH);
  light.addColorStop(0, '#FFE9A855');
  light.addColorStop(1, '#FFE9A800');
  context.fillStyle = light;
  context.fillRect(x - LIGHT_REACH, 0, 2 * LIGHT_REACH, LAMP_BOTTOM + LIGHT_REACH);

  drawLine(context, [[x, 0], [x, 44]], DARK_METAL, 5);
  fillShape(context, [[-16, 0], [16, 0], [50, 46], [-50, 46]], x, 44, YELLOW);
  drawLine(context, [[x - 50, 90], [x + 50, 90]], '#B4552A', 6);
  fillCircle(context, x, LAMP_BOTTOM, 11, '#FFF7E3');
}

function drawClock(context) {
  const x = 1310;
  const y = 170;
  fillCircle(context, x, y, 50, OUTLINE);
  fillCircle(context, x, y, 43, CREAM);
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour / 12 * FULL_CIRCLE;
    fillCircle(context, x + Math.cos(angle) * 34, y + Math.sin(angle) * 34, 2.5, OUTLINE);
  }
  context.lineCap = 'round';
  drawLine(context, [[x, y], [x - 16, y - 12]], OUTLINE, 6);
  drawLine(context, [[x, y], [x + 8, y - 28]], OUTLINE, 4);
  fillCircle(context, x, y, 4, RED);
}

function drawPoster(context, { x, y, text, colour }) {
  drawBox(context, { x, y, width: 116, height: 150, radius: 4, fill: colour, outline: WOOD, lineWidth: 7 });
  context.fillStyle = OUTLINE;
  context.textAlign = 'center';
  context.font = '900 24px system-ui, sans-serif';
  context.fillText(text, x + 58, y + 128);
  // A cup with steam
  drawBox(context, { x: x + 34, y: y + 62, width: 42, height: 34, radius: [2, 2, 16, 16], fill: '#FFF7E3', outline: OUTLINE, lineWidth: 4 });
  for (const steamX of [46, 62]) {
    drawLine(context, [[x + steamX, y + 52], [x + steamX + 5, y + 42], [x + steamX, y + 32]], OUTLINE, 4);
  }
}

function drawKnifeBlock(context) {
  for (const [offset, height] of [[10, 34], [26, 44], [42, 38]]) {
    drawBox(context, { x: 420 + offset, y: GROUND - 60 - height + 12, width: 9, height, radius: 4, fill: DARK_METAL });
  }
  fillShape(context, [[0, -64], [62, -52], [62, 0], [0, 0]], 420, GROUND, WOOD);
  fillShape(context, [[0, -64], [62, -52], [62, -46], [0, -58]], 420, GROUND, WOOD_HIGHLIGHT);
}

function drawBooks(context, x, y) {
  const books = [[16, 56, RED], [20, 48, YELLOW], [14, 60, '#7CC8EE'], [18, 52, GREEN]];
  let left = x;
  for (const [width, height, colour] of books) {
    drawBox(context, { x: left, y: y - height, width, height, radius: 2, fill: colour, outline: OUTLINE, lineWidth: 3 });
    left += width + 1;
  }
}

function drawBunting(context) {
  const colours = [YELLOW, RED, '#7CC8EE', GREEN];
  const start = 2570;
  context.beginPath();
  context.moveTo(start, 24);
  context.quadraticCurveTo(start + 200, 88, start + 400, 24);
  context.strokeStyle = CREAM;
  context.lineWidth = 3;
  context.stroke();
  for (let i = 0; i < 9; i++) {
    const part = (i + 0.7) / 9.6;
    const y = 24 + 128 * part * (1 - part);   // the same curve as the string
    fillShape(context, [[-15, 0], [15, 0], [0, 32]], start + 400 * part, y, colours[i % colours.length]);
  }
}

// Behind the shelves
export function drawWallDecorations(context) {
  drawClock(context);
  drawPoster(context, { x: 1590, y: 50, text: 'TEA', colour: CREAM });
  drawPoster(context, { x: 2230, y: 14, text: 'COCOA', colour: '#E9A98B' });
  drawBunting(context);
}

// On the shelves and the worktop
export function drawDecorations(context) {
  for (const jar of JARS) drawJar(context, jar);
  for (const plant of PLANTS) drawPlant(context, plant);
  drawMug(context);
  drawBooks(context, 3260, 170);
  drawBooks(context, 2290, 262);
  drawToaster(context);
  drawKnifeBlock(context);
}

export function drawLamps(context) {
  for (const x of LAMPS) drawLamp(context, x);
}
