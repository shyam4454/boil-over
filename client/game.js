// Runs the game in the browser: reads the controls, moves time forward and draws.
// You do not need to change this file yet.
import { DT, WIDTH, HEIGHT, WORLD_WIDTH, SPEED, RELOAD_STEPS, LEFT, RIGHT, FLY, DOWN, SHOOT } from './movement.js';
import { drawKitchen, WORLD_HEIGHT } from './kitchen.js';
import { drawShots, drawMuzzlePuff, drawHeat, drawBoilOver, playerName, showScores, showBanner } from './scene.js';
import { net, connect, sendButtons } from './net.js';
import { playSounds } from './sound.js';
import { startMenu, showRefused } from './menu.js';
import { Prediction } from './prediction.js';
import { Snapshots } from './snapshots.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const statusText = document.getElementById('status');
const waterBar = document.getElementById('fill');

const FULL_CIRCLE = Math.PI * 2;

// ---- controls

const BUTTON_FOR_KEY = {
  KeyA: LEFT, ArrowLeft: LEFT,
  KeyD: RIGHT, ArrowRight: RIGHT,
  KeyW: FLY, ArrowUp: FLY, Space: FLY,
  KeyS: DOWN, ArrowDown: DOWN,
  KeyF: SHOOT, KeyJ: SHOOT, Enter: SHOOT,
};

// How far, in pixels, a thumb must move before it counts.
// Down needs more, so that a player does not drop through a shelf by accident.
const THUMB_SIDEWAYS = 14;
const THUMB_UP = 16;
const THUMB_DOWN = 34;

const heldKeys = new Set();
let thumb = null;         // the finger on the left side, which flies the kettle, or null
let shootPointer = null;  // the id of the finger or mouse that shoots, or null

function releaseControls() {
  heldKeys.clear();
  thumb = null;
  shootPointer = null;
  // A hidden page stops drawing, so the loop may not run again. Without this step, the server
  // would never hear that we let go, and the kettle would keep flying.
  if (net.online) runStep();
}

function startPointer(event) {
  const box = canvas.getBoundingClientRect();
  const isRightSide = event.clientX - box.left > box.width / 2;
  if (event.pointerType === 'mouse' || isRightSide) {
    shootPointer = event.pointerId;
    return;
  }
  if (thumb) return;
  thumb = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    x: event.clientX,
    y: event.clientY,
  };
}

function moveThumb(event) {
  if (thumb?.id !== event.pointerId) return;
  thumb.x = event.clientX;
  thumb.y = event.clientY;
}

function endPointer(event) {
  if (thumb?.id === event.pointerId) thumb = null;
  if (shootPointer === event.pointerId) shootPointer = null;
}

addEventListener('keydown', event => {
  if (!BUTTON_FOR_KEY[event.code]) return;
  if (event.target instanceof HTMLButtonElement) return;   // Space must press the button, not fly
  heldKeys.add(event.code);
  event.preventDefault();   // stops Space and the arrow keys from scrolling the page
});
addEventListener('keyup', event => heldKeys.delete(event.code));
// If the window loses focus, we never hear the key go up, so let go of everything.
addEventListener('blur', releaseControls);
canvas.addEventListener('pointerdown', startPointer);
canvas.addEventListener('pointermove', moveThumb);
// On the whole page, because a finger or mouse can be lifted outside the kitchen
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);

// Returns all held buttons as one number. Each button is one bit, and |= switches it on.
function readButtons() {
  let buttons = 0;
  for (const key of heldKeys) buttons |= BUTTON_FOR_KEY[key];
  if (thumb) {
    const movedX = thumb.x - thumb.startX;
    const movedY = thumb.y - thumb.startY;
    if (movedX < -THUMB_SIDEWAYS) buttons |= LEFT;
    if (movedX > THUMB_SIDEWAYS) buttons |= RIGHT;
    if (movedY < -THUMB_UP) buttons |= FLY;
    if (movedY > THUMB_DOWN) buttons |= DOWN;
  }
  if (shootPointer !== null) buttons |= SHOOT;
  return buttons;
}

