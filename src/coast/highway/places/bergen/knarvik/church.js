import {wood,glass,concrete} from '../../../../village/finishes.js'

// Knarvik kyrkje. Footprint, roof edges and section heights from
// OpenStreetMap contributors (ODbL). Local +X runs towards the sanctuary.
const x=-763.55,z=28927.18,yaw=-43.68*Math.PI/180
const c=Math.cos(yaw),s=Math.sin(yaw)
export function clear(px,pz){
 const dx=px-x,dz=pz-z
 return Math.abs(dx)<35&&Math.abs(dz)<35&&Math.abs(dx*c-dz*s)<27&&Math.abs(dx*s+dz*c)<17
}

export function build({g,height}){
 // The lower storey opens downhill, with the nave entered from the upper road.
 const ground=(u,v)=>height(x+c*u+s*v,z-s*u+c*v)
 const base=ground(-21,3)-3.15
 const bottom=Math.min(ground(-21,-11),ground(-21,11),ground(21,-11),ground(21,11),base)-2
 const b=g.near(1600).local(x,base,z,yaw)
 b.box(0,(bottom-base)/2,0,42.3,base-bottom,23,{layer:concrete,color:0x918a7e})

 const pine=b.finish(wood,[3.6,0,0],[0,5,0])(0xb8a68f)
 const end=b.finish(wood,[0,0,3.6],[0,5,0])(0xac9881)
 const roof=b.finish(wood,[3.6,0,0],[0,0,4.5])
 const tip=[-21.15,27,-11.5],shoulder=[-12.7,7,-11.5],back=[21.15,10,-11.5]
 const porch=[-21.15,7,-5.7],bell=[-12.7,10,-5.7],hub=[-4.45,9,-5.7],apse=[21.15,5,-5.7]
 const entry=[-21.15,10,11.5],valley=[-4.45,5,11.5],nave=[21.15,15,11.5]
 // Shared vertices hold all four folds together at their changing eave heights.
 b.tri(tip,porch,bell,roof(0x8d8171))
 b.tri(tip,bell,shoulder,roof(0xa79983))
 b.tri(shoulder,bell,hub,roof(0x867b6c))
 b.tri(shoulder,hub,apse,roof(0x897e6d))
 b.tri(shoulder,apse,back,roof(0xa09989))
 b.tri(porch,entry,valley,roof(0x9d8e7e))
 b.tri(porch,valley,bell,roof(0x81766a))
 b.tri(bell,valley,hub,roof(0x968878))
 b.tri(hub,valley,apse,roof(0x786e60))
 b.tri(valley,nave,apse,roof(0x998b79))

 const detail=b.near(720),pane=glass(0x34464c)
 const rim=[entry,valley,nave,apse,back,shoulder,tip,porch,entry]
 for(let i=1;i<rim.length;i++){
  const a=rim[i-1],d=rim[i]
  b.quad([a[0],0,a[2]],[d[0],0,d[2]],d,a,a[0]===d[0]?end:pine,[.63,.63,1,1])
  detail.rod(a,d,.105,0x584e43,4)
 }
 // Narrow daylight slots following the rising sanctuary wall.
 for(let i=0;i<12;i++){
  const u=-3+i*2.05,h=1.1+(u+4.45)*10/25.6
  detail.quad([u,3.45,11.54],[u+.58,3.45,11.54],[u+.58,3.65+h,11.54],[u,3.45+h,11.54],pane)
 }
 for(let i=0;i<9;i++){
  const u=-18+i*4.45
  detail.quad([u,.55,11.54],[u+2.8,.55,11.54],[u+2.8,2.65,11.54],[u,2.65,11.54],pane)
 }
 // Glass foyer and recessed openings in the belfry.
 detail.quad([-21.19,3.14,-4],[-21.19,3.14,9],[-21.19,8.7,9],[-21.19,6.45,-4],pane)
 for(let i=0;i<=8;i++){
  const v=-4+i*1.625,h=3.31+i*.281
  detail.box(-21.24,3.14+h/2,v,.16,h,.13,0xc8b498)
 }
 for(let i=0;i<3;i++){
  const u=-20.48+i*.68
  detail.box(u,16,-11.56,.36,8-i*1.7,.13,0x413b34)
 }
 b.box(tip[0],27.92,tip[2],.15,2.25,.15,0x544b40)
 b.box(tip[0],28.36,tip[2],1.38,.14,.14,0x544b40)
}
