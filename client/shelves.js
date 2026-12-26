// Draws the shelves. They are plain, so that they do not take your eyes off the fight.
// Only the colour is different in each area. The top edge is always where a kettle stands.
import { areaOf } from './areas.js';
import { drawBox, drawLine, OUTLINE } from './draw.js';

const BRACKET_FROM_END = 36;

// One for each area, in the order of areas.js
const COLOURS = [
  { board: '#A8763F', edge: '#BC8A52' },   // green area: wood
  { board: '#6F8CA3', edge: '#829DB2' },   // blue area: painted grey blue
  { board: '#8A5650', edge: '#9C6861' },   // red area: dark red wood
  { board: '#6B4F38', edge: '#7D6048' },   // old kitchen: old wood
];

export function drawShelf(context, shelf) {
  const { board, edge } = COLOURS[areaOf(shelf.x)];
  context.save();
  for (const x of [shelf.x + BRACKET_FROM_END, shelf.x + shelf.w - BRACKET_FROM_END]) {
    drawLine(context, [[x, shelf.y + 20], [x, shelf.y + 42]], OUTLINE, 6);
  }
  drawBox(context, { x: shelf.x, y: shelf.y, width: shelf.w, height: shelf.h, radius: 5, fill: board, outline: OUTLINE });
  context.fillStyle = edge;
  context.fillRect(shelf.x + 5, shelf.y + 4, shelf.w - 10, 4);
  context.restore();
}
