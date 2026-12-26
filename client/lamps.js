// The lamps on the ceiling. They swing when a kettle boils over near them.
import { areaOf } from './areas.js';
import { drawLine, fillCircle, fillShape, DARK_METAL } from './draw.js';

const LAMPS = [424, 1440, 2460, 3080, 3520, 4400, 4800];
const LAMP_BOTTOM = 96;
const LIGHT_REACH = 380;

const SWING_REACH = 900;      // from the explosion, in world units
const LARGEST_SWING = 0.55;   // radians
const SWINGS_PER_SECOND = 0.9;
const CALM_DOWN = 0.9;        // higher stops sooner
const SWING_SECONDS = 5;

// The pools of warm light. They are part of the background, because they are too slow to draw in every frame.
export function drawLampLight(context) {
  for (const x of LAMPS) {
    const light = context.createRadialGradient(x, LAMP_BOTTOM, 10, x, LAMP_BOTTOM, LIGHT_REACH);
    light.addColorStop(0, '#FFE9A830');
    light.addColorStop(1, '#FFE9A800');
    context.fillStyle = light;
    context.fillRect(x - LIGHT_REACH, 0, 2 * LIGHT_REACH, LAMP_BOTTOM + LIGHT_REACH);
  }
}

// One plain shade for each area, in the order of areas.js. The points are from its top left to its bottom left.
const SHADES = [
  { colour: '#C99B3C', points: [[-16, 0], [16, 0], [46, 42], [-46, 42]] },               // green area: wide
  { colour: '#7F9DB5', points: [[-12, 0], [12, 0], [26, 14], [30, 42], [-30, 42], [-26, 14]] },   // blue area: a bell
  { colour: '#A8655C', points: [[-24, 0], [24, 0], [34, 42], [-34, 42]] },               // red area: a drum
  { colour: '#5B5148', points: [[-9, 0], [9, 0], [34, 42], [-34, 42]] },                 // old kitchen: old metal
];

function drawLamp(context, x, angle) {
  context.save();
  context.translate(x, 0);   // it hangs from this point
  context.rotate(angle);
  const { colour, points } = SHADES[areaOf(x)];
  drawLine(context, [[0, -10], [0, 46]], DARK_METAL, 4);
  fillCircle(context, 0, LAMP_BOTTOM - 6, 9, '#FFF1CF');
  fillShape(context, points, 0, 44, colour);
  context.restore();
}

export class Lamps {
  constructor() {
    this.clear();
  }

  clear() {
    this.swings = LAMPS.map(() => ({ size: 0, age: 0 }));
  }

  // A kettle boiled over at x. Lamps close to it swing more, and away from it.
  push(x) {
    this.swings = LAMPS.map((lampX, i) => {
      const distance = lampX - x;
      const strength = Math.max(0, 1 - Math.abs(distance) / SWING_REACH);
      if (strength === 0) return this.swings[i];
      return { size: (distance < 0 ? 1 : -1) * strength * LARGEST_SWING, age: 0 };
    });
  }

  update(seconds) {
    for (const swing of this.swings) swing.age += seconds;
  }

  draw(context) {
    LAMPS.forEach((x, i) => {
      const { size, age } = this.swings[i];
      const isStill = age > SWING_SECONDS;
      drawLamp(context, x, isStill ? 0 : size * Math.sin(age * SWINGS_PER_SECOND * Math.PI * 2) * Math.exp(-age * CALM_DOWN));
    });
  }
}
