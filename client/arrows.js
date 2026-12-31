// Points at the kettles that are outside the screen, because the kitchen is larger than the screen.
import { WIDTH, HEIGHT } from './movement.js';
import { colourOf, OUTLINE } from './kettle.js';

const EDGE_DISTANCE = 26;
const TOP_DISTANCE = 110;     // lower than the score list, or the bar on a phone
const BOTTOM_DISTANCE = 80;   // higher than the scores on a phone
const ARROW = new Path2D('M18 0L-8 -15L-8 15Z');   // points to the right

const POINT_RIGHT = 0;
const POINT_DOWN = Math.PI / 2;
const POINT_LEFT = Math.PI;
const POINT_UP = -Math.PI / 2;

function limit(value, lowest, highest) {
  return Math.max(lowest, Math.min(highest, value));
}

// Returns { x, y, angle }, or null if the kettle is on the screen.
function arrowTo(player, view) {
  const left = view.x + EDGE_DISTANCE;
  const right = view.x + view.width - EDGE_DISTANCE;
  const top = view.y + TOP_DISTANCE;
  const bottom = view.y + view.height - BOTTOM_DISTANCE;
  const lowest = view.y + view.height - EDGE_DISTANCE;
  const middleX = player.x + WIDTH / 2;
  const middleY = player.y + HEIGHT / 2;
  if (player.x + WIDTH < view.x) return { x: left, y: limit(middleY, top, lowest), angle: POINT_LEFT };
  if (player.x > view.x + view.width) return { x: right, y: limit(middleY, top, lowest), angle: POINT_RIGHT };
  // Only a phone on its side is zoomed in so far that this can happen
  if (player.y + HEIGHT < view.y) return { x: limit(middleX, left, right), y: top, angle: POINT_UP };
  if (player.y > view.y + view.height) return { x: limit(middleX, left, right), y: bottom, angle: POINT_DOWN };
  return null;
}

// view is the part of the kitchen that is on the screen: { x, y, width, height }
export function drawArrows(context, players, view) {
  for (const player of players) {
    const arrow = player.knockedOut ? null : arrowTo(player, view);
    if (!arrow) continue;

    context.save();
    context.translate(arrow.x, arrow.y);
    context.rotate(arrow.angle);
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.strokeStyle = OUTLINE;
    context.fillStyle = colourOf(player.id);
    context.stroke(ARROW);
    context.fill(ARROW);
    context.restore();
  }
}
