import * as T from '../../../vendor/three/three.module.js'
import {Builder} from './build.js'
import {ferrycars} from './ferrycars.js'

// Static geometry for shared or instanced road traffic.
export function distantCar(index) {
  const b=new Builder()
  ferrycars(b,index,true)
  return b.geometry()
}

// One draw per car, including its lamps and rolling gear. Store the original
// tyre geometry so skipped frames and changes of detail cannot accumulate drift.
export function auto(material,index) {
  const b=new Builder()
  const {wheels,lamps,radius,detail}=ferrycars(b,index)
  const geometry=b.geometry(), mesh=new T.Mesh(geometry,material)
  mesh.name=index%2 ? 'Crossover' : 'Estate'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.rotation.order='YXZ'
  geometry.setDrawRange(0,detail)
  const {position,normal,color}=geometry.attributes
  const start=wheels[0].start, end=wheels.at(-1).end
  const points=position.array.slice(start,end), normals=normal.array.slice(start,end)
  const moving=[position,normal]
  for(const attr of moving)attr.setUsage(T.DynamicDrawUsage)
  for(const lamp of lamps)lamp.off=color.array.slice(lamp.start,lamp.end)
  let lastBrake=false, lastDistance=0, lastSteer=0, close=true

  function pose(metres,brake,steer,range) {
    // Hysteresis keeps the silhouette stable when waiting near the boundary.
    const near=range<(close?84:72)
    if(near!==close) {
      close=near
      geometry.setDrawRange(near?0:detail,near?detail:geometry.index.count-detail)
    }
    if(brake!==lastBrake) {
      lastBrake=brake
      color.clearUpdateRanges()
      for(const {start,off} of lamps) {
        // Overdrive red in linear space while retaining the lens highlights.
        color.array.set(off,start)
        if(brake)for(let i=0;i<off.length;i+=3) {
          color.array[start+i]*=8
          color.array[start+i+1]*=1.8
        }
        color.addUpdateRange(start,off.length)
      }
      color.needsUpdate=true
    }
    if(!near || metres===lastDistance && steer===lastSteer)return
    lastDistance=metres
    lastSteer=steer
    // The wheel rolls about +X with negative spin for forward motion (-Z).
    // Apply steering about +Y after the roll, around the centre of each tyre.
    const roll=-metres/radius, c=Math.cos(roll), s=Math.sin(roll)
    const p=position.array, n=normal.array
    for(const wheel of wheels) {
      const {x,z}=wheel, a=z<0?Math.cos(steer):1, h=z<0?Math.sin(steer):0
      for(let i=wheel.start;i<wheel.end;i+=3) {
        const j=i-start, dx=points[j]-x, dy=points[j+1]-radius, dz=points[j+2]-z
        const rz=s*dy+c*dz
        p[i]=x+a*dx+h*rz
        p[i+1]=radius+c*dy-s*dz
        p[i+2]=z-h*dx+a*rz
        const nx=normals[j], ny=normals[j+1], nz=normals[j+2], rn=s*ny+c*nz
        n[i]=a*nx+h*rn
        n[i+1]=c*ny-s*nz
        n[i+2]=-h*nx+a*rn
      }
    }
    for(const attr of moving) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(start,end-start)
      attr.needsUpdate=true
    }
  }
  return {mesh,pose}
}
