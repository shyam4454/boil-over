// Writes shared/movement-cases.csv: random button presses and the exact result of each step.
// Run this again after you change client/movement.js:  node tools/make-cases.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { step, stepInBubble, newPlayer, SMALL_KITCHEN, WORLD_WIDTH } from '../client/movement.js';

let seed = 0;
const random = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) | 0;
  return (seed >>> 16) & 0x7fff;
};

// Rounds start in different parts of the kitchen, so that together they touch most of it
const START_PLACES = [400, 400, 400, 400, 2700, 3400, 1500, 760, 3140, 3700, 3700, 4500, 4950, 400, 2700];
const FIRST_ROUND_IN_LARGE_KITCHEN = 11;   // the round before it ends at the wall of the small one

const FIRST_HARD_ROUND = 14;   // flying uses more water
const HARD_WATER_USE = 1.4;

const lines = ['round,step,buttons,x,y,vx,vy,water,onGround,facing,reload,startX,inBubble,microwaveWait,kitchenWidth,waterUse'];

// The last part of every 250 steps is spent in a bubble
const isInBubble = i => i % 250 >= 170;
for (let round = 1; round <= START_PLACES.length; round++) {
  seed = round * 77;
  const startX = START_PLACES[round - 1];
  const p = { ...newPlayer(), x: startX };
  p.kitchenWidth = round < FIRST_ROUND_IN_LARGE_KITCHEN ? SMALL_KITCHEN : WORLD_WIDTH;
  if (round >= FIRST_HARD_ROUND) p.waterUse = HARD_WATER_USE;
  let buttons = 0;
  for (let i = 1; i <= 1000; i++) {
    if (i % 12 === 1) buttons = random() % 32;
    if (isInBubble(i)) stepInBubble(p, buttons);
    else step(p, buttons);
    lines.push([round, i, buttons, p.x, p.y, p.vx, p.vy, p.water, p.onGround, p.facing, p.reload, startX, isInBubble(i), p.microwaveWait, p.kitchenWidth, p.waterUse].join(','));
  }
}
mkdirSync(new URL('../shared/', import.meta.url), { recursive: true });
writeFileSync(new URL('../shared/movement-cases.csv', import.meta.url), lines.join('\n') + '\n');
console.log(`Wrote ${lines.length - 1} steps`);
