// Draws shots, splashes and clouds of steam.
//
// The server sends only positions. We compare each frame with the one before to see
// what has just happened, and then make small particles. They never change the game.
import { SodaBlasts, drawPlacedCan } from './soda.js';
import { Lamps } from './lamps.js';
import { ShotStarts } from './shot-starts.js';
import { TimeTravel } from './time-travel.js';
import { nearestDoor } from './microwave.js';
import { JARS } from './jars.js';
import { WIDTH, HEIGHT } from './movement.js';
import { colourOf, OUTLINE } from './kettle.js';
import { Blasts } from './blasts.js';
import { LidBlocks } from './lid-blocks.js';
import { ITEM_LOOKS, drawToast, drawSoap, drawTack, drawGrape, drawBubble } from './items.js';
import { drawIceCube } from './ice.js';
import { drawEgg } from './egg.js';
import { playPickUp, playBlock, playFreeze, playSlip, playTrap, playPop, playBurst, playShatter, playMicrowave, playSodaBurst, playSplat } from './sound.js';

const FULL_CIRCLE = Math.PI * 2;
const MOST_PARTICLES = 200;   // keeps old phones fast
const STEAM = '#FFFFFF';
const STEAM_RISE = -90;       // steam speeds up towards the ceiling
const DROP_FALL = 900;

const SHAKE_SECONDS = 0.25;
const SHAKE_DISTANCE = 9;
const VIBRATION = 60;         // milliseconds. Only some phones can do this.
const TEXT_SECONDS = 1.2;
const PICK_UP_DISTANCE = 120;
const LARGEST_MOVE = 100;     // in one frame. More than this is a jump to a new starting place.

// A shot is a short stream of boiling water. All these are in world units, before the scales below.
const STREAM_FRONT = 13;
const STREAM_LENGTH = 78;
const STREAM_STEPS = 14;
const STREAM_THICKNESS = 9.5;
const ROUND_FRONT = 0.14;    // the part of the length that is round
const LOOSE_DROPS = 5;
const WISPS = 4;
const PEA_GREEN = '#7FD06B';
const GRAPE_VIOLET = '#8E4FC4';
const ICE_BLUE = '#BDEBFF';
const SOAP_PINK = '#FFD3E4';
const HURT_RED = '#FF6A4D';
const STRONG_HIT = 4;        // heat, which is two normal hits
const EGG_YELLOW = '#FFC21F';
const MICROWAVE_LIGHT = '#8FF0E0';
const BUBBLE_BLUE = '#BFF0FF';
const TACK_RED = '#E2353A';

// How each weapon stretches the stream: [length, height]. The sizes fit those in Weapon.java.
const SHOT_SCALES = {
  DROP: [1, 1],
  TRIPLE: [0.9, 0.9],
  HEAVY: [2.1, 2.1],
  BOUNCY: [1.1, 1.1],
  JET: [2.4, 0.6],
};

// The outline of the stream: a round front, and a tail that waves and gets thinner.
// The place of the shot moves the wave, so it needs no clock.
// part goes from 0 at the front to 1 at the end of the tail.
function traceStream(context, x, thickness, length) {
  const xAt = part => STREAM_FRONT - part * length;
  const middleAt = part => Math.sin(x * 0.045 + part * 6) * part * 4;
  const halfAt = part => thickness * Math.sqrt(Math.min(1, part / ROUND_FRONT)) * (1 - part);
  context.beginPath();
  for (let step = 0; step <= STREAM_STEPS; step++) {
    const part = (step / STREAM_STEPS) ** 1.6;   // more points at the front, where it bends most
    context.lineTo(xAt(part), middleAt(part) - halfAt(part));
  }
  for (let step = STREAM_STEPS; step >= 0; step--) {
    const part = (step / STREAM_STEPS) ** 1.6;
    context.lineTo(xAt(part), middleAt(part) + halfAt(part));
  }
  context.closePath();
}