// ---- drawing a kettle

const KETTLE_COLOURS = ['#FFC93C', '#FF6A3D', '#6CB8E8', '#F4EBD2', '#A8E06B', '#D9A0E8'];
const KETTLE_OUTLINE = '#221C18';
const KETTLE_SCALE = 0.56;   // the picture below is larger than a kettle in the world
const MAX_TILT = 0.2;        // radians, at top speed

const BODY = new Path2D('M22 102C14 68 28 44 60 44C92 44 106 68 98 102Z');
const SPOUT = new Path2D('M88 68L116 44L126 53L99 90Z');
const HANDLE = new Path2D('M34 46C32 6 88 6 86 46');
const LID = new Path2D('M38 47C44 40 76 40 82 47Z');

function fillCircle(x, y, radius) {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
}

// Four puffs below the kettle. Each one is larger and fainter than the one before.
function drawSteam() {
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? -5 : 5;
    context.fillStyle = `rgba(255,255,255,${0.8 - i * 0.18})`;
    fillCircle(side, 8 + i * 13, 7 + i * 1.5);
  }
}

function drawLabel(label) {
  context.fillStyle = '#FFF7E3';
  context.textAlign = 'center';
  context.font = '800 17px system-ui, sans-serif';
  context.fillText(label, 0, -66);
}

function drawEye(x) {
  context.fillStyle = '#FFF';
  context.beginPath();
  context.ellipse(x, 72, 9.5, 12, 0, 0, FULL_CIRCLE);
  context.fill();
  context.fillStyle = KETTLE_OUTLINE;
  fillCircle(x + 3.5, 73, 5);
}

function drawKettleBody(colour) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = KETTLE_OUTLINE;
  context.lineWidth = 9;
  context.stroke(HANDLE);

  context.lineWidth = 4;
  context.fillStyle = colour;
  for (const part of [SPOUT, BODY]) {
    context.fill(part);
    context.stroke(part);
  }

  context.fillStyle = KETTLE_OUTLINE;
  context.fill(LID);
  fillCircle(60, 37, 7);   // the knob on the lid
  context.beginPath();
  context.roundRect(18, 98, 84, 12, 6);   // the base
  context.fill();

  drawEye(63);
  drawEye(85);
}

function drawPlayer(player, label) {
  const colour = KETTLE_COLOURS[player.id % KETTLE_COLOURS.length];
  const isFlying = (player.buttons & FLY) !== 0 && player.water > 0;

  if (player.knockedOut) {
    drawBoilOver(context, player.x + WIDTH / 2, player.y + HEIGHT / 2);
    return;
  }

  context.save();
  if (player.safe) context.globalAlpha = 0.5;   // see-through while it cannot be hit
  context.translate(player.x + WIDTH / 2, player.y + HEIGHT);   // (0, 0) is now between its feet
  if (isFlying) drawSteam();
  drawLabel(label);
  drawHeat(context, player.heat);
  const puffStrength = player.reload / RELOAD_STEPS;
  if (puffStrength > 0) drawMuzzlePuff(context, player.facing * 40, -HEIGHT / 2, puffStrength);

  // Lean around the middle of the kettle, not around its feet
  context.translate(0, -HEIGHT / 2);
  context.rotate(player.vx / SPEED * MAX_TILT);
  context.translate(0, HEIGHT / 2);

  // A negative width turns the picture round. (60, 110) is the bottom centre of the picture.
  context.scale(player.facing * KETTLE_SCALE, KETTLE_SCALE);
  context.translate(-60, -110);
  drawKettleBody(colour);
  context.restore();
}

// ---- drawing the world

const CAMERA_FOLLOW = 0.12;   // the part of the remaining distance that the camera moves each frame

