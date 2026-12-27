import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {cos,sin,min,max,ceil}=Math
const {lerp,smoothstep}=T.MathUtils
const yaw=Math.atan2(-.28,.96)
const world=(u,v)=>({x:336.7+.96*u-.28*v,z:152.8+.28*u+.96*v})

// Local metres along the cable, distance from it, crest above sea level.
// The faces follow the existing peninsulas. The ends tuck back into them.
const east=[
 [-10.8,13.1,.55],[-7.5,12.1,2.53],[-4.7,11.9,3.16],[-1.1,12.3,4.22],
 [2,12.9,4.12],[5.6,13.05,4.6],[9.8,14.55,4.34],[12.8,15.1,4.15],
 [15.3,15.1,3.51],[17.8,15.5,2.4],[19.1,16.6,1.25],[19.6,22.4,.23]
]
const west=[
 [-6.8,15.5,.51],[-4.1,13.8,1.28],[-2.3,12.65,2.66],[.2,12.1,3.56],
 [4.6,12.9,3.37],[6.1,13.3,2.91],[9.5,13.9,1.97],[12.2,14.1,1.03],
 [14.3,14.8,.73],[15.8,16.2,.45],[16,22.6,.12]
]
const gneiss=new T.Color(0x949390),ochre=new T.Color(0xab9072)
const wrack=new T.Color(0x544936),moss=new T.Color(0x72713a)
const quartz=new T.Color(0xc2bba7)

