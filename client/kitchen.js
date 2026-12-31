// Draws the kitchen background once, in the world's own measurements.
// Later drawings cover earlier ones, so the order inside drawKitchen matters.
import { PLATFORMS, MICROWAVES, TAPS, WORLD_WIDTH, GROUND } from './movement.js';
import { drawWallDecorations, drawDecorations } from './decorations.js';
import { drawShelf } from './shelves.js';
import { AREA_STARTS } from './areas.js';
import { drawLampLight } from './lamps.js';
import { drawWindows } from './windows.js';
import { drawOldWall, drawOldWallThings, drawOldThings } from './old-kitchen.js';
import {
  drawBox, drawLine, fillCircle, fillShape,
  CREAM, DARK_METAL, DARK_OUTLINE, LIGHT_METAL, OUTLINE, PALE_BLUE, WOOD, WOOD_HIGHLIGHT, YELLOW,
} from './draw.js';

export const WORLD_HEIGHT = 720;
// An upright phone shows this much more cupboard below the kitchen, so that thumbs do not cover the fight.
export const THUMB_SPACE = 200;

export const HOBS = [560, 1840, 3270, 4200];   // the left side of each one. The same as in Kitchen.java
export const HOB_WIDTH = 210;

const CUPBOARD = '#173F41';
const CUPBOARD_DOOR = '#1F5052';

// Each area of the kitchen has its own wall, so that you always know where you are.
const AREAS = [
  { start: AREA_STARTS[0], end: AREA_STARTS[1], wall: '#1C4A4B', tiles: ['#215455', '#23595A', '#1F5051'] },             // green: cooking
  { start: AREA_STARTS[1], end: AREA_STARTS[2], wall: '#23405C', tiles: ['#294A69', '#2C4F70', '#264563'] },          // blue: baking
  { start: AREA_STARTS[2], end: AREA_STARTS[3], wall: '#5A3440', tiles: ['#683E4B', '#6D4250', '#633A47'] },   // red: breakfast
];

// ---- parts of the kitchen

function drawWall(context, { start, end, wall, tiles }) {
  const spacing = 64;
  context.save();
  context.beginPath();
  context.rect(start, 0, end - start, GROUND);
  context.clip();   // the last tile of an area must not reach into the next one

  context.fillStyle = wall;
  context.fillRect(start, 0, end - start, GROUND);
  for (let column = 0; start + column * spacing < end; column++) {
    for (let row = 0; row * spacing < GROUND; row++) {
      const colour = tiles[(column * 5 + row * 7 + column * row) % tiles.length];   // looks mixed, but never changes
      const x = start + column * spacing + 3;
      const y = row * spacing + 3;
      drawBox(context, { x, y, width: 58, height: 58, radius: 5, fill: colour });
      context.fillStyle = '#FFFFFF0B';
      context.fillRect(x + 5, y + 3, 48, 3);   // light on the top edge
    }
  }
  context.restore();
}

// Darker near the ceiling and the worktop. That makes the middle, where you fight, look brighter.
function drawWallShadow(context) {
  const shadow = context.createLinearGradient(0, 0, 0, GROUND);
  shadow.addColorStop(0, '#061A1C88');
  shadow.addColorStop(0.25, '#061A1C00');
  shadow.addColorStop(0.75, '#061A1C00');
  shadow.addColorStop(1, '#061A1C66');
  context.fillStyle = shadow;
  context.fillRect(0, 0, WORLD_WIDTH, GROUND);
}

