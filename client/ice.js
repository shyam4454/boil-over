// Ice: the cube in the fridge, the flying one, and the block around a frozen kettle.
const FULL_CIRCLE = Math.PI * 2;
const EDGE = '#2F7FB5';
const PALE = '#F4FCFF';

function fillPoints(context, points, colour) {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.closePath();
  context.fillStyle = colour;
  context.fill();
}

function drawLines(context, lines, colour, width) {
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  for (const [first, ...others] of lines) {
    context.moveTo(...first);
    for (const point of others) context.lineTo(...point);
  }
  context.stroke();
}

// A small star of light
function drawSparkle(context, x, y, size) {
  context.fillStyle = '#FFFFFF';
  context.beginPath();
  for (let i = 0; i < 8; i++) {
    const length = i % 2 === 0 ? size : size * 0.25;
    const angle = i / 8 * FULL_CIRCLE;
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
  }
  context.closePath();
  context.fill();
}

// A cube that you see from the front, a little from above and from the right. size is half of its width.
export function drawIceCube(context, size) {
  context.save();
  context.scale(size / 17, size / 17);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  const front = [[-17, -8], [8, -8], [8, 17], [-17, 17]];
  const top = [[-17, -8], [-8, -17], [17, -17], [8, -8]];
  const side = [[8, -8], [17, -17], [17, 8], [8, 17]];

  const light = context.createLinearGradient(-17, -8, 8, 17);
  light.addColorStop(0, '#DDF6FF');
  light.addColorStop(0.5, '#A5E0FA');
  light.addColorStop(1, '#6FC3EC');
  fillPoints(context, front, light);
  fillPoints(context, top, PALE);
  fillPoints(context, side, '#58AEDD');

  drawLines(context, [[[-17, -8], [-8, -17], [17, -17], [17, 8], [8, 17], [-17, 17], [-17, -8]]], EDGE, 3);
  drawLines(context, [[[-16, -8], [8, -8], [8, 16]], [[8, -8], [16, -16]]], '#FFFFFF', 1.8);
  drawLines(context, [[[-6, 3], [-1, 8], [-3, 13]], [[-1, 8], [4, 6]]], 'rgba(255,255,255,0.85)', 1.4);   // cracks inside
  drawLines(context, [[[-13, 2], [-13, -4], [-7, -4]]], '#FFFFFF', 3);   // the shine
  context.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [x, y, radius] of [[-10, 11, 1.8], [3, -1, 1.5], [-12, 7, 1.1]]) {   // air inside
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_CIRCLE);
    context.fill();
  }
  drawSparkle(context, 13, -13, 6);
  context.restore();
}

// Cold mist around the cube in the fridge
export function drawColdMist(context, seconds) {
  for (let i = 0; i < 5; i++) {
    const part = (seconds * 0.35 + i / 5) % 1;   // 0 when it starts, 1 when it is gone
    context.fillStyle = `rgba(235,250,255,${0.55 * (1 - part)})`;
    context.beginPath();
    context.arc((i - 2) * 9 + Math.sin(seconds * 2 + i) * 3, 14 + part * 22, 5 + part * 6, 0, FULL_CIRCLE);
    context.fill();
  }
}

const ICICLES = [[-36, 13], [-27, 20], [-17, 10], [18, 11], [27, 18], [36, 12]];

// The block around a frozen kettle. You can still see the kettle inside. (0, 0) is its middle.
export function drawIceBlock(context) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  const light = context.createLinearGradient(-40, -40, 36, 32);
  light.addColorStop(0, 'rgba(225,248,255,0.75)');
  light.addColorStop(0.45, 'rgba(140,215,248,0.42)');
  light.addColorStop(1, 'rgba(70,165,220,0.62)');
  fillPoints(context, [[-40, -32], [32, -32], [36, 28], [32, 32], [-38, 32], [-42, 26]], light);
  fillPoints(context, [[-40, -32], [-30, -43], [42, -43], [32, -32]], 'rgba(244,252,255,0.9)');
  fillPoints(context, [[32, -32], [42, -43], [45, 20], [36, 28]], 'rgba(70,155,210,0.7)');
  drawLines(context, [[[-40, -32], [-30, -43], [42, -43], [45, 20], [32, 32], [-38, 32], [-42, 26], [-40, -32]]], EDGE, 3.5);
  drawLines(context, [[[-39, -32], [32, -32], [35, 28]], [[32, -32], [41, -42]]], '#FFFFFF', 2.5);
  drawLines(context, [[[-32, -4], [-32, -24], [-14, -24]], [[-32, 6], [-32, 8]]], '#FFFFFF', 4.5);   // the shine
  drawLines(context, [[[4, 30], [10, 16], [4, 8], [14, -2]], [[10, 16], [22, 12]], [[-20, 31], [-24, 20], [-16, 14]]], 'rgba(255,255,255,0.9)', 1.8);
  for (const [x, length] of ICICLES) fillPoints(context, [[x - 5, -33], [x + 5, -33], [x, -33 + length]], 'rgba(244,252,255,0.95)');
  drawSparkle(context, 36, -37, 9);
  drawSparkle(context, -34, 22, 6);
  context.restore();
}
