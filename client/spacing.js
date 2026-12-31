// Pushes your own kettle away from the kettles that it overlaps. The same calculations as Spacing.java,
// so that you do not have to wait for the server.
import { WIDTH, HEIGHT, PLATFORMS, touches } from './movement.js';

const SLIDE = 1.8;   // world units for each kettle in one step. A flying kettle moves about 5.

function slideAwayFrom(player, other) {
  const distanceX = player.x - other.x;
  const overlap = WIDTH - Math.abs(distanceX);
  const isOverlapping = overlap > 0 && Math.abs(player.y - other.y) < HEIGHT;
  if (!isOverlapping) return 0;
  const goesLeft = distanceX === 0 ? player.id < other.id : distanceX < 0;
  const size = Math.min(SLIDE, overlap / 2);
  return goesLeft ? -size : size;
}

function slide(player, distance) {
  const xBefore = player.x;
  player.x = Math.max(0, Math.min(player.kitchenWidth - WIDTH, player.x + distance));
  if (PLATFORMS.some(platform => platform.solid && touches(player, platform))) player.x = xBefore;
}

// others must be copies, because they move too. Without that, you would slide too far before the next message.
export function slideApart(me, others) {
  const slides = others.map(other => slideAwayFrom(me, other));
  others.forEach((other, i) => slide(other, -slides[i]));
  const sum = slides.reduce((total, distance) => total + distance, 0);
  slide(me, Math.max(-SLIDE, Math.min(SLIDE, sum)));   // several kettles together cannot hold you
}
