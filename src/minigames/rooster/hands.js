// Moving the hands of the clock the child sets. The minute hand moves in steps
// (60, 30, 15 or 5 minutes) and the hour hand follows it, as on a real clock.
import { minuteOf, normalize, timeOf } from './time.js';

// One step of the minute hand forwards (+1) or backwards (−1).
export const stepMinutes = (total, direction, step) => normalize(Math.round(total / step) * step + direction * step);

export const stepHours = (total, direction) => normalize(total + direction * 60);

// The minute hand dragged to `turn` (0 … 1 of a full turn, 0 at twelve). It snaps
// to the step and takes the shorter way, so crossing twelve moves the hour on.
export function dragMinuteHand(total, turn, step) {
  if (step >= 60) return normalize(total);
  const minute = (Math.round((turn * 60) / step) * step) % 60;
  let delta = minute - minuteOf(total);
  if (delta > 30) delta -= 60;
  if (delta < -30) delta += 60;
  return normalize(total + delta);
}

// The hour hand dragged to `turn`: it snaps to the nearest hour and keeps the minutes.
// The hand of 2:30 stands halfway between 2 and 3, so its minutes are taken off first.
export function dragHourHand(total, turn) {
  const minute = minuteOf(total);
  const hour = Math.round(turn * 12 - minute / 60);
  return timeOf(((hour % 12) + 12) % 12, minute);
}

// Angles in degrees, clockwise from twelve.
export const hourAngle = (total) => (normalize(total) / 720) * 360;
export const minuteAngle = (total) => (minuteOf(total) / 60) * 360;
