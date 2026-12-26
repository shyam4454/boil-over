// The small fight behind the start screen. It is a picture that moves, not a real game:
// every position comes from the clock, so there is nothing to simulate or remember.
import { WIDTH, HEIGHT, RELOAD_STEPS, FLY } from './movement.js';

const SHOT_SPEED = 800;        // the same as in Shot.java
const SECONDS_PER_SHOT = 1.6;  // the two fighters take turns
const STEPS_PER_SECOND = 60;
const FIRST_ID = 1;            // chooses the colours

const SECONDS_PER_TURN = 3;    // once up and down
const FULL_CIRCLE = Math.PI * 2;

// Flies up and down and a little sideways around one place.
function hoveringKettle(id, seconds, { x, y, facing, height }) {
  const angle = seconds / SECONDS_PER_TURN * FULL_CIRCLE + id * 0.3;   // nearly together, so that shots hit
  return {
    id, facing,
    x: x - WIDTH / 2 + Math.cos(angle * 0.5) * 18,
    y: y - HEIGHT / 2 + Math.sin(angle) * height,
    vx: -Math.sin(angle * 0.5) * 160,   // only makes it lean
    weapon: 'DROP', pan: 0, frozen: 0, flipped: 0, bubble: 0, blind: 0, buttons: Math.cos(angle) < 0.35 ? FLY : 0,   // steam while it goes up
    water: 100, heat: 0, reload: 0, knockedOut: false, safe: false,
  };
}

function fighters(seconds, area) {
  const middle = area.y + area.height / 2;
  const height = area.height * 0.16;
  const left = { x: area.x + area.width * 0.16, y: middle, facing: 1, height };
  const right = { x: area.x + area.width * 0.84, y: middle, facing: -1, height };
  return [hoveringKettle(FIRST_ID, seconds, left), hoveringKettle(FIRST_ID + 1, seconds, right)];
}

// area is the free part of the screen, in world units: { x, y, width, height }
export function demoWorld(seconds, area) {
  const turn = Math.floor(seconds / SECONDS_PER_SHOT);
  const shotTime = turn * SECONDS_PER_SHOT;
  const shooterIndex = turn % 2;
  const players = fighters(seconds, area);
  players[shooterIndex].reload = Math.max(0, RELOAD_STEPS - (seconds - shotTime) * STEPS_PER_SECOND);

  // The shot flies straight on from the place where the shooter was at that moment
  const shooter = fighters(shotTime, area)[shooterIndex];
  const target = players[1 - shooterIndex];
  const x = shooter.x + WIDTH / 2 + shooter.facing * (WIDTH / 2 + SHOT_SPEED * (seconds - shotTime));
  const hasArrived = (target.x + WIDTH / 2 - x) * shooter.facing < WIDTH / 2;
  const shot = { id: turn, ownerId: shooter.id, weapon: 'DROP', direction: shooter.facing, x, y: shooter.y + HEIGHT / 2 };
  return { players, shots: hasArrived ? [] : [shot], items: [] };
}
