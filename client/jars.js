// The glass jars on the shelves. The server decides which ones are broken.
import { areaOf } from './areas.js';
import { drawBox, drawLine, fillCircle, fillShape, CREAM, FULL_CIRCLE, GREEN, OUTLINE, RED, WOOD, YELLOW } from './draw.js';

// y is the top of the shelf. The places and their order are the same as in Kitchen.java. KitchenTest compares them.
export const JARS = [
  { x: 84, y: 306, colour: RED },
  { x: 136, y: 306, colour: CREAM },
  { x: 318, y: 306, colour: GREEN },
  { x: 1404, y: 306, colour: YELLOW },
  { x: 1620, y: 306, colour: RED },
  { x: 2176, y: 262, colour: '#7CC8EE' },
  { x: 2228, y: 262, colour: '#F29AB2' },
  { x: 3200, y: 330, colour: '#F0A030' },
  { x: 3252, y: 330, colour: '#7B3FB5' },
  { x: 3580, y: 250, colour: '#C2303F' },
  { x: 3984, y: 300, colour: '#8A5A2B' },
  { x: 4036, y: 300, colour: '#A89272' },
  { x: 4724, y: 330, colour: '#8A5A2B' },
  { x: 4950, y: 330, colour: '#6F7F6A' },
];

// Every jar is 44 wide and 72 high, because the server uses the same box for all of them.

// Green area: spices
function drawSpiceJar(context, { x, y, colour }) {
  drawBox(context, {
    x, y: y - 60, width: 44, height: 58, radius: 9, fill: '#CFE5E070', outline: OUTLINE, lineWidth: 3,
  });
  drawBox(context, { x: x + 4, y: y - 40, width: 36, height: 34, radius: 6, fill: colour });
  drawBox(context, {
    x: x + 4, y: y - 72, width: 36, height: 14, radius: 4, fill: WOOD, outline: OUTLINE, lineWidth: 3,
  });
}

// Blue area: a round cookie jar. You can see the cookies through the glass.
function drawCookieJar(context, { x, y, colour }) {
  const middle = x + 22;
  context.beginPath();
  context.ellipse(middle, y - 27, 22, 26, 0, 0, FULL_CIRCLE);
  context.fillStyle = '#DDF1F8B0';
  context.fill();
  context.save();
  context.clip();
  for (const [cookieX, cookieY] of [[-12, -10], [4, -8], [16, -12], [-5, -21], [11, -23], [-14, -25]]) {
    fillCircle(context, middle + cookieX, y + cookieY, 8.5, '#8A5426');
    fillCircle(context, middle + cookieX, y + cookieY, 7, '#D99A4E');
    for (const [chipX, chipY] of [[-2, -2], [3, 1], [-1, 3]]) fillCircle(context, middle + cookieX + chipX, y + cookieY + chipY, 1.3, '#4A2A14');
  }
  context.restore();
  context.beginPath();
  context.ellipse(middle, y - 27, 22, 26, 0, 0, FULL_CIRCLE);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.stroke();
  drawBox(context, { x: x + 5, y: y - 60, width: 34, height: 12, radius: 5, fill: colour, outline: OUTLINE, lineWidth: 3 });
  fillCircle(context, middle, y - 65, 7, OUTLINE);
  fillCircle(context, middle, y - 65, 4.5, colour);
  drawLine(context, [[x + 7, y - 36], [x + 9, y - 42]], '#FFFFFF', 3);
}

// Red area: jam, with a cloth over the lid and a label
function drawJamJar(context, { x, y, colour }) {
  drawBox(context, { x: x + 3, y: y - 50, width: 38, height: 48, radius: [6, 6, 10, 10], fill: colour, outline: OUTLINE, lineWidth: 3 });
  drawBox(context, { x: x + 9, y: y - 34, width: 26, height: 20, radius: 3, fill: '#FFF7E3' });
  fillCircle(context, x + 22, y - 23, 5, RED);   // a strawberry on the label
  fillShape(context, [[-5, 0], [0, -4], [5, 0]], x + 22, y - 26, GREEN);
  const cloth = [[4, -66], [40, -66], [45, -44], [37, -49], [30, -43], [22, -49], [14, -43], [7, -49], [-1, -44]];
  context.save();
  context.beginPath();
  for (const [pointX, pointY] of cloth) context.lineTo(x + pointX, y + pointY);
  context.closePath();
  context.fillStyle = '#FFFFFF';
  context.fill();
  context.save();
  context.clip();
  context.fillStyle = 'rgba(226,85,58,0.55)';   // darker where two stripes cross
  for (let i = 0; i < 5; i++) context.fillRect(x + 1 + i * 10, y - 68, 5, 28);
  for (let i = 0; i < 3; i++) context.fillRect(x - 2, y - 66 + i * 9, 48, 4.5);
  context.restore();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.lineJoin = 'round';
  context.stroke();
  context.restore();
  drawLine(context, [[x + 3, y - 55], [x + 41, y - 55]], YELLOW, 3);   // the ribbon
}

// Old kitchen: a clay bottle with a cork
function drawClayBottle(context, { x, y, colour }) {
  drawBox(context, { x: x + 15, y: y - 72, width: 14, height: 14, radius: 3, fill: '#D9B07A', outline: OUTLINE, lineWidth: 3 });
  context.beginPath();
  context.arc(x + 34, y - 47, 9, -Math.PI / 2, Math.PI / 2);   // the handle
  context.strokeStyle = OUTLINE;
  context.lineWidth = 6;
  context.stroke();
  context.beginPath();
  context.moveTo(x + 14, y - 60);
  context.lineTo(x + 30, y - 60);
  context.quadraticCurveTo(x + 30, y - 46, x + 38, y - 38);
  context.quadraticCurveTo(x + 44, y - 32, x + 42, y - 2);
  context.lineTo(x + 2, y - 2);
  context.quadraticCurveTo(x, y - 32, x + 6, y - 38);
  context.quadraticCurveTo(x + 14, y - 46, x + 14, y - 60);
  context.fillStyle = colour;
  context.fill();
  context.lineWidth = 3;
  context.stroke();
  drawLine(context, [[x + 3, y - 22], [x + 41, y - 22]], '#00000040', 9);   // a darker ring in the clay
  context.fillStyle = '#FFF3DC';
  context.textAlign = 'center';
  context.font = '900 13px Georgia, serif';
  context.fillText('OIL', x + 22, y - 18);
  drawLine(context, [[x + 9, y - 34], [x + 8, y - 28]], '#FFFFFF80', 3);
}

const DRAW_JAR = [drawSpiceJar, drawCookieJar, drawJamJar, drawClayBottle];

// broken has the places of the broken jars in the list above.
export function drawJars(context, broken) {
  JARS.forEach((jar, i) => {
    if (!broken.includes(i)) DRAW_JAR[areaOf(jar.x)](context, jar);
  });
}
