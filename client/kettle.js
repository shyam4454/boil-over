// Draws one kettle: its body, steam, name and heat.
import { drawFryingPan } from './pan.js';
import { drawIceBlock } from './ice.js';
import { drawEggOnFace, drawConfusion } from './egg.js';
import { ITEM_LOOKS, drawBubble } from './items.js';
import { WIDTH, HEIGHT, SPEED, RELOAD_STEPS, FLY } from './movement.js';

const FULL_CIRCLE = Math.PI * 2;
const HITS_TO_BOIL_OVER = 3;   // the same as in Fight.java
const HEAT_PER_HIT = 2;

const HEAT_TO_BOIL_OVER = HITS_TO_BOIL_OVER * HEAT_PER_HIT;

const COLOURS = ['#FFC93C', '#FF6A3D', '#6CB8E8', '#F4EBD2', '#A8E06B', '#D9A0E8', '#4FD1B5', '#FF9EC4'];
export const OUTLINE = '#221C18';
const HOT = '#FF5A3D';
const PICTURE_SCALE = 0.56;   // the picture below is larger than a kettle in the world
const PAN_SCALE = 0.95;
const MAX_TILT = 0.2;         // radians, at top speed

const PUFF_COUNT = 12;
const PUFF_SECONDS = 0.55;    // how long one puff lives
const PUFF_PICTURE_SIZE = 64;

const FLIP_TICKS = 75;        // the same as in Fight.java
const BUBBLE_RADIUS = 46;
const BUBBLE_WARNING = 40;    // ticks. Then the bubble shakes, because it will soon burst.
const TURNING_PART = 0.25;    // of the flip, at its start and at its end. In between it lies on its lid.

const BODY = new Path2D('M22 102C14 68 28 44 60 44C92 44 106 68 98 102Z');
const SPOUT = new Path2D('M88 68L116 44L126 53L99 90Z');
const HANDLE = new Path2D('M34 46C32 6 88 6 86 46');
// More of these show with each hit. The last number is the heat that it needs.
const CRACKS = [
  { line: new Path2D('M32 60L42 68L36 78L46 86'), heat: 2 },
  { line: new Path2D('M74 98L68 88L78 82'), heat: 3 },
  { line: new Path2D('M46 47L52 56L44 62'), heat: 4 },
  { line: new Path2D('M30 96L40 92L46 99'), heat: 5 },
];
const LID = new Path2D('M38 47C44 40 76 40 82 47Z');

export function colourOf(playerId) {
  return COLOURS[playerId % COLOURS.length];
}

function fillCircle(context, x, y, radius) {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
}

// One soft puff, drawn once and then copied. Copying is much faster than a new gradient for every puff.
function makePuffPicture() {
  const canvas = document.createElement('canvas');
  canvas.width = PUFF_PICTURE_SIZE;
  canvas.height = PUFF_PICTURE_SIZE;
  const context = canvas.getContext('2d');
  const middle = PUFF_PICTURE_SIZE / 2;
  const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.45, 'rgba(240,248,250,0.6)');
  gradient.addColorStop(1, 'rgba(225,240,245,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, PUFF_PICTURE_SIZE, PUFF_PICTURE_SIZE);
  return canvas;
}
const puffPicture = makePuffPicture();

// The hot part of the jet, close to the kettle. Its length flickers.
function drawJet(context, seconds, bend) {
  for (const [width, length, colour] of [[11, 40, 'rgba(255,255,255,0.45)'], [6, 26, 'rgba(255,255,255,0.95)']]) {
    const end = length * (0.9 + 0.12 * Math.sin(seconds * 47));
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(-width, 0);
    context.quadraticCurveTo(-width * 0.7, end * 0.6, bend * 0.25, end);
    context.quadraticCurveTo(width * 0.7, end * 0.6, width, 0);
    context.fill();
  }
}

// Puffs stream down, spread out and fade. They stay behind when the kettle moves sideways.
function drawJetpackSteam(context, player) {
  const seconds = performance.now() / 1000;
  const bend = -player.vx * PUFF_SECONDS * 0.5;
  const strength = context.globalAlpha;
  for (let i = 0; i < PUFF_COUNT; i++) {
    const age = (seconds / PUFF_SECONDS + i / PUFF_COUNT) % 1;   // 0 at the kettle, 1 when it is gone
    const sway = Math.sin(i * 2.4 + player.id) * (3 + age * 16);
    const radius = 8 + age * 17;
    context.globalAlpha = strength * (1 - age) ** 1.3;
    context.drawImage(puffPicture, sway + bend * age * age - radius, 6 + age * 78 - radius, radius * 2, radius * 2);
  }
  context.globalAlpha = strength;
  drawJet(context, seconds, bend);
}

// Shows which weapon this kettle has found, in the colour of the item.
function drawWeaponGlow(context, weapon) {
  context.globalAlpha *= 0.4;
  context.fillStyle = ITEM_LOOKS[weapon].colour;
  fillCircle(context, 0, -HEIGHT / 2, 44);
  context.globalAlpha /= 0.4;
}

