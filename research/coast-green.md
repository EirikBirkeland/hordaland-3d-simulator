# Vegetation and shoreline at Duesund

The terrain and mapped village determine where plants can grow in this model. Species, stand boundaries, flowering, tree sizes, weathering and individual stones are artistic reconstructions. No local vegetation inventory or survey of the kelp beds was available for this pass. Pine headland is a descriptive camera label.

## Land

The [Norwegian Environment Agency’s account of coastal heath](https://www.miljodirektoratet.no/tjenester/naturtyper/kystlynghei/) and [its reference report](https://www.miljodirektoratet.no/globalassets/publikasjoner/M23/M23.pdf) informed the broken cover of low heather and grass. [Its material on heath management](https://www.miljodirektoratet.no/ansvarsomrader/klima/for-myndigheter/klimatilpasning/dome-pa-naturbaserte-loysingar/kystomrader/naturbaserte-losninger---kystlynghei/) describes juniper and scrub on unmanaged land. These references provide regional context. They do not establish the presence of managed heath at this site.

Pine and birch form most of the woodland. Rowan and pockets of spruce add variation. Open-grown pine crowns lean downslope or eastward. Small groups of pink [sea thrift](https://www.rhs.org.uk/plants/1597/armeria-maritima/details) and cream [yarrow](https://www.wildlifetrusts.org/wildlife-explorer/wildflowers/yarrow) are visual cues for the exposed shore and grassier sites. Pale seams and lichen on the inland rock follow the visual treatment of the tidal ledges.

The code uses the village team's road, power line and footprint data, derived from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See the village and terrain notes for map attribution and survey limitations.

## Intertidal and underwater

The [Norwegian Institute of Marine Research](https://www.hi.no/hi/radgivning/marine-naturverdier-og-tiltak-i-kystsonen/marint-biologisk-mangfold/tareskog) describes sugar kelp in sheltered shallows. Juvenile stands here use the existing current and light shaders. The blade folds and plant heights are procedural. [MarLIN](https://www.marlin.ac.uk/species/detail/1330) and [Seaweed.ie](https://www.seaweed.ie/descriptions/Fucus_vesiculosus.html) informed the branching olive-brown wrack and paired vesicles. Exposed strands drape over the shore. Submerged strands lift into the flow. The depth bands are visual approximations at the simulated water level.

## Rendering

The same geometry supplies the reflection, the daylight view and matching clipped underwater copies where needed. Tree and ground-cover models use local instancing and deterministic distance tiers. Fine sprays use two generated cutout textures with a separate bark channel. The wind follows the simulation clock. Nearby trunks and inland rock formations have simplified collision volumes. Small shoreline stones are decorative. The original dive square remains clear.
