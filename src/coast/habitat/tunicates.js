import * as T from '../../../vendor/three/three.module.js'

// Clavelina lepadiformis. Work in millimetres until the colony is batched.
// Each bud grows beside an existing member, with room for its own crown.
function growth(count,rand){
 const buds=[{x:0,z:0,r:3.9,h:20}]
 for(let attempt=0;attempt<160&&buds.length<count;attempt++){
  const parent=buds[Math.floor(rand()*buds.length)]
  const h=12+rand()*10,r=(.15+rand()*.055)*h
  const a=2*Math.PI*rand(),d=parent.r+r+1+rand()*2.4
  const x=parent.x+d*Math.cos(a),z=parent.z+d*Math.sin(a)
  if(x*x+z*z>24*24)continue
  if(buds.some(b=>(x-b.x)**2+(z-b.z)**2<(b.r+r+.8)**2))continue
  buds.push({x,z,r,h,parent})
 }
 return buds
}

function colony(count,rand){
 const positions=[],colors=[],indices=[]
 const root=new T.Color(0x78664d),gut=new T.Color(0xb38253)
 const tunic=new T.Color(0x799996).lerp(new T.Color(0xab9885),rand()*.75)
 const line=new T.Color(0xfffce4).lerp(new T.Color(0xf5db91),rand()*.48)
 const throat=new T.Color(0x344543)
 function vertex(x,y,z,color,light=1){
  colors.push(color.r*light,color.g*light,color.b*light)
  return positions.push(x*.001,y*.001,z*.001)/3-1
 }
 function join(lower,upper){
  for(let i=0;i<lower.length;i++){
   const j=(i+1)%lower.length
   indices.push(lower[i],upper[i],lower[j],lower[j],upper[i],upper[j])
  }
 }
 function close(ring,center){
  for(let i=0;i<ring.length;i++)indices.push(ring[i],center,ring[(i+1)%ring.length])
 }
 // Low, tapering stolons along the actual plane of the rock facet.
 function stolon({x,z,parent}){
  const a=Math.atan2(z-parent.z,x-parent.x)
  const dx=-.7*Math.sin(a),dz=.7*Math.cos(a)
  const i=positions.length/3
  for(const b of [parent,{x,z}]){
   const u=b.x*.79,v=b.z*.79
   vertex(u-dx,-.15,v-dz,root,.6)
   vertex(u,.72,v,gut)
   vertex(u+dx,-.15,v+dz,root,.6)
  }
  indices.push(i,i+1,i+3,i+1,i+4,i+3,i+1,i+2,i+4,i+2,i+5,i+4)
 }

 // Closely spaced vertices beside the two cream lines keep them fine even
 // on a broad, translucent-looking barrel in the opaque garden material.
 const angles=[-Math.PI/2,-.8,-.16,0,.16,.8]
 const spokes=angles.concat(angles.map(a=>a+Math.PI))
 const profile=[
  [-.09,.44,root],[.19,.41,gut],[.44,.78,tunic],
  [.61,1,tunic],[.737,.98,tunic],[.766,.96,line],[.812,.86,tunic]
 ]
 for(const bud of growth(count,rand)){
  if(bud.parent)stolon(bud)
  const {x,z,r,h}=bud
  const spin=2*Math.PI*rand(),c=Math.cos(spin),s=Math.sin(spin)
  const light=.83+rand()*.17,bend=rand()*.65-.325
  function point(u,t,v,paint,value=1){
   const lean=.79+.26*t
   u+=bend*Math.sin(t*Math.PI)
   return vertex(x*lean+r*(c*u-s*v),h*t,z*lean+r*(s*u+c*v),paint,value*light)
  }
  let rim
  for(const [t,radius,tint] of profile){
   const row=spokes.map((a,i)=>{
    const u=Math.cos(a),v=Math.sin(a)
    const vein=i%6===3&&t>=.44&&t<.8
    const paint=vein?line:tint
    const value=paint===line?1:.81+.14*v+.10*Math.cos(3*a)
    return point(u*radius,t+.018*u,.85*v*radius,paint,value)
   })
   if(rim)join(rim,row)
   else close(row.slice().reverse(),point(0,t,0,root))
   rim=row
  }
  // The oral and atrial siphons share a saddle across the shoulder.
  // Give each its own raised lip and a recessed, dark lumen.
  const saddle=point(0,.819,0,tunic,.65)
  for(const side of [1,-1]){
   const start=side===1?0:6
   let edge=Array.from({length:7},(_,i)=>rim[(start+i)%12])
   edge.push(saddle)
   const top=side===1?1:.938,opening=side===1?.39:.3
   for(const [t,width,color] of [[top-.04,1.04,tunic],[top,1,line],[top,.76,throat]]){
    const row=edge.map((_,i)=>{
     const a=(i-3)*Math.PI/4
     return point(side*(.45+opening*width*Math.cos(a)),t,side*opening*width*Math.sin(a),color)
    })
    join(edge,row)
    edge=row
   }
   close(edge,point(side*.45,top-.092,0,throat,.23))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function tunicates({site,rand,select,emit}){
 const patches={gallery:3,rift:2,arch:1}[site.id]
 if(!patches)return
 // Favour the lip facing the swim-through. A colony on the far side
 // of the same shelf would be very easy to miss at this scale.
 const route=(site.route??[]).map(p=>new T.Vector3(...p))
 const legs=route.slice(1).map((p,i)=>new T.Line3(route[i],p))
 const toward=new T.Vector3()
 function sheltered({p,n,shade,inradius},distance){
  if(n.y>=.18||n.y<=-.86||p.y<-28||shade<=.44||shade>=.97||inradius<.033)return false
  return !legs.length||legs.some(leg=>{
   leg.closestPointToPoint(p,true,toward).sub(p)
   return toward.lengthSq()<distance*distance&&toward.dot(n)>.4*toward.length()
  })
 }
 const ledges=select(patches,a=>sheltered(a,3),.04)
 if(ledges.length<patches)ledges.push(...select(patches-ledges.length,a=>sheltered(a,5),.04))
 for(const anchor of ledges){
  const count=patches===3?7+Math.floor(rand()*3):11+Math.floor(rand()*4)
  emit(anchor,colony(count,rand))
 }
}

export {colony as tunicatePatch}
