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

export function showBanner(me) {
  banner.hidden = !me.knockedOut;
}
