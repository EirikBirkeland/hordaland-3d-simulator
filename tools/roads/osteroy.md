# Osterøy

Road ribbons and pins use [OpenStreetMap](https://www.openstreetmap.org/copyright) geometry and place names, © OpenStreetMap contributors under ODbL 1.0, retrieved 27 December 2026. The two island networks connect via the mainland. From Arna, follow E16 and Fv566 across Osterøybrua to reach the main island network. For the northeastern roads, continue on E16 to Dalseid, then take Fv569 past Stamneshella and Fv5406 over Kallestadsundet. No artificial road crosses the gap between the two networks. Mellesdalen’s isolated track was left out of navigation.

The survey uses 13 [Statens vegvesen NVDB](https://nvdbapiles.atlas.vegvesen.no/vegnett/api/v4/veglenkesekvenser/segmentert?srid=4326&vegsystemreferanse=FV566) county road profiles from the same date. Each `osteroy-FV*.json` lists its own request URL. Terrain elevations use Kartverket NHM DTM, CC BY 4.0. Road width, limits and grade use estimates where corresponding survey data are absent. Street smoothing and junction grades are adjusted for play. Short unmarked service spurs and private access are generally omitted.

Run the following from `tools/roads` with the regional terrain dependencies installed. Fetch both regional DEM caches first. The shared city and island terrain bakes must follow compilation of **all** adjacent road graphs, including the Bergen road graph. The bundled OSM and NVDB extracts are sufficient for road generation.

```sh
python3 bergen_city_dem.py --fetch
python3 osteroy_dem.py --fetch
python3 osteroy.py
python3 osteroy_dem.py
python3 bergen_city_dem.py
```

`osteroy.py WORKDIR` instead rebuilds the extracts from two Overpass JSON `out geom` files (`osteroy-complete.json`, `osteroy-extras.json`) and the raw `osteroy-nvdb/FV*.json` results. Reconfirm the Arna joins after a survey update.
