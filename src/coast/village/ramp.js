// Station zero is the ferry's shore contact. Positive local Z points to sea.
const yaw=Math.atan2(-.28,.96)
const hinge=-7.65, grade=.8/28.32
const surface=z=>1.55-grade*z
const steel=0x78858a, charcoal=0x353d40, concrete=0xa4a49b
const yellow=0xd3a13f, paint=0xd3d2c5

export function ramp(v){
  const road=v.roads.find(r=>r.id===114)
  const [[x0,z0],[xc,zc],[xb,zb],[xa,za]]=road.points
  const world=(x,z)=>({x:x0+.96*x-.28*z,z:z0+.28*x+.96*z})
  const g=v.g.local(x0,0,z0,yaw), fine=g.near(90), mid=g.near(210)
  const block=(x,z,w,d,bottom,top)=>v.ctx.blocks.push({...world(x,z),yaw,w,d,bottom,top})
  const deck=(x,z,w,d,y,height,thickness)=>v.ctx.decks.push({...world(x,z),yaw,w,d,y,height,thickness})
  const slab=(x,z,w,d,y,h,col)=>g.box(x,y-h/2,z,w,h,d,col)
  const stations=[
    [xa,za,Math.atan2(xb-xa,zb-za)],[xb,zb,Math.atan2(xc-xa,zc-za)],
    [xc,zc,yaw],[x0-.28*hinge,z0+.96*hinge,yaw]
  ].map(([x,z,angle])=>{
    const u=.96*(x-x0)+.28*(z-z0), t=-.28*(x-x0)+.96*(z-z0)
    const c=Math.cos(angle-yaw),s=Math.sin(angle-yaw)
    return {u,t,p:(offset,lift=0)=>[u+c*offset,surface(t)+lift,t-s*offset]}
  })

  // The eastern kerb starts after the junction with the parking access.
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i]
    const band=(x1,x2,lift,col,target=g)=>target.quad(a.p(x1,lift),b.p(x1,lift),b.p(x2,lift),a.p(x2,lift),col)
    const fascia=(x,h1,h2,col)=>g.quad(a.p(x,h1),b.p(x,h1),b.p(x,h2),a.p(x,h2),col)
    band(-4.6,4.6,0,0x585956)
    const width=road.w+2
    // Wheel wear and edge drains follow the same tangents as the pavement.
    for(const sign of [-1,1]){
      for(const x of [1.16,2.91])band(sign*(x-.18),sign*(x+.18),.003,0x535452,fine)
      band(sign*4.44,sign*4.6,.004,0x484e4f,mid)
      if(i>1 || sign<0)band(sign*4.25,sign*4.35,.009,paint,mid)
      const curb=i>1||sign<0 ? .052 : 0
      band(sign*4.6,sign*5.6,curb,curb?concrete:0x676764)
      if(curb){
        band(sign*4.6,sign*4.78,curb+.005,0xbdbdb1,mid)
        fascia(sign*4.6,-.09,curb,0x77776f)
      }
      fascia(sign*5.6,-2.9,curb,0x777a74)
    }
    const dx=b.u-a.u,dz=b.t-a.t
    const calc=(x,z)=>{
      const u=.96*(x-x0)+.28*(z-z0),t=-.28*(x-x0)+.96*(z-z0)
      const k=Math.max(0,Math.min(1,(t-a.t)/dz))
      return surface(t)+(Math.abs(u-a.u-k*dx)>4.6 && (i>1||u<0) ? .052 : 0)
    }
    v.ctx.decks.push({...world((a.u+b.u)/2,(a.t+b.t)/2),yaw:yaw+Math.atan2(dx,dz),
      w:width,d:Math.hypot(dx,dz)+.63,y:surface((a.t+b.t)/2),height:calc,thickness:.55})
  }

  // Concrete seat and lamp/winch foundation, capped above the tide line.
  const yH=surface(hinge)
  slab(0,hinge-.52,11.18,1.04,yH-.01,4.35,0x838680)
  slab(0,hinge-.51,11.20,1.05,.38,1.34,0x575d51)
  block(0,hinge-.52,11.18,1.04,-2.59,yH-.08)
  slab(-6.92,-9.75,2.96,4.5,1.88,4.6,concrete)
  slab(-6.92,-9.75,2.99,4.52,.39,1.21,0x626958)
  slab(-6.92,-9.75,3,4.54,1.86,.18,0x797b74)
  deck(-6.92,-9.75,2.96,4.5,1.88,undefined,4.6)
  block(-6.92,-9.75,2.96,4.5,-2.72,1.81)
  for(const x of [-4.86,4.86]){
    mid.box(x,yH+.09,hinge-.17,.71,.25,.50,steel)
    mid.rod([x-.42,yH+.06,hinge],[x+.42,yH+.06,hinge],.111,0x444d4f,10)
  }

  // Hinged steel linkspan. All runs and tread marks use the deck grade.
  const rise=Math.atan(grade)
  const beam=(target,x,z,w,h,d,offset,color)=>
    target.box(x,surface(z)+offset,z,w,h,d*Math.hypot(1,grade),color,0,rise)
  function stripe(target,x1,x2,z1,z2,width,lift,color){
    target.quad([x1-width/2,surface(z1)+lift,z1],[x2-width/2,surface(z2)+lift,z2],
                [x2+width/2,surface(z2)+lift,z2],[x1+width/2,surface(z1)+lift,z1],color)
  }
  beam(g,0,hinge/2,10.56,.17,-hinge,-.085,0x656d6d)
  for(const x of [-5.13,-2.6,0,2.6,5.13]){
    beam(g,x,hinge/2,.12,.41,7.61,-.35,0x4d595d)
    beam(mid,x,hinge/2,.29,.05,7.61,-.54,steel)
  }
  for(let i=0;i<6;i++){
    const z=hinge+.08+i*1.49
    beam(mid,0,z,10.26,.3,.11,-.32,charcoal)
    beam(mid,0,z,9.2,.011,.027,.005,0x363d3f)
  }
  for(let i=0;i<25;i++)beam(fine,0,-.34-.29*i,7.12,.017,.04,.005,0x808885)
  for(const z of [hinge+.08,-.11]){
    beam(g,0,z,9.2,.046,.216,.004,0x909694)
    for(let i=-11;i<=11;i++)fine.disc(i*.39,surface(z)+.029,z,.033,.033,charcoal)
  }
  deck(0,hinge/2,10.56,-hinge,surface(hinge/2),
    (x,z)=>surface(-.28*(x-x0)+.96*(z-z0))+(Math.abs(.96*(x-x0)+.28*(z-z0))>4.6 ? .075 : 0),.5)
  for(const sign of [-1,1]){
    const rail=5.17*sign
    beam(g,4.94*sign,hinge/2,.68,.08,-hinge,.035,0x949b98)
    beam(mid,4.61*sign,hinge/2,.094,.115,-hinge,.07,yellow)
    stripe(g,4.3*sign,3.47*sign,hinge,-.01,.12,.032,paint)
    for(let i=0;i<7;i++){
      const z=-.53-i*.95
      stripe(mid,4.48*sign,(3.67+i*.109)*sign,z-.34,z,.132,.03,0xd9d7c8)
    }
    // Break the handrail on either side of the hydraulic ram at z=-1.25.
    for(const h of [.46,.76,1.094]){
      beam(g,rail,-4.495,.053,.055,5.95,h,h>1?yellow:steel)
      beam(g,rail,-.625,.053,.055,.71,h,h>1?yellow:steel)
    }
    for(const z of [-.27,-.98,-1.52,-3,-4.5,-6,-7.47]){
      mid.box(rail,surface(z)+.097,z,.17,.05,.19,charcoal)
      g.box(rail,surface(z)+.59,z,.061,1.02,.067,steel)
      fine.box(rail,surface(z)+.992,z,.071,.12,.072,0xd6c9b1)
    }
    block(rail,-3.87,.13,7.22,1.55,yH+1.1)
    mid.shadow(rail-sign*.13,surface(-3.86)+.089,-3.86,.35,7.13,.29,0,0,-grade)
  }

  // Keep the shore stop on the linkspan itself. A late arrival can
  // still walk back from the edge to the shelter while the ferry is away.
  const gateZ=-.55, pivot=4.79, gateY=surface(gateZ)+.075
  for(const side of [-1,1]){
    const x=side*pivot
    const gate=g.local(x,gateY,gateZ+.224),hardware=gate.near(90)
    gate.box(0,.064,0,.46,.13,.46,charcoal)
    gate.box(0,.612,0,.35,1.08,.30,0xc99845)
    gate.box(0,1.163,0,.38,.071,.326,0x525a5a)
    hardware.box(0,.589,-.156,.302,.77,.019,0xbb893f)
    hardware.box(.101,.821,-.178,.08,.04,.026,charcoal)
    gate.rod([0,1.05,-.3],[0,1.05,.177],.105,steel,10)
    block(x,gateZ+.134,.46,.66,gateY-.075,gateY+1.2)
  }
  v.ctx.landingGate={x:x0,z:z0,yaw,gateZ,gateY:gateY+1.05,pivot,
    signalY:surface(-14.3)+.052}
  const light=g.local(-5.34,surface(-14.3)+.052,-14.3)
  light.rod([0,0,0],[0,2.76,0],.068,steel)
  light.box(0,2.45,-.126,.37,.72,.25,0x292e31)
  for(const [h,col] of [[2.61,0x532926],[2.29,0x254639]]){
    light.near(210).rod([0,h,-.252],[0,h,-.287],.115,col,12)
    light.near(90).box(0,h+.121,-.333,.252,.024,.19,charcoal)
  }
}
