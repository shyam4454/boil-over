// Draws the heat of the hobs. The server decides when they are hot and who gets burned.
import { GROUND } from './movement.js';
import { HOBS, HOB_WIDTH } from './kitchen.js';

const PLATE_TOP = GROUND - 10;
const FLAME_COUNT = 9;

function drawPlate(context, x, colour) {
  context.fillStyle = colour;
  context.beginPath();
  context.roundRect(x, PLATE_TOP, HOB_WIDTH, 12, 5);
  context.fill();
}

function drawFlames(context, x, seconds) {
  for (let i = 0; i < FLAME_COUNT; i++) {
    const centre = x + (i + 0.5) * HOB_WIDTH / FLAME_COUNT;
    const height = 24 + Math.sin(seconds * 14 + i * 2) * 7;
    for (const [size, colour] of [[1, '#FF5A3D'], [0.55, '#FFC93C']]) {
      context.fillStyle = colour;
      context.beginPath();
      context.moveTo(centre - 10 * size, PLATE_TOP + 2);
      context.quadraticCurveTo(centre - 6 * size, PLATE_TOP - height * size * 0.5, centre, PLATE_TOP - height * size);
      context.quadraticCurveTo(centre + 6 * size, PLATE_TOP - height * size * 0.5, centre + 10 * size, PLATE_TOP + 2);
      context.fill();
    }
  }
}

function drawWarning(context, x) {
  context.fillStyle = '#FFC93C';
  context.font = '900 34px system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText('!', x + HOB_WIDTH / 2, PLATE_TOP - 70);
}

// state is 'off', 'warning' or 'hot'
export function drawStove(context, state, seconds) {
  if (state === 'off') return;
  for (const x of HOBS) {
    if (state === 'hot') {
      drawPlate(context, x, '#FF5A3D');
      drawFlames(context, x, seconds);
    } else {
      drawPlate(context, x, `rgba(255,90,61,${0.55 + 0.35 * Math.sin(seconds * 10)})`);
      drawWarning(context, x);
    }
  }
}
