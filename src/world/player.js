// The avatar on the island: walks through a list of points and reports its arrival.
import * as THREE from 'three';
import { createAvatarModel, createMedal } from './models.js';

const WALK_SPEED = 5; // units per second
const TURN_SPEED = 10;

function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function createPlayer(scene) {
  const root = new THREE.Group();
  scene.add(root);

  let model = null;
  let avatarKind = null;
  let medal = null;
  // The points still to walk through; the first one is the current target.
  let route = [];
  let onArrive = null;
  let walkTime = 0;

  return {
    root,

    setAvatar(kind) {
      if (model) root.remove(model.object);
      avatarKind = kind;
      model = createAvatarModel(kind);
      medal = null;
      root.add(model.object);
    },

    // Hangs the medal of `animal` around the avatar's neck, or removes it with null.
    setMedal(animal) {
      if (medal) model.object.remove(medal);
      medal = animal ? createMedal(animal, avatarKind) : null;
      if (medal) model.object.add(medal);
    },

    walkTo(point, arrival = null) {
      this.walkRoute([point], arrival);
    },

    // Walks through `points` ({ x, z }) one after the other, without stopping in between.
    walkRoute(points, arrival = null) {
      route = points.map((point) => new THREE.Vector3(point.x, 0, point.z));
      onArrive = arrival;
    },

    stop() {
      route = [];
      onArrive = null;
    },

    faceTowards(point) {
      root.rotation.y = Math.atan2(point.x - root.position.x, point.z - root.position.z);
    },

    update(dt) {
      if (!model) return;
      model.update(dt);
      if (route.length === 0) {
        model.play('idle');
        model.object.position.y = 0;
        return;
      }
      model.play('walk');

      // Close to a point on the way, go on towards the next one.
      while (route.length > 1 && route[0].distanceTo(root.position) < 0.25) route.shift();
      const target = route[0];
      const toTarget = target.clone().sub(root.position);
      const distance = toTarget.length();
      if (distance < 0.05) {
        root.position.copy(target);
        route = [];
        model.object.position.y = 0;
        model.play('idle');
        const arrived = onArrive;
        onArrive = null;
        arrived?.();
        return;
      }

      toTarget.normalize();
      root.position.addScaledVector(toTarget, Math.min(distance, WALK_SPEED * dt));
      const heading = Math.atan2(toTarget.x, toTarget.z);
      root.rotation.y += shortestAngle(root.rotation.y, heading) * Math.min(1, dt * TURN_SPEED);

      // A small hop on top of the walk clip makes the steps feel bouncy.
      walkTime += dt;
      model.object.position.y = Math.abs(Math.sin(walkTime * 10)) * 0.04;
    },
  };
}
