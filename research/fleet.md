# Vessel traffic at Duesund

## Riding the ferry

Walk or ride the motorcycle aboard Fjon-M at Duesund or Masfjordnes. Wait for the green light and the raised barriers. The ferry keeps its heading, so you can leave by the opposite ramp without turning around. You can also park on deck and walk around during the crossing. The [cars and passengers](../src/coast/boats/commuters.js) follow simulated routes between the holding lanes, shelters and vehicle deck.

The [simulated round trip](../src/coast/boats/crossing.js) takes 284 seconds before any boarding delays. Each landing allows 30 seconds for boarding. A pedestrian or motorcycle between the barriers holds departure until the ramp clears. The barriers then lower and the ramp rises over five seconds. After a one-second pause, the ferry sails for 100 seconds. At the next landing the sequence runs in reverse. The timings are compressed for play.

The model places the cable sockets 770 m apart. The 49.6 m ferry travels 720.4 m between berths. Both loading ramps meet their shore spans 1.55 m above still water. To align both terminals along the same wires, the model shifts the Masfjordnes ramp 2.1 m east of its original scenic position.

## Machinery and landing

[Wergeland](https://www.wergeland.com/fergedrift) describes electric operation. [Solund Verft](https://solundverft.no/prosjekter) describes two steel ropes with one winch on each side of the ferry. [Maritimt Magasin’s 2002 report](https://maritimt.com/fjon-m-03-2002) explains how the original electrohydraulic winches hauled the vessel along the ropes. It also describes the generators fitted at delivery.

[Kartverket’s January 2002 notice 35, page 37](https://www.kartverket.no/efs-documents/editions/2002/efs01-2002.pdf#page=37) gives a speed of 4–6 knots and an estimated cable depth of about 30 m midfjord with the vessel at the landing. The simulation peaks at 8.79 m/s (17.1 knots). The simplified seabed on the southern part of the route is only 12 m deep. The [moving wires](../src/coast/boats/cables.js) follow shallow parabolas that reach about 11.3 m below the surface when the ferry is docked. Wire positions, depths and clearances are unsuitable for navigation or dive planning.

Photographs in [Strilen](https://www.strilen.no/nyheiter/i/21Lv2v/pensjonistane-paa-kabelferja) and [Aftenposten](https://www.aftenposten.no/norge/i/99Bm5/masfjorden-kan-faa-milliardbro) show the ferry, cables and loading ends. The red and white barriers draw on other Norwegian ferry landings at [Larsnes](https://anlegg.bygg.no/kai/gamle-kaier-far-hard-medfart-av-nye-ferjer/2759313) and [Sulesund](https://lokalhistoriewiki.no/wiki/Sulesund). The number and placement of barriers, ramp hydraulics and operating sequence at Duesund are interpretations.

## Passing boats and wakes

The passing netter and cabin launch are underway versions of the [small boats at the moorings](coast-boats.md). Their colours, identifiers and looping courses are fictional. The skippers are original silhouettes. The [Parker 660 Pilothouse gallery](https://www.nauticexpo.fr/prod/parker-poland/product-54701-453296.html) and [Nina Reynisdottir’s photographs of a Norwegian skipper at the helm](https://utdanning.no/tema/yrkesintervju/skipper_pa_fiskefartoy_1) guided helm placement and posture.

The [Malo 30 Kyst underway](https://maritimt.com/krabbefisker-slar-til-med-ny-malo-sjark) and [Båtmagasinet’s Askeladden photographs](https://www.batmagasinet.no/askeladden-askeladden-p66-askeladden-p70/test-av-hobbyfiskebatene-askeladden-p66-og-p70/749016) give visual references for bow disturbance and foamy outboard wash. Watch the wake through a turn. Older foam follows the boat’s previous course, and submerged bubbles rise and drift with the current. The cable ferry leaves weaker eddies at its two trailing corners. Only the smaller craft have a propeller plume. The photographs serve as visual references only. The foam and bubbles are procedural effects.

## Underwater sound

In [a Swedish west coast study of small boats](https://pubmed.ncbi.nlm.nih.gov/39352249/), one vessel showed stronger engine tones at low speed and more prominent propeller tones and broadband noise at higher speed. The optional [synthesised sounds](../src/coast/boats/sound.js) mix engine pulses and wash for the small craft. The ferry has a separate winch hum and rolling cable sound. Pitch, filtering and volume vary with motion and listening position. The mix uses neither local recordings nor calibrated sound levels.
