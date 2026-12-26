// Small helpers and colours for drawing the kitchen.

export const FULL_CIRCLE = Math.PI * 2;

export const OUTLINE = '#0F2E30';
export const DARK_OUTLINE = '#0A2022';
export const DARK_METAL = '#101F22';
export const LIGHT_METAL = '#DDE7E6';
export const WOOD = '#C9853F';
export const WOOD_HIGHLIGHT = '#E5A65C';
export const WINDOW_FRAME = '#EADFC2';
export const PALE_BLUE = '#CFE5E0';
export const CREAM = '#F0E3BC';
export const RED = '#E2553A';
export const GREEN = '#7FB069';
export const YELLOW = '#FFC93C';

// Draws a box with round corners. Leave out fill or outline to skip that part.
export function drawBox(context, { x, y, width, height, radius = 0, fill, outline, lineWidth = 4 }) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (outline) {
    context.lineWidth = lineWidth;
    context.strokeStyle = outline;
    context.stroke();
  }
}

export function fillCircle(context, x, y, radius, colour) {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fillStyle = colour;
  context.fill();
}

// Points are [x, y] pairs, measured from (originX, originY).
export function tracePoints(context, points, originX, originY) {
  context.beginPath();
  for (const [x, y] of points) {
    context.lineTo(originX + x, originY + y);
  }
}

export function drawLine(context, points, colour, lineWidth) {
  tracePoints(context, points, 0, 0);
  context.strokeStyle = colour;
  context.lineWidth = lineWidth;
  context.stroke();
}

export function fillShape(context, points, originX, originY, colour) {
  tracePoints(context, points, originX, originY);
  context.fillStyle = colour;
  context.fill();
}
