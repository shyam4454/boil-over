// Draws water pouring from a tap while a kettle fills up. It is only a picture:
// the movement rules decide how fast the water comes back.
import { GROUND, WIDTH, TAPS, FLY, isAtTap } from './movement.js';

const NOZZLE_X = 60;          // from the pipe
const NOZZLE_Y = GROUND - 92;
const LID = 6;                // the stream goes a little into the kettle
const WATER = '#7CC8F0';
const SHINE = '#D8F1FF';
const SPLASH_DROPS = 6;
const FALL_SPEED = 260;       // units a second, for the shine
const SHINE_GAP = 26;
const SECONDS_AFTER_FULL = 0.5;   // filling up is so quick that you would hardly see the water

const closingTimes = new Map();   // the key is the tap, the value is when its water stops

function isFilling(player) {
  const isFlying = (player.buttons & FLY) !== 0 && player.water > 0;
  return !player.knockedOut && !isFlying && player.water < 99.5;
}

function drawStream(context, x, bottom, seconds) {
  const wobble = Math.sin(seconds * 18) * 1.2;
  context.lineCap = 'round';
  context.strokeStyle = WATER;
  context.lineWidth = 10 + wobble;
  context.beginPath();
  context.moveTo(x, NOZZLE_Y);
  context.lineTo(x, bottom);
  context.stroke();

  // Short light lines that move down make the water look as if it falls
  context.strokeStyle = SHINE;
  context.lineWidth = 3;
  context.beginPath();
  for (let y = NOZZLE_Y + (seconds * FALL_SPEED) % SHINE_GAP; y < bottom - 8; y += SHINE_GAP) {
    context.moveTo(x - 1, y);
    context.lineTo(x - 1, y + 8);
  }
  context.stroke();
}

function drawSplash(context, x, y, seconds) {
  context.fillStyle = WATER;
  for (let i = 0; i < SPLASH_DROPS; i++) {
    const part = (seconds * 2.6 + i / SPLASH_DROPS) % 1;   // 0 when it leaves, 1 when it is gone
    const side = i % 2 === 0 ? 1 : -1;
    context.globalAlpha = 1 - part;
    context.beginPath();
    context.arc(x + side * part * (14 + i * 4), y - Math.sin(part * Math.PI) * 16, 3.5, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

export function drawTapWater(context, players, seconds) {
  for (const tap of TAPS) {
    const atTap = players.filter(player => isAtTap(player, tap));
    if (atTap.some(isFilling)) closingTimes.set(tap, seconds + SECONDS_AFTER_FULL);
    if (atTap.length === 0 || seconds > (closingTimes.get(tap) ?? 0)) continue;
    const x = tap + NOZZLE_X;
    const underNozzle = atTap.find(player => player.x < x && player.x + WIDTH > x && player.y + LID > NOZZLE_Y);
    const bottom = underNozzle ? underNozzle.y + LID : GROUND - 4;   // otherwise it falls into the sink
    drawStream(context, x, bottom, seconds);
    drawSplash(context, x, bottom, seconds);
  }
}
