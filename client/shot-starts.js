// Makes shots look as if they come out of the spout.
//
// On the server a shot starts at the side of the kettle, lower than the spout. Its long tail would then
// show behind the back of the kettle. This changes only the picture, never what a shot hits.
import { WIDTH, HEIGHT } from './movement.js';
import { SPOUT_TIP } from './kettle.js';
import { WEAPONS } from './weapons.js';

const HIDDEN_BY_SPOUT = 4;        // the shot begins a little inside the spout, also when the kettle leans
const LARGEST_FIRST_MOVE = 200;   // a shot that is first seen farther away did not just leave the spout
const DISTANCE_TO_OWN_HEIGHT = 120;
const FAR = 10000;                // larger than the whole kitchen

export class ShotStarts {
  constructor() {
    this.clear();
  }

  clear() {
    this.starts = new Map();   // the key is the shot id. null means that we did not see it start.
  }

  // Call this for each frame, before you draw the shots.
  update(shots, players) {
    const flyingIds = new Set(shots.map(shot => shot.id));
    for (const id of this.starts.keys()) {
      if (!flyingIds.has(id)) this.starts.delete(id);
    }
    for (const shot of shots) {
      if (!this.starts.has(shot.id)) this.starts.set(shot.id, findStart(shot, players));
    }
  }

  // Draws one shot. draw(shot) must draw it at the place that it gets.
  draw(context, shot, draw) {
    const start = this.starts.get(shot.id);
    if (!start || start.direction !== shot.direction) {   // a lid can send a shot back
      draw(shot);
      return;
    }
    const distance = Math.max(0, (shot.x - start.x) * shot.direction);
    const partLeft = Math.max(0, 1 - distance / DISTANCE_TO_OWN_HEIGHT);
    context.save();
    hideBehind(context, start);
    draw({ ...shot, y: shot.y - SPOUT_TIP.up * partLeft });
    context.restore();
  }
}

function findStart(shot, players) {
  // These can come to rest beside the kettle, and must then be drawn whole and on the floor.
  if (WEAPONS[shot.weapon].landing === 'SLIDES') return null;
  const owner = players.find(player => player.id === shot.ownerId);
  if (!owner || owner.facing !== shot.direction) return null;   // an egg makes shots go the wrong way
  const x = owner.x + WIDTH / 2 + owner.facing * (SPOUT_TIP.forward - HIDDEN_BY_SPOUT);
  const isNear = Math.abs(shot.x - x) < LARGEST_FIRST_MOVE && Math.abs(shot.y - owner.y - HEIGHT / 2) < LARGEST_FIRST_MOVE;
  return isNear ? { x, direction: shot.direction } : null;
}

// From here on, only the side that the shot flies to can be drawn on.
function hideBehind(context, { x, direction }) {
  context.beginPath();
  context.rect(direction > 0 ? x : x - FAR, -FAR, FAR, FAR * 2);
  context.clip();
}
