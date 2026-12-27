// The flying rules. Movement.java must do exactly the same calculations in the same order.
// Use only + - * / here. Functions such as Math.sin can give slightly different answers in Java.

// The numbers that decide how flying feels
export const POWER = 2600;   // steam power
export const GRAVITY = 1500;
export const SPEED = 340;    // top speed sideways
export const TANK = 5;       // seconds of flying with a full tank

// Inside a bubble there is no gravity, and you can only steer it slowly
const BUBBLE_PUSH = 700;
const BUBBLE_SLOWDOWN = 0.93;
const BUBBLE_RISE = 380;
const BUBBLE_BRAKE = 4;
const BUBBLE_CEILING = 60;   // a little below the real one, so that the whole bubble is visible

export const DT = 1 / 60;    // one step is one sixtieth of a second
export const WIDTH = 48;     // size of a kettle
export const HEIGHT = 48;
export const WORLD_WIDTH = 5120;     // with the old kitchen on the right, which is open only when many people play
export const SMALL_KITCHEN = 3840;
export const GROUND = 620;

export const SHOT_WATER = 8;     // one shot uses this much of the same water that you fly with
export const RELOAD_STEPS = 20;  // one third of a second between shots

export const LEFT = 1, RIGHT = 2, FLY = 4, DOWN = 8, SHOOT = 16;

// Fly into the side of one and you come out of the other.
export const MICROWAVES = [
  { x: 820, y: 500, w: 170, h: 120, solid: false },
  { x: 2960, y: 500, w: 170, h: 120, solid: false },
];
const DOOR_DEPTH = 8;   // a little more than one step at top speed. Deeper than this, you are already in front of it.
const MICROWAVE_WAIT = 300;   // steps until the same kettle can go through again: 5 seconds

// x, y, width, height, solid. You can fly up through a shelf that is not solid.
export const PLATFORMS = [
  { x: 0, y: GROUND, w: WORLD_WIDTH, h: 100, solid: true },   // worktop
  { x: 60, y: 306, w: 320, h: 20, solid: false },             // shelf
  { x: 858, y: 262, w: 350, h: 20, solid: false },            // shelf
  { x: 486, y: 414, w: 316, h: 13, solid: false },            // pan rail
  { x: 1200, y: 430, w: 96, h: 190, solid: true },            // fridge
  { x: 1380, y: 306, w: 320, h: 20, solid: false },           // shelf
  { x: 1400, y: 470, w: 290, h: 16, solid: false },           // picture shelf
  { x: 1766, y: 414, w: 316, h: 13, solid: false },           // pan rail
  { x: 2150, y: 262, w: 350, h: 20, solid: false },           // shelf
  { x: 2620, y: 420, w: 300, h: 13, solid: false },           // pan rail in the breakfast corner
  MICROWAVES[0],
  MICROWAVES[1],
  { x: 3180, y: 330, w: 300, h: 20, solid: false },           // shelf
  { x: 3240, y: 170, w: 200, h: 20, solid: false },           // high shelf
  { x: 3560, y: 250, w: 230, h: 20, solid: false },           // shelf
  // From here on: the old kitchen
  { x: 3960, y: 300, w: 300, h: 20, solid: false },           // shelf
  { x: 4300, y: 420, w: 316, h: 13, solid: false },           // pan rail
  { x: 4430, y: 190, w: 220, h: 20, solid: false },           // high shelf
  { x: 4650, y: 520, w: 96, h: 100, solid: true },            // wooden crate
  { x: 4700, y: 330, w: 320, h: 20, solid: false },           // shelf
];
export const TAPS = [150, 2400, 3620, 4800];

export function newPlayer() {
  return {
    x: 400, y: GROUND - HEIGHT, vx: 0, vy: 0, water: 100, onGround: true,
    facing: 1,          // -1 is left, 1 is right
    reload: 0,          // steps until the next shot is possible
    shotFired: false,   // true if this step fired a shot
    kitchenWidth: SMALL_KITCHEN,   // where the right wall is. The server decides.
    waterUse: 1,        // flying uses the normal amount of water times this. The server decides.
    microwaveWait: 0,   // steps until it can go through a microwave again
  };
}

export function touches(p, r) {
  return p.x < r.x + r.w && p.x + WIDTH > r.x && p.y < r.y + r.h && p.y + HEIGHT > r.y;
}

export function isAtTap(p, tap) {
  // The middle of the sink is 60 to the right of the tap
  return Math.abs(p.x + WIDTH / 2 - tap - 60) < 62 && p.y > GROUND - HEIGHT - 70;
}

// Only the side counts. A microwave that opens again must not take a kettle that is in front of it.
function isEntering(p, microwave) {
  if (p.vx === 0 || !touches(p, microwave)) return false;
  const depth = p.vx > 0 ? p.x + WIDTH - microwave.x : microwave.x + microwave.w - p.x;
  return depth < DOOR_DEPTH;
}

