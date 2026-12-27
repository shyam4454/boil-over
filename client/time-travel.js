// The trip through the microwaves, drawn as time travel. The kettle spins into a portal on the door, with a clock
// that runs backwards, and comes out of the other door. These are only pictures: the kettle has already moved.
import { drawLine, fillCircle, FULL_CIRCLE, YELLOW } from './draw.js';
import { drawKettle } from './kettle.js';
import { nearestDoor } from './microwave.js';
import { WIDTH, HEIGHT } from './movement.js';

const TRIP_SECONDS = 0.9;
const LEAVE_SECONDS = 0.4;     // the kettle spins into the first portal
const ARRIVE_SECONDS = 0.3;    // it grows out of the second one
const SMALLEST_SIZE = 0.3;
const TUNNEL_SECONDS = 0.6;
const TUNNEL_STRENGTH = 0.7;
const TUNNEL_RINGS = 7;
const TUNNEL_NUMBERS = 12;     // the numbers of a clock

const PORTAL_RADIUS = 37;      // with its edge, it just fits in the glass of the door
const SPIRAL_ARMS = 5;
const SPIRAL_STEPS = 12;
const PORTAL_DARK = '#0B2B4A';
const PORTAL_LIGHT = '#8FF0E0';
const PORTAL_BLUE = '#6CB8E8';

function middleOf(player) {
  return { x: player.x + WIDTH / 2, y: player.y + HEIGHT / 2 };
}

function drawSpiral(context, radius, turn) {
  context.lineWidth = 4;
  context.lineCap = 'round';
  for (let arm = 0; arm < SPIRAL_ARMS; arm++) {
    context.strokeStyle = arm % 2 === 0 ? PORTAL_LIGHT : PORTAL_BLUE;
    context.beginPath();
    for (let step = 0; step <= SPIRAL_STEPS; step++) {
      const part = step / SPIRAL_STEPS;   // 0 in the middle, 1 at the edge
      const angle = turn + arm / SPIRAL_ARMS * FULL_CIRCLE + part * 2.6;
      context.lineTo(Math.cos(angle) * radius * part, Math.sin(angle) * radius * part);
    }
    context.stroke();
  }
}

function drawClock(context, radius, turn) {
  for (let hour = 0; hour < 12; hour++) {
    const angle = hour / 12 * FULL_CIRCLE;
    fillCircle(context, Math.cos(angle) * radius * 0.86, Math.sin(angle) * radius * 0.86, 2.5, '#FFF7E3');
  }
  const minuteHand = [Math.cos(turn) * radius * 0.7, Math.sin(turn) * radius * 0.7];
  const hourHand = [Math.cos(turn / 12) * radius * 0.45, Math.sin(turn / 12) * radius * 0.45];
  drawLine(context, [[0, 0], minuteHand], YELLOW, 4);
  drawLine(context, [[0, 0], hourHand], YELLOW, 6);
}

// direction is -1 when the clock runs backwards.
function drawPortal(context, { x, y }, age, direction) {
  const opening = Math.min(1, age / 0.12);
  const closing = Math.min(1, (TRIP_SECONDS - age) / 0.3);
  const radius = PORTAL_RADIUS * Math.min(opening, closing);
  if (radius < 1) return;
  context.save();
  context.translate(x, y);
  context.globalAlpha = 0.9 * closing;
  fillCircle(context, 0, 0, radius, PORTAL_DARK);
  drawSpiral(context, radius, direction * age * 9);
  drawClock(context, radius, direction * age * 24);
  context.lineWidth = 5;
  context.strokeStyle = PORTAL_LIGHT;
  context.beginPath();
  context.arc(0, 0, radius, 0, FULL_CIRCLE);
  context.stroke();
  context.restore();
}

