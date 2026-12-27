import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,abs}=Math
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(t,0,1))

// Two curved skins share a footprint. Keep the chalky cross section of
// the shell separate so a fracture catches the light along its edge.
function shell(){
 const samples=[],index=[],pos=[],rgb=[],ids=new Map(),edges=new Map()
 function point(x,y,z,thickness,upper,lower,edge){
  return samples.push({x,y,z,thickness,upper,lower,edge})-1
 }
 function vertex(i,side,rim=false,fold=0){
  const key=i+128*(side+2*(rim?1:0)+4*fold)
  if(ids.has(key))return ids.get(key)
  const {x,y,z,thickness,upper,lower,edge}=samples[i]
  const id=pos.length/3
  pos.push(x,y-side*thickness,z)
  rgb.push(...(rim?edge:side?lower:upper).toArray())
  ids.set(key,id)
  return id
 }
 function face(a,b,c,fold=0){
  index.push(vertex(a,0,false,fold),vertex(b,0,false,fold),vertex(c,0,false,fold),
   vertex(c,1),vertex(b,1),vertex(a,1))
  for(const [i,j] of [[a,b],[b,c],[c,a]]){
   if(!edges.delete(j*128+i))edges.set(i*128+j,[i,j])
  }
 }
 function finish(){
  const next=new Map(edges.values())
  for(const [i,j] of edges.values()){
   // Crease the rim at corners, avoiding averaged normals across a chip.
   const p=samples[i],q=samples[j],r=samples[next.get(j)]
   const dx=q.x-p.x,dz=q.z-p.z,ex=r.x-q.x,ez=r.z-q.z
   const cut=dx*ex+dz*ez<.35*Math.hypot(dx,dz)*Math.hypot(ex,ez)?1:0
   const a=vertex(i,0,true),b=vertex(i,1,true),c=vertex(j,0,true,cut),d=vertex(j,1,true,cut)
   index.push(a,b,c,c,b,d)
  }
  let diameter=0
  for(const a of samples)for(const b of samples){
   diameter=Math.max(diameter,Math.hypot(a.x-b.x,a.z-b.z))
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeBoundingBox()
  const center=g.boundingBox.getCenter(new T.Vector3())
  g.translate(-center.x,-g.boundingBox.min.y,-center.z)
  g.scale(1/diameter,1/diameter,1/diameter)
  g.computeVertexNormals()
  return g
 }
 return {point,face,finish}
}

// Radial cuts through a fluted valve. Inner and outer cut lines give
// each fragment a different silhouette, with an intact lip on one side.
function fan(rand,style,inside,outside,angle,offset){
 const {point,face,finish}=shell(),n=inside.length-1
 const whole=style===0,pearl=style===5,cup=style===1||pearl
 const rows=[],tint=rand(),chalk=0xebe3ca
 for(const t of whole?[.33,.71,1]:[0,.36,.78,1]){
  const row=[]
  for(let j=0;j<=n;j++){
   const u=2*j/n-1,a=angle*u+offset
   const peak=j%2,beam=.5+.5*sin(j*2.53+tint*3)
   const r=inside[j]*(1-t)+outside[j]*t+(pearl ? .005 : .015)*(rand()-.5)+(pearl?0:.023*peak*t)
   const flute=pearl?0:peak*(.017+.028*r)
   const arch=(1-r*r)*(.174+.106*sin(PI*r))*Math.sqrt(1-.93*(a/1.18)**2)
   const y=(cup?-1:1)*(arch+flute)+.011*sin(4*a+2*r)+.005*(rand()-.5)
   const growth=t===.71 ? .43 : t===.78 ? .22 : 0
   const ochre=mix(style===4?0x714735:0xb76246,0xe8c99b,beam*.66+growth)
   const lining=mix(0xb4b8bd,chalk,.28+.64*t+.1*peak)
   if(pearl)lining.lerp(mix(0xa2bac6,0xd3b8c5,.5+.5*sin(a*8)),.5)
   if(pearl&&t===1)lining.lerp(new T.Color(0x463d56),.76)
   if(!whole&&t===0)ochre.lerp(new T.Color(chalk),.43)
   const top=cup?lining:ochre,back=cup?ochre:lining
   const crest=cup?1-peak:peak
   top.multiplyScalar((pearl ? .92 : .71+.24*crest)+.09*rand())
   row.push(point(sin(a)*r,y,cos(a)*r,.014+.024*(1-r)+.005*rand(),
    top,back.multiplyScalar(.78),mix(0xab906d,chalk,.45+.48*rand())))
  }
  rows.push(row)
 }
 for(let i=1;i<rows.length;i++){
  const prev=rows[i-1],row=rows[i]
  for(let j=0;j<n;j++){
   // Split shading at the bottoms of the furrows, smooth over the crowns.
   const fold=pearl?0:1+(j>>1)
   face(prev[j],row[j],prev[j+1],fold)
   face(prev[j+1],row[j],row[j+1],fold)
  }
 }
 if(whole){
  // The two unequal hinge ears project beyond the first curved row.
  const hinge=[[-.34,.02,.014],[-.124,.096,.022],[0,.169,-.045],[.106,.103,.016],[.28,.03,.024]]
   .map(([x,y,z])=>point(x,y,z,.026,mix(0x8e5140,chalk,rand()*.46),
    new T.Color(0xcaafa0),new T.Color(0xe0c8a8)))
  const row=rows[0],join=[0,3,10,14]
  let k=0
  for(let j=0;j<=n;j++){
   if(j===join[k]){
    face(hinge[k],row[j],hinge[k+1])
    k++
   }
   if(j<n)face(hinge[k],row[j],row[j+1],1+(j>>1))
  }
 }
 return finish()
}

// Growth bands expand from an off-centre umbo. The blue valve has
// a straighter ventral edge and a flared, rounded posterior end.
function valve(rand,style){
 const {point,face,finish}=shell(),clam=style===6,cup=style===2
 const n=12,phase=rand()*PI*2
 const outline=Array.from({length:n},(_,i)=>{
  const a=2*PI*(i+.14*(rand()-.5))/n,c=cos(a),s=sin(a)
  const x=clam ? .46*s*(1+.12*c) : .232*s*(1+.39*c)+.067*c-.053*s*s
  return [x,.5*c+(clam ? .06 : .037)*s,rand()]
 })
 let prev
 for(const r of [0,.37,.73,.906,1]){
  const row=[]
  for(let j=0;j<(r?n:1);j++){
   const [ex,ez,wear]=outline[j],t=2*PI*j/n
   const x=(1-r)*(clam?-.08:-.053)+ex*r,z=(1-r)*(clam?-.252:-.29)+ez*r
   const h=(clam ? .26 : .156)*(1-r**1.65)**.77
   const bow=.017*cos(t+.4)*r+.018*sin(2*t)*r*r
   const y=(cup?-h:h)+bow+.006*(rand()-.5)+(r===.73 ? .006 : 0)
   const wave=.5+.5*cos(phase+t*2+3*r)
   const lip=r===1,band=r===.906
   const pearl=mix(0xa5b6c3,0xe1dccc,wave*.76+.16*wear)
   pearl.lerp(new T.Color(0xc0a8ba),.32*(1-wave))
   if(!clam&&band)pearl.lerp(new T.Color(0x797696),.54)
   if(!clam&&lip)pearl.lerp(new T.Color(0x302f41),.95-.15*wear)
   if(!r)pearl.lerp(new T.Color(0x8e8166),.66)
   const skin=clam?mix(0x946347,0xebd9ac,.43*wear+(band ? .03 : .39)):
    mix(0x232431,0x5d6982,.42*wave+(r===.73 ? .4 : .07))
   if(!clam&&band)skin.lerp(new T.Color(0x856345),.54*wear)
   if(!r||(!clam&&j===6))skin.lerp(new T.Color(0xc2ad8c),.62)
   const top=cup?pearl:skin,back=cup?skin:pearl
   row.push(point(x,y,z,.011+.021*(1-r)+.006*wear,
    top.multiplyScalar(.86+.15*rand()),back.multiplyScalar(.73),
    mix(clam?0xb38d67:0x423d48,0xdacfb7,clam ? .73 : .25*wear)))
  }
  if(prev)for(let j=0;j<n;j++){
   const k=(j+1)%n
   if(prev.length===1)face(prev[0],row[j],row[k])
   else{
    face(prev[j],row[j],row[k])
    face(prev[j],row[k],prev[k])
   }
  }
  prev=row
 }
 return finish()
}

export function shells(rand){
 const forms=[
  fan(rand,0,Array(15).fill(0),[.83,.89,.94,.966,.95,.99,.98,.99,.96,.98,.93,.95,.92,.88,.81],1.18,0),
  fan(rand,1,[.54,.4,.36,.295,.37,.3,.19,.25,.31,.46,.53],
   [.67,.78,.84,.93,.92,.965,.95,.98,.94,.84,.73],.72,-.19),
  valve(rand,2),valve(rand,3),
  fan(rand,4,[.32,.34,.47,.4,.52,.61,.58,.71,.77],
   [.85,.84,.94,.96,.96,.93,.90,.96,.89],.41,.51),
  fan(rand,5,[.83,.76,.8,.67,.62,.72,.56,.73,.78,.74,.85],
   [.9,.95,.97,.99,.98,.99,1,1,.96,.945,.92],.89,.09),
  valve(rand,6)
 ]
 const names=['Scallop fan','Broken fan','Nacre valve','Mussel valve','Cockle chip','Pearl shard','Clam valve']
 forms.forEach((g,i)=>g.name=names[i])
 return forms
}
