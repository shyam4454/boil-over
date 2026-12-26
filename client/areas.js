// The four parts of the kitchen. Each one has its own wall, lamps, jars and shelves, so you always know where you are.
export const COOKING = 0;     // green
export const BAKING = 1;      // blue
export const BREAKFAST = 2;   // red
export const OLD = 3;         // only open when many people play

export const AREA_STARTS = [0, 1248, 2560, 3840];

export function areaOf(x) {
  return AREA_STARTS.findLastIndex(start => x >= start);
}
