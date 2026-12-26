// Draws the items that stand in the kitchen. The server decides where they are and who gets them.

const FULL_CIRCLE = Math.PI * 2;
const OUTLINE = '#221C18';
const RADIUS = 20;   // the same as in Item.java
const DROP = new Path2D('M0 -11C6 -3 8 1 8 4A8 8 0 0 1 -8 4C-8 1 -6 -3 0 -11Z');

const TOAST = new Path2D('M-13 14L-13 -3C-19 -7 -15 -15 -8 -15L8 -15C15 -15 19 -7 13 -3L13 14Z');

// text is what a player reads after taking the item
export const ITEM_LOOKS = {
  WATER: { colour: '#7CC8EE', text: 'Full tank' },
  ICE: { colour: '#E8F7FF', text: 'Cooled down' },
  TRIPLE: { colour: '#FFC93C', text: 'Triple shot' },
  HEAVY: { colour: '#FF6A3D', text: 'Heavy shot' },
  BOUNCY: { colour: '#A8E06B', text: 'Bouncy shot' },
  JET: { colour: '#D9A0E8', text: 'Steam jet' },
  PEAS: { colour: '#7FD06B', text: 'Pea shooter' },
  GRAPES: { colour: '#CFA8EE', text: 'Grape bunch' },
  TOAST: { colour: '#F0D9A8', text: 'Toast launcher' },
  PAN: { colour: '#A9C3C7', text: 'Pan: face the shots' },
  FREEZE: { colour: '#BDEBFF', text: 'Ice cube: freeze somebody' },
  SOAP: { colour: '#C8F0E4', text: 'Soap: make somebody slip' },
  BUBBLE: { colour: '#9FE3F5', text: 'Bubble gun: trap, then shoot' },
  TACKS: { colour: '#FF8A8A', text: 'Thumb tacks: two hits each!' },
};

function drawDrop(context, x, y, scale, colour) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = colour;
  context.fill(DROP);
  context.restore();
}

function drawSnowflake(context) {
  context.strokeStyle = '#2F7FB5';
  context.lineWidth = 3.5;
  context.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3 + Math.PI / 6;
    context.moveTo(Math.cos(angle) * 11, Math.sin(angle) * 11);
    context.lineTo(-Math.cos(angle) * 11, -Math.sin(angle) * 11);
  }
  context.stroke();
}

// The path of something that bounces
function drawBounce(context) {
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(-13, -6);
  context.quadraticCurveTo(-8, -4, -5, 8);
  context.quadraticCurveTo(2, -14, 9, 8);
  context.stroke();
}

function drawJet(context) {
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3.5;
  context.beginPath();
  for (const y of [-6, 0, 6]) {
    context.moveTo(y === 0 ? -13 : -8, y);
    context.lineTo(y === 0 ? 13 : 7, y);
  }
  context.stroke();
}

function drawPeas(context) {
  context.fillStyle = '#2F6B2C';
  for (const x of [-10, 0, 10]) {
    context.beginPath();
    context.arc(x, 0, 5, 0, FULL_CIRCLE);
    context.fill();
  }
}

// One grape. Also the picture of a flying one.
export function drawGrape(context, x, y, radius) {
  context.fillStyle = '#7B3FB5';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
  context.stroke();
  context.fillStyle = '#D9B8F5';   // light on the top left
  context.beginPath();
  context.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.3, 0, FULL_CIRCLE);
  context.fill();
}

// Three rows of grapes under a small stem with a leaf
function drawGrapeCluster(context) {
  context.strokeStyle = '#5B3A1E';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, -8);
  context.lineTo(2, -16);
  context.stroke();
  context.fillStyle = '#4E9A45';
  context.beginPath();
  context.ellipse(8, -13, 7, 3.5, -0.4, 0, FULL_CIRCLE);
  context.fill();
  for (const [x, y] of [[-9, -5], [0, -6], [9, -5], [-5, 3], [5, 3], [0, 11]]) drawGrape(context, x, y, 5.5);
}

// Also the picture of a flying slice
export function drawToast(context, scale) {
  context.save();
  context.scale(scale, scale);
  context.fillStyle = '#D99A4E';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.fill(TOAST);
  context.stroke(TOAST);
  context.fillStyle = '#F6DFA9';
  context.scale(0.68, 0.68);
  context.fill(TOAST);
  context.restore();
}

function drawSmallPan(context) {
  context.strokeStyle = OUTLINE;
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(3, 3);
  context.lineTo(13, 13);
  context.stroke();
  context.fillStyle = OUTLINE;
  context.beginPath();
  context.arc(-3, -3, 9, 0, FULL_CIRCLE);
  context.fill();
}

// Also the picture of a flying ice cube. size is half of its width.
export function drawIceCube(context, size) {
  context.lineJoin = 'round';
  context.fillStyle = 'rgba(189,235,255,0.95)';
  context.strokeStyle = '#2F7FB5';
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(-size, -size, size * 2, size * 2, size * 0.3);
  context.fill();
  context.stroke();
  context.strokeStyle = '#FFFFFF';
  context.beginPath();
  context.moveTo(-size * 0.5, size * 0.1);
  context.lineTo(-size * 0.5, -size * 0.5);
  context.lineTo(size * 0.2, -size * 0.5);
  context.stroke();
}

