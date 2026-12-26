// The picture when a lid sends a shot back: the lid is pushed forward, a star flashes and sparks fly forward.
//
// The server decides what a lid blocks. This only shows it.

const SECONDS = 0.35;
const STAR_POINTS = 8;
const SPARKS = 9;
const FULL_CIRCLE = Math.PI * 2;

function drawStar(context, radius, colour) {
  context.fillStyle = colour;
  context.beginPath();
  for (let i = 0; i < STAR_POINTS * 2; i++) {
    const angle = i / (STAR_POINTS * 2) * FULL_CIRCLE;
    const length = i % 2 === 0 ? radius : radius * 0.4;
    context.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
  }
  context.closePath();
  context.fill();
}

// Two curved waves that leave the lid in the direction of the returned shot
function drawWaves(context, part) {
  context.strokeStyle = '#FFFFFF';
  context.lineWidth = 7 * (1 - part);
  for (const start of [16, 34]) {
    context.beginPath();
    context.arc(0, 0, start + part * 60, -Math.PI / 3, Math.PI / 3);
    context.stroke();
  }
}

function drawSparks(context, part) {
  context.strokeStyle = '#FFC93C';
  context.lineWidth = 4 * (1 - part);
  context.lineCap = 'round';
  context.beginPath();
  for (let i = 0; i < SPARKS; i++) {
    const angle = (i / (SPARKS - 1) - 0.5) * Math.PI * 0.9;
    const reach = 60 + (i % 3) * 25;   // not all of the same length
    const from = part * reach;
    const to = from + 18 * (1 - part);
    context.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
    context.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
  }
  context.stroke();
}

export class LidBlocks {
  constructor() {
    this.clear();
  }

  clear() {
    this.list = [];
  }

  // direction is where the shot flies now: -1 is left, 1 is right
  add(playerId, x, y, direction) {
    this.list = this.list.filter(block => block.playerId !== playerId);
    this.list.push({ playerId, x, y, direction, age: 0 });
  }

  update(seconds) {
    for (const block of this.list) block.age += seconds;
    this.list = this.list.filter(block => block.age < SECONDS);
  }

  // How far the lid of this player is pushed forward: 1 at the hit, then down to 0.
  pushOf(playerId) {
    const block = this.list.find(({ playerId: id }) => id === playerId);
    return block ? (1 - block.age / SECONDS) ** 2 : 0;
  }

  draw(context) {
    for (const { x, y, direction, age } of this.list) {
      const part = age / SECONDS;
      context.save();
      context.translate(x, y);
      context.scale(direction, 1);
      context.globalAlpha = 1 - part;
      drawStar(context, 46 * (1 - part * 0.5), '#FFC93C');
      drawStar(context, 28 * (1 - part * 0.5), '#FFFFFF');
      drawWaves(context, part);
      drawSparks(context, part);
      context.restore();
    }
  }
}
