# Masfjorden outer basin

The **298 m sounding** lies 2.49 km northeast of the Duesund reef centre, on a bearing of 056°. The dive opens on the closest 2 m grid vertex. The entrance shows a feeding trollkrabbe (*Lithodes maja*) in an area consistent with the remembered depth and direction. Its exact location and the local abundance of animals are unknown.

The Deep fjord tab contains a separate 280 × 280 m dive. A further 116 m of rendered seabed on every side covers the underwater visibility range. The original Duesund dive, coast, wreck and their boundaries stay in place. Both charts use X east, Z south and Y up, with a common sea level. The gap between charts is outside the simulation.

## Evidence

| Chart feature | Latitude N | Longitude E | Local X, Z (m) | From the reef |
|---|---:|---:|---:|---:|
| 295.2 m sounding | 60.820597° | 5.334261° | 1741.75, −1297.26 | 2.17 km at 053° |
| 298 m sounding | 60.821489° | 5.340097° | 2059.47, −1396.65 | 2.49 km at 056° |
| Nearest point on a 300 m contour in the extracts | 60.839206° | 5.347189° | 2445.55, −3370.68 | 4.16 km at 036° |

The nearest 300 m contour in these extracts lies farther north. A [study of deep-water renewal in Masfjorden, section 2.1](https://www.sciencedirect.com/science/article/pii/S0272771425001659) gives rounded depths of 300 m for the outer basin, 180 m for the next sill and 480 m for the inner basin. The University of Bergen's [2023 cruise report, Table 10](https://ftp.nmdc.no/nmdc/UIB/Fjords/KB2023006004_GOS2023001003_Cruise_report.pdf#page=52) locates an outer-basin mooring, with the [anchor at 297 m in Figure 36](https://ftp.nmdc.no/nmdc/UIB/Fjords/KB2023006004_GOS2023001003_Cruise_report.pdf#page=55). The [2020 cruise log, Appendix G](https://ftp.nmdc.no/nmdc/UIB/Fjords/KB2020603_cruise_report.pdf#page=67) gives 298 m for nearby station M16.

## Bathymetry and limits

© Kartverket, [Sjøkart – Dybdedata](https://data.norge.no/nb/datasets/48cc18ef-1317-3ddd-9ca4-a06d8ffa0196/sjokart-dybdedata), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kartverket attributes the central feature to 11 December 2002. Its identifier is ef1d6508-d5d5-4d7a-ab07-20f8d2981d87. The archived [soundings](https://wfs.geonorge.no/skwms1/wfs.dybdedata?service=WFS&version=2.0.0&request=GetFeature&typenames=app:Dybdepunkt&bbox=60.800,5.290,60.840,5.380,urn:ogc:def:crs:EPSG::4258), [contours](https://wfs.geonorge.no/skwms1/wfs.dybdedata?service=WFS&version=2.0.0&request=GetFeature&typenames=app:Dybdekurve&bbox=60.800,5.290,60.840,5.380,urn:ogc:def:crs:EPSG::4258) and [shoals](https://wfs.geonorge.no/skwms1/wfs.dybdedata?service=WFS&version=2.0.0&request=GetFeature&typenames=app:Grunne&bbox=60.800,5.290,60.840,5.380,urn:ogc:def:crs:EPSG::4258) came from the national WFS with an extraction date of 21 December 2026.

The project converts ETRS89 latitude and longitude to a tangent plane at 60.808954° N, 5.302267° E. One degree spans 111,420 m north and 54,440 m east in this approximation. Chart depth below chart datum becomes negative Y. The model omits tide and vertical datum corrections.

A regularised thin-plate spline fits 19 soundings and 447 samples of depth contours in the grid and a surrounding 160 m margin. It favours soundings where chart features disagree and limits overshoot in the deepest water. The resulting 257 × 257 grid stores elevations every 2 m in decimetres. This is rendering resolution. Only eight original soundings fall in the 512 × 512 m mesh. Small, synthetic undulations follow the distinction between soft sediment and exposed rock. The mesh and movement calculations use the same diagonal in every cell.

After adding relief, the depth at the central sounding is 298.04 m. The maximum discrepancy at the eight input soundings is 0.58 m. Independent accuracy between observations is much less certain. On the southeast wall a 152.1 m spot lies only 0.78 m horizontally from a 200 m contour. The model favours the spot depth there. Omitting that measurement and refitting changes the estimate by 46.6 m. **This visualisation is unsuitable for navigation or dive planning.**

## Habitat

The animals, scars in the sediment, rock forms and colours are original interpretations. Reference photos guided shape and appearance. No imagery from these sources is embedded.

- The [Institute of Marine Research trollkrabbe account](https://www.hi.no/hi/temasider/arter/trollkrabbe) describes a spiny red crab usually found at 80–200 m but recorded down to about 500 m. The depths here are toward the deep end of that range. Its diet and [Atlanterhavsparken's account of bottom feeding](https://www.atlanterhavsparken.no/arter/trollkrabbe) inspired the feeding scene. The broken shell persists while the crab feeds. Individuals walk and turn independently and can react to a physical diver, sub or nearby fish. Their footfalls leave fleeting marks on soft sediment.
- [IMR's Hardangerfjord transects, pp. 29–31](https://www.hi.no/resources/publikasjoner/fisken-og-havet/2011/fh_1-2011_small.pdf#page=29) and [MAREANO's photos of animal tracks](https://www.mareano.no/en/news/news-2024/hide-and-seek-in-the-north-sea-where-biology-meets-geology) informed the burrows and spoil on the mud. Additional references show [winding trails in Svalbard fjords](https://journals.pan.pl/Content/136460/PDF/2025-03-PPR-02.pdf?handler=pdf#page=5) and [segmented traces and feeding marks in other deep seas](https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2024.1371097/full).
- [IMR's Sognefjord video transects, especially SO40 and SO45](https://www.hi.no/en/hi/nettrapporter/rapport-fra-havforskningen-2025-21) show encrusting and fan sponges on rock, with sea pens on mud. [Photographs of Phakellia ventilabrum](https://www.seawater.no/fauna/porifera/ventilabrum.html) informed the thin curved cups, narrow attachment, radiating veins and brown tones of the sponge wall. The model interprets these neighbouring fjords as analogues.
- The tall sea pens (*Funiculina quadrangularis*) have a smooth buried foot and pale polyps along a square shaft. See [Kåre Telnes's photographs](https://www.seawater.no/fauna/cnidaria/quadrangularis.html), [IMR's sea pen guide](https://www.hi.no/hi/temasider/arter/sjofjer) and [MAREANO's images of a brittle star coiled around a tall sea pen at 275 m](https://www.mareano.no/en/news/news-2022/deep-in-seapen-country). [WoRMS imagery of Asteronyx loveni](https://www.marinespecies.org/photogallery.php?album=696&pic=1965) informed the disc and arms. These fixed scenic colonies are distinct from the guide's feather-shaped *Pennatula*.
- The bed transitions from soft, fine sediment to banded crystalline rock. [MAREANO sediment photographs](https://www.mareano.no/resources/images/2015/chapter-11.pdf#page=4), [bedrock examples](https://www.mareano.no/resources/images/2015/chapter-4.pdf#page=5) and [Skjoldryggen transects](https://www.mareano.no/en/news/news_2013/sampling_of_seabed_sediments_on_skjoldryggen_mid-norway) informed the colour, subtle relief and discontinuous gravel. [NGU images of gneiss with quartz veins](https://www.ngu.no/ngu-bloggen/belyser-utviklingen-av-berggrunnen-i-skandinavia) and [WoRMS barnacle photographs](https://www.marinespecies.org/aphia.php?p=image&pic=166696) informed the fractured stones and worn shells. Broken valves and chips reuse the simulation's procedural shell collection.

## Kronemanet

The 250 m stop places the observer beside a [helmet jellyfish](field/photos/medusa.md) in a patch of suspended particles. The tentacles arch forward during feeding, a posture described in [observations in a Norwegian fjord](https://pmc.ncbi.nlm.nih.gov/articles/PMC6182610/). The animals turn and let the tentacles stream behind them between feeding bouts. Their positions across the 200–300 m layer and the duration of each pose are artistic choices.

## Fish and movement

The simulation places 50 fish across six species in loose groups. The site shares the coastal animal renderer, interaction model and dive clock. Fish use flock perception, alarm propagation, feeding logic and individual movement profiles. Observers can move between them without triggering a response. A diver or nearby sub can cause flight or lift sediment from the floor.

- Blue whiting approach silvery lightfish in the midwater scene at 125 m. [Rasmussen and Giske](https://bio.uib.no/te/papers/Rasmussen_1994_Life-history.pdf#page=5) report the local predator and prey relationship. [Staby and colleagues](https://bio.uib.no/te/papers/Staby_2013_Variation_in_DVM.pdf#page=2) discuss local predation and variation in daytime depth.
- Glacier lanternfish move intermittently in the lower water column. [Trawls and acoustic observations](https://link.springer.com/article/10.1007/s00227-011-1822-4) describe a concentration around 250–270 m. A [midsummer study](https://aslopubs.onlinelibrary.wiley.com/doi/10.1002/lno.12374) describes movement and video observations below 275 m.
- The roundnose grenadiers draw on [UiB's Masfjorden population study](https://www.uib.no/en/rg/evofish/63016/vertical-migration-behaviour-grenadier-masfjord) and the [IMR account](https://www.hi.no/en/hi/temasider/arter/skolest). [UiB's western fjord shark research](https://www.uib.no/en/FjordCoast/160301/karen-completes-her-master-degree) records velvet belly lanternsharks in bottom and pelagic catches. [IMR's golden redfish account](https://www.hi.no/en/hi/temasider/species/redfish/golden-redfish) supports the depth range along the rock face.

Much of the biological research sampled the deeper inner basin. Season, oxygen and time of day affect animal distribution. The encounters, group sizes, individual behaviour and specific locations here are illustrative.
