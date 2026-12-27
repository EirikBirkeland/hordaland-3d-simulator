import * as T from '../../../vendor/three/three.module.js'
import {deck,random} from './common.js'

const iron=0x584d40,rust=0x855539,edge=0x987455,shade=0x383833
const wood=[0x867561,0x7b705d,0x756552,0x96856a,0x726a57]
const crown=z=>.303+.028*(1-(z/1.14)**2)
const beam=[[-.06,0,edge],[.06,0,rust],[.06,-.021,iron],[.012,-.021,iron],
 [.012,-.121,shade],[.045,-.121,rust],[.045,-.14,shade],[-.045,-.14,shade],
 [-.045,-.121,rust],[-.012,-.121,shade],[-.012,-.021,iron],[-.06,-.021,iron],[-.06,0,edge]]
const strap=[[-.038,0,iron],[-.038,.019,rust],[.038,.019,edge],[.038,0,iron],[-.038,0,iron]]

// Interpreted remains of the two cargo covers. Keep the original deck
// continuous beneath the ironwork, with dark silt closing the gaps.
export function hatches(w){
 const rand=random(1924),grain=random(1952),position=[],color=[],index=[],c=new T.Color()
 function vertex(p,tint,light=1){
  c.setHex(tint).multiplyScalar(light)
  color.push(c.r,c.g,c.b)
  return position.push(...p)/3-1
 }
 function strip(a,b){
  for(let j=1;j<a.length;j++)index.push(a[j-1],a[j],b[j-1],a[j],b[j],b[j-1])
 }
 // Edge faces get their own normals. Shared normals here make the
 // narrow flat boards look round under a grazing torch beam.
 function edgeFace(a,b){
  function copy(i){
   color.push(color[3*i],color[3*i+1],color[3*i+2])
   return position.push(position[3*i],position[3*i+1],position[3*i+2])/3-1
  }
  strip(a.map(copy),b.map(copy))
 }
 for(const station of [4.58,10.73]){
  const broken=station>8
  const at=(x,h,z)=>[station+x,deck(station+x)+h,z]
  // Clipped shoulders of the forward hatch leave room for the bitts.
  const nose=broken?1.2:.74
  const rim=[[-1.46,-nose],[-.76,-1.2],[0,-1.2],[.73,-1.2],[1.46,-1.2],
             [1.46,0],[1.46,1.2],[.73,1.2],[0,1.2],[-.76,1.2],[-1.46,nose],[-1.46,0]]
  const bed=vertex(at(0,.046,0),0x2e322c)
  let prev
  for(let i=0;i<=rim.length;i++){
   const [x,z]=rim[i%rim.length]
   // Upright plate with a rolled lip and an inner ledge for the planks.
   const section=[
    [0,-.022,shade],[0,.06,iron],[0,.293,rust],[-.018,.301,iron],
    [-.018,.337,edge],[.043,.337,edge],[.043,.301,iron],[.108,.301,rust],
    [.108,.267,iron],[.043,.267,shade],[.043,.034,0x20201d]
   ].map(([d,h,tint])=>vertex(at(x*(1-d/1.2),h,z*(1-d/1.2)),tint,.8+.25*rand()))
   if(prev){
    strip(prev,section)
    index.push(bed,section.at(-1),prev.at(-1))
   }
   prev=section
  }

  // The middle hatch beam has buckled down with the aft cover.
  for(const x of [-.94,0,.94]){
   let previous
   const bent=broken&&x===0,short=!broken&&x<0,end=short?1.019:1.15
   for(const z of bent?[-end,-.65,-.42,-.13,.38,.66,end]:[-end,-.54,0,.54,end]){
    const dip=bent?.162*Math.max(0,1-Math.abs(z-.38)/.78):0
    const h=crown(z)-dip
    const row=beam.map(([dx,dy,tint])=>vertex(at(x+dx,h+dy,z),tint))
    if(previous)strip(row,previous)
    previous=row
   }
  }

  // Strips of grain terminate at different lengths on each torn edge.
  // The outer ends still sit on the coaming, with a crease over the beam.
  function plank(z,side,end,drop){
   const tint=wood[Math.floor(rand()*wood.length)]
   let last
   const offsets=side?[-.088,-.063,-.044,-.026,-.006,.023,.057,.068,.088]:[-.088,-.044,-.006,.057,.088]
   const columns=offsets.map((dz,i)=>{
    const v=z+dz
    const start=-1.394+Math.max(0,Math.abs(v)-nose+.034)*1.52
    const r=i%2&&side?grain:rand
    const split=side?(i%2?-.069:.055)*grain():0
    const tip=end+(r()-.5)*.142+split*side
    return {v,start,tip,light:.72+.34*r()}
   })
   // A short bevel on the splintered ends leaves a pale band of exposed
   // grain. Keep each strip attached to its own side of the broken plank.
   const rows=side<0?[0,1,1.5,2]:side>0?[2,2.5,3,4]:[0,1,2,3,4]
   for(const row of rows){
    const top=[],bottom=[]
    for(const [i,{v,start,tip,light}] of columns.entries()){
     const torn=side!==0&&row===2
     const bevel=!Number.isInteger(row)
     const x=bevel?tip+side*.073:[start,Math.max(-.94,start+.045),torn?tip:0,.94,1.395][row]
     const dip=bevel?drop*(1-.073/(.94-tip*side)):torn?drop:0
     const h=crown(v)-.007-dip
     const r=(side&&i%2)||bevel?grain:rand
     const depth=torn?.009+.04*r():.067+.006*r()
     const ao=torn?.88:bevel?.72:row===0||row===4?.8:1
     top.push(vertex(at(x,h+depth,v),torn?0xa4845a:tint,light*ao))
     bottom.push(vertex(at(x,h,v),shade,.7))
    }
    if(last){
     strip(last.top,top)
     strip(bottom,last.bottom)
     edgeFace([last.bottom[0],last.top[0]],[bottom[0],top[0]])
     edgeFace([last.top.at(-1),last.bottom.at(-1)],[top.at(-1),bottom.at(-1)])
    }else edgeFace(bottom,top)
    last={top,bottom}
   }
   edgeFace(last.top,last.bottom)
  }
  for(let i=0;i<12;i++){
   const z=(i-5.5)*.188
   if(broken&&i>=3&&i<11){
    if(i!==6&&i!==8)plank(z,-1,-.17-rand()*.48,.06+rand()*.158)
    if(i!==5&&i!==7)plank(z,1,.16+rand()*.52,.054+rand()*.15)
   }else if(!broken&&i===3){
    plank(z,-1,.13,.016)
    plank(z,1,.58,.052)
   }else plank(z,0,0,0)
  }

  // Iron straps with a handful of lost fasteners. Their arched profile
  // follows the camber of the cover clear across the hatch.
  for(const x of [-.94,.94]){
   const pitch=!broken&&x<0 ? .173 : .193
   let previous
   for(let j=-7;j<=7;j++){
    const end=Math.abs(j)===7
    const z=Math.max(-6,Math.min(6,j))*pitch,h=crown(z)+.057
    const line=strap.map(([dx,dy,tint])=>{
     const p=end ? at(x+dx,.313,z+Math.sign(j)*(.01+dy)) : at(x+dx,h+dy,z)
     return vertex(p,tint,.72+.31*rand())
    })
    if(previous)strip(line,previous)
    previous=line
    if(!end&&j%2&&rand()>.16)w.tube(at(x,h+.016,z),at(x,h+.032,z),.019,edge,true,6,.015)
   }
   // Folded lifting rings lie almost flat against the boards. The
   // bearings are on the straps, following both sheer and camber.
   for(const s of [-1,1]){
    const z=s*4*pitch,h=crown(z)+.093,dir=Math.sign(x)
    w.tube(at(x,h,z-.033),at(x,h,z+.033),.024,iron,true,8)
    if(broken&&s<0&&x>0)continue
    const slope=(deck(station+x+.1)-deck(station+x-.1))/.2
    const lift=broken&&s>0&&x<0?.37:.024
    const ring=new T.TorusGeometry(.078,.012,5,14)
    ring.rotateX(Math.PI/2).translate(-dir*.078,0,0)
    ring.rotateZ(Math.atan(slope)-dir*lift).rotateX(.043*z)
    w.add(ring.translate(...at(x,h,z)),x>0?iron:edge,true)
   }
  }

  for(const s of [-1,1]){
   for(let i=0;i<8;i++){
    const x=-.68+.28*i
    const face=i%2 ? 1.2 : 1.2425
    w.tube(at(x,.238,s*(face-.007)),at(x,.238,s*(face+.019)),.022,iron,true,6,.014)
    if(i%2===0){
     w.box(at(x,.143,s*1.219),[.053,.307,.047],rust,true)
     w.box(at(x,.027,s*1.258),[.088,.04,.138],iron,true)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(index)
 g.computeVertexNormals()
 w.add(g,null)
}
