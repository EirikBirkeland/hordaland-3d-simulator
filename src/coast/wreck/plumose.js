import * as T from '../../../vendor/three/three.module.js'
import {random,deck,width,breadth} from './common.js'
import {funnelFrame} from './funnel.js'

const {cos,sin,PI}=Math
const V=T.Vector3
const ivory=[0x6d513b,0xddbd9a,0xf6e7c3,0xc5936d,0xf3d6ba,0xfff8e5,0xd8ab83,0x9b4b30,0xfffdf8]
const peach=[0x663321,0xea7436,0xffbb6b,0xb44322,0xff8448,0xffb981,0xea622d,0x992c1c,0xffefd1]
const honey=[0x713b20,0xef9129,0xffd15e,0xc46a21,0xffaa35,0xffdd87,0xe47f22,0xbc4218,0xfff2cf]
const profile=[
 // radius, height and depth of pleats in mm
 [47,-20,0],[45,10,2],[33,57,1],[27,104,2],
 [46,107,7],[70,119,16],[27,138,6],[11,134,0]
]

// One batch of continuous bodies and one fine fringe, so distant animals
// keep a folded silhouette when the individual filaments disappear.
function surface(){
 const xyz=[],rgb=[],index=[],tint=new T.Color()
 return {
  vertex(p,color,light){
   tint.setHex(color).multiplyScalar(light)
   rgb.push(tint.r,tint.g,tint.b)
   return xyz.push(p.x,p.y,p.z)/3-1
  },
  index,
  build(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setIndex(index)
   g.computeVertexNormals()
   return g
  }
 }
}

