// The soda can that works like a mine, and the splash when it bursts.
//
// The server decides when it bursts and who is hit. This only shows it.
const OUTLINE = '#221C18';
const FULL_CIRCLE = Math.PI * 2;
const TRIGGER_DISTANCE = 75;   // the same as in Fight.java

const CAN = { left: -12, top: -21, width: 24, height: 36 };   // it stands on the shelf 15 below its middle
const BLINKS_PER_SECOND = 2;

const BLAST_SECONDS = 1.5;
const RING_SECONDS = 0.4;
const RING_RADIUS = 130;       // the same as BLAST_DISTANCE in Fight.java
const DROP_COUNT = 46;
const FOAM_COUNT = 16;
const FALL = 1300;
const SODA_BROWN = '#7A3B16';
const SODA_COLOURS = [SODA_BROWN, '#9A5527', '#C98345', '#FFF3DC'];
const STAIN_ARMS = 12;

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}

function traceCan(context) {
  context.beginPath();
  context.roundRect(CAN.left, CAN.top, CAN.width, CAN.height, 5);
}

// Its middle is at (0, 0). Also the picture on the item.
export function drawSodaCan(context, scale) {
  context.save();
  context.scale(scale, scale);
  traceCan(context);
  context.fillStyle = '#E2353A';
  context.fill();
  context.save();
  context.clip();
  context.fillStyle = '#FFFFFF';
  context.beginPath();   // a white wave across the front
  context.moveTo(-12, -6);
  context.quadraticCurveTo(-4, -14, 2, -4);
  context.quadraticCurveTo(7, 4, 12, -4);
  context.lineTo(12, 2);
  context.quadraticCurveTo(6, 10, 0, 2);
  context.quadraticCurveTo(-5, -6, -12, 1);
  context.fill();
  context.fillStyle = 'rgba(255,255,255,0.35)';
  context.fillRect(-9, -20, 3.5, 34);
  context.fillStyle = '#C9D6D8';   // the metal at both ends
  context.fillRect(-12, -21, 24, 5);
  context.fillRect(-12, 11, 24, 4);
  context.restore();
  traceCan(context);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.stroke();
  context.restore();
}

// The can that lies in the kitchen. It rolls first. When it is armed, it stands up and blinks.
export function drawPlacedCan(context, shot, seconds) {
  if (!shot.armed) {
    context.save();
    context.rotate(shot.x * 0.07);
    drawSodaCan(context, 1);
    context.restore();
    return;
  }
  const blink = (seconds * BLINKS_PER_SECOND) % 1;
  context.strokeStyle = `rgba(255,80,60,${0.5 * (1 - blink)})`;   // come this close and it bursts
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, TRIGGER_DISTANCE * blink, 0, FULL_CIRCLE);
  context.stroke();

  context.save();
  context.rotate(Math.sin(seconds * 40) * 0.05);   // full of pressure
  drawSodaCan(context, 1);
  context.restore();
  context.fillStyle = blink < 0.5 ? '#FF3B30' : '#5A1512';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, -26, 4.5, 0, FULL_CIRCLE);
  context.fill();
  context.stroke();
}

function makeDrops() {
  return Array.from({ length: DROP_COUNT }, (_, i) => {
    const angle = randomBetween(-Math.PI, 0) + randomBetween(-0.3, 0.3);   // mostly up
    const speed = randomBetween(200, 760);
    return {
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      radius: randomBetween(3, 9), colour: SODA_COLOURS[i % SODA_COLOURS.length],
    };
  });
}

function makeFoam() {
  return Array.from({ length: FOAM_COUNT }, (_, i) => {
    const angle = i / FOAM_COUNT * FULL_CIRCLE;
    const reach = randomBetween(25, 85);
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.8, radius: randomBetween(14, 30) };
  });
}

// The two halves of the can and its lid fly away.
function makePieces() {
  return [
    { top: -21, height: 17, vx: -260, vy: -560, spin: -13 },
    { top: -4, height: 19, vx: 240, vy: -420, spin: 11 },
  ];
}

