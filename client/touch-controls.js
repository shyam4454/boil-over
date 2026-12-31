// The thumbs on a touch screen. The left one flies the kettle and the right one shoots.
// The pictures only show where to press, and disappear after a few seconds.
// The whole left and right side of the kitchen works, with or without them.
import { LEFT, RIGHT, FLY, DOWN } from './movement.js';

// How far, in pixels, a thumb must move before it counts.
// Down needs more, so that a player does not drop through a shelf by accident.
const THUMB_SIDEWAYS = 12;
const THUMB_UP = 16;
const THUMB_DOWN = 34;

// A thumb that goes further than this pulls the centre of the stick along.
// So it never has a long way back when the player wants to turn.
const REACH_SIDEWAYS = 20;
const REACH_UP = 26;
const REACH_DOWN = 42;

const KNOB_TRAVEL = 1.5;   // the knob moves more than the thumb, so that you can see it beside your finger

const stick = document.getElementById('stick');
const knob = document.getElementById('stick-knob');
const shootButton = document.getElementById('shoot');

const SECONDS_OF_HELP = 5;   // how long the pictures show at the start of a game

let helpTimer = null;
let thumb = null;   // the finger that flies the kettle, or null

function limit(value, lowest, highest) {
  return Math.max(lowest, Math.min(highest, value));
}

// How far the thumb is from the centre of the stick
function thumbOffset() {
  return { x: thumb.x - thumb.centreX, y: thumb.y - thumb.centreY };
}

function drawStick() {
  stick.classList.toggle('held', thumb !== null);
  if (!thumb) {
    // Without these, style.css puts the stick back into its corner
    stick.style.left = '';
    stick.style.top = '';
    knob.style.transform = '';
    return;
  }
  const box = stick.parentElement.getBoundingClientRect();
  stick.style.left = `${thumb.centreX - box.left - stick.offsetWidth / 2}px`;
  stick.style.top = `${thumb.centreY - box.top - stick.offsetHeight / 2}px`;
  const { x, y } = thumbOffset();
  knob.style.transform = `translate(${x * KNOB_TRAVEL}px, ${y * KNOB_TRAVEL}px)`;
}

export function startThumb({ pointerId, clientX, clientY }) {
  if (thumb) return;   // a second finger on the left does nothing
  thumb = { id: pointerId, centreX: clientX, centreY: clientY, x: clientX, y: clientY };
  drawStick();
}

export function moveThumb({ pointerId, clientX, clientY }) {
  if (thumb?.id !== pointerId) return;
  thumb.x = clientX;
  thumb.y = clientY;
  thumb.centreX = limit(thumb.centreX, clientX - REACH_SIDEWAYS, clientX + REACH_SIDEWAYS);
  thumb.centreY = limit(thumb.centreY, clientY - REACH_DOWN, clientY + REACH_UP);
  drawStick();
}

export function endThumb(pointerId) {
  if (thumb?.id === pointerId) releaseThumb();
}

export function releaseThumb() {
  thumb = null;
  drawStick();
}

// The buttons that the thumb holds, as one number
export function thumbBits() {
  if (!thumb) return 0;
  const { x, y } = thumbOffset();
  let buttons = 0;
  if (x < -THUMB_SIDEWAYS) buttons |= LEFT;
  if (x > THUMB_SIDEWAYS) buttons |= RIGHT;
  if (y < -THUMB_UP) buttons |= FLY;
  if (y > THUMB_DOWN) buttons |= DOWN;
  return buttons;
}

// Call this when a game starts.
export function showThumbHelp() {
  clearTimeout(helpTimer);
  setThumbHelpVisible(true);
  helpTimer = setTimeout(() => setThumbHelpVisible(false), SECONDS_OF_HELP * 1000);
}

function setThumbHelpVisible(isVisible) {
  for (const picture of [stick, shootButton]) picture.classList.toggle('faded', !isVisible);
}

export function showShooting(isShooting) {
  shootButton.classList.toggle('held', isShooting);
}
