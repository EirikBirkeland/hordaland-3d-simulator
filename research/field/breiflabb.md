# Breiflabb · monkfish

The [procedural model](../../src/models/specimens/piscatorius.js) represents a 93 cm *Lophius piscatorius*. The broad head, projecting lower jaw and rounded pectoral fins give it a low outline on the seabed. The eyes sit high on the skull and look outward. A pale, fleshy lure hangs from the first dorsal spine.

## Photographic references

The swimming and resting fish in [Havforskningsinstituttet’s breiflabb account](https://www.hi.no/hi/temasider/arter/breiflabb) guided the shape of the mouth, the folds inside the throat and the broken dark markings on the fins. The swimming photograph shows a much wider gape than the resting animal.

Six views in [Kåre Telnes’s Norwegian monkfish gallery](https://seawater.no/fauna/chordata/piscatorius.html) guided the shape of the brow, the tiny leafy branches along the lower jaw, the pale marks around the pupils and the thin secondary spines above the back. The top view helped position the pectoral fins behind the head. The photographs are references only. The colours and geometry are generated in code.

## Movement and interpretation

The [strike animation](../../src/fjord/bottom/lure.js) lifts the skull and lure together while the projecting chin stays low. The first UV channel records how closely each vertex follows the skull. That lets each row of teeth travel with its own jaw and lets the throat stretch between them. The standalone GLB shows the resting pose.

The spread of the fins, the angle of the lure, tooth spacing and the individual pattern of skin markings are artistic interpretations of several animals. The internal folds suggest the visible throat during a strike. They are not a complete anatomical reconstruction.