function drawStain(context, blast) {
  const part = blast.age / BLAST_SECONDS;
  context.globalAlpha = 0.55 * (1 - part ** 3);
  context.fillStyle = SODA_BROWN;
  const grown = Math.min(1, blast.age / 0.12);
  context.beginPath();
  context.arc(0, 0, 42 * grown, 0, FULL_CIRCLE);
  for (const { angle, reach, radius } of blast.stain) {
    const x = Math.cos(angle) * reach * grown;
    const y = Math.sin(angle) * reach * grown;
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, FULL_CIRCLE);
    context.rect(x - 2, y, 4, radius + part * 46);   // it runs down the wall
  }
  context.fill();
  context.globalAlpha = 1;
}

function drawRing(context, age) {
  const part = age / RING_SECONDS;
  if (part >= 1) return;
  const grown = 1 - (1 - part) ** 3;   // fast at first, then slower
  context.globalAlpha = 1 - part;
  context.fillStyle = '#FFF3DC';
  context.beginPath();
  for (let i = 0; i < 24; i++) {
    const length = (i % 2 === 0 ? 100 : 52) * (0.4 + grown * 0.6);
    context.lineTo(Math.cos(i / 24 * FULL_CIRCLE) * length, Math.sin(i / 24 * FULL_CIRCLE) * length);
  }
  context.fill();
  context.strokeStyle = '#E2353A';
  context.lineWidth = 12 * (1 - part);
  context.beginPath();
  context.arc(0, 0, RING_RADIUS * grown, 0, FULL_CIRCLE);
  context.stroke();
  context.globalAlpha = 1;
}

function drawFoam(context, blast) {
  const part = blast.age / 0.8;
  if (part >= 1) return;
  const grown = 1 - (1 - part) ** 3;
  context.globalAlpha = 0.85 * (1 - part);
  context.fillStyle = '#FFF7E8';
  for (const { x, y, radius } of blast.foam) {
    context.beginPath();
    context.arc(x * grown, y * grown - part * 14, radius * (0.4 + grown * 0.6), 0, FULL_CIRCLE);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawDrops(context, blast) {
  const time = blast.age;
  context.globalAlpha = Math.min(1, (BLAST_SECONDS - time) * 2);
  for (const drop of blast.drops) {
    context.fillStyle = drop.colour;
    context.beginPath();
    context.arc(drop.vx * time, drop.vy * time + FALL * time * time / 2, drop.radius, 0, FULL_CIRCLE);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawPieces(context, blast) {
  const time = blast.age;
  for (const { top, height, vx, vy, spin } of blast.pieces) {
    context.save();
    context.globalAlpha = Math.min(1, (BLAST_SECONDS - time) * 3);
    context.translate(vx * time, vy * time + FALL * time * time / 2);
    context.rotate(spin * time);
    context.beginPath();
    context.rect(-16, top, 32, height);
    context.clip();
    drawSodaCan(context, 1.1);
    context.restore();
  }
}

export class SodaBlasts {
  constructor() {
    this.clear();
  }

  clear() {
    this.list = [];
  }

  add(x, y) {
    const stain = Array.from({ length: STAIN_ARMS }, (_, i) => (
      { angle: i / STAIN_ARMS * FULL_CIRCLE + randomBetween(-0.2, 0.2), reach: randomBetween(40, 95), radius: randomBetween(5, 14) }
    ));
    this.list.push({ x, y, age: 0, stain, drops: makeDrops(), foam: makeFoam(), pieces: makePieces() });
  }

  update(seconds) {
    for (const blast of this.list) blast.age += seconds;
    this.list = this.list.filter(blast => blast.age < BLAST_SECONDS);
  }

  draw(context) {
    for (const blast of this.list) {
      context.save();
      context.translate(blast.x, blast.y);
      drawStain(context, blast);
      drawFoam(context, blast);
      drawRing(context, blast.age);
      drawDrops(context, blast);
      drawPieces(context, blast);
      context.restore();
    }
  }
}
