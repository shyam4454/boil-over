// Moves your own kettle at once, without waiting for the server.
//
// The server still decides. Each world message says where you really are, and how many of your
// presses the server has used. We start from there and play the unused presses again.
import { switchWeapon, SWITCH } from './weapon-bag.js';
import { slideApart } from './spacing.js';
import { step, stepInBubble, newPlayer } from './movement.js';

const KEEP_ERROR = 0.85;     // the part of a visible error that is left after each step
const LARGEST_SLIDE = 200;   // for a larger error, jump. A long slide through shelves looks worse.

// The same as move() in Player.java. A helpless kettle cannot use its buttons.
function moveKettle(player, buttons) {
  const isHelpless = player.frozen > 0 || player.flipped > 0;
  if (player.bubble > 0) stepInBubble(player, buttons);
  else step(player, isHelpless ? 0 : buttons);
  if (player.frozen > 0) player.frozen--;
  if (player.flipped > 0) player.flipped--;
  if (player.bubble > 0) player.bubble--;
}

// Decided only by the server. We never guess these.
const FIGHT_DEFAULTS = { heat: 0, score: 0, knockedOut: false, knockedOutBy: 0, safe: false, weapon: 'DROP', weaponTicks: 0, weaponShots: 0, stored: [], lid: 0, frozen: 0, flipped: 0, bubble: 0, blind: 0 };

export class Prediction {
  constructor() {
    this.player = { id: 0, ...newPlayer(), ...FIGHT_DEFAULTS, buttons: 0 };
    this.start();
  }

  // Call this when a new connection starts. The server counts our presses from zero again.
  start() {
    this.unusedInputs = [];
    this.inputsSent = 0;
    this.wasSwitching = false;
    this.everyone = [];   // your kettle, and copies of the others that we also move until the next message
    // How far the drawing is from the true position. It shrinks to nothing, which hides corrections.
    this.errorX = 0;
    this.errorY = 0;
    this.placeBefore = { x: this.player.x, y: this.player.y };   // where it was drawn before the last step
  }

  // Without a server there is no fight, so a knocked out kettle must be able to move again.
  playAlone(buttons) {
    Object.assign(this.player, FIGHT_DEFAULTS);
    this.playStep(buttons);
  }

  // Plays one step now, and remembers the press until the server has used it.
  playOnline(buttons) {
    this.unusedInputs.push(buttons);
    this.inputsSent++;
    this.playStep(buttons);
  }

  playStep(buttons) {
    const { x, y } = this.drawnPlayer();
    this.placeBefore = { x, y };
    this.player.buttons = buttons;
    if (!this.player.knockedOut) this.move(buttons);
    this.errorX *= KEEP_ERROR;
    this.errorY *= KEEP_ERROR;
  }

  // One step for everyone. We guess that the others still hold the same buttons.
  move(buttons) {
    const isSwitching = (buttons & SWITCH) !== 0;
    if (isSwitching && !this.wasSwitching) switchWeapon(this.player);   // holding the button switches only once
    this.wasSwitching = isSwitching;
    moveKettle(this.player, buttons);
    for (const other of this.everyone) {
      if (other !== this.player) moveKettle(other, other.buttons);
    }
    slideApart(this.everyone);
  }

  // Compares our guess with the server's answer.
  correct(fromServer, { kitchenWidth, waterUse, players }) {
    const drawn = this.drawnPlayer();
    this.forgetUsedInputs(fromServer.inputsUsed);

    const { x, y, vx, vy, water, onGround, facing, reload, microwaveWait } = fromServer;
    Object.assign(this.player, { x, y, vx, vy, water, onGround, facing, reload, microwaveWait, kitchenWidth, waterUse });
    for (const key of Object.keys(FIGHT_DEFAULTS)) this.player[key] = fromServer[key];
    this.wasSwitching = (fromServer.buttons & SWITCH) !== 0;
    this.player.id = fromServer.id;
    // In the same order as on the server, because the order of the pushes matters
    this.everyone = players.filter(player => !player.knockedOut)
      .map(player => (player.id === fromServer.id ? this.player : { ...player, kitchenWidth, waterUse }));
    if (!this.player.knockedOut) {
      for (const buttons of this.unusedInputs) this.move(buttons);
    }

    // Keep drawing the kettle where it was, and let the difference fade away
    this.errorX = drawn.x - this.player.x;
    this.errorY = drawn.y - this.player.y;
    if (Math.hypot(this.errorX, this.errorY) > LARGEST_SLIDE) {
      this.errorX = 0;
      this.errorY = 0;
    }
  }

  forgetUsedInputs(inputsUsed) {
    const unusedCount = this.inputsSent - inputsUsed;
    this.unusedInputs.splice(0, this.unusedInputs.length - unusedCount);
  }

  // part is how much of the time to the next step has passed, from 0 to 1. A screen does not refresh exactly
  // with our steps. Without this, some frames would show no movement and others twice as much.
  drawnPlayer(part = 1) {
    const x = this.player.x + this.errorX;
    const y = this.player.y + this.errorY;
    const { x: xBefore, y: yBefore } = this.placeBefore;
    const hasJumped = Math.hypot(x - xBefore, y - yBefore) > LARGEST_SLIDE;   // through a microwave, or back after a knock out
    if (hasJumped) return { ...this.player, x, y };
    return { ...this.player, x: xBefore + (x - xBefore) * part, y: yBefore + (y - yBefore) * part };
  }
}