function drawStream(context, x, colour) {
  // Light steam, so that it looks hot
  for (let i = 1; i <= WISPS; i++) {
    context.fillStyle = `rgba(255,255,255,${0.24 - i * 0.045})`;
    context.beginPath();
    context.arc(-14 - i * 14, -4 - i * 2 + Math.sin(x * 0.03 + i) * 4, 5 + i * 1.6, 0, FULL_CIRCLE);
    context.fill();
  }

  context.lineJoin = 'round';
  traceStream(context, x, STREAM_THICKNESS, STREAM_LENGTH);
  context.strokeStyle = 'rgba(20,30,35,0.35)';   // a soft edge, so that it is clear on every wall
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = colour;
  context.fill();
  context.save();
  context.translate(-3, 0);
  traceStream(context, x, STREAM_THICKNESS * 0.45, STREAM_LENGTH * 0.55);
  context.fillStyle = 'rgba(255,255,255,0.85)';   // the hottest part
  context.fill();
  context.restore();

  // Droplets that break off and stay behind
  context.fillStyle = colour;
  for (let i = 0; i < LOOSE_DROPS; i++) {
    const part = (x * 0.006 + i / LOOSE_DROPS) % 1;   // 0 near the front, 1 far behind
    const side = i % 2 === 0 ? 1 : -1;
    context.beginPath();
    context.arc(-8 - part * 66, side * (6 + part * 9), 3.2 * (1 - part * 0.6), 0, FULL_CIRCLE);
    context.fill();
  }
}

// Water in the colour of the kettle that fired it. Some weapons fire something else.
export function drawShot(context, shot) {
  context.save();
  context.translate(shot.x, shot.y);
  if (shot.weapon === 'TOAST') {
    context.rotate(shot.x * 0.03);   // it turns while it flies
    drawToast(context, 1.1);
    context.restore();
    return;
  }
  if (shot.weapon === 'FREEZE') {
    context.rotate(shot.x * 0.02);
    drawIceCube(context, 13);
    context.restore();
    return;
  }
  if (shot.weapon === 'BUBBLE') {
    drawBubble(context, 0, 0, 20 + Math.sin(shot.x * 0.05) * 2);
    context.restore();
    return;
  }
  if (shot.weapon === 'EGG') {
    context.rotate(shot.x * 0.035);
    drawEgg(context, 1);
    context.restore();
    return;
  }
  if (shot.weapon === 'SODA') {
    drawPlacedCan(context, shot, performance.now() / 1000);
    context.restore();
    return;
  }
  if (shot.weapon === 'SOAP') {
    drawSoap(context, 1.1);
    context.restore();
    return;
  }
  if (shot.weapon === 'TACKS') {
    context.scale(shot.direction, 1);
    drawFlyingTack(context);
    context.restore();
    return;
  }
  if (shot.weapon === 'GRAPES') {
    context.scale(shot.direction, 1);
    drawFlyingGrape(context);
    context.restore();
    return;
  }
  if (shot.weapon === 'PEAS') {
    context.scale(shot.direction, 1);
    drawPea(context);
    context.restore();
    return;
  }
  const [length, height] = SHOT_SCALES[shot.weapon];
  context.scale(shot.direction * length, height);   // less than 0 turns the picture round
  drawStream(context, shot.x, colourOf(shot.ownerId));
  context.restore();
}

function drawFlyingTack(context) {
  context.fillStyle = 'rgba(255,255,255,0.45)';   // thin lines show how fast it is
  for (const y of [-6, 0, 6]) context.fillRect(-58, y - 1, y === 0 ? 40 : 26, 2);
  drawTack(context, 1.15);
}

function drawFlyingGrape(context) {
  context.fillStyle = 'rgba(142,79,196,0.35)';   // a short violet streak
  context.beginPath();
  context.ellipse(-14, 0, 14, 5, 0, 0, FULL_CIRCLE);
  context.fill();
  drawGrape(context, 0, 0, 9);
}

function drawPea(context) {
  context.fillStyle = 'rgba(127,208,107,0.35)';   // a short green streak shows how fast it is
  context.beginPath();
  context.ellipse(-16, 0, 16, 5, 0, 0, FULL_CIRCLE);
  context.fill();
  context.fillStyle = PEA_GREEN;
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, 9, 0, FULL_CIRCLE);
  context.fill();
  context.stroke();
  context.fillStyle = '#E6FFD9';
  context.beginPath();
  context.arc(3, -3, 2.5, 0, FULL_CIRCLE);
  context.fill();
}

