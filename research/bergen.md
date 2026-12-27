# Outer Vågen, Bergen

This square lies off Nordnes, west of [Skoltegrunnskaien](https://www.bergenhavn.no/kaier/cruise). A shallow shelf reaches 4.8 m near its southwestern edge. The seabed slopes down to 9.75 m at the centre and 19.26 m in the northeastern corner. Depths are positive metres below Norwegian chart datum (EPSG:9672). The model holds the surface at that datum and omits tides.

The centre is 60.40135764° N, 5.30651347° E (ETRS89). The square spans eastings −32,855 to −32,755 and northings 6,735,390 to 6,735,490 in ETRS89 / UTM zone 33N (EPSG:25833). Its 100 × 100 projected metres match the Bergen scene. At this longitude each side spans about 99.7 m on the ground, and grid north differs from true north by about 8.4°.

## Source and method

© Kartverket, [Sjøkart – Dybdedata](https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clipped extract and interpolated grid are adaptations. The [WFS service](https://data.norge.no/nb/data-services/df6a0e9b-6363-39cd-a86a-81f574267c9f/sjokart-dybdedata-wfs) supplied the following evidence.

- The square contains 14 charted spot depths (`Dybdepunkt`) and 32 contour features (`Dybdekurve`) spanning each whole metre from 5 to 19 m. The retained features carry March or April 2022 update dates and a 21 December 2026 data extraction date. The survey date is unknown.
- The nearest mapped quay or shoreline segment in the `KaiBrygge` and `Kystkontur` layers is approximately 90 m from the centre, beyond the 71 m corner radius. No `Grunne` shoal point fell in the square.
- The `Datakvalitet` polygon covering the square was `datakvalitet.3218`, category A1. [Kartverket’s confidence table](https://www.kartverket.no/globalassets/til-sjos/sjokart/catzoc-table.pdf) gives a nominal depth accuracy of ±0.6 m and position accuracy of ±5.5 m for that class at 10 m depth. Interpolation and generalisation add uncertainty.

The builder retains chart vertices within a 20 m buffer, removes duplicates and interpolates 2,848 distinct vertices using a Clough–Tocher surface on a Delaunay triangulation. Contour vertices describe lines and do not represent independent soundings. All mesh nodes lie within the data hull. The greatest distance to the nearest input vertex is 13.39 m.

In [bergen-dive.json](../public/data/bergen-dive.json), the 101 × 101 grid includes both endpoints. Rows progress from grid north to south, each from west to east. The `resolution` value of 1 m describes the mesh spacing. The two decimal places preserve smooth geometry. Sampling this rounded mesh bilinearly at the 14 charted spot depths reproduces each within 0.08 m. This checks resampling only. Substrate, fine relief and any depicted organisms remain illustrative. Use the scene for visualisation only. It is unsuitable for navigation or dive planning.

## Reproduction

Run these commands from the game source directory in a Python environment. The first build uses the included [chart extract](../tools/bergen-chart.json) offline.

```sh
python -m pip install numpy==2.5.5 pyproj==3.8.0 scipy==1.18.1
python tools/bergen.py
```

To replace the extract and grid from the live service, run `python tools/bergen.py --refresh`. Later chart revisions can change the results. The query in [bergen.py](../tools/bergen.py) also accepts `Datakvalitet`, `KaiBrygge`, `Kystkontur` and `Grunne` as layer names to recheck the surrounding features separately.
