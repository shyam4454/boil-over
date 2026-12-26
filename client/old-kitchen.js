// The old kitchen: the fourth area. It is behind the right wall until enough people play. See Fight.java.
import { GROUND, SMALL_KITCHEN, WORLD_WIDTH } from './movement.js';
import { drawBox, drawLine, fillCircle, fillShape, DARK_METAL, FULL_CIRCLE, OUTLINE, YELLOW } from './draw.js';

const PLASTER = '#6E5B45';
const DARK_PLASTER = '#59482F';
const LIGHT_PLASTER = '#83704F';
const BRICK = '#8E4A35';
const DARK_BRICK = '#6E3728';
const OLD_WOOD = '#6B4526';
const OLD_WOOD_LIGHT = '#8A5E38';
const COPPER = '#C4703A';
const IRON = '#25282B';

const STOVE_X = 4200;   // its hob is in HOBS in kitchen.js
const STOVE_WIDTH = 210;
const CRATE = { x: 4650, y: 520, width: 96, height: 100 };   // solid. The same as in PLATFORMS

// Places where the plaster has fallen off: the middle, and how many rows of bricks you see.
const HOLES = [{ x: 3920, y: 200, rows: 5 }, { x: 4390, y: 320, rows: 4 }, { x: 4370, y: 120, rows: 5 }, { x: 5060, y: 430, rows: 6 }, { x: 4080, y: 520, rows: 4 }];
const CRACKS = [
  [[4140, 0], [4128, 34], [4150, 62], [4138, 96]],
  [[4740, 390], [4760, 430], [4748, 470], [4772, 520]],
  [[3870, 420], [3896, 452], [3888, 500]],
  [[5100, 90], [5078, 128], [5090, 170]],
];
const COBWEBS = [{ x: SMALL_KITCHEN + 14, y: 0, side: 1 }, { x: WORLD_WIDTH, y: 0, side: -1 }];

function drawHole(context, { x, y, rows }) {
  const brickWidth = 34;
  const brickHeight = 15;
  for (let row = 0; row < rows; row++) {
    const count = row === 0 || row === rows - 1 ? 2 : 3;   // narrower at the top and bottom
    const left = x - count * brickWidth / 2 + (row % 2) * 9;
    context.fillStyle = DARK_PLASTER;
    context.fillRect(left - 5, y + row * brickHeight - 3, count * brickWidth + 8, brickHeight + 5);
  }
  for (let row = 0; row < rows; row++) {
    const count = row === 0 || row === rows - 1 ? 2 : 3;
    const left = x - count * brickWidth / 2 + (row % 2) * 9;
    for (let i = 0; i < count; i++) {
      drawBox(context, {
        x: left + i * brickWidth, y: y + row * brickHeight, width: brickWidth - 3, height: brickHeight - 3, radius: 2,
        fill: (row + i) % 3 === 0 ? DARK_BRICK : BRICK,
      });
    }
  }
}

function drawCobweb(context, { x, y, side }) {
  context.save();
  context.translate(x, y);
  context.scale(side, 1);
  context.strokeStyle = 'rgba(235,235,225,0.4)';
  context.lineWidth = 1.5;
  context.beginPath();
  const angles = [0.05, 0.4, 0.8, 1.15, 1.5];
  for (const angle of angles) {
    context.moveTo(0, 0);
    context.lineTo(Math.cos(angle) * 96, Math.sin(angle) * 96);
  }
  for (const reach of [28, 52, 78]) {
    angles.forEach((angle, i) => {
      const end = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      if (i === 0) context.moveTo(...end);
      else context.quadraticCurveTo(Math.cos(angle - 0.18) * reach * 0.8, Math.sin(angle - 0.18) * reach * 0.8, ...end);
    });
  }
  context.stroke();
  context.restore();
}

function drawStovepipe(context) {
  const x = STOVE_X + 60;
  drawBox(context, { x, y: -10, width: 34, height: GROUND, fill: IRON, outline: OUTLINE });
  context.fillStyle = '#4A4F54';
  context.fillRect(x + 6, 0, 5, GROUND - 14);
  for (const y of [90, 250, 440]) drawBox(context, { x: x - 5, y, width: 44, height: 12, radius: 3, fill: '#3A3F43', outline: OUTLINE, lineWidth: 3 });
}

function drawOldPoster(context) {
  context.save();
  context.translate(4060, 60);
  context.rotate(-0.04);   // one of its nails has gone
  drawBox(context, { x: 0, y: 0, width: 118, height: 152, fill: '#D9C08C', outline: OLD_WOOD, lineWidth: 6 });
  fillShape(context, [[118, 122], [118, 152], [84, 152]], 0, 0, DARK_PLASTER);   // a torn corner
  context.fillStyle = '#5A3218';
  context.textAlign = 'center';
  context.font = '900 21px Georgia, serif';
  context.fillText('COFFEE', 59, 32);
  context.font = 'italic 700 14px Georgia, serif';
  context.fillText('since 1926', 54, 134);
  drawBox(context, { x: 36, y: 62, width: 42, height: 34, radius: [2, 2, 14, 14], fill: '#5A3218' });
  context.strokeStyle = '#5A3218';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(80, 76, 9, -1.4, 1.4);
  context.stroke();
  drawLine(context, [[48, 54], [52, 47], [48, 40]], '#5A3218', 3);
  drawLine(context, [[64, 54], [68, 47], [64, 40]], '#5A3218', 3);
  context.restore();
}

