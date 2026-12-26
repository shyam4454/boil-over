// Draws the other players and the shots smoothly.
//
// A snapshot is one world message. They arrive only 20 times a second, so we draw the others
// a little in the past. Then we usually know the position before and after that moment,
// and can draw a point between them.

export const TICKS_PER_SECOND = 60;
export const DELAY = 6;              // ticks, which is 0.1 seconds: the time between two snapshots, twice
const CLOCK_CORRECTION = 0.1; // the part of a clock error that we fix with each snapshot
const LARGEST_CLOCK_ERROR = 30;   // ticks. After a longer gap, such as a hidden page, jump.

// While you are alone, or before the first message
export const NO_WORLD = { players: [], shots: [], items: [], stove: 'off', winnerId: 0, secondsToNextRound: 0 };

function between(start, end, part) {
  return start + (end - start) * part;
}

function playerBetween(older, newer, part) {
  if (older.knockedOut !== newer.knockedOut) return older;   // coming back is a jump to another place
  return {
    ...older,
    x: between(older.x, newer.x, part),
    y: between(older.y, newer.y, part),
    vx: between(older.vx, newer.vx, part),
    flipped: between(older.flipped, Math.min(older.flipped, newer.flipped), part),   // so that it turns smoothly
  };
}

function shotBetween(older, newer, part) {
  return { ...newer, x: between(older.x, newer.x, part), y: between(older.y, newer.y, part) };
}

// Mixes each thing in newer with the same thing in older. A thing that is new has nothing to mix with.
function mixLists(older, newer, part, mix) {
  return newer.map(thing => {
    const before = older.find(other => other.id === thing.id);
    return before ? mix(before, thing, part) : thing;
  });
}

// The world at a moment between two snapshots
export function mixWorlds(older, newer, tick) {
  const part = (tick - older.tick) / (newer.tick - older.tick);
  const safePart = Math.max(0, Math.min(1, part));
  return {
    ...older,
    players: mixLists(older.players, newer.players, safePart, playerBetween),
    shots: mixLists(older.shots, newer.shots, safePart, shotBetween),
  };
}

export class Snapshots {
  constructor() {
    this.clear();
  }

  clear() {
    this.list = [];         // oldest first
    this.drawnTick = null;  // the moment in the server's time that we draw now
  }

  add(snapshot) {
    this.list.push(snapshot);
    const wantedTick = snapshot.tick - DELAY;
    const clockError = wantedTick - this.drawnTick;
    if (this.drawnTick === null || Math.abs(clockError) > LARGEST_CLOCK_ERROR) {
      this.drawnTick = wantedTick;
    } else {
      // Messages arrive a little early or late. Small corrections hide that.
      this.drawnTick += clockError * CLOCK_CORRECTION;
    }
  }

  // Moves our copy of the server's clock forward. Call this once for each frame.
  advance(seconds) {
    if (this.drawnTick === null) return;
    this.drawnTick += seconds * TICKS_PER_SECOND;
    // Keep one snapshot from before this moment, and forget everything older
    while (this.list.length > 1 && this.list[1].tick <= this.drawnTick) this.list.shift();
  }

  // The world at the moment that we draw now.
  world() {
    const [older, newer] = this.list;
    if (!older) return NO_WORLD;
    if (!newer) return older;   // the next message is late, so wait at the last known place
    return mixWorlds(older, newer, this.drawnTick);
  }
}
