// Draws the windows. The sky follows the real time on this device, like the wall clock, and sometimes it rains.
import { fillCircle, fillShape, drawBox, WINDOW_FRAME, YELLOW } from './draw.js';

const TOP = 112;
const WIDTH = 304;
const HEIGHT = 216;
const FRAME = 16;
const BAR_WIDTH = 10;

// lightX is where the sun or the moon stands, measured from the left side of the window.
const WINDOWS = [
  { x: 488, lightX: 228 },
  { x: 1768, lightX: 70 },
  { x: 2620, lightX: 180 },
  { x: 4710, lightX: 228 },
];

// from is the hour when this sky starts. The list goes through the day.
const SKIES = [
  { from: 0, top: '#0E2038', bottom: '#254A6B', houses: '#0A1829', light: '#FFE9A8', hasStars: true, hasLamps: true },
  { from: 5, top: '#3E4F86', bottom: '#F5A978', houses: '#2B3354', light: '#FFD9A0', hasStars: false, hasLamps: true },
  { from: 8, top: '#5DB4E6', bottom: '#CDEBF7', houses: '#5E8AA3', light: '#FFE066', hasStars: false, hasLamps: false },
  { from: 17, top: '#5A3F7D', bottom: '#F58A5B', houses: '#33264A', light: '#FFB05C', hasStars: false, hasLamps: true },
  { from: 20, top: '#0E2038', bottom: '#254A6B', houses: '#0A1829', light: '#FFE9A8', hasStars: true, hasLamps: true },
];

// Everybody sees the rain at the same time, because it only depends on the clock.
const MINUTES_BETWEEN_RAIN = 12;
const MINUTES_OF_RAIN = 3;
const RAIN_STREAKS = 26;

// These points are measured from the top left corner of a window.
const STARS = [[60, 48], [112, 84], [78, 116], [180, 124], [164, 38], [236, 60]];
const SKYLINE = [
  [16, 200], [16, 164], [52, 164], [52, 146], [74, 146], [74, 164], [116, 164],
  [116, 138], [138, 122], [160, 138], [160, 170], [202, 170], [202, 150],
  [240, 150], [240, 174], [288, 174], [288, 200],
];

export function skyAt(date) {
  return SKIES.findLast(sky => date.getHours() >= sky.from);
}

function isRaining(date) {
  const minutes = Math.floor(date.getTime() / 60000);
  return minutes % MINUTES_BETWEEN_RAIN < MINUTES_OF_RAIN;
}

function drawWindow(context, { x, lightX }, sky) {
  const glassLeft = x + FRAME;
  const glassTop = TOP + FRAME;
  const colours = context.createLinearGradient(0, glassTop, 0, 312);
  colours.addColorStop(0, sky.top);
  colours.addColorStop(1, sky.bottom);
  drawBox(context, { x, y: TOP, width: WIDTH, height: HEIGHT, radius: 10, fill: WINDOW_FRAME });
  drawBox(context, { x: glassLeft, y: glassTop, width: WIDTH - 2 * FRAME, height: HEIGHT - 2 * FRAME, fill: colours });

  fillCircle(context, x + lightX, 182, 26, sky.light);
  if (sky.hasStars) {
    for (const [starX, starY] of STARS) fillCircle(context, x + starX, TOP + starY, 2, '#FFFFFFCC');
  }
  fillShape(context, SKYLINE, x, TOP, sky.houses);
  if (sky.hasLamps) {
    context.fillStyle = YELLOW;
    for (const lampX of [124, 144, 214]) context.fillRect(x + lampX, 274, 9, 11);
  }

  // The bar down the middle, then a pale shine across the glass
  context.fillStyle = WINDOW_FRAME;
  context.fillRect(x + (WIDTH - BAR_WIDTH) / 2, glassTop, BAR_WIDTH, HEIGHT - 2 * FRAME);
  fillShape(context, [[0, 0], [94, 0], [0, 122]], glassLeft, glassTop, '#FFFFFF10');
}

// Part of the background, which is drawn only once for each sky.
export function drawWindows(context, sky) {
  for (const kitchenWindow of WINDOWS) drawWindow(context, kitchenWindow, sky);
}

// Call this in each frame. left and right are the parts of the kitchen that you can see.
export function drawRain(context, date, { left, right }) {
  if (!isRaining(date)) return;
  const seconds = date.getTime() / 1000;
  const paneWidth = (WIDTH - BAR_WIDTH) / 2 - FRAME;
  const paneHeight = HEIGHT - 2 * FRAME;
  for (const { x } of WINDOWS) {
    if (x > right || x + WIDTH < left) continue;
    context.save();
    context.beginPath();
    context.rect(x + FRAME, TOP + FRAME, paneWidth, paneHeight);
    context.rect(x + (WIDTH + BAR_WIDTH) / 2, TOP + FRAME, paneWidth, paneHeight);
    context.clip();
    context.fillStyle = 'rgba(70,90,110,0.35)';   // a grey sky
    context.fillRect(x, TOP, WIDTH, HEIGHT);
    context.strokeStyle = 'rgba(215,235,250,0.6)';
    context.lineWidth = 2;
    context.beginPath();
    for (let i = 0; i < RAIN_STREAKS; i++) {
      const fallen = (seconds * (2 + i % 3 * 0.4) + i * 0.37) % 1;
      const startX = x + (i * 53) % WIDTH + 20;
      const y = TOP + fallen * (HEIGHT + 30) - 20;
      context.moveTo(startX - fallen * 24, y);
      context.lineTo(startX - fallen * 24 - 4, y + 18);
    }
    context.stroke();
    context.restore();
  }
}
