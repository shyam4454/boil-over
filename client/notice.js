// The short message at the start of a round: a new level, or a new part of the kitchen.
import { SMALL_KITCHEN } from './movement.js';

const NOTICE_SECONDS = 4;

let lastLevel = 1;
let lastKitchenWidth = SMALL_KITCHEN;
let text = '';
let shownAt = 0;

// Call this once for each frame. It returns '' when there is nothing to say.
export function noticeFor({ level, kitchenWidth }, seconds) {
  const isHarder = level > lastLevel;
  const isLarger = kitchenWidth > lastKitchenWidth;
  lastLevel = level;
  lastKitchenWidth = kitchenWidth;
  if (isHarder || isLarger) {
    const parts = [];
    if (isHarder) parts.push(`Level ${level}! Hotter stove, less water`);
    if (isLarger) parts.push('The old kitchen is open! Fly to the right');
    text = parts.join('. ');
    shownAt = seconds;
  }
  return seconds - shownAt < NOTICE_SECONDS ? text : '';
}
