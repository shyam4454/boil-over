// Shows the score list and the message when you are knocked out.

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
  setText(scoreList, best.map(player => `${player.name}${player.id === myId ? ' (you)' : ''}  ${player.score}`).join('\n'));
}

function knockOutMessage(players, me) {
  if (me.knockedOutBy === 0) return 'The stove boiled you over!';
  const shooter = players.find(player => player.id === me.knockedOutBy);
  return shooter ? `${shooter.name} boiled you over!` : 'You boiled over!';   // the shooter may have left
}

export function showBanner(players, me) {
  banner.hidden = !me.knockedOut;
  if (me.knockedOut) setText(banner, knockOutMessage(players, me));
}
