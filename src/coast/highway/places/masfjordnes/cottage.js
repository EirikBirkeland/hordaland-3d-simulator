import {wood,tiles,concrete,glass} from '../../../village/finishes.js'
import {parcel} from './town.js'

const sides=[-1,1],white=0xf4f1e7,iron=0x43494a
const stone=color=>({layer:concrete,color})
const ground=(b,height,u,v)=>height(b.x+u*b.c+v*b.s,b.z-u*b.s+v*b.c)

function panel(g,x,y,w,h,z,color,tones){
 const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
 g.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],color,tones)
}

// In a wall frame with outward +Z. A single dark pane survives at distance.
export function sash(g,x,y,w,h,trim=white){
 const m=g.near(300),f=g.near(90)
 panel(g,x,y,w,h,.055,glass(0x354955),[.57,.62,1.24,1.15])
 // Leave the area behind the pane clear. At long range, a solid white
 // backing and glass can be quantised to the same depth.
 panel(m,x,y,.05,h,.085,trim)
 panel(m,x,y+h*.14,w,.046,.086,trim)
 for(const s of sides){
  const u=x+s*(w/2+.1)
  panel(m,u-s*.05,y,.1,h,.088,trim)
  panel(m,x,y+s*(h/2+.05),w+.2,.1,.088,trim)
  f.quad([u,y-h/2-.1,0],[u,y-h/2-.1,.088],[u,y+h/2+.1,.088],[u,y+h/2+.1,0],trim)
  const v=u-s*.1
  f.quad([v,y-h/2,.055],[v,y-h/2,.088],[v,y+h/2,.088],[v,y+h/2,.055],trim)
 }
 panel(f,x,y-h*.18,w,.027,.081,trim)
 const a=x-w/2-.15,b=x+w/2+.15,c=y-h/2-.026
 f.quad([a,c,0],[a,c-.02,.15],[b,c-.02,.15],[b,c,0],trim)
 panel(f,x,c-.049,w+.3,.058,.15,trim)
}

function entry(g,x,trim){
 const b=g.local(x,0,0),m=b.near(300),f=b.near(90)
 panel(b,0,1.045,1,2.09,.061,0x455954)
 m.box(0,-.068,.125,1.34,.136,.29,stone(0x85847c))
 m.box(0,2.15,.061,1.36,.134,.139,trim)
 for(const s of sides){
  m.box(.554*s,1.05,.045,.114,2.1,.11,trim)
  panel(f,.192*s,.61,.31,.84,.077,0x354942)
 }
 panel(m,0,1.63,.744,.63,.074,glass(0x334853))
 panel(f,0,1.63,.036,.64,.09,trim)
 panel(f,0,1.63,.75,.038,.093,trim)
 f.box(.399,.973,.089,.071,.206,.04,0xb69967)
 f.box(.351,1,.119,.155,.032,.04,0xe2c386)
}

function facade(b,height,r,eave,rise,wall,trim){
 const m=b.near(300),f=b.near(90),paint=b.finish(wood,[0,3.84,0],[4,0,0])(wall)
 panel(b,0,eave/2,2*r,eave,0,paint,[.78,.78,.91,.91])
 if(rise)b.tri([-r,eave,0],[r,eave,0],[0,eave+rise,0],paint,[.91,.91,.69])
 for(const s of sides)panel(m,s*(r-.069),eave/2,.138,eave,.018,trim)
 // Overshoot the sampled grade to keep the skirt tucked into the slope.
 const n=Math.ceil(r/2),drop=x=>Math.min(-.1,ground(b,height,x,0)-b.y)-.47
 let y=drop(-r)
 for(let i=0;i<n;i++){
  const a=-r+2*r*i/n,c=-r+2*r*(i+1)/n,h=drop(c)
  b.quad([a,y,0],[c,h,0],[c,0,0],[a,0,0],stone(0x93918a),[.47,.47,1,1])
  // Stagger joints below the sill, omitting buried courses.
  const blocks=Math.max(1,Math.round(c-a))
  for(let j=0;j<blocks;j++){
   const u=a+j*(c-a)/blocks,v=u+(c-a)/blocks
   const key=i*blocks+j
   const gap=.013+.006*Math.sin(key*3.7)
   panel(f,(u+v)/2,-.17,v-u-gap,.31,.019,stone(key%3?0x7d7b76:0x85827a),[.57,.61,1,.94])
   if(Math.min(y,h)<-.8){
    const left=Math.max(-r,u-.41),right=j===blocks-1&&i===n-1?r:v-.41
    panel(f,(left+right)/2,-.505,right-left-gap,.327,.014,stone(key%3?0x817e77:0x73736d))
   }
  }
  y=h
 }
 panel(m,0,.046,2*r,.092,.029,trim)
}

