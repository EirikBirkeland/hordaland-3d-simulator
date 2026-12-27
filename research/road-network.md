# Riding through Hordaland and Gulen

The motorcycle starts on the approach to Duesund ferry. The map now has 183 named road destinations plus the two home quays. The E39 route reaches Bergen through Matre and Romarheim. From the waterfront, the airport run continues roughly 16 km to Flesland. The network extends across Sotra, Øygarden, Askøy, Osterøy and Nordhordland. Fedje and Stormark share a separate island network. Use Spawn to get there.

## Where the roads end

The model follows the connected regional road network within the selected area. It includes islands joined by bridges. At Sløvåg, Rutledal and Ytre Oppedal the final approach reaches a closed barrier with a steel ramp and open water beyond. The simulation provides no onward ferry service there. Other branches end at coastal settlements or junctions near the edge of the selected area. Small local streets, private tracks and outlying islands have limited coverage.

The navigation graph joins paths at shared coordinates and models the included roads as bidirectional, including short ferry lanes. **Z** enables optional steering assist and automatic braking at the chosen endpoint. Manual riding samples the pavement, bridge decks and adjoining terrain in steps of at most half a metre. Water and closed ferry barriers stop the bike. Vegetation, buildings, railings and most roadside objects are scenery. Sixth gear spans roughly 442 to 1,200 km/h. Holding Shift under throttle triples engine acceleration. The drivetrain and handling are fictional.

## How the scene was built

The southern and western extensions combine OpenStreetMap roads and footprints, Kartverket height and place data, and [Statens vegvesen road data](https://www.vegvesen.no/fag/teknologi/nasjonal-vegdatabank/). The Flesland runway follows the [Avinor aerodrome chart](https://aim-prod.avinor.no/no/AIP/View/Index/155/2026-09-03-AIRAC/graphics/650896.pdf). Roadside landmarks, minor bridge details and airport buildings are approximate.

* Road alignments, building footprints and place data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The [source tools](../tools/roads/README.md) include the input snapshots and processing scripts. Alignments are smoothed in local east/south metres. Bridge and tunnel sections use separate vertical profiles.
* Heights and relief © Kartverket, [Nasjonal høydemodell](https://wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833?service=WCS&request=GetCapabilities), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resampling uses 8 m coverage along the first corridor, 18 m across the region and 50 m farther out, blended with the Duesund relief. The compiler adds closely spaced shoulder points and grades the terrain for road cuttings and ferry slips. A shared terrain mesh supplies visible slopes and contact heights. Water outside the detailed dive charts uses a shallow placeholder bed.
* The [Brandangersundet steel arch](https://www.stalguiden.com/Staalbyggnad_4_2010.pdf#page=37) and [Leversund arch](https://concrete.ethz.ch/assets/brd/autographies/arch-bridges-2021-04-19_notes_inv.pdf#page=95) inform the two distinctive crossings. The arch members, piers, tunnel portals, ferry structures, signs and building finishes are illustrative. Forests are seeded by elevation and slope.

## Ride radio

The radio plays 120 original instrumentals generated with Sound, 12 on each of ten stations. Each frequency loops its own songs and remembers the last position during a session. Press **N** to tune the next station. Select the title to choose a station or song. Parking resumes the exploration playlist.

| Station | Rotation |
| --- | --- |
| Råkk 97.1 | Siste ferje · Bensin og regn · Motorvarme · Etter stengetid · Olje på jakka · Utan spegel · Glør i asfalten · Første gir · Nattferja · Verkstadgolv · Etter siste skift · Steikande sol |
| Puls 104.4 | Solstripe · Medstraum · Septemberbris · Sol over sundet · Sjøsprøyt · Pustepause · Solgangsbris · Signalblå · Vindauge mot vest · Langs leia · Fargespel · Fjørestein |
| Skift 88.6 | Sving etter sving · Grus i svingen · Kvit stripe · Tunnelmunning · Rundkøyring · Regnjakke · Skeiv horisont · Halvtomt hus · Fjellveggen · Lokalavis · Gamle bruer · Ingen dekning |
| Trykk 92.7 | Rødlinje · Bremsemerke · Friksjon · Fritt fall · Full last · Kortslutning · Overtrykk · Lause skruar · Vekslepengar · Hard landing · Sprekker i betongen · Hjulet går |
| Neon 101.2 | Sommarnatt · Nattskift · Våte fortau · Radarpar · Mjuke kurver · Vindaugsplass · Kassettspelaren · Heis til månen · Stjernestøv · Midnattsblå · Plastpalmar · Prisme |
| Røsk 89.3 | Førstemann · Køfri · Ekstraomgang · Snarvegen · Kaos på kaien · Tjuvstart · Det går bra · Lommetjuv · Utan billett · Skrubbsår · Ingen retur · Alltid for seint |
| Driv 106.8 | Lys i tunnelen · Høgvatn · Forbikøyring · Regnbyger · Nattbussen · Sidevind · Kaldfront · Etter regnet · Siste sjanse · Mellom bruene · Kvite netter · Snøgrense |
| Groove 95.5 | Grønt lys · Klinkekule · To på hjul · Småpengar · Feil lomme · Raud paraply · Sundagssko · Kaffipause · Rett i lomma · Litt på skeiva · Tjukke sokkar · Lime og is |
| Jern 99.2 | Stål mot stein · Svart berg · Kjetting · Under fjellet · Vêrhardt · Svart is · Skredvarsel · Malm · Skoddeheim · Steinbrot · Flodbølgje · Siste vakt |
| Glød 90.4 | Heile vegen heim · Utepils · Gullranda · Siste lys · Sola står opp · Danseplassen · Dans i køen · Rosa skyer · Spegelkule · Hundre · Blanke sko · Fyrverkeri |

A separate Web Audio engine models an uneven-firing V4 with intake and exhaust pulses, a brief cut on shifts, road noise, wind and tunnel reflections.
