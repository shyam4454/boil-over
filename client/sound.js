// Makes every sound with the browser's own synthesizer, so there are no sound files to download.

const muteButton = document.getElementById('mute');
let audio = null;        // browsers allow sound only after the first key press or tap
let isMuted = readMuted();

// Storage can be blocked, for example in a private window. Then we only forget the choice.
function readMuted() {
  try { return localStorage.getItem('muted') === 'yes'; } catch { return false; }
}

function saveMuted() {
  try { localStorage.setItem('muted', isMuted ? 'yes' : 'no'); } catch { /* see readMuted */ }
}

function showMuted() {
  muteButton.textContent = isMuted ? 'Sound off' : 'Sound on';
  muteButton.setAttribute('aria-pressed', String(isMuted));
}

function wakeAudio() {
  if (!window.AudioContext) return;   // this browser plays no sound, and the game works without it
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}

// One tone that slides from one pitch to another and fades out. Pitches are in hertz.
function playTone({ from, to, seconds, volume, shape = 'sine', wait = 0 }) {
  if (isMuted || !audio) return;
  const start = audio.currentTime + wait;
  const tone = audio.createOscillator();
  const loudness = audio.createGain();
  tone.type = shape;
  tone.frequency.setValueAtTime(from, start);
  tone.frequency.exponentialRampToValueAtTime(to, start + seconds);
  loudness.gain.setValueAtTime(volume, start);
  loudness.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  tone.connect(loudness).connect(audio.destination);
  tone.start(start);
  tone.stop(start + seconds);
}

const playShot = () => playTone({ from: 900, to: 250, seconds: 0.12, volume: 0.08, shape: 'triangle' });
const playHit = () => playTone({ from: 220, to: 90, seconds: 0.2, volume: 0.2, shape: 'square' });
const playBoilOver = () => playTone({ from: 500, to: 2200, seconds: 0.6, volume: 0.1 });   // a whistling kettle
export const playBurst = () => playTone({ from: 190, to: 38, seconds: 0.45, volume: 0.28, shape: 'square' });
export const playFreeze = () => playTone({ from: 2400, to: 1100, seconds: 0.35, volume: 0.1, shape: 'triangle' });
// Breaking glass: a few short high notes, one after another
export function playShatter() {
  const notes = [3100, 2300, 3600, 1900, 2800];
  notes.forEach((from, i) => playTone({ from, to: from * 0.6, seconds: 0.12, volume: 0.09, shape: 'triangle', wait: i * 0.045 }));
}

// Two pitches that do not fit together sound like metal
export function playBlock() {
  playTone({ from: 1480, to: 1400, seconds: 0.5, volume: 0.1, shape: 'triangle' });
  playTone({ from: 2230, to: 2150, seconds: 0.35, volume: 0.07, shape: 'square' });
}
export const playTrap = () => playTone({ from: 260, to: 620, seconds: 0.4, volume: 0.12 });
export const playPop = () => playTone({ from: 900, to: 180, seconds: 0.08, volume: 0.16, shape: 'triangle' });
// A bang, and then the fizz: many short, very high notes that get quieter
export function playSodaBurst() {
  playTone({ from: 260, to: 30, seconds: 0.4, volume: 0.3, shape: 'square' });
  for (let i = 0; i < 18; i++) {
    const from = 4200 + (i * 1373) % 3300;
    playTone({ from, to: from * 0.8, seconds: 0.05, volume: 0.05 * (1 - i / 18), shape: 'sawtooth', wait: 0.05 + i * 0.035 });
  }
}
// A crack, then something wet
export function playSplat() {
  playTone({ from: 1500, to: 700, seconds: 0.05, volume: 0.16, shape: 'square' });
  playTone({ from: 320, to: 70, seconds: 0.25, volume: 0.24, shape: 'triangle', wait: 0.04 });
}
// Down into the past, up again, and a ding
export function playMicrowave() {
  playTone({ from: 900, to: 120, seconds: 0.25, volume: 0.1 });
  playTone({ from: 120, to: 900, seconds: 0.25, volume: 0.1, wait: 0.25 });
  playTone({ from: 1975, to: 1970, seconds: 0.7, volume: 0.13, wait: 0.5 });
}
export const playSlip = () => playTone({ from: 350, to: 1300, seconds: 0.35, volume: 0.13 });
export const playPickUp = () => playTone({ from: 600, to: 1200, seconds: 0.15, volume: 0.1 });
function playWin() {
  [523, 659, 784].forEach((pitch, i) => {
    playTone({ from: pitch, to: pitch, seconds: 0.3, volume: 0.12, wait: i * 0.15 });
  });
}

let before = { reload: 0, heat: 0, knockedOutIds: new Set(), winnerId: 0 };

// Call this once for each frame. It compares the world with the last frame and plays what has changed.
export function playSounds(players, winnerId, me) {
  const knockedOutIds = new Set(players.filter(player => player.knockedOut).map(player => player.id));
  if (me.reload > before.reload) playShot();
  if (me.heat > before.heat) playHit();
  if ([...knockedOutIds].some(id => !before.knockedOutIds.has(id))) playBoilOver();
  if (winnerId !== 0 && before.winnerId === 0) playWin();
  before = { reload: me.reload, heat: me.heat, knockedOutIds, winnerId };
}

addEventListener('keydown', wakeAudio);
addEventListener('pointerdown', wakeAudio);
muteButton.addEventListener('click', () => {
  isMuted = !isMuted;
  saveMuted();
  showMuted();
  document.getElementById('game').focus();
});
showMuted();