export function ferrycut(ctx,field){
 const rand=random(140154),jitter=()=>rand()-.5
 const p=[],rgb=[],dry=[],wet=[],color=new T.Color()
 const ground=(u,v)=>{
  const {x,z}=world(u,v)
  return field.height(x,z)
 }
 function point(u,y,v,tint,shade){
  const {x,z}=world(u,v),id=p.length/3
  p.push(x,y,z)
  rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
  return id
 }
 function quad(indices,a,b,c,d){
  indices.push(a,b,c,a,c,d)
 }

 function bank(side,stations){
  let prev
  function section(v,r,h,crack){
   const row=[],size=min(1,h*.52),variation=jitter()
   // Joint planes lean through the beds and run up over the shoulder.
   const skew=y=>v+size*(.13*y+.24*sin(.73*v+.52*y)+.05*sin(v*2.1-y))
   const offset= .22*sin(2.53*v)+.16*sin(4.7*v)+.16*variation
   const face=r+size*offset
   const crown=h+size*(.1*sin(3*v)+.09*variation-.39*crack)
   const taper=smoothstep(v,side>0?11:4,side>0?19:14)
   const dip=.14+.105*cos(.8*v)+1.45*taper
   const tint=.89+.17*sin(2.7*v)+.26*variation
   function bed(y,step,shade,seam=0,lichen=0){
    const split=crack*(.8+.19*sin(2*v+y*1.2))
    const u=side*(face+step+size*split),z=skew(y)
    const stripe=.5+.29*sin(.9*v-.4*y)+.2*cos(3*v+y)
    const salt=smoothstep(y+.09*sin(v*6.8),.06,.87)
    color.lerpColors(gneiss,ochre,.66*stripe)
     .lerp(quartz,seam).lerp(wrack,.91*(1-salt)).lerp(moss,lichen*salt)
    const ao=.53+.47*smoothstep(y-ground(u,z),-.05,.68)
    row.push(point(u,y,z,color,shade*tint*ao*(1-1.05*split)*(.96+.3*jitter())))
   }
   // The exact waterline row is shared by the two rendering passes.
   const bottom=min(-1.15,ground(side*face,v)-1.4)
   bed(bottom,-.18,.51)
   bed(-.38,-.1,.76)
   bed(0,0,.82)
   const facet=(t,inset,shade,seam=0)=>{
    const y=t*crown
    bed(y,y*dip+size*(inset+.11*sin(3*v+y*2)+.11*jitter()),shade,seam)
   }
   facet(.1,-.09,.94)
   // Eroded horizontal seams widen and pinch out along the face.
   const lower=.31+.11*cos(.55*v)+.025*sin(2.3*v),upper=.66+.1*sin(.9*v)+.04*cos(3.1*v)
   const notch=.5+.5*sin(.78*v)
   facet(lower-.058,-.07,1.13)
   facet(lower,.02+.23*notch,.86-.54*notch)
   facet(lower+.027,-.06,1,.57*notch)
   facet(lower+.085,-.05,1.04)
   facet(upper-.068,-.1,1)
   facet(upper,.18-.13*notch,.44+.47*notch)
   facet(upper+.043,-.06,1.02,.35*(1-notch))
   facet(.87,-.1,1.06)
   facet(.965,.045,1.13)
   facet(1,.26,1.14)
   const lip=crown*dip+.26*size
   for(const span of [.31,.81,1.58,2.6,3.9,5.6]){
    const back=lip+span
    const y=ground(side*(face+back),skew(crown))
    const growth=smoothstep(.55*sin(v*1.24+span)+.47*cos(2.8*v-span*.37)+
      (side<0?.4:-.2)+.5*crack,.17,.82)
    const cap=crown+size*(.12*span+.17*sin(v+span*.8)+.16*jitter())
    bed(lerp(cap,max(.04,y-.52),smoothstep(span,1,5.6)),back,1.06,0,.93*growth)
   }
   if(prev)for(let j=1;j<row.length;j++){
    const indices=j<=2?wet:dry
    if(side>0)quad(indices,prev[j-1],row[j-1],row[j],prev[j])
    else quad(indices,prev[j-1],prev[j],row[j],row[j-1])
   }
   prev=row
  }

  // Each group of columns flanks a narrow, deep transverse fissure.
  section(...stations[0],0)
  for(let i=1;i<stations.length;i++){
   const [a,r,h]=stations[i-1],[b,s,k]=stations[i]
   const at=(v,crack=0)=>{
    const t=(v-a)/(b-a)
    section(v,lerp(r,s,t),lerp(h,k,t),crack)
   }
   const n=ceil((b-a)/1.85)
   for(let j=0;j<n;j++){
    const start=lerp(a,b,j/n),end=lerp(a,b,(j+1)/n)
    const split=.34+.32*rand(),depth=.24+.68*rand()
    for(const t of [split*.43,split-.09,split,split+.05,split+.24,1]){
     at(lerp(start,end,t),t===split?depth:0)
    }
   }
  }
 }
 bank(1,east)
 bank(-1,west)

 // Rasterise the crown onto the collision grid. Using its actual triangles
 // keeps the walkable surface low where a headland slopes into the sea.
 const span=.63,columns=new Map()
 const gridX=i=>((p[3*i]-336.7)*.96+(p[3*i+2]-152.8)*.28)/span
 const gridZ=i=>((p[3*i+2]-152.8)*.96-(p[3*i]-336.7)*.28)/span
 for(let i=0;i<dry.length;i+=3){
  const a=dry[i],b=dry[i+1],c=dry[i+2]
  const x=gridX(a),z=gridZ(a),u=gridX(b)-x,v=gridZ(b)-z,s=gridX(c)-x,t=gridZ(c)-z
  const det=u*t-v*s
  if(det>=-1e-8)continue
  for(let m=ceil(x+min(0,u,s));m<=x+max(0,u,s);m++){
   for(let n=ceil(z+min(0,v,t));n<=z+max(0,v,t);n++){
    const f=((m-x)*t-(n-z)*s)/det,h=((n-z)*u-(m-x)*v)/det
    if(f<0||h<0||f+h>1)continue
    const top=(1-f-h)*p[3*a+1]+f*p[3*b+1]+h*p[3*c+1]
    const key=m+128*n
    if((columns.get(key)?.top??-Infinity)>=top)continue
    const y=ground(m*span,n*span)
    // A small overlap covers narrow ribs between neighbouring samples.
    if(top>y+.09)columns.set(key,{...world(m*span,n*span),yaw,w:span+.2,d:span+.08,bottom:min(-1.16,y-1.5),top})
   }
  }
 }
 ctx.blocks.push(...columns.values())

 // Angular laid stone and the loose chips below it use the same broken
 // corners. Flatter, thicker shoulders give the fitted courses their weight.
 function stone(u,v,base,w,d,h,angle,laid){
  const c=cos(angle),s=sin(angle),outline=[]
  const shade=.72+rand()*.52
  const tilt=laid?.07:.33
  color.lerpColors(gneiss,ochre,.65*rand()).lerp(wrack,.57*(1-smoothstep(base,0,.79)))
  for(let i=0;i<8;i++){
   const a=Math.PI*(i+.5+.4*jitter())/4
   const r=.51*(1+tilt*jitter())/max(Math.abs(cos(a)),Math.abs(sin(a)))
   outline.push([cos(a)*r,sin(a)*r,tilt*jitter()])
  }
  const first=p.length/3
  for(const [t,r,light] of [[0,.85,.39],[.23,1,.68],[.81,.99,1],[1,laid?.86:.69,1.12]]){
   for(const [x,z,dy] of outline){
    const X=x*w*r,Z=z*d*r
    const id=point(u+X*c+Z*s,base+(t+dy)*h,v-X*s+Z*c,color,shade*light)
    const next=(id-first)%8===7?id-7:id+1
    if(t>0)quad(dry,id-8,id,next,next-8)
   }
  }
  const cap=point(u,base+h,v,color,shade*1.12)
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   dry.push(first+24+i,cap,first+24+j)
   if(i>0&&i<7)dry.push(first,first+i,first+j)
  }
 }
 for(let row=0;row<3;row++){
  for(let u=15.1;u<23;){
   const w=.97+.98*rand(),v=-5.42-.09*row+.12*jitter()
   const base=row===0?.56:1.86+(row-1)*.4,h=row===0?1.42:.51
   stone(-u-w/2,v,base,w+.04,.94,h,.11*jitter(),true)
   if(row===2)ctx.blocks.push({...world(-u-w/2,v),w,d:1.12,yaw,bottom:.56,top:base+h})
   u+=w
  }
 }
 for(let i=0;i<78;i++){
  const u=-9.02-5.65*rand(),v=-8.9+5.6*rand(),y=ground(u,v)
  if(y<.1)continue
  const w=.26+.99*rand(),d=w*(.49+.38*rand()),h=w*(.28+.23*rand())
  stone(u,v,max(.1,y-.52*h),w,d,h,rand()*Math.PI,false)
 }

 // Share normals only between facets with similar slopes. This preserves
 // hard lips on the rock and allows smooth patches on the worn shoulders.
 const normals=[],links=[],face=new T.Vector3(),edge=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const indices of [dry,wet])for(let i=0;i<indices.length;i+=3){
  a.fromArray(p,indices[i]*3)
  b.fromArray(p,indices[i+1]*3)
  c.fromArray(p,indices[i+2]*3)
  face.crossVectors(edge.subVectors(b,a),c.sub(a)).normalize()
  for(let j=i;j<i+3;j++){
   const id=indices[j],group=links[id]??=[]
   let k=group.find(index=>normals[index].dot(face)>.78)
   if(k===undefined){
    k=id
    if(group.length){
     k=p.length/3
     p.push(...p.slice(id*3,id*3+3))
     rgb.push(...rgb.slice(id*3,id*3+3))
    }
    group.push(k)
    normals[k]=face.clone()
   }
   indices[j]=k
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex([...dry,...wet])
 g.computeVertexNormals()
 const air=new T.Mesh(g,field.stone)
 air.name='Duesund · ferry cut'
 air.castShadow=air.receiveShadow=true
 ctx.coast.add(air)
 const submerged=new T.BufferGeometry()
 for(const key of ['position','normal','color'])submerged.setAttribute(key,g.attributes[key])
 submerged.setIndex(wet)
 const sea=new T.Mesh(submerged,ctx.water.material(0))
 sea.name='Duesund · ferry cut below tide'
 sea.userData.submergedOnly=true
 ctx.subsea.add(sea)
}