function splashColour(shot) {
  if (shot.weapon === 'PEAS') return PEA_GREEN;
  if (shot.weapon === 'GRAPES') return GRAPE_VIOLET;
  if (shot.weapon === 'FREEZE') return ICE_BLUE;
  if (shot.weapon === 'SOAP') return SOAP_PINK;
  if (shot.weapon === 'EGG') return EGG_YELLOW;
  if (shot.weapon === 'BUBBLE') return BUBBLE_BLUE;
  if (shot.weapon === 'TACKS') return TACK_RED;
  return colourOf(shot.ownerId);
}

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}

export class Effects {
  constructor({ canShake, isSilent = false }) {
    this.isSilent = isSilent;
    this.canShake = canShake;   // false for people who asked their device for less motion
    this.lidBlocks = new LidBlocks();
    this.lamps = new Lamps();
    this.shotStarts = new ShotStarts();
    this.sodaBlasts = new SodaBlasts();
    this.timeTravel = new TimeTravel(() => this.canShake());
    this.blasts = new Blasts(blast => this.addBurst(blast));
    this.clear();
  }

  clear() {
    this.particles = [];
    this.texts = [];
    this.blasts.clear();
    this.lidBlocks.clear();
    this.lamps.clear();
    this.shotStarts.clear();
    this.sodaBlasts.clear();
    this.burstCanIds = new Set();
    this.timeTravel.clear();
    this.shakeLeft = 0;     // seconds
    this.lastShots = [];
    this.lastItems = [];
    this.lastBrokenJars = null;   // null until we know which ones were already broken
    this.lastPlayers = new Map();   // the key is the player id
  }

  // Call this once for each frame. myId is null on the start screen.
  update(players, { shots, items, brokenJars = [] }, seconds, myId) {
    this.shotStarts.update(shots, players);
    this.findShotsThatEnded(shots);
    this.findBurstCans(shots);
    for (const player of players) this.findHits(player, myId);
    this.findTakenItems(items, players);
    this.findBrokenJars(brokenJars);
    this.lastShots = shots;
    this.lastItems = items;
    this.lastPlayers = new Map(players.map(player => [player.id, player]));
    this.blasts.update(seconds);
    this.lidBlocks.update(seconds);
    this.lamps.update(seconds);
    this.sodaBlasts.update(seconds);
    this.timeTravel.update(seconds);
    this.moveParticles(seconds);
    this.moveTexts(seconds);
    this.shakeLeft = Math.max(0, this.shakeLeft - seconds);
  }

  drawShots(context, shots) {
    for (const shot of shots) {
      if (this.burstCanIds.has(shot.id)) continue;
      this.shotStarts.draw(context, shot, placed => drawShot(context, placed));
    }
  }

  // How far to move the picture in this frame, in world units.
  shake() {
    const strength = this.shakeLeft / SHAKE_SECONDS * SHAKE_DISTANCE;
    return { x: randomBetween(-strength, strength), y: randomBetween(-strength, strength) };
  }

  lidPushOf(playerId) {
    return this.lidBlocks.pushOf(playerId);
  }

  drawTexts(context) {
    context.textAlign = 'center';
    context.font = '900 22px system-ui, sans-serif';
    context.lineWidth = 5;
    context.strokeStyle = OUTLINE;
    for (const { text, colour, x, y, age } of this.texts) {
      context.globalAlpha = 1 - age / TEXT_SECONDS;
      context.strokeText(text, x, y);
      context.fillStyle = colour;
      context.fillText(text, x, y);
    }
    context.globalAlpha = 1;
  }

