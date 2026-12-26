// The bar with the weapons that you carry. Q switches, and on a phone you tap the bar.
import { drawItemIcon } from './items.js';
import { carriedWeapons, SWITCH } from './weapon-bag.js';

const SLOTS = 4;            // the normal shot and three special weapons
const SLOT_WIDTH = 46;
const HEIGHT = 54;
const SHARPNESS = 2;        // canvas pixels for one CSS pixel
const STEPS_HELD = 4;       // a tap counts as held for a moment, so that the server cannot miss it
const TICKS_PER_SECOND = 60;

const bar = document.getElementById('weapons');
const canvas = document.getElementById('weapons-picture');
const context = canvas.getContext('2d');
canvas.width = SLOTS * SLOT_WIDTH * SHARPNESS;
canvas.height = HEIGHT * SHARPNESS;

let stepsLeft = 0;
let drawnText = '';   // what is on the bar now, because drawing it again in each frame is a waste

bar.addEventListener('pointerdown', event => {
  event.preventDefault();   // keeps the focus on the game, so that the keys still work
  stepsLeft = STEPS_HELD;
});

// Call this once for each step.
export function switchBit() {
  if (stepsLeft === 0) return 0;
  stepsLeft--;
  return SWITCH;
}

// Some weapons have a number of shots. For the others, the time counts.
function amountOf({ weapon, ticks, shots }) {
  if (weapon === 'DROP') return '';
  return shots > 0 ? `×${shots}` : `${Math.ceil(ticks / TICKS_PER_SECOND)}s`;
}

function drawSlot(slot, i, isInHand) {
  const x = i * SLOT_WIDTH;
  context.fillStyle = isInHand ? 'rgba(255,201,60,0.3)' : 'rgba(255,247,227,0.1)';
  context.strokeStyle = isInHand ? '#FFC93C' : 'rgba(255,247,227,0.3)';
  context.lineWidth = isInHand ? 3 : 1.5;
  context.beginPath();
  context.roundRect(x + 2, 2, SLOT_WIDTH - 4, HEIGHT - 4, 9);
  context.fill();
  context.stroke();
  if (!slot) return;
  const text = amountOf(slot);
  context.globalAlpha = isInHand ? 1 : 0.7;
  drawItemIcon(context, slot.weapon, x + SLOT_WIDTH / 2, text ? 20 : 27, 0.72);
  context.fillStyle = '#FFF7E3';
  context.font = '800 13px system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText(text, x + SLOT_WIDTH / 2, HEIGHT - 6);
  context.globalAlpha = 1;
}

// Call this once for each frame.
export function showWeapons(me) {
  const carried = carriedWeapons(me);
  bar.hidden = carried.length === 1;   // nothing to choose from
  if (bar.hidden) return;
  const text = carried.map(slot => slot.weapon + amountOf(slot)).join() + me.weapon;
  if (text === drawnText) return;
  drawnText = text;
  context.setTransform(SHARPNESS, 0, 0, SHARPNESS, 0, 0);
  context.clearRect(0, 0, SLOTS * SLOT_WIDTH, HEIGHT);
  for (let i = 0; i < SLOTS; i++) drawSlot(carried[i], i, carried[i]?.weapon === me.weapon);
}
