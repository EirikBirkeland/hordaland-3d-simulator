import * as T from '../../../../vendor/three/three.module.js'

const {floor,min,max}=Math
const epsilon=1e-6

// One-metre cells keep the underside of a vault separate from its crown.
function cells({min:a,max:b},visit){
 for(let x=floor(a.x);x<=floor(b.x);x++)
  for(let y=floor(a.y);y<=floor(b.y);y++)
   for(let z=floor(a.z);z<=floor(b.z);z++)visit((x*1024+y)*1024+z)
}

export function collisions(geometries){
 const grid=new Map(),bounds=new T.Box3(),box=new T.Box3()
 const tri=new T.Triangle(),vertices=[tri.a,tri.b,tri.c]
 for(const g of geometries){
  const pos=g.attributes.position,index=g.index?.array
  const count=index?.length??pos.count
  for(let i=0;i<count;i+=3){
   const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2
   tri.setFromAttributeAndIndices(pos,a,b,c)
   if(!tri.getArea())continue
   const face={pos,a,b,c,seen:0}
   bounds.union(box.setFromPoints(vertices))
   cells(box,key=>{
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(face)
   })
  }
 }

 const start=new T.Vector3(),end=new T.Vector3(),move=new T.Vector3()
 const centre=new T.Vector3(),near=new T.Vector3(),n=new T.Vector3(),normal=new T.Vector3()
 const prior=new T.Vector3(),crease=new T.Vector3()
 let stamp=0
 return function constrain(p,previous=p,radius=.35){
  start.copy(previous)
  end.copy(p)
  for(let pass=0;pass<8;pass++){
   move.subVectors(end,start)
   box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(radius).intersect(bounds)
   let first=1,depth=0
   stamp++
   cells(box,key=>{
    const faces=grid.get(key)
    if(!faces)return
    for(const face of faces){
     if(face.seen===stamp)continue
     face.seen=stamp
     tri.setFromAttributeAndIndices(face.pos,face.a,face.b,face.c)

     // Advance to the supporting plane at the nearest point. The whole
     // triangle lies behind it, so each step is safe even at a thin lip.
     let t=0
     for(let i=0;i<16;i++){
      centre.copy(start).addScaledVector(move,t)
      tri.closestPointToPoint(centre,near)
      const distance=n.subVectors(centre,near).length()
      if(distance>1e-10)n.multiplyScalar(1/distance)
      else tri.getNormal(n)
      const gap=distance-radius,closing=-move.dot(n)
      if(gap>=0&&closing<=epsilon)break
      if(gap<=epsilon||i===15){
       // If already overlapping, resolve the deepest contact first.
       if(t<first||t===first&&-gap>depth){
        first=t
        depth=max(0,-gap)
        normal.copy(n)
       }
       break
      }
      t+=gap/closing
      if(t>=first)break
     }
    }
   })
   if(first===1)return p.copy(end)

   // Keep the tangential part of the remaining motion. Sweep it again
   // in case the slide encounters another wall or the cave ceiling.
   start.addScaledVector(move,first).addScaledVector(normal,depth+epsilon)
   move.subVectors(end,start)
   move.addScaledVector(normal,-min(0,move.dot(normal)))
   // In a narrow V the second slide can aim back into the first face.
   // Follow their shared edge instead of bouncing between the two.
   if(pass&&move.dot(prior)<-epsilon){
    crease.crossVectors(normal,prior)
    if(crease.lengthSq()>1e-8)move.projectOnVector(crease)
   }
   prior.copy(normal)
   end.copy(start).add(move)
  }
  return p.copy(start)
 }
}
