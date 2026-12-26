// Remembers your name in this browser. A new player gets a kettle name to start with.

const DEFAULT_NAMES = ['Whistler', 'Bubbles', 'Simmer', 'Sizzle', 'Steamy', 'Teabag', 'Drip', 'Sir Spout'];

function randomName() {
  return DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)];
}

// Storage can be blocked, for example in a private window. Then we only forget the name.
export function loadName() {
  try { return localStorage.getItem('name') || randomName(); } catch { return randomName(); }
}

// Returns the name to play with. An empty box gives a new default name.
export function saveName(wanted) {
  const name = wanted.trim() || randomName();
  try { localStorage.setItem('name', name); } catch { /* see loadName */ }
  return name;
}
