import {build as terminal} from './terminal.js'
import {build as towers} from './towers.js'
import {build as cables} from './cables.js'
import {build as truss} from './truss.js'
import {build as piers} from './piers.js'
import {build as rails} from './rails.js'
import {build as anchors} from './anchors.js'
import {build as sound} from './sound.js'
import {build as flatoy,clear as flatoyClear} from './flatoy.js'
import {build as klauvaneset,clear as klauvanesetClear} from './klauvaneset.js'

export function clear(x,z){
 if(z>32456)return klauvanesetClear(x,z)
 if(z<30585||z>30978||x< -2603||x> -2391)return false
 if(z>30834&&z<30954&&x> -2528&&x< -2445)return true
 return flatoyClear(x,z)
}

// Stationing from Knarvik towards Flatøy. +X in a frame points to the
// pedestrian (south) side. Use the road grade even between sampled points.
function crossing(g,road,{start,end}){
 const rows=[]
 let length=0
 for(let i=start;i<=end;i++){
  const [x,z]=road.points[i],prev=rows.at(-1)
  if(prev)length+=Math.hypot(x-prev.x,z-prev.z)
  rows.push({x,z,y:road.ys[i],s:length})
 }
 function frame(s){
  let lo=0,hi=rows.length-1
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(rows[mid].s<s)lo=mid
   else hi=mid
  }
  const a=rows[lo],b=rows[hi],t=(s-a.s)/(b.s-a.s)
  const dx=b.x-a.x,dz=b.z-a.z
  return g.local(a.x+t*dx,a.y+t*(b.y-a.y),a.z+t*dz,Math.atan2(dx,dz))
 }
 // 250 m main span. First saddle estimated from the Knarvik cliff and
 // mapped bridge node, with a long viaduct on this side of the sound.
 return {frame,length,a:308,b:558,r:5.2,h:34,rows}
}

// Asphalt supplies the wearing surface. The shared slab below it extends
// farther on the footway side. Join at every grade sample to avoid cracks.
function slab({g,span}){
 let last
 for(const row of span.rows){
  const f=span.frame(row.s)
  const edge=(x,y)=>[f.x+x*f.c,f.y+y,f.z-x*f.s]
  const ring=[edge(-4.1,-.07),edge(5.2,-.07),edge(5.2,-.25),edge(-4.1,-.25)]
  if(last)for(let i=0;i<4;i++){
   const j=(i+1)%4
   g.quad(last[i],ring[i],ring[j],last[j],i===2?0x666b68:0xa6a59c)
  }
  last=ring
 }
}

export function build({g,height,road}){
 const site={g:g.near(1600),height,road}
 const structure=road.structures.find(s=>s.name==='Gamle Hagelsundbrua')
 if(structure){
  const bridge={...site,span:crossing(site.g,road,structure)}
  for(const part of [slab,piers,truss,towers,cables,anchors,rails,sound])part(bridge)
 }
 // Krossnessundbrua now follows the rideable Fv564 profile in islands/spans.
 for(const place of [flatoy,terminal,klauvaneset])place(site)
}
