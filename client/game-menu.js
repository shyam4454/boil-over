// On a touch screen, one button in the corner opens Sound, Music, Copy link and End.
// A computer always shows these buttons in the bar, so there this changes nothing. See style.css.
const menuButton = document.getElementById('more');
const buttons = document.getElementById('game-buttons');

export function setGameMenuOpen(isOpen) {
  buttons.classList.toggle('open', isOpen);
  menuButton.setAttribute('aria-expanded', isOpen);
}

menuButton.addEventListener('click', () => {
  setGameMenuOpen(!buttons.classList.contains('open'));
});
// A press in the kitchen means that the player wants to play
document.getElementById('game').addEventListener('pointerdown', () => setGameMenuOpen(false));
