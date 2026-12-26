// The lamps on the ceiling. They swing when a kettle boils over near them.
import { areaOf } from './areas.js';
import { drawBox, drawLine, fillCircle, fillShape, CREAM, DARK_METAL, FULL_CIRCLE, OUTLINE, RED, YELLOW } from './draw.js';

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
    light.addColorStop(0, '#FFE9A855');
    light.addColorStop(1, '#FFE9A800');
    context.fillStyle = light;
    context.fillRect(x - LIGHT_REACH, 0, 2 * LIGHT_REACH, LAMP_BOTTOM + LIGHT_REACH);
  }
}

// All lamps are drawn from the point where they hang. Their light is at (0, LAMP_BOTTOM).

// Green area: a yellow metal shade
function drawConeLamp(context) {
  drawLine(context, [[0, -10], [0, 44]], DARK_METAL, 5);
  fillShape(context, [[-16, 0], [16, 0], [50, 46], [-50, 46]], 0, 44, YELLOW);
  drawLine(context, [[-50, 90], [50, 90]], '#B4552A', 6);
  fillCircle(context, 0, LAMP_BOTTOM, 11, '#FFF7E3');
}

// Blue area: a large glass ball with a glowing wire inside
function drawGlobeLamp(context) {
  drawLine(context, [[0, -10], [0, 36]], DARK_METAL, 4);
  drawBox(context, { x: -13, y: 34, width: 26, height: 16, radius: 4, fill: '#D8A43A', outline: OUTLINE, lineWidth: 3 });
  fillCircle(context, 0, 80, 36, '#FFF3C955');
  fillCircle(context, 0, 80, 20, '#FFE9A888');
  context.strokeStyle = '#EAF7FF';
  context.lineWidth = 3.5;
  context.beginPath();
  context.arc(0, 80, 35, 0, FULL_CIRCLE);
  context.stroke();
  drawLine(context, [[-5, 50], [-9, 76], [-3, 68], [0, 84], [3, 68], [9, 76], [5, 50]], '#FF9A2E', 3);
  drawLine(context, [[-22, 66], [-17, 60]], '#FFFFFF', 4);
}

// Red area: a paper lantern with stripes and a tassel
function drawPaperLantern(context) {
  drawLine(context, [[0, -10], [0, 30]], DARK_METAL, 4);
  context.beginPath();
  context.ellipse(0, 66, 46, 33, 0, 0, FULL_CIRCLE);
  context.fillStyle = CREAM;
  context.fill();
  context.save();
  context.clip();
  for (const [middle, width] of [[-39, 7], [-22, 11], [0, 14], [22, 11], [39, 7]]) {
    context.beginPath();
    context.ellipse(middle * 0.9, 66, width / 2, 34, 0, 0, FULL_CIRCLE);
    context.fillStyle = RED;
    context.fill();
  }
  context.restore();
  context.beginPath();
  context.ellipse(0, 66, 46, 33, 0, 0, FULL_CIRCLE);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3.5;
  context.stroke();
  for (const y of [30, 94]) drawBox(context, { x: -15, y, width: 30, height: 8, radius: 3, fill: YELLOW, outline: OUTLINE, lineWidth: 3 });
  for (const x of [-5, 0, 5]) drawLine(context, [[x * 0.5, 104], [x, 122]], YELLOW, 3);
}

// Old kitchen: an iron oil lantern with a flame
function drawOilLantern(context) {
  for (let y = -6; y < 26; y += 10) {   // a chain
    context.beginPath();
    context.ellipse(0, y, 3.5, 6, 0, 0, FULL_CIRCLE);
    context.strokeStyle = '#3A3F43';
    context.lineWidth = 3;
    context.stroke();
  }
  context.beginPath();
  context.arc(0, 46, 17, Math.PI, 0);
  context.lineWidth = 4;
  context.stroke();
  fillShape(context, [[-12, 0], [12, 0], [22, 14], [-22, 14]], 0, 40, DARK_METAL);
  drawBox(context, { x: -19, y: 54, width: 38, height: 44, radius: 8, fill: '#FFE9A877', outline: '#3A3F43' });
  fillShape(context, [[-9, 0], [-7, -13], [0, -28], [7, -13], [9, 0]], 0, 96, '#FF8A3D');
  fillShape(context, [[-5, 0], [0, -17], [5, 0]], 0, 96, '#FFF3B0');
  for (const x of [-10, 10]) drawLine(context, [[x, 55], [x, 97]], '#3A3F43', 2.5);
  drawBox(context, { x: -24, y: 97, width: 48, height: 13, radius: 5, fill: DARK_METAL });
  fillCircle(context, 27, 103, 4, '#8A5E38');   // turns the flame up and down
}

const DRAW_LAMP = [drawConeLamp, drawGlobeLamp, drawPaperLantern, drawOilLantern];

function drawLamp(context, x, angle) {
  context.save();
  context.translate(x, 0);   // it hangs from this point
  context.rotate(angle);
  DRAW_LAMP[areaOf(x)](context);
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
