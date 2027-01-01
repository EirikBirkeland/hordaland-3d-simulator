# Hordaland · 3D exploration simulator

Explore the roads, islands and fjords of western Norway in your browser. Ride a motorcycle onto the ferry at Duesund and follow the coastal roads south to Bergen. Fly a jet over Øygarden, or dive into the fjords and use the field guide to identify the marine life you encounter.

Bergen is part of the main map. You can ride into the city from the coast or start at Danmarksplass. The simulator runs in a browser with WebGL 2 and `DecompressionStream` support.

## Project layout

Run `npm start` here and open [Hordaland](http://127.0.0.1:4873/) or [start at Danmarksplass](http://127.0.0.1:4873/?coast=danmarksplass). The game runs straight from source with the included Three.js files. Keep the same browser, hostname and port to reuse local saves.

| Folder | Contents | In Git |
| --- | --- | --- |
| `src/` | Game code, scenery and models | Yes |
| `public/` | Runtime terrain, music, textures and other assets | Yes |
| `research/` | Field notes, references and species data | Yes |
| `vendor/`, `tools/`, `tests/` | Libraries, generators and checks | Yes |
| `dist/` | Standalone viewer, exported models, films, screenshots and release archives | No |
| `profiling/` | Performance reports, captures and benchmark sessions | No |
| `work/` | Local terrain caches, mapping inputs and working references | No |

Use `npm install` for the optional build dependency, then `npm run build` to write `dist/Hordaland.html`. Open that file directly to play offline, including the full Bergen map. A fresh Git checkout can run the game without the three untracked folders. Keep separate copies of these folders if you need the raw surveys or historical exports. The source zip in `dist/` is a snapshot from before the migration.

## Exploring the new sites

At Duesund, open **M → Viewpoint** on the coast or road map. Views cover Hosteland sentrum, Duesund, Masfjordnes, Matre, Storevatnet, Romarheim, Brekkestranda Fjordhotel, the two crossings south of Knarvik and Bryggen. Most views open in Observer mode. Underwater lake views open in Diving mode. Direct links use `?coast=hosteland`, `?coast=duesund`, `?coast=masfjordnes`, `?coast=masfjordnes-kai`, `?coast=sandnes`, `?coast=sandnesbryggja`, `?coast=kommunehuset`, `?coast=sandneskafeen`, `?coast=sandnes-gard`, `?coast=brekkestranda` and `?coast=brekkestranda-sea`.

### Duesund to Masfjordnes

Start with `?ride=ferry`, or press **Q** at the regular Duesund bike start to face the ramp. On green, roll straight aboard with **W** and brake with **Space**. Stay on the bike or park with **Esc**, look around and press **E** to remount. The ferry spends 30 seconds loading, then sails for 100 seconds after the barriers close. The opposite gate opens at the next quay. For a missed sailing, stop near the slip and choose **M → Wait for ferry**. This advances the ferry service while leaving the rest of the world on its own clock.

Turn right past Sandnes kyrkje for **Austfjordvegen**. Fv570 continues through Hope and Kvingo, over Kjekallevågen bru and on to E39 at Andåskrysset. Take the left turn for Matre or the right turn for Bergen. The eastern branch, **Andvikvegen**, ends beyond Bogen. See the [south bank road notes](research/south-road.md).

Choose **M → Destination** to plan a ride. Open `?spawn=masfjordnes&ride=bergen` for the 76.9 km southern ride, `?spawn=bergen&ride=masfjordnes` for the reverse, or `?spawn=masfjordnes&ride=matre` to head north on E39. **Q** sets up the return to your departure quay. The old `?ride=masfjordnes` shortcut starts at the southern ferry landing. Open `?coast=kjekallevagen` for a view across the bridge.

The [village notes](research/masfjordnes-village.md) and [terminal notes](research/landmarks.md) distinguish mapped and photographed details from estimates.

* **M → Coast & wreck → Grunnevika** opens on the tidal flats on the west side of Duesund. Select **Grunnevikholmen** to see the inlet from above.
* **M → Deep fjord → Trollkrabbe** opens over the 298 m sounding northeast of Duesund. Select **Sponge wall** to see redfish against the rock. Turn the light from **Natural** to **Torch** to compare the [effects of depth and light](research/light.md).
* **M → Coast & wreck** includes five [new coastal dives](research/habitat.md) at stops 21–25. Choose **Twin arches** to swim through the openings or **Chockstone cleft** to inspect the animals on the wall.
* **G → New species** filters the guide to [32 additions](research/fauna.md). Select an animal to inspect the master model, follow it or take control. The studies draw on photographic references and anatomical accounts. In some cases the available material was limited to captions and indexed descriptions.
* In **Vågen**, visit **Jordan’s den**. Approach the lobster during a feeding trip in Diving mode and watch the next excursion. [Animal memory](research/minds.md) covers this response, territories, cleaning, hunting and shoal escapes. Selected residents retain experiences between visits when local storage is available. Launching with `seed` or `pause` bypasses those saved memories.

## Touring Hordaland

Take the airport road from Bergen to Flesland with `?spawn=bergen&ride=flesland`. You can ride west across Sotra and Øygarden, north through Askøy to Herdla, east around Osterøy, or up through Nordhordland via Holsnøy, Radøy and Austrheim. Use `?spawn=fedje` for the separate island ride to Stormark. The minimap zooms out at speed.

Choose **Jet** or press **Y** to start at 720 km/h, at least 1,400 m above sea level. Open `?jet=flesland` for a runway approach. Hold the right mouse button and drag to steer or use A/D to bank and ↑/↓ or Space/C to pitch. W/S adjusts speed between 260 and 1,200 km/h. Hold either Shift key for afterburner up to 3,600 km/h. Release to coast back to the normal limit or press S to brake. Left-drag to look, B to change camera, M to pick a flight location, R to reset, Esc to leave. The jet turns back at the map boundary.

### Grand Theft Duesund

Open a job from Help or use a direct link. Press R to retry. Jobs leave your free-roam save alone.

| Link | Job | Goal |
| --- | --- | --- |
| `?gtd=1` | Wrong plates | Get the V4 to Hosteland and stop inside the marker. |
| `?gtd=2` | Excess baggage | Reach Flesland from Bergen before time runs out. Speeding builds heat. |
| `?gtd=3` | Borrowed wings | Fly north from Flesland through four gates to Duesund. |

## Riding from Duesund

Choose **Ride** or press **E** in Observer. The bike is parked by the ferry. You can also open `?ride=byrknes`, `?ride=hosteland` or `?ride=matre` with the route selected. Click the destination or press **M** to plan a route on the [regional road map](research/road-network.md).

**M → Spawn** lets you start on either shore immediately. Pick a location from the list or click the map. Scroll to zoom and drag to pan. Turn off **Snap to road** to place the motorcycle on dry ground at the exact point you click. All locations are unlocked. Open `?spawn` for the picker, `?spawn=storevatnet` for the lake or `?spawn=matre&ride=bergen` to start at Matre facing along the route to Bergen.

| Action | Control |
| --- | --- |
| Accelerate through six gears to 1,200 km/h | W |
| Triple engine acceleration with nitro | Hold either Shift with W |
| Steer manually on pavement and off road | A / D |
| Steer gradually | Hold the right mouse button and drag horizontally. Hold the offset to sustain the turn. Return to the press point or release to straighten. |
| Look around while riding | Left-drag |
| Brake | S or Space |
| Release the bike and deploy the paraglider outdoors | Glide or X |
| Steer, dive or brake under the wing | A / D, W, S or Space |
| Return to Observer at your current position | Land the paraglider or press Esc while gliding |
| Toggle steering assist, initially off | Z |
| Turn around while stopped | Q |
| Switch helmet and chase cameras | B |
| Park here or remount | Esc / E |
| Reset to the ferry in manual mode | R |
| Change radio station | N |
| Adjust engine and music levels separately | Select the station name |

The **Irresponsibility Rating** beside the speed-limit sign shows the percentage over the current limit. Riding at 150 km/h in a 50 zone reads **200%**. At or below the limit it reads **0%**. The planned route and manual riding use the same road segments in both directions. Unmapped limits default to 80 km/h. The rating pauses when the bike is off road, airborne or aboard the ferry. The rating has no effect on handling.

### Riding over a crest

Mouse steering starts gently and reaches full lock at 180 pixels to either side of the press point. The outer part of the drag allows tighter turns than the keyboard in manual mode.

In manual mode the bike can leave any road or hillside when the surface drops away. Hold **W** through takeoff to coast, then release and press **W** to pitch forward. **S** pitches back. Hold either for a flip. **A/D** make small airborne turns. Release the pitch controls to let the bike settle toward the flight path. The engine and nitro reconnect on landing. An awkward landing costs speed. A splash returns you to the last solid edge. With **Z** steering assist enabled, the guided ride stays on the route.

The [roadside scenery](research/roadside.md) includes bus stops, poles, stone retaining walls, driveways, mailboxes and new guardrails. Occasional oncoming cars are scenic traffic and have no crash physics.

Each of the [26 regional destinations](research/road-places.md) has custom scenery within 100 m of the road pin. The side lanes, slipways and access bridges are scenery. The routing map still follows the surveyed network.

### Risnefjorden jump

Press **M** while riding and choose **Fjord jump**, or open `?ride=jump`. This places the regular motorcycle on a raised road facing west toward Brekke. Ride straight off the lip or steer off either side. You can land on the second deck, overshoot it into the hills, or deploy the paraglider with **X**. Throttle and nitro work again as soon as the tyres touch down. The next hill can launch you straight back into the air.

**R** returns to the start of the ramp until you select a road or park. **Esc** parks as usual. The ramps are fictional additions to the surveyed terrain.

## Diving

**Observer** is the default. Your camera has no position in the animals’ danger calculations. Press **V** or select **Diving** to put a diver in the water. Watch the edge of the mask and the bubbles rising as you breathe. A close approach can scatter fish, startle a ray or send a lobster back towards cover. **Find** moves with an animal in Observer mode. In Diving mode it brings you close once, leaving the animal free to swim away.

The first view is the shallow kelp ledge at Duesund. Press **G**, search for **blåstål**, then choose **Find in Duesund**. The camera moves with the fish and the status at the bottom shows its activity. Move away or press **Escape** to release it.

For deeper water, search for **havmus** and select **Find in Norskerenna** to jump straight to a rabbit fish over 320 m down. Press **M** and choose **Whale passage** to return to the upper water column. To inspect photographic coverage, press **4**, open settings and toggle **ROV photographs**.

| Action | Control |
| --- | --- |
| Look around | Drag or use arrow keys |
| Swim in the direction you are looking | W or S |
| Move sideways | A or D |
| Ascend or descend | Space or C |
| Swim faster | Hold Shift |
| Select a dive or a specific entry point | M or click the minimap or site name |
| Jump between Duesund ferry landing and the original reef | J or Shore / Reef |
| Performance overlay | F3 or Dive settings → Show performance |
| Screenshot mode | F8 or the camera ∞ button in the top right |
| 16:9 recording frame | F9 or Dive settings → Camera → 16:9 recording frame |
| Live controls, three presets and a comparison view | T or Dive settings → Live controls |
| Edit the curled octopus’s skin in the guide or in the water | K or Live controls → Octopus patterns |
| Change site directly | 1 through 4 |
| Return to the entry point | R |
| Open the guide | G or click an organism |
| Rotate and zoom a specimen | Drag to turn, scroll or pinch to zoom. Alt-drag pans. Press 0 in the specimen view to reset |
| Follow a specimen | Find in the guide. Move to release |
| Switch between Observer and Diving | V |
| Inhabit your current subject | I or Inhabit in the guide |
| Equip or stow the fork | F |
| Reach with the fork | Click where you want to reach, or E straight ahead |
| Play or pause music | Round play button beside Music |
| Next track | N or Next track |
| Tracks, playback position, volume and ratings | Click Music or the current title |
| Pause life while moving freely | P |
| Switch the light on or off | L |
| Hide the interface | H |
| Close a panel or restore the interface | Escape |

Phone controls include drag to look and arrows to swim. The book icon inside the mobile guide opens the species list. Settings control water clarity, light, near detail and a frame rate and triangle counter. Maximum clarity removes suspended particles and most water attenuation. The square still has a finite horizon.

## Octopus patterns

Press **K** to inspect the curled octopus (*Eledoneblekksprut*) without leaving your dive site. Click the mantle, the head and web, or any of the eight arms to edit that region. Drag to rotate. The menu also lets you select **All arms** or **Whole animal**. **Copy** samples the first region in the selection. Choose a different region and press **Paste** to transfer the design.

Start with any of 12 looks or edit the three colours. **Mark A** and **Mark B** are independent layers over the ground colour. Mix spots, rings, bands, marbling and other markings, adjust spacing in millimetres and use positive or negative drift to move them. **Pulse** sends a wave of darkening along the body and arms. **Freeze** holds the moving display while the editor is open. **Original** and **Custom** compare the natural skin and your design. The custom patterns are artistic interpretations.

**Find in Vågen** follows an octopus in the water. **Inhabit** gives you control of it. In either view **K** opens the live side panel, **[** and **]** cycle through whole-animal looks and **5–8** recall your quick saves. **Save** under each number stores the entire animal, even when editing one arm. Both octopuses in Vågen share the design. The current edit and four saves stay in this browser for this file or site when local storage is available. **Reset all** leaves your quick saves intact.

## Live controls

Press **T** and drag the view or move with WASD while adjusting the image. **P** freezes the simulation for a repeatable comparison. You can still move the camera and change settings. **Original** previews the factory settings. **Adjusted** returns to your current edit. Closing the panel keeps the edit. **Reset** restores the defaults for these controls. Resolution, the small-detail distance, lens focus and the torch mode remain separate in Dive settings.

* **Light** adjusts direct sunlight, ambient light, shafts, caustics and torch strength. The torch slider scales the current light mode. Choose Torch in Dive settings if Natural is selected.
* **Water & weather** controls the weather, water clarity, blue tint, suspended particles and surface ripples. At 100% the surface follows the weather. Lower values calm the short ripples. Higher values add wind even under clear skies. Full clarity removes suspended particles.
* **Duesund coast** controls tree detail distance (50–500 m), reflection resolution, the width of the local shadow map, cloud shadows, contact shading, air haze and reflection strength. Widening the shadow map trades some sharpness for coverage. Reflection resolution is a percentage of the canvas width and height on High. Try the [Grunnevika panorama](http://127.0.0.1:4873/?coast=panorama) to see the changes.
* **Photo mode · F8** controls the number of anti-aliasing samples per pixel. The default 8× draws eight slightly offset views at one simulation instant and averages them in linear light. At 1× the normal render path retains unlimited draw distance while F8 is on. The sample count is saved. The F8 toggle lasts for the session.
* **Camera & colour** controls vertical field of view, brightness, contrast and saturation. The final three affect the rendered canvas and leave the interface unchanged.
* **Motion** adjusts free travel and submersible speed separately from the simulation clock.

Select a slot and press **Save** to store the displayed values. **Load** applies a saved slot. The three slots use browser storage for this file or site. Moving to a different path, browser or private session may change what is available. When storage is blocked they last for this tab only. The viewer also saves changes to Dive settings and Live controls automatically in local storage, independently of the three preset slots. Before is temporary. Launch options override saved values for that visit. The standalone file and local server have separate settings. Vessel sounds resume on the first interaction at Duesund.

## Performance display

**Settings → FPS preserver · 165 FPS** targets a 6.06 ms frame. The yellow hard hat means the preserver is on. Click the hat to turn it off. Re-enable it in Settings. The choice is saved per browser and starts enabled. **F3** controls the separate performance display.

Above water, slow frames shorten the full-detail tree range and remove distant stands. During rides the preserver can also lower shadow and reflection resolution, reduce postprocessing and skip sea reflections inside tunnels and on high mountain passes. Below 56 FPS the game can limit the 3D image to 3 million pixels and then about 2.07 million. The interface stays at display resolution. F3 shows the current drawing buffer size. A faster sustained rate allows the buffer to grow again. **P** restores the selected settings for still photos. Disable the preserver to keep your chosen settings during the ride. Display and GPU limits still apply.

**Recording frame** · Press **F9** to center the game and HUD in a 16:9 frame with black borders. The choice is saved locally. Fullscreen works independently. On a 5120 × 2160 display, fullscreen leaves 640 black pixels on each side of the 3840 × 2160 picture. Crop those borders in your recorder for a 4K video. Press **H** for a clean view and **F9** again to restore the full window. The frame controls composition only. F3 shows the current render resolution, which can vary with supersampling and FPS preserver.

**Screenshot mode** lifts distance cutoffs across the current scene. Click the camera again or press **F8** to restore your normal range. The toggle is temporary and leaves your saved settings alone. Terrain, water clarity, haze, level of detail and the camera frustum still apply. Large views can be expensive. At full range, an aerial view can include millions of submerged triangles, even if the water hides most of them. **P** pauses movement and **H** hides the interface for a clean shot. Use your usual screenshot shortcut to save it.

Use **F3** or **Dive settings → Show performance**. The **60 s average** shows frames per second over the last minute of active rendering. During the first minute it uses the time available. Sampling continues with F3 off and skips pauses, scene loading, the field guide and background tabs. The panel counts triangles submitted per frame across all passes, including reflections, shadows and photo samples. It also reports frame rate, mean frame time, draw calls and estimated WebGL storage for buffers, textures and renderbuffers. JS heap appears when the browser provides it. The WebGL estimate excludes driver overhead and the display buffers. It cannot measure physical VRAM residency.

Run `npm start` in the source folder for [live hardware counters](http://127.0.0.1:4873/?stats=1). The local server samples system RAM and CPU use about once a second while the panel is open. **CPU busy** sums busy fractions across logical processors. For example, 4.0 / 32 means the equivalent of four fully occupied threads across the machine. Each bar shows one logical processor. With `nvidia-smi` available, the first NVIDIA device reports its total VRAM use, GPU load, temperature and power. System readings include other applications.

## Solo submersibles

Press **U** or choose **Sub** to launch a vessel at the nearest clear water. Use **WASD**, **Space**, **C**, **Shift** and dragging as you would when swimming. **B** switches between the pilot’s seat and the exterior camera. **O** switches between the bow and chase angles. The wheel zooms the outside view. **Esc** returns to Observer. The map and animals follow the hull’s position even in chase view.

| Vessel | Design | Cruise | Vertical speed |
| --- | --- | --- | --- |
| Lunde | Clear observation dome | 2.60 m/s | 1.45 m/s |
| Pil | Streamlined survey hull | 5.20 m/s | 1.64 m/s |
| Krabbe | Compact work sub with a grabber | 1.85 m/s | 1.16 m/s |
| Dyp | Pressure sphere and deep descent | 2.25 m/s | 3.15 m/s |
| Skate | Wide hydrofoil with recessed fans | 4.25 m/s | 1.76 m/s |

These are original simulation designs. Each has one seated operator and its own cruise speed, turn rate and climb rate. The grabber, propellers and operator are fixed model details. Clearance checks approximate the hull using a sphere and floor probes. Small protrusions can clip tight openings. Open `Hordaland.html?site=duesund&sub=skate&bow` to start with an outside view, or replace `bow` with `cockpit`.

**Hordaland-vessels.html** is a separate offline model viewer. Drag to rotate, use Shift and drag to pan, or use the Profile and Plan buttons. It opens on the [DS Masfjord exterior](research/masfjord.md). The five GLB submersibles face negative Z. The steamer faces negative X. All exports use metres with Y up.

## Watching wildlife

Press **M** in Vågen or choose **M → Reef detail** in Duesund for these stops.

* **Jordan’s den** in Vågen and **Lobster den** in Duesund look directly into a resident’s shelter. Watch for the lobster to forage, then approach in Diving mode. The resident backs in tail first. A lobster keeps its den through player control and release.
* **Shrimp crevice** looks into a split in a rock. Swim closer in Diving mode, withdraw and wait to see the shrimp emerge in stages.
* **Wrasse cleaning station** pairs a goldsinny and a larger ballan wrasse. The smaller fish pecks at the flank. The simulation counts parasites and models mouth contact. Disturbance interrupts the visit.

Keep still in Diving or Sub mode and some fish will approach, circle and leave. Animals and vehicles part nearby vegetation. Crab tracks fade, lobsters move loose gravel and flatfish disturb sediment as they bury themselves. Observer remains invisible to wildlife.

On normal dives the viewer saves coastal residents’ remembered feeding and resting spots and territorial wins on site changes and when leaving the page. Saves are local to the browser. Without local storage they survive only within that tab. The `seed` and `pause` launch options bypass saved memories for repeatable captures. Recruits start fresh. These are staged behaviours for exploration.

## Exploring the changes

At Duesund open **M → Reef detail** and select **Sea cave** or **Lower arch**. Swim straight ahead through either opening. **Split ridge** and **Glacial drop** take you farther along the rock face. These four stops explore formations modelled by hand and by procedural rules over the charted slope. The caves are imagined and have no surveyed counterparts in the data.

At the **Shell bed** in Vågen, watch the mussels and anemones on the boulder. Switch to Diving to see small shrimp retreat as you approach. In the kelp garden each blade bends separately. Look for worn edges, holes and splits near the tips.

**Settings → Small detail distance** sets how far you see tiny plants, shells and rock colonies, from 1 to 50 m. The default is 16 m. Drag while paused to compare the same view. The browser remembers your choice when local storage is available. Longer distances can lower the frame rate, especially in dense gardens.

Follow a cod to see its jaw, gill covers and eyes move. The 31 free-swimming fish species have individual movement profiles. Crabs adjust their footing on uneven ground, lobsters probe with their antennae and resting flatfish gradually bury themselves in the sediment.

Predators pursue prey and scavengers visit the remains. Each site starts with the remains of one earlier catch so you can see scavenging straight away. The simulation keeps up to eight sets of remains and replenishes schools over time. Player challenges remain nonlethal.

In **Settings → Weather**, choose **Changing skies** for a cycle of roughly three minutes, or choose **Clear**, **Overcast**, **Rain** or **Storm**. Clear is the default. Weather changes the surface and the light below it. Currents follow their own timing.

On High detail, turn on **Depth of field** to focus automatically on a tracked animal or the centre of the frame. Manual focus covers 0.1 to 50 metres. **Supersampling** is a separate control with 1.5× and 2× options. Both effects start off. The renderer limits image size to about 12.6 megapixels or the device limit, whichever is lower.

For a storm with manual focus, open `Hordaland.html?site=duesund&spot=7&weather=storm&dof=1&focus=2&ss=1.5`. Weather values are `clear`, `drift`, `overcast`, `rain` and `storm`.

## Underwater lighting and seabed

Try **Vågen → Kelp garden** for light on the cod and the swaying canopy. **Vågen → Shell bed** gets close to the boulders. At **Duesund → Shallow ledge**, look down to see moving patterns of sunlight cross the lobster and the sand. The tide, animal motion, shadows and surface light all pause with **P**.

**Settings → Inside 10 m** controls both nearby models and rendering cost.

| Setting | Lighting and bottom detail |
| --- | --- |
| High | Light traced through the water, a 2048 × 2048 sunlight shadow map, fine contact shading and the full nearby gravel field |
| Medium | A 1024 × 1024 shadow map, simpler light shafts and a smaller radius for shell chips |
| Low | A single rendering pass with animated caustics and contact masks. The smallest gravel is omitted. |

The light field uses a periodic wave surface. Its refracted patterns move across the rock, kelp and animals. At full clarity, water shafts and suspended particles disappear while surface lighting remains. In deep water the extra shadow pass switches off. The seabed follows the original chart grid. Patches of sorted gravel, sand ripples, calcareous tubes and barnacles are procedural. Close debris is generated in repeatable two-metre cells. Hola keeps its ROV image layer free of this extra scatter. Tail beats close to sand and a diver swimming just above it can stir short-lived clouds of sediment.

Open **Hordaland-seven.html** for 16 comparisons between this build and the previous one. Drag the divider to compare the same camera position and seed. The two storm scenes and the lobster focus example deliberately enable those effects in the new view. The cave locations use the same viewpoints over the earlier seabed.

The earlier **Hordaland-comparison.html** viewer uses matched 1800 × 1080 game captures with High detail, 80% clarity and automatic light. For a matching first frame open `Hordaland.html?site=bergen&spot=0&seed=1580&pause&plain`. Change the spot to 1 for the shell bed or use `site=duesund` for the fjord. Press **H** to show the interface.

## Reading the minimap

Click the upper-left map or press **M**. Charts face north. The reef chart covers the original 100 × 100 m square. The mint arrow follows your position and the wedge shows where the camera points. While inhabiting an animal, the arrow sits over the animal even when the camera orbits. Darker water shows deeper terrain within each zone. The reef grid spacing is 20 m. The 1,250 × 940 m Duesund overview uses 100 m grid spacing and outlines the reef in mint. The corner map switches automatically at the surface and outside the reef. Contours use the underlying depth grid and omit decorative rocks and overhangs.

Choose a zone, then tap a gold number or the matching name to jump there. Where entries overlap at different depths, a fine line links each number to its location. Press **M** again to close the chart. **Settings → Minimap** hides the small map and keeps the keyboard shortcut available.

* **Vågen → Grisetang** looks into narrow, dark straps with single floats and golden side growths.
* **Duesund → Reef detail → Blæretang** opens beside broad, forked yellow-brown fronds with paired floats.
* **Norskerenna → Kvikksølvmonsteret** takes you to the 14 m fictional creature. Press **G** and search its name to inspect or inhabit it.
* **Hola → ROV transect** starts over one of the photographic strips.

The two shallow coastal skerries are artistic additions to the simulation. They leave the source depth grids unchanged. Close rocks use smoothly shaded, fractured geometry that switches to lighter meshes at distance.

## Inhabit

Choose **Field guide → Inhabit** to become the selected organism. Click a visible individual to open its entry first. Use **B** to switch between an outside view and the animal’s viewpoint. For species without eyes the viewpoint is placed on the crown. Neither view simulates the animal’s visual system. **Esc** or the name at the top returns you to Observer.

| Control | What it does |
| --- | --- |
| W / S | Drive and reverse or brake. Crabs step sideways. |
| A / D | Steer |
| Space / C | Rise and descend where the body allows it. Space gives a lobster a tail stroke. |
| Shift | Move faster |
| E | Use the action shown on screen. Try a monkfish jaw snap, a seal roll or an octopus jet. |
| X | Challenge another animal close ahead. Larger animals are more likely to turn on you. |
| Drag / arrows | Look around |
| Wheel | Zoom the outside view |
| B | Change viewpoint |

The attack is a short feint. It can trigger flight or a brief pursuit. There is no damage system or player feeding. Releasing a creature returns it to the simulation. Some small grazers are sped up. Attached organisms keep their holdfast and can bend or retract. The nine designs outside the normal dive populations get practice placements only when selected. The Duesund ledge and the basin in Norskerenna stand in for habitats the map does not cover.

### Diver and lobster

Open **Europeisk hummer** in the guide and choose **Dive with fork**. This starts Diving near a lobster with the fork in hand. You can also press **F** during a dive. Click the shell within roughly 90 cm or press **E** to reach ahead. Give the lobster a moment to turn and present its claws. It can give ground or catch the fork with its crusher. The encounter is an invented interaction. It does not injure the animal.

## Soundtrack

The 18 original exploration tracks start automatically, or on the first interaction when the browser requires it. Ride radio has 119 original songs across ten stations. Press **N** to change station or click the station name to choose a song. Each station remembers its position during the session. Parking restores the exploration playlist. The mint play button pauses or resumes playback. During exploration, **N** advances the playlist. The original numbers are preserved. After 20 it returns to 03. Changing sites, pausing life and entering a creature leave the exploration soundtrack running. Select the title to change the volume, jump within a track or give it one to five stars. Select the same score again to clear it. Ratings and volume use local browser storage. A different browser, file path or private window may have separate storage.

The score runs 28 minutes 8 seconds. Tracks **04, 09, 14 and 19** draw on Norwegian folk timbres. Sound generated the originals. The listening copies have adjusted levels, trimmed gaps and fades. The viewer packages the MP3 copies and decodes one at a time. The accompanying album provides the final WAVs and MP3s. To replace a recording, change the matching two-digit slot in `public/music/`, update its name in `src/playlist.js` and rebuild the standalone page. Ratings follow the title.

## Duesund

Press **J** to jump ashore. Choose from 27 entry points under **M → Coast & wreck**. Use **Diving** and stop **2** to ride the ferry, or walk aboard from the landing when the ramp is down. **Island from above** switches to Observer. Space and C control altitude. Switch to Diving with **V** to follow the terrain on foot. Walk into the sea and hold **C** to submerge. **R** always returns to the original dive. Use `?coast=nesjane-pier`, `?coast=island` or `?coast=masfjord` to start at a specific location.

Stops **16–20** explore the water beyond the reef. **Crab shelf** looks into a lobster shelter. **Herring run** tracks the shoal, so the jump follows it as it moves. **Kelp forest** opens on the sunlit slope. **Scallop bank** takes you down to the shells and sea stars. At **Deep ledge**, look for a wolffish around 120 m down. The simulation groups wildlife by depth and terrain and leaves stretches of quieter water between patches. The locations and densities are artistic estimates.

Stops **21–25** are **Twin arches**, **Sunlit gallery**, **Folded wall**, **Broken sill** and **Chockstone cleft**. Their rock formations and colonies are invented. Try `?coast=arch` or `?coast=rift`.

Stops **26–27** are **Grunnevika** and **Grunnevikholmen**. Start on the tidal flats at `?coast=grunnevika` (the older `?coast=grunneviken` link still works) or above the islet at `?coast=grunnevikholmen`. The inlet connects continuously to the original reef. Above water, trees keep their closest detail through 200 m by default, then switch in staggered groups. Underwater distances stay shorter.

The cove uses a fixed representative waterline. The pale flats grade down to about 40 cm, then the darker margins reach about 2 m before the channel drops away. These depths are estimates from the supplied aerial view and local observations. The Fensfjordvegen quay and boathouse, ferry details, roadside planting and rock cuts are interpretations of the supplied views. The oak model takes its form from local broadleaf silhouettes, with [NIBIO’s account of oak in Norway](https://www.nibio.no/tema/skog/skoggenetiske-ressurser/treslag-i-norge/eik) as regional context. Individual species and locations are illustrative.

**M → Deep fjord** opens a separate 280 × 280 m area with five stops. Start at `?coast=trollkrabbe`, 2.49 km northeast of the original reef, or use `?coast=kronemanet` to meet a helmet jellyfish at 250 m. The [outer basin](research/deep.md) uses chart contours and soundings, with estimated terrain between them. Animal placements are illustrative. The gap between the two maps is outside the simulation. Use the map to return to the coast.

The [expanded terrain](research/coast-terrain.md) uses Kartverket land elevations and chart data, adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Roads, buildings and landings](research/coast-village.md) use map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. Finishes, [vegetation](research/coast-green.md) and the [moored boats and hook-free fishing gear](research/coast-boats.md) are illustrative. The [working ferry](research/fleet.md) travels 96 m offshore and reverses before it reaches the edge of the map. The 160-second round trip can take longer if you stand on the ramp. Masfjordnes lies outside this map. Two smaller boats pass by. Enable **Settings → Vessel sounds** to hear the machinery. The air and underwater views share [waves and reflections](research/coast-water.md), [weather](research/coast-sky.md) and [shore collision geometry](research/coast-nav.md).

Choose **M → Coast & wreck → D/S Masfjord** to start at the bow. The [historical photographs and dive stills](research/masfjord-photos.md) informed the passenger windows, anchor, wheelhouse lettering and exposed tiled floor. Try the **wheelhouse** for the helm and engine telegraph, or **fallen funnel** for the conger. Four ling (lange), five tusk (brosme) and four conger (havål) live around the wreck. Approach slowly and watch how the eels respond.

The [D/S Masfjord wreck](research/coast-wreck.md) is an exterior interpretation. The supplied pin falls in an estimated 10.6 m of water on this grid. The wreck lies about 400 m southwest of it in the simulation, with a locally shaped seabed at 90 m. Position, damage, cargo and marine growth are conjectural. Use only for visualisation.

The [coastal wildlife](research/coast-wildlife.md) includes eiders, gulls, oystercatchers and a surfacing harbour seal. The seal destination follows its current location. Birds are visual wildlife. Choosing Inhabit for a coastal animal uses a playable individual of that species in the original dive population.

Choose **M → Reef detail** for the original underwater entry points. The herring shoal passes the rock wall in open water. At the monkfish shelf the light falls across an anglerfish, a skate and Norway lobster. The quartz cleft and shell drift show two scales of seabed detail.

The bathymetry sets the slope. Procedural gneiss, split ledges, quartz veins, talus, encrusting growth, shells and rippled sediment add local detail. A shared current moves the kelp and carries swimming animals and clouds of silt. Fish respond to their neighbours, nearby hunters and, in Diving mode, the diver. Flatfish can settle into sand. Large predators can take small fish from shoals when their jaws reach them. Schools recover over time. A nearby diver can delay recruitment. Animals under inspection are protected.

The [57 fish profiles](research/field/profiles.md) describe movement cues and link to the sources used. The [blåstål study](research/field/blastal.md) describes how two supplied photographs informed the shape and scale pattern. The close studies cover [taskekrabbe](research/field/taskekrabbe.md), [hummer](research/field/lobster.md), [skolest](research/field/skolest.md) and [breiflabb](research/field/breiflabb.md). The [photo notes](research/field/photos/README.md) record species-level visual references and changes. The models use original procedural geometry and colours. The reference photographs are not distributed as textures.

**Rare visitors** filters the guide by the simulation schedule. The chance of an encounter is an artistic choice. **Find** can bring a visitor and its companions into view even outside the usual schedule. For species without a normal placement, choose **Inhabit** to try a practice placement. Each site visit draws a seed. Append `?seed=1580` to use the same visitor schedule across visits, or `?pause` for a fixed starting view.

## Four original 100 × 100 m dive squares

| Site | Seafloor depth | Evidence and limitations |
| --- | ---: | --- |
| [Vågen, Bergen](research/bergen.md) | 4.8–19.26 m | Interpolation of 14 charted depths and 32 contour features. The 1 m grid aligns to the modern city's coordinate system. |
| [Duesund, Masfjorden](research/duesund.md) | 3.4–100.7 m | Chart-based interpolation at 2 m spacing. Confidence is lowest on the northeast ledge. |
| [Norskerenna](research/offshore.md) | About 320 m | An invented pockmark west of Sognefjorden, informed by [MAREANO observations](https://www.mareano.no/nyheter/nyheter-2024/troll-i-norskerenna). |
| [Hola, Vesterålen](research/offshore.md) | 217.85–221.92 m | A real square in the Norwegian Sea north of Hordaland. 40,401 sonar samples at 0.5 m spacing. Two georeferenced camera strips cover about 10% of the square. The rest of the surface colour is procedural. |

Chart data adapted from © Kartverket, [Sjøkart – Dybdedata](https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Hola data from [Fallati, Ferré, Savini and Panieri, DataverseNO](https://doi.org/10.18710/2WSUQD), CC0. The linked research notes describe uncertainties, coordinate systems, source extracts and rebuilding the grids. All placements, behaviours, population sizes, rocks and vegetation are illustrative. There is no tide model. Use only for visualisation. Unsuitable for navigation and dive planning.

## Species and detail

[The catalogue](research/index.csv) lists 139 species across nine groups. It includes English, Norwegian and scientific names, habitats, identification notes, per-species references, actual triangle counts in the exported files and the simulated sites. These are selected species, including deeper and rarer animals. They do not represent a local frequency ranking. Blåstål and rødnebb share a scientific name and have separate models. There are 140 natural designs. A separate Fiction category contains Kvikksølvmonsteret. Across the 141 models, 132 appear in ordinary dives and nine have practice placements.

The procedural master is intended for close inspection. The smaller versions have their own geometry. Inside 10 m, the default is High, with Medium and Low options. Small seabed animals and plants also scale with projected screen size. The followed or inhabited specimen uses its master within 10 m on High. At 10–50 m, the viewer normally draws Low. Kvikksølvmonsteret uses a 22 m near range, a medium tier out to 38 m on higher settings, and a cutoff at 85 m. Ordinary organisms disappear beyond 50 m. Basking sharks, minke whales, orcas, humpbacks, fin whales and pilot whales have a 125 m cut-off. Atmospheric attenuation and camera direction can hide them sooner. Models are batched by species and level. The browser constructs them on demand from the source code. It does not load the separate GLB collection.

The GLB exports are static, in metres with Y up, and include vertex colours. The viewer supplies animation through trajectories and shader deformation. Individual meshes are artistic interpretations and have no anatomical or survey certification. A few small contacts can intersect as animals move among the kelp. There is no rigid-body simulation.

## Surface materials

Open **G → Taskekrabbe** and zoom into the carapace. Rotate the crab under the light to see the highlights travel over individual granules. On **Torsk**, look at the transition from scales to the tissues around the eye and gill cover. The [cod pattern](src/models/cod-pattern.js) uses one full-length pigment map across all four levels. The pale lateral line bends with the flank. In the master and high GLBs, the scales use a separate UV set for normals and roughness. Follow the same animal in a dive with **High** near detail to inspect it in motion.

The 141 designs draw on [30 biological materials](src/surface/recipes.js), plus two seabed materials. The [photographs](research/field/photos/README.md) informed the procedural patterns and palette choices. Fine details such as individual pores, scratches, scale rims and hair directions are interpretations. Related species share texture sources with separate settings for scale, tint and relief.

The 512² and 1024² tiles contain linear tone, height, roughness and a pigment mask. The [loader](src/surface/maps.js) computes wraparound slopes once per biological material. Both views project in the undeformed specimen’s coordinates, so markings move with the body. [Tissue masks](src/surface/anatomy.js) keep the surface response of eyes, thin fins and other soft tissues distinct. The shader approximates transmission and iridescence. On opaque masters a [local occlusion pass](src/surface/cavity.js) darkens recesses within each mesh. The sand and rock maps encode grain, mineral colour and a pair of slopes in world coordinates. Photographic seabed coverage retains its own detail.

The viewer and GLB exporter use the committed [baked data](public/skin/). Regeneration requires Python 3 and NumPy. Run `python3 -B tools/skin/bake.py` or list individual names, for example `python3 -B tools/skin/bake.py edible_crab cod`. Rebuild the page and exports after a change. Each [generator](tools/skin/) takes a side length and returns a periodic array with four channels. Runtime startup requires no Python.

Master and high GLBs carry repeating base colour, normal and roughness maps. Standard glTF uses a single projection per face. Small transitions can appear under magnification. Eye and membrane pieces have separate material treatment where identified. The static files omit the viewer’s angle-dependent colour and local shadow effects. Medium and low meshes use their original lightweight materials.

## Source and regeneration

Run from the game source directory with a recent Node.js. Three.js and its [MIT licence](vendor/three/LICENSE) are included. No dependency installation is required to serve the source.

```sh
npm start
```

Open [the local viewer](http://127.0.0.1:4873/). The server defaults to loopback. To share with another computer on the same private subnet, run `npm start -- --lan 192.168.8.204` using the host’s own LAN IPv4 address. On the other computer, open `http://192.168.8.204:4873/` with that same address. Hardware counters are available only on loopback.

For a specific view use [blåstål](http://127.0.0.1:4873/?model=cuckoo-wrasse), [the octopus](http://127.0.0.1:4873/?model=curled-octopus), [the fjord wall](http://127.0.0.1:4873/?site=duesund&spot=1) or [the whale passage](http://127.0.0.1:4873/?site=trench&spot=3). The same query parameters work on the standalone file. Add `pause` to freeze the clock or `plain` to hide the interface.

Run `npm test` for core checks. Use `DIVE_STRESS=1 node tests/dive.test.mjs` to simulate ten seconds at the original entry points in both modes. Run `node tests/cliffs.test.mjs` and `node tests/cave-collision.test.mjs` to check the new rock formations and camera clearance. The possession tests cover camera views, release, lobster encounters, challenges and soundtrack slots. The command `node tools/bench.mjs --all` measures CPU update times and estimates visible triangles. GPU rendering time is excluded. Include the master meshes with `MASTER=1 node tests/vestland.test.mjs`. Set `BERGEN` to a bergen-modern project directory to also run the read-only integration check. To regenerate the lookup after changing the dive population, then rebuild the static GLBs and catalogue, run the following.

```sh
node tools/register.mjs
node tools/profiles.mjs
node tools/locations.mjs
node tools/export.mjs dist/Hordaland-GLB
node tools/catalogue.mjs dist/Hordaland-GLB
```

Both standalone viewers use esbuild. The vessel tool also exports the six GLB files.

```sh
npm install
npm run build
node tools/vessels.mjs
```

## Reusing the Vågen seabed in another project

[src/bergen-modern.js](src/bergen-modern.js) adapts the Vågen square to the modern heightmap. The host must use EPSG:25833 and supply `meta.json` plus its decompressed Float32 height array. Both scenes use x east, y up and z south. Import the adapter before building any host terrain tiles. Pass the returned copy to the tile builder. This function skips land above the waterline and blends a 6 m margin into the original host data.

```js
import { withVagen } from './src/bergen-modern.js'
const grid = await fetch('./public/data/bergen-dive.json').then(r => r.json())
const patch = withVagen(heightArray, meta, grid)
const terrainForTiles = patch.heights
const cityPosition = patch.toCity(localPosition)
```

The adapter leaves the original array untouched. It covers the seafloor only. To reuse individual animals in a different render engine, import the desired GLBs and use the returned translation. Host water and camera behaviour remain under the host application's control.

## Matre to Romarheim

Use the road map to select **Romarheim** or **Storevatnet**. The E39 continues from the Matre junction past the power station, over the mountain pass and down to Romarheim. The direct ride link `?ride=romarheim` starts at Duesund with the route selected.

Direct observer views include `?coast=matre`, `?coast=matre-kraftverk`, `?coast=matre-portaler`, `?coast=storevatnet` at the turnout, `?coast=storevatnet-vann` just above the lake, `?coast=storevatnet-luft` for a panorama and `?coast=romarheim`.

At **Storevatnet**, open **M → Viewpoint** and choose **Otter point** (`?coast=storevatnet-point`) for the island shoreline. Look for birch, pine, moss-covered rock shelves and fallen wood. Woodland, Woodpecker, Dipper and Deer clearing offer other starting points. Choose **Trout shallows** (`?coast=storevatnet-dive`) or **Island shelf** (`?coast=storevatnet-reef`) for an underwater start. **V** switches between Observer and Diving. In Diving, use **C** to descend and **Space** to surface. Insects stir the surface, trout rise to feed and nearby animals react to the diver. Choose **Gjedde** (`?coast=storevatnet-pike`) to find the single northern pike off the island’s south shore. It waits in cover and lunges at passing young trout. The pike is a fictional addition. The lakebed, vegetation, animal populations and movements are simulated.

Your browser saves the last position and mode locally every two seconds and on page hide. Reload the same URL to continue. Opening a fresh destination link starts at the requested location. Explicit seed, pause and model previews skip autosave. Traffic and wildlife regenerate.

## Romarheim to Bryggen

Select **Bergen** on the road map or open `?site=duesund&ride=bergen` to ride the roughly 110 km route from Duesund. **Z** toggles steering assist. Ostereidet, Knarvik and Åsane are intermediate destinations. The road continues down E39 and follows Fv577 to the waterfront. Direct observer views are available at `?coast=hagelsund`, `?coast=nordhordland`, `?coast=bergen` and `?coast=vaagen`.

The final 61.66 km use one continuous road surface for both travel directions, including divided sections. Adjacent streets and interchange ramps are scenery. The endpoint is the Bryggen waterfront. The separate Bergen seafloor project remains independent. See [roadside references](research/road-places.md) for geometry and survey limitations.

The number 39 V4 uses a translucent screen, four projector lamps, swept bronze wheels, drilled rotors, race leathers and an iridescent visor. The number and the graphics are part of the bike geometry.
