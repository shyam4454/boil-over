// Fills a list with one row for each player, the best one first. The game shows it in two places:
// small in the corner while you play, and in the panel after a round.
import { colourOf } from './kettle.js';

const POINTS_TO_WIN = 5;   // the same as in Fight.java

function makeElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;   // never innerHTML, because players choose their own names
  return element;
}

function makePoints(score, colour) {
  const points = makeElement('span', 'points');
  points.setAttribute('aria-hidden', 'true');   // the number says the same
  for (let i = 0; i < POINTS_TO_WIN; i++) {
    const point = makeElement('i', '');
    if (i < score) point.style.background = colour;
    points.append(point);
  }
  return points;
}

function makeRow(player, isMe) {
  const colour = colourOf(player.id);
  const row = makeElement('li', isMe ? 'me' : '');
  const dot = makeElement('span', 'dot');
  dot.style.background = colour;
  const name = makeElement('span', 'player-name', isMe ? `${player.name} (you)` : player.name);
  row.append(dot, name, makePoints(player.score, colour), makeElement('b', '', player.score));
  return row;
}

export function fillScoreCard(list, players, myId) {
  const best = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  // Changing the page is slow, so do it only when something is different
  const key = JSON.stringify([myId, best.map(({ id, name, score }) => [id, name, score])]);
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...best.map(player => makeRow(player, player.id === myId)));
}
