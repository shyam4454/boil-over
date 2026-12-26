// Points at the kettles that are outside the screen, because the kitchen is wider than the screen.
import { WIDTH, HEIGHT } from './movement.js';
import { colourOf, OUTLINE } from './kettle.js';

const EDGE_DISTANCE = 26;
const TOP = 110;   // lower than the score list
const ARROW = new Path2D('M18 0L-8 -15L-8 15Z');   // points to the right

// view is the part of the kitchen that is on the screen: { x, width }
export function drawArrows(context, players, view) {
  for (const player of players) {
    if (player.knockedOut) continue;
    const isLeft = player.x + WIDTH < view.x;
    const isRight = player.x > view.x + view.width;
    if (!isLeft && !isRight) continue;

    context.save();
    context.translate(
      isLeft ? view.x + EDGE_DISTANCE : view.x + view.width - EDGE_DISTANCE,
      Math.max(TOP, player.y + HEIGHT / 2),
    );
    context.scale(isLeft ? -1 : 1, 1);   // -1 turns the arrow round
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.strokeStyle = OUTLINE;
    context.fillStyle = colourOf(player.id);
    context.stroke(ARROW);
    context.fill(ARROW);
    context.restore();
  }
}