// Also the picture of the soap on the ground. Its middle is at (0, 0).
export function drawSoap(context, scale) {
  context.save();
  context.scale(scale, scale);
  context.fillStyle = '#FF9EC4';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(-17, -8, 34, 20, 8);
  context.fill();
  context.stroke();
  context.fillStyle = '#FFD3E4';   // light on the top
  context.beginPath();
  context.roundRect(-11, -4, 22, 5, 2.5);
  context.fill();
  context.fillStyle = 'rgba(255,255,255,0.9)';
  context.lineWidth = 1.5;
  for (const [x, y, radius] of [[-10, -12, 5], [1, -15, 6.5], [11, -11, 4.5]]) {
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_CIRCLE);
    context.fill();
    context.stroke();
  }
  context.restore();
}

// Also the picture of a flying tack. Its point looks to the right.
export function drawTack(context, scale) {
  context.save();
  context.scale(scale, scale);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 6;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(18, 0);
  context.stroke();
  context.strokeStyle = '#DDE7E6';
  context.lineWidth = 2.5;
  context.stroke();
  context.fillStyle = '#E2353A';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  for (const [x, y, width, height] of [[-14, -5, 14, 10], [-1, -10, 5, 20], [-17, -8, 5, 16]]) {
    context.beginPath();
    context.roundRect(x, y, width, height, 2);
    context.stroke();
    context.fill();
  }
  context.restore();
}

// A soap bubble. Also the one around a trapped kettle and the flying one.
export function drawBubble(context, x, y, radius) {
  context.save();
  context.translate(x, y);
  context.fillStyle = 'rgba(190,240,255,0.22)';
  context.beginPath();
  context.arc(0, 0, radius, 0, FULL_CIRCLE);
  context.fill();
  context.lineWidth = Math.max(1.5, radius * 0.08);
  context.strokeStyle = 'rgba(235,252,255,0.95)';
  context.stroke();
  // Colours like on a real bubble
  for (const [colour, start] of [['rgba(255,140,200,0.8)', 0.3], ['rgba(140,255,200,0.8)', 1.2]]) {
    context.strokeStyle = colour;
    context.beginPath();
    context.arc(0, 0, radius * 0.86, start, start + 0.8);
    context.stroke();
  }
  context.fillStyle = 'rgba(255,255,255,0.9)';
  context.beginPath();
  context.ellipse(-radius * 0.42, -radius * 0.48, radius * 0.22, radius * 0.12, -0.7, 0, FULL_CIRCLE);
  context.fill();
  context.restore();
}

function drawBubbleGun(context) {
  context.fillStyle = '#FF7A59';
  context.strokeStyle = OUTLINE;
  context.lineWidth = 2.5;
  context.beginPath();
  context.roundRect(-14, -3, 17, 8, 3);   // the barrel
  context.roundRect(-13, 3, 6, 11, 2);    // the grip
  context.stroke();
  context.fill();
  for (const [x, y, radius] of [[8, -2, 5], [2, -11, 4], [12, -11, 3]]) {
    context.fillStyle = 'rgba(255,255,255,0.85)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_CIRCLE);
    context.fill();
    context.stroke();
  }
}

function drawPicture(context, kind) {
  if (kind === 'WATER') {
    drawDrop(context, 0, 1, 1.2, '#FFFFFF');
  } else if (kind === 'ICE') {
    drawSnowflake(context);
  } else if (kind === 'HEAVY') {
    drawDrop(context, 0, 1, 1.5, OUTLINE);
  } else if (kind === 'BOUNCY') {
    drawBounce(context);
  } else if (kind === 'PEAS') {
    drawPeas(context);
  } else if (kind === 'GRAPES') {
    drawGrapeCluster(context);
  } else if (kind === 'TOAST') {
    drawToast(context, 0.8);
  } else if (kind === 'SOAP') {
    context.translate(0, 2);
    drawSoap(context, 0.8);
  } else if (kind === 'BUBBLE') {
    drawBubbleGun(context);
  } else if (kind === 'TACKS') {
    context.rotate(-Math.PI / 4);
    drawTack(context, 0.85);
  } else if (kind === 'PAN') {
    drawSmallPan(context);
  } else if (kind === 'JET') {
    drawJet(context);
  } else {
    for (const [x, y] of [[0, -5], [-8, 6], [8, 6]]) drawDrop(context, x, y, 0.65, '#B4552A');
  }
}

export function drawItems(context, items, seconds) {
  for (const item of items) {
    context.save();
    context.translate(item.x, item.y + Math.sin(seconds * 3 + item.id) * 3);
    context.lineCap = 'round';
    if (item.kind === 'FREEZE') {
      drawIceCube(context, 17);
      context.restore();
      continue;
    }
    context.fillStyle = ITEM_LOOKS[item.kind].colour;
    context.strokeStyle = OUTLINE;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(0, 0, RADIUS, 0, FULL_CIRCLE);
    context.fill();
    context.stroke();
    drawPicture(context, item.kind);
    context.restore();
  }
}
