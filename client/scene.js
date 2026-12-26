// Draws the shots, the heat of a kettle and the score list.

const FULL_CIRCLE = Math.PI * 2;
const HITS_TO_BOIL_OVER = 3;   // the same as in Fight.java

function fillCircle(context, x, y, radius, colour) {
  context.fillStyle = colour;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
}

export function drawShots(context, shots) {
  for (const shot of shots) {
    fillCircle(context, shot.x, shot.y, 14, 'rgba(255,255,255,0.35)');
    fillCircle(context, shot.x, shot.y, 9, '#FFFFFF');
  }
}

// A puff at the spout. It shows at once that you fired, before the server's shot arrives.
export function drawMuzzlePuff(context, x, y, strength) {
  fillCircle(context, x, y, 6 + 8 * (1 - strength), `rgba(255,255,255,${0.8 * strength})`);
}

// One dot for each hit that a kettle can take. Red dots are hits.
export function drawHeat(context, heat) {
  if (heat === 0) return;
  for (let i = 0; i < HITS_TO_BOIL_OVER; i++) {
    fillCircle(context, (i - 1) * 14, -86, 5, i < heat ? '#FF5A3D' : 'rgba(255,247,227,0.4)');
  }
}

export function drawBoilOver(context, x, y) {
  const puffs = [[0, 0, 26], [-24, 8, 18], [24, 8, 18], [-12, -20, 16], [14, -22, 14]];
  for (const [offsetX, offsetY, radius] of puffs) {
    fillCircle(context, x + offsetX, y + offsetY, radius, 'rgba(255,255,255,0.75)');
  }
}

export function playerName(player, myId) {
  if (player.id === myId) return 'You';
  return player.bot ? `Bot ${player.id - 99}` : `Player ${player.id}`;   // bot ids start at 100
}

const scoreList = document.getElementById('scores');
const banner = document.getElementById('banner');

// Changing the page is slow, so do it only when the words are different.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function showScores(players, myId) {
  const isFight = players.length > 1;
  scoreList.hidden = !isFight;
  if (!isFight) return;
  const best = [...players].sort((a, b) => b.score - a.score || a.id - b.id);
  setText(scoreList, best.map(player => `${playerName(player, myId)}  ${player.score}`).join('\n'));
}

export function showBanner(players, winnerId, me, myId) {
  // 0 means that nobody has won. It is also your id while you are alone, so check it first.
  const winner = winnerId === 0 ? undefined : players.find(player => player.id === winnerId);
  let text = '';
  if (winner) text = winnerId === myId ? 'You win! Next round soon' : `${playerName(winner, myId)} wins. Next round soon`;
  else if (me.knockedOut) text = 'You boiled over!';
  setText(banner, text);
  banner.hidden = text === '';
}
