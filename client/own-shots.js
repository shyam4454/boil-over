// Flies your own shots at once, without waiting for the server.
//
// These shots are only a picture. The server flies its own copy and decides what it hits.
// Its copy arrives later, so we hide it while ours is on the screen. We know that two shots are the
// same one because the server sends back the number of the press that fired it.
import { WIDTH, HEIGHT, DT, PLATFORMS } from './movement.js';
import { WEAPONS } from './weapons.js';

const TICKS_IN_BURST = 5;             // the same as in Weapon.java
const SPEED_AFTER_BOUNCE = 0.85;      // these two are the same as in Shot.java
const SPEED_AFTER_SLIDING = 0.92;
const LARGEST_PRESS_DIFFERENCE = 10;  // half a reload, so two different shots are never mixed up
const TICKS_REMEMBERED = 300;         // longer than any shot flies, also on a slow connection
const BODY_MARGIN = 4;                // these three are the same as in Shot.java
const BUBBLE_RADIUS = 44;
const BUBBLE_MIDDLE_ABOVE = 4;
const PASSED_DISTANCE = 60;           // then the server's shot has clearly missed what ours hit

function isInside(x, y, platform) {
  return x > platform.x && x < platform.x + platform.w && y > platform.y && y < platform.y + platform.h;
}

function isAtWall(shot) {
  return shot.x < 0 || shot.x > shot.kitchenWidth
    || PLATFORMS.some(platform => platform.solid && isInside(shot.x, shot.y, platform));
}

// The same calculations as move() and land() in Shot.java
function moveShot(shot) {
  const weapon = WEAPONS[shot.weapon];
  const bottomBefore = shot.y + weapon.radius;
  const xBefore = shot.x;
  shot.x += shot.direction * shot.speed * DT;
  if (weapon.landing === 'SLIDES' && isAtWall(shot)) {
    shot.x = xBefore;
    shot.speed = 0;
  }
  shot.vy += weapon.gravity * DT;
  shot.y += shot.vy * DT;
  if (weapon.landing === 'STOPS' || shot.vy <= 0) return;
  for (const platform of PLATFORMS) {
    const isAbove = shot.x > platform.x && shot.x < platform.x + platform.w;
    const hasPassedTop = bottomBefore <= platform.y && shot.y + weapon.radius > platform.y;
    if (!isAbove || !hasPassedTop) continue;
    shot.y = platform.y - weapon.radius;
    if (weapon.landing === 'BOUNCES') {
      shot.vy = -shot.vy * SPEED_AFTER_BOUNCE;
    } else {
      shot.vy = 0;
      shot.speed *= SPEED_AFTER_SLIDING;
    }
    return;
  }
}

