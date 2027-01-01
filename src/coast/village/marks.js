import {inMainlandBay} from './approach/stops.js'

// OSM way direction on Fv570 runs inland from the landing. Positive
// transverse offsets point to the driver's left, towards the ferry queue.
const chalk = 0xd3d2c5, ochre = 0xe0b04c;

function delineator(g, x, y, z, yaw, side) {
  const face = g.local(x, y, z, yaw);
  face.box(0, .38, 0, .116, 1.44, .068, 0xd6d5c9);
  const slope = .033 * side;
  for (const f of [-1, 1]) {
    const d = f * .035;
    face.quad([-.058, .745 - slope, d], [.058, .745 + slope, d],
      [.058, .995 + slope, d], [-.058, .995 - slope, d], 0x262928);
  }
  // Norwegian kantstolper have a single reflector when seen on the
  // driver's right and two circular reflectors on the opposite face.
  const d = .038 * side;
  face.quad([-.026, .792, d], [.026, .792, d], [.026, .948, d], [-.026, .948, d], 0xf2eee0);
  for (const h of [.816, .924]) {
    const ring = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * .25 * i;
      ring.push([.03 * Math.sin(a), h + .03 * Math.cos(a), -d]);
    }
    for (let i = 1; i < 7; i += 2) face.quad(ring[0], ring[i], ring[i + 1], ring[i + 2], 0xf2eee0);
  }
}

function distances(points) {
  const dist = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i], [x0, z0] = points[i - 1];
    dist.push(dist[i - 1] + Math.hypot(x - x0, z - z0));
  }
  return dist;
}

function paintRoad(v, road) {
  const { id, points, ys, normals, w } = road;
  const g = v.g.near(210);
  const dist = distances(points);
  const length = dist.at(-1);

  // Interpolate between the very same mitered cross sections that form
  // the road bed. Clip even the short dashes at grade and curve changes.
  function at(i, s, u) {
    const t = (s - dist[i - 1]) / (dist[i] - dist[i - 1]);
    const a = points[i - 1], b = points[i], l = normals[i - 1], r = normals[i];
    return [
      (a[0] + u * l[0]) * (1 - t) + (b[0] + u * r[0]) * t,
      ys[i - 1] * (1 - t) + ys[i] * t + .022,
      (a[1] + u * l[1]) * (1 - t) + (b[1] + u * r[1]) * t,
    ];
  }
  function stripe(start, end, offset, width = .105, color = chalk, last = offset, tail = width) {
    for (let i = 1; i < dist.length && dist[i - 1] < end; i++) {
      const s = Math.max(start, dist[i - 1]), e = Math.min(end, dist[i]);
      if (s >= e - .0001) continue;
      const a = (s - start) / (end - start), b = (e - start) / (end - start);
      const u0 = offset + (last - offset) * a, u1 = offset + (last - offset) * b;
      const wa = (width + (tail - width) * a) * .5, wb = (width + (tail - width) * b) * .5;
      const p = at(i, s, u0 - wa), q = at(i, e, u1 - wb);
      const r = at(i, e, u1 + wb), t = at(i, s, u0 + wa);
      if (wa < .0001) g.tri(p, q, r, color);
      else if (wb < .0001) g.tri(p, q, t, color);
      else g.quad(p, q, r, t, color);
    }
  }
  function arrow(s, u, direction) {
    if (direction > 0) {
      stripe(s - 2.1, s + .3, u, .2);
      stripe(s + .3, s + 2.1, u, 1.04, chalk, u, 0);
    } else {
      stripe(s - 2.1, s - .3, u, 0, chalk, u, 1.04);
      stripe(s - .3, s + 2.1, u, .2);
    }
  }

  const edge = w * .5 - .3;
  if (id === 7) {
    // The two queues merge into a single approach at the inland end.
    const blend = length - 21;
    for(const offset of [-1.54,-1.32])stripe(4.5, blend, offset, .105, ochre);
    for(const offset of [-1.54,-1.32])stripe(blend, length, offset, .105, ochre, offset+1.43);
    stripe(0, blend, edge);
    // Interrupt the outbound edge where the service loop rejoins Fv570.
    stripe(4.5, 28.8, -edge);
    stripe(30.8, 32.8, -edge);
    stripe(34.8, blend, -edge);
    for (const side of [-1, 1]) stripe(blend, length, side * edge, .105, chalk, side * 3.2);
    stripe(4.64, 5, 1.43, 5.54);
    stripe(5, 20, 1.43);
    for (let s = 22; s < blend; s += 5) stripe(s, s + 2, 1.43);
    for (const s of [10.5, 39]) {
      arrow(s, -2.86, 1);
      arrow(s, 0, -1);
      arrow(s, 2.86, -1);
    }
  } else if (id === 115) {
    // The marked queue gives way to broken edges before the first distance board.
    for (const side of [-1, 1]) {
      stripe(0, 10, side * edge, .105, chalk, side * 2.75);
      const pitch=(length-10)/Math.round((length-10)/6)
      for(let s=10;s<length-.1;s+=pitch)stripe(s,s+3,side*2.75);
    }
  } else {
    // Carry the broken white edges through each bridge joint. The decks
    // start a fresh 3 m dash at their first abutment. Share the residual
    // distance between all gaps, avoiding two dashes almost touching.
    const end = id === 24 ? length - 5 : length;
    const preceding = v.roads.find(r => r.bridge && r.points.at(-1)[0] === points[0][0] &&
      r.points.at(-1)[1] === points[0][1]);
    const start = preceding ? 6 - distances(preceding.points).at(-1) % 6 : id === 23 ? 3 : 0;
    const run = end - start;
    const pitch = id === 23 || id === 5 ? run / Math.round(run / 6) : 6;
    for (let s = start; s < end - .001; s += pitch) {
      for (const side of [-1, 1]) stripe(s, Math.min(end, s + 3), side * edge);
    }
    // Guardrails take over the bridge approaches and intervening causeway.
    if (id === 24 || id === 5) return;
    for (let s = 15; s < length - 9; s += 25) {
      if (id === 25 && Math.abs(s - 217) < 6) continue;
      const i = dist.findIndex(d => d >= s);
      const yaw = Math.atan2(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      for (const side of [-1, 1]) {
        if (id === 25 && inMainlandBay(s,side)) continue;
        const [x, y, z] = at(i, s, side * (w * .5 + .44));
        if (id === 23 ? z < -267 : z > -515) continue;
        const terrain = v.height(x, z);
        if (terrain < y - .3 || terrain > y + .22) continue;
        delineator(g, x, y, z, yaw, side);
      }
    }
  }
}

export function marks(v) {
  for (const road of v.roads) {
    if ([5, 7, 23, 24, 25, 115].includes(road.id)) paintRoad(v, road);
  }
}
