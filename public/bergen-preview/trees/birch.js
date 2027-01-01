// Betula pendula. The older scaffold climbs even where the last year's
// slender shoots hang nearly vertical under their own weight.
export function grow({ branch, spray, random }) {
  const range = (lo, hi) => lo + random() * (hi - lo)
  const step = ([x, y, z], a, run, rise, r) =>
    [x + run * Math.cos(a), y + rise, z + run * Math.sin(a), r]
  const phase = range(0, 2 * Math.PI)
  const base = [0, 0, 0, .39]

  // Shallow, interrupted root flares. Some disappear below the turf early.
  for (let i = 0; i < 7; i++) {
    const a = phase + i * .898 + range(-.23, .23)
    const scale = range(.7, 1.14)
    const shoulder = step(base, a, .16, .67 * scale, .133 * scale)
    const heel = step(base, a, .29, .18, .181 * scale)
    const toe = step(heel, a + range(-.32, .32), .23 * scale, -.155, .129 * scale)
    const bend = step(toe, a + range(-.52, .52), .28 * scale, range(-.1, -.025), .083 * scale)
    const tip = step(bend, a + range(-.4, .4), range(.2, .66), -.11, .032)
    branch([shoulder, heel, toe, bend, tip, step(tip, a, .21, -.12, .002)], 9, .77)
    branch([heel, step(toe, a, -.08, -.25, .145), step(bend, a, -.1, -.42, .01)], 7, .72)
  }

  const stem = [[0, -.37, 0, .445], base, step(base, phase, .016, .4, .328)]
  let heading = phase
  for (let i = 1; i <= 24; i++) {
    heading += range(-1.16, 1.16)
    const y = .4 + .45 * i
    const r = (.298 - .012 * i) * (i > 8 ? .86 : 1) * (i > 14 ? .91 : 1)
    stem.push(step(stem.at(-1), heading, range(.024, .095), y - stem.at(-1)[1], r))
  }
  branch(stem, 19)

  function shoot(p, angle, inclination, size, light) {
    const len = range(.8, 1.23) * size
    const end = step(p, angle, Math.cos(inclination) * len, Math.sin(inclination) * len, 0)
    spray(p.slice(0, 3), end.slice(0, 3), range(.68, 1.04) * size,
      light * range(.87, 1.12), range(-1.48, 1.48))
  }

  function bough(start, angle, strength) {
    const h = Math.max(0, (start[1] - 3) / 8)
    const exposure = Math.cos(angle) * start[0] + Math.sin(angle) * start[2]
    const span = Math.max(.32, (2.32 + .52 * Math.sin(5 * h) - 1.55 * h * h - exposure) * strength)
    const rise = Math.min(range(1.32, 2.47), 11.15 - start[1])
    const sag = (1 - h) * range(.42, 1.04)
    const sweep = range(-.53, .53)
    const wood = [start]
    const radius = Math.min(start[3] * .69, range(.062, .099) * strength * (1 - .56 * h))
    wood[0] = [...start.slice(0, 3), radius * 1.21]
    for (let j = 1; j <= 7; j++) {
      const t = j / 7
      const y = start[1] + rise * (1.52 * t - .52 * t * t) - sag * t ** 4 + range(-.07, .07)
      wood.push(step(wood[j - 1], angle + sweep * t + range(-.24, .24),
        span / 7 * (.61 + .68 * t), y - wood[j - 1][1], radius * (1.04 - t)))
    }
    branch(wood, radius > .052 ? 9 : 6, .95)
    const light = .75 + .29 * h
    const size = 1 - .23 * h
    let side = random() < .5 ? -1 : 1
    for (let j = 2; j <= 6; j++) {
      side *= -1
      const t = j / 7
      const a = angle + sweep * t + side * range(.53, 1.47)
      const reach = range(.58, 1.07) * size
      const lift = range(.31, .85) * (1 - .45 * h)
      const drop = range(.48, 1.13) * (1 - .84 * h) * t
      const r = Math.min(.028, wood[j][3] * .74)
      const p = [...wood[j].slice(0, 3), r]
      const q = step(p, a, reach * .25, lift * .64, r * .76)
      const mid = step(q, a + range(-.36, .36), reach * .32, lift * .36, r * .47)
      const elbow = step(mid, a - side * .24, reach * .27, -.27 * drop, r * .26)
      const tip = step(elbow, a - side * .42, reach * .16, -.73 * drop, .001)
      branch([p, q, mid, elbow, tip], 5, .79)
      const sun = light + .14 * t
      shoot(q, a + side * 1.27, range(.24, 1.25), size, light)
      shoot(mid, a - side * .96, range(.04, 1.07), size, sun)
      shoot(elbow, a + side * .65, range(-.83, .35), size, sun)
      shoot(tip, a, range(-1.55, -.97) + h * 1.38, size, sun)
      shoot(tip, a - side * 1.11, range(-1.16, -.46) + h, size * .91, sun)

      // A separate fork carries a second pendant strand.
      const dir = a + side * range(.84, 1.65)
      const fork = step(mid, dir, reach * .41, range(-.18, .26), r * .2)
      const tail = step(fork, dir + .26, reach * .24, -.62 * drop, .001)
      branch([[...mid.slice(0, 3), r * .35], fork, tail], 3, .68)
      shoot(fork, dir + .74, range(-.46, .68), size * .88, sun)
      shoot(tail, dir, range(-1.5, -.64) + h, size, sun)
    }
    for (let j = 0; j < 4; j++)
      shoot(wood[7], angle + sweep + (j - 1.5) * .78, range(-1.34, .12) + h * 1.25, size, light + .14)
  }

  // Unequal subordinate leaders fill two sectors of the crown.
  for (let i = 0; i < 2; i++) {
    const foot = stem[i ? 16 : 10]
    const a = phase + i * 2.64
    const axis = [[...foot.slice(0, 3), foot[3] * .64]]
    for (let k = 1; k <= 9; k++) {
      axis.push(step(axis[k - 1], a + range(-.57, .57), .31 - .023 * k,
        (10.05 + .53 * i - foot[1]) / 9, axis[0][3] * (1 - k / 9.35)))
    }
    branch(axis, 10)
    for (let j = 3; j <= 9; j += 2)
      bough(axis[j], a + (j % 4 === 1 ? 1 : -1) * range(.42, 1.48), range(.74, .98))
  }
  for (let i = 0; i < 18; i++)
    bough(stem[i + 8], phase + 2.4 * i + range(-.54, .54), range(.72, 1.09))
  for (let i = 0; i < 11; i++)
    shoot(stem[26 - i % 3], phase + 2.4 * i, range(.38, 1.54), .82, 1.17)

  const spur = step(stem[8], phase - 1, .47, .17, .012)
  const end = step(spur, phase - .68, .32, -.04, .001)
  branch([[...stem[8].slice(0, 3), .031], spur, end], 6, .84)
  for (let i = 0; i < 5; i++)
    shoot(i % 2 ? spur : end, phase - 2 + i * .68, range(-.77, .76), .53, .77)
}
