import {random} from '../../../sites.js'
import {mail} from '../../highway/roadside/mail.js'
import {banks} from './banks.js'
import {maintenance,gravel} from './maintenance.js'
import {mainlandStops} from './stops.js'

// Use the transverse mitres and surveyed grade from roads.js, including
// the narrowing end of the two-lane approach. Positive u is inland traffic's
// left. All the stations below are local to the individual OSM ways.
function route(v,id){
  const {points,normals,ys,halfWidths}=v.roads.find(r=>r.id===id)
  const distance=[0]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i], [u,f]=points[i-1]
    distance.push(distance[i-1]+Math.hypot(x-u,z-f))
  }
  function at(s,u=0){
    const i=distance.findIndex((d,i)=>i&&d>=s)
    const t=(s-distance[i-1])/(distance[i]-distance[i-1])
    const mix=(a,b)=>a+(b-a)*t
    const a=points[i-1], b=points[i], p=normals[i-1], q=normals[i]
    const nx=mix(p[0],q[0]),nz=mix(p[1],q[1])
    const x=mix(a[0],b[0])+nx*u,z=mix(a[1],b[1])+nz*u
    const y=mix(ys[i-1],ys[i]),w=mix(halfWidths[i-1],halfWidths[i])
    return {x,y,z,nx,nz,w}
  }
  return {id,at,length:distance.at(-1)}
}

// Rural mailbox groups face the residential lanes, on the far side of
// the Duesundøyna sign and clear of the Nesjane and Fensfjordvegen forks.
function driveways(v){
  for(const [id,s,side,count,seed] of [[37,8.2,1,5,8],[27,6.6,-1,4,12],[26,11.8,1,3,15]]){
    const {at}=route(v,id)
    const rand=random(seed),values=Array.from({length:64},rand)
    function sample(s,side,offset){
      const {x,z,nx,nz}=at(s,side*(at(s).w+offset))
      return {x,z,nx:nx*side,nz:nz*side,ground:v.height(x,z)}
    }
    mail({height:v.height,g:v.g.near(210),sample,hash:(k,n)=>values[n%64]},s,side,count)
    gravel(v,at,s,side,2,rand)
  }
}

export function approach(v){
  const paths=[115,23,5,25].map(id=>route(v,id))
  driveways(v)
  banks(v,paths)
  maintenance(v,paths)
  mainlandStops(v,paths.find(path=>path.id===25))
}
