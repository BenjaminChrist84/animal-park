// Finds the way along the park's paths (see createPathGraph in parkLayout.js).
// Plain { x, z } points, no 3D.

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The closest point to `point` on the segment from `a` to `b`, and how far along it is (0..1).
function closestOnSegment(point, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSquared));
  return { point: { x: a.x + dx * t, z: a.z + dz * t }, t };
}

// The point on the path network closest to `point`: { point, edge, distance }.
export function nearestOnPaths(graph, point) {
  let best = null;
  for (const edge of graph.edges) {
    const { point: closest } = closestOnSegment(point, graph.nodes[edge.a], graph.nodes[edge.b]);
    const gap = distance(point, closest);
    if (!best || gap < best.distance) best = { point: closest, edge, distance: gap };
  }
  return best;
}

function neighbours(graph) {
  const lists = graph.nodes.map(() => []);
  for (const { a, b, weight = 1 } of graph.edges) {
    const length = distance(graph.nodes[a], graph.nodes[b]) * weight;
    lists[a].push({ node: b, length });
    lists[b].push({ node: a, length });
  }
  return lists;
}

// Dijkstra from several start nodes with a starting cost each, to node `goal`.
// Returns the node indices of the cheapest way, or null if there is none.
export function shortestPath(graph, starts, goal) {
  const lists = neighbours(graph);
  const cost = graph.nodes.map(() => Infinity);
  const previous = graph.nodes.map(() => -1);
  const done = graph.nodes.map(() => false);
  for (const { node, cost: startCost } of starts) cost[node] = Math.min(cost[node], startCost);

  // The graphs here have a few dozen nodes, so a simple scan is fast enough.
  for (;;) {
    let current = -1;
    for (let i = 0; i < cost.length; i++) {
      if (!done[i] && cost[i] < Infinity && (current < 0 || cost[i] < cost[current])) current = i;
    }
    if (current < 0) return null;
    if (current === goal) break;
    done[current] = true;
    for (const { node, length } of lists[current]) {
      if (cost[current] + length < cost[node]) {
        cost[node] = cost[current] + length;
        previous[node] = current;
      }
    }
  }
  const path = [];
  for (let node = goal; node >= 0; node = previous[node]) path.unshift(node);
  return path;
}

const SAME_POINT = 0.05;

// The points the avatar walks through from `from` to node `goal`: first onto
// the nearest path, then along the paths. If the goal is closer than the
// nearest path, it walks straight there.
export function planRoute(graph, from, goal) {
  const target = graph.nodes[goal];
  const entry = nearestOnPaths(graph, from);
  if (distance(from, target) <= entry.distance + SAME_POINT) return [{ ...target }];

  const { a, b } = entry.edge;
  const starts = [
    { node: a, cost: distance(entry.point, graph.nodes[a]) },
    { node: b, cost: distance(entry.point, graph.nodes[b]) },
  ];
  const nodes = shortestPath(graph, starts, goal);
  const route = [entry.point, ...nodes.map((node) => ({ ...graph.nodes[node] }))];
  // Skip points the avatar is already standing on.
  return route.filter((point, i) => distance(point, i === 0 ? from : route[i - 1]) > SAME_POINT);
}

// Total length of a route, starting at `from`.
export function routeLength(from, route) {
  let length = 0;
  let previous = from;
  for (const point of route) {
    length += distance(previous, point);
    previous = point;
  }
  return length;
}
