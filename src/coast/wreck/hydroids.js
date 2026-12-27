import * as T from '../../../vendor/three/three.module.js'
import {hydroid} from '../../fjord/colonies/hydroid.js'
import {breadth,deck,rail,width,random} from './common.js'
import {funnelFrame} from './funnel.js'

// Short runs on the plating just above the two lower rubbing strakes,
// then on the outer bulwark immediately below the rail at the counter.
// Station, side, strake offset (0 for the rail), number of three-shoot tufts.
const patches=[
 [9.35,-1,-.32,4],[14.43,-1,-1.22,3],[22.17,-1,-.32,5],
 [27.05,-1,-1.22,3],[31.47,-1,-.32,3],[32.22,-1,0,3],
 [34.36,-1,0,4],[35.61,-1,0,3],[13.68,1,-1.22,3],
 [25.28,1,-.32,3],[32.56,1,0,3],[35.09,1,0,3],
 [1.79,1,-1.22,3],[2.22,1,-.32,4],[4.19,1,-1.22,4],
 [5.22,1,-.32,3],[7.14,1,0,3],[.51,-1,0,3]
]

export function hydroids(w){
 const rand=random(70397)
 // Use the same branching and colours as the neighbouring reef.
 const shoots=Array.from({length:5},()=>hydroid(rand))
 const up=new T.Vector3(0,1,0)
 const rot=new T.Quaternion(),spin=new T.Quaternion(),matrix=new T.Matrix4()
 function tuft(anchor,axis,scale,turn){
  const g=shoots[Math.floor(rand()*shoots.length)].clone()
  rot.setFromUnitVectors(up,axis.normalize())
  rot.multiply(spin.setFromAxisAngle(up,turn+.93*(rand()-.5)))
  g.applyMatrix4(matrix.compose(anchor,rot,new T.Vector3().setScalar(scale)))
  const light=.79+.21*rand()
  const rgb=g.attributes.color.array
  for(let j=0;j<rgb.length;j++)rgb[j]*=light
  w.add(g,null,true)
 }
 for(const [station,side,offset,count] of patches){
  const skin=offset?breadth:width
  const size=.132+.075*rand(),sweep=rand()-.5
  for(let i=0;i<count;i++){
   const u=i-(count-1)*.5
   const x=station+(u+.45*(rand()-.5))*.074
   const y=(offset?deck(x)+offset+.05:rail(x)-.09)+.026*(rand()-.5)
   const anchor=new T.Vector3(x,y,side*(skin(x,y)-.009))
   // Pick up the changing flare of the stern so the roots stay buried
   // and the plumes fan out from the curved steel.
   const dx=(skin(x+.01,y)-skin(x-.01,y))*50
   const dy=(skin(x,y+.01)-skin(x,y-.01))*50
   const axis=new T.Vector3(-dx,-dy,side).normalize()
   axis.x+=.06*u+.26*(rand()-.5)
   axis.y+=.39+.32*rand()
   const scale=size*(.81+.34*rand()-.058*Math.abs(u))
   tuft(anchor,axis,scale,sweep)
  }
 }

 // Splays of pale shoots on the broken steel catch the lamp in profile.
 function spray(start,end,normal,heights){
  const edge=end.clone().sub(start).normalize()
  normal.addScaledVector(edge,-normal.dot(edge)).normalize()
  for(const [i,h] of heights.entries()){
   const t=(i+.13+.74*rand())/heights.length
   const axis=normal.clone().addScaledVector(edge,t-.52)
   tuft(start.clone().lerp(end,t),axis,h,rand()-.5)
  }
 }
 const V=T.Vector3
 spray(new V(15.46,5.43,-2.04),new V(15.35,5.13,-1.9),new V(.6,1,.28),[.15,.186,.13,.091])
 spray(new V(15.568,6.11,.333),new V(15.595,6.24,.927),new V(.5,1,0),[.118,.175,.15])
 spray(new V(17.34,5.45,.66),new V(17.47,5.284,.32),new V(.47,1,.1),[.105,.15,.12,.081])
 // A few pendant stalks below the remains of the aft partition.
 spray(new V(28.01,4.67,.548),new V(28.24,4.67,.548),new V(0,-1,.39),[.079,.12,.097])
 spray(new V(29.15,4.67,1.568),new V(29.308,4.67,1.568),new V(0,-1,-.44),[.111,.156,.089])

 // Sample the lip and band at the vertices of their rolled outer edge.
 const {point}=funnelFrame(w)
 for(const [h,r,i,heights] of [
  [10.11,.048,26,[.09,.181,.13]],[10.11,.048,28,[.11,.15,.099]],
  [8.302,.028,29,[.13,.2,.122]],[7.002,.028,25,[.08,.13,.112]]
 ]){
  const start=point(h,i,r)
  spray(start,point(h,i+1,r),start.clone().sub(point(h,i)),heights)
 }
}
