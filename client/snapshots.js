// Draws the other players and the shots smoothly.
//
// A snapshot is one world message. They arrive only 20 times a second, so we draw the others
// a little in the past. Then we usually know the position before and after that moment,
// and can draw a point between them.

import { PLATFORMS, SMALL_KITCHEN, touches } from './movement.js';

export const TICKS_PER_SECOND = 60;
export const DELAY = 6;              // ticks, which is 0.1 seconds: the time between two snapshots, twice
const CLOCK_CORRECTION = 0.1; // the part of a clock error that we fix with each snapshot
const TICKS_AT_THE_END = 1.5;     // at least one frame, also when frames are a little uneven
const LARGEST_MOVE = 300;         // between two snapshots
const LONGEST_COAST = 8;          // ticks that the others keep moving when the next message is late
const LARGEST_CLOCK_ERROR = 30;   // ticks. After a longer gap, such as a hidden page, jump.

// While you are alone, or before the first message
export const NO_WORLD = { players: [], shots: [], items: [], brokenJars: [], stove: 'off', winnerId: 0, secondsToNextRound: 0, secondsLeft: 0, pointsToWin: 0, kitchenWidth: SMALL_KITCHEN, level: 1, waterUse: 1 };

function between(start, end, part) {
  return start + (end - start) * part;
}

function playerBetween(older, newer, part) {
  if (Math.abs(newer.x - older.x) > LARGEST_MOVE) return older;   // through a microwave, so do not glide there
  if (older.knockedOut !== newer.knockedOut) return older;   // coming back is a jump to another place
  return {
    ...older,
    x: between(older.x, newer.x, part),
    y: between(older.y, newer.y, part),
    vx: between(older.vx, newer.vx, part),
    flipped: between(older.flipped, Math.min(older.flipped, newer.flipped), part),   // so that it turns smoothly
  };
}

// Its last speed is a good guess for a short time. A kettle that stands stays where it is.
function coast(player, ticks) {
  if (player.knockedOut || player.frozen > 0) return player;
  const seconds = ticks / TICKS_PER_SECOND;
  const x = player.x + player.vx * seconds;
  const y = player.onGround ? player.y : player.y + player.vy * seconds;
  const isInsideSomething = PLATFORMS.some(platform => platform.solid && touches({ x, y }, platform));
  return isInsideSomething ? player : { ...player, x, y };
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

// Moves the end of each shot that hit somebody to the place where that kettle is drawn.
// The server checked an older place, because the shooter saw the kettle there. And your own
// kettle is drawn newer than the others. Without this, the shot would seem to end beside the kettle.
function moveHitsToKettles(world, me) {
  const myTruePlace = world.players.find(player => player.id === me.id) ?? me;
  const shots = world.shots.map(shot => {
    if (shot.hitId === 0 || shot.weapon === 'SODA') return shot;   // a can bursts where it stands
    const isMe = shot.hitId === me.id;
    return {
      ...shot,
      x: shot.x + shot.targetMovedX + (isMe ? me.x - myTruePlace.x : 0),
      y: shot.y + shot.targetMovedY + (isMe ? me.y - myTruePlace.y : 0),
    };
  });
  return { ...world, shots };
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

  // The next message is late. Without a guess, every other kettle would stand still for a moment.
  guessAfter(newest) {
    if (newest.winnerId !== 0) return newest;
    const ticks = Math.max(0, Math.min(LONGEST_COAST, this.drawnTick - newest.tick));
    return { ...newest, players: newest.players.map(player => coast(player, ticks)) };
  }

  // The world at the moment that we draw now. me is your own kettle as it is drawn.
  world(me) {
    const [older, newer] = this.list;
    if (!older) return NO_WORLD;
    if (!newer) return this.guessAfter(older);
    const world = mixWorlds(older, moveHitsToKettles(newer, me), this.drawnTick);
    // The end of a shot is only in one snapshot. Draw it for one more moment, so that you see it touch.
    if (this.drawnTick - older.tick < TICKS_AT_THE_END) {
      world.shots.push(...moveHitsToKettles(older, me).shots.filter(shot => shot.hitId !== 0));
    }
    return world;
  }
}
