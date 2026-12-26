// The pot lid that works as a shield: in front of a kettle, and as an item.
const OUTLINE = '#221C18';
const FULL_CIRCLE = Math.PI * 2;
const RED = '#D9432F';
const LIGHT_RED = '#F0705A';
const RIM = '#F7F1E1';
const KNOB = '#B9743A';

const HALF_HEIGHT = 29;
const DEPTH = 19;       // how far the round side comes forward
const RIM_WIDTH = 7;

function drawKnob(context, x, y, radius) {
  context.fillStyle = KNOB;
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
  context.stroke();
}

// Its flat side is a straight line at x = 0, and its round side looks to the right. The middle is at y = 0.
// flash is 1 when it has just stopped a shot, and then goes down to 0.
export function drawLidFromSide(context, flash) {
  context.save();
  context.lineJoin = 'round';
  drawKnob(context, DEPTH + 5, 0, 5.5);
  context.beginPath();
  context.ellipse(0, 0, DEPTH, HALF_HEIGHT - 2, 0, -Math.PI / 2, Math.PI / 2);
  context.closePath();
  context.fillStyle = flash > 0.5 ? '#FFFFFF' : RED;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 4;
  context.stroke();
  context.strokeStyle = LIGHT_RED;   // a shine that follows the round side
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.beginPath();
  context.ellipse(0, 0, DEPTH - 6, HALF_HEIGHT - 10, 0, -1.2, -0.4);
  context.stroke();
  context.beginPath();
  context.roundRect(-RIM_WIDTH, -HALF_HEIGHT, RIM_WIDTH, 2 * HALF_HEIGHT, 3);
  context.fillStyle = RIM;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.stroke();
  context.restore();
}

// The whole round lid, with its knob in the middle
export function drawLidFromFront(context, radius) {
  context.save();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  for (const [size, colour] of [[1, RIM], [0.82, RED]]) {
    context.beginPath();
    context.arc(0, 0, radius * size, 0, FULL_CIRCLE);
    if (size === 1) context.stroke();
    context.fillStyle = colour;
    context.fill();
  }
  context.strokeStyle = LIGHT_RED;
  context.lineWidth = 2;
  context.lineCap = 'round';
  context.beginPath();
  context.arc(0, 0, radius * 0.6, 3.4, 4.6);
  context.stroke();
  drawKnob(context, 0, 0, radius * 0.27);
  context.restore();
}
