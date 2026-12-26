// What sound.js and music.js share: the synthesizer, one tone, and a button that switches something on and off.

let audio = null;   // browsers allow sound only after the first key press or tap

function wakeAudio() {
  if (!window.AudioContext) return;   // this browser plays no sound, and the game works without it
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}

// The clock of the synthesizer in seconds, or null while it cannot play.
export function audioTime() {
  return audio?.state === 'running' ? audio.currentTime : null;
}

// One tone that slides from one pitch to another and fades out. Pitches are in hertz.
// A tone with a fadeIn, in seconds, starts softly.
export function playTone({ from, to, seconds, volume, shape = 'sine', wait = 0, fadeIn = 0 }) {
  if (!audio) return;
  const start = audio.currentTime + wait;
  const tone = audio.createOscillator();
  const loudness = audio.createGain();
  tone.type = shape;
  tone.frequency.setValueAtTime(from, start);
  tone.frequency.exponentialRampToValueAtTime(to, start + seconds);
  loudness.gain.setValueAtTime(fadeIn > 0 ? 0.001 : volume, start);
  if (fadeIn > 0) loudness.gain.exponentialRampToValueAtTime(volume, start + fadeIn);
  loudness.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  tone.connect(loudness).connect(audio.destination);
  tone.start(start);
  tone.stop(start + seconds);
}

// Storage can be blocked, for example in a private window. Then we only forget the choice.
function readChoice(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveChoice(key, choice) {
  try { localStorage.setItem(key, choice); } catch { /* see readChoice */ }
}

// Makes the button work and returns a function that says if it is on. The browser remembers the choice.
export function createSwitch({ buttonId, name, storageKey, isOnAtFirst }) {
  const button = document.getElementById(buttonId);
  const saved = readChoice(storageKey);
  let isOn = saved === null ? isOnAtFirst : saved === 'no';   // the storage keeps "is it muted?"

  function show() {
    button.querySelector('.state').textContent = isOn ? 'on' : 'off';
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(isOn));
  }

  button.addEventListener('click', () => {
    isOn = !isOn;
    saveChoice(storageKey, isOn ? 'no' : 'yes');
    show();
    document.getElementById('game').focus();
  });
  show();
  return () => isOn;
}

addEventListener('keydown', wakeAudio);
addEventListener('pointerdown', wakeAudio);
