// The panel after each round: who won, and the Replay button.
//
// Pressing Replay switches on one more button in the number that we send to the server.
// We keep it on until the new round starts, so a lost or late message does not matter.

import { fillScoreCard } from './score-card.js';

export const REPLAY = 32;   // the same as in Fight.java

const panel = document.getElementById('results');
const title = document.getElementById('results-title');
const scoreList = document.getElementById('results-scores');
const info = document.getElementById('results-info');
const replayButton = document.getElementById('replay');

let wantsReplay = false;

export function replayBit() {
  return wantsReplay ? REPLAY : 0;
}

function askForReplay() {
  wantsReplay = true;
  document.getElementById('game').focus();   // so that the keys work at once in the new round
}

function hideResults() {
  panel.hidden = true;
  wantsReplay = false;
}

// Changing the page is slow, so do it only when the words are different.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Call this once for each frame. players has everyone, also you.
export function showResults(players, world, myId) {
  // 0 means that nobody has won. It is also your id while you are alone, so check it first.
  if (world.winnerId === 0) {
    hideResults();
    return;
  }
  const winner = players.find(player => player.id === world.winnerId);
  const people = players.filter(player => !player.bot);
  const readyCount = people.filter(player => (player.buttons & REPLAY) !== 0).length;

  panel.hidden = false;
  fillScoreCard(scoreList, players, world.pointsToWin, myId);
  if (world.winnerId === myId) setText(title, 'You win!');
  else setText(title, winner ? `${winner.name} wins!` : 'Round over');   // the winner may have left
  setText(replayButton, wantsReplay ? 'Ready' : 'Replay');
  replayButton.disabled = wantsReplay;

  const countdown = `Next round in ${world.secondsToNextRound}`;
  const ready = people.length > 1 ? `${readyCount} of ${people.length} ready. ` : '';
  setText(info, ready + countdown);
}

replayButton.addEventListener('click', askForReplay);
addEventListener('keydown', event => {
  const isShortcut = event.ctrlKey || event.altKey || event.metaKey;   // Ctrl+R loads the page again
  if (event.code === 'KeyR' && !isShortcut && !panel.hidden) askForReplay();
});
