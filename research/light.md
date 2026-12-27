# Light below the waterline

At a shallow ledge, pause and turn from the sun towards the rock. The bright lines on the stone are caustics. In **Live controls**, **God rays** changes the much fainter light visible in the water itself. **Seabed caustics** changes the light projected onto surfaces. Full clarity removes the shafts and drifting grains while leaving the pattern on the bed.

At a deep site, compare **Natural** and **Torch** on the same animal. The lamp restores local colour. Its position slightly above and to one side of the lens lets the edges of scales and grooves catch the light. A cool, low background leaves nearby silhouettes visible when the lamp is off. The brightness, absorption, depth limits and particle speeds are artistic choices for the simulator. They are not site measurements.

## Water and light

The [lens map](../src/fjord/optics/lenses.js) accumulates deflected samples on a repeating wave field. Its brightest crossings roll off gradually. The [caustic projection](../src/fjord/optics/caustics.js) averages shorter waves as the projected area of a pixel grows. The broader pool of light uses the same sample on rock, kelp and moving animals.

The [shaft pass](../src/fjord/optics/shafts.js) uses two filtered wave samples to shape long bundles of light. High quality also samples eight positions along the submerged part of the sightline, each with a wave lookup and an optional shadow comparison. The effect fades out by about 55 m depth. The [sunlight pass](../src/fjord/optics/sun.js) aligns the shadow atlas to a fixed grid and adjusts the four depth comparisons for the slope of the receiving surface.

The [torch](../src/fjord/optics/lamp.js) has a bright centre with a weaker spill. It illuminates both solid objects and [suspended matter](../src/fjord/optics/plankton.js). The grains settle or rise and turn independently in the current. Their positions follow simulation time, so pausing keeps them in place as the observer turns. The particle and clarity controls can disable the entire point draw.

## Materials

The guide and the dive share [tissue masks](../src/surface/anatomy.js) and a [skin shader](../src/surface/skin.js). The masks follow the sculpted eyes, fin webs and individual rays. Thin fin margins transmit more backlight than their thicker roots. Reflective scales use the texture height and the direction of the rows to vary the glint as an animal turns. The effect stays attached to the animal during a tail stroke.

The [seabed shader](../src/surface/bed.js) uses the existing sand and rock tiles. It leaves more of the broken shell faces exposed and shades a shallow bevel along cracks in the stone. Narrow crevices soften as they approach pixel size. The existing photographic seabed layer keeps its own detail.

The two views of the [coast](coast-water.md) share the wave field. Underwater, the sky and shore are filtered where they become compressed at the edge of Snell's window. The reflected bottom is a blurred approximation. Viewed from above, small glints stretch along the swell, and the slopes of breaking crests affect the brightness of foam.
