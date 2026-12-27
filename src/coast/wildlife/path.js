import * as T from '../../../vendor/three/three.module.js'
import {profiles} from '../../species/index.js'
import {mammals} from '../../fjord/marine/profiles.js'
import {habitatRoof} from '../habitat/zones.js'

const {abs,max,min,floor,cos,sin}=Math

// The route planners use atan2(dz,dx). A positive Three Y rotation sends
// the fish's +X snout towards -Z, hence the sign change before pitching.
function swim(actor,x,y,z,yaw,pitch=0,roll=0,beat=0,amp=1){
 const {pos,mat,pose,id,scale}=actor
 pos.set(x,y,z)
 mat.makeRotationFromEuler(angles.set(roll,-yaw,pitch,'YZX'))
 mat.scale(stretch.setScalar(scale)).setPosition(pos)
 const fish=profiles[id],profile=fish??mammals[id]
 if(profile){
  pose[0]=beat
  pose[1]=max(0,min(profile.amplitude*amp,fish ? .19 : .16))
  pose[2]=profile.wavelength??profile.style
  pose[3]=fish?max(0,min(1.4,amp)):0
 }
}
const angles=new T.Euler(),stretch=new T.Vector3()

// Give large turns a berth outside the loose spars beside the wreck.
function nearWreck(x,y,z,pad){
 if(y-pad>-79||abs(x+80)>13+pad||abs(z+75.5)>24.5+pad)return false
 const t=min(1,max(0,((z+93)*35-(x+74)*12)/(35*35+12*12)))
 return (x+74+12*t)**2+(z+93-35*t)**2<=(7+pad)**2
}

export function path(ctx){
 const {height,bounds}=ctx.terrain
 const [west,north,east,south]=bounds
 // Static pilings, hulls and boulders. Reject dry blocks and index the
 // rotated footprint of every remaining obstacle in twelve-metre cells.
 const stride=1+floor((east-west)/12),cells=[],moving=[]
 let keel=0
 const col=x=>floor((x-west)/12),row=z=>floor((z-north)/12)
 for(const block of ctx.blocks){
  const {x,z,w,d,yaw=0,bottom,top}=block
  if(bottom>=0)continue
  // A ferry vacates its berth. Retain its live obstacle instead of
  // baking an invisible wall at the landing for the rest of the dive.
  if(block.dynamic){
   moving.push(block)
   keel=min(keel,bottom)
   continue
  }
  const c=cos(yaw),s=sin(yaw),a=w/2,b=d/2
  const box={x,z,c,s,a,b,bottom,top}
  const dx=a*abs(c)+b*abs(s),dz=b*abs(c)+a*abs(s)
  for(let j=row(max(z-dz,north));j<=row(min(z+dz,south));j++)
   for(let i=col(max(x-dx,west));i<=col(min(x+dx,east));i++)
    (cells[j*stride+i]??=[]).push(box)
 }
 function valid(x,y,z,pad=.15){
  if(!(pad>=0&&y<0&&y<=-pad&&max(abs(x),abs(z))>50+pad))return false
  // The detached sounding has its own surveyed footprint. Never admit
  // an animal into the unsampled gap between the two charts.
  if(!(x>=west+pad&&x<=east-pad&&z>=north+pad&&z<=south-pad))
   return !!ctx.deep?.contains?.(x,z,pad)&&y>=(ctx.deep.bed??height)(x,z)+pad
  if(!(y>=height(x,z)+pad)||y-pad<habitatRoof(x,z,pad))return false
  if(nearWreck(x,y,z,pad)||ctx.wreck?.contains?.(x,y,z,pad))return false
  if(y+pad>=keel)for(const b of moving){
   if(y+pad<b.bottom||y-pad>b.top)continue
   const dx=x-b.x,dz=z-b.z
   if(max(abs(dx),abs(dz))>.5*(b.w+b.d)+pad)continue
   const c=cos(b.yaw??0),s=sin(b.yaw??0)
   const u=max(0,abs(dx*c-dz*s)-.5*b.w),v=max(0,abs(dx*s+dz*c)-.5*b.d)
   if(u*u+v*v<=pad*pad)return false
  }
  for(let j=row(z-pad);j<=row(z+pad);j++)
   for(let i=col(x-pad);i<=col(x+pad);i++){
    const boxes=cells[j*stride+i]
    if(!boxes)continue
    for(const b of boxes){
     if(y+pad<b.bottom||y-pad>b.top)continue
     const dx=x-b.x,dz=z-b.z
     const u=max(0,abs(dx*b.c-dz*b.s)-b.a),v=max(0,abs(dx*b.s+dz*b.c)-b.b)
     if(u*u+v*v<=pad*pad)return false
    }
   }
  return true
 }
 return {valid,swim}
}
