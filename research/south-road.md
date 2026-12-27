# South from Masfjordnes

Take the western bend by Sandnes kyrkje for Fv570 or head east from the ferry for Fv5434. The two branches add 30.35 km to the existing 526 m through the village. The works barrier beyond Bogen marks the edge of the model.

| Road | Modelled pavement beyond the village | Places and landmarks |
| --- | ---: | --- |
| Austfjordvegen · Fv570 | 27.067 km | Sandnes school, Kvamme, Elvika, Hope, Mjanger, Nordkvingo, Sørkvingo, Kjekallevågen bru, Dyrdal and Andåskrysset |
| Andvikvegen · Fv5434 | 3.282 km | Boathouses, Sandneselva kraftverk, stream crossing and the headland beyond Bogen |

The [ferry village](masfjordnes-village.md) connects by road to E39 via Hope. The Austfjordvegen destination is a waypoint at Hope. Select Bergen or Matre to continue through it. The ferry remains a separate moving crossing and the route planner uses paved roads.

## Hope to Andåskrysset

The 17.793 km continuation follows a [Fv570 extract](../tools/roads/austfjord-roads.json) from OpenStreetMap. [Opplev Masfjorden](https://www.opplevmasfjorden.no/finnfram) describes the road connection. Elevations use seven 4 m Kartverket terrain tiles. The four [lake outlines](../src/coast/highway/places/austfjord/lakes.js) and 329 mapped building footprints are from OpenStreetMap. Roof and façade details, clearings and foundation pads are approximations. The renderer skips sites with unsuitable terrain. The Kvingo shop draws on the [local store listing](https://narbutikken.no/finn-butikk/narbutikken-kvingo).

Bridge widths and types draw on [Statens vegvesen NVDB](https://nvdbapiles.atlas.vegvesen.no/vegobjekter/api/v4/vegobjekter/60?vegsystemreferanse=FV570&inkluder=egenskaper,lokasjon&srid=4326). The six crossings have fitted deck grades. The pier locations and girder profile on Kjekallevågen bru are estimates. Andåskrysset uses a flared approach and painted splitter with one routing line through the junction. Sign positions and some speed limits are approximate.

## Sources and interpretation

Roads and building outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The local [regional extract](../tools/roads/region.json) supplies the original roads. A [supplementary extract](../tools/roads/south-osm.json) from Overpass on 26 December 2026 adds the continuation of Fv570 and 163 building outlines.

- Fv570 follows ways [367998006](https://www.openstreetmap.org/way/367998006), [367998000](https://www.openstreetmap.org/way/367998000), [608336223](https://www.openstreetmap.org/way/608336223), [1157450086](https://www.openstreetmap.org/way/1157450086) and part of [608336222](https://www.openstreetmap.org/way/608336222).
- Fv5434 follows ways [608336225](https://www.openstreetmap.org/way/608336225), [608336224](https://www.openstreetmap.org/way/608336224) and part of [367997989](https://www.openstreetmap.org/way/367997989). The snapshot gives 374 as the old reference.
- The two [school](https://www.openstreetmap.org/way/667557349) [footprints](https://www.openstreetmap.org/way/667557350) and [Sandneselva kraftverk](https://www.openstreetmap.org/way/1534773559) inform the larger landmarks. The model fits simplified rectangles to the mapped outlines. Building heights, finishes, the workshop use of [way 920039608](https://www.openstreetmap.org/way/920039608), the playing field, signs, planting, waterways and bridge fittings are interpretations.

Elevations © Kartverket, [Nasjonal høydemodell](https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?service=WCS&request=GetCapabilities), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Four WCS tiles cover the corridor at 4 m spacing in ETRS89 / UTM zone 33N. Local metres use the same origin and scales as the [regional network](road-network.md). The compiler interpolates 3,431 centreline stations, samples 40 m of bank on either side and smooths the longitudinal profile. The fitted pavement differs from the raw terrain samples by 0.21 m RMS on Fv570 and 0.24 m on Fv5434. Widths, grades and the short stream beds serve the simulation.

## Regenerating the original two branches

Run the following from the project root with Python 3, NumPy, SciPy, pyproj, tifffile and curl. The middle command fetches any missing elevation tiles into the chosen working directory. The last Python command rewrites only the generated [alignment](../src/coast/highway/places/masfjordnes/alignment.js) in the application. Building placements are separate authored scenery.

```sh
mkdir -p /tmp/vestland-south
python3 tools/roads/south.py /tmp/vestland-south
python3 tools/roads/south_dem.py /tmp/vestland-south
python3 tools/roads/south.py /tmp/vestland-south --compile
node --test tests/south-road.test.mjs tests/bike-ferry.test.mjs tests/landmarks.test.mjs
```

The [road tests](../tests/south-road.test.mjs) trace both routes from the quay, sample relief across the two lanes and shoulders, check scenery clearance and verify that the terrain draw ranges cover every visible triangle exactly once. Frustum tiles share the terrain buffers. Houses and roadside fixtures use distance tiers, and nearby trees replace their distant silhouettes with individual models.


## Regenerating the Hope extension

Use a separate work directory with Node, Shapely 2 and the dependencies above. Save the Overpass response described in [hamlets.py](../tools/roads/hamlets.py) as `hamlets-osm.json` there. The compiled game already includes the fitted footprints, alignment and terrain.

```sh
work=/tmp/hordaland/fv570
mkdir -p "$work"
python3 tools/roads/austfjord.py "$work"
python3 tools/roads/austfjord_dem.py "$work" --profile
python3 tools/roads/austfjord.py "$work" --compile
python3 tools/roads/hamlets.py "$work"
python3 tools/roads/austfjord_dem.py "$work"
```
