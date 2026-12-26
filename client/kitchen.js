// Draws the kitchen background once, in the world's own measurements.
// Later drawings cover earlier ones, so the order inside drawKitchen matters.
import { PLATFORMS, TAPS, WORLD_WIDTH, GROUND } from './movement.js';

export const WORLD_HEIGHT = 720;

const FULL_CIRCLE = Math.PI * 2;

const OUTLINE = '#0F2E30';
const DARK_OUTLINE = '#0A2022';
const DARK_METAL = '#101F22';
const LIGHT_METAL = '#DDE7E6';
const WALL = '#1C4A4B';
const WALL_TILE = '#215455';
const WOOD = '#C9853F';
const WOOD_HIGHLIGHT = '#E5A65C';
const WINDOW_FRAME = '#EADFC2';
const PALE_BLUE = '#CFE5E0';
const CREAM = '#F0E3BC';
const RED = '#E2553A';
const GREEN = '#7FB069';
const YELLOW = '#FFC93C';

// moonX is measured from the left side of the window.
const WINDOWS = [
  { x: 488, moonX: 228 },
  { x: 1768, moonX: 70 },
];

// These points are measured from the top left corner of a window.
const STARS = [[60, 48], [112, 84], [78, 116], [180, 124], [164, 38], [236, 60]];
const SKYLINE = [
  [16, 200], [16, 164], [52, 164], [52, 146], [74, 146], [74, 164], [116, 164],
  [116, 138], [138, 122], [160, 138], [160, 170], [202, 170], [202, 150],
  [240, 150], [240, 174], [288, 174], [288, 200],
];

// y is the top of the shelf that the jar stands on.
const JARS = [
  { x: 84, y: 306, colour: RED },
  { x: 136, y: 306, colour: CREAM },
  { x: 318, y: 306, colour: GREEN },
  { x: 1404, y: 306, colour: YELLOW },
  { x: 1620, y: 306, colour: RED },
  { x: 2176, y: 262, colour: GREEN },
  { x: 2228, y: 262, colour: CREAM },
];

// ---- small drawing helpers

// Draws a box with round corners. Leave out fill or outline to skip that part.
function drawBox(context, { x, y, width, height, radius = 0, fill, outline, lineWidth = 4 }) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (outline) {
    context.lineWidth = lineWidth;
    context.strokeStyle = outline;
    context.stroke();
  }
}

function fillCircle(context, x, y, radius, colour) {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fillStyle = colour;
  context.fill();
}

// Points are [x, y] pairs, measured from (originX, originY).
function tracePoints(context, points, originX, originY) {
  context.beginPath();
  for (const [x, y] of points) {
    context.lineTo(originX + x, originY + y);
  }
}

function drawLine(context, points, colour, lineWidth) {
  tracePoints(context, points, 0, 0);
  context.strokeStyle = colour;
  context.lineWidth = lineWidth;
  context.stroke();
}

function fillShape(context, points, originX, originY, colour) {
  tracePoints(context, points, originX, originY);
  context.fillStyle = colour;
  context.fill();
}

// ---- parts of the kitchen

function drawWall(context) {
  const spacing = 64;
  context.fillStyle = WALL;
  context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  for (let x = 0; x < WORLD_WIDTH; x += spacing) {
    for (let y = 0; y < GROUND; y += spacing) {
      drawBox(context, { x: x + 3, y: y + 3, width: 58, height: 58, radius: 4, fill: WALL_TILE });
    }
  }
}

function drawWindow(context, { x, moonX }) {
  const top = 112;
  const glassLeft = x + 16;
  const glassTop = top + 16;

  const sky = context.createLinearGradient(0, glassTop, 0, 312);
  sky.addColorStop(0, '#0E2038');
  sky.addColorStop(1, '#254A6B');

  drawBox(context, { x, y: top, width: 304, height: 216, radius: 10, fill: WINDOW_FRAME });
  drawBox(context, { x: glassLeft, y: glassTop, width: 272, height: 184, fill: sky });

  fillCircle(context, x + moonX, 182, 26, '#FFE9A8');
  for (const [starX, starY] of STARS) {
    fillCircle(context, x + starX, top + starY, 2, '#FFFFFFCC');
  }

  fillShape(context, SKYLINE, x, top, '#0A1829');
  context.fillStyle = YELLOW;
  for (const lightX of [124, 144, 214]) {
    context.fillRect(x + lightX, 274, 9, 11);
  }

  // The bar down the middle, then a pale shine across the glass
  context.fillStyle = WINDOW_FRAME;
  context.fillRect(x + 147, glassTop, 10, 184);
  fillShape(context, [[0, 0], [94, 0], [0, 122]], glassLeft, glassTop, '#FFFFFF10');
}