function drawLeavingKettle(context, kettle, door, age) {
  const part = age / LEAVE_SECONDS;
  if (part >= 1) return;
  const { x, y } = middleOf(kettle);
  const size = 1 - part * part;
  context.save();
  context.translate(x + (door.x - x) * part, y + (door.y - y) * part);
  context.rotate(-part * part * FULL_CIRCLE * 1.5);
  context.scale(size, size);
  context.translate(-x, -y);
  drawKettle(context, kettle, { name: '' });
  context.restore();
}

export class TimeTravel {
  // canMove() is false for players who do not want moving pictures.
  constructor(canMove) {
    this.canMove = canMove;
    this.clear();
  }

  clear() {
    this.trips = [];
  }

  // from and to are the same player, just before and just after the jump.
  add(from, to, isMe) {
    this.trips = this.trips.filter(trip => trip.id !== to.id);   // one kettle can make only one trip at a time
    const kettle = { ...from, buttons: 0, weapon: 'DROP' };
    this.trips.push({ id: to.id, kettle, from: nearestDoor(from.x + WIDTH / 2), to: nearestDoor(to.x + WIDTH / 2), isMe, age: 0 });
  }

  update(seconds) {
    for (const trip of this.trips) trip.age += seconds;
    this.trips = this.trips.filter(trip => trip.age < TRIP_SECONDS);
  }

  // Where and how large to draw a kettle. One that has just arrived is small and still close to the door.
  placeOf(player) {
    const trip = this.trips.find(({ id }) => id === player.id);
    if (!trip || trip.age >= ARRIVE_SECONDS || !this.canMove()) return { x: player.x, y: player.y, size: 1 };
    const part = trip.age / ARRIVE_SECONDS;
    const middle = middleOf(player);
    return {
      x: player.x + (trip.to.x - middle.x) * (1 - part),
      y: player.y + (trip.to.y - middle.y) * (1 - part),
      size: SMALLEST_SIZE + (1 - SMALLEST_SIZE) * part,
    };
  }

  // Call this before the kettles are drawn, so that the portals are behind them.
  draw(context) {
    for (const { kettle, from, to, age } of this.trips) {
      const turning = this.canMove() ? age : TRIP_SECONDS / 2;
      drawPortal(context, from, turning, -1);
      drawPortal(context, to, turning, 1);
      if (this.canMove()) drawLeavingKettle(context, kettle, from, age);
    }
  }

  // A tunnel over the whole kitchen, only for the player who travels. It hides the jump of the camera.
  // view is the part of the world on the screen: { x, width, height }.
  drawTunnel(context, view) {
    const trip = this.trips.find(({ isMe }) => isMe);
    if (!trip || trip.age >= TUNNEL_SECONDS || !this.canMove()) return;
    const part = trip.age / TUNNEL_SECONDS;
    const longest = Math.hypot(view.width, view.height);
    context.save();
    context.globalAlpha = TUNNEL_STRENGTH * (1 - part);
    context.fillStyle = PORTAL_DARK;
    context.fillRect(view.x, 0, view.width, view.height);
    context.translate(trip.to.x, trip.to.y);
    for (let i = 0; i < TUNNEL_RINGS; i++) {
      const distance = (i / TUNNEL_RINGS + part * 1.5) % 1;   // 0 far away, 1 at your face
      context.lineWidth = 2 + distance * 12;
      context.strokeStyle = i % 2 === 0 ? PORTAL_LIGHT : PORTAL_BLUE;
      context.beginPath();
      context.arc(0, 0, distance * distance * longest, 0, FULL_CIRCLE);
      context.stroke();
    }
    context.fillStyle = YELLOW;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (let i = 0; i < TUNNEL_NUMBERS; i++) {
      const distance = (i * 0.37 + part * 1.2) % 1;
      const angle = i / TUNNEL_NUMBERS * FULL_CIRCLE - part * 2;
      const far = 40 + distance * distance * longest * 0.7;
      context.font = `900 ${Math.round(14 + distance * 50)}px system-ui, sans-serif`;
      context.fillText(TUNNEL_NUMBERS - i, Math.cos(angle) * far, Math.sin(angle) * far);
    }
    context.restore();
  }
}
