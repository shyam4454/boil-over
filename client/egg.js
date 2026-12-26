// The egg: how it flies, and how it runs down the face of a kettle that it has hit.
// The server decides who is hit, and it also turns the shots of a kettle that cannot see.
const OUTLINE = '#221C18';
const FULL_CIRCLE = Math.PI * 2;
const SHELL = '#FBEFD9';
const WHITE = '#FFFDF5';
const YOLK = '#FFB81C';
const BLIND_TICKS = 240;    // the same as in Fight.java
const FADE_TICKS = 30;      // at the end it slides off

// Its middle is at (0, 0). Also the picture on the item.
export function drawEgg(context, scale) {
  context.save();
  context.scale(scale, scale);
  context.beginPath();
  context.moveTo(0, -17);
  context.bezierCurveTo(9, -17, 13, -2, 13, 4);
  context.bezierCurveTo(13, 12, 7, 16, 0, 16);
  context.bezierCurveTo(-7, 16, -13, 12, -13, 4);
  context.bezierCurveTo(-13, -2, -9, -17, 0, -17);
  context.fillStyle = SHELL;
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.fill();
  context.stroke();
  context.fillStyle = '#FFFFFF';
  context.beginPath();
  context.ellipse(-5, -5, 3, 6, 0.3, 0, FULL_CIRCLE);
  context.fill();
  context.fillStyle = '#D9B98C';
  for (const [x, y] of [[5, -6], [7, 4], [1, 9]]) {
    context.beginPath();
    context.arc(x, y, 1.4, 0, FULL_CIRCLE);
    context.fill();
  }
  context.restore();
}

// Drops that run down: [x, how far, how thick]
const DRIPS = [[50, 20, 7], [62, 34, 9], [76, 26, 8], [90, 36, 8], [101, 16, 6]];

function traceEggWhite(context, slide) {
  context.beginPath();
  context.ellipse(75, 68, 33, 17, 0, 0, FULL_CIRCLE);
  for (const [x, y, radius] of [[47, 60, 9], [58, 52, 10], [92, 54, 10], [104, 66, 8]]) {
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, FULL_CIRCLE);
  }
  for (const [x, length, width] of DRIPS) context.roundRect(x - width / 2, 66, width, 12 + length * slide, width / 2);
}

// Covers both eyes. Uses the measurements of the kettle's own picture in kettle.js. blind is the ticks left.
export function drawEggOnFace(context, blind) {
  const slide = 1 - blind / BLIND_TICKS;   // 0 at the hit, 1 at the end
  context.save();
  context.globalAlpha *= Math.min(1, blind / FADE_TICKS);
  traceEggWhite(context, slide);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 7;
  context.stroke();   // first the edge of all parts, then one white shape on top
  context.fillStyle = WHITE;
  context.fill();

  const yolkY = 66 + slide * 14;
  context.fillStyle = YOLK;
  context.strokeStyle = '#D98A0B';
  context.lineWidth = 2.5;
  context.beginPath();
  context.ellipse(73, yolkY, 15, 12, 0, 0, FULL_CIRCLE);
  context.fill();
  context.stroke();
  context.beginPath();   // the yolk runs down too
  context.roundRect(70, yolkY + 6, 7, 10 + slide * 22, 3.5);
  context.fill();
  context.fillStyle = '#FFE9A0';
  context.beginPath();
  context.ellipse(68, yolkY - 4, 4.5, 3, -0.4, 0, FULL_CIRCLE);
  context.fill();
  // Pieces of shell that stick to it
  context.fillStyle = SHELL;
  context.strokeStyle = OUTLINE;
  context.lineWidth = 2;
  for (const [x, y, turn] of [[52, 58, 0.4], [97, 60, -0.5]]) {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.beginPath();
    for (const [cornerX, cornerY] of [[-7, 4], [-5, -5], [0, -1], [4, -6], [8, 3]]) context.lineTo(cornerX, cornerY);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }
  context.restore();
}

// Question marks above a kettle that cannot see
export function drawConfusion(context, x, y, blind) {
  context.save();
  context.font = '900 20px system-ui, sans-serif';
  context.textAlign = 'center';
  context.lineWidth = 4;
  context.strokeStyle = OUTLINE;
  context.fillStyle = YOLK;
  for (const side of [-1, 1]) {
    const height = Math.sin(blind * 0.12 + side) * 4;
    context.strokeText('?', x + side * 34, y + height);
    context.fillText('?', x + side * 34, y + height);
  }
  context.restore();
}
