// Runs the game in the browser: reads the controls, moves time forward and draws.
import { DT, WIDTH, HEIGHT, SMALL_KITCHEN, LEFT, RIGHT, FLY, DOWN, SHOOT } from './movement.js';
import { drawKitchen, WORLD_HEIGHT, THUMB_SPACE } from './kitchen.js';
import { drawKettle } from './kettle.js';
import { Effects } from './effects.js';
import { drawArrows } from './arrows.js';
import { drawItems } from './items.js';
import { drawStove } from './stove.js';
import { drawClockHands } from './clock.js';
import { demoWorld } from './demo.js';
import { showScores, showGoal, showBanner, isNearEnd } from './scene.js';
import { noticeFor } from './notice.js';
import { showResults, replayBit } from './results.js';
import { OwnShots } from './own-shots.js';
import { skyAt, drawRain } from './windows.js';
import { drawJars } from './jars.js';
import { drawMicrowaveLight } from './microwave.js';
import { SWITCH } from './weapon-bag.js';
import { showWeapons, switchBit } from './weapon-bar.js';
import { drawTapWater } from './tap-water.js';
import { recordWorld, showDeathReplay, forgetDeaths } from './death-replay.js';
import { net, connect, disconnect, sendButtons } from './net.js';
import { playSounds } from './sound.js';
import { updateMusic } from './music.js';
import { startThumb, moveThumb, endThumb, releaseThumb, thumbBits, showShooting, showThumbHelp } from './touch-controls.js';
import './full-screen.js';
import { startMenu, showRefused, isMenuOpen } from './menu.js';
import { Prediction } from './prediction.js';
import { drawBeside } from './spacing.js';
import { Snapshots, NO_WORLD } from './snapshots.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const menuWords = document.querySelector('.menu-words');
const hasTouchScreen = matchMedia('(pointer: coarse)');
const isSidewaysPhone = matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 500px)');
const isUprightPhone = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 600px)');
const statusText = document.getElementById('status');
const waterBar = document.getElementById('fill');

// ---- controls

const BUTTON_FOR_KEY = {
  KeyA: LEFT, ArrowLeft: LEFT,
  KeyD: RIGHT, ArrowRight: RIGHT,
  KeyW: FLY, ArrowUp: FLY, Space: FLY,
  KeyS: DOWN, ArrowDown: DOWN,
  KeyQ: SWITCH,
  KeyF: SHOOT, KeyJ: SHOOT, Enter: SHOOT,
};

const LEFT_MOUSE_BUTTON = 0;

const heldKeys = new Set();
const shootPointers = new Set();   // the ids of the fingers or mouse that shoot

function releaseControls() {
  heldKeys.clear();
  releaseThumb();
  shootPointers.clear();
  showShooting(false);
  // A hidden page stops drawing, so the loop may not run again. Without this step, the server
  // would never hear that we let go, and the kettle would keep flying.
  if (net.online) runStep();
}

function startPointer(event) {
  if (event.button !== LEFT_MOUSE_BUTTON) return;   // a finger is always 0 too
  const box = canvas.getBoundingClientRect();
  const isRightSide = event.clientX - box.left > box.width / 2;
  if (event.pointerType === 'mouse' || isRightSide) {
    shootPointers.add(event.pointerId);
    showShooting(true);
    return;
  }
  startThumb(event);
}

function endPointer(event) {
  endThumb(event.pointerId);
  shootPointers.delete(event.pointerId);
  showShooting(shootPointers.size > 0);
}

