// Draws shots, splashes and clouds of steam.
//
// The server sends only positions. We compare each frame with the one before to see
// what has just happened, and then make small particles. They never change the game.
import { WIDTH, HEIGHT } from './movement.js';
import { colourOf, OUTLINE } from './kettle.js';

const FULL_CIRCLE = Math.PI * 2;
const MOST_PARTICLES = 200;   // keeps old phones fast
const STEAM = '#FFFFFF';
const STEAM_RISE = -90;       // steam speeds up towards the ceiling
const DROP_FALL = 900;

const TRAIL_PUFFS = 6;
const DROP = new Path2D('M-20 0C-10 -3 -6 -12 4 -12A12 12 0 0 1 4 12C-6 12 -10 3 -20 0Z');   // round at the front
const DROP_SHINE = new Path2D('M-1 -6A8 8 0 0 1 10 -1A10 10 0 0 0 -1 -6Z');

// A drop of boiling water in the colour of the kettle that fired it, with steam curling behind it.
function drawShot(context, shot) {
  context.save();
  context.translate(shot.x, shot.y);
  context.scale(shot.direction, 1);   // -1 turns the picture round

  for (let i = TRAIL_PUFFS; i > 0; i--) {
    // The place of the shot moves the curl, so it needs no clock
    const curl = Math.sin(shot.x * 0.05 + i * 0.9) * i * 1.3;
    context.fillStyle = `rgba(255,255,255,${0.62 - i * 0.09})`;
    context.beginPath();
    context.arc(-10 - i * 11, curl, 10 - i * 0.9, 0, FULL_CIRCLE);
    context.fill();
  }

  context.fillStyle = colourOf(shot.ownerId);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.fill(DROP);
  context.stroke(DROP);
  context.strokeStyle = STEAM;
  context.lineJoin = 'round';
  context.stroke(DROP_SHINE);
  context.restore();
}

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}

export class Effects {
  constructor() {
    this.clear();
  }

  clear() {
    this.particles = [];
    this.lastShots = [];
    this.lastPlayers = new Map();   // the key is the player id
  }

  // Call this once for each frame.
  update(players, shots, seconds) {
    this.findShotsThatEnded(shots);
    for (const player of players) this.findHits(player);
    this.lastShots = shots;
    this.lastPlayers = new Map(players.map(player => [player.id, player]));
    this.moveParticles(seconds);
  }

  drawShots(context, shots) {
    for (const shot of shots) drawShot(context, shot);
  }

  drawParticles(context) {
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
      if (!flyingIds.has(shot.id)) this.addSplash(shot);
    }
  }

  findHits(player) {
    const before = this.lastPlayers.get(player.id);
    if (!before) return;
    const x = player.x + WIDTH / 2;
    const y = player.y + HEIGHT / 2;
    if (player.knockedOut && !before.knockedOut) this.addBoilOver(x, y, colourOf(player.id));
    else if (player.heat > before.heat) this.addSteam(x, y, 6, 90);
  }

  // ---- making particles

  addSplash(shot) {
    this.addDrops(shot.x, shot.y, 7, 220, colourOf(shot.ownerId));
    this.addSteam(shot.x, shot.y, 4, 60);
  }

  addBoilOver(x, y, colour) {
    this.addSteam(x, y, 26, 190);
    this.addDrops(x, y, 14, 420, colour);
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