  drawParticles(context) {
    this.sodaBlasts.draw(context);
    this.blasts.draw(context);
    this.lidBlocks.draw(context);
    for (const particle of this.particles) {
      const partLeft = 1 - particle.age / particle.life;
      context.globalAlpha = particle.strength * partLeft;
      context.fillStyle = particle.colour;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius + particle.growth * particle.age, 0, FULL_CIRCLE);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  // ---- what has just happened

  findShotsThatEnded(shots) {
    const flyingIds = new Set(shots.map(shot => shot.id));
    for (const shot of this.lastShots) {
      if (!flyingIds.has(shot.id) && shot.weapon !== 'SODA') this.addSplash(shot);
    }
  }

  // The server sets hitId when a can bursts. A can that only got too old just disappears.
  findBurstCans(shots) {
    for (const shot of shots) {
      if (shot.weapon !== 'SODA' || shot.hitId === 0 || shot.hitId === undefined || this.burstCanIds.has(shot.id)) continue;
      this.burstCanIds.add(shot.id);
      this.addSodaBlast(shot.x, shot.y);
    }
  }

  addSodaBlast(x, y) {
    this.sodaBlasts.add(x, y);
    this.addText('FIZZ!', '#FFF3DC', x, y - 60);
    this.addSteam(x, y, 10, 160);
    if (this.canShake()) {
      this.shakeLeft = SHAKE_SECONDS;
      this.lamps.push(x);
    }
    if (!this.isSilent) playSodaBurst();
  }

  // An item is also gone when a new round starts, so check that a kettle was there.
  findTakenItems(items, players) {
    const ids = new Set(items.map(item => item.id));
    for (const item of this.lastItems) {
      const isNear = player => Math.hypot(player.x + WIDTH / 2 - item.x, player.y + HEIGHT / 2 - item.y) < PICK_UP_DISTANCE;
      if (ids.has(item.id) || !players.some(isNear)) continue;
      const { text, colour } = ITEM_LOOKS[item.kind];
      this.addText(text, colour, item.x, item.y - 30);
      playPickUp();
    }
  }

  findBrokenJars(brokenJars) {
    const before = this.lastBrokenJars ?? brokenJars;
    for (const i of brokenJars) {
      if (!before.includes(i)) this.addBrokenJar(JARS[i]);
    }
    this.lastBrokenJars = brokenJars;
  }

  addBrokenJar({ x, y, colour }) {
    this.addDrops(x + 22, y - 36, 16, 330, colour);
    this.addDrops(x + 22, y - 36, 18, 420, '#E4F6F3');   // glass
    playShatter();
  }

  findHits(player, myId) {
    const before = this.lastPlayers.get(player.id);
    if (!before) return;
    const x = player.x + WIDTH / 2;
    const y = player.y + HEIGHT / 2;
    const hasMovedNormally = Math.abs(player.x - before.x) < LARGEST_MOVE;
    if (player.lid < before.lid && !player.knockedOut && hasMovedNormally) this.addBlock(player, x + player.facing * 48, y);

    if (player.microwaveWait > 0 && before.microwaveWait === 0) this.addMicrowaveTrip(before, player, player.id === myId);
    if (player.frozen > 0 && before.frozen === 0) this.addFreeze(x, y);
    if (player.blind > before.blind) this.addSplat(x, y);
    if (player.blind > 0 && player.reload > before.reload) this.addText('MISFIRE!', EGG_YELLOW, x, y - 74);
    if (player.flipped > 0 && before.flipped === 0) this.addSlip(x, y);
    if (player.bubble > 0 && before.bubble === 0) this.addTrap(x, y);
    if (player.bubble === 0 && before.bubble > 0) this.addPop(before);

    const boiledOver = player.knockedOut && !before.knockedOut;
    if (!boiledOver && player.heat <= before.heat) return;

    if (boiledOver) {
      this.addBoilOver(before);
    } else {
      this.addFlash(x, y);
      this.addSteam(x, y, 6, 90);
      const isStrong = player.heat - before.heat >= STRONG_HIT;
      this.addText(isStrong ? 'OUCH!' : 'HIT!', HURT_RED, x, y - 74);
    }
    if (boiledOver && player.knockedOutBy === myId && player.id !== myId) this.addText('+1', colourOf(myId), x, y - 60);
    if (player.id === myId) this.feelHit();
  }

  addBlock(player, x, y) {
    this.addText('CLANG!', '#FFC93C', x, y - 50);
    this.lidBlocks.add(player.id, x, y, player.facing);
    playBlock();
  }

  addMicrowaveTrip(from, to, isMe) {
    this.timeTravel.add(from, to, isMe);
    const entrance = nearestDoor(from.x + WIDTH / 2);
    const exit = nearestDoor(to.x + WIDTH / 2);
    for (const { x, y } of [entrance, exit]) this.addDrops(x, y, 16, 320, MICROWAVE_LIGHT);
    this.addText('DING!', MICROWAVE_LIGHT, exit.x, exit.y - 70);
    playMicrowave();
  }

  addSplat(x, y) {
    this.addText('SPLAT!', EGG_YELLOW, x, y - 50);
    this.addDrops(x, y - 6, 12, 280, EGG_YELLOW);
    this.addDrops(x, y - 6, 14, 340, '#FFFDF5');
    playSplat();
  }

  addFreeze(x, y) {
    this.addText('Frozen!', ICE_BLUE, x, y - 50);
    this.addDrops(x, y, 12, 260, ICE_BLUE);
    playFreeze();
  }

  addTrap(x, y) {
    this.addText('Trapped!', BUBBLE_BLUE, x, y - 60);
    playTrap();
  }

  // kettle is the player just before the bubble burst
  addPop(kettle) {
    this.addDrops(kettle.x + WIDTH / 2, kettle.y + HEIGHT / 2, 18, 380, BUBBLE_BLUE);
    playPop();
  }

  addSlip(x, y) {
    this.addText('Whoops!', SOAP_PINK, x, y - 50);
    this.addDrops(x, y + HEIGHT / 2, 14, 240, SOAP_PINK);   // foam
    playSlip();
  }

  feelHit() {
    if (this.canShake()) this.shakeLeft = SHAKE_SECONDS;
    navigator.vibrate?.(VIBRATION);
  }

  // ---- making particles and texts

  addText(text, colour, x, y) {
    this.texts.push({ text, colour, x, y, age: 0 });
  }

  moveTexts(seconds) {
    for (const text of this.texts) {
      text.age += seconds;
      text.y -= 50 * seconds;
    }
    this.texts = this.texts.filter(text => text.age < TEXT_SECONDS);
  }

  // A short white flash over a kettle that has been hit
  addFlash(x, y) {
    this.particles.push({
      x, y, vx: 0, vy: 0, pull: 0, age: 0, colour: STEAM, strength: 0.9, radius: 34, growth: 60, life: 0.15,
    });
  }

  addSplash(shot) {
    this.addDrops(shot.x, shot.y, 7, 220, splashColour(shot));
    this.addSteam(shot.x, shot.y, 4, 60);
  }

  // kettle is the player just before it boiled over
  addBoilOver(kettle) {
    const x = kettle.x + WIDTH / 2;
    const y = kettle.y + HEIGHT / 2;
    if (this.canShake()) this.blasts.add(kettle, x, y);   // the steam comes after the kettle has swollen
    else this.addBurst({ x, y, colour: colourOf(kettle.id), isIce: kettle.frozen > 0 });
  }

  addBurst({ x, y, colour, isIce }) {
    if (this.canShake()) this.lamps.push(x);
    if (isIce) {
      this.addSteam(x, y, 8, 160);   // cold mist
      this.addDrops(x, y, 34, 520, ICE_BLUE);
      this.addDrops(x, y, 14, 380, '#FFFFFF');
      if (!this.isSilent) playShatter();
      return;
    }
    this.addSteam(x, y, 34, 260);
    this.addDrops(x, y, 24, 560, colour);
    this.addDrops(x, y, 8, 420, '#FFC93C');
    if (!this.isSilent) playBurst();
  }

  addSteam(x, y, count, speed) {
    for (let i = 0; i < count; i++) {
      this.addParticle(x, y, speed, {
        colour: STEAM, strength: 0.4, pull: STEAM_RISE,
        radius: randomBetween(6, 14), growth: 16, life: randomBetween(0.5, 1.3),
      });
    }
  }

  addDrops(x, y, count, speed, colour) {
    for (let i = 0; i < count; i++) {
      this.addParticle(x, y, speed, {
        colour, strength: 1, pull: DROP_FALL,
        radius: randomBetween(2.5, 5), growth: 0, life: randomBetween(0.3, 0.6),
      });
    }
  }

  // Starts a particle near a place, in a random direction. If all of them started at one point,
  // they would first look like a solid white ball.
  // pull is how fast its speed changes, down or up.
  addParticle(x, y, speed, look) {
    if (this.particles.length >= MOST_PARTICLES) return;
    const angle = randomBetween(0, FULL_CIRCLE);
    const ownSpeed = randomBetween(0.2, 1) * speed;
    this.particles.push({
      x: x + Math.cos(angle) * randomBetween(2, 14),
      y: y + Math.sin(angle) * randomBetween(2, 14),
      age: 0, ...look,
      vx: Math.cos(angle) * ownSpeed,
      vy: Math.sin(angle) * ownSpeed,
    });
  }

  moveParticles(seconds) {
    for (const particle of this.particles) {
      particle.age += seconds;
      particle.vy += particle.pull * seconds;
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
    }
    this.particles = this.particles.filter(particle => particle.age < particle.life);
  }
}
