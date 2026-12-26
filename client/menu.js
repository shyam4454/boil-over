// The start screen and the invite button. The game itself is in game.js.
import { createRoom } from './net.js';

const menu = document.getElementById('menu');
const menuMessage = document.getElementById('menu-message');
const createButton = document.getElementById('create');
const botsButton = document.getElementById('bots');
const practiseButton = document.getElementById('practise');
const inviteButton = document.getElementById('invite');

const REFUSED_MESSAGES = {
  full: 'That game is full. You can create a new one.',
  'not-found': 'That game has ended. You can create a new one.',
};

function openMenu(message) {
  menuMessage.textContent = message;
  menu.hidden = false;
  inviteButton.hidden = true;
  createButton.focus();
}

function closeMenu() {
  menu.hidden = true;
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
    inviteButton.textContent = 'Link copied';
    setTimeout(() => { inviteButton.textContent = 'Copy invite link'; }, 2000);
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

// The game calls this once. joinRoom(code) must connect to that room.
export function startMenu(joinRoom) {
  function enter(code) {
    inviteButton.hidden = false;
    closeMenu();
    joinRoom(code);
  }

  async function createAndEnter(options) {
    createButton.disabled = botsButton.disabled = true;   // a double click must not make two rooms
    try {
      const code = await createRoom(options);
      setRoomInAddress(code);
      enter(code);
    } catch (error) {
      console.error('Could not create a room', error);
      menuMessage.textContent = 'Could not create a game. Please try again in a minute.';
    } finally {
      createButton.disabled = botsButton.disabled = false;
    }
  }

  createButton.addEventListener('click', () => createAndEnter({ withBots: false }));
  botsButton.addEventListener('click', () => createAndEnter({ withBots: true }));
  practiseButton.addEventListener('click', closeMenu);
  inviteButton.addEventListener('click', copyInviteLink);

  const code = roomInAddress();
  if (code) enter(code);
  else openMenu('');
}
