// Switches between the weapons that you carry. The same rule as switchWeapon() in Player.java,
// so that your own kettle can change its weapon before the server answers.
import { WEAPONS } from './weapons.js';

export const SWITCH = 128;   // the button number. The same as in Fight.java

const ORDER = Object.keys(WEAPONS);   // the normal shot is the first one

// Everything that this player can use, always in the same order: { weapon, ticks, shots }
export function carriedWeapons({ weapon, weaponTicks, weaponShots, stored }) {
  const inHand = { weapon, ticks: weaponTicks, shots: weaponShots };
  const all = [inHand, ...stored];
  if (weapon !== 'DROP') all.push({ weapon: 'DROP', ticks: 0, shots: 0 });
  return all.sort((a, b) => ORDER.indexOf(a.weapon) - ORDER.indexOf(b.weapon));
}

export function switchWeapon(player) {
  const carried = carriedWeapons(player);
  const place = carried.findIndex(({ weapon }) => weapon === player.weapon);
  const next = carried[(place + 1) % carried.length];
  player.stored = carried.filter(({ weapon }) => weapon !== next.weapon && weapon !== 'DROP');
  player.weapon = next.weapon;
  player.weaponTicks = next.ticks;
  player.weaponShots = next.shots;
}
