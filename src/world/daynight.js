// Follows the clock: evaluates the daylight now and then and blends the scene
// smoothly towards it, so changes never jump.
import * as THREE from 'three';
import { computeDaylight, directionOf } from './daylight.js';

const COLOR_KEYS = ['skyZenith', 'skyHorizon', 'sunColor', 'moonColor', 'hemisphereSky', 'hemisphereGround', 'cloudGlow'];
const NUMBER_KEYS = ['sunIntensity', 'moonIntensity', 'hemisphereIntensity', 'lightsOn', 'stars', 'sunGlow', 'sunVisible'];
const VECTOR_KEYS = ['sunDirection', 'moonDirection'];

// How quickly the scene follows a new evaluation (seconds).
const BLEND_TIME = 1.5;

function toState(daylight) {
  const state = { phase: daylight.phase, moonPhase: daylight.moonPhase, sunElevation: daylight.sunElevation };
  for (const key of COLOR_KEYS) state[key] = new THREE.Color(daylight[key]);
  for (const key of NUMBER_KEYS) state[key] = daylight[key];
  const sun = directionOf(daylight.sunElevation, daylight.sunAzimuth);
  const moon = directionOf(daylight.moonElevation, daylight.moonAzimuth);
  state.sunDirection = new THREE.Vector3(sun.x, sun.y, sun.z);
  state.moonDirection = new THREE.Vector3(moon.x, moon.y, moon.z);
  return state;
}

export function createDayNight(clock) {
  // With a sped-up debug clock the light has to follow quickly.
  const interval = clock.speed > 1 ? 0.1 : 30;
  let target = toState(computeDaylight(clock.now()));
  const state = toState(computeDaylight(clock.now()));
  let sinceEvaluation = 0;

  function evaluate() {
    target = toState(computeDaylight(clock.now()));
    sinceEvaluation = 0;
  }

  return {
    // The blended state the scene shows right now.
    state,

    update(dt) {
      sinceEvaluation += dt;
      if (sinceEvaluation >= interval) evaluate();
      const k = clock.speed > 1 ? 1 : 1 - Math.exp(-dt / BLEND_TIME);
      for (const key of COLOR_KEYS) state[key].lerp(target[key], k);
      for (const key of NUMBER_KEYS) state[key] += (target[key] - state[key]) * k;
      for (const key of VECTOR_KEYS) state[key].lerp(target[key], k).normalize();
      // The phase wraps from 1 to 0 and changes slowly anyway: no blending.
      state.moonPhase = target.moonPhase;
      state.phase = target.phase;
      state.sunElevation = target.sunElevation;
    },

    // Jumps straight to the current time, for example after a pause.
    snap() {
      evaluate();
      for (const key of COLOR_KEYS) state[key].copy(target[key]);
      for (const key of [...NUMBER_KEYS, 'moonPhase', 'phase', 'sunElevation']) state[key] = target[key];
      for (const key of VECTOR_KEYS) state[key].copy(target[key]);
    },
  };
}