export function plumose(w){
 const rand=random(19440203),body=surface(),fringe=surface()

 function polyp(origin,axis,scale,c){
  const ref=Math.abs(axis.y)>.95?new V(0,0,1):new V(0,1,0)
  const along=ref.cross(axis).normalize(),up=axis.clone().cross(along)
  const size=scale*.001,phase=rand()*2*PI,bend=rand()*39-14,lift=rand()*35-4
  const shade=.79+rand()*.2,stretch=.81+rand()*.33
  const bud=scale<.7,sides=bud?8:scale<1?9:11,tiers=bud?5:sides-2
  function point(r,a,t){
   const f=(t/137)**2
   return origin.clone().addScaledVector(axis,size*t*stretch)
    .addScaledVector(along,size*(r*cos(a)+f*bend))
    .addScaledVector(up,size*(r*sin(a)+f*lift))
  }
  const rim=[],inner=[]
  // Wide foot embedded in plating, translucent-looking stalk, pinched
  // collar, then a folded oral disc hanging over the collar.
  let previous
  for(const [row,[radius,height,pleat]] of profile.entries()){
   const ring=[]
   for(let k=0;k<sides;k++){
    const a=phase+2*PI*k/sides
    const fold=sin(3*a+phase)+.54*cos(4*a)
    const r=radius*(1+(row===5?.125:.047)*fold)
    const p=point(r,a,height+fold*pleat)
    if(row===5)rim.push(p)
    if(row===6)inner.push(p)
    ring.push(body.vertex(p,c[row],shade*(.94+.075*fold+.09*rand())))
   }
   if(previous)for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    body.index.push(previous[i],previous[j],ring[i],previous[j],ring[j],ring[i])
   }
   previous=ring
  }
  const mouth=body.vertex(point(0,0,129),c[7],.44)
  for(let i=0;i<sides;i++)body.index.push(previous[i],previous[(i+1)%sides],mouth)

  // Barycentric roots on the actual pleats. The outer tier spreads down
  // the sides, the inner tier curls up around the dark central opening.
  for(let i=0;i<tiers*sides;i++){
   const k=i%sides,j=(k+1)%sides
   const u=rand(),v=(Math.floor(i/sides)+rand())/tiers
   const start=u>v
    ? inner[k].clone().multiplyScalar(1-u).addScaledVector(inner[j],u-v).addScaledVector(rim[j],v)
    : inner[k].clone().multiplyScalar(1-v).addScaledVector(rim[k],v-u).addScaledVector(rim[j],u)
   const a=phase+2*PI*(k+u)/sides
   const radial=along.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a))
   const side=axis.clone().cross(radial)
   const length=size*(21+rand()*15),spread=v*2.59-.56+.22*sin(5*a+phase)
   const tip=start.clone().addScaledVector(radial,length*sin(spread))
    .addScaledVector(axis,length*cos(spread)).addScaledVector(side,length*(rand()-.5)*.64)
   // Twist every taper independently so the crown reads from grazing angles.
   side.applyAxisAngle(tip.clone().sub(start).normalize(),rand()*PI)
   const r=size*((bud?3.9:2.6)+1.6*rand()),light=shade*(.79+.21*rand())
   const a0=fringe.vertex(start.clone().addScaledVector(side,-r),c[4],light)
   const b0=fringe.vertex(start.clone().addScaledVector(side,r),c[4],light)
   const end=fringe.vertex(tip,c[8],shade)
   if(bud){
    fringe.index.push(a0,b0,end)
    continue
   }
   const mid=start.lerp(tip,.55).addScaledVector(axis,length*.16).addScaledVector(along,length*.09)
   const a1=fringe.vertex(mid.clone().addScaledVector(side,-r*.64),c[5],light)
   const b1=fringe.vertex(mid.addScaledVector(side,r*.64),c[5],light)
   fringe.index.push(a0,b0,a1,b0,b1,a1,a1,b1,end)
  }
 }

 // Clonally coloured crescents follow the flare on each side. Leave the
 // hawse, fairleads and both runs of lettering open to the diver.
 function colony(station,side,palette,patch){
  for(const [offset,h,scale] of patch){
   const x=station+offset,y=deck(x)+h,skin=h>0?width:breadth
   const dx=(skin(x+.01,y)-skin(x-.01,y))*50
   const dy=(skin(x,y+.01)-skin(x,y-.01))*50
   polyp(new V(x,y,side*skin(x,y)),new V(-dx,-dy,side).normalize(),scale,palette)
  }
 }
 colony(0,1,ivory,[[.33,.35,.63],[.46,.39,.89],[.6,.41,1.48],[.76,.32,1.04],
                    [.86,.24,.6],[.49,.21,.77],[.58,.12,.54]])
 colony(2,1,honey,[[-.19,-.51,.72],[-.09,-.55,1.13],[.04,-.69,1.32],
                      [.15,-.8,.83],[.1,-.9,.52],[.19,-.62,.57],[.28,-.68,.43]])
 colony(3.6,1,peach,[[-.17,-.74,.6],[0,-.82,.89],[.16,-.52,.92],[.19,-.68,1.4],
                      [.14,-.88,1.24],[.31,-.82,.73],[.36,-.55,1.22],[.48,-.53,.63]])
 colony(4.84,1,ivory,[[-.28,.23,.57],[-.17,.21,.81],[-.06,.34,1.3],[.12,.39,1.4],
                    [.24,.32,.81],[.35,.27,.5],[-.01,.17,.65]])
 colony(8.52,1,ivory,[[-.24,-.49,.85],[-.21,-.65,1.11],[-.15,-.82,.92],
                       [-.06,-.94,.71],[-.27,-.85,.51],[-.33,-.74,.7]])
 colony(18.36,1,peach,[[.13,-.76,.88],[.058,-.87,.9],[.22,-.86,.83]])
 colony(26.97,1,ivory,[[-.14,-.76,1.15],[-.06,-.9,.95],[.08,-.87,.86],
                        [.205,-.79,.59],[.28,-.87,.66]])
 colony(2.3,-1,ivory,[[-.24,-.75,.51],[-.12,-.67,.8],[.03,-.62,1.31],[.18,-.65,1.07],
                       [.11,-.82,.78],[.18,-.9,.46]])
 colony(20.1,-1,honey,[[-.21,-1.12,.6],[-.09,-1.03,.94],[.04,-.92,1.35],[.2,-.93,.93]])

 // Root small animals on the actual ironwork, perpendicular to each
 // twisted flange. Keep a bare gap between the helm and the transmitter.
 function beam(a,b,facing,palette,patch){
  const start=new V(...a),end=new V(...b),edge=end.clone().sub(start).normalize()
  const axis=new V(...facing)
  axis.addScaledVector(edge,-axis.dot(edge)).normalize()
  for(const [t,scale] of patch)
   polyp(start.clone().lerp(end,t).addScaledVector(axis,.008),axis,scale,palette)
 }
 beam([15.6,5.81,-.14],[15.568,6.11,.333],[1,.33,0],ivory,
      [[.08,.47],[.26,.83],[.52,.91],[.71,.54]])
 beam([15.31,5.04,-1.86],[15.46,5.43,-2.04],[1,0,0],peach,[[.41,.53],[.63,.83],[.87,.63]])
 beam([17.12,5.73,1.23],[17.56,5.17,.09],[.25,1,0],honey,[[.16,.5],[.25,.76],[.34,.63],[.41,.4]])
 beam([15.43,5.33,1.7],[16.22,5.31,1.68],[0,.52,-1],ivory,[[.32,.55],[.45,.82],[.61,.89],[.72,.5]])

 // Sample the actual triangles between two courses of the crushed
 // funnel. This keeps the small feet attached even inside a deep crease.
 const {point}=funnelFrame(w)
 function course(h,next,palette,patch){
  for(const [i,v,scale] of patch){
   const k=Math.floor(i),u=i-k
   const a=point(h,k),b=point(h,k+1),c=point(next,k+1),d=point(next,k)
   const around=u>v?b.clone().sub(a):c.sub(d),forward=u>v?c.sub(b):d.sub(a)
   const origin=a.addScaledVector(around,u).addScaledVector(forward,v)
   polyp(origin,around.cross(forward).normalize(),scale,palette)
  }
 }
 course(9.54,9.86,ivory,[[27.4,.74,.6],[28.3,.92,1.08],[29.4,.75,1.31],[30.85,.97,.91],
                         [31.9,.8,.64],[28.35,.23,.58],[29.1,.12,.91],[30.18,.31,.51],
                         [27.76,.4,.49],[30.8,.57,.57],[28.42,.53,.63]])
 course(9.54,9.86,peach,[[22.32,.18,.6],[23.24,.39,1.03],[24.65,.12,.86],[25.47,.21,.47],
                         [23.66,.86,.53],[24.81,.54,.65]])
 course(8.6,8.93,honey,[[27.2,.19,.72],[28.04,.36,.92],[28.81,.12,.56],[28.6,.71,.68]])
 course(6.62,6.98,ivory,[[26.96,.34,.64],[27.9,.18,1.14],[28.94,.22,1.04],
                         [29.92,.13,.51],[28.7,.66,.66],[29.61,.48,.46]])
 w.add(body.build(),null)
 w.add(fringe.build(),null,true)
}