function hasReachedItsEnd(shot) {
  return shot.age >= WEAPONS[shot.weapon].lifeTicks || isAtWall(shot);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// The same calculations as touches() in Shot.java
function touches(shot, player) {
  const { radius } = WEAPONS[shot.weapon];
  if (player.bubble > 0) {
    const middleX = player.x + WIDTH / 2;
    const middleY = player.y + HEIGHT / 2 - BUBBLE_MIDDLE_ABOVE;
    return Math.hypot(shot.x - middleX, shot.y - middleY) < radius + BUBBLE_RADIUS;
  }
  const nearestX = clamp(shot.x, player.x + BODY_MARGIN, player.x + WIDTH - BODY_MARGIN);
  const nearestY = clamp(shot.y, player.y + BODY_MARGIN, player.y + HEIGHT);
  return Math.hypot(shot.x - nearestX, shot.y - nearestY) < radius;
}

function hitsKettle(shot, player) {
  if (player.knockedOut || player.safe) return false;
  if (player.bubble > 0 && shot.weapon === 'BUBBLE') return false;   // one bubble is enough
  // Soap waits for a long time, so a wrong guess would hide it for a long time. Only the server decides.
  if (WEAPONS[shot.weapon].landing === 'SLIDES') return false;
  return touches(shot, player);
}

function isSamePress(own, fromServer) {
  return Math.abs(own.press - fromServer.press) <= LARGEST_PRESS_DIFFERENCE;
}

function isSameShot(own, fromServer) {
  return isSamePress(own, fromServer) && own.weapon === fromServer.weapon && own.part === fromServer.part;
}

function betweenSteps(shot, part) {
  if (shot.hasEnded) return shot;   // exactly where it hit
  return {
    ...shot,
    x: shot.xBefore + (shot.x - shot.xBefore) * part,
    y: shot.yBefore + (shot.y - shot.yBefore) * part,
  };
}

export class OwnShots {
  constructor() {
    this.clear();
  }

  clear() {
    this.list = [];
    this.burst = null;   // the rest of a press that fires more than once
  }

  // Call this after each of your steps. press is the number of that step.
  // others are the kettles as you see them now.
  step(me, press, others) {
    if (me.knockedOut || me.frozen > 0 || me.flipped > 0 || me.bubble > 0) this.burst = null;
    else if (me.blind > 0) this.burst = null;   // only the server knows where a misfire goes
    else if (this.burst && this.burst.weapon !== me.weapon && !me.shotFired) this.burst = null;   // another weapon now
    else if (me.shotFired) this.startShooting(me, press);
    else this.continueBurst(me);

    for (const shot of this.list) {
      shot.age++;
      shot.isAtItsEnd = false;
      if (shot.hasEnded) continue;
      shot.xBefore = shot.x;
      shot.yBefore = shot.y;
      moveShot(shot);
      shot.hasHitKettle = others.some(player => hitsKettle(shot, player));
      shot.hasEnded = shot.hasHitKettle || hasReachedItsEnd(shot);
      shot.isAtItsEnd = shot.hasEnded;   // draw it once more, so that you see it touch
    }
    this.list = this.list.filter(shot => shot.age < TICKS_REMEMBERED);
  }

  startShooting(me, press) {
    const { burst } = WEAPONS[me.weapon];
    this.burst = { press, weapon: me.weapon, part: 0, left: burst, ticks: TICKS_IN_BURST };
    this.fire(me);
  }

  continueBurst(me) {
    if (!this.burst || this.burst.left === 0) return;
    this.burst.ticks--;
    if (this.burst.ticks > 0) return;
    this.burst.ticks = TICKS_IN_BURST;
    this.fire(me);
  }

  fire(me) {
    const { press, weapon } = this.burst;
    this.burst.left--;
    for (const vy of WEAPONS[weapon].startSpeedsY) {
      const part = this.burst.part++;
      this.list.push({
        id: `own-${press}-${part}`, press, part, weapon, ownerId: me.id, direction: me.facing, speed: WEAPONS[weapon].speed, vy, age: 0,
        x: me.x + WIDTH / 2 + me.facing * WIDTH / 2,
        y: me.y + HEIGHT / 2,
        kitchenWidth: me.kitchenWidth,
        hasEnded: false, isAtItsEnd: false, hasHitKettle: false, wasSeenOnServer: false,
      });
    }
  }

  // Puts your own shots in the place of the server's copies.
  // part is how much of the time to the next step has passed. See drawnPlayer() in prediction.js.
  mixWith(serverShots, myId, part) {
    const myServerShots = serverShots.filter(shot => shot.ownerId === myId);
    // You had just taken or lost a weapon, so we guessed the wrong one. Show only the server's shot.
    this.list = this.list.filter(own =>
      !myServerShots.some(shot => isSamePress(own, shot) && own.weapon !== shot.weapon));

    // A soda can that lies still is at the same place in both. Only the server's one knows that it is armed.
    this.list = this.list.filter(own => !myServerShots.some(shot => shot.armed && isSameShot(own, shot)));

    // The egg hit you just before you fired, so ours flies the wrong way
    this.list = this.list.filter(own => !myServerShots.some(shot => shot.misfired && isSamePress(own, shot)));

    const visible = serverShots.filter(shot => shot.ownerId !== myId || !this.replaces(shot));
    for (const own of this.list) {
      const isOnServer = myServerShots.some(shot => isSameShot(own, shot));
      if (own.wasSeenOnServer && !isOnServer) own.hasEnded = true;   // it hit something that ours missed
      own.wasSeenOnServer ||= isOnServer;
    }
    const ownVisible = this.list.filter(own => !own.hasEnded || own.isAtItsEnd);
    return [...visible, ...ownVisible.map(own => betweenSteps(own, part))];
  }

  replaces(serverShot) {
    const own = this.list.find(shot => isSameShot(shot, serverShot));
    if (!own) return false;
    const passed = (serverShot.x - own.x) * own.direction;
    return !(own.hasHitKettle && passed > PASSED_DISTANCE);   // ours stopped, but the real one flew on
  }
}
