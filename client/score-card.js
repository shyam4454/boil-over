// Fills a list with one row for each player, the best one first. The game shows it in two places:
// small in the corner while you play, and in the panel after a round.
import { colourOf } from './kettle.js';

function makeElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;   // never innerHTML, because players choose their own names
  return element;
}

// A bar that is full at fullScore
function makePoints(score, fullScore, colour) {
  const points = makeElement('span', 'points');
  points.setAttribute('aria-hidden', 'true');   // the number says the same
  const bar = makeElement('i', '');
  bar.style.width = `${Math.min(1, score / fullScore) * 100}%`;
  bar.style.background = colour;
  points.append(bar);
  return points;
}

function makeRow(player, fullScore, isMe) {
  const colour = colourOf(player.id);
  const row = makeElement('li', isMe ? 'me' : '');
  const dot = makeElement('span', 'dot');
  dot.style.background = colour;
  const name = makeElement('span', 'player-name', isMe ? `${player.name} (you)` : player.name);
  row.append(dot, name, makePoints(player.score, fullScore, colour), makeElement('b', '', player.score));
  return row;
}

// pointsToWin is 0 if the round ends after some minutes. Then the best player has the full bar.
export function fillScoreCard(list, players, pointsToWin, myId) {
  const best = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const fullScore = pointsToWin || Math.max(1, best[0]?.score ?? 0);
  // Changing the page is slow, so do it only when something is different
  const key = JSON.stringify([myId, fullScore, best.map(({ id, name, score }) => [id, name, score])]);
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...best.map(player => makeRow(player, fullScore, player.id === myId)));
}
