# Duesund, Masfjorden

The 100 × 100 m square lies off the southwestern side of Duesundøyna in Hordaland, centred at 60.808954° N, 5.302267° E (ETRS89). The modelled seabed drops from 3.4 m in the northeast to 31.2 m at the centre and 100.7 m in the southwest. Depths increase downwards from Norwegian chart datum (EPSG:9672). The surface stays at that reference level without a tidal correction.

**The northeast shallows are the least certain part of the model.** At 36 m east and 38 m north of the centre the interpolated depth is 8.6 m. There is no sounding at that position. This scene is for visualisation only. It is unsuitable for navigation or planning a real dive.

## What the chart establishes

© Kartverket, [Sjøkart – Dybdedata](https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project clipped and reformatted features from the [public WFS](https://data.norge.no/nb/data-services/df6a0e9b-6363-39cd-a86a-81f574267c9f/sjokart-dybdedata-wfs) and interpolated the resulting grid. The service returned extracts dated 21 December 2026. The retained depth features carry 2002–2003 update dates. Their original survey dates are unknown.

- The square contains chart contours at 20, 30, 40, 50 and 100 m, a 43.3 m spot depth and a 15.4 m shoal. A 1 m shoal just north of the boundary influences the shallow corner. The dataset generally spaces published depth points 50 m apart.
- The `Datakvalitet` layer assigns 2,387 grid nodes to CATZOC A2 and 214 nodes in the northeast to C. At a depth of 10 m, [Kartverket’s confidence table](https://www.kartverket.no/globalassets/til-sjos/sjokart/catzoc-table.pdf) gives nominal chart accuracies of ±20 m horizontally and ±1.2 m vertically for A2. For C these are ±500 m and ±2.5 m, with incomplete seafloor coverage. These categories describe the charted soundings. Interpolation adds uncertainty.
- All 2,601 nodes lie inside mapped water and within their published `Dybdeareal` depth bands. That check is weak in the northeast, where a single polygon covers depths of 0.5–100 m. The chart does not resolve individual rocks, substrate or habitat.

## How the grid was built

The [source extract](../tools/duesund-source.json) retains 108 contour vertices, seven spot depths and two shoals within 140 m of the centre. The [builder](../tools/duesund.py) converts geographic coordinates (EPSG:4258) to local east and south distances using the GRS80 ellipsoid at the centre. It subdivides contour segments longer than 5 m along their original lines at their published depths. It then interpolates linearly inside a Delaunay triangulation without extrapolating beyond the input points.

In [duesund.json](../public/data/duesund.json), the 51 × 51 grid includes both edges. Rows run north to south and each row runs west to east. The 2 m `resolution` is the mesh spacing. The median distance from a grid node to an original chart vertex is 6.94 m and the maximum is 26.02 m. Contour vertices describe the same line and cannot be counted as independent measurements. After rounding the grid to 0.1 m, bilinear sampling reproduces the two in-square depths to within 0.43 m. This checks the conversion alone.

## Reproduction

Run from the game source directory with NumPy and SciPy. The default build uses the included extract offline.

```sh
python -m pip install numpy==2.5.4 scipy==1.18.1
python tools/duesund.py
```

Run `python tools/duesund.py --refresh` to fetch the five WFS layers, check the new grid against the depth bands, report confidence categories and replace both JSON files. Later chart revisions may change the result. The same validation accepts saved WFS responses via `--xml-dir` with one XML file per layer named `Dybdekurve.xml`, `Dybdepunkt.xml`, `Grunne.xml`, `Dybdeareal.xml` and `Datakvalitet.xml`.
