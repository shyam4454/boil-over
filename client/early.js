// Runs before the page is drawn, long before the game itself is here. It must stay small.
// It is not a module, because the browser would run a module only after the whole page.

// A friend with an invite link sees only "Join game". Without this, the other buttons would show for a moment.
if (new URLSearchParams(location.search).has('room')) document.documentElement.classList.add('invited');

// Somebody can press a button before the game can start. Mark the button, and menu.js presses it again when it can.
// Enter in the name box also arrives here, because the browser presses the main button for it.
document.addEventListener('click', event => {
  const button = event.target.closest('#start-form button');
  if (!button || !document.body.classList.contains('loading')) return;
  event.preventDefault();   // do not load the page again
  document.querySelector('#start-form [aria-busy]')?.removeAttribute('aria-busy');   // the last press counts
  button.setAttribute('aria-busy', 'true');
});
