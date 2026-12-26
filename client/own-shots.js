// Flies your own shots at once, without waiting for the server.
//
// These shots are only a picture. The server flies its own copy and decides what it hits.
// Its copy arrives later, so we hide it while ours is on the screen. We know that two shots are the
// same one because the server sends back the number of the press that fired it.
import { WIDTH, HEIGHT, DT, WORLD_WIDTH, PLATFORMS } from './movement.js';
import { WEAPONS } from './weapons.js';

const TICKS_IN_BURST = 5;             // the same as in Weapon.java
const SPEED_AFTER_BOUNCE = 0.85;      // these two are the same as in Shot.java
const SPEED_AFTER_SLIDING = 0.92;
const LARGEST_PRESS_DIFFERENCE = 10;  // half a reload, so two different shots are never mixed up
const TICKS_REMEMBERED = 300;         // longer than any shot flies, also on a slow connection
const PASSED_DISTANCE = 60;           // then the server's shot has clearly missed what ours hit

function isInside(x, y, platform) {
  return x > platform.x && x < platform.x + platform.w && y > platform.y && y < platform.y + platform.h;
}

// The same calculations as move() and land() in Shot.java
function moveShot(shot) {
  const weapon = WEAPONS[shot.weapon];
  const bottomBefore = shot.y + weapon.radius;
  shot.x += shot.direction * shot.speed * DT;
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
  return shot.age >= WEAPONS[shot.weapon].lifeTicks || shot.x < 0 || shot.x > WORLD_WIDTH
    || PLATFORMS.some(platform => platform.solid && isInside(shot.x, shot.y, platform));
}

function touchesKettle(shot, player) {
  const { radius, landing } = WEAPONS[shot.weapon];
  // Soap waits for a long time, so a wrong guess would hide it for a long time. Only the server decides.
  return landing !== 'SLIDES' && !player.knockedOut && !player.safe
    && shot.x + radius > player.x && shot.x - radius < player.x + WIDTH
    && shot.y + radius > player.y && shot.y - radius < player.y + HEIGHT;
}

function isSamePress(own, fromServer) {
  return Math.abs(own.press - fromServer.press) <= LARGEST_PRESS_DIFFERENCE;
}

function isSameShot(own, fromServer) {
  return isSamePress(own, fromServer) && own.weapon === fromServer.weapon && own.part === fromServer.part;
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
    if (me.knockedOut || me.frozen > 0 || me.flipped > 0) this.burst = null;
    else if (me.shotFired) this.startShooting(me, press);
    else this.continueBurst(me);

    for (const shot of this.list) {
      shot.age++;
      if (shot.hasEnded) continue;
      moveShot(shot);
      shot.hasHitKettle = others.some(player => touchesKettle(shot, player));
      shot.hasEnded = shot.hasHitKettle || hasReachedItsEnd(shot);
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
        hasEnded: false, hasHitKettle: false, wasSeenOnServer: false,
      });
    }
  }

  // Puts your own shots in the place of the server's copies.
  mixWith(serverShots, myId) {
    const myServerShots = serverShots.filter(shot => shot.ownerId === myId);
    // You had just taken or lost a weapon, so we guessed the wrong one. Show only the server's shot.
    this.list = this.list.filter(own =>
      !myServerShots.some(shot => isSamePress(own, shot) && own.weapon !== shot.weapon));

    const visible = serverShots.filter(shot => shot.ownerId !== myId || !this.replaces(shot));
    for (const own of this.list) {
      const isOnServer = myServerShots.some(shot => isSameShot(own, shot));
      if (own.wasSeenOnServer && !isOnServer) own.hasEnded = true;   // it hit something that ours missed
      own.wasSeenOnServer ||= isOnServer;
    }
    return [...visible, ...this.list.filter(own => !own.hasEnded)];
  }

  replaces(serverShot) {
    const own = this.list.find(shot => isSameShot(shot, serverShot));
    if (!own) return false;
    const passed = (serverShot.x - own.x) * own.direction;
    return !(own.hasHitKettle && passed > PASSED_DISTANCE);   // ours stopped, but the real one flew on
  }
}