function drawPillar(context, x) {
  drawBox(context, { x: x - 14, y: -10, width: 28, height: GROUND + 10, fill: WOOD, outline: OUTLINE, lineWidth: 5 });
  context.fillStyle = WOOD_HIGHLIGHT;
  context.fillRect(x - 9, 0, 5, GROUND);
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

function drawFridge(context) {
  drawBox(context, {
    x: 1200, y: 430, width: 96, height: 196, radius: 14, fill: PALE_BLUE, outline: OUTLINE, lineWidth: 5,
  });
  drawLine(context, [[1200, 496], [1296, 496]], OUTLINE, 4);
  drawBox(context, { x: 1214, y: 452, width: 8, height: 28, radius: 4, fill: OUTLINE });
  drawBox(context, { x: 1214, y: 514, width: 8, height: 44, radius: 4, fill: OUTLINE });
  drawBox(context, { x: 1262, y: 452, width: 20, height: 14, radius: 3, fill: YELLOW });   // a note
}

function drawCupboards(context, height) {
  const doorWidth = 160;
  const top = GROUND + 24;
  context.fillStyle = CUPBOARD;
  context.fillRect(0, top, WORLD_WIDTH, height - top);
  for (let x = 0; x < WORLD_WIDTH; x += doorWidth) {
    drawBox(context, {
      x: x + 6, y: top + 10, width: doorWidth - 12, height: 100, radius: 6, fill: CUPBOARD_DOOR, outline: OUTLINE,
    });
    drawBox(context, { x: x + doorWidth / 2 - 18, y: top + 22, width: 36, height: 8, radius: 4, fill: WOOD_HIGHLIGHT });
  }
  if (height > WORLD_HEIGHT) drawLowerDoors(context, top + 120, height - 20);
}

// Below the drawers, only on an upright phone. Two doors at a time have their handles beside each other.
function drawLowerDoors(context, top, bottom) {
  const doorWidth = 160;
  for (let x = 0, isLeftDoor = true; x < WORLD_WIDTH; x += doorWidth, isLeftDoor = !isLeftDoor) {
    drawBox(context, {
      x: x + 6, y: top, width: doorWidth - 12, height: bottom - top, radius: 6, fill: CUPBOARD_DOOR, outline: OUTLINE,
    });
    const handleX = isLeftDoor ? x + doorWidth - 30 : x + 22;
    drawBox(context, { x: handleX, y: top + 16, width: 8, height: 36, radius: 4, fill: WOOD_HIGHLIGHT });
  }
}

// microwave.js draws the light behind the door.
function drawMicrowave(context, { x, y, w, h }) {
  drawBox(context, { x, y, width: w, height: h + 2, radius: 12, fill: LIGHT_METAL, outline: OUTLINE, lineWidth: 5 });
  drawBox(context, { x: x + 14, y: y + 16, width: 104, height: 84, radius: 8, fill: '#142B33', outline: OUTLINE });
  fillShape(context, [[0, 0], [40, 0], [0, 50]], x + 20, y + 22, '#FFFFFF18');
  fillCircle(context, x + 144, y + 34, 9, YELLOW);
  for (const buttonY of [60, 78]) {
    drawBox(context, { x: x + 132, y: y + buttonY, width: 24, height: 9, radius: 4, fill: OUTLINE });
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
  for (const x of HOBS) {
    drawBox(context, { x, y: GROUND - 10, width: HOB_WIDTH, height: 12, radius: 5, fill: DARK_METAL });
  }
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

// height is WORLD_HEIGHT, or more to show taller cupboards.
// sky comes from windows.js. It always draws the old kitchen too. If that is closed, the canvas ends before it.
export function drawKitchen(context, sky, height) {
  for (const area of AREAS) drawWall(context, area);
  drawOldWall(context);
  drawWallShadow(context);
  drawWindows(context, sky);
  drawWallDecorations(context);
  drawOldWallThings(context);
  for (const x of AREA_STARTS.slice(1)) drawPillar(context, x);
  drawLampLight(context);
  drawShelvesAndRails(context);
  drawFridge(context);
  for (const microwave of MICROWAVES) drawMicrowave(context, microwave);
  drawCupboards(context, height);
  drawWorktop(context);
  drawHobs(context);
  drawDecorations(context);
  drawOldThings(context);
  for (const tapX of TAPS) drawTap(context, tapX);
}
