import * as T from '../../../vendor/three/three.module.js'

const {cos,sin,PI}=Math
const turn=2*PI

// Serpula. Work in millimetres until each point is added to the patch.
function colony(rand,count){
 const xyz=[],rgb=[],ix=[],tint=new T.Color()
 const u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(),point=new T.Vector3()
 function vertex(p,c,light=1){
  const i=xyz.length/3
  xyz.push(p.x*.001,p.y*.001,p.z*.001)
  tint.setHex(c)
  rgb.push(tint.r*light,tint.g*light,tint.b*light)
  return i
 }
 function join(a,b,n){
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   ix.push(a+i,a+j,b+i,b+i,a+j,b+j)
  }
 }
 function disc(center,r,c,light,n=6){
  const base=xyz.length/3
  for(let i=0;i<n;i++){
   const a=turn*i/n
   point.copy(center).addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a))
   vertex(point,c,light)
  }
  return base
 }

 // A toothed red and ivory funnel on its own stalk, in the cleft of the fan.
 function operculum(mouth,scale){
  const foot=mouth.clone().addScaledVector(axis,-3*scale)
  const neck=mouth.clone().addScaledVector(axis,7*scale).addScaledVector(u,3*scale)
  const rim=neck.clone().addScaledVector(axis,2.4*scale)
  join(disc(foot,.38,0xa04d38,.8,4),disc(neck,.39,0xee995c,1,4),4)
  const base=vertex(neck,0xc45134)
  const hollow=vertex(rim.clone().addScaledVector(axis,-1.35*scale),0x922d22)
  for(let i=0;i<12;i++){
   const a=turn*i/12,r=(i%2?1.71:2)*scale
   point.copy(rim).addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a))
   const j=vertex(point,i%2?0xc44328:0xffefcf),k=hollow+1+(i+1)%12
   ix.push(base,k,j,hollow,j,k)
  }
 }

 // Paired fans. Each tapered, cross-banded strip groups adjacent radioles.
 // Project two pinnules beyond the edges to break up the thin outer fringe.
 function crown(mouth,scale){
  const pigment=[0xc8402c,0xe2692d,0xcf533e,0xd86149][Math.floor(rand()*4)]
  const fan=scale*(12+4*rand()),height=scale*(10+5*rand())
  const radial=new T.Vector3(),across=new T.Vector3(),mid=new T.Vector3()
  const bands=[0xa63021,pigment,0xffe6c5,pigment,0xf9c298]
  const widths=[.12,.4,.65,.75,.52]
  for(let side=0;side<2;side++)for(let i=0;i<14;i++){
   const t=(i+.5)/14,a=PI*side+.23+t*(PI-.4)+.04*(rand()-.5)
   const reach=fan*(.74+.23*sin(t*PI)+.11*rand())
   const rise=height*(.91+.17*rand()),light=.8+.2*rand()
   radial.copy(u).multiplyScalar(cos(a)).addScaledVector(v,sin(a))
   across.copy(v).multiplyScalar(cos(a)).addScaledVector(u,-sin(a))
   let last
   for(let j=0;j<=5;j++){
    const f=j/5
    mid.copy(mouth).addScaledVector(axis,j?rise*f*(1.43-.43*f)-.38:-3*scale)
     .addScaledVector(radial,1+reach*f*(.4+.6*f))
     .addScaledVector(across,scale*f*f*(side?-.95:.95))
    if(j===5){
     ix.push(last,vertex(mid,0xffe7ca,light),last+1)
     break
    }
    const width=widths[j]*scale
    const left=vertex(point.copy(mid).addScaledVector(across,-width),bands[j],light)
    vertex(point.copy(mid).addScaledVector(across,width),bands[j],light*.83)
    if(j)ix.push(last,left,last+1,left,left+1,last+1)
    if(j===4)for(const sign of [-1,1]){
     point.copy(mid).addScaledVector(radial,.8*scale).addScaledVector(across,sign*1.36*scale)
     const tip=vertex(point,0xffd3a5,light)
     if(sign<0)ix.push(last,tip,left)
     else ix.push(last+1,left+1,tip)
    }
    last=left
   }
  }
  operculum(mouth,scale)
 }

 function tube(bearing,offset,live){
  const scale=live ? .86+.23*rand() : .65+.33*rand()
  const curl=rand()<.5?-1:1,sweep=4.7+rand()*3.7
  const x=cos(bearing),z=sin(bearing),path=[]
  const chalk=live?0xe6b198:rand()<.45?0xcab89d:0xdfd5b9
  const weather=.73+.26*rand()
  // An irregular widening coil, with the oldest end buried in the rock.
  for(let i=0;i<=11;i++){
   const f=i/11,a=bearing-curl*(PI/2+sweep*(1-f))
   const r=(3.3+8.4*f+.7*sin(3*a))*scale
   path.push(new T.Vector3(x*offset+r*cos(a),i?(.45+.67*f)*scale:-.95,z*offset+r*sin(a)))
  }
  // Turn the aperture out into the current, nearly normal to the face.
  const lift=live?13+6*rand():5+6*rand()
  for(const [advance,rise] of [[5,.09],[8,.4],[10,.88],[10.4,1]]){
   path.push(path[11].clone().addScaledVector(new T.Vector3(x*advance,rise*lift,z*advance),scale))
  }
  let last
  for(let i=0;i<path.length;i++){
   axis.subVectors(path[Math.min(15,i+1)],path[Math.max(0,i-1)]).normalize()
   u.set(axis.z,0,-axis.x).normalize()
   v.crossVectors(axis,u)
   const annulus=i===7||i===11||i===13
   const r=(i===15?2.68:.84+1.6*Math.sqrt(i/15)+(annulus ? .21 : 0))*scale
   const ring=xyz.length/3
   for(let j=0;j<6;j++){
    const a=turn*j/6
    point.copy(path[i]).addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a))
    const light=i===15?1:weather*(annulus?1:.87)*(.83+.16*point.y/Math.max(3,point.y))
    vertex(point,i===15?0xffebce:chalk,light)
   }
   if(i)join(last,ring,6)
   last=ring
  }
  const mouth=path[15],inside=mouth.clone().addScaledVector(axis,-2.9*scale)
  const lip=disc(mouth,1.91*scale,0xe7c8a8,1)
  const throat=disc(inside,1.55*scale,0x492920,.6)
  join(last,lip,6)
  join(lip,throat,6)
  const back=vertex(inside,0x291813)
  for(let j=0;j<6;j++)ix.push(throat+j,throat+(j+1)%6,back)
  if(live)crown(mouth,scale)
 }
 const phase=turn*rand(),feeding=rand()<.72?2:1
 for(let i=0;i<count;i++){
  tube(phase+turn*i/count+.55*(rand()-.5),12+9*rand(),i<feeding)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix)
 g.computeVertexNormals()
 return g
}

