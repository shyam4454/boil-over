// "Why did I die?" shows the last second before you boiled over, and the explosion, on the screen of the player who did it.
//
// Every screen shows its own kettle and shots at once, but everything else a little late. So two players
// never see exactly the same fight. We keep the server's true positions for a few seconds.
// We then draw the shooter's own kettle at one moment, and you from a moment earlier.
import { WIDTH, HEIGHT, WORLD_WIDTH } from './movement.js';
import { WORLD_HEIGHT } from './kitchen.js';
import { drawKettle } from './kettle.js';
import { drawShot, Effects } from './effects.js';
import { mixWorlds, DELAY, TICKS_PER_SECOND } from './snapshots.js';

const TICKS_KEPT = 200;       // enough for the part that we show and the longest delay
const TICKS_SHOWN = 60;
const PLAY_SPEED = 0.5;

// These two and the replay itself must fit in RESPAWN_TICKS in Fight.java, which is 4 seconds
const SECONDS_BEFORE = 0.5;   // first let the player see the real explosion
const SECONDS_AFTER_HIT = 1.4;

const TRUE_PLACE_STRENGTH = 0.35;
const SMALLEST_VIEW = 420;    // world units
const LARGEST_VIEW = 1300;
const SPACE_AROUND = 260;

const panel = document.getElementById('death');
const title = document.getElementById('death-title');
const info = document.getElementById('death-info');
const closeButton = document.getElementById('death-close');
const openButton = document.getElementById('why');
const screen = document.getElementById('their-screen');
const blastScreen = document.getElementById('their-blast');
const prefersStillPicture = matchMedia('(prefers-reduced-motion: reduce)');
const explosion = new Effects({ canShake: () => !prefersStillPicture.matches, isSilent: true });

let recorded = [];        // the newest worlds from the server, oldest first
let lastDeath = null;
let isOpenedByButton = false;
let knockedOutAt = null;  // seconds, or null
let startTime = null;     // when the replay on the screen began, or null
let lastFrameTime = 0;    // seconds
let hasExploded = false;  // in the replay that is on the screen

function findPlayer(world, id) {
  return world.players.find(player => player.id === id);
}

// The true world at any recorded moment
function worldAt(worlds, tick) {
  const next = worlds.findIndex(world => world.tick > tick);
  if (next === -1) return worlds.at(-1);
  if (next === 0) return worlds[0];
  return mixWorlds(worlds[next - 1], worlds[next], tick);
}

// How old the others are on this player's screen, in ticks. A bot has no screen and no internet delay.
function delayOf(player) {
  if (player.bot) return 0;
  return DELAY + player.ping / 1000 * TICKS_PER_SECOND;
}

// Call this for each world message.
export function recordWorld(world, myId) {
  const before = recorded.at(-1);
  recorded.push(world);
  while (recorded[0].tick < world.tick - TICKS_KEPT) recorded.shift();

  const me = findPlayer(world, myId);
  const hasJustDied = before && me?.knockedOut && !findPlayer(before, myId)?.knockedOut;
  if (!hasJustDied) return;
  const shooter = findPlayer(world, me.knockedOutBy);   // the stove is 0, so it is not found
  if (!shooter) {
    lastDeath = null;
    return;
  }
  lastDeath = {
    worlds: [...recorded],
    endTick: world.tick - 0.01,   // just before, while your kettle is still there
    me: { id: me.id, name: 'You' },
    shooter: { id: shooter.id, name: shooter.name, isBot: shooter.bot, delay: delayOf(shooter) },
  };
  startTime = null;
}

export function forgetDeaths() {
  recorded = [];
  lastDeath = null;
  isOpenedByButton = false;
  panel.hidden = true;
}

// ---- drawing

// Follows both players
function chooseView(death, world) {
  const me = findPlayer(world, death.me.id);
  const shooter = findPlayer(world, death.shooter.id);
  if (!me || !shooter) return null;   // one of them had not joined yet
  const width = Math.max(SMALLEST_VIEW, Math.min(LARGEST_VIEW, Math.abs(me.x - shooter.x) + SPACE_AROUND));
  return { centreX: (me.x + shooter.x + WIDTH) / 2, centreY: (me.y + shooter.y + HEIGHT) / 2, width };
}

function fitCanvas(canvas) {
  const pixelRatio = Math.min(2, devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth * pixelRatio);
  const height = Math.round(canvas.clientHeight * pixelRatio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

// Clears a canvas and points it at the fight. Returns null if there is nothing to draw on.
function prepareCanvas(canvas, death, tick) {
  fitCanvas(canvas);
  const view = chooseView(death, worldAt(death.worlds, tick));
  if (canvas.width === 0 || !view) return null;
  const scale = Math.max(canvas.width / view.width, canvas.height / WORLD_HEIGHT);
  const viewWidth = canvas.width / scale;
  const viewHeight = canvas.height / scale;
  const left = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, view.centreX - viewWidth / 2));
  const top = Math.max(0, Math.min(WORLD_HEIGHT - viewHeight, view.centreY - viewHeight / 2));

  const context = canvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  return context;
}