let scale = 1;           // screen pixels for one unit in the world
let background = null;   // the kitchen, drawn once and then copied, which is much faster
let cameraX = 0;

function resize() {
  const box = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(2, devicePixelRatio || 1);   // more than 2 costs time and looks the same
  canvas.width = Math.round(box.width * pixelRatio);
  canvas.height = Math.round(box.height * pixelRatio);
  scale = canvas.height / WORLD_HEIGHT;

  background = document.createElement('canvas');
  background.width = Math.round(WORLD_WIDTH * scale);
  background.height = canvas.height;
  const backgroundContext = background.getContext('2d');
  backgroundContext.scale(scale, scale);
  drawKitchen(backgroundContext);
}

function moveCamera(player) {
  const viewWidth = canvas.width / scale;
  const centred = player.x + WIDTH / 2 - viewWidth / 2;
  const target = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, centred));
  cameraX += (target - cameraX) * CAMERA_FOLLOW;
}

function drawWorld(players, shots, me) {
  if (!background) return;   // the first resize has not happened yet
  moveCamera(me);
  const offsetX = -Math.round(cameraX * scale);
  context.setTransform(1, 0, 0, 1, 0, 0);   // the background is already in screen pixels
  context.drawImage(background, offsetX, 0);
  context.setTransform(scale, 0, 0, scale, offsetX, 0);
  for (const player of players) {
    drawPlayer(player, playerName(player, me.id));
  }
  drawShots(context, shots);
}

function statusMessage(playerCount) {
  switch (net.status) {
    case 'online': return `Online, ${playerCount} playing`;
    case 'connecting': return 'Joining';
    case 'lost': return 'Connection lost. Trying again';
    default: return 'Playing alone';
  }
}

function drawHeader(players, me) {
  waterBar.style.transform = `scaleX(${me.water / 100})`;
  statusText.textContent = statusMessage(players.length);
  statusText.dataset.on = net.online;
}

// ---- the loop: exactly 60 steps a second, however fast the screen is

const LONGEST_GAP = 0.1;   // seconds. After a long pause, do not try to catch up on all of it.

const prediction = new Prediction();   // your kettle, online or alone
const snapshots = new Snapshots();      // everyone else
const NO_WORLD = { players: [], shots: [], winnerId: 0 };   // while you are alone
let lastFrameTime = 0;
let unusedTime = 0;   // seconds that have passed but have not been played yet

function runStep() {
  const buttons = readButtons();
  if (net.online) {
    sendButtons(buttons);
    prediction.playOnline(buttons);
  } else {
    prediction.playAlone(buttons);
  }
}

function startOnline() {
  prediction.start();
  snapshots.clear();
}

function receiveWorld(world) {
  snapshots.add(world);
  const me = world.players.find(player => player.id === net.myId);
  if (me) prediction.correct(me);
}

function frame(now) {
  const elapsed = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  unusedTime += Math.min(LONGEST_GAP, elapsed);
  while (unusedTime >= DT) {
    unusedTime -= DT;
    runStep();
  }
  snapshots.advance(elapsed);

  const me = { ...prediction.drawnPlayer(), id: net.myId ?? 0 };
  const world = net.online ? snapshots.world() : NO_WORLD;
  const others = world.players.filter(player => player.id !== me.id);
  const players = [...others, me];   // you are last, so that you are drawn in front
  drawWorld(players, world.shots, me);
  drawHeader(players, me);
  showScores(players, me.id);
  showBanner(players, world.winnerId, me, me.id);
  playSounds(players, world.winnerId, me);
  requestAnimationFrame(frame);
}

new ResizeObserver(resize).observe(canvas);
startMenu(roomCode => connect(roomCode, {
  onWelcome: startOnline,
  onWorld: receiveWorld,
  onRefused: showRefused,
}));
requestAnimationFrame(now => {
  lastFrameTime = now;
  frame(now);
});
