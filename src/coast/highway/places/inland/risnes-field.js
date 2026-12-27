import {random} from '../../../../sites.js'

const {cos,sin,hypot,floor}=Math
const green=[0x63773b,0x788941,0x78904d,0x859849,0x8b9248]
const dry=[0x8e903f,0x98954d,0x91924a,0xa8a15f,0x83934b]

function clump(g,r,h,palette,cut){
 const turn=r()*6.28
 for(let j=0;j<(cut?3:6);j++){
  const a=turn+2.4*j,c=cos(a),s=sin(a),w=.012+.018*r()
  const reach=.08+.49*h*r(),y=h*(.5+.5*r())
  const p=[.04*c-w*s,-.049,.04*s+w*c],q=[.04*c+w*s,-.049,.04*s-w*c]
  const tip=[reach*c+.16*h,y,reach*s],tint=palette[floor(palette.length*r())]
  if(!cut&&j===0){
   // One folded outside leaf bends under the seed heads.
   const u=[reach*c*.4-w*s*.54,y*.76,reach*s*.49+w*c*.54]
   const v=[u[0]+w*s,y*.76,u[2]-w*c]
   g.quad(p,q,v,u,tint,[.34,.46,.87,.95])
   g.tri(u,v,tip,tint,[.95,.87,1.38])
  }else g.tri(p,q,tip,tint,[.38,.52,1.33])
 }
 if(cut||h<.25||r()>.57)return
 const x=.04+.12*r(),y=h*1.19,z=(r()-.5)*.14
 g.quad([-.005,-.03,0],[.005,-.03,0],[x+.004,y,z],[x-.004,y,z],0x888747,[.48,.46,1,1])
 g.quad([x,y,z],[x+.037,y+.042,z+.003],[x+.06,y+.115,z],[x+.015,y+.043,z-.003],
  r()<.3?0xd0b874:0xb6b269,[.73,1,1.3,1.06])
}

// Small drifts of lupin on the uncut margin. The species is recorded
// near the crossing. Individual plants and mowing limits are estimates.
function lupin(g,r){
 const h=.46+.28*r(),lean=.08*r(),spike=r()<.28?0x9283a2:0x716897
 const axis=y=>lean*(y+.06)/(h+.06)
 g.rod([0,-.06,0],[axis(1.29*h),1.29*h,0],.006,0x586733,4)
 for(let i=0;i<3;i++){
  const a=2.4*i,x=.14*cos(a)+.3*lean,y=h*(.28+.11*i),z=.14*sin(a)
  g.tri([axis(y-.09),y-.09,0],[x,y,z],[x+.01,y,z+.012],0x626e38)
  for(let j=0;j<7;j++){
   const b=a+.898*j,c=cos(b),s=sin(b)
   g.quad([x,y,z],[x+.05*c-.013*s,y+.03,z+.05*s+.013*c],
    [x+.1*c,y+.022,z+.1*s],[x+.05*c+.013*s,y+.03,z+.05*s-.013*c],
    j%2?0x526734:0x60743e,[.53,.91,1.14,.79])
  }
 }
 for(let i=0;i<25;i++){
  const t=i/25,a=2.4*i,c=cos(a),s=sin(a),w=.045-.032*t
  const y=h*(.86+.44*t),x=axis(y)
  g.quad([x,y,0],[x+w*c-.016*s,y+.017,w*s+.016*c],
   [x+.86*w*c,y+.042,.86*w*s],[x+w*c+.016*s,y+.017,w*s-.016*c],
   t>.83?0xa7a29c:spike,[.58,.92,1.45,1.07])
 }
}

// Fv570 runs east here. Work up its north normal, leaving the existing
// barn across the field alone. The western end dips below the road.
export function build({x,z,g,height,roads}){
 const road=roads.find(q=>q.id===657)
 if(!road)return
 const r=random(845450),close=g.near(80)
 for(let i=1;i<road.points.length;i++){
  const [a,b]=road.points[i-1],[u,v]=road.points[i]
  if(hypot(a-x,b-z)>94)continue
  const length=hypot(u-a,v-b),tx=(u-a)/length,tz=(v-b)/length
  for(let j=0;j<12;j++){
   const cut=j>=7,pitch=cut?.84:.46
   for(let t=pitch*r();t<length;t+=pitch){
    const dx=a+tx*t-x
    const edge=3.46+.24*sin(dx*.18)+.13*cos(dx*.41)
    const depth=cut?edge+1.33*(j-7+r()):.93+(edge-.93)*(j+r())/7
    const offset=road.w/2+depth
    const X=a+tx*t+tz*offset,Z=b+tz*t-tx*offset
    const patch=.5+.27*sin(.57*dx+.4*depth)+.2*cos(1.1*dx-.43*depth)
    if(r()>(cut?.26:.59)+.48*patch)continue
    const tuft=close.local(X,height(X,Z),Z,6.28*r())
    const h=cut?.105+.063*r()+.024*sin(depth*2.6):(.12+.19*patch+.15*r())*Math.min(1,depth-.59)
    clump(tuft,r,h,patch+.44*r()>.84?dry:green,cut)
    if(j>=3&&!cut&&r()<.14&&((dx+62)**2<6||(dx+6)**2<4||(dx-43)**2<5))lupin(tuft,r)
   }
  }
 }
}
