import {concrete,glass} from '../../../../village/finishes.js'

const masonry={layer:concrete,color:0x918979}
const trim=0xbfb5a3,roof=0x588279,lead=0x45504c,pane=glass(0x263339)

function arch(f,r,h,fill=pane){
 function layer(w,y,z,color){
  f.quad([-w,y,z],[w,y,z],[w,h,z],[-w,h,z],color)
  for(const s of [-1,1]){
   const a=[-s*w,h,z],b=[-s*w*.7,h+w*.68,z],c=[0,h+w*1.28,z],d=[0,h,z]
   if(s>0)f.quad(d,c,b,a,color)
   else f.quad(a,b,c,d,color)
  }
 }
 layer(r+.19,-.18,.055,trim)
 layer(r,0,.1,fill)
 f.near(320).box(0,h*.5+r*.48,.14,.13,h+r*.96,.1,trim)
}

// The end parapets rise in steps above the copper roof.
function gable(f,entry){
 const detail=f.near(700)
 for(let i=-5;i<=5;i++){
  const width=16/11,x=i*width,h=2+1.88*(5-Math.abs(i))
  f.box(x,14+h/2,-.43,width,h,.86,masonry)
  detail.box(x,14+h,-.43,width+.1,.16,1,lead)
 }
 arch(detail.local(0,9,0),2.12,4.55)
 for(const s of [-1,1]){
  detail.box(s*1.06,11.55,.15,.15,5.1,.13,trim)
  detail.box(s*5.7,6.7,.06,.64,1.6,.16,0x30312b)
 }
 const point=(j,r)=>[r*Math.cos(j*Math.PI/6),19+r*Math.sin(j*Math.PI/6),.12]
 for(let i=0;i<12;i++){
  detail.tri([0,19,.12],point(i,.89),point(i+1,.89),pane)
  detail.quad(point(i,.89),point(i,1.1),point(i+1,1.1),point(i+1,.89),trim)
 }
 if(entry){
  arch(detail.local(0,1.2,0),1.27,2.85,0x443427)
  for(let i=0;i<6;i++)detail.box(0,.1*i,1.96-.33*i,4,.2*(i+1),.36,trim)
 }
}

export function build({g,height}){
 const x=828,z=45602
 const hall=g.near(1500).local(x,height(x,z),z,.68)
 hall.box(0,4,0,16,20,37,masonry)
 for(const s of [-1,1]){
  const side=hall.local(0,0,0,s===1?0:Math.PI)
  gable(side.local(0,0,18.5),s===1)
  side.quad([0,24,-17.8],[0,24,17.8],[8,14,17.8],[8,14,-17.8],roof)
  side.box(8,14,0,.34,.28,35.5,lead)
  const wall=side.local(8,0,0,Math.PI/2).near(700)
  for(let i=-3;i<=3;i++){
   const u=i*4.94
   arch(wall.local(u,8.35,0),1.04,3.07)
   wall.box(u,5.35,.05,.72,1.39,.15,0x343634)
   wall.box(u,2.13,.05,.39,1.09,.15,0x282924)
  }
  wall.box(0,8,.1,37,.22,.29,trim)
  for(let i=-16;i<=16;i++)
   side.near(320).rod([0,24.04,i*1.06],[8,14.04,i*1.06],.034,lead,4)
 }
}
