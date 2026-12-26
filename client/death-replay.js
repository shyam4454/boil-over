// "Why did I die?" shows the last second before you boiled over, on both players' screens.
//
// Every screen shows its own kettle at once, but everything else a little late. So two players
// never see exactly the same fight. We keep the server's true positions for a few seconds.
// For each player we then draw the own kettle at one moment, and the rest from a moment earlier.
import { WIDTH, HEIGHT, WORLD_WIDTH } from './movement.js';
import { WORLD_HEIGHT } from './kitchen.js';
import { drawKettle } from './kettle.js';
import { drawShot } from './effects.js';
import { mixWorlds, DELAY, TICKS_PER_SECOND } from './snapshots.js';

const TICKS_KEPT = 200;       // enough for the part that we show and the longest delay
const TICKS_SHOWN = 75;
const PLAY_SPEED = 0.5;
const SECONDS_AT_END = 0.8;   // stand still on the last picture before starting again
const TRUE_PLACE_STRENGTH = 0.35;
const SMALLEST_VIEW = 420;    // world units
const LARGEST_VIEW = 1300;
const SPACE_AROUND = 260;

const panel = document.getElementById('death');
const title = document.getElementById('death-title');
const info = document.getElementById('death-info');
const closeButton = document.getElementById('death-close');
const openButton = document.getElementById('why');
const screens = [
  { canvas: document.getElementById('my-screen'), title: document.getElementById('my-screen-title') },
  { canvas: document.getElementById('their-screen'), title: document.getElementById('their-screen-title') },
];

let recorded = [];        // the newest worlds from the server, oldest first
let lastDeath = null;
let isOpenedByButton = false;
let startTime = null;     // when the replay on the screen began, or null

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
function delayOf(player, extraMilliseconds) {
  if (player.bot) return 0;
  return DELAY + (player.ping + extraMilliseconds) / 1000 * TICKS_PER_SECOND;
}

// Call this for each world message. extraMilliseconds is the delay that ?delay= adds for testing.
export function recordWorld(world, myId, extraMilliseconds) {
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
    me: { id: me.id, name: 'You', delay: delayOf(me, extraMilliseconds) },
    shooter: { id: shooter.id, name: shooter.name, isBot: shooter.bot, delay: delayOf(shooter, 0) },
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

// Follows both players. Both screens use the true places, so that you can compare them.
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

// viewer is the player whose screen this is, and other is the player they were fighting.
function drawScreen(canvas, background, death, viewer, other, tick) {
  fitCanvas(canvas);
  if (canvas.width === 0) return;
  const truth = worldAt(death.worlds, tick);
  const view = chooseView(death, truth);
  if (!view) return;
  const scale = Math.max(canvas.width / view.width, canvas.height / WORLD_HEIGHT);
  const viewWidth = canvas.width / scale;
  const viewHeight = canvas.height / scale;
  const left = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, view.centreX - viewWidth / 2));
  const top = Math.max(0, Math.min(WORLD_HEIGHT - viewHeight, view.centreY - viewHeight / 2));

  const context = canvas.getContext('2d');
  context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  context.drawImage(background, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const seen = worldAt(death.worlds, tick - viewer.delay);
  const isInFight = shot => [viewer.id, other.id].includes(shot.ownerId);

  if (viewer.delay > 0) {
    context.globalAlpha = TRUE_PLACE_STRENGTH;
    drawPlayer(context, truth, other.id, '');
    for (const shot of truth.shots.filter(isInFight)) drawShot(context, shot);
    context.globalAlpha = 1;
  }
  drawPlayer(context, seen, other.id, other.name);
  drawPlayer(context, truth, viewer.id, viewer.name);
  for (const shot of seen.shots.filter(isInFight)) drawShot(context, shot);
}

function drawPlayer(context, world, id, name) {
  const player = findPlayer(world, id);
  if (player) drawKettle(context, { ...player, safe: false }, { name, nameColour: '#FFF7E3' });
}

function inMilliseconds(ticks) {
  return Math.round(ticks / TICKS_PER_SECOND * 1000);
}

function explain({ me, shooter }) {
  const mine = `Your screen was ${inMilliseconds(me.delay)} ms behind.`;
  const theirs = shooter.isBot
    ? `${shooter.name} is a bot, so it had no delay.`
    : `${shooter.name}'s screen was ${inMilliseconds(shooter.delay)} ms behind.`;
  return `${mine} ${theirs} Pale shapes are the true places on the server, which decides every hit.`;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Call this once for each frame. isKnockedOut is about you, and isRoundOver is true between two rounds.
export function showDeathReplay(background, seconds, { isKnockedOut, isRoundOver }) {
  if (!isRoundOver) isOpenedByButton = false;
  openButton.hidden = lastDeath === null;
  const isWanted = isRoundOver ? isOpenedByButton : isKnockedOut;
  panel.hidden = !isWanted || lastDeath === null;
  closeButton.hidden = !isOpenedByButton;
  if (panel.hidden) {
    startTime = null;
    return;
  }

  startTime ??= seconds;
  const { me, shooter, endTick } = lastDeath;
  const secondsToPlay = TICKS_SHOWN / TICKS_PER_SECOND / PLAY_SPEED;
  const played = (seconds - startTime) % (secondsToPlay + SECONDS_AT_END);
  const tick = endTick - TICKS_SHOWN + Math.min(TICKS_SHOWN, played * PLAY_SPEED * TICKS_PER_SECOND);

  setText(title, `${shooter.name} boiled you over!`);
  setText(screens[0].title, 'Your screen');
  setText(screens[1].title, `${shooter.name}'s screen`);
  setText(info, explain(lastDeath));
  drawScreen(screens[0].canvas, background, lastDeath, me, shooter, tick);
  drawScreen(screens[1].canvas, background, lastDeath, shooter, me, tick);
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
