import {reef} from './reef.js'

// Use the same feeding, territorial and escape behaviour as the established
// reef fish. Each occupied kelp bed shelters a few individuals.
export function shallows(env){
 const {ctx,rand,sites,kelpBeds=[]}=env
 const {isClear,normal}=ctx.terrain
 const lane=[],canopy=[],fringe=[],edges=[]
 for(const bed of kelpBeds){
  if(bed.lane){
   // Start the pair on opposite sides, a metre along the swim lane.
   const x=bed.x+1,z=bed.z+.1
   lane.push({x,y:env.height(x,z),z,orient:4.55,
    residents:['cuckoo-wrasse','red-wrasse','ballan-wrasse','goldsinny','goldsinny']})
   continue
  }
  // Young pollack hang above the wrasse on the deeper fringe. Their
  // profile puts them about a metre above the fish picking at the rock.
  const pool=bed.y< -9?fringe:canopy
  if(bed.y< -5&&rand()<.39){
   const residents=rand()<.5 ? ['ballan-wrasse','goldsinny'] : ['cuckoo-wrasse','red-wrasse']
   if(rand()<.67)residents.push('goldsinny')
   residents.push('pollack')
   if(rand()<.47)residents.push('pollack')
   pool.push({...bed,residents})
  }else pool.push(bed)
 }

 // Look for exposed shoulders outside the stands. Leave the flattest
 // sediment and steep walls empty, with room for a retreat on either side.
 for(const pool of [sites.shore,sites.reef]){
  for(const p of pool){
   const {x,y,z}=p
   if(y> -2.7||y< -17||!isClear(x,z,2))continue
   const slope=normal(x,z).y
   if(slope<.71||slope>.96)continue
   if(kelpBeds.some(q=>(q.x-x)**2+(q.z-z)**2<64))continue
   edges.push(p)
  }
 }
 return reef(env,[[lane,1],[canopy,28],[fringe,23],[edges,24]])
}
