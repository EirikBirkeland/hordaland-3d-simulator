# Duesundøyna and the fjord

The centre of the [original dive square](duesund.md) at 60.808954° N, 5.302267° E is the origin. The ferry landing lies about 337 m east and 153 m south of the origin. The playable area spans 1,250 m east to west and 940 m north to south.

**Use this scene for visualisation only.** The waterline, depths, bridge clearances and wreck placement are unsuitable for navigation or dive planning.

## Land and shore

Ground elevations come from © Kartverket, [DTM1](https://data.norge.no/nb/data-services/df1adc4b-7575-351a-b9d4-4891decc8b16/dtm1-atom-feed-tjeneste), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The model uses a crop of [tile 33-104-123](https://nedlasting.geonorge.no/hoydedata/DTM1/33-104-123.tif) in ETRS89 / UTM zone 33N. The builder samples the 1 m raster by bilinear interpolation on a 2 m grid. It treats elevations above 0.18 m as land and grades the approaches to roads and the ferry landing. The land and depth data meet at a model waterline of Y = 0 without a local vertical datum adjustment or tidal correction. Shallow inlets and the edges of quays are particularly approximate.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). A filtered Overpass extract for Duesund locates the [ferry terminal](https://www.openstreetmap.org/node/5342738628), Fensfjordvegen and the [Duesundet](https://www.openstreetmap.org/way/128191903) and [Klenevågen](https://www.openstreetmap.org/way/38091889) crossings. The model uses [mapped roads, buildings and parking areas](coast-village.md) to keep rocks clear of structures. The seabed at the ferry ramp and small berths is locally lowered to accommodate the modelled boats.

## Western shore

The simulation calls the inlet **Grunneviken**. [Kartverket’s register](https://ws.geonorge.no/stedsnavn/v1/navn?sok=Grunnevik*&kommunenummer=4634&treffPerSide=80) lists Grunnevika at 60.81219° N, 5.29408° E and Grunnevikholmen at 60.81105° N, 5.29351° E. [Masfjorden’s plan, page 20](https://aimblob.blob.core.windows.net/aimfiles/7d3fc389-e8d0-436a-926b-20920d5ec9fa.pdf#page=20) describes a bathing area. The playable boundary extends 470 m west. The model preserves the old heights inside the original playable area. The western extension includes new road and building outlines from OpenStreetMap and an expanded depth extract. The extract provided no spot depths inside the bathing cove, so the shallow shelf and channel are inferred. Eelgrass, wrack and resident fish are illustrative.

## Seabed and wreck

© Kartverket, [Sjøkart – Dybdedata](https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The builder starts with a slope based on distance from shore. It fits that surface to the soundings, shoals and depth contours in successively finer passes, smoothing differences at scales from 48 m down to 1.1 m. Between observations the slopes are estimates. The original 100 × 100 m square keeps all 2,601 depth samples. The builder blends the edges into the surrounding terrain.

The [supplied D/S Masfjord pin](masfjord.md#placement) falls between soundings. The nearest sounding lies 96 m away and records 9 m of water. The next lies 122 m away and records 27 m. Interpolation gives about 10.6 m at the pin. **The scene places the wreck about 400 m southwest of the pin.** The builder shapes a 12° slope beneath the hull, with the seabed 90 m down at its centre. The location, depth and orientation are artistic choices.

## Terrain detail

The [local grid](../public/data/masland.json) stores 785 × 625 heights in signed centimetres, with rows running north to south. X increases east, Z south and Y upwards. The extension uses 54,440 m per degree of longitude and 111,420 m per degree of latitude. The [height sampler](../src/coast/terrain/field.js) follows the same triangles as the mesh. The renderer splits triangles at the waterline and uses the same intersections for both materials. Storage precision exceeds the accuracy of the source data. Rock strata, loose stones, pools and washed-up kelp are procedurally placed details.

The [distant ridges](../public/data/masland-horizon.json) use © Kartverket, [Nasjonal høydemodell DTM](https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?service=WCS&request=GetCapabilities), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Beyond the detailed grid, the model blends DTM1 into 8 m and 32 m elevation rasters from the `nhm_dtm_topo_25833` coverage. The 277,608 samples include all 45,136 original points. Sample spacing increases towards the horizon, roughly 11 km away. The rock joints, woodland, pasture boundaries and canopy shapes are procedural interpretations of the slopes. The submerged margins of this distant scenery are inferred.