// Work in outward-facing frames so both slopes share their tile orientation.
function slope(b,r,t,eave,pitch,roof,trim){
 const m=b.near(300),f=b.near(90),peak=eave+t*pitch
 const span=r+.34,run=t+.34,edge=peak-run*pitch
 const p=(x,z,h=0)=>[x,peak-z*pitch+h,z]
 const clay=b.finish(tiles,[4.38,0,0],[0,0,4.03/Math.hypot(1,pitch)])(roof)
 b.quad(p(-span,0,.18),p(-span,run,.18),p(span,run,.18),p(span,0,.18),clay,[1,.82,.86,1])
 b.quad(p(-span,0),p(span,0),p(span,run),p(-span,run),0xaca99f)
 panel(b,0,edge+.09,span*2,.18,run,trim)
 for(const s of sides){
  const x=s*span
  b.quad(p(x,0,-.035),p(x,run,-.035),p(x,run,.2),p(x,0,.2),trim)
  m.quad(p(x,0,.2),p(x,run,.2),p(x-s*.094,run,.2),p(x-s*.094,0,.2),iron)
 }
 m.box(0,edge+.068,run+.052,span*2,.097,.11,iron)
 const x=r-.19,a=[x,edge,run+.05],c=[x,edge-.25,t+.081]
 f.rod(a,c,.049,iron,5)
 f.rod(c,[x,-.036,t+.081],.046,iron,5)
}

// The returned frame stays in parcel coordinates even for a rear entrance.
export function cottage(g,height,id,options={}){
 const {x,z,yaw,w,d,levels=1,wall=0xe0dcd0,roof=0x57595a,trim=white,pitch=.68,
  eave=levels*2.7+.2,flue=true,front=1,door=0,bays=3,windows=true,gables=sides,
  floor}={...parcel(id),...options}
 const base=g.local(x,0,z,yaw),r=w/2,t=d/2,rise=t*pitch,peak=eave+rise
 const y=floor??Math.max(...sides.flatMap(s=>sides.map(v=>ground(base,height,s*r,v*t))))+.13
 const b=base.local(0,y-base.y,0),m=b.near(300)
 for(const s of sides){
  const side=b.local(0,0,0,s>0?0:Math.PI)
  const face=side.local(0,0,t),end=b.local(s*r,0,0,s*Math.PI/2)
  slope(side,r,t,eave,pitch,roof,trim)
  facade(face,height,r,eave,0,wall,trim)
  facade(end,height,t,eave,rise,wall,trim)
  const entrance=front===s&&door!=null
  if(entrance)entry(face,s*door,trim)
  if(!windows)continue
  const rows=eave/levels,sw=Math.min(1.35,w/bays-.51),sh=Math.min(1.38,rows*.49)
  for(let j=0;j<levels;j++){
   const h=(j+.5)*rows
   for(let i=0;i<bays;i++){
    const u=w*((i+.5)/bays-.5)
    if(!j&&entrance&&Math.abs(u-s*door)<sw/2+.82)continue
    if(sw>.35)sash(face,u,h,sw,sh,trim)
   }
   if(gables.includes(s)){
    if(d>=4.4)for(const v of sides)sash(end,v*t*.5,h,1.13,sh,trim)
    else sash(end,0,h,1.05,sh,trim)
   }
  }
  if(gables.includes(s)&&rise>1.34)sash(end,0,eave+.32*rise,.87,Math.min(1.09,rise*.51),trim)
 }
 m.box(0,peak+.18,0,w+.72,.12,.23,roof)
 if(flue){
  const stack=b.local(-.19*w,peak,-.49)
  stack.box(0,.38-pitch*.45,0,.52,1.24+pitch*.9,.49,stone(0x736861))
  stack.near(300).box(0,1,0,.64,.085,.61,iron)
  stack.near(300).box(0,.21-.49*pitch,0,.77,.05,.72*Math.hypot(1,pitch),iron,0,-Math.atan(pitch))
  stack.near(90).box(0,1.05,0,.36,.027,.31,0x202729)
 }
 return b
}