// It keeps its speed, so it leaves the other microwave on the far side.
function goThroughMicrowave(p, entrance) {
  const exit = entrance === MICROWAVES[0] ? MICROWAVES[1] : MICROWAVES[0];
  p.x = p.vx > 0 ? exit.x + exit.w : exit.x - WIDTH;
  p.microwaveWait = MICROWAVE_WAIT;
}

function moveSideways(p) {
  p.x += p.vx * DT;
  if (p.x < 0) { p.x = 0; p.vx = 0; }
  if (p.x > p.kitchenWidth - WIDTH) { p.x = p.kitchenWidth - WIDTH; p.vx = 0; }
  for (const r of PLATFORMS) {
    if (r.solid && touches(p, r)) {
      if (p.vx > 0) p.x = r.x - WIDTH;
      else if (p.vx < 0) p.x = r.x + r.w;
      p.vx = 0;
    }
  }
  if (p.microwaveWait > 0) return;   // closed, so you fly past in front of it
  const entrance = MICROWAVES.find(microwave => isEntering(p, microwave));
  if (entrance) goThroughMicrowave(p, entrance);
}

function moveVertically(p, buttons) {
  const feetBefore = p.y + HEIGHT;
  p.y += p.vy * DT;
  p.onGround = false;
  for (const r of PLATFORMS) {
    if (!touches(p, r)) continue;
    if (!r.solid) {
      // A shelf holds you only when you come from above and are not pressing down
      if (p.vy >= 0 && feetBefore <= r.y + 0.01 && !(buttons & DOWN)) {
        p.y = r.y - HEIGHT; p.vy = 0; p.onGround = true;
      }
    } else if (p.vy > 0) {
      p.y = r.y - HEIGHT; p.vy = 0; p.onGround = true;
    } else if (p.vy < 0) {
      p.y = r.y + r.h; p.vy = 0;
    }
  }
  if (p.y < 0) { p.y = 0; p.vy = 0; }
}

// One step for a player who is trapped in a bubble. It floats up and waits at the ceiling.
export function stepInBubble(p, buttons) {
  let accel = 0;
  if (buttons & LEFT) accel -= BUBBLE_PUSH;
  if (buttons & RIGHT) accel += BUBBLE_PUSH;
  p.vx = (p.vx + accel * DT) * BUBBLE_SLOWDOWN;
  let wantedVy = (BUBBLE_CEILING - p.y) * BUBBLE_BRAKE;   // slower and slower near the ceiling
  if (wantedVy < -BUBBLE_RISE) wantedVy = -BUBBLE_RISE;
  p.vy += (wantedVy - p.vy) * 0.1;

  moveSideways(p);
  moveVertically(p, buttons);

  p.shotFired = false;
  if (p.reload > 0) p.reload -= 1;
  if (p.microwaveWait > 0) p.microwaveWait -= 1;
}

// Moves one player by one step.
export function step(p, buttons) {
  // 1. Sideways speed
  const push = SPEED * 8;
  let accel = 0;
  if (buttons & LEFT) accel -= push;
  if (buttons & RIGHT) accel += push;
  if (accel < 0) p.facing = -1;
  if (accel > 0) p.facing = 1;
  p.vx += accel * DT;
  if (accel === 0) p.vx *= p.onGround ? 0.8 : 0.965;
  if (p.vx > SPEED) p.vx = SPEED;
  if (p.vx < -SPEED) p.vx = -SPEED;

  // 2. Steam and gravity
  const flying = (buttons & FLY) !== 0 && p.water > 0;
  if (flying) {
    p.vy -= POWER * DT;
    p.water -= 100 / TANK * p.waterUse * DT;
    if (p.water < 0) p.water = 0;
  }
  p.vy += GRAVITY * DT;
  if (p.vy > 620) p.vy = 620;
  if (p.vy < -480) p.vy = -480;

  // 3. Move sideways, and stop at the walls and solid things
  moveSideways(p);

  // 4. Move up or down, and land on things
  moveVertically(p, buttons);

  // 5. Refill water: quickly at a tap, slowly on the ground
  if (!flying) {
    if (TAPS.some(tap => isAtTap(p, tap))) p.water += 110 * DT;
    else if (p.onGround) p.water += 14 * DT;
    if (p.water > 100) p.water = 100;
  }

  // 6. Shoot. This only pays for the shot. The server moves it and decides what it hits.
  p.shotFired = false;
  if (p.reload > 0) p.reload -= 1;
  if (p.microwaveWait > 0) p.microwaveWait -= 1;
  if ((buttons & SHOOT) && p.reload === 0 && p.water >= SHOT_WATER) {
    p.water -= SHOT_WATER;
    p.reload = RELOAD_STEPS;
    p.shotFired = true;
  }
}