// viewer is the player whose screen this is, and other is the player they were fighting.
function drawFight(background, death, viewer, other, tick, isAfterHit) {
  const context = prepareCanvas(screen, death, tick);
  if (!context) return;
  context.drawImage(background, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  const truth = worldAt(death.worlds, tick);
  if (isAfterHit) {   // the other kettle is now part of the explosion
    drawPlayer(context, truth, viewer.id, viewer.name);
    return;
  }

  const seen = worldAt(death.worlds, tick - viewer.delay);
  const isFrom = player => shot => shot.ownerId === player.id;

  if (viewer.delay > 0) {
    context.globalAlpha = TRUE_PLACE_STRENGTH;
    drawPlayer(context, truth, other.id, '');
    for (const shot of truth.shots.filter(isFrom(other))) drawShot(context, shot);
    context.globalAlpha = 1;
  }
  drawPlayer(context, seen, other.id, other.name);
  drawPlayer(context, truth, viewer.id, viewer.name);
  for (const shot of truth.shots.filter(isFrom(viewer))) drawShot(context, shot);   // your own shots start at once
  for (const shot of seen.shots.filter(isFrom(other))) drawShot(context, shot);
}

// The explosion starts where the viewer saw the other kettle.
function drawExplosion(death, viewer, other, tick, isAfterHit, elapsed) {
  const context = prepareCanvas(blastScreen, death, tick);
  if (!context || !isAfterHit) return;
  if (!hasExploded) {
    hasExploded = true;
    const kettle = findPlayer(worldAt(death.worlds, tick - viewer.delay), other.id);
    if (kettle) explosion.addBoilOver(kettle);
  }
  explosion.update([], { shots: [], items: [] }, elapsed, null);
  explosion.drawParticles(context);
}

function startReplay(seconds) {
  startTime = seconds;
  hasExploded = false;
  explosion.clear();
}

function drawPlayer(context, world, id, name) {
  const player = findPlayer(world, id);
  if (player) drawKettle(context, { ...player, safe: false }, { name, nameColour: '#FFF7E3' });
}

function inMilliseconds(ticks) {
  return Math.round(ticks / TICKS_PER_SECOND * 1000);
}

function explain({ shooter }) {
  if (shooter.isBot) return `This is what ${shooter.name} saw. A bot has no delay, so it saw the true places.`;
  return `This is what ${shooter.name} saw, ${inMilliseconds(shooter.delay)} ms behind the server. `
    + 'Pale shapes are the true places on the server, which decides every hit.';
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Call this once for each frame. isKnockedOut is about you, and isRoundOver is true between two rounds.
export function showDeathReplay(background, seconds, { isKnockedOut, isRoundOver }) {
  if (!isRoundOver) isOpenedByButton = false;
  openButton.hidden = lastDeath === null;
  knockedOutAt = isKnockedOut ? knockedOutAt ?? seconds : null;
  const hasSeenExplosion = knockedOutAt !== null && seconds - knockedOutAt > SECONDS_BEFORE;
  const isWanted = isRoundOver ? isOpenedByButton : hasSeenExplosion;
  panel.hidden = !isWanted || lastDeath === null;
  closeButton.hidden = !isOpenedByButton;
  if (panel.hidden) {
    startTime = null;
    return;
  }

  const elapsed = startTime === null ? 0 : seconds - lastFrameTime;
  lastFrameTime = seconds;
  const secondsToPlay = TICKS_SHOWN / TICKS_PER_SECOND / PLAY_SPEED;
  // During a round you come back right after the end, so only the button plays it again and again
  const isFinished = isOpenedByButton && seconds - startTime > secondsToPlay + SECONDS_AFTER_HIT;
  if (startTime === null || isFinished) startReplay(seconds);
  const { me, shooter, endTick } = lastDeath;
  const ticksPlayed = Math.min(TICKS_SHOWN, (seconds - startTime) * PLAY_SPEED * TICKS_PER_SECOND);
  const tick = endTick - TICKS_SHOWN + ticksPlayed;

  setText(title, `${shooter.name} boiled you over!`);
  setText(info, explain(lastDeath));
  const isAfterHit = ticksPlayed === TICKS_SHOWN;
  screen.classList.toggle('after-hit', isAfterHit);
  drawFight(background, lastDeath, shooter, me, tick, isAfterHit);
  drawExplosion(lastDeath, shooter, me, tick, isAfterHit, elapsed);
}

openButton.addEventListener('click', () => {
  isOpenedByButton = true;
  closeButton.hidden = false;
  panel.hidden = false;
  closeButton.focus();
});
closeButton.addEventListener('click', () => {
  isOpenedByButton = false;
  openButton.focus();
});
