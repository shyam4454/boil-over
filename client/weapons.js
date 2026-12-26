// How the shots of each weapon fly, so that your own shots can start before the server answers.
// The values must match Weapon.java. WeaponTest.java reads this file, so keep the part in {} as JSON.
export const WEAPONS = {
  "DROP": { "speed": 800, "radius": 10, "lifeTicks": 36, "gravity": 0, "bounces": false, "burst": 1, "startSpeedsY": [0] },
  "TRIPLE": { "speed": 800, "radius": 10, "lifeTicks": 36, "gravity": 0, "bounces": false, "burst": 1, "startSpeedsY": [-180, 0, 180] },
  "HEAVY": { "speed": 430, "radius": 24, "lifeTicks": 66, "gravity": 0, "bounces": false, "burst": 1, "startSpeedsY": [0] },
  "BOUNCY": { "speed": 520, "radius": 13, "lifeTicks": 130, "gravity": 1100, "bounces": true, "burst": 1, "startSpeedsY": [-160] },
  "JET": { "speed": 1700, "radius": 7, "lifeTicks": 40, "gravity": 0, "bounces": false, "burst": 1, "startSpeedsY": [0] },
  "PEAS": { "speed": 900, "radius": 7, "lifeTicks": 40, "gravity": 0, "bounces": false, "burst": 3, "startSpeedsY": [0] },
  "TOAST": { "speed": 420, "radius": 15, "lifeTicks": 100, "gravity": 1300, "bounces": false, "burst": 1, "startSpeedsY": [-700, -480] },
  "FREEZE": { "speed": 700, "radius": 13, "lifeTicks": 44, "gravity": 0, "bounces": false, "burst": 1, "startSpeedsY": [0] }
};
