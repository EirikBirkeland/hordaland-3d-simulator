import * as T from '../../../vendor/three/three.module.js'
import {roadGrain} from '../highway/asphalt.js'
import {course,deck} from './jump.js'

// Two separate steel viaducts. Sample the same circular vertical curves
// used for contact at 2 m intervals, including the two free edges.
export function ramps(height){
 const {lipX,z,start,catchStart,end,halfWidth:w}=course
 const root=new T.Group()
 root.name='Risnefjorden · jump course'
 root.position.set(lipX,0,z)
 const asphalt=0x42494f,white=0xf6f5e6,steel=0x7c8992,dark=0x24313c
 const paint=new T.Color(),xyz=[],rgb=[],idx=[]
 function face(a,b,c,d,color){
  const i=xyz.length/3
  paint.set(color)
  for(const p of [a,b,c,d]){
   xyz.push(...p);rgb.push(paint.r,paint.g,paint.b)
  }
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function p(s,l,h=0){return [-s,deck(s).y+h,-l]}
 function strip(s,t,a,b,c,h=0){
  face(p(s,a,h),p(s,b,h),p(t,b,h),p(t,a,h),c)
 }
 function beam(a,b,l,h,c){
  face(p(a,l,h),p(a,l,0),p(b,l,0),p(b,l,h),c)
 }
 // Square sections between two endpoints in a vertical plane.
 function bar(a,b,r,c){
  const u=new T.Vector3(...a),v=new T.Vector3(...b)
  const dir=v.clone().sub(u).normalize()
  const n=new T.Vector3(0,0,1).cross(dir).normalize().multiplyScalar(r)
  const t=n.clone().cross(dir)
  const corners=p=>[n,t,n.clone().negate(),t.clone().negate()].map((x,i,q)=>
   p.clone().add(x).add(q[(i+1)%4]).toArray())
  const x=corners(u),y=corners(v)
  for(let i=0;i<4;i++)face(x[i],x[(i+1)%4],y[(i+1)%4],y[i],c)
  face(...y,c)
 }
 function supports(s){
  for(const side of [-1,1]){
   const l=side*5.9
   const ground=height(lipX-s,z-l)-5
   const base=[-s,ground,-l],cap=p(s,l,-1.1)
   bar(base,cap,1.3,steel)
   bar(p(s,l,-19),p(s+15,l,-1),.58,dark)
   if(s-15>=start&&(s<=0||s-15>=catchStart))bar(p(s,l,-19),p(s-15,l,-1),.58,dark)
   if(side>0){
    for(let h=cap[1]-8;h>ground+14;h-=14){
     bar([-s,h,l],[-s,h-14,-l],.38,steel)
     bar([-s,h,-l],[-s,h-14,l],.38,steel)
    }
   }
  }
 }
 const signs=[]
 function marker(s,text,accent){
  for(const l of [w+.2,-w-.2]){
   bar(p(s,l,-.45),p(s,l,3.8),.09,steel)
   const points=[p(s,l-1.6,2.2),p(s,l+1.6,2.2),p(s,l+1.6,3.8),p(s,l-1.6,3.8)]
   signs.push({points,text,accent})
  }
 }
 function runway(a,b,landing){
  const accent=landing?0xff8d35:0x64f3cd
  for(let s=a;s<b;s+=2){
   const t=s+2
   strip(s,t,-w,w,asphalt)
   strip(s,t,-w,w,dark,-1.45)
   for(const side of [-1,1]){
    const edge=w*side
    beam(s,t,edge,-1.45,steel)
    beam(s,t,edge,.62,dark)
    face(p(s,edge,.62),p(s,edge+side*.24,.62),p(t,edge+side*.24,.62),p(t,edge,.62),steel)
    strip(s,t,edge,side*7.15,((s-a)%12<6)?white:accent,.017)
    strip(s,t,side*6.7,side*6.85,white,.018)
    if((s-a)%18<8)strip(s,t,side*2.4,side*2.56,white,.018)
    if(s>a&&(s-a)%20===0){
     bar(p(s,edge,.45),p(s,edge,1.45),.07,steel)
     bar(p(s,edge,1.19),p(s,edge,1.5),.09,accent)
    }
   }
  }
  for(const s of [a,b])face(p(s,-w),p(s,w),p(s,w,-1.45),p(s,-w,-1.45),accent)
  for(let s=a+3;s<b-30;s+=60)supports(s)
  for(const l of [-5.9,5.9])bar([3-b,height(lipX-b+3,z-l)-4,-l],p(b-3,l,-1.1),1.3,steel)
  // Open chevrons point uphill on the run-in and back toward the rider
  // in the braking zone. Leave the sight line down the centre clear.
  const dir=landing?-1:1
  for(let i=0;i<6;i++){
   const s=landing?a+60+14*i:b-8-14*i
   for(const side of [-1,1]){
    const u=side*2.8,v=side*6
    face(p(s,u,.022),p(s-4*dir,v,.022),p(s-6*dir,v,.022),p(s-2*dir,u,.022),accent)
   }
  }
  for(let i=0;i<32;i++)for(let j=0;j<3;j++)
   strip(b-2+j*.5,b-1.5+j*.5,i*.5-w,(i+1)*.5-w,(i+j)%2?white:dark,.038)
 }
 runway(course.back,0,false)
 runway(catchStart,end,true)
 for(const n of [2000,1500,1000,750,500,300,200,100,50])marker(-n,n,'#87f7d7')
 for(const n of [700,600,500,400,300,200,100,50])marker(end-n,n,'#ffb565')
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 // Filtered aggregate, traffic wear and weathering in deck space.
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.map=roadGrain()
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vDeck;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvDeck=position.xz;')
  shader.fragmentShader='varying vec2 vDeck;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 coarse = texture2D(map,vDeck*.0027).rgb-.5;
    vec3 fine = texture2D(map,vDeck*.33).rgb-.5;
    float u = abs(vDeck.y + coarse.x*.09);
    float darken = .16*(1.-smoothstep(.06,.48,u)) + .23*smoothstep(5.8,7.3,u);
    diffuseColor.rgb *= (1.0-darken+.23*coarse.b+.34*fine.r);
   `)
 }
 const span=new T.Mesh(g,mat)
 span.receiveShadow=true
 root.add(span)
 if(globalThis.document)root.add(countdown(signs))
 return root
}

// All paired metre boards share one atlas and one draw.
function countdown(signs){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=128*signs.length/2
 const c=canvas.getContext('2d'),xyz=[],uv=[],idx=[]
 c.font='italic bold 88px system-ui';c.textAlign='center'
 for(const [i,{points,text,accent}] of signs.entries()){
  const row=i>>1,y=128*row
  if(i%2===0){
   c.fillStyle='#142130';c.fillRect(0,y,256,128)
   c.fillStyle=accent;c.fillRect(3,y+5,250,9)
   c.fillStyle='#fcfefe';c.fillText(text,128,y+103,238)
  }
  const j=i*4
  for(const point of points)xyz.push(...point)
  const lo=1-(y+126)/canvas.height,hi=1-(y+2)/canvas.height
  uv.push(0,lo,1,lo,1,hi,0,hi)
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(g,new T.MeshBasicMaterial({map}))
}
