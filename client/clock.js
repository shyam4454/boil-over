// Draws the hands of the wall clock. They show the real time on this device.
//
// The kitchen behind them is drawn only once, so the hands must be drawn again in each frame.
import { drawLine, fillCircle, FULL_CIRCLE, OUTLINE, RED } from './draw.js';

export const CLOCK = { x: 1310, y: 170 };

function drawHand(context, turn, length, colour, width) {
  const angle = turn * FULL_CIRCLE - Math.PI / 2;   // 0 turns points up, to 12
  const end = [CLOCK.x + Math.cos(angle) * length, CLOCK.y + Math.sin(angle) * length];
  drawLine(context, [[CLOCK.x, CLOCK.y], end], colour, width);
}

export function drawClockHands(context, time = new Date()) {
  const seconds = time.getSeconds();
  const minutes = time.getMinutes() + seconds / 60;
  const hours = time.getHours() % 12 + minutes / 60;
  context.save();
  context.lineCap = 'round';
  drawHand(context, hours / 12, 19, OUTLINE, 6);
  drawHand(context, minutes / 60, 30, OUTLINE, 4);
  drawHand(context, seconds / 60, 32, RED, 2);
  fillCircle(context, CLOCK.x, CLOCK.y, 4, RED);
  context.restore();
}
