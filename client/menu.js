// The start screen, the invite button and the End game button. The game itself is in game.js.
import { createRoom } from './net.js';
import { loadName, saveName } from './name.js';
import { setGameMenuOpen } from './game-menu.js';

const menu = document.getElementById('menu');
const menuMessage = document.getElementById('menu-message');
const startForm = document.getElementById('start-form');
const nameBox = document.getElementById('name');
const lengthBox = document.getElementById('length');
const createButton = document.getElementById('create');
const easyButton = document.getElementById('easy');
const normalButton = document.getElementById('normal');
const practiseButton = document.getElementById('practise');
const inviteButton = document.getElementById('invite');
const endButton = document.getElementById('end');

const REFUSED_MESSAGES = {
  full: 'That game is full. You can create a new one.',
  'not-found': 'That game has ended. You can create a new one.',
};

// The page hides the game bar and the scores while the menu is open. See style.css.
function setMenuOpen(isOpen) {
  menu.hidden = !isOpen;
  document.body.classList.toggle('menu-open', isOpen);
}

export function isMenuOpen() {
  return !menu.hidden;
}

function openMenu(message) {
  // A friend who opens an invite link needs only one button, because the host has chosen the rest.
  // early.js does the same before the first picture, and style.css shows the right parts.
  document.documentElement.classList.toggle('invited', roomInAddress() !== null);

  menuMessage.textContent = message;
  setGameMenuOpen(false);
  setMenuOpen(true);
  inviteButton.hidden = true;
  if (!startForm.contains(document.activeElement)) createButton.focus();   // somebody may be typing already
}

function closeMenu() {
  setMenuOpen(false);
  document.getElementById('game').focus();   // so that the keys work at once
}

// The room is part of the page address, so the address itself is the invite link.
function roomInAddress() {
  return new URLSearchParams(location.search).get('room');
}

function setRoomInAddress(code) {
  const address = new URL(location.href);
  if (code) address.searchParams.set('room', code);
  else address.searchParams.delete('room');
  history.replaceState(null, '', address);
}

function inviteLink() {
  return `${location.origin}/?room=${encodeURIComponent(roomInAddress())}`;
}

async function copyInviteLink() {
  try {
    await navigator.clipboard.writeText(inviteLink());
    inviteButton.textContent = 'Copied';
    setTimeout(() => { inviteButton.textContent = 'Copy link'; }, 2000);
  } catch {
    // Browsers allow copying only on https or localhost, so show the link on a home network
    prompt('Copy this link and send it to a friend:', inviteLink());
  }
  document.getElementById('game').focus();
}

// The game calls this when the server refuses to let you into the room.
export function showRefused(reason) {
  setRoomInAddress(null);
  openMenu(REFUSED_MESSAGES[reason]);
}

// Puts the name that will really be used back into the box, and returns it.
function chosenName() {
  nameBox.value = saveName(nameBox.value);
  return nameBox.value;
}

// Does what somebody asked for before the game was here. See early.js.
function pressEarlyChoice() {
  const button = startForm.querySelector('[aria-busy]');
  if (!button) return;
  button.click();
  button.removeAttribute('aria-busy');
}

// The game calls this once, with what to do for each choice:
// joinRoom(code, name, { isPractising }), practiseOffline(name) and endGame().
export function startMenu({ joinRoom, practiseOffline, endGame }) {
  function enter(code) {
    closeMenu();
    inviteButton.hidden = false;
    joinRoom(code, chosenName(), { isPractising: false });
  }

  function setButtonsDisabled(isDisabled) {
    for (const button of [createButton, easyButton, normalButton, practiseButton]) button.disabled = isDisabled;
  }

  async function createAndEnter(bots) {
    setButtonsDisabled(true);   // a double click must not make two rooms
    try {
      const code = await createRoom(bots, lengthBox.value);
      setRoomInAddress(code);
      enter(code);
      if (bots === 'NONE') setGameMenuOpen(true);   // the next thing to do is to copy the link
    } catch (error) {
      console.error('Could not create a room', error);
      menuMessage.textContent = 'Could not create a game. Please try again in a minute.';
    } finally {
      setButtonsDisabled(false);
    }
  }

  // The server makes the items, so you practise in a room of your own. Nobody else gets its address.
  async function practiseInOwnRoom() {
    setButtonsDisabled(true);
    try {
      const code = await createRoom('NONE', lengthBox.value);
      closeMenu();
      joinRoom(code, chosenName(), { isPractising: true });
    } catch (error) {
      console.error('Could not create a room, so there are no items', error);
      closeMenu();
      practiseOffline(chosenName());
    } finally {
      setButtonsDisabled(false);
    }
  }

  // The main button, or Enter in the name box
  startForm.addEventListener('submit', event => {
    event.preventDefault();   // do not load the page again
    const code = roomInAddress();
    if (code) enter(code);
    else createAndEnter('NONE');
  });
  easyButton.addEventListener('click', () => createAndEnter('EASY'));
  normalButton.addEventListener('click', () => createAndEnter('NORMAL'));
  practiseButton.addEventListener('click', practiseInOwnRoom);
  inviteButton.addEventListener('click', copyInviteLink);
  endButton.addEventListener('click', () => {
    endGame();
    setRoomInAddress(null);
    openMenu('');
  });

  if (nameBox.value === '') nameBox.value = loadName();   // somebody may have typed already
  openMenu('');
  document.body.classList.remove('loading');
  pressEarlyChoice();
}
