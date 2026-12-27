# Building the regional roads

The application reads the compiled assets in `public/data`. Run these tools only when changing the road network. For the regional caches below, set `WORKDIR` to the absolute path of the project’s `work/` folder. Work in this directory with Python 3, NumPy, SciPy, Shapely 2, pyproj, tifffile, Pillow and curl.

1. Run `python3 height.py` to fetch or validate the Kartverket terrain tiles. The two local Duesund horizon rasters ship with the source.
2. Run `python3 build.py`, then `python3 network.py`. The first pass generates the ferry approach, Fv570 and Matre corridor. The second pass joins the connected roads to the nearest corresponding vertices of those profiles.
3. Run `python3 regionbuild.py` for the full terrain, `python3 houses.py` for footprints and `python3 map.py WORKDIR` for the shaded map after the E39 elevation bakes.
4. Copy `wide.json`, `hosteland-houses.json` and `map.png` to `../../public/data/` as `hosteland.json`, `hosteland-houses.json` and `highway-map.png`. Run the motorcycle tests and rebuild the standalone file with `node tools/bundle.mjs` from the project root with esbuild installed.

The snapshot files `roads.json`, `region.json`, `detail.json` and `region-houses.json` contain data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The height rasters and relief are adapted from Kartverket's national digital terrain model under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [road notes](../../research/road-network.md) for the coverage and modelling choices.

After changing road geometry, run `node limits.mjs WORKDIR` here with the same `romarheim-roads.json` input directory as `romarheim.py`. This regenerates `src/coast/bike/zones.js` from the December 2026 OpenStreetMap snapshots. The compiler matches road segments by direction, position, road number and tunnel or bridge status. It preserves the 60 to 80 transition at the first regional sign outside Duesund. Duesund village roads use their own survey tags directly.

### Bergen extension

Copy the included `bergen-roads.json` and `bergen-lakes-game.json` to the elevation cache directory `WORKDIR`. Use the same directory as the Romarheim bake. Both snapshots use OpenStreetMap data under ODbL 1.0. The lake levels are derived from Kartverket NHM DTM. Run the following in order from this directory.

```sh
python3 bergen.py WORKDIR
python3 bergen_dem.py WORKDIR --profile
python3 bergen.py WORKDIR --compile
python3 bergen_dem.py WORKDIR
python3 map.py WORKDIR
cp map.png ../../public/data/highway-map.png
```

The first four steps rebuild the route module and terrain asset in place. The lake rings in `src/coast/highway/places/bergen/lakes/data.js` must match the bank snapshot. Realigning the road can require moving the indexed destination pins and roadside structures.
