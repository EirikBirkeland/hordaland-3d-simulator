// OpenStreetMap place nodes 4219443003, 35487217 and 294169573,
// snapped to open stretches of the E39 survey. The ride ends on Bryggen.
export function destinations(road){
 const pin=(name,i)=>{
  const [x,z]=road.points.at(i)
  return {name,x,z}
 }
 return [pin('Ostereidet',4566),pin('Knarvik',9635),pin('Åsane',13788),pin('Bergen',-1)]
}
