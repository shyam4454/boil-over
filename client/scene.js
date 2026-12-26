// Shows the score list, how the round ends, and the message when you are knocked out.
import { fillScoreCard } from './score-card.js';

const scoreList = document.getElementById('scores');
const goal = document.getElementById('goal');
const LAST_SECONDS = 15;   // the clock turns red
const LAST_POINTS = 2;
const banner = document.getElementById('banner');

// Changing the page is slow, so do it only when the words are different.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function showScores(players, pointsToWin, myId) {
  const isFight = players.length > 1;
  scoreList.hidden = !isFight;
  if (isFight) fillScoreCard(scoreList, players, pointsToWin, myId);
}

function asClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function isTimeShort({ pointsToWin, secondsLeft }) {
  return pointsToWin === 0 && secondsLeft <= LAST_SECONDS;
}

// The music gets faster then. Alone there is no end, because the clock waits.
export function isNearEnd(world) {
  const { players, pointsToWin } = world;
  if (players.length < 2) return false;
  const isAlmostWon = pointsToWin > 0 && players.some(player => player.score >= pointsToWin - LAST_POINTS);
  return isAlmostWon || isTimeShort(world);
}

function goalText({ pointsToWin, secondsLeft, level }, playerCount) {
  if (pointsToWin > 0) return `Level ${level} · First to ${pointsToWin}`;
  if (secondsLeft === 0) return 'Next point wins';   // the time is up, but two players have the best score
  // The server stops the clock while you are alone
  return playerCount > 1 ? `Level ${level} · ${asClock(secondsLeft)}` : `${asClock(secondsLeft)} waiting for friends`;
}

// The clock, or the points that win.
export function showGoal(world, playerCount) {
  const isPlaying = playerCount > 0 && world.winnerId === 0;
  goal.hidden = !isPlaying;
  if (!isPlaying) return;
  setText(goal, goalText(world, playerCount));
  goal.classList.toggle('ending', isTimeShort(world));
}

function knockOutMessage(players, me) {
  if (me.knockedOutBy === 0) return 'The stove boiled you over!';
  if (me.knockedOutBy === me.id) return 'Your own soda can boiled you over!';
  const shooter = players.find(player => player.id === me.knockedOutBy);
  return shooter ? `${shooter.name} boiled you over!` : 'You boiled over!';   // the shooter may have left
}

// notice is a message for everybody, or ''
export function showBanner(players, me, notice) {
  banner.hidden = !me.knockedOut && notice === '';
  if (me.knockedOut) setText(banner, knockOutMessage(players, me));
  else if (notice !== '') setText(banner, notice);
}
