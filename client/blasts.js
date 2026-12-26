// The explosion when a kettle boils over: it swells, bursts, and its lid flies away.
//
// The server has already taken the kettle out of the game, so this is only a picture.
import { drawKettle, drawLid, colourOf } from './kettle.js';

const SWELL_SECONDS = 0.18;    // before the burst
const RING_SECONDS = 0.45;     // the rings and the flash, after the burst
const LID_SECONDS = 1.3;
const LARGEST_SWELL = 0.45;    // the part that it grows
const RING_RADIUS = 170;
const STAR_POINTS = 11;
const LID_FALL = 1100;
const FULL_CIRCLE = Math.PI * 2;

// A star with long and short points, like an explosion in a comic
function drawStar(context, radius, colour) {
  context.fillStyle = colour;
  context.beginPath();
  for (let i = 0; i < STAR_POINTS * 2; i++) {
    const angle = i / (STAR_POINTS * 2) * FULL_CIRCLE;
    const length = i % 2 === 0 ? radius : radius * 0.6;
    context.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
  }
  context.closePath();
  context.fill();
}

function drawSwelling(context, blast) {
  const part = blast.age / SWELL_SECONDS;
  const size = 1 + part * LARGEST_SWELL;
  const wobble = Math.sin(blast.age * 90) * 5 * part;
  context.save();
  context.translate(blast.x + wobble, blast.y);
  context.scale(size, size);
  context.translate(-blast.x, -blast.y);
  drawKettle(context, blast.kettle, { name: '' });
  context.restore();
}

function drawBurst(context, blast, time) {
  const part = time / RING_SECONDS;
  if (part >= 1) return;
  const grown = 1 - (1 - part) ** 3;   // fast at first, then slower
  context.save();
  context.translate(blast.x, blast.y);
  context.globalAlpha = 1 - part;
  drawStar(context, 50 + grown * 60, '#FFC93C');
  drawStar(context, 30 + grown * 40, '#FFF7E3');
  for (const [size, colour] of [[1, '#FFFFFF'], [0.7, blast.colour]]) {
    context.strokeStyle = colour;
    context.lineWidth = 14 * (1 - part);
    context.beginPath();
    context.arc(0, 0, 20 + grown * RING_RADIUS * size, 0, FULL_CIRCLE);
    context.stroke();
  }
  context.restore();
}

function drawFlyingLid(context, blast, time) {
  context.save();
  context.globalAlpha = Math.min(1, (LID_SECONDS - time) * 3);   // fades out at the end
  context.translate(blast.x + blast.lidSpeedX * time, blast.y - 30 - 620 * time + LID_FALL * time * time / 2);
  context.rotate(time * 11);
  drawLid(context);
  context.restore();
}

export class Blasts {
  // onBurst(blast) runs at the moment of the burst, to add steam, drops and sound.
  constructor(onBurst) {
    this.onBurst = onBurst;
    this.clear();
  }

  clear() {
    this.list = [];
  }

  // kettle is the player as it was just before it boiled over.
  add(kettle, x, y) {
    this.list.push({
      kettle: { ...kettle, knockedOut: false, safe: false, frozen: 0, flipped: 0, pan: 0, weapon: 'DROP', buttons: 0 },
      x, y, colour: colourOf(kettle.id), lidSpeedX: (Math.random() - 0.5) * 300, age: 0, hasBurst: false,
    });
  }

  update(seconds) {
    for (const blast of this.list) {
      blast.age += seconds;
      if (blast.hasBurst || blast.age < SWELL_SECONDS) continue;
      blast.hasBurst = true;
      this.onBurst(blast);
    }
    this.list = this.list.filter(blast => blast.age < SWELL_SECONDS + LID_SECONDS);
  }

  draw(context) {
    for (const blast of this.list) {
      const time = blast.age - SWELL_SECONDS;
      if (time < 0) {
        drawSwelling(context, blast);
        continue;
      }
      drawBurst(context, blast, time);
      drawFlyingLid(context, blast, time);
    }
  }
}
