# Offshore Norway

## A night dive west of Sognefjorden

The imagined 100 × 100 m scene draws on Vestavind B, the part of the Norwegian Trench near the Troll field. [MAREANO’s 2024 expedition](https://www.mareano.no/nyheter/nyheter-2024/troll-i-norskerenna) found fine mud at roughly 310–340 m. The [cruise report, §6.1](https://www.hi.no/templates/reporteditor/report-pdf?id=88916&nc=51614486242) records sea pens, urchins, sponges including *Thenea*, and some fish.

A plausible route starts on a silty plain, crosses the lip of a single pockmark, and follows the slope down to metre-sized carbonate blocks. The blocks shelter small colonies of animals. At Troll, [Mazzini and colleagues](https://doi.pangaea.de/10.1594/PANGAEA.871471) found depressions averaging about 35 m across and no visible seepage at their sampled sites. [A regional bathymetric study](https://www.sciencedirect.com/science/article/pii/S0012821X17300742) reports a typical depth of 6 m. Keep the depression quiet. Low, grazing light makes the lip, the shadows beneath the blocks and occasional drifting particles visible. The arrangement of individual features is invented.

## A measured square in the Hola Trough

The fourth site lies off Vesterålen in northern Norway, well north of Hordaland. In June 2022 the remotely operated vehicle Ægir 6000 surveyed the seabed near Node 7. [Fallati, Ferré, Savini and Panieri, DataverseNO v1](https://doi.org/10.18710/2WSUQD) supply the sonar grid and georeferenced camera mosaics under CC0 1.0. [Their survey notes](https://dataverse.no/api/access/datafile/255275) explain acquisition.

The selected square is centred at 68.91823650° N, 14.28400987° E. The west and north edges pass through sample centres at 471208.75 m E and 7645462.75 m N in WGS 84 / UTM zone 33N. The [sonar grid](https://dataverse.no/api/access/datafile/255034) supplies all 40,401 values, spaced 0.5 m apart including both endpoints. Depths run from 217.85 to 221.92 m. No missing cells were filled. The measurements describe the seabed at the time of the survey and cannot resolve every small stone, animal or overhang.

The square spans 100 m on each projected axis, about 100.04 m on the ground. Grid north points about 0.67° west of true north here. The source stores underwater elevations as negative numbers. The model reverses their sign for the depth display. The survey notes do not identify the vertical datum.

Begin 40 m west and 22 m north of the tile centre. The [Area 3 mosaic](https://dataverse.no/api/access/datafile/255041) runs east-southeast across a pale strip of gravel and carbonate crust. Follow it towards the centre, then turn south to reach the [Area 2 mosaic](https://dataverse.no/api/access/datafile/255037), about 27 m east and 19 m south of the centre. Here a low carbonate outcrop rises from fine sediment and pebbles. Some alternating dark and light bands follow the survey passes. The [study’s Figure 2 and §4.1](https://bg.copernicus.org/articles/23/3139/2026/bg-23-3139-2026.pdf#page=7) show the mapped habitats and white microbial mats along crust edges. Sponges, anemones and sea fans colonize exposed hard surfaces. Additional modelled life is illustrative.

**Photographs cover about 10% of the hectare.** The study reports mapped areas of 258 and 738 m². Counting original mosaic pixels with alpha above 127 gives a slightly larger combined footprint of about 1,002 m². The colour overlay uses the survey coordinates and has transparent pixels outside these two strips. The mesh and overlay share the same north-up extent. The image samples one pixel per 2.44 cm. The unphotographed seafloor appearance is an interpretation.

[MAREANO’s methods](https://www.mareano.no/en/about_mareano/activities/methods) describe narrow video transects selected using bathymetry. A full visual reconstruction would require overlapping, scaled, georeferenced views across the remaining seabed, including oblique views of steep surfaces.

### Rebuilding the data

From the project directory, run `python tools/hola.py /tmp/hola-cache` with Python 3.11 or later, NumPy, Pillow and Rasterio. The script checks the published file digests, reads the gridded elevations and projects the camera data onto a transparent 4096 × 4096 canvas. It writes [the mesh data](../public/data/hola.json) and [the colour overlay](../public/data/hola.png). The source files occupy about 176 MB in the cache.
