# Daylight at Duesund

The sky uses the simulation clock and the five settings from the existing
[fjord forecast](../src/fjord/weather/forecast.js). The same
[light transfer](../src/fjord/weather/light.js) drives the sea and the
coast. At the surface it is evaluated at full daylight. The sun follows
the direction already used by the Duesund reef. Colours, cloud heights,
wind, rain and visibility are artistic estimates. No historical or live
weather observations are involved.

The sky, mirror and underwater view of the shore share the sun, horizon
colour and exponential fog. An atmospheric gradient and a solar disc sit
behind two moving cloud layers. Thin upper streaks cross a low bank with
a nominal base at 680 m. The shader samples the bank from front to back
and toward the sun to shade the undersides. One seamless 512 × 512 texture
is generated locally from gradient noise and rounded cells. The cloud
shapes and camera parallax are approximate, especially near the horizon.
Cloud cover changes illumination across the coast as a whole.

One local shadow map follows the viewer. The mirror reuses it. The map
covers 192 m at High, 152 m at Medium and 112 m at Low, with the final
resolution limited by the device. Shadows fade on high flights. The far
hills keep their terrain shading and haze. The underwater camera keeps the
original diving renderer and skips the daylight shadow pass.

During showers a single instanced draw adds wind-driven rain in front of
the composed view. The depth buffer hides drops behind the visible land
and boats. Up to six nearby flat roof or deck footprints provide shelter.
These footprints approximate the structure, so gaps, moving vessels and
sloped eaves can differ from the visible geometry.