export function tubes({site,select,emit,rand}){
 const patches={wall:6,arch:5,rift:4}[site.id]
 if(!patches)return
 const vertical=a=>a.n.y>-.55&&a.n.y<.25&&a.shade<.91&&(a.inradius??1)>.04
 // At most 18 tubes and 12 crowns. Keep occupied and empty tubes together
 // when the detail range culls a patch.
 const sizes=[3,4,2,3,2,4]
 // At this scale the nearest faces along a swim-through are the ones
 // where a diver can actually resolve the fans. Keep some on the flanks.
 const route=[site.eye,...(site.route??[])].filter(Boolean).map(p=>new T.Vector3(...p))
 const path=[]
 for(let i=1;i<route.length;i++){
  if(!route[i-1].equals(route[i]))path.push(new T.Line3(route[i-1],route[i]))
 }
 const v=new T.Vector3()
 const nearby=a=>vertical(a)&&path.some(line=>{
  line.closestPointToPoint(a.p,true,v).sub(a.p)
  return v.lengthSq()<4.5**2&&v.dot(a.n)>.35
 })
 const picked=select(patches-1,nearby,.075)
 picked.push(...select(patches-picked.length,vertical,.075))
 for(let i=0;i<picked.length;i++)emit(picked[i],colony(rand,sizes[i]))
}

export {colony as tubePatch}