function drawShelf(context, shelf) {
  for (const offset of [36, shelf.w - 52]) {
    const x = shelf.x + offset;
    const bracket = [[x, shelf.y + 20], [x, shelf.y + 46], [x + 16, shelf.y + 46]];
    drawLine(context, bracket, OUTLINE, 7);
  }
  drawBox(context, {
    x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 5, fill: WOOD, outline: OUTLINE,
  });
  context.fillStyle = WOOD_HIGHLIGHT;
  context.fillRect(shelf.x + 5, shelf.y + 4, shelf.w - 10, 4);
}

function drawPan(context, x, y, size) {
  const centreX = x + 23;
  const centreY = y + 76 * size;
  drawBox(context, { x: x + 18, y, width: 10, height: 50 * size, radius: 5, fill: DARK_METAL });
  fillCircle(context, centreX, centreY, 34 * size, DARK_METAL);
  fillCircle(context, centreX, centreY, 24 * size, '#2A4548');
}

function drawPanRail(context, rail) {
  const panTop = rail.y + 10;
  drawPan(context, rail.x + 44, panTop, 1);
  drawPan(context, rail.x + 140, panTop, 0.8);
  drawPan(context, rail.x + 236, panTop, 1);
  drawBox(context, {
    x: rail.x, y: rail.y, width: rail.w, height: rail.h, radius: 6, fill: LIGHT_METAL, outline: OUTLINE,
  });
}

function drawShelvesAndRails(context) {
  for (const platform of PLATFORMS) {
    // The solid platforms are the worktop and the fridge. They have their own drawings.
    if (platform.solid) continue;
    const isPanRail = platform.h <= 15;   // pan rails are thinner than shelves
    if (isPanRail) drawPanRail(context, platform);
    else drawShelf(context, platform);
  }
}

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

function drawFridge(context) {
  drawBox(context, {
    x: 1200, y: 430, width: 96, height: 196, radius: 14, fill: PALE_BLUE, outline: OUTLINE, lineWidth: 5,
  });
  drawLine(context, [[1200, 496], [1296, 496]], OUTLINE, 4);
  drawBox(context, { x: 1214, y: 452, width: 8, height: 28, radius: 4, fill: OUTLINE });
  drawBox(context, { x: 1214, y: 514, width: 8, height: 44, radius: 4, fill: OUTLINE });
  drawBox(context, { x: 1262, y: 452, width: 20, height: 14, radius: 3, fill: YELLOW });   // a note
}

function drawCupboards(context) {
  context.fillStyle = OUTLINE;
  context.fillRect(0, GROUND + 8, WORLD_WIDTH, 100);
  for (let x = 340; x < WORLD_WIDTH; x += 360) {
    drawLine(context, [[x, GROUND + 26], [x, WORLD_HEIGHT]], WALL, 6);
    drawBox(context, { x: x - 60, y: GROUND + 48, width: 34, height: 8, radius: 4, fill: WOOD });
  }
}

function drawWorktop(context) {
  // It is a little wider than the world, so the outline at each end is out of sight.
  drawBox(context, {
    x: -6, y: GROUND, width: WORLD_WIDTH + 12, height: 24, fill: CREAM, outline: DARK_OUTLINE,
  });
  context.fillStyle = '#FFF7E3';
  context.fillRect(0, GROUND + 3, WORLD_WIDTH, 5);
}

function drawHobs(context) {
  for (const x of [560, 1840]) {
    drawBox(context, { x, y: GROUND - 10, width: 210, height: 12, radius: 5, fill: DARK_METAL });
  }
}

function drawToaster(context) {
  drawBox(context, {
    x: 1010, y: GROUND - 84, width: 128, height: 84, radius: 16, fill: '#7CC8EE', outline: OUTLINE,
  });
  drawBox(context, { x: 1026, y: GROUND - 91, width: 96, height: 12, radius: 5, fill: DARK_METAL });
  drawBox(context, { x: 1134, y: GROUND - 60, width: 16, height: 10, radius: 4, fill: DARK_METAL });
}

function drawTap(context, x) {
  drawBox(context, {
    x: x + 14, y: GROUND - 4, width: 96, height: 14, radius: 5, fill: '#6E9A97', outline: OUTLINE, lineWidth: 3,
  });

  context.beginPath();
  context.moveTo(x, GROUND - 4);
  context.lineTo(x, GROUND - 116);
  context.arc(x + 30, GROUND - 116, 30, Math.PI, 0);
  context.lineTo(x + 60, GROUND - 100);
  context.lineCap = 'round';

  // A thick dark line with a thinner light line on top looks like a pipe with an outline.
  context.strokeStyle = DARK_OUTLINE;
  context.lineWidth = 20;
  context.stroke();
  context.strokeStyle = LIGHT_METAL;
  context.lineWidth = 13;
  context.stroke();
}

export function drawKitchen(context) {
  drawWall(context);
  for (const kitchenWindow of WINDOWS) drawWindow(context, kitchenWindow);
  drawShelvesAndRails(context);
  for (const jar of JARS) drawJar(context, jar);
  drawMug(context);
  drawFridge(context);
  drawCupboards(context);
  drawWorktop(context);
  drawHobs(context);
  drawToaster(context);
  for (const tapX of TAPS) drawTap(context, tapX);
}
