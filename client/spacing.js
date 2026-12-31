// Kettles are solid from the side. You can push another kettle, but you must fly over or under it to pass.
// The same calculations as Spacing.java, so that you do not have to wait for the server.
import { WIDTH, PLATFORMS, touches } from './movement.js';

const PASSES = 4;           // one push can move a kettle into the next one, so we look several times
const PUSH = 1.5;           // world units for each kettle in one pass. In one step this is a little more than it can fly.
const SOLID_HEIGHT = 36;    // less than the picture, so that you can fly closely over a handle
const LARGEST_DRAWN_MOVE = WIDTH * 2;   // for a longer way, the kettle has really been somewhere else

function solidOverlapHeight(player, other) {
  return SOLID_HEIGHT - Math.abs(player.y - other.y);
}

function isLeftOf(player, other) {
  return player.x === other.x ? player.id < other.id : player.x < other.x;
}

// Walls and solid things stop it. Returns false if it could not move.
function slide(player, distance) {
  const xBefore = player.x;
  player.x = Math.max(0, Math.min(player.kitchenWidth - WIDTH, player.x + distance));
  if (PLATFORMS.some(platform => platform.solid && touches(player, platform))) player.x = xBefore;
  return player.x !== xBefore;
}

function pushApart(player, other) {
  const overlap = WIDTH - Math.abs(player.x - other.x);
  if (overlap <= 0 || solidOverlapHeight(player, other) <= 0) return;
  const [left, right] = isLeftOf(player, other) ? [player, other] : [other, player];
  const size = Math.min(PUSH, overlap / 2);
  const hasLeftMoved = slide(left, -size);
  const hasRightMoved = slide(right, size);
  // One stands against a wall, so the other must go back the whole way
  if (!hasLeftMoved) slide(right, Math.min(PUSH, overlap) - size);
  if (!hasRightMoved) slide(left, size - Math.min(PUSH, overlap));
}

// Call this once for each step, after everyone has moved. It changes the players.
export function slideApart(players) {
  for (let pass = 0; pass < PASSES; pass++) {
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) pushApart(players[i], players[j]);
    }
  }
}

// The others are drawn a little late, so a kettle that you push would seem to be inside yours.
// This draws it beside you. It slides there softly when you come from above.
// newest are the kettles at our newest guess. They tell on which side of you each one is.
export function drawBeside(me, others, newest) {
  if (me.knockedOut) return others;
  return others.map(other => {
    const guess = newest.find(player => player.id === other.id);
    if (!guess || other.knockedOut) return other;
    const side = isLeftOf(me, guess) ? 1 : -1;
    const distance = WIDTH - (other.x - me.x) * side;   // until it is just beside you
    if (distance <= 0 || distance > LARGEST_DRAWN_MOVE) return other;
    const height = Math.max(0, solidOverlapHeight(me, other));
    return { ...other, x: other.x + side * Math.min(distance, height * 3) };
  });
}
