// The frying pan: in the hand of a kettle, and as an item.
const OUTLINE = '#221C18';
const FULL_CIRCLE = Math.PI * 2;

// inside is the dark part where you fry, and outside is the rim and the bottom.
const RED_PAN = { outside: '#D9432F', rim: '#F7F1E1', inside: '#2F3437', insideLight: '#4A5156', handle: '#B9743A', handleLight: '#DB9A5C' };

function drawHandle(context, { handle, handleLight, rim }) {
  context.lineCap = 'round';
  for (const [colour, width] of [[OUTLINE, 13], [handle, 8]]) {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(0, 30);
    context.lineTo(0, 56);
    context.stroke();
  }
  context.strokeStyle = handleLight;
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(-1.5, 32);
  context.lineTo(-1.5, 52);
  context.stroke();
  // The metal part that holds the handle
  context.fillStyle = rim;
  context.strokeStyle = OUTLINE;
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(-6, 22, 12, 11, 3);
  context.fill();
  context.stroke();
  context.fillStyle = OUTLINE;   // the hole to hang it on a rail
  context.beginPath();
  context.arc(0, 55, 2, 0, FULL_CIRCLE);
  context.fill();
}

// The middle of the round part is at (0, 0), and the handle points down. width is less than 1 when it is seen
// from the side. It then also shows its thick bottom, which looks to the right.
export function drawFryingPan(context, { width = 1, flash = 0, colours = RED_PAN } = {}) {
  const depth = (1 - width) * 18;
  context.save();
  drawHandle(context, colours);
  context.strokeStyle = OUTLINE;
  context.lineWidth = 4;
  if (depth > 0) {
    context.beginPath();
    context.ellipse(depth, 0, 24 * width, 24, 0, 0, FULL_CIRCLE);
    context.rect(0, -24, depth, 48);
    context.stroke();
    context.fillStyle = colours.outside;
    context.fill();
  }
  for (const [radius, colour] of [[27, colours.outside], [24, colours.rim], [20.5, flash > 0.5 ? '#FFFFFF' : colours.inside]]) {
    context.beginPath();
    context.ellipse(0, 0, radius * width, radius, 0, 0, FULL_CIRCLE);
    if (radius === 27) context.stroke();
    context.fillStyle = colour;
    context.fill();
  }
  // Rings and a shine, like on real metal
  context.strokeStyle = colours.insideLight;
  context.lineWidth = 1.5;
  context.beginPath();
  context.ellipse(0, 0, 13 * width, 13, 0, 0, FULL_CIRCLE);
  context.stroke();
  context.strokeStyle = 'rgba(255,255,255,0.75)';
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.beginPath();
  context.ellipse(0, 0, 16.5 * width, 16.5, 0, 3.5, 4.6);
  context.stroke();
  context.restore();
}