// The angle of a kettle that has slipped: a quick turn onto its lid, a short rest, and a turn back.
function flipAngle(flipped) {
  const done = 1 - flipped / FLIP_TICKS;   // 0 at the slip, 1 when it stands again
  const turnDown = Math.min(1, done / TURNING_PART);
  const turnUp = Math.max(0, (done - 1 + TURNING_PART) / TURNING_PART);
  return (turnDown + turnUp) * Math.PI;
}

function drawBubbleAround(context, player) {
  const isEnding = player.bubble < BUBBLE_WARNING;
  const shake = isEnding ? Math.sin(player.bubble * 1.3) * 3 : 0;
  drawBubble(context, player.x + WIDTH / 2 + shake, player.y + HEIGHT / 2 - 4, BUBBLE_RADIUS + Math.sin(player.bubble * 0.15) * 2);
}

// Three stars go round above a kettle that lies on its lid.
function drawDizzyStars(context, player) {
  context.save();
  context.translate(player.x + WIDTH / 2, player.y + 4);   // below the name
  context.font = '900 18px system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillStyle = '#FFC93C';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const angle = player.flipped * 0.12 + i / 3 * FULL_CIRCLE;
    context.strokeText('★', Math.cos(angle) * 30, Math.sin(angle) * 8);
    context.fillText('★', Math.cos(angle) * 30, Math.sin(angle) * 8);
  }
  context.restore();
}

// The pan is always in front, because it protects only that side.
// swing is 1 when it has just hit a shot, and then goes down to 0.
function drawPan(context, facing, swing) {
  context.save();
  context.scale(facing, 1);   // from here on, the kettle looks to the right
  context.translate(20, -10);   // the end of the handle, in front of the body
  context.rotate(0.62 + swing * 0.55);   // it swings around that point
  context.translate(0, -44 * PAN_SCALE - swing * 8);
  context.scale(PAN_SCALE, PAN_SCALE);
  drawFryingPan(context, { width: 0.72, flash: swing });
  context.restore();
}

function drawName(context, name, colour) {
  context.fillStyle = colour;
  context.textAlign = 'center';
  context.font = '800 17px system-ui, sans-serif';
  // The dark edge keeps it readable in front of bright things
  context.lineJoin = 'round';
  context.lineWidth = 5;
  context.strokeStyle = OUTLINE;
  context.strokeText(name, 0, -66);
  context.fillText(name, 0, -66);
}

// One dot for each hit that a kettle can take. Red dots are hits, and half a dot is a pea.
function drawHeat(context, heat) {
  if (heat === 0) return;
  for (let i = 0; i < HITS_TO_BOIL_OVER; i++) {
    const x = (i - 1) * 14;
    const partHot = Math.max(0, Math.min(1, heat / HEAT_PER_HIT - i));
    context.fillStyle = 'rgba(255,247,227,0.4)';
    fillCircle(context, x, -90, 5);
    context.fillStyle = HOT;
    context.beginPath();
    context.arc(x, -90, 5, Math.PI / 2, Math.PI / 2 + partHot * FULL_CIRCLE);
    context.fill();
  }
}

// Steam leaves the spout as soon as you fire, before the server's shot arrives.
function drawMuzzleSteam(context, facing, reload) {
  const strength = reload / RELOAD_STEPS;   // 1 at the shot, then down to 0
  if (strength <= 0) return;
  const distance = 1 - strength;
  context.fillStyle = `rgba(255,255,255,${0.4 * strength})`;
  for (const side of [-1, 0, 1]) {
    const forward = 38 + distance * (side === 0 ? 26 : 16);
    fillCircle(context, facing * forward, -HEIGHT / 2 + side * distance * 14, 2 + distance * 6);
  }
}

// Red from below, like metal on a fire. hurt is 1 at the moment of a hit, then goes down to 0.
function drawDamage(context, heat, hurt) {
  const hotPart = Math.min(1, heat / HEAT_TO_BOIL_OVER);
  if (hotPart > 0) {
    const glow = context.createLinearGradient(0, 104, 0, 104 - 75 * hotPart);
    glow.addColorStop(0, `rgba(255,60,20,${0.45 + 0.5 * hotPart})`);
    glow.addColorStop(1, 'rgba(255,60,20,0)');
    context.fillStyle = glow;
    context.fill(BODY);
    context.strokeStyle = OUTLINE;
    context.lineWidth = 3.5;
    for (const crack of CRACKS) {
      if (heat >= crack.heat) context.stroke(crack.line);
    }
  }
  if (hurt > 0) {
    context.fillStyle = hurt > 0.6 ? 'rgba(255,255,255,0.95)' : `rgba(255,40,20,${hurt})`;   // white, then red
    for (const part of [SPOUT, BODY]) context.fill(part);
  }
}

