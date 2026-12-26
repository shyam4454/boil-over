// Soft kitchen music while a round is being played. It gets faster near the end of the round.
//
// A frame can be late, but music may not be. So each frame plans the notes of the next moment, and the
// synthesizer starts them at exactly the right time. A hidden tab has no frames, so there the music stops.
import { audioTime, createSwitch, playTone } from './audio.js';
import { isSoundOn } from './sound.js';

const NORMAL_STEP = 0.3;     // seconds for one step, half a beat
const FAST_STEP = 0.2;
const PLAN_AHEAD = 0.35;     // seconds, longer than a late frame on a slow phone
const STEPS_IN_BAR = 8;
const MIDDLE_C = 261.63;     // hertz

// Notes are half tones above middle C, and _ is a rest.
const _ = null;
const MELODY = [
  [4, _, 7, _, 9, _, 7, 4],
  [0, _, 4, _, 2, 0, _, _],
  [5, _, 9, _, 12, _, 9, _],
  [7, _, 2, 4, 2, _, _, _],
  [4, 5, 7, _, 12, _, 9, _],
  [7, _, 4, _, 0, _, 4, _],
  [5, _, 4, _, 2, _, 5, _],
  [4, _, 2, _, 0, _, _, _],
];
const CHORDS = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [-5, -1, 2], [0, 4, 7], [-3, 0, 4], [-5, -1, 2], [0, 4, 7]];

// First with the melody, then the same chords without it, so that it does not get tiring.
const BARS_IN_LOOP = 2 * MELODY.length;

const isMusicOn = createSwitch({
  buttonId: 'music', name: 'Music', storageKey: 'music-muted', isOnAtFirst: isSoundOn(),
});

let step = 0;
let nextStepTime = 0;   // on the clock of the synthesizer

function playNote(halfTones, wait, { seconds, volume, shape }) {
  const pitch = MIDDLE_C * 2 ** (halfTones / 12);
  playTone({ from: pitch, to: pitch, seconds, volume, shape, wait, fadeIn: 0.012 });
}

function playStep(wait) {
  const bar = Math.floor(step / STEPS_IN_BAR);
  const stepInBar = step % STEPS_IN_BAR;
  const chord = CHORDS[bar % CHORDS.length];
  const note = bar < MELODY.length ? MELODY[bar][stepInBar] : null;

  if (note !== null) playNote(note + 12, wait, { seconds: 0.5, volume: 0.028, shape: 'triangle' });
  if (stepInBar % 4 === 0) playNote(chord[0] - 12, wait, { seconds: 0.7, volume: 0.05, shape: 'sine' });
  if (stepInBar % 2 === 1) {
    const chordNote = chord[(stepInBar - 1) / 2 % chord.length];
    playNote(chordNote, wait, { seconds: 0.35, volume: 0.022, shape: 'sine' });
  }
  // A wooden spoon on a pot
  if (stepInBar % 4 === 2) playTone({ from: 1700, to: 900, seconds: 0.04, volume: 0.012, wait });
}

// Call this once for each frame of a game.
export function updateMusic({ isPlaying, isNearEnd }) {
  const now = audioTime();
  if (now === null) return;
  if (!isPlaying || !isMusicOn()) {
    step = 0;   // the next round starts with the first note
    nextStepTime = now;
    return;
  }
  // After a break, go on from here instead of playing all the missed notes at once
  if (nextStepTime < now) nextStepTime = now;
  while (nextStepTime < now + PLAN_AHEAD) {
    playStep(nextStepTime - now);
    nextStepTime += isNearEnd ? FAST_STEP : NORMAL_STEP;
    step = (step + 1) % (BARS_IN_LOOP * STEPS_IN_BAR);
  }
}
