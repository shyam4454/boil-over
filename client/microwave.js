// Draws the light in the two microwaves. Fly into one and you come out of the other.
// movement.js moves the kettle. This file only shows whether they are ready for you.
import { MICROWAVES } from './movement.js';
import { YELLOW, FULL_CIRCLE } from './draw.js';

const TICKS_PER_SECOND = 60;
const DOOR = { x: 14, y: 16, width: 104, height: 84 };   // from the corner of the microwave
const RING_COUNT = 3;

function drawRings(context, x, y, seconds) {
  for (let i = 0; i < RING_COUNT; i++) {
    const part = (seconds * 0.7 + i / RING_COUNT) % 1;   // 0 in the middle, 1 at the edge
    context.globalAlpha = 1 - part;
    context.beginPath();
    context.ellipse(x, y, part * 48, part * 38, 0, 0, FULL_CIRCLE);
    context.stroke();
  }
  context.globalAlpha = 1;
}

// wait is how many ticks you must wait before you can go through again.
function middleOfDoor({ x, y }) {
  return { x: x + DOOR.x + DOOR.width / 2, y: y + DOOR.y + DOOR.height / 2 };
}

// The middle of the door of the microwave that is nearest to this place.
export function nearestDoor(x) {
  const doors = MICROWAVES.map(middleOfDoor);
  return doors.reduce((nearest, door) => (Math.abs(door.x - x) < Math.abs(nearest.x - x) ? door : nearest));
}

export function drawMicrowaveLight(context, wait, seconds) {
  context.save();
  context.lineWidth = 5;
  context.strokeStyle = '#8FF0E0';
  context.textAlign = 'center';
  context.font = '900 44px system-ui, sans-serif';
  for (const microwave of MICROWAVES) {
    const { x, y } = microwave;
    const { x: middleX, y: middleY } = middleOfDoor(microwave);
    if (wait === 0) {
      context.fillStyle = 'rgba(80,220,200,0.25)';
      context.fillRect(x + DOOR.x + 2, y + DOOR.y + 2, DOOR.width - 4, DOOR.height - 4);
      drawRings(context, middleX, middleY, seconds);
    } else {
      context.fillStyle = YELLOW;
      context.fillText(Math.ceil(wait / TICKS_PER_SECOND), middleX, middleY + 16);
    }
  }
  context.restore();
}