addEventListener('keydown', event => {
  if (!BUTTON_FOR_KEY[event.code] || isMenuOpen()) return;   // in the menu, W is a letter of your name
  if (event.ctrlKey || event.altKey || event.metaKey) return;   // Ctrl+F and others belong to the browser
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
  let buttons = replayBit() | switchBit() | thumbBits();
  for (const key of heldKeys) buttons |= BUTTON_FOR_KEY[key];
  if (shootPointers.size > 0) buttons |= SHOOT;
  return buttons;
}

// ---- drawing the world

const NAME_COLOUR = '#FFF7E3';
const MY_NAME_COLOUR = '#FFC93C';   // so that you find yourself quickly
const WIDEST_BACKGROUND = 8000;     // pixels. Phones and tablets refuse a much larger picture.
const RESIZE_PAUSE = 200;           // milliseconds
const LONGEST_CAMERA_MOVE = 1000;   // world units. For more than this, jump.
// A phone on its side is very wide and low, so without this the kettles look small.
// Then the camera also follows you up and down.
const SIDEWAYS_ZOOM = 1.3;
const HEIGHT_ON_SCREEN = 0.38;   // you are a little above the middle, so that you see the floor from a shelf
const CAMERA_FOLLOW = 0.12;   // the part of the remaining distance that the camera moves in one step

let scale = 1;           // screen pixels for one unit in the world
let background = null;   // the kitchen, drawn once and then copied, which is much faster
let drawnSky = null;     // the sky in that picture
let drawnHeight = WORLD_HEIGHT;   // more on an upright phone, which shows taller cupboards
let drawnWidth = SMALL_KITCHEN;   // how much of the kitchen is in it
let cameraX = 0;
let cameraY = 0;
let backgroundTimer = null;

function resize() {
  const box = canvas.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;   // nothing can be drawn while the page is hidden
  const pixelRatio = Math.min(2, devicePixelRatio || 1);   // more than 2 costs time and looks the same
  canvas.width = Math.round(box.width * pixelRatio);
  canvas.height = Math.round(box.height * pixelRatio);
  const heightBefore = drawnHeight;
  drawnHeight = isUprightPhone.matches ? WORLD_HEIGHT + THUMB_SPACE : WORLD_HEIGHT;
  const isZoomedIn = isSidewaysPhone.matches && !isMenuOpen();
  scale = canvas.height / drawnHeight * (isZoomedIn ? SIDEWAYS_ZOOM : 1);
  if (!isZoomedIn) cameraY = 0;

  // The size changes many times while a phone hides its address bar. The old picture still fits,
  // only a little less sharp, so wait for the end before we draw the whole kitchen again.
  clearTimeout(backgroundTimer);
  const stillFits = background && drawnHeight === heightBefore;   // not after you turn a phone
  if (stillFits) backgroundTimer = setTimeout(makeBackground, RESIZE_PAUSE);
  else makeBackground();
}

function makeBackground() {
  background = document.createElement('canvas');
  const backgroundScale = Math.min(scale, WIDEST_BACKGROUND / drawnWidth);
  background.width = Math.round(drawnWidth * backgroundScale);
  background.height = Math.round(drawnHeight * backgroundScale);
  const backgroundContext = background.getContext('2d');
  backgroundContext.scale(backgroundScale, backgroundScale);
  drawnSky = skyAt(new Date());
  drawKitchen(backgroundContext, drawnSky, drawnHeight);
}

function moveCamera(player, elapsed) {
  const viewWidth = canvas.width / scale;
  const viewHeight = canvas.height / scale;
  const centredX = player.x + WIDTH / 2 - viewWidth / 2;
  const wantedY = player.y + HEIGHT / 2 - viewHeight * HEIGHT_ON_SCREEN;
  const targetX = Math.max(0, Math.min(player.kitchenWidth - viewWidth, centredX));
  const targetY = Math.max(0, Math.min(drawnHeight - viewHeight, wantedY));   // 0 if the whole height is on the screen
  const isFarAway = Math.abs(targetX - cameraX) > LONGEST_CAMERA_MOVE;   // you went through a microwave
  const part = isFarAway ? 1 : 1 - (1 - CAMERA_FOLLOW) ** (elapsed / DT);   // the same speed on every screen
  cameraX += (targetX - cameraX) * part;
  cameraY += (targetY - cameraY) * part;
}

function drawBackground({ brokenJars, kitchenWidth }) {
  const now = new Date();
  const hasNewWidth = kitchenWidth !== drawnWidth;   // the old kitchen has just opened or closed
  drawnWidth = kitchenWidth;
  if (hasNewWidth || skyAt(now) !== drawnSky) makeBackground();
  const shake = effects.shake();
  const offsetX = Math.round((shake.x - cameraX) * scale);
  const offsetY = Math.round((shake.y - cameraY) * scale);
  context.setTransform(1, 0, 0, 1, 0, 0);   // the background is already in screen pixels
  context.clearRect(0, 0, canvas.width, canvas.height);   // a shake leaves a thin strip empty
  // Copy only the part that is on the screen. The whole kitchen is several times wider.
  const ratio = background.height / (drawnHeight * scale);   // background pixels for one screen pixel
  context.drawImage(
    background,
    -offsetX * ratio, -offsetY * ratio, canvas.width * ratio, canvas.height * ratio,
    0, 0, canvas.width, canvas.height,
  );
  context.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  if (!prefersStillPicture.matches) {
    drawRain(context, now, { left: cameraX, right: cameraX + canvas.width / scale });
  }
  drawClockHands(context, now);
  effects.lamps.draw(context);
  drawJars(context, brokenJars);
}

// labelOf(player) returns { name, nameColour }
function drawThings(players, shots, labelOf) {
  effects.timeTravel.draw(context);
  effects.drawShots(context, shots);
  for (const player of players) {
    const lidPush = effects.lidPushOf(player.id);
    const { x, y, size } = effects.timeTravel.placeOf(player);
    drawKettle(context, { ...player, x, y }, { ...labelOf(player), lidPush, size });
  }
  effects.drawParticles(context);
  effects.drawTexts(context);
}

// ---- the picture behind the start screen

// The words are on the left of a wide screen and at the bottom of a tall one.
// The kettles fight in the part that is free. The result is a part of the whole screen, from 0 to 1.
function freePartBesideMenu() {
  if (hasTouchScreen.matches) return freePartOnTouchScreen();
  const isWide = canvas.width > canvas.height;
  return isWide
    ? { x: 0.58, y: 0.1, width: 0.42, height: 0.75, zoom: 1.7 }
    : { x: 0, y: 0.04, width: 1, height: 0.34, zoom: 1.3 };
}

const MENU_SHADOW = 40;      // pixels. The dark edge around the words of the start screen, see style.css.
const FIGHT_HEIGHT = 130;    // world units that a kettle needs with its steam, while it flies up and down

// A phone has little space, so measure what the words really leave free.
function freePartOnTouchScreen() {
  const screen = canvas.getBoundingClientRect();
  const words = menuWords.getBoundingClientRect();
  if (screen.width > screen.height) {
    const x = (words.right + MENU_SHADOW - screen.left) / screen.width;
    return { x, y: 0.1, width: 1 - x, height: 0.75, zoom: 1.7 };
  }
  const freeHeight = Math.max(MENU_SHADOW, words.top - screen.top - MENU_SHADOW);
  const zoomThatFits = freeHeight / (FIGHT_HEIGHT * screen.height / drawnHeight);
  const largestZoom = 1.3 * drawnHeight / WORLD_HEIGHT;   // the same size with and without taller cupboards
  return { x: 0, y: 0, width: 1, height: freeHeight / screen.height, zoom: Math.min(largestZoom, zoomThatFits) };
}

function drawStartScreen(now, elapsed) {
  const seconds = prefersStillPicture.matches ? 0.25 : now / 1000;
  const { x, y, width, height, zoom } = freePartBesideMenu();
  const demoScale = scale * zoom;   // these kettles are larger than in the game
  const viewWidth = canvas.width / demoScale;
  const viewHeight = canvas.height / demoScale;
  const area = { x: x * viewWidth, y: y * viewHeight, width: width * viewWidth, height: height * viewHeight };
  const world = demoWorld(seconds, area);

  effects.update(world.players, world, elapsed, null);
  drawBackground(NO_WORLD);
  context.setTransform(demoScale, 0, 0, demoScale, 0, 0);
  drawThings(world.players, world.shots, () => ({ name: '' }));
}

function statusMessage(playerCount) {
  switch (net.status) {
    case 'online': return isPractising ? 'Practising alone' : `Online, ${playerCount} playing`;
    case 'connecting': return 'Joining';
    case 'lost': return 'Connection lost. Trying again';
    default: return 'Playing alone';
  }
}

const LOW_WATER = 25;   // percent

function drawHeader(players, me) {
  waterBar.style.transform = `scaleX(${me.water / 100})`;
  waterBar.classList.toggle('low', me.water < LOW_WATER);
  statusText.textContent = statusMessage(players.length);
  statusText.dataset.on = net.online;
}

// ---- the loop: exactly 60 steps a second, however fast the screen is

const LONGEST_GAP = 0.1;   // seconds. After a long pause, do not try to catch up on all of it.

const prediction = new Prediction();   // your kettle, online or alone
const ownShots = new OwnShots();
const snapshots = new Snapshots();      // everyone else
const prefersStillPicture = matchMedia('(prefers-reduced-motion: reduce)');
const effects = new Effects({ canShake: () => !prefersStillPicture.matches });
let lastFrameTime = 0;
let wasMenuOpen = false;
let myName = '';
let isPractising = false;   // alone in a room, so there is nobody to wait for
let unusedTime = 0;   // seconds that have passed but have not been played yet

function runStep() {
  const buttons = readButtons();
  if (net.online) {
    sendButtons(buttons);
    prediction.playOnline(buttons);
  } else {
    prediction.playAlone(buttons);
  }
  flyOwnShots();
}

// What a hit does to you is shown at the same late moment as the shot that hit you.
// Otherwise you would lose heat before the shot reaches you.
const SHOWN_LATE = ['heat', 'knockedOut', 'knockedOutBy', 'frozen', 'flipped', 'bubble', 'blind', 'lid'];

function showHitsLate(me, world) {
  const lateMe = world.players.find(player => player.id === me.id);
  if (!lateMe) return;
  for (const key of SHOWN_LATE) me[key] = lateMe[key];
}

function flyOwnShots() {
  const me = { ...prediction.player, id: net.myId ?? 0 };
  const world = net.online ? snapshots.world(me) : NO_WORLD;
  if (world.winnerId !== 0) {   // nobody can shoot between two rounds
    ownShots.clear();
    return;
  }
  ownShots.step(me, prediction.inputsSent, world.players.filter(player => player.id !== me.id));
}

function startOnline() {
  showThumbHelp();
  ownShots.clear();
  prediction.start();
  snapshots.clear();
  forgetDeaths();
}

function receiveWorld(world) {
  snapshots.add(world);
  recordWorld(world, net.myId);
  const me = world.players.find(player => player.id === net.myId);
  if (!me) return;
  prediction.correct(me, world);
  myName = me.name;   // the server may have cleaned it
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(LONGEST_GAP, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (!background) return;   // the first resize has not happened yet
  if (isMenuOpen() !== wasMenuOpen) {   // the start screen has another scale
    wasMenuOpen = isMenuOpen();
    effects.clear();
    resize();
  }
  if (wasMenuOpen) drawStartScreen(now, elapsed);
  else playFrame(elapsed);
}

function playFrame(elapsed) {
  unusedTime += elapsed;
  while (unusedTime >= DT) {
    unusedTime -= DT;
    runStep();
  }
  snapshots.advance(elapsed);

  const part = unusedTime / DT;
  const me = { ...prediction.drawnPlayer(part), id: net.myId ?? 0, name: myName };
  const world = net.online ? snapshots.world(me) : NO_WORLD;
  showHitsLate(me, world);
  const others = drawBeside(me, world.players.filter(player => player.id !== me.id), prediction.everyone);
  const players = [...others, me];   // you are last, so that you are drawn in front
  moveCamera(me, elapsed);
  const shots = ownShots.mixWith(world.shots, me.id, part);
  effects.update(players, { ...world, shots }, elapsed, me.id);
  const seconds = performance.now() / 1000;
  drawBackground(world);
  drawMicrowaveLight(context, me.microwaveWait, seconds);
  drawStove(context, world.stove, seconds);
  drawItems(context, world.items, seconds);
  effects.timeTravel.drawTunnel(context, { x: cameraX, width: canvas.width / scale, height: drawnHeight });
  drawThings(players, shots, player => ({
    name: player.name,
    nameColour: player === me ? MY_NAME_COLOUR : NAME_COLOUR,
  }));
  drawTapWater(context, players, seconds);
  drawArrows(context, others, { x: cameraX, y: cameraY, width: canvas.width / scale, height: canvas.height / scale });
  drawHeader(players, me);
  showWeapons(me);
  showScores(players, world.pointsToWin, me.id);
  showGoal(world, isPractising ? 0 : world.players.length);
  showBanner(players, me, noticeFor(world, seconds));
  showResults(players, world, me.id);
  showDeathReplay({ picture: background, height: drawnHeight }, seconds, { isKnockedOut: me.knockedOut, isRoundOver: world.winnerId !== 0 });
  playSounds(players, world.winnerId, me);
  updateMusic({ isPlaying: world.winnerId === 0, isNearEnd: isNearEnd(world) });
}

new ResizeObserver(resize).observe(canvas);
startMenu({
  joinRoom(roomCode, name, options) {
    myName = name;
    isPractising = options.isPractising;
    connect(roomCode, name, { onWelcome: startOnline, onWorld: receiveWorld, onRefused: showRefused });
  },
  practiseOffline(name) {
    myName = name;
    showThumbHelp();
    prediction.start();
    ownShots.clear();
  },
  endGame() {
    releaseControls();
    disconnect();
    snapshots.clear();
    showResults([], NO_WORLD, 0);   // forget the last round
    forgetDeaths();
  },
});
requestAnimationFrame(now => {
  lastFrameTime = now;
  frame(now);
});
