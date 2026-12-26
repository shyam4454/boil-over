// Draws the shelves. Each area has its own kind. The top edge is always where a kettle stands.
import { areaOf } from './areas.js';
import { drawBox, drawLine, fillCircle, CREAM, FULL_CIRCLE, OUTLINE, RED, WOOD, WOOD_HIGHLIGHT } from './draw.js';

const COPPER = '#C4703A';
const COPPER_LIGHT = '#F0B07F';
const OLD_WOOD = '#6B4526';
const OLD_WOOD_LIGHT = '#8A5E38';
const IRON = '#25282B';
const LACE = 20;   // the width of one half circle on the baking shelf

// Where the two supports are, measured from the left end
function supportsOf(shelf) {
  return [44, shelf.w - 44].map(offset => shelf.x + offset);
}

// Green area: plain wood on two brackets
function drawWoodenShelf(context, shelf) {
  for (const x of supportsOf(shelf)) {
    drawLine(context, [[x - 8, shelf.y + 20], [x - 8, shelf.y + 46], [x + 8, shelf.y + 46]], OUTLINE, 7);
  }
  drawBox(context, { x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 5, fill: WOOD, outline: OUTLINE });
  context.fillStyle = WOOD_HIGHLIGHT;
  context.fillRect(shelf.x + 5, shelf.y + 4, shelf.w - 10, 4);
}

// Blue area: painted white, with a lace edge and curled brackets
function drawLaceShelf(context, shelf) {
  const bottom = shelf.y + shelf.h;
  for (const x of supportsOf(shelf)) {
    context.strokeStyle = OUTLINE;
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x, bottom);
    context.quadraticCurveTo(x, bottom + 32, x + 16, bottom + 30);
    context.arc(x + 14, bottom + 22, 8, Math.PI / 2, -Math.PI / 2, true);
    context.stroke();
  }
  const count = Math.floor((shelf.w - 8) / LACE);
  const left = shelf.x + (shelf.w - count * LACE) / 2;
  context.lineWidth = 3;
  context.strokeStyle = OUTLINE;
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * LACE;
    context.beginPath();
    context.arc(x, bottom - 1, LACE / 2, 0, Math.PI);
    context.fillStyle = '#FFFFFF';
    context.fill();
    context.stroke();
    fillCircle(context, x, bottom + 3, 2, '#7CC8EE');
  }
  drawBox(context, { x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 5, fill: '#F4F7F8', outline: OUTLINE });
  context.fillStyle = '#C9DCE6';
  context.fillRect(shelf.x + 5, shelf.y + shelf.h - 7, shelf.w - 10, 4);
}

// Red area: a board with a check pattern on copper pipes
function drawPipeShelf(context, shelf) {
  const bottom = shelf.y + shelf.h;
  for (const x of supportsOf(shelf)) {
    const pipe = [[x, bottom], [x, bottom + 26], [x + 22, bottom + 26]];
    drawLine(context, pipe, OUTLINE, 13);
    drawLine(context, pipe, COPPER, 7);
    drawBox(context, { x: x - 9, y: bottom + 1, width: 18, height: 7, radius: 2, fill: COPPER_LIGHT, outline: OUTLINE, lineWidth: 3 });
    fillCircle(context, x + 26, bottom + 26, 9, OUTLINE);   // where it is fixed to the wall
    fillCircle(context, x + 26, bottom + 26, 5.5, COPPER_LIGHT);
  }
  drawBox(context, { x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 9, fill: CREAM });
  context.save();
  context.beginPath();
  context.roundRect(shelf.x, shelf.y, shelf.w, shelf.h, 9);
  context.clip();
  context.fillStyle = RED;
  const size = shelf.h / 2;
  for (let i = 0; i * size < shelf.w; i++) context.fillRect(shelf.x + i * size, shelf.y + (i % 2) * size, size, size);
  context.restore();
  drawBox(context, { x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 9, outline: OUTLINE });
}

// Old kitchen: a rough board that hangs on ropes from two iron hooks
function drawRopeShelf(context, shelf) {
  const hookY = shelf.y - 82;
  for (const x of supportsOf(shelf)) {
    const isLeft = x < shelf.x + shelf.w / 2;
    const end = isLeft ? shelf.x + 14 : shelf.x + shelf.w - 14;
    drawLine(context, [[x, hookY], [end, shelf.y + 6]], OUTLINE, 8);
    drawLine(context, [[x, hookY], [end, shelf.y + 6]], '#C9A86A', 4);
    context.strokeStyle = IRON;
    context.lineWidth = 6;
    context.beginPath();
    context.arc(x, hookY - 5, 7, 0, FULL_CIRCLE);
    context.stroke();
  }
  const { x, y, w, h } = shelf;
  // Nobody has cut its lower edge straight
  const edge = [[x, y], [x + w, y], [x + w - 3, y + h - 3], [x + w * 0.72, y + h + 1], [x + w * 0.5, y + h - 4], [x + w * 0.24, y + h + 2], [x + 4, y + h - 2]];
  context.beginPath();
  for (const point of edge) context.lineTo(...point);
  context.closePath();
  context.fillStyle = OLD_WOOD;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 4;
  context.stroke();
  context.fillStyle = OLD_WOOD_LIGHT;
  context.fillRect(x + 5, y + 4, w - 10, 3.5);
  drawLine(context, [[x + w * 0.3, y + 11], [x + w * 0.46, y + 13], [x + w * 0.55, y + 11]], '#4A2E18', 2);
  for (const nailX of [x + 14, x + w - 14]) fillCircle(context, nailX, y + 11, 3.5, IRON);
}

const DRAW_SHELF = [drawWoodenShelf, drawLaceShelf, drawPipeShelf, drawRopeShelf];

export function drawShelf(context, shelf) {
  context.save();
  DRAW_SHELF[areaOf(shelf.x)](context, shelf);
  context.restore();
}
