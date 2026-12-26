// Mikki, the owner's Rottweiler, walks past in front of the cupboards about once a minute.
// The walk only depends on the clock, so everybody sees it at the same time.
import { drawBox, drawLine, fillCircle, fillShape } from './draw.js';

const SECONDS_BETWEEN_WALKS = 60;
const WALK_SPEED = 230;        // world units a second
const SPACE_OUTSIDE = 120;     // it starts and ends out of sight
const FLOOR = 716;
const STEPS_PER_SECOND = 2.4;

const BLACK = '#1E1A1B';
const LIGHTER_BLACK = '#3A3334';
const BROWN = '#B9692E';
const PINK = '#F0788C';
const COLLAR = '#E2553A';

function drawLeg(context, x, swing) {
  const foot = x + swing * 11;
  drawLine(context, [[x, -30], [foot, -5]], BLACK, 11);
  drawLine(context, [[(x + foot) / 2, -17], [foot, -5]], BROWN, 9);
  drawBox(context, { x: foot - 5, y: -7, width: 14, height: 7, radius: 3, fill: BROWN });
}

// (0, 0) is on the floor below the middle of the body, and the dog looks to the right.
function drawDog(context, seconds) {
  const step = Math.sin(seconds * STEPS_PER_SECOND * Math.PI * 2);
  context.lineCap = 'round';
  drawLeg(context, -26, -step);
  drawLeg(context, 24, step);
  context.translate(0, -Math.abs(step) * 2);
  drawLine(context, [[-40, -46], [-54, -58 + Math.sin(seconds * 16) * 6]], BLACK, 7);   // a happy tail
  drawBox(context, { x: -44, y: -56, width: 86, height: 32, radius: 15, fill: BLACK });
  fillCircle(context, 32, -34, 9, BROWN);   // the chest
  drawLeg(context, -34, step);
  drawLeg(context, 32, -step);

  drawLine(context, [[34, -48], [46, -58]], BLACK, 22);   // the neck
  drawLine(context, [[36, -60], [49, -46]], COLLAR, 5);
  fillCircle(context, 52, -62, 15, BLACK);
  drawBox(context, { x: 56, y: -62, width: 24, height: 14, radius: 6, fill: BROWN });
  drawBox(context, { x: 66, y: -50, width: 7, height: 10, radius: 3, fill: PINK });
  fillCircle(context, 79, -60, 4, BLACK);
  fillCircle(context, 60, -73, 2.5, BROWN);   // the eyebrow
  fillCircle(context, 59, -66, 3, '#FFFFFF');
  fillCircle(context, 60, -66, 1.8, BLACK);
  fillShape(context, [[-6, -10], [6, -8], [2, 10], [-8, 6]], 46, -62, LIGHTER_BLACK);   // the ear
}

export function drawMikki(context, date, kitchenWidth) {
  const seconds = date.getTime() / 1000;
  const walk = Math.floor(seconds / SECONDS_BETWEEN_WALKS);
  const distance = (seconds % SECONDS_BETWEEN_WALKS) * WALK_SPEED;
  if (distance > kitchenWidth + 2 * SPACE_OUTSIDE) return;
  const goesRight = walk % 2 === 0;
  context.save();
  context.translate(goesRight ? distance - SPACE_OUTSIDE : kitchenWidth + SPACE_OUTSIDE - distance, FLOOR);
  if (!goesRight) context.scale(-1, 1);
  drawDog(context, seconds);
  context.restore();
}
