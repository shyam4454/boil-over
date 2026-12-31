// The Full screen button in the menu of a touch screen. It hides the bars of the browser.
// An iPhone allows this only for videos, so there the button stays hidden.
import { setGameMenuOpen } from './game-menu.js';

const button = document.getElementById('full-screen');
const hasTouchScreen = matchMedia('(pointer: coarse)');

function isFullScreen() {
  return document.fullscreenElement !== null;
}

// So that the picture does not turn while you play. The browser allows it only in full screen.
async function keepSideways() {
  try {
    await screen.orientation.lock('landscape');
  } catch (error) {
    // An iPad cannot do this. The game also works without it.
    console.info('The screen can still turn', error);
  }
}

async function switchFullScreen() {
  setGameMenuOpen(false);
  try {
    if (isFullScreen()) {
      await document.exitFullscreen();   // this also lets the screen turn again
    } else {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await keepSideways();
    }
  } catch (error) {
    console.error('Could not change full screen', error);
  }
}

// The player can also leave with a swipe or the back button, so listen instead of remembering.
function showState() {
  button.textContent = isFullScreen() ? 'Exit full screen' : 'Full screen';
}

button.hidden = !(hasTouchScreen.matches && document.fullscreenEnabled);
button.addEventListener('click', switchFullScreen);
document.addEventListener('fullscreenchange', showState);
