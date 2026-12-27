# V4 assembly

`model.js` assembles the bike. The bodywork, drivetrain and cockpit share a rigid frame. Each wheel spins independently of its brake calipers, and the front axle turns with the fork. The rider's suit has a second, tucked pose. The helmet moves as a rigid unit.

All dimensions use metres after conversion from the component drawings. The coordinate convention is `[right, up, forward]`. The kit mirrors the final component into Three.js Z. Geometry passed to `add` already uses Three.js coordinates.

## Geometry kit

The supplied `kit` contains `T` (Three.js), `parent`, the shared `paint` palette, `batch` and `lamp`. The builder merges indexed geometry once per finish per moving group. The available finishes are `gloss`, `matte`, `cloth`, `metal`, opaque `glass`, translucent `smoke` and unlit `lit`. The dashboard and dynamic brake lamp use separate meshes.

* `tri` and `quad` add flat faces with a single colour.
* `surface(rows, color, wrap)` lofts equal-length rows of points with shared normals. Wrapping joins the first and last columns.
* `add(geometry, color)` consumes the supplied buffer geometry, computing normals when needed. Omit the colour to use the geometry’s per-vertex colours.
* `shape(geometry, point, color, angle)` rotates about X in radians and translates to the supplied point before batching.
* `rod`, `ring`, `box` and `oval` add mechanical details.

The clear coat and mirrors use an approximate sky reflection. The chain links and indicator lenses are static. The engine audio, wheel rotation, dashboard, brake light and riding posture respond to the drive state.
