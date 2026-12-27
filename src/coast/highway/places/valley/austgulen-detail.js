import {concrete,zinc} from '../../../village/finishes.js'

// The roadside collection box is listed about 120 m from Austgulen bru.
// The level south verge at that distance and the shared rack are inferred.
export function build({g,x,z,height,clearance}){
 const X=x+21.8,Z=z-1.5
 if(clearance(X,Z)<1.5)return
 const rack=g.near(180).local(X,height(X,Z),Z,Math.PI+.245)
 const ground=(u,v)=>height(X+u*rack.c+v*rack.s,Z-u*rack.s+v*rack.c)-rack.y
 footing(rack,ground)

 const steel={layer:zinc,color:0x879293},detail=rack.near(80)
 for(const u of [-.396,.396]){
  const y=ground(u,0)
  rack.rod([u,y-.12,0],[u,y+.062,0],.089,{layer:concrete,color:0x96968a},10)
  rack.rod([u,y+.04,0],[u,1.197,0],.027,steel,10)
  detail.rod([u,y+.059,0],[u,y+.087,0],.039,0x58615f,10)
  detail.rod([u,1.19,0],[u,1.209,0],.031,0x4c5454,10)
 }
 for(const y of [.923,1.14]){
  rack.box(0,y,.044,1.136,.056,.036,steel)
  detail.box(0,y+.023,.015,1.137,.009,.027,0xa8adab)
  for(const u of [-.396,.396]){
   detail.box(u,y,-.033,.088,.043,.014,0x687470)
   for(const a of [-.031,.031]){
    detail.rod([u+a,y,-.051],[u+a,y,.028],.005,steel)
    detail.rod([u+a,y,-.047],[u+a,y,-.039],.009,0xb7bfbb)
   }
  }
 }
 // Two familiar sizes of green household box beside the deeper red one.
 mailbox(rack.local(-.372,.837,.062),.270,.400,.165,0x24533f)
 mailbox(rack.local(-.048,.867,.062),.260,.340,.145,0x315f49)
 mailbox(rack.local(.332,.797,.062),.334,.466,.213,0xc0382a,true)
}

function mailbox(frame,w,h,d,paint,publicBox=false){
 const close=frame.near(80),fine=close.near(32),half=w/2
 const slope=.17,drop=d*Math.tan(slope),lip=h-drop
 // Sloping back-to-front fall under the folded, overhanging lid.
 const side=u=>[[u,0,0],[u,0,d],[u,lip,d],[u,h,0]]
 const l=side(-half),r=side(half)
 frame.quad(...l,paint,[.64,.68,.95,.97])
 frame.quad(...r,paint,[.64,.68,.95,.97])
 for(const i of [0,1,3]){
  const j=(i+1)%4
  frame.quad(l[i],r[i],r[j],l[j],paint,i===1?[.73,.73,1,1]:undefined)
 }
 const cover=publicBox?0xb4b9b6:paint
 frame.box(0,h-.5*drop+.004,d*.5,w+.031,.013,d+.041,cover,0,slope)
 close.box(0,lip-.012,d+.016,w+.03,.026,.009,cover)
 close.box(0,lip-.021,d+.005,w,.014,.012,0x283330)
 for(const sign of [-1,1]){
  const u=sign*half
  close.box(u,lip*.5,d-.003,.008,lip-.01,.015,paint)
  close.box(u+sign*.012,h-drop*.5-.009,d*.5,.007,.023,d+.034,cover,0,slope)
  close.rod([u*.47,h,-.013],[u*.91,h,-.013],.009,0x6d7773)
 }
 // No house numbers or logos. A paper slip sits inside its metal rim.
 const labelY=publicBox?.174:lip-.112,labelH=publicBox?.085:.044
 close.box(0,labelY,d+.004,.168,labelH+.01,.009,0x525d5a)
 close.box(0,labelY,d+.01,.156,labelH,.005,0xe0ddc8)
 for(const u of [-.076,.076]){
  fine.rod([u,labelY,d+.011],[u,labelY,d+.016],.003,0x687575)
 }
 if(!publicBox)return
 // Recessed slot, rain hood, clasp and the little brass padlock.
 for(const [i,width] of [.109,.085,.119].entries()){
  fine.box(0,labelY+.014-.014*i,d+.015,width,.004,.005,0x716f68)
 }
 frame.box(0,lip-.082,d+.005,.267,.038,.011,0x391e19)
 close.box(0,lip-.057,d+.019,.282,.012,.044,0x9e2a22,0,.24)
 close.box(0,lip-.102,d+.01,.263,.005,.019,0xb07664)
 close.box(0,lip-.024,d+.023,.036,.052,.009,0x838d89)
 close.rod([0,lip-.04,d+.025],[0,lip-.04,d+.048],.008,0x4c5250,8)
 fine.rod([-.011,lip-.059,d+.043],[-.011,lip-.036,d+.043],.003,0xb7b8ae)
 fine.rod([.011,lip-.059,d+.043],[.011,lip-.036,d+.043],.003,0xb7b8ae)
 fine.rod([-.011,lip-.036,d+.043],[.011,lip-.036,d+.043],.003,0xb7b8ae)
 close.box(0,lip-.069,d+.043,.035,.031,.017,0xb49655)
}

function footing(rack,ground){
 // Foot traffic wears the verge down to gravel in front of the boxes.
 const g=rack.near(80)
 const rim=[[-.92,.05],[-.79,-.26],[-.24,-.29],[.18,-.24],[.75,-.31],
  [.96,.08],[1.04,.35],[.87,.81],[.54,.92],[.22,.86],[-.4,1],[-.81,.72],[-.78,.44]]
 const center=[0,ground(0,.32)+.034,.32]
 const gravel={layer:concrete,color:0x8e8876}
 const points=rim.map(([u,v])=>[u,ground(u,v)-.006,v])
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length]
  g.tri(center,a,b,gravel,[1,.67,.72])
 }
 // Long grass survives behind the rack and around its two concrete feet.
 const grass=g.near(32),shades=[0x687139,0x74793c,0x77763e,0xa49a5c]
 for(const [u,v,h] of [[-.73,-.18,.16],[-.5,.048,.13],[-.36,-.15,.28],
  [-.26,-.14,.15],[.16,-.26,.13],[.36,-.13,.24],[.48,-.12,.3],[.81,-.042,.17]]){
  for(let i=0;i<15;i++){
   const a=2.4*i+u,du=Math.sin(a),dv=Math.cos(a)
   const t=(i+.5)/15,len=h*(1.04-.5*t),reach=.13*t
   const x=u+.45*reach*du,z=v+.45*reach*dv,y=ground(x,z)-.012
   const stem=grass.local(x,y,z,a),leaf=shades[i%4]
   const l=[-.006,len*.63,reach*.39],r=[.006,len*.63,reach*.39]
   stem.quad([-.007,0,0],[.007,0,0],r,l,leaf,[.45,.49,.93,.88])
   stem.tri(l,r,[.012,len,reach],leaf,[.88,.93,1.2])
  }
 }
}
