# Duesund movement

The original dive square uses the reef's swimming floor and cave geometry.
At the boundary, rocks that extend beyond the square retain the same rounded
collision surfaces over the coastal height field. The wreck supplies its own
hull contacts for swimmers and an upper surface for the submersible's probes.

Walking places the eyes 1.65 m above the supporting surface. The diver can
wade into water and swim with eyes up to 0.4 m above mean sea level. A
swimmer approaching a low pier at the surface can climb onto it. Descending
before reaching the pier lets the swimmer pass underneath where there is
room. The observer can also fly and descend onto the terrain.

The movement model uses short steps and a local grid of collision boxes.
Decks and ramps provide separate walking surfaces and overhead clearance.
Boxes approximate hulls, trunks, buildings, rails and other solid obstacles.
Small fittings, foliage, waves and the slight rocking of moored boats do
not move the collision boundaries. The body dimensions, step heights and
slope limits are simulation choices. They do not describe real access to
the shore, private buildings or vessels.

Run `node tests/coast-nav.test.mjs` from the project directory for the
deterministic movement checks.
