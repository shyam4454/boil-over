// Writes shared/movement-cases.csv: random button presses and the exact result of each step.
// Run this again after you change client/movement.js:  node tools/make-cases.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { step, newPlayer } from '../client/movement.js';

let seed = 0;
const random = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) | 0;
  return (seed >>> 16) & 0x7fff;
};

const lines = ['round,step,buttons,x,y,vx,vy,water,onGround,facing,reload'];
for (let round = 1; round <= 4; round++) {
  seed = round * 77;
  const p = newPlayer();
  let buttons = 0;
  for (let i = 1; i <= 1000; i++) {
    if (i % 12 === 1) buttons = random() % 32;
    step(p, buttons);
    lines.push([round, i, buttons, p.x, p.y, p.vx, p.vy, p.water, p.onGround, p.facing, p.reload].join(','));
  }
}
mkdirSync(new URL('../shared/', import.meta.url), { recursive: true });
writeFileSync(new URL('../shared/movement-cases.csv', import.meta.url), lines.join('\n') + '\n');
console.log(`Wrote ${lines.length - 1} steps`);
