// How the shots of each weapon fly, so that your own shots can start before the server answers.
// The values must match Weapon.java. WeaponTest.java reads this file, so keep the part in {} as JSON.
export const WEAPONS = {
  "DROP": { "speed": 800, "radius": 10, "lifeTicks": 36, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] },
  "TRIPLE": { "speed": 800, "radius": 10, "lifeTicks": 36, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [-180, 0, 180] },
  "HEAVY": { "speed": 430, "radius": 24, "lifeTicks": 66, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] },
  "BOUNCY": { "speed": 520, "radius": 13, "lifeTicks": 130, "gravity": 1100, "landing": "BOUNCES", "burst": 1, "startSpeedsY": [-160] },
  "JET": { "speed": 1700, "radius": 7, "lifeTicks": 40, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] },
  "PEAS": { "speed": 900, "radius": 7, "lifeTicks": 40, "gravity": 0, "landing": "STOPS", "burst": 3, "startSpeedsY": [0] },
  "GRAPES": { "speed": 760, "radius": 8, "lifeTicks": 46, "gravity": 700, "landing": "STOPS", "burst": 1, "startSpeedsY": [-330, -220, -110, 0, 110] },
  "TOAST": { "speed": 420, "radius": 15, "lifeTicks": 100, "gravity": 1300, "landing": "STOPS", "burst": 1, "startSpeedsY": [-700, -330] },
  "FREEZE": { "speed": 700, "radius": 13, "lifeTicks": 44, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] },
  "SOAP": { "speed": 420, "radius": 14, "lifeTicks": 600, "gravity": 1100, "landing": "SLIDES", "burst": 1, "startSpeedsY": [-200] },
  "BUBBLE": { "speed": 430, "radius": 20, "lifeTicks": 75, "gravity": -100, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] },
  "SODA": { "speed": 260, "radius": 15, "lifeTicks": 1800, "gravity": 1100, "landing": "SLIDES", "burst": 1, "startSpeedsY": [-260] },
  "EGG": { "speed": 620, "radius": 14, "lifeTicks": 90, "gravity": 800, "landing": "STOPS", "burst": 1, "startSpeedsY": [-230] },
  "TACKS": { "speed": 1100, "radius": 9, "lifeTicks": 40, "gravity": 0, "landing": "STOPS", "burst": 1, "startSpeedsY": [0] }
};
