import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {cos,sin,PI}=Math
const greens=[0x6c7936,0x799043,0x859146,0x7a8544]
const straw=[0x9d964f,0x99894d,0xa99f58,0x848642]
const chips=[0x777875,0x747168,0x6b6764,0x807d76,0x57595a]

// Shallow fan of fragments where the steep western verge runs down
// into the low point of the E39. Each stone has its own buried skirt.
function fragment(g,radius,r){
 const tone=chips[Math.floor(r()*chips.length)]
 const stone={layer:concrete,color:tone}
 const top=[radius*.12,radius*(.47+.3*r()),radius*.1]
 const heel=[],rim=[]
 for(let i=0;i<6;i++){
  const a=i*PI/3+.36*r(),size=radius*(.78+.27*r())
  const x=size*cos(a),z=-size*sin(a)*.76
  heel.push([x,-radius*.64,z])
  rim.push([x*.78,radius*(.19+.24*r()),z*.88])
 }
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  g.quad(heel[i],heel[j],rim[j],rim[i],stone,[.32,.29,.86,.8])
  g.tri(rim[i],rim[j],top,stone,[.89,.96,1.15])
 }
}

// Slender stems and paired lateral spikelets. The flowers occur in
// patches on the higher part of the bank, above the darker rushes.
function stalk(g,h,a,flower,r){
 const x=.15*h*cos(a)+.03,z=.14*h*sin(a)
 const head=[x,h,z],w=.0028
 g.quad([-w,-.03,0],[w,-.03,0],[x+w,h,z],[x-w,h,z],0x7b843f,[.41,.51,1.23,1.16])
 g.quad([0,-.03,-w],[0,-.03,w],[x,h,z+w],[x,h,z-w],0x7b843f,[.4,.43,1.2,1.1])
 if(flower){
  const color=r()<.68?0xe4ba39:0xf0df99
  for(let i=0;i<5;i++){
   const b=a+i*2*PI/5
   const rim=t=>[x+.024*cos(t),h+.011+.007*sin(t),z+.024*sin(t)]
   g.tri(head,rim(b+.6),rim(b-.6),color,[.62,1.2,1])
  }
 }else{
  for(let i=0;i<5;i++){
   const t=1-i*.043,b=a+2.4*i
   const u=x*t,y=(h+.03)*t-.03,v=z*t
   g.tri([u-.004,y,v-.003],[u+.004,y,v+.003],
    [u+.022*cos(b),y+.048,v+.022*sin(b)],0xbdb06f,[.68,.91,1.09])
  }
 }
}

function grass(g,h,dry,flower,r){
 const leaf=dry?straw:greens,phase=r()*PI*2,fine=g.near(80)
 for(let i=0;i<12;i++){
  // Retain a few of the upright blades in the approach view.
  const f=i%3===1?g:fine
  const a=phase+i*2.4+.36*r(),x=cos(a),z=sin(a)
  const out=i%3===0,length=h*(.65+.41*r())
  const spread=length*(out ? .48 : .19)+.06
  const width=.009+.008*r()
  const edge=(d,y,w)=>[x*d-z*w+.12*y,y,z*d+x*w]
  const p=edge(.05,-.055,width),q=edge(.05,-.055,-width)
  const k=length*(out ? .49 : .64)
  const u=edge(spread*.58,k,-width*.64),v=edge(spread*.58,k,width*.64)
  const tip=edge(spread,length*(out ? .42 : 1),0)
  const color=leaf[Math.floor(r()*leaf.length)]
  f.quad(p,q,u,v,color,[.27,.36,.84,1.03])
  f.tri(v,u,tip,color,[1.03,.84,1.4])
 }
 if(flower||r()<.39)stalk(fine,h*(1.15+.21*r()),phase,flower,r)
}

export function build({g,x,z,height}){
 // The straight across the pin runs N15°E. Positive v is southbound,
 // d the distance uphill from the centreline, towards the meadow.
 const r=random(3796263318),yaw=-.2615,c=cos(yaw),s=sin(yaw)
 function place(d,v){
  const X=x-d*c+v*s,Z=z+d*s+v*c
  return g.local(X,height(X,Z),Z,yaw)
 }
 const channel=v=>5.93+.13*sin(.59*v)+.1*cos(1.07*v)
 for(let i=0;i<115;i++){
  const v=-33+(r()-r())*12
  const d=channel(v)+(r()-r())*.52
  const radius=.048+.145*r()**2
  fragment(place(d,v).near(radius>.12?180:80).local(0,0,0,r()*PI),radius,r)
 }
 // Leave windows of bare grass between clumps, and keep the short
 // roadside strip open where the terrain levels out at the north end.
 for(const [centre,span,d,count] of [
  [-52,6,6.9,26],[-43,7,5.3,24],[-34,10,6.65,57],[-28,7,5.18,28],
  [-18,6,6.9,29],[-4,12,6.45,51],[9,6,5.8,22],[17,7,7.12,32],
  [32,10,6.28,45],[47,14,6.9,63],[56,8,5.32,29],[68,6,6.7,23]
 ]){
  for(let i=0;i<count;i++){
   const v=centre+span*(r()-r()),u=d+.9*(r()-r())+.2*sin(v)
   const wet=v>-45&&v<-22
   if(u<4.88||u>7.53||wet&&Math.abs(u-channel(v))<.26)continue
   const h=(.24+.2*r())*(wet ? 1.29 : u<5.61 ? .64 : 1)
   const flower=!wet&&u>6&&sin(v*1.66)>.25&&r()<.65
   grass(place(u,v).near(180),h,!wet&&r()<.53,flower,r)
  }
 }
}