// It closes its eyes for a moment, like this: > <
function drawHurtEyes(context) {
  context.strokeStyle = OUTLINE;
  context.lineWidth = 4.5;
  context.beginPath();
  for (const [x, side] of [[63, 1], [85, -1]]) {
    context.moveTo(x - side * 7, 64);
    context.lineTo(x + side * 6, 72);
    context.lineTo(x - side * 7, 80);
  }
  context.stroke();
}

// A hot kettle steams from its lid, more with each hit.
function drawHotSteam(context, heat, id) {
  const seconds = performance.now() / 1000;
  const strength = context.globalAlpha;
  const count = Math.min(6, heat);
  for (let i = 0; i < count; i++) {
    const age = (seconds * 0.9 + i / count) % 1;   // 0 at the lid, 1 when it is gone
    const radius = 6 + age * 11;
    const x = Math.sin(age * 5 + i * 2 + id) * 9;
    context.globalAlpha = strength * (1 - age) * 0.8;
    context.drawImage(puffPicture, x - radius, -HEIGHT - 2 - age * 40 - radius, radius * 2, radius * 2);
  }
  context.globalAlpha = strength;
}

function drawEye(context, x) {
  context.fillStyle = '#FFF';
  context.beginPath();
  context.ellipse(x, 72, 9.5, 12, 0, 0, FULL_CIRCLE);
  context.fill();
  context.fillStyle = OUTLINE;
  fillCircle(context, x + 3.5, 73, 5);
}

function drawLidPart(context) {
  context.fillStyle = OUTLINE;
  context.fill(LID);
  fillCircle(context, 60, 37, 7);   // the knob
}

// The lid alone, with its middle at (0, 0)
export function drawLid(context) {
  context.save();
  context.scale(PICTURE_SCALE * 1.8, PICTURE_SCALE * 1.8);   // larger, so that you notice it
  context.translate(-60, -42);
  drawLidPart(context);
  context.restore();
}

function drawBody(context, colour, heat, hurt) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 9;
  context.stroke(HANDLE);

  context.lineWidth = 4;
  context.fillStyle = colour;
  for (const part of [SPOUT, BODY]) {
    context.fill(part);
    context.stroke(part);
  }

  drawDamage(context, heat, hurt);
  drawLidPart(context);
  context.beginPath();
  context.roundRect(18, 98, 84, 12, 6);   // the base
  context.fill();

  if (hurt > 0) {
    drawHurtEyes(context);
    return;
  }
  drawEye(context, 63);
  drawEye(context, 85);
}

export function drawKettle(context, player, { name, nameColour, panSwing = 0, hurt = 0 }) {
  if (player.knockedOut) return;   // effects.js draws the cloud of steam
  const isHelpless = player.frozen > 0 || player.flipped > 0 || player.bubble > 0;
  const isFlying = (player.buttons & FLY) !== 0 && player.water > 0 && !isHelpless;

  context.save();
  if (player.safe) context.globalAlpha *= 0.5;   // see-through while it cannot be hit
  context.translate(player.x + WIDTH / 2, player.y + HEIGHT);   // (0, 0) is now between its feet
  if (player.weapon !== 'DROP') drawWeaponGlow(context, player.weapon);
  if (isFlying) drawJetpackSteam(context, player);
  context.save();
  if (player.bubble > 0) context.translate(0, -16);   // above the bubble, not on its edge
  drawName(context, name, nameColour);
  drawHeat(context, player.heat);
  context.restore();
  drawMuzzleSteam(context, player.facing, player.reload);
  if (player.heat > 0) drawHotSteam(context, player.heat, player.id);
  context.save();

  // Lean around the middle of the kettle, not around its feet
  context.translate(0, -HEIGHT / 2);
  context.rotate(player.vx / SPEED * MAX_TILT);
  if (player.flipped > 0) context.rotate(player.facing * flipAngle(player.flipped));
  if (hurt > 0) {   // it shakes and is pressed flat for a moment
    context.translate(Math.sin(hurt * 40) * 6 * hurt, 0);
    context.scale(1 + hurt * 0.25, 1 - hurt * 0.22);
  }
  context.translate(0, HEIGHT / 2);

  // A negative width turns the picture round. (60, 110) is the bottom centre of the picture.
  context.scale(player.facing * PICTURE_SCALE, PICTURE_SCALE);
  context.translate(-60, -110);
  drawBody(context, colourOf(player.id), player.heat, hurt);
  if (player.blind > 0) drawEggOnFace(context, player.blind);
  context.restore();
  // The last block uses up the pan, but its swing must still be seen
  if (player.pan > 0 || panSwing > 0) drawPan(context, player.facing, panSwing);
  context.restore();
  if (player.frozen > 0) {
    context.save();
    context.translate(player.x + WIDTH / 2, player.y + HEIGHT / 2 - 4);
    drawIceBlock(context);
    context.restore();
  }
  if (player.blind > 0) drawConfusion(context, player.x + WIDTH / 2, player.y - 2, player.blind);
  if (player.flipped > 0) drawDizzyStars(context, player);
  if (player.bubble > 0) drawBubbleAround(context, player);
}