// The wall and what hangs on it. Everything else is drawn later, in front.
export function drawOldWall(context) {
  const width = WORLD_WIDTH - SMALL_KITCHEN;
  context.fillStyle = PLASTER;
  context.fillRect(SMALL_KITCHEN, 0, width, GROUND);
  for (let i = 0; i < 26; i++) {   // stains in the plaster, always at the same places
    const x = SMALL_KITCHEN + (i * 337) % width;
    const y = (i * 211) % GROUND;
    context.globalAlpha = 0.22;
    context.beginPath();
    context.ellipse(x, y, 50 + (i * 31) % 60, 24 + (i * 17) % 34, i, 0, FULL_CIRCLE);
    context.fillStyle = i % 2 === 0 ? DARK_PLASTER : LIGHT_PLASTER;
    context.fill();
  }
  context.globalAlpha = 1;
  // Wooden boards on the lower part of the wall
  drawBox(context, { x: SMALL_KITCHEN, y: 500, width, height: GROUND - 500, fill: '#4E3520' });
  for (let x = SMALL_KITCHEN; x < WORLD_WIDTH; x += 40) {
    context.fillStyle = '#5D4028';
    context.fillRect(x + 3, 506, 34, GROUND - 506);
  }
  drawBox(context, { x: SMALL_KITCHEN, y: 494, width, height: 10, fill: OLD_WOOD_LIGHT });
  for (const hole of HOLES.filter(hole => hole.y < 480)) drawHole(context, hole);
  for (const crack of CRACKS) drawLine(context, crack, '#3E3120', 3);
}

// After the window, so that they are in front of it
export function drawOldWallThings(context) {
  drawStovepipe(context);
  drawOldPoster(context);
  for (const cobweb of COBWEBS) drawCobweb(context, cobweb);
  // Two boards over the broken window
  for (const [y, tilt] of [[176, 0.12], [250, -0.08]]) {
    context.save();
    context.translate(4862, y);
    context.rotate(tilt);
    drawBox(context, { x: -168, y: -13, width: 336, height: 26, radius: 3, fill: OLD_WOOD_LIGHT, outline: OUTLINE });
    for (const x of [-154, 154]) fillCircle(context, x, 0, 4, DARK_METAL);
    context.restore();
  }
}

function drawCrate(context) {
  const { x, y, width, height } = CRATE;
  drawBox(context, { x, y, width, height, radius: 3, fill: OLD_WOOD, outline: OUTLINE, lineWidth: 5 });
  for (const row of [0, 1, 2]) {
    drawBox(context, { x: x + 6, y: y + 7 + row * 31, width: width - 12, height: 25, fill: OLD_WOOD_LIGHT });
  }
  drawLine(context, [[x + 10, y + height - 8], [x + width - 10, y + 8]], OLD_WOOD, 12);
  context.fillStyle = OUTLINE;
  context.textAlign = 'center';
  context.font = '900 17px Georgia, serif';
  context.fillText('TEA 1926', x + width / 2, y + 27);
}

function drawRadio(context, x, y) {
  drawBox(context, { x, y: y - 62, width: 92, height: 60, radius: [28, 28, 5, 5], fill: OLD_WOOD, outline: OUTLINE });
  fillCircle(context, x + 32, y - 32, 18, '#D9C08C');
  for (const offset of [-10, -4, 2, 8]) context.fillRect(x + 16, y - 33 + offset, 32, 2);
  drawBox(context, { x: x + 56, y: y - 46, width: 26, height: 14, radius: 3, fill: YELLOW });
  for (const knobX of [62, 77]) fillCircle(context, x + knobX, y - 18, 5, '#D9C08C');
}

function drawCopperPot(context, x, y, size) {
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  drawBox(context, { x: -30, y: -38, width: 60, height: 36, radius: [3, 3, 12, 12], fill: COPPER, outline: OUTLINE });
  drawBox(context, { x: -34, y: -46, width: 68, height: 9, radius: 4, fill: '#E09358', outline: OUTLINE, lineWidth: 3 });
  fillCircle(context, 0, -50, 5, OUTLINE);
  context.fillStyle = '#F0B07F';
  context.fillRect(-20, -30, 5, 18);
  context.restore();
}

// An iron stove with a fire behind its door, below the hob
function drawIronStove(context) {
  drawBox(context, { x: STOVE_X - 14, y: GROUND + 2, width: STOVE_WIDTH + 28, height: 92, radius: 6, fill: IRON, outline: OUTLINE, lineWidth: 5 });
  drawBox(context, { x: STOVE_X + 14, y: GROUND + 22, width: 104, height: 54, radius: 10, fill: '#5A1E10', outline: '#4A4F54' });
  for (const [x, height] of [[36, 26], [56, 38], [78, 32], [98, 22]]) {
    fillShape(context, [[-12, 0], [0, -height], [12, 0]], STOVE_X + x, GROUND + 74, '#FF8A3D');
    fillShape(context, [[-6, 0], [0, -height * 0.55], [6, 0]], STOVE_X + x, GROUND + 74, YELLOW);
  }
  for (const x of [40, 66, 92]) drawLine(context, [[STOVE_X + x, GROUND + 24], [STOVE_X + x, GROUND + 74]], IRON, 4);
  for (const y of [32, 58]) drawBox(context, { x: STOVE_X + 138, y: GROUND + y, width: 56, height: 14, radius: 4, fill: '#4A4F54', outline: OUTLINE, lineWidth: 3 });
  for (const x of [0, STOVE_WIDTH - 16]) drawBox(context, { x: STOVE_X + x, y: GROUND + 92, width: 16, height: 14, fill: IRON });
}

// On the shelves, the worktop and the cupboards
export function drawOldThings(context) {
  drawIronStove(context);
  drawCrate(context);
  drawRadio(context, 4530, 190);
  drawCopperPot(context, 4110, 300, 1);
  drawCopperPot(context, 4860, 330, 0.9);
  drawCopperPot(context, 5058, GROUND, 1.2);
}
